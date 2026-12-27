const {session}=require('./browser.cjs');
const assert=require('node:assert/strict');

session(async({page,wait,shot,size})=>{
  const click=s=>page.click(s);
  const text=s=>page.$eval(s,e=>e.innerText);
  const count=s=>page.$$eval(s,els=>els.length);
  const current=async()=>page.$eval('.briefStamp span',e=>e.textContent);
  const key=k=>page.keyboard.press(k);
  const field=(s,value)=>page.$eval(s,(el,x)=>{el.value=x;el.dispatchEvent(new Event('input',{bubbles:true}))},value);
  const point=async(lat,lon)=>{
    const box=await page.$eval('#viewport',e=>e.getBoundingClientRect().toJSON());
    const r=Math.min(box.width*.49,box.height*.478),k=Math.PI/180,p=lat*k,d=(lon+34)*k,t=26*k;
    return [box.x+box.width/2+r*Math.cos(p)*Math.sin(d),
      box.y+box.height/2-r*(Math.sin(p)*Math.cos(t)-Math.cos(p)*Math.sin(t)*Math.cos(d))];
  };
  const fit=async()=>assert.ok(await page.$eval('#briefPanel',e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth));
  const ready=async()=>{await wait(1050);await page.mouse.move(4,80)};
  try{
    await shot('new-world');
    await click('#archiveTab');await ready();
    await shot('new-archive');
    // A surface pick away from a marker must respect the filtered set.
    await page.mouse.move(...await point(59,-88)); // Hudson Bay, no polygon
    assert.ok(await page.$eval('#tooltip',e=>e.hidden));
    const canada=await point(52,-73);
    await page.mouse.move(...canada);await wait(200);
    assert.match(await text('#tooltip'),/Canada.*79 historical/);
    await page.mouse.click(...canada);await ready();assert.equal(await text('#metric'),'79');
    await shot('polygon');
    await click('#resetSearch');await click('#byCase');await field('#findArchive','#3158');
    await click('#refine');await page.select('#country','CA');await page.select('#category','Critical infrastructure');
    await click('#applyQuery');await click('[data-case="3158"]');await click('#collect');
    await field('#recordNote','Test analyst note <b>private</b>');
    await click('#presentRecord');await ready();
    assert.equal(await current(),'#3158');
    assert.equal(await count('[data-receiver]'),1);assert.equal(await count('[data-receiver=US]'),0);
    assert.doesNotMatch(await text('#briefPanel'),/Test analyst note/);
    assert.match(await text('.briefDates'),/Unknown/);
    await click('#briefPanel details summary');assert.match(await text('#briefPanel'),/3158_1_0/);
    assert.doesNotMatch(await text('#briefPanel'),/3158_0_0/);
    await click('.briefNote summary');assert.match(await text('.briefNote'),/<b>private/);
    await key('Escape');assert.equal(await text('#metric'),'#3158');
    await click('#archiveBack');await click('#resetSearch');await click('#byCase');
    for(const id of [11,3416,2757]){
      await field('#findArchive','#'+id);await click('[data-save="'+id+'"]');
    }
    await click('#showCase');await field('#caseTitle','Receiver evidence review');
    await page.reload();await page.waitForSelector('#loading[hidden]');await click('#archiveTab');
    await click('#showCase');await click('#presentCase');await ready();await fit();await shot('case-brief');
    assert.equal(await text('#briefTitle'),'Receiver evidence review');
    assert.equal(await text('#briefCounter'),'1 / 4');
    assert.equal(await count('[data-receiver]'),1);
    assert.doesNotMatch(await text('#briefPanel'),/Test analyst note/);
    await key('ArrowRight');assert.equal(await current(),'#11');await click('[data-receiver=US]');await ready();
    assert.equal(await count('[data-receiver][aria-pressed=true]'),1);
    await shot('multi-brief');
    await click('#briefPanel details summary');assert.match(await text('#briefPanel'),/11_0_0, 11_0_1/);
    await click('#briefNext');assert.equal(await current(),'#3416');assert.match(await text('#briefPanel'),/No matching country point/);
    assert.equal(await count('[data-receiver]'),0);
    await click('#briefNext');assert.match(await text('#briefPanel'),/Contested attribution/);
    await click('#briefPrev');await key('ArrowLeft');assert.equal(await current(),'#11');
    await click('#leaveBrief');assert.equal(await count('#workspace[open]'),1);
    await click('#presentCase');await size(390,844);await ready();await fit();await shot('phone-brief');
    await click('#briefNext');assert.equal(await current(),'#11');await size(360,740);await fit();
    await click('#briefInspect');assert.equal(await text('#metric'),'#11');assert.equal(await count('[data-point]'),2);
    await size(1440,900);await click('#archiveBack');await click('#resetSearch');await ready();
    await click('#ic3Tab');await ready();await page.mouse.move(...canada);
    assert.match(await text('#tooltip'),/7,479 complaints/);
    console.log('Shape picks, receiver constraints, notes, query replay, case navigation, duplicate rows, unmapped, contested and phone layout passed.');
  }catch(err){await shot('briefing-error');throw err}
}).catch(err=>{console.error(err);process.exitCode=1});
