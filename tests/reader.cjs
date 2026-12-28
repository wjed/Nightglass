// Default exercise uses the offline recording. --live submits exactly one question and one brief.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const fixture=process.argv.includes('--fixture');
const live=process.argv.includes('--live')||fixture;
if(live)process.env.NIGHTGLASS_URL='http://127.0.0.1:8766';
const {session:run}=require('./browser.cjs');
run(async({page,shot,wait,size})=>{
  const click=k=>page.click('#dossier [data-do="'+k+'"]');
  const reader=k=>page.click('[data-reader="'+k+'"]');
  const text=(s='#caseAI')=>page.$eval(s,e=>e.innerText);
  const requestLog=[];
  if(fixture){
    // Browser integration without sending anything to a model.
    const index=JSON.parse(fs.readFileSync('.cache/bank-documents/index.json'));
    await page.setRequestInterception(true);
    page.on('request',r=>{
      if(r.method()!=='POST')return r.continue();
      const request=JSON.parse(r.postData());
      const row=index.passages.A144;
      const reply={...request,question:undefined,provider:'Test fixture',createdAt:new Date().toISOString(),
        documents:index.documents,passages:Object.keys(index.passages),context:{A144:row.text},
        points:[{source:'affidavit',ref:'A144',claim:'Test finding about Sri Lanka',place:'LK',
          locator:row.locator,extract:'was stopped by the recipient bank'}],gap:'Test limitation',followUp:'Review only.'};
      r.respond({status:200,contentType:'application/json',body:JSON.stringify(reply)});
    });
  }
  page.on('request',r=>{if(r.method()==='POST')requestLog.push(JSON.parse(r.postData()))});
  const check=async name=>{
    const data=await page.evaluate(()=>{
      const bars=['#caseScroll','#fileActions','#caseAtlas','.fileTop','.fileFoot'];
      const overflow=bars.filter(s=>{const e=document.querySelector(s);return e.scrollWidth>e.clientWidth+1});
      const out=[...document.querySelectorAll('#dossier button')].filter(e=>{
        const r=e.getBoundingClientRect();return !!r.width&&(r.x<0||r.right>innerWidth+1);
      }).map(el=>el.innerText);
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      const a=rect('#caseAtlas'),b=rect('#maptools'),panel=rect('#filePanel');
      const collision=(x,y)=>x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top;
      return {overflow,out,collision:collision(a,b)||collision(a,panel),width:innerWidth,height:innerHeight}
    });
    assert.ok(!data.overflow.length&&!data.out.length&&!data.collision,name+JSON.stringify(data));
  };
  const reply=async()=>{
    await page.waitForSelector('.aiResult,#caseAI [role="alert"]',{timeout:120000});
    if(await page.$('#caseAI [role="alert"]'))throw Error(await text('#caseAI [role="alert"]'));
    assert.ok(await page.$('.aiResult article'));
    await wait(1760);
  };
  const capture=async name=>{await page.mouse.move(1,1);await wait(300);await shot((fixture?'fixture':live?'live':'offline')+name)};
  await capture('Home');
  assert.match(await text(),live?/LIVE/i:/OFFLINE/i);
  for(const [k,v] of [['US','United States'],['PH','Philippines'],['LK','Sri Lanka'],['BD','Bangladesh']]){
    await click('place-'+k);
    assert.ok((await text('#fileContext')).toLowerCase().includes(v.toLowerCase()));
  }
  await click('tour');assert.match(await text('#fileContext'),/United States/i);
  await wait(4650);assert.match(await text('#fileContext'),/Philippines/i);
  await click('tour');assert.match(await text('#caseAtlas'),/Tour/);
  console.log('All four country buttons, timed globe tour and stop passed.');
  if(live){
    await reader('scope');
    assert.match(await text(),/5 records/);
    await page.type('#caseQuestion','What happened to the $20 million sent to Sri Lanka?');
    await page.keyboard.press('Enter');
    if(!fixture){await page.waitForSelector('.aiPending');await capture('Waiting')}
  }else await reader('record');
  await reply();await capture('Answer');
  assert.match(await text(),live?/Sri Lanka|recipient/i:/authentication/i);
  if(live)assert.ok(await page.$('.aiResult q'));
  await page.click('.aiEvidence [data-do]');
  assert.ok(await page.$('#reader details[open]'));
  if(live){
    assert.equal(await text('#reader mark'),await text('.aiResult q'));
    await capture('Source');
  }
  await page.keyboard.press('Escape');
  await page.click('.aiEvidence [data-reader]');await wait(300);
  await check('answer');
  if(live){
    await reader('focus');assert.match(await page.$eval('#caseQuestion',e=>e.value),/Sri Lanka/);
    await page.click('.askBox button');
  }else{
    await reader('clear');await click('step2');await click('compare');await click('step4');await reader('record');
  }
  await reply();await capture('Brief');
  assert.match(await text(),/Supervisor draft/);
  assert.equal(requestLog.length,live?2:0);
  assert.ok(requestLog.every(r=>Object.keys(r).sort().join(',')==='include,kind,lead,question'));
  const folder=fs.mkdtempSync(path.resolve('.cache','review-export-'));
  const client=await page.createCDPSession();
  await client.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:folder});
  await click('html');await click('json');
  for(let i=0;i<80&&fs.readdirSync(folder).filter(s=>/\.(html|json)$/.test(s)).length<2;i++)await wait(100);
  const read=ext=>fs.readFileSync(path.join(folder,fs.readdirSync(folder).find(n=>n.endsWith(ext))),'utf8');
  const html=read('html'),data=JSON.parse(read('json'));
  assert.equal(!!data.aiDraft.recorded,!live);assert.equal(data.aiDraft.kind,'brief');
  assert.ok(!data.aiDraft.question&&!data.aiDraft.context);
  assert.match(html,/Supervisor draft/);assert.doesNotMatch(html,/No model ran|<script|undefined/);
  assert.ok(data.aiDraft.points.every(p=>data.sources[p.source]));
  if(live){
    const index=JSON.parse(fs.readFileSync('.cache/bank-documents/index.json'));
    for(const p of data.aiDraft.points)assert.ok(index.passages[p.ref].text.includes(p.extract));
    assert.equal(Object.keys(data.aiDraft.documents).length,5);
  }
  console.log('Cited question, source, globe focus, brief and both exports passed.',fixture?'Fixture':live?'Live':'Replay');
  for(const [w,h] of [[1366,768],[1280,720],[1024,768],[960,720],[820,780],[761,620],[390,844],[360,740],[320,644],[844,390],[600,360]]){
    await size(w,h);await check('draft');
    if(w===390)await capture('PhoneBrief');
    await click('step0');await check('intake');
    if(w===1280)await capture('Laptop');
    if(w===390)await capture('Phone');
    await click('step4');
  }
  await click('step2');await click('without');await click('step4');
  assert.ok(!await page.$('.aiResult'));assert.doesNotMatch(await text('#fileActions'),/AI brief/);
  await page.reload();await page.waitForSelector('#loading[hidden]');
  assert.ok(!await page.$('.aiResult'));
  console.log('Intake and draft viewport checks, withdrawal and reload passed.');
},'#bank').catch(e=>{console.error(e);process.exitCode=1});
