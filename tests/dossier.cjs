const {session}=require('./browser.cjs');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');

session(async({page,shot,wait,size})=>{
  const click=k=>page.click('#dossier [data-do="'+k+'"]');
  const text=(s='#fileBody')=>page.$eval(s,e=>e.innerText);
  const capture=async name=>{await page.mouse.move(1,1);await wait(1090);await shot('file'+name)};
  const layout=async stage=>{
    const box=await page.evaluate(()=>{
      const bars=['.fileTop','#caseScroll','#fileSteps','#fileActions','.fileFoot'];
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      const [a,b,c]=['.fileBrand','#fileSteps','.caseTools'].map(rect);
      const extra=bars.filter(s=>{const e=document.querySelector(s);return e.scrollWidth>e.clientWidth+1});
      const buttons=[...document.querySelectorAll('#dossier button')].filter(e=>{
        const r=e.getBoundingClientRect();return !!r.width&&(r.x<0||r.right>innerWidth+1);
      }).map(el=>el.dataset.do);
      return {w:innerWidth,h:innerHeight,extra,buttons,overlap:b.top<a.bottom-1&&(a.right>b.left||b.right>c.left),scroll:document.querySelector('#caseScroll').scrollHeight-document.querySelector('#caseScroll').clientHeight};
    });
    assert.ok(!box.extra.length&&!box.buttons.length&&!box.overlap,stage+JSON.stringify(box));
    if(box.w>=1200&&box.h>=720&&box.scroll>3)console.log('Vertical scroll',stage,box);
    assert.doesNotMatch(await text('#dossier'),/undefined|\[object Object\]|AI handoff|Explorer|Sony Pictures|WannaCry|Lazarus/);
  };
  const download=async label=>{
    const folder=fs.mkdtempSync(path.resolve('.cache','bank-test-'));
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
    assert.match(body,/10.5281\/zenodo.11108195/);assert.match(body,/CC BY 4.0/);
    assert.match(body,/842_0_1/);assert.match(body,/842_0_0/);
    assert.equal(await tab.$$eval('img,script',es=>es.length),0);
    await tab.setViewport({width:1040,height:908});
    await tab.screenshot({path:'.cache/'+label+'.png'});
    await tab.emulateMediaType('print');
    assert.ok(await tab.$eval('body',e=>e.scrollWidth<=innerWidth+1));
    await tab.close();await client.detach();
    return {result,body,html:fs.readFileSync(file('html'),'utf8')};
  };
  await capture('Intake');await layout('intake');
  assert.match(await text(),/Bangladesh Bank/);
  assert.match(await text('#caseAI'),/File search/);
  assert.deepEqual(await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.filter((id,i)=>ids.indexOf(id)!==i)}),[]);
  // Independent orthographic projection of the archive country marker.
  const b=await page.$eval('#viewport',el=>el.getBoundingClientRect().toJSON());
  const rad=Math.PI/180,r=Math.min(b.width*.49,b.height*.478)*1.02;
  const phi=24.214956*rad,d=(89.684963-101)*rad,a=24.21*rad;
  const x=b.x+b.width/2+r*Math.cos(phi)*Math.sin(d);
  const y=b.y+b.height/2-r*(Math.sin(phi)*Math.cos(a)-Math.cos(phi)*Math.sin(a)*Math.cos(d));
  await page.mouse.move(x,y);
  assert.match(await text('#tooltip'),/Bangladesh Bank · Case #842/);
  await page.mouse.click(x,y);
  assert.match(await text('#reader .caseDocs details[open]'),/Act 6/);
  assert.equal(await page.$$eval('#reader .caseDocs details',els=>els.length),6);
  await page.keyboard.press('Escape');
  await click('next');await capture('Payments');
  assert.match(await text(),/\$101M sent/);assert.match(await text('#caseAI'),/Structured Outputs/);
  for(const [i,name] of ['United States','Philippines','Sri Lanka'].entries()){
    await click('pay'+i);
    assert.ok((await text('#fileContext')).toLowerCase().includes(name.toLowerCase()));
    await page.click('#aiDetail summary');
    assert.ok((await text('#aiDetail pre')).includes([951,81,20][i]));
    await page.click('#aiDetail summary');
  }
  await click('next');await capture('Withheld');
  assert.match(await text(),/Unknown/);assert.match(await text('#caseAI'),/Astra/);
  await click('compare');await capture('Review');
  assert.match(await text(),/\$81M/);
  assert.match(await text('#casePassage'),/never reached/);
  await page.click('#casePassage button');
  assert.ok((await page.$eval('#reader details[open] a',el=>el.href)).endsWith('#page=60'));
  await page.keyboard.press('Escape');await click('next');await capture('Leads');
  assert.match(await text(),/58.2M/);
  assert.match(await text('#caseAI'),/Function calling/);
  await click('next');await capture('Brief');
  assert.match(await text(),/\$81M in initial losses/);
  assert.match(await text('#caseAI'),/Responses API/);
  const full=await download('bankReport');
  assert.equal(full.result.assessment.initial,81);assert.equal(full.result.assessment.net,null);
  assert.equal(full.result.record.id,842);assert.equal(full.result.analystNote,'');
  assert.match(full.html,/#page=60/);assert.match(full.body,/presumed innocent/);
  await click('step2');await click('without');
  await page.click('#aiDetail summary');assert.match(await text('#aiDetail pre'),/"initial_loss_usd_m": null/);
  await click('next');await click('lead-recovery');
  await page.click('.leadNote summary');await page.focus('#fileNote');
  const note='DEMO <img src=x onerror=alert(1)> & timing';
  await page.keyboard.sendCharacter(note);
  await click('next');assert.doesNotMatch(await text(),/DEMO/);
  await click('step3');await page.click('.leadNote summary');await page.click('#shareNote');
  await click('next');
  assert.ok((await text()).includes(note));
  assert.doesNotMatch(await text(),/\$81M in initial losses/);
  const narrow=await download('bankRestricted');
  assert.equal(narrow.result.analystNote,note);assert.equal(narrow.result.assessment.initial,null);
  assert.ok(narrow.body.includes(note));
  assert.doesNotMatch(narrow.html,/#page=60|stopped|\$58.2M|initial losses|<img/);
  assert.equal(narrow.result.lead.code,'BD');
  await page.reload();await page.waitForSelector('#loading[hidden]');
  await click('step2');assert.match(await text(),/Unknown/);
  await page.keyboard.press('ArrowRight');
  assert.match(await text(),/reconciliation/);
  assert.equal(await page.$eval('#fileNote',e=>e.value),note);
  assert.ok(!await page.$eval('#shareNote',e=>e.checked));
  await click('step2');await click('with');await click('step4');await click('replay');
  assert.match(await text(),/Bangladesh Bank/);
  await click('step2');assert.match(await text(),/Unknown/);
  await click('compare');await click('next');assert.match(await text(),/58.2M/);
  assert.equal(await page.$eval('#fileNote',e=>e.value),note);
  assert.ok(!await page.$eval('#shareNote',e=>e.checked));
  await page.keyboard.press('Escape');
  assert.match(await text(),/Bangladesh Bank/);
  console.log('Globe marker, documentary evidence, three payment roles, five integrated workflows, source withdrawal, leads, persistence and HTML/JSON exports passed.');
  for(const [w,h] of [[1920,1080],[1366,768],[1280,720],[1024,768],[960,720],[820,780],[761,620],[390,844],[360,740],[320,644],[844,390],[600,360]]){
    await size(w,h);
    for(let i=0;i<5;i++){
      await click('step'+i);await layout(i);
      if(i===0&&w===390)await capture('Phone');
      if(i===2&&w===390)await capture('PhoneReview');
      if(i===4&&w===1366)await capture('Laptop');
      if(w===1280&&i===2)await capture('Screen');
      if(i===2&&w===390){await page.click('#aiDetail summary');await wait(150);await layout('detail');await shot('phoneDetail')}
    }
  }
  console.log('All stages at 12 desktop, tablet, phone and landscape sizes passed.');
},'#bank').catch(e=>{console.error(e);process.exitCode=1});
