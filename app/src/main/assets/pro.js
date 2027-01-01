'use strict';
let plan = { mode: 'offline', prices: {} };
const tiers = {monthly:'Monthly', yearly:'Yearly', lifetime:'Lifetime'};
function billingUpdate(data) {
  plan = JSON.parse(data);
  if ($('proPanel')) showPro();
  if (page === 2) report();
}
function showPro() {
  const active = ['owned','preview'].includes(plan.mode);
  const options = Object.entries(tiers).filter(([id]) => plan.prices[id]);
  const status = {
    offline: 'Connect to Google Play to check purchases and prices.',
    preview: 'Developer preview. Pro reports are unlocked for testing. No money will be charged.',
    disabled: 'Purchases are off in this build. All existing tools and unlimited scans remain free.',
    pending: 'Payment pending. Pro will unlock after Google Play confirms payment.',
    checking: 'Checking Google Play…',
    owned: 'Pro is active. Open Weekly to explore reports and save files.',
    free: 'Free includes five successful scans a day. Manual entry and pasting stay unlimited.'
  };
  modal('ShiftCheck Pro', `<div id="proPanel">
    <div class="hero">${scene}<div class="tag">PRO</div><h2>See what you keep</h2>
    <div class="sub">Four weeks of pay after costs</div></div>
    <p>Compare weeks, check your average pay per paid hour and save your weekly records as PDF or CSV.</p>
    <p class="hint">${status[plan.mode]}</p>
    ${plan.mode === 'free' ? options.map(([id,label]) =>
      btn(label+' · '+esc(plan.prices[id])+(id==='monthly'?' / month':id==='yearly'?' / year':' once'),'buy:'+id,'primary action')).join('') : ''}
    ${plan.mode==='free' && options.some(([id])=>id!=='lifetime') ?
      '<p class="hint">Subscriptions renew automatically at the displayed rate until canceled in Google Play. Lifetime is a single payment.</p>':''}
    ${active ? btn('Open weekly report','openWeekly','primary action'):''}
    ${!['disabled','preview'].includes(plan.mode) ? btn('Restore purchases','restore','outline action')+btn('Manage subscriptions','manage','link action'):''}
    ${btn('Close','close','link action')}</div>`);
}
function insights(w) {
  if (!['owned','preview'].includes(plan.mode)) return '<div class="card"><h2>Four-week earnings</h2><p class="hint">Compare your pay after costs and export a weekly PDF or spreadsheet.</p>'+btn('Explore Pro','pro','soft action','chart')+'</div>';
  const weeks = [-21,-14,-7,0].map(d=>Engine.week(state.records,addDay(w.start,d),currency));
  const peak = Math.max(1,...weeks.map(x=>Math.abs(x.net)));
  const delta = w.net-weeks[2].net;
  return `<div class="card"><h2>Four-week earnings</h2>
    ${plan.mode==="preview" ? '<div class="hint">Pro preview · no charge</div>' : ""}
    <p class="hint">After costs · ${esc(currency)} · weeks starting Monday</p>
    ${weeks.map(x=>line(when(x.start,{month:'short',day:'numeric'}),fmt(x.net,currency))+
      '<div style="height:6px;border-radius:6px;background:var(--line)"><div style="border-radius:6px;height:100%;background:'+(x.net<0?'#cc694f':'#48a37a')+';width:'+100*Math.abs(x.net)/peak+'%"></div></div>').join('')}
    ${line('Change vs last week',(delta>0?'+':'')+fmt(delta,currency))}
    ${line('Per paid hour',w.minutes?fmt(w.net*60/w.minutes,currency):'—')}
    ${line('Per shift',w.items.length?fmt(w.net/w.items.length,currency):'—')}
    ${w.items.length?btn('Save weekly PDF','file:pdf','primary action')+btn('Save weekly CSV','file:csv','outline action'):'<p class="hint">Select a week with saved shifts to export.</p>'}</div>`;
}
function saveReport(format) {
  if(!['owned','preview'].includes(plan.mode)) return showPro();
  const w=Engine.week(state.records,weekDay,currency);
  if(!w.items.length) return notice('No shifts to export.');
  send('reportFile',{format,start:w.start,currency,net:w.net.toFixed(2),
    rows:w.items.map(r=>[r.date,r.name,String(r.paid),r.gross.toFixed(2),r.cost.toFixed(2),(r.gross-r.cost).toFixed(2)])});
}
