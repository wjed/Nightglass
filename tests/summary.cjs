const {session}=require('./browser.cjs');
const assert=require('node:assert/strict');

session(async({page,shot,size})=>{
  const click=s=>page.click(s);
  const text=s=>page.$eval(s,e=>e.innerText);
  const count=s=>page.$$eval(s,els=>els.length);
  const find=value=>page.$eval('#findArchive',(e,v)=>{
    e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));
  },value);
  const close=()=>page.keyboard.press('Escape');
  const summary=()=>click('#breakdownButton');
  const unknown='[data-bucket="year"][data-value="blank"]';
  const critical='[data-bucket="category"][data-value="Critical infrastructure"]';
  const fit=()=>page.$eval('#querySummary',el=>el.scrollWidth<=el.clientWidth+1);
  try{
    await click('#archiveTab');await summary();
    assert.equal(await text('.summaryScope strong'),'2,889');
    assert.equal(await text(unknown+' b'),'81');
    assert.ok(await fit());await shot('summary');
    await click(unknown);assert.equal(await text('#metric'),'81');
    assert.equal(await text('#logCount'),'81');
    await click('#undoBucket');assert.equal(await text('.summaryScope strong'),'2,889');
    await close();await click('#byCase');await find('#3158');await summary();
    assert.equal(await count('[data-bucket="category"]'),2);
    await click(critical);
    assert.equal(await text('#logCount'),'1');
    assert.match(await text('[data-case="3158"]'),/Canada/);
    await click('[data-case="3158"]');
    assert.equal(await count('[data-point="CA"]'),1);assert.equal(await count('[data-point="US"]'),0);
    await click('.citations summary');assert.equal(await count('.citations a'),3);
    await shot('citations');await click('#archiveBack');await click('#resetSearch');await click('#byCase');
    for(const [id,total] of [[1928,0],[3431,2]]){
      await find('#'+id);await click('[data-case="'+id+'"]');await click('.citations summary');
      assert.equal(await count('.citations a'),total);
      assert.match(await text('.citations'),id===1928?/Unavailable/:/JSON lists three/);
      await click('#archiveBack');
    }
    await find('#999999');await summary();
    assert.equal(await text('.summaryScope strong'),'0');assert.equal(await count(unknown+':disabled'),1);
    assert.equal(await count('[data-bucket="category"]'),0);assert.doesNotMatch(await text('#summaryBody'),/NaN|Infinity/);
    await close();await find('#2');await summary();
    assert.equal(await text('.summaryScope strong'),'1');
    assert.equal(await count('[data-bucket="category"]'),3);
    await close();await click('#resetSearch');await size(390,844);
    if(!await page.$eval('#breakdownButton',e=>e.getBoundingClientRect().left<innerWidth&&e.getBoundingClientRect().top<innerHeight&&e.offsetWidth))await click('#openLog');
    await summary();assert.ok(await fit());await shot('summary-small');
    await page.$eval('#querySummary',e=>e.scrollTop=e.scrollHeight);
    await shot('summary-small-bottom');await click(critical);
    assert.equal(await text('#logCount'),'1,071');
    console.log('Summary counts, undo, filtered map, references, empty state, mobile drill passed.');
  }catch(e){await shot('summary-error');throw e}
}).catch(e=>{console.error(e);process.exitCode=1});
