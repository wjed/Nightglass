const {session}=require('./browser.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');

session(async({page,shot,wait,size})=>{
  const click=s=>page.click(s);
  const text=s=>page.$eval(s,e=>e.innerText);
  const count=s=>page.$$eval(s,els=>els.length);
  const close=()=>page.keyboard.press('Escape');
  const find=v=>page.$eval('#findArchive',(el,x)=>{el.value=x;el.dispatchEvent(new Event('input',{bubbles:true}))},v);
  const open=()=>click('#compareButton');
  const years=()=>page.$$eval('#compareYears tbody tr',rows=>rows.map(r=>Array.from(r.cells,c=>c.textContent)));
  const freeze=k=>click('[data-freeze="'+k+'"]');
  const values=()=>page.$$eval('[data-set] b',els=>els.map(e=>Number(e.innerText.replaceAll(',',''))));
  const fit=()=>page.$eval('#compareDialog',e=>e.scrollWidth<=e.clientWidth+1);
  const reload=async()=>{await page.reload();await page.waitForSelector('#loading[hidden]');await click('#archiveTab')};
  const filter=async(country,category)=>{
    await click('#refine');await page.select('#country',country);await page.select('#category',category);await click('#applyQuery');
  };
  try{
    await click('#archiveTab');await click('#byCase');await find('#3158');
    await filter('CA','Critical infrastructure');await open();await freeze('a');await close();
    await filter('US','State institutions / political system');await open();await freeze('b');
    assert.deepEqual(await values(),[1,1,1,0,0]);await shot('compare');
    await click('[data-why]');
    const side=k=>'#matchedBody [data-side="'+k+'"]';
    assert.match(await text(side('a')),/3158_1_0/);assert.doesNotMatch(await text(side('a')),/United States/);
    assert.match(await text(side('b')),/3158_0_0/);assert.doesNotMatch(await text(side('b')),/Canada/);
    await shot('why');await size(390,844);await shot('why-small');
    assert.ok(await page.$eval('#receiverMatch',e=>e.scrollWidth<=e.clientWidth+1));
    await close();await size(1440,900);
    await click('[data-set="onlyA"]');assert.match(await text('#compareList'),/No incidents/);
    await click('[data-set="shared"]');await click('[data-view="a"]');
    assert.equal(await count('[data-point="CA"]'),1);assert.equal(await count('[data-point="US"]'),0);
    await click('#archiveBack');await click('#resetSearch');await reload();await open();
    assert.deepEqual(await values(),[1,1,1,0,0]);
    assert.deepEqual(await years(),[['Unknown','1','1']]);
    await click('[data-why]');assert.match(await text(side('a')),/3158_1_0/);await close();
    await click('[data-view="b"]');
    assert.equal(await count('[data-point="US"]'),1);assert.equal(await count('[data-point="CA"]'),0);
    await click('#archiveBack');await open();await click('#pairCase');
    assert.equal(await text('#savedCount'),'0');
    const dir=fs.mkdtempSync(path.resolve('.cache','pair-test-'));
    const client=await page.createCDPSession();
    await client.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
    await click('#exportHTML');await click('#exportJSON');
    for(let n=0;n<60&&fs.readdirSync(dir).filter(f=>/\.(json|html)$/.test(f)).length<2;n++)await wait(100);
    const file=ext=>path.join(dir,fs.readdirSync(dir).find(f=>f.endsWith(ext)));
    const json=JSON.parse(fs.readFileSync(file('.json'),'utf8'));
    const p=json.comparison;
    assert.deepEqual(p.startYears.rows,[{year:'Unknown',a:1,b:1}]);
    assert.deepEqual(p.startYears.denominators,{a:1,b:1});
    assert.deepEqual(p.matchedReceivers,[{id:3158,
      a:{scope:'filtered',rows:[{id:'3158_1_0',country:'Canada',category:'Critical infrastructure'}]},
      b:{scope:'filtered',rows:[{id:'3158_0_0',country:'United States',category:'State institutions / political system'}]}}]);
    assert.deepEqual(p.counts,{a:1,b:1,shared:1,onlyA:0,onlyB:0});
    assert.deepEqual(p.shared,[3158]);assert.deepEqual(p.a.resultIds,p.shared);assert.deepEqual(p.b.resultIds,p.shared);
    assert.equal(p.a.query.country,'CA');assert.equal(p.b.query.country,'US');
    assert.equal(p.dataset.doi,json.source.doi);assert.equal(p.dataset.version,'1.2.0');
    const out=await page.browser().newPage();
    await out.goto(pathToFileURL(file('.html')).href);
    const body=await out.$eval('body',e=>e.innerText);
    for(const x of ['Frozen query comparison','Canada (CA)','United States (US)','different receiver rows','attack rates','CC BY 4.0'])assert.ok(body.includes(x),x);
    assert.deepEqual(await out.$$eval('.pairYears tbody tr>*',cells=>cells.map(c=>c.textContent)),['Unknown','1','1']);
    await out.click('.rowEvidence summary');
    assert.match(await out.$eval('[data-side="a"]',e=>e.innerText),/3158_1_0/);
    assert.match(await out.$eval('[data-side="b"]',e=>e.innerText),/3158_0_0/);
    await out.close();await close();
    await click('#resetSearch');await find('CA');await open();await freeze('a');await freeze('a');await close();
    await find('US');await open();await freeze('b');await freeze('b');
    const [a,b,x,y,z]=await values();assert.ok(x&&y&&z);assert.equal(x+y,a);assert.equal(x+z,b);
    await click('[data-set="b"]');await click('[data-step="1"]');assert.match(await text('.pairNav'),/13–24/);
    await click('[data-set="onlyB"]');assert.equal(await count('[data-view="a"]'),0);
    await click('[data-set="shared"]');await shot('overlap');assert.ok(await fit());
    await click('#compareYears summary');await shot('years');
    await size(390,844);assert.ok(await fit());await shot('years-small');
    await click('#compareYears summary');await shot('compare-small');
    await click('[data-set="onlyA"]');assert.equal(await count('[data-view="b"]'),0);
    await size(360,740);assert.ok(await fit());await click('[data-restore="a"]');
    assert.equal(await page.$eval('#findArchive',e=>e.value),'CA');
    await size(1440,900);await find('#9999999');await open();await freeze('a');await freeze('a');
    assert.deepEqual(await values(),[0,b,0,0,b]);await close();await reload();await open();
    assert.deepEqual(await values(),[0,b,0,0,b]);
    assert.ok((await years()).every(r=>r[1]==='0'));
    assert.equal(await count('[data-why]'),0);
    await close();await find('#11');await open();
    for(const k of ['a','b']){await freeze(k);await freeze(k)}
    assert.deepEqual(await values(),[1,1,1,0,0]);await click('[data-why]');
    for(const k of ['a','b']){
      assert.match(await text(side(k)),/No receiver constraint/);
      assert.equal(await count(side(k)+' li'),6);
      assert.match(await text(side(k)),/11_0_0/);assert.match(await text(side(k)),/11_0_1/);
    }
    await close();
    await click('#pairCase');await click('#emptyCase');await click('#confirmAction');await close();
    await reload();await open();assert.equal(await count('[data-set]'),0);
    console.log('Both #3158 views, local reload, HTML/JSON, replacement, pages, narrow display, empty snapshot and clear passed.',{a,b,x,y,z});
  }catch(e){await shot('compare-error');throw e}
}).catch(err=>{console.error(err);process.exitCode=1});
