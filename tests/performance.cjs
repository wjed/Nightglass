// Browser frame intervals during the same scripted rotation. Substitute just
// the old fragment shader in-memory so UI, overlays and camera are held fixed.
const {session}=require('./browser.cjs');
const fs=require('node:fs');
const path=require('node:path');
const source=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8');
const current=source('../web/planet.js');
const baseline=current.replace(/const fragment = `[\s\S]*?`;/,'const fragment = `'+source('previous.frag')+'`;');
if(current===baseline)throw Error('Shader comparison did not apply');
session(async({page,wait,size,shot})=>{
  const results=[];
  let legacy=false;
  await page.setCacheEnabled(false);
  await page.setRequestInterception(true);
  page.on('request',req=>req.url().endsWith('/planet.js')?
    req.respond({status:200,contentType:'text/javascript',body:legacy?baseline:current}):req.continue());
  const sample=()=>page.evaluate(()=>new Promise(done=>{
    const samples=[];let start,prev;
    function frame(t){
      if(prev)samples.push(t-prev);else start=t;
      prev=t;
      if(t-start<2500)return requestAnimationFrame(frame);
      samples.sort((a,b)=>a-b);
      const ms=q=>+samples[Math.floor(samples.length*q)].toFixed(1);
      done({frames:samples.length,meanFps:+(samples.length*1000/(t-start)).toFixed(1),medianMs:ms(.5),p95Ms:ms(.95)});
    }
    requestAnimationFrame(frame);
  }));
  for(legacy of [true,false]){
    await size(1440,900);
    await page.reload();await page.waitForSelector('#loading[hidden]',{timeout:25000});await wait(800);
    const name=legacy?'previous':'orbit';
    await shot('shader-'+name);
    await page.click('#spin');await page.mouse.move(2,80);await wait(740);
    for(const [width,height] of [[1440,900],[390,844]]){
      await size(width,height);await wait(550);
      const result={name,width,height,...await sample()};
      results.push(result);console.log(result);
    }
    await page.click('#spin');
  }
  fs.writeFileSync('.cache/performance.json',JSON.stringify(results,null,2));
}).catch(e=>{console.error(e);process.exitCode=1});
