import {icon} from './icons.js';
import {createGlobe} from './globe.js';
import {historical} from './archive.js';
import {createRonin,bankRoute} from './ronin.js';
import {createDossier} from './dossier.js';
import {cities,regions,types,events,timestamp,start,day,end} from './scenario.js';

const $=id=>document.getElementById(id);
const format=value=>value.toLocaleString('en-US');
const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on));
const expanded=(el,on)=>el.setAttribute('aria-expanded',String(on));
const url=(href,name)=>`<a class="mini-link" href="${href}" target="_blank" rel="noopener noreferrer">${name} ${icon('link',15)}</a>`;
const choice=(name,value,active)=>`<button data-value="${value}" aria-pressed="${active}">${name}${active?icon('check',15):''}</button>`;
const eventIcon=t=>`<span class="event-icon" style="--color:${t.color}">${icon(t.icon,18)}</span>`;
const route=e=>e.from.name+icon('right',15)+e.to.name;
const logParts=['logHead','filters','rows','logFoot'];
const mobile=matchMedia('(max-width:880px)');
const state={public:false,region:'Global',type:null,priority:'All',search:'',time:end,speed:60,playing:false,selected:null,filters:false};
let globe,report,basemap,archive,dossier,records=[],inScope=[],serial=0;
let previousTime=0, animationFrame, throughTime=-1;
const regionName=name=>name==='Global'?'Global view':name;
const getData=async name=>{
  const result=await fetch('./data/'+name+'.json');
  if(!result.ok)throw Error('Local data unavailable. Check the web/data folder.');
  return result.json();
};

function closeMenus(){
  for(const el of document.querySelectorAll('[data-menu]')){
    $(el.dataset.menu).hidden=true;expanded(el,false);
  }
}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-menu]');
  if(e.target.closest('#layers'))return;
  const open=button&&$(button.dataset.menu).hidden;
  closeMenus();
  if(open){$(button.dataset.menu).hidden=false;expanded(button,true)}
});
function options(){
  $('layers').innerHTML='<h3>Globe style</h3><div class="looks">'+['orbit','night','atlas'].map(name=>'<button data-look="'+name+'" aria-pressed="'+(globe.options.style===name)+'">'+name+'</button>').join('')+
    '</div><h3>Map layers</h3>'+Object.entries({borders:'Boundaries',lights:'Night lights',clouds:'Illustrative clouds',labels:'Place labels',grid:'Graticule',motion:'Path animation'})
    .filter(([k])=>k!=='clouds'||globe.options.style!=='atlas')
    .filter(([k])=>k!=='motion'||(!state.public&&!dossier?.active())).map(([k,label])=>`<label>${label}<input data-key="${k}" type="checkbox" ${globe.options[k]?'checked':''}></label>`).join('');
  $('regions').innerHTML=Object.keys(regions).map(name=>choice(regionName(name),name,name===state.region)).join('')+
    '<p>'+(state.archive?'Filter by reported receiver region.':state.public?'Only countries listed by IC3 appear.':'Includes routes with either endpoint in the region.')+'</p>';
  $('regionLabel').textContent=regionName(state.region);
  $('speeds').innerHTML=[15,30,60,120].map(n=>choice(n+'×',n,n===state.speed)).join('');
  $('rate').firstElementChild.textContent=state.speed+'×';
}
function candidates(){
  const region=state.region;
  if(state.public)return report.countries.filter(c=>region==='Global'||c.region===region);
  return events.filter(e=>(region==='Global'||e.from.region===region||e.to.region===region)
    &&(state.priority==='All'||state.priority===e.priority)
    &&(!state.search||[e.from.name,e.to.name,types[e.type].label,e.id].some(v=>v.toLowerCase().includes(state.search))));
}
function updateSummary(){
  const pub=state.public;
  $('metric').textContent=pub?format(records.reduce((s,c)=>s+c.count,0)):format(records.length);
  $('unit').textContent=pub?'complaints':(state.type||state.search||state.priority!=='All'?'filtered ':'mapped ')+(records.length===1?'event':'events');
  $('logCount').textContent=records.length;
  $('segments').hidden=pub;
  if(pub){
    $('legend').textContent='Across '+records.length+' listed '+(records.length===1?'country':'countries')+' in 2025';
    $('explain').innerHTML=icon('info',15)+'<span>Circle area represents complaints by reported country. Locations are approximate.</span>';
    return;
  }
  const totals=Object.entries(types).map(([key,t])=>({key,...t,count:inScope.filter(e=>e.type===key&&e.time<=state.time).length}));
  $('segments').innerHTML=totals.filter(t=>t.count).map(t=>`<div style="flex:${t.count};background:${t.color};opacity:${!state.type||state.type===t.key?1:.23}"></div>`).join('');
  $('legend').innerHTML=totals.map(t=>`<button data-type="${t.key}" aria-pressed="${t.key===state.type}" title="Show only ${t.label}"><i style="--color:${t.color}"></i>${t.label}<b>${t.count}</b></button>`).join('');
  for(const el of $('legend').children) if(!state.type)el.removeAttribute('aria-pressed');
  $('explain').innerHTML=icon('info',15)+'<span>Fictional routes. No live activity or attribution.</span>';
}
function renderTrack(){
  if(state.public)return;
  const ticks=Array.from({length:90},()=>[]);
  for(const e of inScope)if(!state.type||e.type===state.type)ticks[Math.min(89,Math.floor(e.time/40))].push(e.type);
  const high=Math.max(2,...ticks.map(t=>t.length));
  $('ticks').innerHTML=ticks.map(typesHere=>'<span>'+(typesHere.length?
    typesHere.map(t=>`<i style="height:${Math.floor(92/high)}%;background:${types[t].color}"></i>`).join(''):
    '<i style="height:3px;background:#41454a"></i>')+'</span>').join('');
}
function updateTime(){
  const time=timestamp(state.time);
  $('time').textContent=time;
  $('scrub').value=Math.round(state.time);
  $('scrub').setAttribute('aria-valuetext',time+' UTC');
  $('track').style.setProperty('--pos',100*state.time/end+'%');
  for(const [i,el] of [...$('ticks').children].entries())el.classList.toggle('future',i*40>state.time);
}
function paintRows(){
  $('rows').innerHTML=records.map((e,i)=>{
    if(e.code)return `<button class="report-row" data-index="${i}"><small>${e.code}</small><b>${e.name}</b><strong>${format(e.count)}</strong></button>`;
    const t=types[e.type];
    return `<button class="event-row" data-index="${i}">${eventIcon(t)}<span class="row-data"><span><strong>${t.label}</strong><time datetime="${day}T${timestamp(e.time)}Z" title="Scenario time · UTC">${timestamp(e.time)}</time></span><span class="route">${route(e)}</span></span></button>`;
  }).join('')||`<p class="empty">No events match this view at the selected time.<button id="clear">Show all events</button></p>`;
  $('rows').scrollTop=0;
  $('priorities').innerHTML=['All','High','Medium','Low'].map(p=>`<button title="${p} priorities" aria-pressed="${state.priority===p}" data-value="${p}">${p}</button>`).join('');
  $('filter').classList.toggle('active',state.priority!=='All'||!!state.search);
}
function refresh(full=true){
  if(full){
    inScope=candidates();
    renderTrack();
  }
  const next=state.public?inScope:inScope.filter(e=>e.time<=state.time&&(!state.type||e.type===state.type)).sort((a,b)=>b.time-a.time);
  const currentCount=state.public?0:inScope.filter(e=>e.time<=state.time).length;
  if(full||throughTime!==currentCount){
    throughTime=currentCount;
    records=next;
    updateSummary();paintRows();
    globe.show(records,state.selected);
  }
  if(!state.public)updateTime();
}
function toggleParts(){
  for(const id of logParts)$(id).hidden=!!state.selected || (id==='filters'&&(!state.filters||state.public)) || (id==='logFoot'&&state.public);
  $('detail').hidden=!state.selected;
  $('filter').hidden=state.public;
  expanded($('filter'),state.filters);
  $('openLog').innerHTML=icon('list')+(state.selected?'Details':state.public?'Countries':'Event log');
}
function openLog(){
  document.body.classList.remove('collapsed');$('log').classList.add('mobile-open');
}
function hideLog(){
  globe.preview(null);
  $('log').classList.remove('mobile-open');
  if(!mobile.matches)document.body.classList.add('collapsed');
}
function clearSelection(recenter=false){
  state.selected=null;toggleParts();globe.show(records,null);
  if(recenter)globe.region(state.region);
}
function dl(rows){
  return '<dl>'+rows.map(([key,value])=>`<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')+'</dl>';
}
function inspect(e){
  pause();state.selected=e;globe.show(records,e);globe.focus(e);openLog();toggleParts();
  let html=`<div class="detail-actions"><button id="back" class="back">${icon('left',17)} ${e.code?'Country list':'Event log'}</button><button id="hideDetail" title="Hide details" aria-label="Hide details" class="square">${icon('panel')}</button></div>`;
  if(e.code){
    html+=`<h2>${e.name}</h2><p class="number">${format(e.count)}</p><p>Complaints received in 2025</p>
    ${dl([['Geography',e.region],['Resolution','Country'],['Source','IC3 · Table on p. 24']])}
    <h3>What this measures</h3><p>People reporting suspected crime to IC3 supplied their location. Complaints may include fraud or duplicate filings.</p>
    <h3>What remains unknown</h3><p>The report cannot establish an attacker’s location, event time or number of confirmed incidents. The point simply labels the country.</p>
    ${url(report.url,'Open the original table')}`;
  }else{
    const t=types[e.type];
    html+=`<h2>${eventIcon(t)} ${t.label}</h2>
      <p class="identity">SIMULATED · ${e.id}</p>
      <div class="path">${route(e)}</div>
      ${dl([['Scenario date','18 Jun 2026'],['Time',timestamp(e.time)+' UTC'],['Exercise priority',e.priority],['Source',e.local?'Added in this tab':'Nightglass exercise 1'],['Attribution','None']])}
      <h3>Scenario</h3><p>${t.evidence}</p>
      <h3>Analyst question</h3><p>${t.question}</p>
      <p class="note">Both cities are fictional endpoints placed at approximate city centers. The arc illustrates a scenario, with no observed network path or verified incident.</p>
      ${e.local?'<button class="text-link" id="removeEvent">Remove this event</button>':''}`;
  }
  html+='<button class="text-link" id="detailSource">Sources and limitations</button>';
  $('detail').innerHTML=html;$('detail').scrollTop=0;
  $('back').onclick=()=>clearSelection(true);
  $('hideDetail').onclick=hideLog;
  $('detailSource').onclick=showSources;
  if(e.local)$('removeEvent').onclick=()=>{events.splice(events.indexOf(e),1);clearSelection(true);refresh()};
}
function pause(){
  cancelAnimationFrame(animationFrame);
  state.playing=false;
  $('play').innerHTML=icon('play',21);
  $('play').setAttribute('aria-label','Play scenario');$('play').title='Play scenario (Space)';
}
function seek(value){
  if(state.selected)clearSelection(true);
  state.time=value;refresh(false);
}
function frame(now){
  if(!state.playing)return;
  const old=state.time;
  state.time=Math.min(end,old+Math.max(0,Math.min(now-previousTime,250))*.001*state.speed);
  previousTime=now;
  if(Math.floor(state.time)!==Math.floor(old))refresh(false);
  if(state.time>=end)pause();
  else animationFrame=requestAnimationFrame(frame);
}
function play(){
  if(state.public)return;
  if(state.playing){pause();return}
  if(state.selected)clearSelection(true);
  if(state.time>=end)seek(0);
  state.playing=true;previousTime=performance.now();
  $('play').innerHTML=icon('pause',19);
  $('play').setAttribute('aria-label','Pause scenario');$('play').title='Pause scenario (Space)';
  animationFrame=requestAnimationFrame(frame);
}
function setRegion(name,fresh=false){
  pause();clearSelection();state.region=name;
  globe.region(name);options();
  if(state.archive)archive.reset(name,fresh);else refresh();
  if(mobile.matches)hideLog();
}
function clearFilters(){
  state.type=null;state.search='';state.priority='All';state.filters=false;$('query').value='';
}
function mode(isPublic,isArchive=false){
  pause();clearFilters();state.public=isPublic;state.archive=isArchive;
  document.body.classList.toggle('public',isPublic);
  document.body.classList.toggle('history',isArchive);
  pressed($('archiveTab'),isArchive);pressed($('ic3Tab'),isPublic&&!isArchive);pressed($('simTab'),!isPublic);
  $('timeline').hidden=isPublic;$('reportFoot').hidden=!isPublic||isArchive;
  $('archiveFoot').hidden=$('archiveTools').hidden=!isArchive;
  $('status').lastElementChild.textContent=isArchive?'Historical · May 2024':isPublic?'IC3 · Public data':'Simulated data';
  $('logTitle').textContent=isPublic?'Countries':'Event log';
  $('openLog').innerHTML=icon('list')+(isPublic?'Countries':'Event log');
  if(!mobile.matches)openLog();
  setRegion('Global',true);
}
function showSources(){
  pause();
  const receipts=[['IC3 report',report],['Night imagery',basemap['night.jpg']],['Country boundaries',basemap['countries.geojson']],['Shaded relief',basemap['SR_50M.zip']]];
  $('sourceText').innerHTML=`
    <div class="modal-title"><h2>Sources and limitations</h2><button data-dismiss class="square" aria-label="Close">${icon('close')}</button></div>
    ${state.archive?archive.sourceText():''}
    <h3>Event map · Simulation</h3>
    <p>Nightglass exercise 1 contains 42 scripted events from 14:00 to 15:00 UTC on 18 June 2026. The event times, priorities, narratives and routes are invented. Additional events exist only in this tab. There is no live feed, IP lookup or actor attribution.</p>
    <h3>Reading the replay</h3>
    <p>Events accumulate up to the selected time. Bars group matching events into 40-second intervals. Moving highlights show fictional direction only. The map layers menu can turn them off. City points are approximate.</p>
    <h3>Public reports · FBI Internet Crime Complaint Center</h3>
    <p>2025 IC3 Annual Report, page 24. The 20 listed countries account for 50,422 complaints in this table.</p>
    <ul>${report.limitations.map(s=>'<li>'+s+'</li>').join('')}</ul>
    ${url(report.url,'2025 IC3 Annual Report, page 24 (PDF)')}
    <h3>Map imagery and geography</h3>
    <p>Night lights come from the 2016 Black Marble composite, courtesy of NASA Earth Observatory. Data from Suomi NPP VIIRS. Credit to Miguel Román and Joshua Stevens. Terrain colors, sunlight and procedural clouds are illustrative. They convey no weather, timing or event information. City lights are unrelated to event activity.</p>
    <p>Hovering or choosing a listed country highlights its generalized boundary for orientation. A fill does not measure exposure, affected area or intensity. Selectable shapes are approximate at coasts and borders. Point markers and list entries remain available for small territories.</p>
    ${url('https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/','NASA Earth at Night')}
    <p>Made with Natural Earth, 1:50m Admin 0 countries, version 5.1.1. Generalized de facto boundaries are for orientation. The map expresses no position on territorial claims.</p>
    ${url('https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/','Natural Earth boundaries')}
    <p>The shaded relief archive identifies its version as ${basemap['SR_50M.zip'].archiveVersion}. The publisher’s page lists 3.2.0. The checksum below identifies the exact file used.</p>
    ${url('https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/','Natural Earth 1:50m shaded relief')}
    <p>This independent local prototype has no agency endorsement. External source links require internet access.</p>
    <details><summary>Retrieval timestamps and SHA-256 checksums</summary>${receipts.map(([name,data])=>`<code>${name}<br>${data.retrievedAt}<br>${data.sha256}</code>`).join('')}</details>`;
  $('reader').showModal();$('reader').scrollTop=0;
}
function buildForm(){
  const citiesHTML=Object.keys(cities).sort((a,b)=>a.localeCompare(b,'en')).map(city=>'<option>'+city+'</option>').join('');
  $('from').innerHTML=$('to').innerHTML=citiesHTML;
  $('newType').innerHTML=Object.entries(types).map(([k,t])=>`<option value="${k}">${t.label}</option>`).join('');
  $('addEvent').onclick=()=>{
    pause();$('error').textContent='';
    $('from').value=Object.values(cities).find(c=>c.region===state.region)?.name||'London';
    $('to').value='Washington';
    $('newType').value=state.type||'ddos';
    $('newTime').value=timestamp(state.time);$('builder').showModal();
  };
  $('newEvent').onsubmit=e=>{
    e.preventDefault();
    const from=cities[$('from').value],to=cities[$('to').value];
    if(from===to){$('error').textContent='Choose two different cities.';return}
    const time=(Date.parse(day+'T'+$('newTime').value+'Z')-start)/1000;
    if(!Number.isFinite(time)||time<0||time>end){$('error').textContent='Choose a time between 14:00 and 15:00 UTC.';return}
    const item={from,to,time,priority:$('newPriority').value,type:$('newType').value,id:'LOCAL-'+ ++serial,simulated:true,local:true};
    events.unshift(item);$('builder').close();
    clearFilters();state.time=Math.max(state.time,time);
    if(state.region!==from.region&&state.region!==to.region)state.region='Global';
    options();refresh();inspect(item);
  };
}

function bind(){
  $('regions').onclick=e=>{
    const name=e.target.closest('button')?.dataset.value;
    if(name)setRegion(name);
  };
  $('layers').onchange=e=>globe.change(e.target.dataset.key,e.target.checked);
  $('layers').onclick=e=>{
    const look=e.target.closest('[data-look]')?.dataset.look;
    if(!look)return;
    e.stopPropagation();
    globe.change('style',look);options();$('layers').querySelector('[aria-pressed=true]').focus({preventScroll:true});
  };
  $('legend').onclick=e=>{
    const type=e.target.closest('button')?.dataset.type;
    if(!type)return;
    if(state.selected)clearSelection(true);
    state.type=state.type===type?null:type;refresh();
  };
  $('zoomIn').onclick=()=>globe.zoom(1.23);
  $('zoomOut').onclick=()=>globe.zoom(1/1.23);
  $('reset').onclick=()=>dossier?.active()?dossier.reset():state.archive?archive.resetCamera():state.selected?globe.focus(state.selected):globe.region(state.region);
  $('spin').onclick=()=>pressed($('spin'),globe.spin());
  $('fullscreen').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
    catch{$('fullscreen').title='Use the browser full-screen command instead'}
  };
  document.onfullscreenchange=()=>{
    const full=!!document.fullscreenElement;
    dossier?.fullscreen(full);
    $('fullscreen').innerHTML=icon(full?'shrink':'expand',20);
    $('briefFull').innerHTML=icon(full?'shrink':'expand',20);
    $('briefFull').setAttribute('aria-label',full?'Exit full screen':'Full screen');
    $('fullscreen').title=full?'Exit full screen (F)':'Full screen (F)';
    $('fullscreen').setAttribute('aria-label',$('fullscreen').title);
  };
  $('sources').onclick=showSources;
  for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',e=>{
    const b=dialog.getBoundingClientRect();
    const outside=e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom;
    if(e.target.closest('[data-dismiss]')||e.target===dialog&&outside)dialog.close();
  });
  $('simTab').onclick=()=>{if(state.public)mode(false)};
  $('ic3Tab').onclick=()=>{if(!state.public||state.archive)mode(true)};
  $('archiveTab').onclick=()=>{if(!state.archive&&archive)mode(true,true)};
  $('play').onclick=play;
  $('restart').onclick=()=>{pause();seek(0)};
  $('scrub').oninput=e=>{pause();seek(+e.target.value)};
  $('speeds').onclick=e=>{
    const rate=e.target.closest('button')?.dataset.value;
    if(rate){state.speed=+rate;options()}
  };
  $('filter').onclick=()=>{
    state.filters=!state.filters;toggleParts();
    if(state.filters)$('query').focus();
  };
  $('query').oninput=e=>{state.search=e.target.value.toLowerCase().trim();refresh()};
  $('priorities').onclick=e=>{
    if(e.target.dataset.value){state.priority=e.target.dataset.value;refresh()}
  };
  $('hideLog').onclick=hideLog;
  $('openLog').onclick=openLog;
  $('rows').onclick=e=>{
    if(state.archive)return archive.rowClick(e);
    const i=e.target.closest('button')?.dataset.index;
    if(i!==undefined)inspect(records[i]);
    if(e.target.id==='clear'){clearFilters();state.time=end;setRegion('Global')}
  };
  $('rows').onpointerover=e=>{
    if(state.archive)return archive.preview(e);
    const i=e.target.closest('button')?.dataset.index;
    if(i!==undefined&&e.pointerType==='mouse')globe.preview(records[i]);
  };
  $('rows').onpointerleave=()=>globe.preview(null);
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]'))return;
    if(!$('briefing').hidden||dossier?.active())return;
    if(e.key==='Escape'){
      if(document.querySelector('.popup:not([hidden])'))closeMenus();
      else if(state.archive&&archive.hasDetail())archive.back();
      else if(state.selected)clearSelection(true);
      else if(mobile.matches)hideLog();
      return;
    }
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
    if(e.key.toLowerCase()==='f')$('fullscreen').click();
    if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();play()}
  });
  mobile.onchange=()=>{document.body.classList.remove('collapsed');$('log').classList.remove('mobile-open')};
  buildForm();
}
const recordsFile=getData('archive').catch(error=>{console.warn(error);return null});
async function init(){
  const loaded=value=>{
    const progress=$('bootProgress');
    if(progress.hidden)return value;
    progress.value++;
    $('bootText').textContent=progress.value===progress.max?'Rendering the globe…':'Preparing map and records · '+progress.value+' of '+progress.max;
    return value;
  };
  let data;
  [report,basemap,globe,data]=await Promise.all([
    getData('ic3').then(loaded),getData('basemap').then(loaded),
    createGlobe(item=>dossier?.active()?dossier.pick(item):item.archive?archive.pick(item):inspect(item),loaded),recordsFile.then(loaded)
  ]);
  try {
    if(!data)throw Error('Historical file unavailable');
    archive=historical(data,globe,{openLog,hideLog,showSources,
      syncRegion:name=>{state.region=name;options()}});
  } catch(error) {
    $('archiveTab').disabled=true;$('archiveTab').title='Historical file unavailable';
    console.warn(error);
  }
  $('reportFoot').innerHTML='<b>2025 IC3 Annual Report</b><span>Top 20 countries outside the U.S. by complaint count. Reports may include duplicates and do not establish attack locations.</span>'+url(report.url,'View source (PDF)');
  bind();mode(false);
  if(archive)try{
    dossier=bankRoute()?createDossier(data,archive.index,globe,{pause,closeMenus,options}):
      await createRonin(data,globe,{pause,closeMenus,options});
    $('openFile').hidden=false;
    $('openFile').onclick=()=>dossier.open();
    if(location.hash!=='#explore')dossier.open();
  }catch(error){
    console.error(error);
    $('openFile').title='Case study unavailable';
  }
  if(!dossier&&location.hash!=='#explore'){
    $('bootProgress').hidden=true;
    $('bootText').textContent='The historical case could not be loaded. Reload to retry.';
    const button=$('readWithoutMap');
    button.textContent='Open Explorer in simulation mode';
    button.hidden=false;
    button.onclick=()=>{history.replaceState(null,'','#explore');$('loading').hidden=true};
    return;
  }
  $('loading').hidden=true;
}
init().catch(async error=>{
  console.error(error);
  $('bootProgress').hidden=true;
  $('bootText').textContent='Map unavailable. '+error.message;
  // The public brief remains readable even when graphics acceleration is disabled.
  const button=$('readWithoutMap');
  if(!bankRoute()){
    button.hidden=false;
    button.textContent='Read the Ronin Bridge brief without 3D';
    button.onclick=()=>{location.href='./ronin-brief.html'};
    return;
  }
  try{
    const [data,{buildIndex},{caseRecord,buildReport},{caseHTML}]=await Promise.all([
      recordsFile,import('./query.js'),import('./case-file.js'),import('./case-report.js')
    ]);
    if(!data)return;
    const record=caseRecord(data,buildIndex(data));
    const brief=buildReport(record,{include:true,lead:'holds',share:false},new Date().toISOString());
    button.hidden=false;
    button.textContent='Read the Bangladesh Bank brief without 3D';
    button.onclick=()=>{
      const frame=document.createElement('iframe');
      frame.title='Nightglass public brief';
      frame.srcdoc=caseHTML(brief);
      frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0';
      document.body.replaceChildren(frame);
    };
  }catch(failure){console.warn(failure)}
});
