const assert=require('node:assert/strict');
const {session}=require('./browser.cjs');
session(async({page,shot,size,wait})=>{
  const click=selector=>page.click(selector);
  const rect=selector=>page.$eval(selector,e=>e.getBoundingClientRect().toJSON());
  const has=selector=>page.$eval(selector,e=>!!e.getClientRects().length);
  const title=selector=>page.$eval(selector,e=>e.innerText);
  const region=async name=>{
    await click('#regionButton');await click('#regions [data-value="'+name+'"]');await page.mouse.move(24,330);await wait(990);
  };
  const point=async (lat,lon)=>{
    // Independent sphere projection using the documented opening view.
    const b=await rect('#viewport'),radius=Math.min(b.width*.49,b.height*.478);
    const k=Math.PI/180,phi=lat*k,d=(lon+34)*k,a=26*k;
    return [b.x+b.width/2+radius*Math.cos(phi)*Math.sin(d),
      b.y+b.height/2-radius*(Math.sin(phi)*Math.cos(a)-Math.cos(phi)*Math.sin(a)*Math.cos(d))];
  };
  const localShot=async()=>page.screenshot({captureBeyondViewport:false,clip:{x:475,y:250,width:320,height:360}});
  const change=async (action,ms=390)=>{
    const before=await localShot();await action();await wait(ms);
    const after=await localShot();assert.notDeepEqual(Buffer.compare(before,after),0);
  };
  await wait(650);
  await click('#layersButton');
  await click('input[data-key=motion]');
  await click('#layersButton');
  await page.mouse.move(9,302);await wait(650);
  assert.equal(await page.$eval('input[data-key=motion]',e=>e.checked),false);
  const overlay=()=>page.$eval('#overlay',el=>el.toDataURL());
  const stable=await overlay();await wait(350);assert.ok(stable===await overlay(),'Motion disabled should hold the routes still');
  await shot('home');
  await page.mouse.move(...await point(38.91,-77.04));
  assert.match(await title('#tooltip'),/Simulated DDoS.*14:59:12 UTC.*Washington/s);
  await page.mouse.down();await page.mouse.up();
  assert.match(await title('#detail'),/SIM-042/);await page.mouse.move(20,560);
  await wait(1000);await shot('inspect');await click('#back');await wait(980);
  console.log('Animated layer toggle, stable still image, direct point selection, tooltip and inspector passed.');
  await page.mouse.move(610,460);
  await change(async()=>{await page.mouse.down();await page.mouse.move(486,550,{steps:8});await page.mouse.up()});
  assert.equal(await has('#detail'),false);
  await change(()=>page.mouse.wheel({deltaY:-100}));
  await change(()=>click('#reset'),1000);
  await change(()=>click('#zoomIn'));
  await change(()=>click('#zoomOut'));
  await change(()=>click('#spin'));
  assert.equal(await has('#spin[aria-pressed=true]'),true);
  await click('#spin');
  await page.focus('#overlay');await change(()=>page.keyboard.press('ArrowRight'),980);
  await page.keyboard.press('+');await wait(300);
  await click('#reset');await wait(1000);
  for(const key of ['borders','lights','labels','grid']){
    await click('#layersButton');
    const selector='input[data-key='+key+']';
    await change(()=>click(selector));
    await click(selector);await click('#layersButton');await wait(200);
  }
  console.log('Drag, wheel, camera reset, spin, zoom, keyboard, boundaries, lights, labels and graticule passed.');
  await click('#hideLog');assert.ok(await has('#openLog'));await wait(250);
  await click('#openLog');assert.ok(await has('#log'));
  await click('#fullscreen');await wait(300);
  assert.ok(await page.evaluate(()=>!!document.fullscreenElement));await click('#fullscreen');
  await wait(300);assert.ok(await page.evaluate(()=>!document.fullscreenElement));
  await click('#ic3Tab');await wait(1050);await page.mouse.move(...await point(55,-107));
  assert.match(await title('#tooltip'),/Canada.*7,479/);await page.mouse.down();await page.mouse.up();
  assert.match(await title('#detail'),/Canada.*7,479/s);
  await click('#back');await page.mouse.move(21,403);await wait(950);await shot('ic3');
  await click('#simTab');await wait(980);
  console.log('Panel, full screen and direct country selection passed.');
  await size(1920,1080);await shot('presentation');
  await region('Asia');await shot('asia');
  await size(1366,768);await region('Europe');await shot('europe');
  await region('Global');await shot('laptop');
  await click('#addEvent');await shot('builder');await page.keyboard.press('Escape');
  await click('#sources');await shot('sources');await page.keyboard.press('Escape');
  for(const [w,h] of [[1024,768],[820,780],[390,844],[360,740]]){
    await size(w,h);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const nav=await rect('nav'), brand=await rect('.brand'),actions=await rect('.actions');
    assert.ok(nav.y>=brand.bottom || (nav.left>=brand.right&&nav.right<=actions.left));
    await shot('screen-'+w);
  }
  await click('#openLog');await click('.event-row');await wait(1000);await shot('mobile-detail');
  await click('#hideDetail');assert.ok(!await has('#log'));await click('#openLog');await click('#back');
  await click('#hideLog');await region('Asia');assert.equal(await title('#metric'),'19');
  console.log('Desktop, laptop, tablet and phone layout and mobile panel checks passed.');
}).catch(err=>{console.error(err);process.exitCode=1});
