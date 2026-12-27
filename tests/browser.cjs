const path=require("node:path"),fs=require("node:fs");
const puppeteer=require(process.env.PUPPETEER_CORE || path.join(process.env.APPDATA,"npm/node_modules/hyperframes/node_modules/puppeteer-core"));
const origin=process.env.NIGHTGLASS_URL || "http://127.0.0.1:8765";
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function session(test,hash='#explore'){
  const errors=[];
  fs.mkdirSync('.cache',{recursive:true});
  const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless:true,args:['--no-first-run','--disable-background-networking','--disable-sync','--window-size=1600,1000']});
  try {
    const page=await browser.newPage();
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());console.log(m.text().slice(0,300))});
    page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
    page.on('request',req=>{if(!req.url().startsWith(origin+'/')&&!req.url().startsWith('data:'))errors.push('Unexpected URL '+req.url())});
    const size=async (width,height)=>{await page.setViewport({width,height,deviceScaleFactor:1});await wait(350)};
    const shot=async name=>{await wait(260);await page.screenshot({path:'.cache/'+name+'.png'});};
    await size(1440,900);
    await page.goto(origin+'/'+hash,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#loading[hidden]',{timeout:18000}).catch(async e=>{console.log(await page.$eval('#loading',el=>el.textContent));await shot('failure');throw e});
    await wait(500);
    await test({page,shot,wait,size});
    if(errors.length)throw new Error(errors.join('\n'));
  } finally{await browser.close()}
}
module.exports={session};
if(require.main===module)session(async({page,shot,size,wait})=>{
  await shot('home');
  await page.click('.event-row');await page.mouse.move(12,300);await wait(950);await shot('inspect');
  await page.click('#ic3Tab');await wait(950);await shot('ic3');
  await page.click('#simTab');await size(390,844);await shot('mobile');
}).catch(e=>{console.error(e);process.exitCode=1});
