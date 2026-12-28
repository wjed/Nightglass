// Serve a Pages-like nested directory without exposing the working tree.
// Emulate a host that labels one pre-compressed field as Content-Encoding gzip.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml',
  '.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.gz':'application/octet-stream'};
const root=path.join(__dirname,'..'),prefix='/Nightglass/';
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  const name=url.pathname.slice(prefix.length).replace(/^(web\/|)$/,'$1index.html');
  const file=path.resolve(root,name);
  if(!url.pathname.startsWith(prefix)||!(name==='index.html'||name==='launch.js'||
      file.startsWith(path.join(root,'web')+path.sep))||!fs.existsSync(file)||!fs.statSync(file).isFile()){
    res.writeHead(404);res.end();return;
  }
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(name.endsWith('regions.bin.gz'))res.setHeader('Content-Encoding','gzip');
  fs.createReadStream(file).pipe(res);
});
server.listen(0,'127.0.0.1',async()=>{
  try{
    const origin='http://127.0.0.1:'+server.address().port+'/Nightglass';
    process.env.NIGHTGLASS_URL=origin;
    const {session}=require('./browser.cjs');
    await session(async({page,wait,shot})=>{
      assert.equal(page.url(),origin+'/web/?showcase=1#case');
      assert.equal(await page.$$eval('.sourceRow',es=>es.length),3);
      assert.equal(await page.$eval('#bootProgress',el=>el.value),7);
      await page.click('[data-do="next"]');
      assert.match(await page.$eval('#fileBody',e=>e.innerText),/\$101M/);
      await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('#loading[hidden]');
      assert.match(await page.$eval('#fileBody',e=>e.innerText),/Ronin Bridge/);
      assert.equal(await page.$('#rQuestion'),null);
      await page.click('[data-r="step2"]');
      await page.click('[data-r="model-audit"]');
      assert.equal(await page.$$eval('.rResponse article',es=>es.length),4);
      await page.click('[data-r="sources"]');
      await page.click('#reader a[href*="view=bank"]');
      await page.waitForSelector('.sourceRow');
      assert.match(await page.$eval('#fileBody',e=>e.innerText),/Bangladesh Bank/);
      await page.goto(origin+'/#explore',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('#loading[hidden]');
      assert.equal(page.url(),origin+'/web/#explore');
      assert.equal(await page.$eval('#dossier',el=>el.hidden),true);
      await page.click('#archiveTab');
      assert.equal(await page.$eval('#metric',e=>e.innerText),'2,889');
      await page.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
      await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
      await page.goto(origin+'/#case',{waitUntil:'domcontentloaded'});
      await page.waitForSelector('#loading[hidden]');
      await page.tap('[data-do="next"]');
      await wait(250);
      assert.match(await page.$eval('#fileBody',el=>el.innerText),/Philippines/);
      await shot('touchHorizon');
      const fallback=await page.browser().newPage();
      const requests=[];
      fallback.on('request',req=>requests.push(req.url()));
      await fallback.evaluateOnNewDocument(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type==='webgl2'?null:get.call(this,type,...args);
        };
      });
      await fallback.goto(origin+'/web/');
      await fallback.waitForSelector('#readWithoutMap:not([hidden])');
      await Promise.all([fallback.waitForNavigation(),fallback.click('#readWithoutMap')]);
      assert.equal(fallback.url(),origin+'/web/ronin-brief.html');
      assert.match(await fallback.$eval('body>h1',e=>e.innerText),/Norway reports one transfer/);
      await fallback.goto(origin+'/web/#bank');
      await fallback.waitForSelector('#readWithoutMap:not([hidden])');
      await fallback.click('#readWithoutMap');
      const frame=await (await fallback.waitForSelector('iframe')).contentFrame();
      await frame.waitForSelector('main');
      const brief=await frame.$eval('main',el=>el.innerText);
      for(const id of ['Bangladesh Bank','#842','$81M','10.5281/zenodo.11108195','presumed innocent'])assert.ok(brief.includes(id),id);
      assert.doesNotMatch(brief,/Lazarus|WannaCry|Sony Pictures/);
      assert.ok(requests.every(url=>url.startsWith(origin+'/')));
      assert.ok(requests.filter(url=>url.endsWith('/archive.json')).length>=1);
      await fallback.close();
      const missing=await page.browser().newPage();
      await missing.setRequestInterception(true);
      missing.on('request',req=>req.url().endsWith('/archive.json')?req.abort():req.continue());
      await missing.goto(origin+'/web/');
      await missing.waitForSelector('#readWithoutMap:not([hidden])');
      assert.match(await missing.$eval('#bootText',e=>e.innerText),/historical case could not be loaded/);
      await missing.click('#readWithoutMap');
      assert.equal(await missing.$eval('#metric',e=>e.innerText),'42');
      assert.equal(new URL(missing.url()).hash,'#explore');
      await missing.close();
      console.log('Project path, query and hash, both gzip modes, WebGL, reduced-motion touch, archive, no-WebGL brief and explicit simulation fallback passed.');
    },'?showcase=1#case');
  }catch(e){console.error(e);process.exitCode=1}
  finally{server.close()}
});
