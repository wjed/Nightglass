const {session}=require('./browser.cjs');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {gunzipSync}=require('node:zlib');
const {createHash}=require('node:crypto');
const path=require('node:path');
const fields=require('../web/data/fields.json');
const archive=require('../web/data/archive.json');
const reports=require('../web/data/ic3.json');
assert.equal(fields.regions.sourceSha256,require('../web/data/basemap.json')['countries.geojson'].sha256);
for(const [name,field] of Object.entries(fields)){
  const bytes=gunzipSync(readFileSync(path.join(__dirname,'../web/assets/'+name+'.bin.gz')));
  assert.equal(bytes.length,field.width*field.height);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),field.sha256);
  if(name==='regions'){
    for(const place of [...archive.places,...reports.countries]){
      const row=Math.floor((90-place.lat)*field.height/180);
      const col=Math.floor((place.lon+180)*field.width/360);
      assert.equal(field.codes[bytes[row*field.width+col]],place.code);
    }
  }
}
console.log('WebGL field hashes, dimensions, and all receiver and complaint point codes passed.');
session(async({page,shot,size,wait})=>{
  const click=s=>page.click(s);
  const text=s=>page.$eval(s,e=>e.textContent);
  const center=()=>page.screenshot({captureBeyondViewport:false,clip:{x:460,y:230,width:410,height:330}});
  const look=async name=>{
    await click('[data-look="'+name+'"]');
    assert.equal(await page.$eval('[data-look][aria-pressed=true]',e=>e.dataset.look),name);
    await click('#layersButton');await wait(380);
  };
  await click('#layersButton');await click('[data-key=motion]');await wait(400);
  const clouds=await center();
  await click('[data-key=clouds]');await wait(400);
  assert.notEqual(Buffer.compare(clouds,await center()),0);
  await click('[data-key=clouds]');await look('night');
  await shot('look-night');
  const night=await center();
  await click('#layersButton');await look('atlas');await shot('look-atlas');
  assert.notEqual(Buffer.compare(night,await center()),0);
  await click('#layersButton');await look('orbit');
  await click('#archiveTab');await wait(1010);
  assert.equal(await text('#viewCenter'),'26°N  34°W');
  const rect=await page.$eval('#worldMap',e=>e.getBoundingClientRect().toJSON());
  await page.mouse.click(rect.left+rect.width*.81,rect.top+rect.height*.31);await wait(1050);
  assert.match(await text('#viewCenter'),/°N +11[0-4]°E/);
  assert.equal(await text('#metric'),'2,889');assert.equal(await text('#regionLabel'),'Global view');
  await shot('jump');await click('#reset');await wait(980);assert.equal(await text('#viewCenter'),'26°N  34°W');
  await size(390,844);await click('#layersButton');
  assert.ok(await page.$eval('#layers',e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0}));
  await look('atlas');await shot('phone-atlas');
  console.log('Cloud toggle, all globe styles, locator, query stability and mobile controls passed.');
}).catch(err=>{console.error(err);process.exitCode=1});
