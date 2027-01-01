// Run with Node and Playwright. Set SHOTS to a directory for listing previews.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
 try {
 const p=await browser.newPage({viewport:{width:396,height:704},deviceScaleFactor:3,isMobile:true});
 p.setDefaultTimeout(4000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>window.Device={read:()=>'',save:()=>true,action:(k,v)=>window.last=[k,JSON.parse(v)]});
 await p.goto(pathToFileURL(path.resolve(__dirname,'../app/src/main/assets/index.html')).href);
 const click=id=>p.locator('[data-do="'+id+'"]').first().click();
 const set=mode=>p.evaluate(m=>receive('billing',JSON.stringify({mode:m,prices:{monthly:'£2.49',yearly:'£20',lifetime:'£40'}})),mode);
 const shot=async name=>{
   if(!process.env.SHOTS)return;
   await p.waitForTimeout(400);
   await p.screenshot({path:path.join(process.env.SHOTS,name+'.png')});
 };
 await shot('01-welcome');
 await click('finish');
 await set('preview');
 await click('tab:2');
 assert.match(await p.innerText('main'),/Pro preview/);
 await click('tab:0');
 await set('disabled');
 await shot('02-check');
 await click('review');
 await shot('03-reply');
 await click('commit');
 await click('close');
 await click('tab:2');
 await click('pro');
 assert.equal(await p.locator('[data-do^="buy:"]').count(),0);
 await set('free');
 assert.match(await p.innerText('#sheet'),/£2.49/);
 await click('buy:monthly');
 assert.deepEqual(await p.evaluate(()=>last),['buy',{id:'monthly'}]);
 await set('pending');
 assert.equal(await p.locator('[data-do^="buy:"]').count(),0);
 await click('restore');
 assert.equal(await p.evaluate(()=>last[0]),'restore');
 await set('owned');
 await click('openWeekly');
 assert.match(await p.innerText('main'),/Per paid hour/);
 for(const format of ['csv','pdf']){
   await click('file:'+format);
   const [k,v]=await p.evaluate(()=>last);
   assert.equal(k,'reportFile');
   assert.equal(v.format,format);
   assert.equal(v.net,'63.00');
   assert.equal(v.rows[0][5],'63.00');
 }
 await p.evaluate(()=>{
   const r=state.records[0];
   for(const [i,g] of [[1,62],[2,105],[3,44]])state.records.push({...r,date:addDay(r.date,-7*i),gross:g});
   report();scrollTo(0,0);
 });
 await shot('04-week');
 await p.locator('[data-do="file:csv"]').evaluate(b=>b.closest('.card').scrollIntoView({block:'center'}));
 await shot('05-insights');
 await p.setViewportSize({width:320,height:700});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await set('offline');
 assert.equal(await p.locator('[data-do^="file:"]').count(),0);
 await p.evaluate(()=>receive('limit',''));
 assert(await p.isVisible('#proPanel'));
 assert.deepEqual(errors,[]);
 console.log('Pro UI, prices, purchase request, pending, restore, report payloads and locked states passed.');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
