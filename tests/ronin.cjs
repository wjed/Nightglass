const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const live=process.argv.includes('--live');
if(live)process.env.NIGHTGLASS_URL='http://127.0.0.1:8766';
const {session}=require('./browser.cjs');
session(async({page,shot,wait,size})=>{
 const click=k=>page.click('#dossier [data-r="'+k+'"]');
 const text=(sel='#fileBody')=>page.$eval(sel,e=>e.innerText);
 const capture=async n=>{await page.mouse.move(1,1);await wait(1740);await shot((live?'aiRonin':'ronin')+n)};
 const read=async()=>{
   await page.waitForSelector('.rResponse,.rError',{timeout:120000});
   if(await page.$('.rError'))throw Error(await text('.rError'));
   assert.ok(await page.$('.rResponse article'));
 };
 const requests=[];
 page.on('request',r=>{if(r.method()==='POST')requests.push(JSON.parse(r.postData()))});
 const layout=async label=>{
   const box=await page.evaluate(()=>{
     const bounds=s=>document.querySelector(s).getBoundingClientRect();
     const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
     const atlas=bounds('#caseAtlas');
     const crowded=overlap(atlas,bounds('#maptools'))||overlap(atlas,bounds('#filePanel'))||
       overlap(bounds('.fileBrand'),bounds('#fileSteps'))||overlap(bounds('.caseTools'),bounds('#fileSteps'));
     const overflow=['#filePanel','#fileActions','#caseScroll','.fileFoot','#caseAtlas'].filter(s=>{
       const e=document.querySelector(s);return e.scrollWidth>e.clientWidth+1
     });
     const out=[...document.querySelectorAll('#dossier button')].filter(b=>{
       const r=b.getBoundingClientRect();return r.width&&(r.x<0||r.right>innerWidth+1);
     }).map(b=>b.dataset.r);
     return [innerWidth,innerHeight,crowded,overflow,out]
   });
   assert.ok(!box[2]&&!box[3].length&&!box[4].length,label+JSON.stringify(box));
 };
 async function download(label){
   const dir=fs.mkdtempSync(path.resolve('.cache','ronin-'));
   const client=await page.createCDPSession();
   await client.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
   await click('json');await click('html');
   for(let i=0;i<60&&fs.readdirSync(dir).filter(f=>/\.(html|json)$/.test(f)).length<2;i++)await wait(100);
   const load=ext=>fs.readFileSync(path.join(dir,fs.readdirSync(dir).find(f=>f.endsWith(ext))),'utf8');
   const result=JSON.parse(load('json')),html=load('html');
   assert.doesNotMatch(html,/<script|undefined|Bangladesh Bank|\[object Object\]/);
   assert.equal(result.worldwideReturned,null);assert.ok(!result.brief?.context);
   for(const r of [result.audit,result.brief])if(r)for(const p of r.points)assert.ok(result.sources[p.source]);
   if(label==='with'){
     assert.equal(result.documentedPools,1);assert.ok(result.brief);assert.match(html,/OpenAI draft/);
     if(!live)assert.equal(result.previousAudit.include,false);
   }else{
     assert.equal(result.documentedPools,0);assert.equal(result.brief,null);assert.equal(result.audit,null);assert.equal(result.previousAudit,null);
     assert.doesNotMatch(html,/Oslo District Court|transferred the entire|6671030|confiscation and transfer/i);
   }
   await client.detach();
 }
 await capture('Home');await layout('home');
 assert.match(await text(),/Ronin Bridge/);
 assert.equal(await page.$$eval('.atlasPlace',els=>els.length),8);
 if(live){
   await page.type('#rQuestion','Read the Dutch source in English. Was the nearly $450 million returned to victims?');
   await page.keyboard.press('Enter');await read();await capture('Question');
   assert.match(await text(),/Dutch|prosecut|launder/i);
   await click('evidence-0');assert.ok(await page.$('#reader mark'));
   await shot('roninDutch');await page.keyboard.press('Escape');
   await click('closeAnswer');console.log('Real question and highlighted original passed.');
 }else{
   assert.equal(await page.$('#rQuestion'),null);
   for(const c of ['US','NL','DE','PL','CH','NO','VN','SG']){
     await click('map-'+c);assert.equal(await page.$eval('[data-r="map-'+c+'"]',b=>b.getAttribute('aria-pressed')),'true');
   }
   await click('tour');await wait(4800);assert.match(await text('#fileContext'),/Netherlands/i);await click('tour');
 }
 await click('next');await capture('Trace');await layout('trace');assert.match(await text(),/USDD/);
 await click('next');await capture('Audit');assert.match(await text(),/Withheld/i);await layout('audit');
 if(!live){
   await click('model-audit');await read();assert.equal(await page.$$eval('.rResponse article',els=>els.length),4);
   await click('sources');assert.equal(await page.$$eval('.caseDocs details',els=>els.length),8);await page.keyboard.press('Escape');
 }
 await click('include');assert.equal(await page.$('.rResponse'),null);
 if(!live){
   await click('model-audit');await read();await capture('Updated');
   assert.match(await text('.rBefore'),/seizing/);assert.match(await text('.rResponse article'),/same pool/);
   assert.equal(await page.$$eval('.rResponse article',els=>els.length),5);
   await click('locate-4');assert.match(await text('#fileContext'),/Norway/i);
 }
 await click('next');await click('model-brief');await read();await capture('Brief');
 await download('with');
 await click('step2');await click('include');await click('next');await download('without');
 console.log('Evidence switch, draft, withheld and full exports passed.',live?'Live':'Offline');
 if(!live){
   for(const [w,h] of [[1440,900],[1280,720],[1102,720],[1024,768],[960,720],[820,780],[761,620],[390,844],[360,740],[320,644],[844,390],[600,360]]){
     await size(w,h);
     for(let i=0;i<4;i++){
       await click('step'+i);await layout('stage '+i);
       if(w===390&&i===0)await capture('Phone');
       if(w===1280&&i===2)await capture('Laptop');
     }
   }
   await click('restart');assert.match(await text(),/Ronin Bridge/);
   assert.equal(requests.length,0);console.log('12 sizes, four stages, no model requests.');
 }else assert.equal(requests.length,2);
},'').catch(e=>{console.error(e);process.exitCode=1});
