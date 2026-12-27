import {icon} from './icons.js';
import {exhibits,citations,caseContext,judgment,buildReport,legal,method,reviewed,coverage,attribution,docket} from './case-file.js';
import {evidenceRows,esc,exportCase,link,sourceDate} from './case-report.js';
import {openHandoff} from './handoff.js';

const $=id=>document.getElementById(id);
const storeKey='nightglass.dossier.11108195.v1';
const number=n=>String(n).padStart(2,'0');
const date=iso=>new Date(iso+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const action=(key,text,style='',extra='')=>'<button class="'+style+'" data-do="'+key+'" '+extra+'>'+text+'</button>';
const citation=(s,title)=>'<a class="doclink" target="_blank" rel="noopener noreferrer" title="'+esc(s.locator)+'" href="'+esc(s.url)+'">'+esc(title||s.publisher+' · '+date(s.published))+' '+icon('link',14)+'</a>';
const filing=e=>citation(e.court,'Indictment · p. '+e.page+' · Act '+e.act);
const tag=text=>'<div class="kicker">'+text+'</div>';
const arrow=icon('right',18);
const previous=icon('left',18);
const arrowButton=(key,label)=>action(key,label+arrow,'primary');
const back=label=>action('back',previous+label,'ghost');
const caution=text=>'<div class="boundary">'+esc(text)+'</div>';
const docketLabel='C.D. Cal. · '+docket;

export function createDossier(data,index,globe,ui){
  const entries=exhibits(data,index);
  const root=$('dossier'),canvas=$('overlay'),oldLabel=canvas.getAttribute('aria-label');
  const state={ids:entries.map(e=>e.id),court:true,note:'',share:false};
  let saved=true,stage=0,position=0,slide=0,restore,report;
  const active=()=>!root.hidden;
  const selected=()=>entries.filter(e=>state.ids.includes(e.id));
  const current=()=>entries[position];
  const isTest=()=>stage===1&&position===entries.length;
  const pageCount=()=>report.entries.length+2;
  const presentationEntry=()=>report?.entries[slide-1];
  const frozen=()=>buildReport(data,entries,state,new Date().toISOString());

  try{
    const draft=JSON.parse(localStorage.getItem(storeKey));
    if(draft&&Array.isArray(draft.ids)&&draft.ids.length&&draft.ids.every(id=>entries.some(e=>e.id===id))){
      state.ids=[...new Set(draft.ids)];
      state.court=draft.court!==false;
      state.note=typeof draft.note==='string'?draft.note.slice(0,1200):'';
      // Sharing an analyst note needs a fresh opt-in after reload.
    }
  }catch{saved=false}
  function save(){
    try{
      localStorage.setItem(storeKey,JSON.stringify({ids:state.ids,court:state.court,note:state.note}));
      saved=true;
    }catch{saved=false}
    if($('fileStatus'))$('fileStatus').textContent=saved?'Saved in this browser':'Tab only · Local save unavailable';
  }
  root.innerHTML=`
    <div class="fileTop">
      <button class="fileBrand" data-do="home" aria-label="Nightglass case overview"><img alt="" src="./mark.svg">Nightglass</button>
      <div id="fileSteps" role="group" aria-label="Case stages">
        ${['Globe','Investigate','Brief'].map((label,i)=>action('stage'+i,'<span>'+number(i+1)+'</span>'+label)).join('')}
      </div>
      <div class="fileTools">
        ${action('handoff',icon('handoff',17)+'AI handoff','handoffButton','aria-haspopup="dialog" title="Prepare a public evidence task for Astra or Dots"')}
        ${action('explore',icon('layers',17)+'<span>Explorer</span>','ghost','aria-label="Explorer" title="Explore all datasets"')}
        ${action('full',icon('expand',18),'square','id="fileFull" title="Full screen (F)" aria-label="Full screen"')}
      </div>
    </div>
    <div id="fileContext"></div>
    <div id="filePanel">
      <div id="fileTabs"></div>
      <div id="fileBody" tabindex="-1"></div>
      <div id="fileActions"></div>
    </div>
    <div id="fileLegend"></div>
    <div class="fileFoot">
      ${action('sources',icon('database',15)+'Sources & method','ghost')}
      <span>Independent public-source demo <i></i> Historical records only</span>
      <span id="fileStatus"></span>
    </div>`;
  const body=$('fileBody'),tabs=$('fileTabs'),bottom=$('fileActions');
  const entryForSlide=()=>entries.find(e=>e.id===presentationEntry()?.id);
  function reset(){
    const e=stage===1?current():stage===2?entryForSlide():null;
    const pins=(e?[e]:stage===0?entries:selected()).map(v=>v.pin);
    globe.show(pins,e?.pin||null);
    if(e){
      // Move the camera only. The focus is a country, never an incident location.
      const closeup={US:1.39,BD:2.18,GB:1.86}[e.country];
      const zoom=matchMedia('(max-width:760px)').matches?closeup*.84:closeup;
      globe.fly(e.pin.lat-7/zoom,e.pin.lon+13/zoom,zoom,940);
    }else globe.fly(46,-5,1.01);
  }
  function mapText(e){
    const title=e?'#'+e.id+' &nbsp; / &nbsp; '+esc(e.place):'Selected receivers';
    $('fileContext').innerHTML=tag('<i class="focusPoint"></i>'+title)+
      '<span>'+(e?esc(e.sector)+' · '+esc(e.period):'Country markers · No origin or route')+'</span>';
    $('fileContext').dataset.mobile=e?'Receiver · '+e.country:'Receivers only';
    $('fileLegend').innerHTML=stage===2?
      '<span>Intelligence brief &nbsp; / &nbsp; '+number(slide+1)+' of '+number(pageCount())+'</span>':
      '<span>Drag to rotate &nbsp; · &nbsp; Scroll to zoom</span>';
    canvas.setAttribute('aria-label','Interactive Earth. Selected receiver countries only. Drag or use arrow keys to rotate and plus or minus to zoom. Choose an incident in the panel.');
  }
  function overview(){
    body.innerHTML=tag('FBI investigation &nbsp; / &nbsp; 2014–2021')+
      '<h1>The Lazarus file</h1>'+
      '<p class="standfirst">What connects a film studio, a central bank and England’s health service?</p>'+
      '<div class="fileList">'+entries.map((e,i)=>action('read'+i,
        '<span class="year">'+e.period.slice(-4)+'</span><span><b>'+esc(e.name)+'</b><small>'+esc(e.place)+' · '+esc(e.sector)+'</small></span>'+arrow,'fileRow')).join('')+'</div>'+
      '<p class="fileIntro">Explore three public incidents in a single federal indictment. Separate the reported harm from what prosecutors allege.</p>';
    bottom.innerHTML=arrowButton('read0','Open investigation')+action('stage2',icon('present',17)+'Present brief','secondary');
  }
  function exhibit(e){
    const checked=state.ids.includes(e.id),only=checked&&state.ids.length===1;
    body.innerHTML=tag(esc(e.period)+' &nbsp; / &nbsp; '+esc(e.place))+
      '<div class="fileHead"><h1>'+esc(e.name)+'</h1>'+
      action('pin',icon(checked?'check':'add',16)+(checked?'In brief':'Add to brief'),'pin',
       'aria-pressed="'+checked+'" '+(only?'disabled title="Keep one incident in the brief"':''))+'</div>'+
      '<div class="entryText">'+tag('Reported impact')+'<p>'+esc(e.finding)+'</p>'+citation(citations[e.impact])+'</div>'+
      '<div class="entryText alleged">'+tag('Prosecution allegation')+'<p>'+esc(e.allegation)+'</p>'+filing(e)+'</div>'+
      caution(e.limit)+
      '<details class="trail"><summary>Archive evidence · EuRepoC #'+e.id+'</summary>'+
      '<p>Earliest and latest coded access or attempt. Dates may be approximate.</p>'+evidenceRows(e)+
      '<p>'+esc(e.distinction)+'</p>'+action('inspect','Inspect full archive record '+arrow,'secondary')+'</details>';
    bottom.innerHTML=back(position?'Previous':'Globe')+
      arrowButton('next',position===2?'Test the link':'Next · '+entries[position+1].name);
  }
  function testLink(){
    const result=judgment(state.court,state.ids.length);
    body.innerHTML=tag('Evidence check &nbsp; / &nbsp; '+docketLabel)+
      '<h1>What ties them together?</h1>'+
      '<div id="sourceSwitch" role="group" aria-label="Include in brief">'+
        action('court','With court records','','aria-pressed="'+state.court+'"')+
        action('impact','Impacts only','','aria-pressed="'+!state.court+'"')+'</div>'+
      '<div id="linkFinding" aria-live="polite"><h2>'+esc(result.title)+'</h2><p>'+esc(result.text)+'</p></div>'+
      (state.court?caseContext(state.ids.length).map(l=>'<div class="linkPoint">'+citation(citations[l.ref],l.heading+' · '+date(citations[l.ref].published))+'<p>'+esc(l.body)+'</p></div>').join(''):
        '<p class="separate">The brief now omits the indictment and both DOJ releases. EuRepoC provides record identifiers, dates and receiver context only. No shared actor is assumed.</p>')+
      caution(result.gap)+
      '<div class="includeList">'+tag('Include in brief · '+state.ids.length+' of 3')+
        entries.map((e,i)=>action('toggle'+i,icon(state.ids.includes(e.id)?'check':'add',14)+esc(e.shortName),'pin',
          'aria-pressed="'+state.ids.includes(e.id)+'" '+(state.ids.length===1&&state.ids.includes(e.id)?'disabled title="Keep one incident"':''))).join('')+'</div>'+
      '<label class="noteLabel" for="fileNote">Analyst note</label>'+
      '<textarea id="fileNote" maxlength="1200" placeholder="What evidence would change your assessment?">'+esc(state.note)+'</textarea>'+
      '<label class="share"><input type="checkbox" id="shareNote" '+(state.share?'checked':'')+'>Show this note in the presentation and exports</label>';
    bottom.innerHTML=action('editNote',icon('bookmark',15)+'Note & scope','ghost')+action('stage2',icon('present',18)+'Present brief','primary');
  }
  function showBrief(){
    const r=report,j=r.judgment,e=presentationEntry();
    const last=slide===pageCount()-1;
    tabs.innerHTML='<div class="slideNav">'+[...['Assessment'],...r.entries.map(a=>a.name),'Next step'].map((name,i)=>
      action('slide'+i,'<i></i>','','aria-label="'+esc(name)+'" aria-pressed="'+(i===slide)+'" title="'+esc(name)+'"')).join('')+'</div>'+
      '<div class="briefFiles">'+action('html',icon('download',15)+'HTML','ghost','title="Save printable brief"')+
      action('json',icon('download',15)+'JSON','ghost','title="Save reproducible data"')+'</div>';
    if(!slide){
      body.innerHTML=tag('Key judgment &nbsp; / &nbsp; '+(r.linkage.length?'Court and impact records':'Impact reports only'))+'<h1>'+esc(j.title)+'</h1><p class="standfirst">'+esc(j.text)+'</p>'+
        '<div class="fileList">'+r.entries.map((v,i)=>action('slide'+(i+1),
          '<span class="year">'+v.period.slice(-4)+'</span><span><b>'+esc(v.name)+'</b><small>'+esc(v.headline)+'</small></span>'+arrow,'fileRow')).join('')+'</div>'+
        (r.linkage.length?citation(citations.expansion,'DOJ · Expanded case · 17 Feb 2021')+
        '<p class="fine">The defendants are presumed innocent unless proven guilty. Public records through February 2021.</p>':
        '<p class="fine">Impact reports only. Prosecution records are excluded from this assessment.</p>');
    }else if(e){
      body.innerHTML=tag(esc(e.name)+' &nbsp; / &nbsp; '+esc(e.period))+'<h1>'+esc(e.headline)+'</h1>'+
        '<p class="standfirst">'+esc(e.finding)+'</p>'+citation(citations[e.impact])+
        (e.court?'<div class="entryText alleged">'+tag('Prosecution allegation')+'<p>'+esc(e.allegation)+'</p>'+filing(e)+'</div>':'')+
        caution(e.limit)+action('inspectSlide','Review evidence #'+e.id+' '+arrow,'ghost smallLink');
    }else{
      body.innerHTML=tag('Intelligence gaps &nbsp; / &nbsp; Recommendation')+
        '<h1>What would change the assessment?</h1><p class="standfirst">'+esc(j.next)+'</p>'+
        caution(j.gap)+(r.analystNote?'<div class="noteShown">'+tag('Analyst note · Unverified')+'<p>'+esc(r.analystNote)+'</p></div>':'')+
        '<p class="fine">'+esc(r.coverage)+'</p>'+
        '<div class="downloadRow">'+action('html',icon('download',16)+'Save printable brief','secondary')+action('json','Export JSON','ghost')+'</div>';
    }
    bottom.innerHTML=(slide?back('Previous'):action('test',previous+'Edit scope','ghost'))+
      (last?action('home',icon('restart')+'Return to globe','primary'):arrowButton('next','Next'));
  }
  function render(keepScroll=false,keepCamera=false){
    const scroll=body.scrollTop;
    ui.closeMenus();
    root.dataset.stage=stage;
    document.body.classList.toggle('fileSlides',stage===2);
    [...$('fileSteps').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===stage)));
    tabs.hidden=stage===0;
    tabs.innerHTML='';
    if(stage===0)overview();
    if(stage===1){
      tabs.innerHTML=[...entries.map(e=>e.shortName),'Test the link'].map((n,i)=>
        action('read'+i,esc(n),'','aria-pressed="'+(position===i)+'"')).join('');
      if(isTest())testLink();else exhibit(current());
    }
    if(stage===2)showBrief();
    mapText(stage===1?current():stage===2?entryForSlide():null);
    $('fileStatus').textContent=saved?'Local workspace':'Tab only · Local save unavailable';
    if(!keepCamera){globe.resize();reset()}
    body.scrollTop=keepScroll?scroll:0;
    if(!keepScroll)body.focus({preventScroll:true});
  }
  function evidence(i){
    position=i;stage=1;render();
  }
  function pick(pin){
    const i=entries.findIndex(e=>e.id===pin.id);
    if(i<0)return;
    if(stage===2){
      const idx=report.ids.indexOf(pin.id);
      if(idx>=0)goSlide(idx+1);
    }else evidence(i);
  }
  function goSlide(i){
    if(i<0||i>=pageCount())return;
    slide=i;render();
  }
  function advance(step){
    if(stage===2){
      if(slide+step<0)evidence(entries.length);
      else goSlide(slide+step);
    }else if(stage===1&&position+step>=0&&position+step<=entries.length)evidence(position+step);
    else if(stage===1&&position+step<0){stage=0;render()}
  }
  function sources(){
    const docs=[...Object.values(citations),...entries.map(e=>e.court)];
    $('sourceText').innerHTML='<div class="modal-title"><h2>Case sources & method</h2>'+action('','×','square','data-dismiss aria-label="Close"')+'</div>'+
      '<p>'+esc(attribution)+' Public documents reviewed '+reviewed+' UTC. Follow links to read the originals. The summaries are editorial and have no independent forensic verification.</p>'+
      '<h3>Full reading list · All scopes</h3><p>Impact-only briefs omit the three court pages and both DOJ releases.</p>'+
      docs.map(s=>'<p>'+link(s.url,s.title)+'<br>'+esc(s.publisher)+' · '+esc(sourceDate(s))+'<br>'+esc(s.locator)+'</p>').join('')+
      '<p>'+esc(docketLabel)+' · '+esc(legal)+'</p><h3>Historical records</h3><p>'+esc(data.creator)+' · '+link(data.record,data.title)+' · '+esc(data.published)+' · DOI '+esc(data.doi)+' · '+link(data.license,'CC BY 4.0')+'</p>'+
      '<p>'+esc(method)+'</p><p>'+esc(coverage)+'</p>'+
      '<p>Map adapted from NASA Earth Observatory’s 2016 Black Marble and Natural Earth boundaries and relief. Illustrative light and clouds. See Explorer → Sources for credits and file checksums.</p>';
    $('reader').showModal();$('reader').scrollTop=0;
  }
  function open(){
    if(active())return;
    ui.pause();ui.closeMenus();
    restore=globe.preserve();root.hidden=false;
    document.body.classList.add('inFile');
    ui.options();render();
    if(location.hash==='#explore')history.replaceState(null,'','#case');
  }
  function close(inspect){
    ui.closeMenus();root.hidden=true;
    document.body.classList.remove('inFile','fileSlides');
    canvas.setAttribute('aria-label',oldLabel);
    globe.resize();restore();ui.options();
    history.replaceState(null,'','#explore');
    if(inspect)ui.inspect(inspect);
    else $('openFile').focus({preventScroll:true});
  }
  function fullscreen(full){
    $('fileFull').innerHTML=icon(full?'shrink':'expand',18);
    $('fileFull').setAttribute('aria-label',full?'Exit full screen':'Full screen');
  }
  function previewRow(node){
    const key=node?.closest?.('.fileRow')?.dataset.do;
    const entry=key?.startsWith('read')?entries[+key.slice(4)]:
      key?.startsWith('slide')?entries.find(e=>e.id===report.ids[+key.slice(5)-1]):null;
    globe.preview(entry?.pin||null);
  }
  body.onpointerover=body.onfocusin=e=>previewRow(e.target);
  body.onpointerleave=body.onfocusout=()=>globe.preview(null);
  root.onclick=ev=>{
    const btn=ev.target.closest('[data-do]');
    if(!btn)return;
    const k=btn.dataset.do;
    if(k==='home'||k==='stage0'){stage=0;render()}
    else if(k==='stage1')evidence(position);
    else if(k==='stage2'){stage=2;report=frozen();goSlide(0)}
    else if(k==='explore')close();
    else if(k==='inspect')close(current());
    else if(k==='inspectSlide')evidence(entries.indexOf(entryForSlide()));
    else if(k==='full')$('fullscreen').click();
    else if(k==='sources')sources();
    else if(k==='handoff')openHandoff(stage===2?report:frozen(),stage===1?current()?.id:stage===2?presentationEntry()?.id:null);
    else if(k==='editNote'){$('fileNote').focus();body.scrollTop=body.scrollHeight}
    else if(k==='test')evidence(entries.length);
    else if(k==='back'||k==='next')advance(k==='next'?1:-1);
    else if(k.startsWith('read'))evidence(+k.slice(4));
    else if(k.startsWith('slide'))goSlide(+k.slice(5));
    else if(k==='pin'||k.startsWith('toggle')){
      const id=k==='pin'?current().id:entries[+k.slice(6)].id;
      if(!state.ids.includes(id))state.ids.push(id);
      else if(state.ids.length>1)state.ids=state.ids.filter(n=>n!==id);
      save();render(true,k==='pin');
      root.querySelector('[data-do="'+k+'"]').focus({preventScroll:true});
    }else if(k==='court'||k==='impact'){
      state.court=k==='court';save();render(false,true);
      root.querySelector('[data-do="'+k+'"]').focus({preventScroll:true});
    }else if(k==='html'||k==='json')exportCase({...report,createdAt:new Date().toISOString()},k);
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
      else if(stage===2)evidence(entries.length);
      else if(stage===1){stage=0;render()}
    }else if(e.key.toLowerCase()==='f')$('fullscreen').click();
    else if(stage&&e.target!==canvas&&['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault();advance(e.key==='ArrowRight'?1:-1);
    }
  });
  return {open,pick,reset,active,fullscreen};
}
