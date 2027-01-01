package com.shiftcheck.app;

import android.app.Activity;
import com.android.billingclient.api.*;
import java.util.*;
import org.json.JSONObject;
import static com.android.billingclient.api.BillingClient.BillingResponseCode.OK;
import static com.android.billingclient.api.BillingClient.ProductType.*;

/** All state changes run on the activity thread. No purchase tokens cross into WebView. */
final class PlayStore {
  interface Listener { void event(String kind, String value); }
  private final Activity host;
  private final Listener listener;
  private final BillingClient client;
  private final Map<String, BillingFlowParams.ProductDetailsParams> offers = new HashMap<>();
  private final Map<String,String> prices = new HashMap<>();
  private final Set<String> acknowledging = new HashSet<>();
  private boolean closed, connecting, owned, pending, failed;
  private int generation, remaining;
  private String mode = "checking";

  PlayStore(Activity activity, Listener listener) {
    host = activity;
    this.listener = listener;
    client = !BuildConfig.PLAY_ENABLED ? null : BillingClient.newBuilder(host)
        .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
        .setListener((result, purchases) -> host.runOnUiThread(() -> {
          if (closed) return;
          refresh();
          if (result.getResponseCode() != OK)
            listener.event("notice", result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED
                ? "Purchase canceled." : "Purchase not confirmed. Try Restore purchases.");
        })).build();
  }
  boolean active() { return mode.equals("owned") || mode.equals("preview"); }
  boolean limitScans() { return mode.equals("free") || mode.equals("pending"); }
  void close() {
    closed = true;
    generation++;
    if (client != null) client.endConnection();
  }
  private void publish(String state) {
    if (closed) return;
    mode = state;
    listener.event("billing", new JSONObject(MapBuilder.status(state, prices)).toString());
  }
  private static class MapBuilder {
    static Map<String,Object> status(String mode, Map<String,String> prices) {
      Map<String,Object> out = new HashMap<>();
      out.put("mode",mode);
      out.put("prices",new HashMap<>(prices));
      return out;
    }
  }
  void refresh() {
    if (closed) return;
    if (client == null) { publish(BuildConfig.DEBUG ? "preview" : "disabled"); return; }
    if (connecting) return;
    if (client.isReady()) { query(); return; }
    connecting = true;
    client.startConnection(new BillingClientStateListener() {
      public void onBillingSetupFinished(BillingResult result) {
        host.runOnUiThread(() -> {
          connecting = false;
          if (closed) return;
          if (result.getResponseCode() == OK) query();
          else publish("offline");
        });
      }
      public void onBillingServiceDisconnected() {
        host.runOnUiThread(() -> { connecting = false; generation++; publish("offline"); });
      }
    });
  }
  private void query() {
    int ticket = ++generation;
    remaining = 4;
    failed = pending = owned = false;
    offers.clear();
    prices.clear();
    for (String type : new String[]{INAPP,SUBS}) {
      List<QueryProductDetailsParams.Product> products = new ArrayList<>();
      for (String id : type.equals(INAPP) ? new String[]{"lifetime"} : new String[]{"monthly","yearly"})
        products.add(QueryProductDetailsParams.Product.newBuilder()
            .setProductId("shiftcheck_"+id).setProductType(type).build());
      client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(products).build(),
          (result, details) -> host.runOnUiThread(() -> {
            if (ticket != generation) return;
            if (result.getResponseCode() == OK)
              for (ProductDetails d : details.getProductDetailsList()) addOffer(d);
            done();
          }));
      client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(type).build(),
          (result, purchases) -> host.runOnUiThread(() -> {
            if (ticket != generation) return;
            if (result.getResponseCode() != OK) failed = true;
            else for (Purchase p : purchases) check(p,type);
            done();
          }));
    }
  }
  private void done() {
    if (--remaining == 0)
      publish(owned ? "owned" : pending ? "pending" : failed || prices.isEmpty() ? "offline" : "free");
  }
  private void check(Purchase p,String type) {
    if (!host.getPackageName().equals(p.getPackageName())) return;
    if (type.equals(INAPP) ? !p.getProducts().contains("shiftcheck_lifetime") :
        !p.getProducts().contains("shiftcheck_monthly") && !p.getProducts().contains("shiftcheck_yearly")) return;
    if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) pending = true;
    if (p.getPurchaseState() != Purchase.PurchaseState.PURCHASED) return;
    owned = true;
    String token = p.getPurchaseToken();
    if (!p.isAcknowledged() && acknowledging.add(token))
      client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build(),
          result -> host.runOnUiThread(() -> {
            acknowledging.remove(token);
            if (!closed && result.getResponseCode()!=OK)
              listener.event("notice","Reopen the app online to finish confirming your purchase.");
          }));
  }
  private void addOffer(ProductDetails d) {
    String id = d.getProductId().replaceFirst("^shiftcheck_", "");
    BillingFlowParams.ProductDetailsParams.Builder b =
        BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d);
    if (id.equals("lifetime")) {
      ProductDetails.OneTimePurchaseOfferDetails one = d.getOneTimePurchaseOfferDetails();
      if (one == null) return;
      prices.put(id,one.getFormattedPrice());
    } else {
      if (d.getSubscriptionOfferDetails()==null) return;
      for (ProductDetails.SubscriptionOfferDetails sub : d.getSubscriptionOfferDetails()) {
        if (!id.equals(sub.getBasePlanId()) || sub.getOfferId()!=null) continue;
        List<ProductDetails.PricingPhase> phases = sub.getPricingPhases().getPricingPhaseList();
        if (phases.size()!=1) continue;
        ProductDetails.PricingPhase phase = phases.get(0);
        if (phase.getRecurrenceMode()!=ProductDetails.RecurrenceMode.INFINITE_RECURRING ||
            !phase.getBillingPeriod().equals(id.equals("monthly")?"P1M":"P1Y")) continue;
        b.setOfferToken(sub.getOfferToken());
        prices.put(id,phase.getFormattedPrice());
        break;
      }
    }
    if (prices.containsKey(id)) offers.put(id,b.build());
  }
  void buy(String id) {
    if (!mode.equals("free") || remaining!=0 || !offers.containsKey(id)) { refresh(); return; }
    BillingResult result = client.launchBillingFlow(host,BillingFlowParams.newBuilder()
        .setProductDetailsParamsList(Collections.singletonList(offers.get(id))).build());
    if (result.getResponseCode()!=OK) {
      refresh();
      listener.event("notice","Google Play could not start checkout.");
    }
  }
}
