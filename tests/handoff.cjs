const {session}=require('./browser.cjs');
const assert=require('node:assert/strict');
session(async({page,wait,size,shot})=>{
  const action=name=>page.click('[data-do="'+name+'"]');
  const task=()=>page.$eval('#taskText',el=>el.value);
  const text=selector=>page.$eval(selector,el=>el.innerText);
  const close=()=>page.keyboard.press('Escape');
  await page.evaluate(()=>{
    // Isolate clipboard behavior from the host desktop.
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{
      if(window.block)throw Error('blocked');
      window.taskCopied=t;
    }}});
  });
  await action('read1');await wait(1100);
  await page.mouse.move(5,5);await shot('nightglassHorizon');
  // Independently project the receiver at the end of the oblique camera move.
  const rect=await page.$eval('#viewport',el=>el.getBoundingClientRect().toJSON());
  const z=2.18,base=Math.min(rect.width*.49,rect.height*.478),rad=Math.PI/180;
  const lat=24.214956*rad,d=-13/z*rad,shift=1-.83/z;
  const north=lat-7/z*rad-Math.asin(shift);
  const x=rect.x+rect.width/2+base*z*Math.cos(lat)*Math.sin(d);
  const y=rect.y+rect.height/2+base*z*(shift-Math.sin(lat)*Math.cos(north)+Math.cos(lat)*Math.sin(north)*Math.cos(d));
  await page.mouse.move(x,y);
  assert.match(await text('#tooltip'),/Bangladesh Bank · #842/);
  await action('handoff');
  assert.match(await task(),/Can we state a final loss/);
  assert.match(await text('#taskScope'),/6 publications/);
  await page.click('[data-focus="1016"]');
  assert.match(await task(),/Can we add the two NHS/);
  await shot('nightglassHandoff');
  await page.click('#taskDetails summary');await page.click('#taskCopy');
  assert.equal(await page.evaluate(()=>window.taskCopied),await task());
  await page.click('#taskDetails summary');
  await page.click('[data-mode="dots"]');
  assert.match(await text('#taskUse'),/unavailable in FedRAMP/);
  assert.match(await task(),/revised the estimate/);
  await page.evaluate(()=>window.block=true);
  await page.click('#taskCopy');
  await page.waitForSelector('#taskDetails[open]');
  assert.ok(await page.$eval('#taskText',e=>e.selectionStart===0&&e.selectionEnd===e.value.length));
  await close();
  assert.match(await text('#fileBody'),/Bangladesh Bank/);
  await action('read3');await action('impact');await action('toggle1');
  await action('editNote');await page.keyboard.sendCharacter('PRIVATE123');
  await page.click('#shareNote');
  await action('stage2');await action('handoff');
  assert.match(await text('#taskScope'),/2 publications/);
  assert.doesNotMatch(await task(),/PRIVATE123|justice\.gov|indictment|#842|Bangladesh/i);
  await close();
  await page.reload();await page.waitForSelector('#loading[hidden]');
  await action('handoff');assert.match(await text('#taskScope'),/Impact reports only/);
  assert.doesNotMatch(await task(),/PRIVATE123|justice\.gov|#842/);
  await close();await action('stage1');await action('read3');await action('court');await action('toggle1');
  await action('home');
  for(const [w,h] of [[1440,900],[1024,768],[820,780],[761,620],[700,390],[390,844],[360,740],[320,638]]){
    await size(w,h);
    const fit=await page.evaluate(()=>{
      const boxes=['.fileBrand','#fileSteps','.fileTools'].map(s=>document.querySelector(s).getBoundingClientRect());
      const [a,b,c]=boxes;
      return !boxes.some(r=>r.left<0||r.right>innerWidth+1)&&
        (b.top>=a.bottom-1||(a.right<=b.left&&b.right<=c.left));
    });
    assert.ok(fit,'Overlapping navigation at '+w);
    await action('handoff');await page.click('[data-mode="dots"]');
    if(w===390)await shot('dotsPhone');
    if(w===1440)await shot('nightglassDots');
    const inside=await page.$eval('#handoff',el=>{
      const r=el.getBoundingClientRect();
      return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&el.scrollWidth<=el.clientWidth+1;
    });
    assert.ok(inside,'Dialog overflow at '+w);
    await close();
  }
  console.log('Handoff passed. Exhibit focus, scope and reload, both workflows, clipboard success and refusal, notes excluded, 8 viewports.');
},'').catch(e=>{console.error(e);process.exitCode=1});
