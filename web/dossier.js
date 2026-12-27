import {icon} from './icons.js';
import {caseRecord,sources,payments,leads,assessment,buildReport,limits,method,note,vintage} from './case-file.js';
import {archiveText,exportCase,esc,link} from './case-report.js';
import {workflow} from './workflow.js';
import {createReader,liveMode} from './reader.js';

const $=id=>document.getElementById(id);
const steps=['Intake','Payments','Review','Leads','Brief'];
const num=i=>String(i+1).padStart(2,'0');
const storeKey='nightglass.bank.842.v1';
const btn=(key,label,style='',extra='')=>'<button class="'+style+'" data-do="'+key+'" '+extra+'>'+label+'</button>';
const tag=t=>'<div class="caseTag">'+t+'</div>';
const arrow=icon('right',17);
const back=icon('left',17);
const pressed=on=>'aria-pressed="'+on+'"';
const cite=(k,t)=>btn('source-'+k,'<span>['+sources[k].id+']</span> '+esc(t||sources[k].name),'caseCite','aria-haspopup="dialog"');
const roles={
  BD:['Bangladesh Bank','Account owner',24.21,101,1.02],
  US:['New York Fed','Account custodian',34,-89,1.52],
  PH:['Philippines','Destination',6,130,1.92],
  LK:['Sri Lanka','Destination',4,87,1.98]
};

export function createDossier(data,index,globe,ui){
  const record=caseRecord(data,index);
  const root=$('dossier'),canvas=$('overlay');
  const state={include:false,lead:'holds',payment:0,note:'',share:false};
  let reviewed=false;
  let stage=0,saved=true,pin,how=false;
  const active=()=>!root.hidden;
  const report=()=>{
    const r=buildReport(record,state,new Date().toISOString()),draft=reader.draft();
    if(draft){
      r.aiDraft=draft;
      r.workflow=(draft.recorded?'Recorded example from an earlier OpenAI Codex run. No call made in this replay.':
        'OpenAI Codex generated this draft from selected passages. Verbatim extracts were matched to those passages.')+
        ' Generated claims require human review. The separate case figures use local arithmetic. No evidence request was sent.';
    }else if(liveMode){
      r.workflow='Local case figures only. No model draft is included. No evidence request was sent.';
    }
    return r;
  };
  try{
    const s=JSON.parse(localStorage.getItem(storeKey));
    if(s){
      state.include=s.include===true;
      reviewed=s.reviewed===true;
      if(Object.hasOwn(leads,s.lead))state.lead=s.lead;
      if(typeof s.note==='string')state.note=s.note.slice(0,800);
    }
  }catch{saved=false}
  function save(){
    try{
      localStorage.setItem(storeKey,JSON.stringify({include:state.include,reviewed,lead:state.lead,note:state.note}));
      saved=true;
    }catch{saved=false}
    $('dossierSaveState').textContent=saved?'Saved in this browser':'Tab only · Storage unavailable';
  }
  root.innerHTML=`
    <div class="fileTop">
      ${btn('home','<img src="./mark.svg" alt="">Nightglass','fileBrand','aria-label="Nightglass case overview"')}
      <div id="fileSteps" role="group" aria-label="Investigation stages">
      ${steps.map((s,i)=>btn('step'+i,'<span>'+num(i)+'</span>'+s)).join('')}
      </div>
      <div class="caseTools">
        ${btn('sources',icon('archive',16)+'<span>Sources</span>','sourceBtn','aria-label="Case sources" aria-haspopup="dialog"')}
        ${btn('full',icon('expand',18),'square','id="fileFull" title="Full screen (F)" aria-label="Full screen"')}
      </div>
    </div>
    <div id="fileContext"></div>
    <div id="casePassage"></div>
    <div id="filePanel">
      <div id="caseScroll"><div id="fileBody" tabindex="-1"></div><div id="caseAI"></div></div>
      <div id="fileActions"></div>
    </div>
    <div id="caseAtlas" aria-label="Case geography">
      ${btn('tour',icon('globe',16)+'Tour','tourBtn','aria-label="Tour case locations"')}
      ${Object.keys(roles).map(c=>btn('place-'+c,c,'atlasPlace','title="'+roles[c][0]+' · '+roles[c][1]+'" aria-label="Visit '+roles[c][0]+'"')).join('')}
    </div>
    <div class="fileFoot">
      <span>Independent case study <i></i> Historical public records</span>
      <span>${liveMode?'OpenAI Codex <i></i> Live requests · Public excerpts only':'Offline demo <i></i> Examples and recordings · No model connected'}</span>
      <span id="dossierSaveState"></span>
    </div>`;
  const body=$('fileBody'),scroll=$('caseScroll');
  let tour=0;
  const reader=createReader({state,stage:()=>stage,go:navigate,visit,changeScope(include){
    state.include=include;reviewed=include;save();display(true);
  }});
  function stopTour(){
    clearInterval(tour);tour=0;
    const b=root.querySelector('[data-do="tour"]');
    b.innerHTML=icon('globe',16)+'Tour';b.setAttribute('aria-pressed','false');
  }
  function visit(code,point){
    stopTour();
    if(!code){reset();return}
    if(stage===1&&!point&&code!=='BD'){
      state.payment=payments.findIndex(p=>p.code===code);display(true);return;
    }
    reset(code,point);
  }
  function playTour(){
    if(tour){stopTour();return}
    const b=root.querySelector('[data-do="tour"]');
    b.innerHTML=icon('pause',16)+'Stop';b.setAttribute('aria-pressed','true');
    const order=['US','PH','LK','BD'];
    reset(order.shift());
    tour=setInterval(()=>{
      if(!order.length){stopTour();reset();return}
      reset(order.shift());
    },4400);
  }
  for(const event of ['pointerdown','wheel','keydown'])canvas.addEventListener(event,stopTour);
  function geography(){
    if(stage===0||stage===4)return ['BD','indictment'];
    if(stage===1)return [payments[state.payment].code,'indictment'];
    if(stage===2)return state.include?['LK','affidavit']:['LK','indictment'];
    return [leads[state.lead].code,leads[state.lead].source];
  }
  function reset(target,point){
    const [code,key]=target?[target,point?.source||'indictment']:geography();
    const [exhibit,role,lat,lon,z]=roles[code];
    for(const b of root.querySelectorAll('.atlasPlace'))b.setAttribute('aria-pressed',String(b.dataset.do==='place-'+code));
    const place=data.places.find(p=>p.code===code);
    const oblique=target?code!=='BD':stage>0&&stage<4;
    pin={...place,id:record.id,exhibit,shortName:code==='BD'?'Bangladesh':exhibit,role:role.toUpperCase(),source:key,oblique};
    globe.show([pin],pin);
    const small=matchMedia('(max-width:760px)').matches;
    globe.fly(lat,lon,oblique?Math.max(1.58,z)*(small ? .84 : 1):z,target?1650:1150);
    $('fileContext').innerHTML=tag('<i></i>'+role+' &nbsp; / &nbsp; '+esc(place.name))+
      '<span>Country marker · No origin or route</span>';
    canvas.setAttribute('aria-label','Interactive Earth. '+place.name+', '+role+'. Country-level context only. Drag or use arrows to rotate, plus or minus to zoom. Select the marker for the source.');
    const passage={
      indictment:code==='US'?['Federal indictment · Act 6','approximately $951 million']:
        ['Federal indictment · Act 6','approximately $81 million to bank accounts in the Philippines and $20 million to a bank account in Sri Lanka'],
      affidavit:['FBI affidavit · ¶144','The $20,000,000 sent to Sri Lanka was stopped by the recipient bank and the money never reached the intended recipient.'],
      civil:['Civil allegation · 226 AD3d 66','waited over six hours to place the holds'],
      joint:['Joint statement · 2019','continue to work together to recover the funds stolen from Bangladesh Bank']
    }[key];
    $('casePassage').innerHTML=point?btn('source-'+key,
      '<span>['+sources[key].id+'] '+esc(point.locator)+icon('right',15)+'</span>'+
      (point.extract?'<q>'+esc(point.extract)+'</q>':'<span>Recorded finding</span>'+esc(point.claim)),'passage','aria-haspopup="dialog"'):
      oblique?btn('source-'+key,
      '<span>['+sources[key].id+'] '+esc(passage[0])+icon('right',15)+'</span><q>'+esc(passage[1])+'</q>','passage','aria-haspopup="dialog"'):'';
  }
  function sourceRow(k,title,spot){
    return btn('source-'+k,'<span>['+sources[k].id+']</span><b>'+title+'</b><small>'+spot+'</small>'+icon('right',16),'sourceRow','aria-haspopup="dialog"');
  }
  function intake(){
    return tag('FBI analyst concept &nbsp; / &nbsp; 4 Feb 2016')+
      '<h1>Bangladesh Bank</h1><p class="caseIntro">Prosecutors put the attempted theft at <strong>$951 million.</strong> How much did the bank actually lose?</p>'+
      '<div class="caseGroup">'+tag('Key records')+
      sourceRow('indictment','Federal indictment','Act 6')+
      sourceRow('affidavit','FBI affidavit','¶ 144')+
      sourceRow('joint','Joint bank statement','2019')+'</div>';
  }
  function funds(){
    const choice=payments[state.payment];
    return tag('Payment orders &nbsp; / &nbsp; 4 Feb 2016')+
      '<h1>Follow the money</h1><p class="caseIntro">The indictment describes three amounts. Which ones represent transfers?</p>'+
      '<div class="caseGroup paymentRows" role="group" aria-label="Payment figures">'+payments.map((p,i)=>btn('pay'+i,
        '<span>$'+p.amount+'M</span><b>'+p.label+'</b><small>'+p.status+'</small>'+icon('locate',16),'paymentRow',pressed(i===state.payment))).join('')+'</div>'+
      '<p class="caseFact">'+esc(choice.detail)+' '+cite('indictment','Act 6')+'</p>'+
      '<div class="caseEquation"><b>$81M + $20M</b><span>≈ $101M sent</span></div>'+
      '<p class="caseFine">Approximate USD. Beneficiary receipt still needs checking.</p>';
  }
  function review(){
    const a=assessment(state.include);
    return tag('Evidence review &nbsp; / &nbsp; Sri Lanka')+
      '<h1>Did all $101M arrive?</h1>'+
      '<div class="reviewToggle" role="group" aria-label="Evidence included in assessment">'+
      btn('without','Indictment only','',pressed(!state.include))+btn('with','With FBI affidavit','',pressed(state.include))+'</div>'+
      '<div class="lossReview" aria-live="polite"><div class="lossFigures">'+
      [['Sent','$101M'],['Stopped',state.include?'$20M':'Unknown'],['Initial loss',state.include?'$81M':'Unknown']].map(([label,value])=>'<div><small>'+label+'</small><b>'+value+'</b></div>').join('')+
      '</div><p class="caseFact">'+esc(a.text)+' '+cite(state.include?'affidavit':'indictment',state.include?'FBI ¶144':'Act 6')+'</p></div>'+
      '<div class="caseLimit"><b>Final loss remains unknown</b><p>The banks described a recovery effort without stating a final balance. '+cite('joint','Joint statement')+'</p></div>';
  }
  function nextLead(){
    const lead=leads[state.lead];
    return tag('Investigative lead &nbsp; / &nbsp; Select one')+
      '<h1>What would you verify?</h1>'+
      '<div class="reviewToggle" role="group" aria-label="Proposed follow-up">'+Object.entries(leads).map(([k,l])=>btn('lead-'+k,l.name,'',pressed(k===state.lead))).join('')+'</div>'+
      '<p class="caseFact">'+esc(lead.fact)+' '+cite(lead.source,state.lead==='holds'?'Civil appeal':'Bank statement')+'</p>'+
      '<p class="caseFine">'+esc(lead.limit)+'</p>'+
      '<div class="caseLimit">'+tag('Draft request · Unsent')+'<p>'+esc(lead.request)+'</p></div>'+
      '<details class="leadNote"><summary>Analyst note'+(state.note?' · Saved locally':'')+'</summary>'+
      '<label for="fileNote">Public demo material only. Stored unencrypted in this browser.</label>'+
      '<textarea id="fileNote" rows="3" maxlength="800" placeholder="What would change the assessment?">'+esc(state.note)+'</textarea>'+
      '<label><input type="checkbox" id="shareNote" '+(state.share?'checked':'')+'>Include this note in the brief and exports</label></details>';
  }
  function brief(){
    const r=report(),a=r.assessment;
    return tag('Supervisor brief &nbsp; / &nbsp; Bangladesh Bank')+
      '<h1>'+esc(a.title)+'</h1><p class="caseFact">Prosecutors allege a $951M attempt and about $101M in transfers. '+cite('indictment','Act 6')+'</p>'+
      '<p class="caseFact">'+(r.includeAffidavit?'The Sri Lankan bank stopped $20M. The FBI agent reports that about $81M reached Philippine accounts. '+cite('affidavit','FBI ¶144'):'The FBI affidavit is excluded. Beneficiary receipt is unconfirmed in this review.')+'</p>'+
      '<p class="caseFact">'+esc(a.qualification)+' '+cite('joint','Banks')+'</p>'+
      '<div class="caseLimit">'+tag('Recommendation · '+esc(r.lead.name))+'<p>'+esc(r.lead.request)+' '+cite(r.lead.source,'Basis')+'</p></div>'+
      (r.analystNote?'<div class="noteShown">'+tag('Analyst note · Unverified')+'<p>'+esc(r.analystNote)+'</p></div>':'')+
      '<p class="caseFine">Approximate amounts in USD. Charges remain allegations. No conclusion about individual responsibility.</p>';
  }
  function assist(){
    const w=workflow(stage,state);
    $('caseAI').innerHTML='<div id="offlineInfo"><div class="aiHeading">'+esc(w.name)+' · Integration concept</div>'+
      '<p>'+esc(w.role)+'</p>'+
      '<details id="aiDetail" '+(how?'open':'')+'><summary>How this would work</summary>'+
      '<div>'+tag('Proposed instruction')+'<p>'+esc(w.task)+'</p>'+tag('Local example · No model call')+
      '<pre>'+esc(JSON.stringify(w.result,null,2))+'</pre>'+tag('Human check')+'<p>'+esc(w.check)+'</p>'+link(w.url,'OpenAI documentation')+'</div></details></div>';
    const details=$('aiDetail');
    details.ontoggle=()=>{
      if(!details.isConnected||details.open===how)return;
      how=details.open;
      if(how)details.scrollIntoView({block:'nearest'});
    };
  }
  function display(keep=false){
    stopTour();
    const previous=scroll.scrollTop;
    ui.closeMenus();root.dataset.stage=stage;
    for(const [i,b] of [...$('fileSteps').children].entries()){
      b.setAttribute('aria-pressed',String(i===stage));
      b.classList.toggle('complete',i<stage);
    }
    if(!keep)how=false;
    body.innerHTML=[intake,funds,review,nextLead,brief][stage]();
    assist();
    $('fileActions').innerHTML=(stage===4?btn('replay',icon('restart',15)+'Replay','caseBack','title="Start again with the indictment only. Keep your note in this browser."'):
      stage?btn('back',back+'Back','caseBack'):'')+
      (stage===4?btn('json','JSON','caseBack','title="Export structured case"')+btn('html',icon('download',17)+'Save brief','caseGo','title="Save a printable HTML brief"'):
      stage===2&&!reviewed?btn('compare','Check the FBI affidavit'+arrow,'caseGo'):
      btn('next',['Find the payments','Review the $101M','Choose a lead','Prepare brief'][stage]+arrow,'caseGo'));
    reader.render();
    $('dossierSaveState').textContent=saved?'Local workspace':'Tab only · Storage unavailable';
    if(!keep)body.focus({preventScroll:true});
    scroll.scrollTop=keep?previous:0;
    globe.resize();reset();
  }
  function navigate(i){
    if(i>=0&&i<steps.length){stage=i;display()}
  }
  function references(key,context){
    const docs=Object.entries(sources);
    stopTour();
    let preview='';
    if(context&&context.source===key){
      const start=context.text.indexOf(context.extract);
      if(start!==-1){
        const url=['A145','A146'].includes(context.ref)?sources[key].url.replace('#page=60','#page=61'):sources[key].url;
        preview='<section class="sourceExcerpt">'+tag('Model input · '+sources[key].name)+
        '<p>'+esc(context.text.slice(0,start))+'<mark>'+esc(context.extract)+'</mark>'+
        esc(context.text.slice(start+context.extract.length))+'</p><p>'+link(url,context.locator)+'</p>'+
        '<small>Retrieved '+esc(context.receipt.fetched)+' · Whitespace normalized</small></section>';
      }
    }
    if(key)docs.sort(([a],[b])=>Number(b===key)-Number(a===key));
    $('sourceText').innerHTML='<div class="modal-title"><h2 id="fileSourceTitle">Bangladesh Bank · Sources</h2>'+btn('',icon('close',19),'square','data-dismiss aria-label="Close sources"')+'</div>'+
      preview+(key?'':'<p>Full case library · Select a record to inspect the passage and its limits. The brief lists only the records used in your assessment.</p>')+
      '<div class="caseDocs">'+docs.map(([k,d])=>'<details '+(key===k?'open':'')+'><summary>['+d.id+'] '+esc(d.name)+'</summary>'+
      '<p><b>'+esc(d.kind)+'</b> · '+esc(d.when)+'</p><p>'+esc(d.summary)+'</p><p>'+esc(d.limit)+'</p>'+
      '<p>'+link(d.url,d.title)+'<br>'+esc(d.locator)+'</p></details>').join('')+'</div>'+
      archiveText(record)+'<h3>How to read this reconstruction</h3><p>'+esc(method)+'</p><p>'+esc(limits)+'</p><p>'+esc(note)+'</p>'+
      '<p>'+(liveMode?'Codex receives your submitted text and selected public passages only. The live reader uses the bank statements, Act 6, optional affidavit ¶¶144–146 and, for the timing lead, two passages from the civil opinion. The DOJ announcement is background only. Exact quote matching cannot verify the reasoning.':'The offline site uses recorded OpenAI examples and local calculations. No model is connected.')+' No agency access. Source check · '+vintage+' UTC.</p>'+
      '<p>Map adapted from NASA Earth Observatory’s 2016 Black Marble (Suomi NPP VIIRS, Miguel Román and Joshua Stevens) and Natural Earth boundaries and relief. Color, clouds and light are illustrative. '+link('https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/','NASA')+' · '+link('https://www.naturalearthdata.com/','Natural Earth')+'</p>';
    $('reader').setAttribute('aria-label','Case sources');
    $('reader').showModal();$('reader').scrollTop=0;
  }
  function open(){
    if(active())return;
    ui.pause();ui.closeMenus();root.hidden=false;
    document.body.classList.add('inFile');
    if(location.hash==='#explore')history.replaceState(null,'','#case');
    document.title='Nightglass · The Bangladesh Bank case';
    ui.options();display();
  }
  function fullscreen(full){
    $('fileFull').innerHTML=icon(full?'shrink':'expand',18);
    $('fileFull').setAttribute('aria-label',full?'Exit full screen':'Full screen');
  }
  root.onclick=e=>{
    const b=e.target.closest('[data-do]');
    if(!b)return;
    const k=b.dataset.do;
    if(k==='tour')playTour();
    else if(k.startsWith('place-'))visit(k.slice(6));
    else if(k==='next'||k==='back')navigate(stage+(k==='next'?1:-1));
    else if(k==='replay'){
      reviewed=false;
      reader.clear();
      Object.assign(state,{include:false,lead:'holds',payment:0,share:false});
      save();navigate(0);
    }
    else if(k==='home')navigate(0);
    else if(k.startsWith('step'))navigate(+k.slice(4));
    else if(k==='sources')references();
    else if(k.startsWith('source-'))references(k.slice(7),reader.citation(b.dataset.citation));
    else if(k==='full')$('fullscreen').click();
    else if(k==='html'||k==='json')exportCase(report(),k);
    else{
      if(k.startsWith('pay'))state.payment=+k.slice(3);
      else if(k==='with'||k==='without'||k==='compare'){state.include=k!=='without';reviewed=true}
      else if(k.startsWith('lead-'))state.lead=k.slice(5);
      else return;
      save();display(true);
      root.querySelector('[data-do="'+(k==='compare'?'with':k)+'"]').focus({preventScroll:true});
    }
  };
  root.oninput=e=>{
    if(e.target.id==='fileNote'){state.note=e.target.value;save()}
    if(e.target.id==='shareNote')state.share=e.target.checked;
  };
  document.addEventListener('keydown',e=>{
    if(!active()||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
    if(e.target.matches('textarea,input'))return;
    if(e.key==='Escape'){
      if(!$('layers').hidden)ui.closeMenus();
      else if(how)$('aiDetail').open=false;
      else navigate(0);
    }else if(e.key.toLowerCase()==='f')$('fullscreen').click();
    else if(e.target!==canvas&&['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault();
      if(stage===2&&!reviewed&&e.key==='ArrowRight')root.querySelector('[data-do="compare"]').click();
      else navigate(stage+(e.key==='ArrowRight'?1:-1));
    }
  });
  return {open,pick(item){if(item===pin)references(item.source)},reset,active,fullscreen};
}
