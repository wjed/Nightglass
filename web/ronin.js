import {icon} from './icons.js';
import {esc,link} from './case-report.js';
import {buildRonin,groups,caveat,rules,runLabel,saveRonin} from './ronin-report.js';

export const bankRoute=()=>['#bank','#case','#explore'].includes(location.hash);
const $=id=>document.getElementById(id);
const steps=['Heist','Trace','Audit','Brief'];
const small=t=>'<div class="caseTag">'+t+'</div>';
const btn=(cmd,title,cls='',attrs='')=>'<button type="button" data-r="'+cmd+'" class="'+cls+'" '+attrs+'>'+title+'</button>';
const arrow=icon('right',16),spark=icon('spark',16);
const names={
  SG:['Sky Mavis','Incorporation','corp',12,91,1.04,'Sky Mavis identifies Singapore as its place of incorporation.'],
  US:['FBI','Attribution','fbi',34,-86,1.52,'The FBI issued its attribution in April 2022. The statement does not locate any wallet.'],
  NL:['Dutch prosecutors','Prosecution','dutch',47,12,2.15,'Dutch prosecutors alleged laundering through Tornado Cash. The figure describes processing.'],
  VN:['Vietnam','Charge context','doj',16,114,1.8,'DOJ described the charged ChipMixer operator as being from Hanoi. A charge is an allegation.'],
  DE:['German federal police','Service seizure','doj',45,17,2.5,'German police seized ChipMixer infrastructure and cryptocurrency across the service.'],
  PL:['Polish Cyber Police','Case assistance','doj',48,28,2.55,'DOJ credited Polish police with assistance in the ChipMixer case. No specific funds are located here.'],
  CH:['Zurich State Police','Case assistance','doj',41,0,2.55,'DOJ credited Zurich State Police with assistance. This connection concerns the service investigation.'],
  NO:['Økokrim','Asset recovery','norway',55,19,2.04,'Norwegian investigators worked with FBI specialists to trace proceeds from the theft.']
};
const locations={corp:'SG',fbi:'US',dutch:'NL',doj:'DE',norway:'NO',oslo:'NO',filing:'US'};
const prompts=['Why do the FBI and Dutch records use different dates and values?',
  'What does the Dutch record say in English about Tornado Cash?',
  'Which seizure figures could overlap, and what is missing?',
  'Can we establish how much was returned worldwide?'];
const source=(key,label)=>btn('doc-'+key,label+' '+icon('right',13),'rRef');
const json=async path=>{const res=await fetch(path);if(!res.ok)throw Error('Case record unavailable');return res.json()};

export async function createRonin(data,globe,ui){
  const [docs,runs]=await Promise.all([json('./ronin-sources.json'),json('./ronin-runs.json')]);
  const root=$('dossier'),canvas=$('overlay');
  const token=document.querySelector('meta[name="nightglass-ronin"]')&&document.querySelector('meta[name="nightglass-session"]')?.content;
  const pins=Object.entries(names).map(([code,[exhibit,role]])=>({
    ...data.places.find(p=>p.code===code),ronin:true,exhibit,shortName:exhibit,role:role.toUpperCase(),oblique:code!=='SG'
  }));
  let step=0,current='SG',include=false,tour=0,answer=null,audit=null,prior=null,brief=null,question='',busy='',error='',epoch=0,timer;
  const active=()=>!root.hidden;
  const report=()=>buildRonin(docs,include,audit,brief,prior);
  const run=()=>answer||(step===2?audit:step===3?brief:null);
  root.setAttribute('aria-label','Ronin Bridge investigation');
  root.classList.add('ronin');
  root.innerHTML=`<div class="fileTop">
    ${btn('home','<img src="./mark.svg" alt="">Nightglass','fileBrand','aria-label="Ronin overview"')}
    <div id="fileSteps" role="group" aria-label="Investigation stages">${steps.map((s,i)=>btn('step'+i,'<span>0'+(i+1)+'</span>'+s)).join('')}</div>
    <div class="caseTools">${btn('sources',icon('archive',16)+'<span>Sources</span>','sourceBtn','aria-label="Sources and other cases"')}
    ${btn('full',icon('expand',18),'square','id="fileFull" title="Full screen (F)" aria-label="Full screen"')}</div></div>
    <div id="fileContext"></div><div id="casePassage"></div>
    <section id="filePanel"><div id="caseScroll"><div id="fileBody" tabindex="-1"></div><div id="rAssist"></div></div><div id="fileActions"></div></section>
    <div id="caseAtlas">${btn('tour',icon('globe',16)+'Tour','tourBtn','aria-label="Tour eight case locations"')}${
    pins.map(p=>btn('map-'+p.code,p.code,'atlasPlace','aria-label="Visit '+p.name+'" title="'+p.name+' · '+p.role+'"')).join('')}</div>
    <div class="fileFoot"><span>Independent case study <i></i> Historical public records</span>
    <span>${token?'OpenAI Codex · Live · Public material only':'Offline · Recorded OpenAI runs · No model connected'}</span>
    <span>Country markers · No wallet locations</span></div>`;
  const body=$('fileBody'),scroll=$('caseScroll'),actions=$('fileActions');
  function stop(){
    clearInterval(tour);tour=0;
    root.querySelector('.tourBtn').innerHTML=icon('globe',16)+'Tour';
    root.querySelector('.tourBtn').setAttribute('aria-pressed','false');
  }
  function jump(code,card=null){
    if(!names[code])return;
    const [name,role,key,lat,lon,z,detail]=names[code],pin=pins.find(p=>p.code===code);
    current=code;
    globe.show(pins,pin);
    globe.fly(lat,lon,z*(matchMedia('(max-width:760px)').matches&&z>1.5 ? .85 : 1),1550);
    for(const b of root.querySelectorAll('.atlasPlace'))b.setAttribute('aria-pressed',String(b.dataset.r==='map-'+code));
    $('fileContext').innerHTML=small('<i></i>'+pin.name+' &nbsp; / &nbsp; '+role)+'<span>Institutional context · No wallet locations</span>';
    canvas.setAttribute('aria-label','Earth · '+pin.name+' · '+role+'. Country markers show case context only.');
    const copy=card?.claim||detail;
    $('casePassage').innerHTML=step===0&&code==='SG'&&!tour&&!card?'':btn('doc-'+(card?.source||key),
      '<span>'+esc(card?docs[card.source].name:name)+arrow+'</span>'+esc(copy),'passage');
  }
  function play(){
    if(tour){stop();return}
    let n=0;
    const order=['US','NL','VN','DE','PL','CH','NO','SG'];
    root.querySelector('.tourBtn').innerHTML=icon('pause',15)+'Stop';
    root.querySelector('.tourBtn').setAttribute('aria-pressed','true');
    tour=setInterval(()=>{if(n===order.length){stop();jump('SG')}else jump(order[n++])},4600);
    jump(order[n++]);
  }
  const reset=()=>{stop();jump(['SG','NL','NO','NO'][step])};
  for(const event of ['pointerdown','wheel','keydown'])canvas.addEventListener(event,stop);
  function showSource(key,p){
    stop();
    const entry=docs[key],r=run();
    let quote='';
    if(p&&p.extract&&r?.context?.[p.ref]){
      const context=r.context[p.ref],pos=context.indexOf(p.extract);
      const rec=r.documents[p.source];
      if(pos>=0)quote='<section class="sourceExcerpt">'+small('Model input · '+p.ref)+
        '<p>'+esc(context.slice(0,pos))+'<mark>'+esc(p.extract)+'</mark>'+esc(context.slice(pos+p.extract.length))+'</p><small>'+
        (rec.fetched?'Retrieved '+esc(rec.fetched):'Manual excerpt · Reviewed '+esc(rec.reviewed))+' · Whitespace normalized</small></section>';
    }
    const rows=Object.entries(docs).filter(([k])=>include||k!=='oslo');
    rows.sort(([a],[b])=>Number(key===b)-Number(key===a));
    $('sourceText').innerHTML='<div class="modal-title"><h2>Ronin Bridge · Evidence</h2><button class="square" data-dismiss aria-label="Close sources">'+icon('close',18)+'</button></div>'+
      quote+'<p>'+rows.length+' public records selected. '+(include?'Norwegian transfer notice included.':'Norwegian transfer notice withheld.')+'</p>'+
      '<div class="caseDocs">'+rows.map(([k,s])=>'<details '+(entry===s?'open':'')+'><summary>'+esc(s.name)+' · '+esc(s.title)+'</summary><p>'+s.date+' · '+esc(s.locator)+'</p><p>'+esc(s.summary)+'</p><p>'+link(s.url,'Open original record')+'</p></details>').join('')+'</div>'+
      '<h3>What the analysis can establish</h3><p>'+esc(rules)+'</p><p>'+esc(caveat)+'</p>'+
      '<p>Selected passages from seven locally cached originals and two short manual excerpts from the FBI and DOJ. The partner locations use the DOJ announcement as background. They are outside its model excerpt. Only the live reader checks quoted text. A matching quote does not validate an interpretation.</p>'+
      '<p>Country points adapted from Natural Earth and the May 2024 EuRepoC map index. Earth imagery uses NASA Black Marble and Natural Earth. Lighting and camera travel are illustrative.</p>'+
      '<p>'+link('https://zenodo.org/records/11108195','EuRepoC V1.2 · CC BY 4.0')+' · '+link('https://www.naturalearthdata.com/','Natural Earth')+' · '+link('https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/','NASA')+'</p>'+
      '<h3>Other views</h3><p><a href="./?view=bank#bank">Bangladesh Bank</a> · <a href="./?view=archive#explore">Archive and simulation</a></p>';
    $('reader').setAttribute('aria-label','Ronin source records');$('reader').showModal();$('reader').scrollTop=0;
  }
  function opening(){
    return small('Crypto theft &nbsp; / &nbsp; March 2022')+
      '<h1>Ronin Bridge</h1><p class="caseIntro">The FBI put the theft at <strong>$620 million.</strong> How much can we show was actually returned?</p>'+
      '<div class="rMetrics"><div><strong>173,600</strong> ETH</div><div><strong>25.5M</strong> USDC</div></div>'+
      '<div class="rRefs">'+source('fbi','FBI valuation')+source('bridge','Operator figures')+'</div>'+
      '<div class="rLines">'+
      btn('step1',icon('globe',17)+'<span>Follow the reported movements<small>Two withdrawals · Over 12,000 addresses</small></span>'+arrow)+
      btn('step2',spark+'<span>Audit recovery claims with OpenAI<small>Dutch, U.S. and Norwegian records</small></span>'+arrow)+'</div>';
  }
  function trace(){
    return small('Tracing analysis &nbsp; / &nbsp; September 2022')+
      '<h1>One reported swap</h1><p class="caseIntro">Chainalysis described over 12,000 addresses. This is one example from its report.</p>'+
      '<div class="rFlow">'+[['Ethereum','ETH','Bridge'],['BNB Chain','ETH → USDD','Bridge'],['BitTorrent Chain','USDD','']].map(([chain,asset,label],i)=>
        '<div><i>'+(i+1)+'</i><b>'+chain+'</b><span>'+asset+'</span></div>'+(label?'<small>'+label+'</small>':'')).join('')+'</div>'+
      '<div class="rRefs">'+source('chain','Tracing report')+'<small>Chain sequence · No geographic path</small></div>'+
      '<div class="caseLimit"><b>Separate mixer evidence</b><p>Dutch prosecutors cite Tornado Cash. An FBI affidavit links ChipMixer to both Axie and Harmony. The records do not join these into a single transfer.</p></div>'+
      '<div class="rRefs">'+source('dutch','Dutch original')+source('filing','FBI affidavit')+'</div>';
  }
  function toggle(){
    return btn('include',icon(include?'minus':'add',15)+'<span>'+(include?'Withhold the new record':'Add the new record')+
      '<small>Økokrim · 7 June 2024</small></span><em>'+(include?'Included':'Withheld')+'</em>','rSwitch','aria-pressed="'+include+'"');
  }
  function response(r){
    const ordered=r.points.map((p,i)=>[p,i]);
    if(r.kind==='audit')ordered.sort(([a],[b])=>Number(b.source==='oslo')-Number(a.source==='oslo'));
    return '<div class="rResponse"><div class="aiMeta">'+esc(runLabel(r))+'</div>'+
      ordered.map(([p,i])=>'<article>'+(r.kind==='audit'&&p.source==='oslo'?small('New evidence · Same Norwegian assets'):'')+'<p>'+esc(p.claim)+'</p><div class="rRefs">'+btn('evidence-'+i,esc(docs[p.source].name)+' '+icon('right',13),'rRef')+
      (locations[p.source]?btn('locate-'+i,icon('locate',14)+' '+pins.find(x=>x.code===locations[p.source]).name,'rRef'):'')+'</div>'+
      (p.extract?'<q>'+esc(p.extract)+'</q>':'')+'</article>').join('')+
      '<div class="aiGap"><b>Unresolved</b> '+esc(r.gap)+'</div><div class="caseLimit"><b>Proposed check</b><p>'+esc(r.followUp)+'</p></div>'+
      '<p class="caseFine">Review required. '+(r.recorded?'Recorded example. No new model call.':'Quotes matched to source text. Check interpretations.')+'</p></div>';
  }
  function modelButton(kind){
    const available=kind!=='brief'||include||token;
    return available?btn('model-'+kind,spark+(token?(kind==='audit'?'Audit with OpenAI':'Generate brief'):(kind==='audit'?'Play recorded audit':'View recorded brief'))+arrow,'rModel',''+(busy?'disabled':'')):'';
  }
  function reconcile(){
    const previous=prior?.points.find(p=>p.source==='norway');
    return small('Recovery review &nbsp; / &nbsp; '+(include?'9':'8')+' records')+
      '<h1>What counts as a return?</h1>'+toggle()+
      (previous?'<div class="rBefore">'+small('Before · 8 records')+esc(previous.claim)+' '+source('norway','2023')+'</div>':'')+
      (audit?response(audit)+btn('dismiss','Show figures','rRef'):
      '<div class="rLedger">'+groups.slice(0,include?5:4).map(([key,value,status])=>
        btn('doc-'+key,'<span>'+value+'</span><small>'+status+'</small>'+icon('right',14))).join('')+'</div>'+
        '<p class="caseFine">'+(previous?'Run the audit again. Does the June record establish a second recovery or change the status of the first?':'Can these amounts be added? Check for overlapping assets and distinguish seizure from return.')+'</p>'+modelButton('audit'));
  }
  function supervisor(){
    const r=report();
    return small('Supervisor review &nbsp; / &nbsp; Ronin Bridge')+'<h1>'+(brief?'Supervisor draft':'Recovery brief')+'</h1>'+
      '<div class="rCount"><strong>'+r.documentedPools+'</strong><span>Documented '+(include?'pool':'pools')+' returned to Ronin<small>Worldwide total unknown</small></span></div>'+
      (brief?response(brief)+btn('dismiss','Discard draft','rRef'):
        '<p class="caseIntro">'+esc(r.conclusion)+'</p><div class="caseLimit"><b>What stays out</b><p>Alleged processing, reimbursement and unallocated seizures cannot establish a worldwide return.</p></div>'+
        '<div class="rRefs">'+source('norway','Seizure notice')+(include?source('oslo','Transfer notice'):'')+'</div>'+
        (include?'':toggle())+modelButton('brief')+'<p class="caseFine">Save the reviewed figures alone or include the draft after checking its sources.</p>');
  }
  function assistant(){
    const panel=$('rAssist');
    panel.hidden=!token||!!answer||!!busy;
    if(!panel.hidden)panel.innerHTML='<div class="aiHeading">'+spark+'<b>OpenAI</b><span class="rLive">LIVE</span><small>'+(include?'9':'8')+' records</small></div>'+
      btn('suggest',esc(prompts[step]),'rHint')+'<form><input id="rQuestion" aria-label="Ask the records" placeholder="Ask the records…" maxlength="420" autocomplete="off" value="'+esc(question)+'"><button>Ask '+arrow+'</button></form>'+
      '<small>Submitted text and selected passages go to OpenAI. Public material only.</small>';
  }
  function render(){
    root.dataset.stage=step;
    [...$('fileSteps').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(step===i)));
    body.innerHTML=busy?small('OpenAI Codex')+'<h1>Reviewing records</h1><div class="aiPending" role="status"><i></i>Waiting for a live response <time>0s</time></div><p class="caseFine">Checking citations against the selected evidence. You can explore the globe while you wait.</p>':
      answer?small('OpenAI · Case answer')+'<h2>'+esc(question)+'</h2>'+response(answer)+btn('closeAnswer','Close answer','rModel'):
      [opening,trace,reconcile,supervisor][step]();
    if(error)body.insertAdjacentHTML('afterbegin','<p class="rError" role="alert">'+esc(error)+'</p>');
    assistant();
    actions.innerHTML=busy?btn('cancel','Dismiss pending answer','caseBack'):
      (step===3?btn('restart',icon('restart',14)+'Replay','caseBack')+btn('json','JSON','caseBack')+btn('html',icon('download',16)+(brief?'Save AI brief':'Save brief'),'caseGo'):
       (step?btn('back',icon('left',14)+'Back','caseBack'):'')+btn('next',['Trace the assets','Review the figures','Prepare brief'][step]+arrow,'caseGo'));
    scroll.scrollTop=0;body.focus({preventScroll:true});
  }
  function cancel(){
    epoch++;busy='';error='';clearInterval(timer);answer=null;question='';
  }
  function nav(i){
    if(i<0||i>3)return;
    cancel();step=i;ui.closeMenus();render();globe.resize();reset();
  }
  function displayRun(r){
    if(r.kind==='ask')answer=r;
    else if(r.kind==='brief')brief=r;
    else audit=r;
    render();
    const p=r.points.find(p=>p.source==='oslo')||r.points.find(p=>locations[p.source]);
    if(p)jump(locations[p.source],p);
  }
  async function submit(kind){
    if(busy)return;
    stop();error='';
    if(!token){
      const replay=runs[kind==='brief'?'brief':include?'updated':'prior'];
      if(replay?.include===include&&replay.kind===kind)displayRun(replay);
      return;
    }
    if(kind==='ask'&&!question.trim()){$('rQuestion')?.focus();return}
    const id=++epoch,start=Date.now();
    busy=kind;render();
    timer=setInterval(()=>{const t=body.querySelector('time');if(t)t.textContent=Math.floor((Date.now()-start)/1000)+'s'},1000);
    try{
      const res=await fetch('/api/case',{method:'POST',headers:{'Content-Type':'application/json','X-Nightglass':token},
        body:JSON.stringify({case:'ronin',kind,question:kind==='ask'?question.trim():'',include}),cache:'no-store',signal:AbortSignal.timeout(115000)});
      const r=await res.json();
      if(id!==epoch)return;
      clearInterval(timer);busy='';
      if(!res.ok){error=r.error||'Unable to complete this request.';render();return}
      if(r.kind!==kind||r.include!==include)throw Error();
      displayRun(r);
    }catch{
      if(id!==epoch)return;
      clearInterval(timer);busy='';error='Reader unavailable. Check the local launcher and retry.';render();
    }
  }
  root.onsubmit=e=>{e.preventDefault();submit('ask')};
  root.oninput=e=>{if(e.target.id==='rQuestion')question=e.target.value};
  root.onclick=e=>{
    const k=e.target.closest('[data-r]')?.dataset.r;
    if(!k)return;
    if(k==='tour'){play();return}
    stop();
    const [cmd,arg]=k.split('-');
    if(k.startsWith('step'))nav(+k.slice(4));
    else if(k==='next'||k==='back')nav(step+(k==='next'?1:-1));
    else if(k==='home')nav(0);
    else if(k==='restart'){include=false;audit=brief=prior=null;nav(0)}
    else if(k==='include'){
      cancel();include=!include;prior=include?audit:null;audit=brief=null;render();jump('NO');
    }else if(cmd==='map')jump(arg);
    else if(cmd==='doc'||k==='sources')showSource(arg);
    else if(k==='full')$('fullscreen').click();
    else if(k==='suggest'){$('rQuestion').value=question=prompts[step];$('rQuestion').focus()}
    else if(cmd==='model')submit(arg);
    else if(cmd==='locate'||cmd==='evidence'){
      const p=run().points[+arg];
      if(cmd==='locate')jump(locations[p.source],p);else showSource(p.source,p);
    }else if(k==='closeAnswer'||k==='cancel')nav(step);
    else if(k==='dismiss'){if(step===2)audit=null;else brief=null;nav(step)}
    else if(k==='json'||k==='html')saveRonin(report(),k);
  };
  document.addEventListener('keydown',e=>{
    if(!active()||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||e.target.matches('input,textarea'))return;
    if(e.key==='Escape'){
      if(!$('layers').hidden)ui.closeMenus();else if(tour)stop();else nav(answer||busy?step:0);
    }else if(e.key.toLowerCase()==='f')$('fullscreen').click();
    else if(e.target!==canvas&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();nav(step+(e.key==='ArrowLeft'?-1:1))}
  });
  return {active,reset,pick(p){stop();if(current===p.code)showSource(names[current][2]);else jump(p.code)},
    open(){ui.pause();ui.closeMenus();root.hidden=false;document.body.classList.add('inFile');document.title='Nightglass · Ronin Bridge';ui.options();nav(0)},
    fullscreen(full){$('fileFull').innerHTML=icon(full?'shrink':'expand',18);$('fileFull').setAttribute('aria-label',full?'Exit full screen':'Full screen')}};
}
