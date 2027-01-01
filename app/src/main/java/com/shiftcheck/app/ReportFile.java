package com.shiftcheck.app;

import android.graphics.*;
import android.graphics.pdf.PdfDocument;
import android.text.TextPaint;
import android.text.TextUtils;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.*;

final class ReportFile {
  final boolean pdf;
  final String start, currency, net;
  final JSONArray rows;
  ReportFile(JSONObject data) throws JSONException {
    pdf = data.getString("format").equals("pdf");
    start = data.getString("start");
    currency = data.getString("currency");
    net = data.getString("net");
    rows = data.getJSONArray("rows");
  }
  void write(OutputStream stream) throws Exception {
    if (pdf) writePdf(stream);
    else {
      Writer writer = new OutputStreamWriter(stream, StandardCharsets.UTF_8);
      writer.write("\ufeffDate,Job,Paid minutes,Gross,Costs,Net before tax,Currency\r\n");
      for (int i=0;i<rows.length();i++) {
        JSONArray row = rows.getJSONArray(i);
        for (int k=0;k<6;k++) writer.write(cell(row.getString(k), k==1)+",");
        writer.write(cell(currency,true)+"\r\n");
      }
      writer.flush();
    }
  }
  static String cell(String value, boolean text) {
    String s=value.replaceAll("[\\r\\n\\t]"," ");
    if (text && s.matches("^[\\s\\p{Z}]*[=+@-].*")) s="'"+s;
    return "\""+s.replace("\"","\"\"")+"\"";
  }
  private void writePdf(OutputStream stream) throws Exception {
    TextPaint ink = new TextPaint(Paint.ANTI_ALIAS_FLAG);
    int[] x={32,112,290,340,420,490};
    String[] header={"Date","Job","Min","Gross","Costs","Net"};
    try (PdfDocument doc = new PdfDocument()) {
      for(int base=0;base<rows.length();base+=29) {
        int number=base/29+1;
        PdfDocument.Page page=doc.startPage(new PdfDocument.PageInfo.Builder(595,842,number).create());
        try {
          Canvas c=page.getCanvas();
          ink.setColor(0xff183f36);
          ink.setTextSize(21);
          c.drawText("ShiftCheck   /   Week of "+start,32,49,ink);
          ink.setTextSize(13);
          c.drawText("After costs, before tax: "+currency+" "+net,32,75,ink);
          ink.setTextSize(10);
          ink.setFakeBoldText(true);
          for(int k=0;k<6;k++) c.drawText(header[k],x[k],110,ink);
          ink.setFakeBoldText(false);
          for(int i=base;i<Math.min(base+29,rows.length());i++) {
            int y=134+(i-base)*23;
            JSONArray row=rows.getJSONArray(i);
            for(int k=0;k<6;k++) {
              float width=(k<5?x[k+1]:565)-x[k]-5;
              String text=row.getString(k).replace('\n',' ');
              ink.setTextSize(10);
              if(k==1) text=TextUtils.ellipsize(text,ink,width,TextUtils.TruncateAt.END).toString();
              else if(ink.measureText(text)>width) ink.setTextSize(10*width/ink.measureText(text));
              c.drawText(text,x[k],y,ink);
            }
          }
          ink.setTextSize(10);
          c.drawText("Planned shifts   /   Paid minutes   /   "+currency+"   /   Page "+number,32,808,ink);
        } finally { doc.finishPage(page); }
      }
      doc.writeTo(stream);
    }
  }
}
