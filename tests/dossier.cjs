const {session}=require('./browser.cjs');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');

session(async({page,shot,wait,size})=>{
  const click=k=>page.click('#dossier [data-do="'+k+'"]');
  const text=()=>page.$eval('#fileBody',e=>e.innerText);
  const see=async k=>{await page.mouse.move(5,5);await wait(970);await shot(k)};
  const layout=async (key,fit=false)=>{
    const box=await page.evaluate(()=>{
      const panel=document.querySelector('#filePanel'),body=document.querySelector('#fileBody');
      const els=[panel,body,...document.querySelectorAll('.fileTop,#fileTabs,#fileActions,.fileFoot')];
      return {width:innerWidth,height:innerHeight,
        extra:body.scrollHeight-body.clientHeight,
        overflow:els.some(e=>e.scrollWidth>e.clientWidth+1),
        outside:[...document.querySelectorAll('#dossier button')].some(e=>{
          const r=e.getBoundingClientRect();return !!r.width&&(r.x<0||r.right>innerWidth+1);
        })};
    });
    assert.ok(!box.overflow&&!box.outside,key+JSON.stringify(box));
    if(fit&&box.extra>1)console.log('Scroll',key,box);
    assert.doesNotMatch(await text(),/undefined|\[object Object\]/);
    return box.extra;
  };
  const download=async()=>{
    const folder=fs.mkdtempSync(path.resolve('.cache','public-test-'));
    const client=await page.createCDPSession();
    await client.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:folder});
    await click('html');await click('json');
    for(let i=0;i<60&&fs.readdirSync(folder).filter(s=>/\.(html|json)$/.test(s)).length<2;i++)await wait(100);
    const file=ext=>path.join(folder,fs.readdirSync(folder).find(s=>s.endsWith(ext)));
    const result=JSON.parse(fs.readFileSync(file('json'),'utf8'));
    const tab=await page.browser().newPage(),req=[];
    tab.on('request',r=>req.push(r.url()));
    await tab.goto(pathToFileURL(file('html')).href);
    assert.equal(req.length,1);
    const body=await tab.$eval('body',e=>e.innerText);
    assert.match(body,/10.5281\/zenodo.11108195/);
    assert.match(body,/CC BY 4.0/);
    assert.equal(await tab.$$eval('img,script',e=>e.length),0);
    await tab.setViewport({width:1060,height:865});
    await tab.screenshot({path:'.cache/'+(result.linkage.length?'publicBrief':'limitedBrief')+'.png'});
    await tab.emulateMediaType('print');
    assert.ok(await tab.$eval('body',e=>e.scrollWidth<=innerWidth+1));
    await tab.close();await client.detach();
    return {result,body};
  };

  await see('nightglass');
  await layout('opening',true);
  assert.match(await text(),/The Lazarus file/);
  await click('sources');
  assert.equal(await page.$$eval('#reader a[href*="#page="]',els=>els.length),3);
  await page.keyboard.press('Escape');
  // Project the US receiver using an independent forward orthographic transform.
  const b=await page.$eval('#viewport',el=>el.getBoundingClientRect().toJSON());
  const rad=Math.PI/180,r=Math.min(b.width*.49,b.height*.478)*1.01;
  const phi=39.538479*rad,d=(-97.482602+5)*rad,a=46*rad;
  const x=b.x+b.width/2+r*Math.cos(phi)*Math.sin(d);
  const y=b.y+b.height/2-r*(Math.sin(phi)*Math.cos(a)-Math.cos(phi)*Math.sin(a)*Math.cos(d));
  await page.mouse.move(x,y);
  assert.match(await page.$eval('#tooltip',el=>el.innerText),/Sony Pictures/);
  await page.mouse.click(x,y);await see('nightglassEvidence');
  assert.match(await text(),/contested attribution/);
  await page.click('.trail summary');
  assert.match(await text(),/644_0_0/);
  await click('inspect');assert.equal(await page.$eval('#metric',e=>e.textContent),'#644');
  assert.deepEqual(await page.$$eval('[data-point]',es=>es.map(e=>e.dataset.point)),['US']);
  await page.click('#openFile');await click('next');
  await page.click('.trail summary');
  assert.match(await text(),/842_0_1/);assert.match(await text(),/842_0_0/);
  await click('next');await page.click('.trail summary');
  assert.match(await text(),/1016_9_1 · 1016_9_3/);assert.match(await text(),/Unknown/);
  await click('next');await see('nightglassLink');
  await click('impact');assert.match(await text(),/Brief the impacts separately/);
  await click('court');assert.match(await text(),/One prosecution/);
  await click('stage2');await see('nightglassJudgment');
  await layout('judgment',true);
  const full=await download();
  assert.deepEqual(full.result.ids,[644,842,1016]);assert.equal(full.result.analystNote,'');
  assert.match(full.body,/16703/);assert.match(full.body,/1016_9_3/);assert.match(full.body,/presumed innocent/);
  for(const [i,n] of [1,6,13].entries()){
    await page.keyboard.press('ArrowRight');
    await layout('act '+n,true);
    assert.match(await text(),new RegExp('p. '+(16+i)+' · Act '+n));
    assert.ok((await page.$eval('#fileBody .alleged a',e=>e.href)).endsWith('#page='+(16+i)));
    if(i===1)await see('nightglassAct');
  }
  await click('next');await layout('recommendation',true);
  assert.match(await text(),/independent corroboration/);
  await page.keyboard.press('ArrowLeft');await click('inspectSlide');
  assert.match(await text(),/WannaCry/);
  await click('pin');await click('next');
  await click('impact');await click('toggle1');
  assert.ok(await page.$eval('[data-do="toggle0"]',e=>e.disabled));
  await click('editNote');
  const note='Verify scope <img src=x onerror=alert(1)> & timing';
  await page.keyboard.sendCharacter(note);
  await click('stage2');
  assert.match(await text(),/Brief the documented impact/);
  await click('slide2');assert.ok(!(await text()).includes(note));
  await click('stage1');await page.click('#shareNote');
  await click('stage2');await click('slide2');
  assert.ok((await text()).includes(note));
  const subset=await download();
  assert.equal(subset.result.analystNote,note);
  assert.deepEqual(subset.result.ids,[644]);
  assert.ok(subset.body.includes(note));assert.doesNotMatch(subset.body,/WannaCry|Bangladesh|Indictment|1016_9_3/);
  assert.ok(!JSON.stringify(subset.result).includes('justice.gov'));
  await page.reload();await page.waitForSelector('#loading[hidden]');
  await click('stage1');await click('read3');
  assert.equal(await page.$eval('#fileNote',el=>el.value),note);
  assert.ok(!await page.$eval('#shareNote',el=>el.checked));
  assert.match(await text(),/Brief the documented impact/);
  await click('court');await click('toggle1');await click('toggle2');
  await click('stage0');
  console.log('Globe pick, archive jump, public citations, full and restricted brief, safe exports, scope and reload passed.');
  for(const [w,h] of [[1920,1080],[1366,768],[1024,768],[820,780],[390,844],[360,740],[844,390]]){
    await size(w,h);await click('stage0');await layout('home',w>=1000);
    if(w===390)await see('nightglassPhone');
    await click('read1');await layout('evidence');
    await click('read3');await layout('test');
    await click('stage2');await layout('opening',w>=1000);
    for(let i=1;i<=4;i++){
      await click('next');await layout('slide '+i,w>=1000);
      if(i===2&&w===1366)await see('nightglassLaptop');
      if(i===3&&w===390)await see('nightglassBriefPhone');
    }
  }
  await size(1440,900);await click('explore');
  await page.click('#archiveTab');await page.click('#ic3Tab');assert.equal(await page.$eval('#metric',e=>e.innerText),'50,422');
  await page.click('#simTab');assert.equal(await page.$eval('#metric',e=>e.innerText),'42');
  await page.click('#openFile');await click('home');
  assert.match(await text(),/The Lazarus file/);
  console.log('7 viewports, no horizontal overflow, explorer modes and re-entry passed.');
},'').catch(e=>{console.error(e);process.exitCode=1});
