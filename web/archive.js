import {icon} from './icons.js';
import {buildIndex,emptyQuery,shortCode,queryLabels} from './query.js';
import {filterEditor} from './filters.js';
import {createWorkspace} from './workspace.js';
import {createBriefing} from './briefing.js';
import {summarize,breakdownHTML,narrow,referencesHTML} from './analysis.js';

const $=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('en-US');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const list=items=>items?.length?items.map(esc).join(' · '):'Not available';
const link=(href,name)=>`<a href="${href}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`;

export function historical(data,globe,{openLog,hideLog,showSources,syncRegion}){
  const index=buildIndex(data);
  const {places}=index;
  const years=[...new Set(data.incidents.map(i=>i.start?.slice(0,4)).filter(Boolean))].sort().reverse();
  $('year').innerHTML='<option value="">All start years</option>'+years.map(y=>'<option>'+y+'</option>').join('')+'<option value="blank">Start unknown</option><option value="range">Date range…</option>';
  const search=$('findArchive');
  let q=emptyQuery(),selected=null,byCase=false,result,rows=[],shown=0,lastScroll=0,drilled=false;
  const presentation=createBriefing(data,index,globe,restore);
  const workspace=createWorkspace(data,index,{restore,refreshSaved,currentQuery:()=>({...q}),present:presentation.start});
  let previous=null;
  function openSummary(){
    const stats=summarize(result);
    const filters=queryLabels(q,places).join(' · ')||'All archive records';
    $('summaryBody').innerHTML=`
      <div class="summaryScope"><strong>${fmt(stats.denominator)}</strong> distinct incident${stats.denominator===1?'':'s'}<span>${esc(filters)}</span></div>
      <p>${stats.denominator?'Choose a count to narrow the results and map. Bars show shares of all '+fmt(stats.denominator)+' matched IDs.':'No IDs match these filters. Shares are unavailable.'}</p>
      ${breakdownHTML(stats,true)}
      <p>Each ID has one coded start year or an unknown start. Dates refer to earliest access or attempt. Coverage ends 2 May 2024.</p>
      <p>Each ID counts once per category on matching receiver rows. Countries and categories overlap, so their counts cannot be added. “Unknown” is a source code. “Unavailable” groups blanks and missing codes.</p>`;
    $('querySummary').showModal();$('querySummary').scrollTop=0;
  }
  $('breakdownButton').onclick=openSummary;
  $('summaryBody').onclick=e=>{
    const button=e.target.closest('button[data-bucket]');
    if(!button||button.disabled)return;
    const prior={...q};
    q=narrow(q,button.dataset.bucket,button.dataset.value);
    $('querySummary').close();
    byCase=true;drilled=false;render();resetCamera();
    previous=prior;$('undoBucket').hidden=false;
  };
  $('undoBucket').onclick=()=>{
    if(!previous)return;
    q=previous;render();resetCamera();openSummary();
  };
  const edit=filterEditor(index,years,draft=>{
    drilled=false;q=draft;byCase=true;render();resetCamera();
  });
  const labels=code=>places.get(code)?.name||code;
  const codesFor=item=>new Set(result.receivers.get(item.id).map(r=>r.code).filter(Boolean));

  function overview(){
    const {mapped,matches}=result;
    const size=selected?codesFor(selected).size:0;
    $('metric').textContent=selected?'#'+selected.id:fmt(matches.length);
    $('unit').textContent=selected?'incident ID':matches.length===1?'unique incident':'unique incidents';
    $('segments').hidden=true;
    $('legend').innerHTML=selected?
      (size?'<strong>'+size+'</strong> matching receiver '+(size===1?'location':'locations'):'No matching country point'):
      `<strong>${fmt(mapped)}</strong> with matching country points<br><strong>${fmt(matches.length-mapped)}</strong> without country points`;
    $('explain').innerHTML=icon('info',15)+'<span>'+(selected?'Only matching receivers appear on the map. No physical path is established.':'Each incident counts once per receiver country. Country totals can overlap.')+'</span>';
  }
  function controls(){
    $('byPlace').setAttribute('aria-pressed',String(!byCase));
    $('byPlace').textContent=drilled?'All countries':'Countries';
    $('byCase').setAttribute('aria-pressed',String(byCase));
    $('placeFilter').hidden=!q.country;
    $('placeFilter').innerHTML=q.country?'<span>'+esc(q.country==='unmapped'?'Unmapped':labels(q.country))+'</span>'+icon('close',14):'';
    const chips=queryLabels({...q,country:'',term:'',region:'Global'},places);
    const group=$('summaryFilter');
    group.hidden=!chips.length;
    group.textContent=chips.join(' · ');
    group.title=group.textContent;
    $('applied').hidden=!q.country&&!chips.length&&!q.term&&q.region==='Global';
    const filterCount=chips.length+Number(!!q.country);
    $('refine').querySelector('span').textContent=filterCount?'Filters ('+filterCount+')':'Filters';
    $('refine').classList.toggle('active',filterCount>0);
    if(search.value!==q.term)search.value=q.term;
    $('year').value=(q.from||q.to)?'range':q.year;
    $('logTitle').textContent=byCase?'Incidents':'Receivers';
    $('openLog').innerHTML=icon('list')+(byCase?'Incidents':'Receivers');
    $('logCount').textContent=fmt(rows.length);
  }
  function render(){
    previous=null;$('undoBucket').hidden=true;
    result=index.search(q);
    rows=byCase?result.matches:result.pins;
    overview();controls();
    $('rows').replaceChildren();shown=0;
    if(rows.length)more();
    else if(result.matches.length)$('rows').innerHTML='<div class="empty">These incidents have no matching country point.<button data-list>View incidents</button></div>';
    else $('rows').innerHTML='<div class="empty">No matching incidents.<button data-reset>Clear archive filters</button></div>';
    $('rows').scrollTop=0;
    globe.show(result.pins,null);
  }
  function more(){
    $('rows').querySelector('[data-more]')?.remove();
    const batch=rows.slice(shown,shown+60);
    $('rows').insertAdjacentHTML('beforeend',batch.map(row=>{
      if(row.code)return `<button class="report-row" data-code="${row.code}"><small>${row.code}</small><b>${esc(row.name)}</b><strong>${fmt(row.count)}</strong></button>`;
      const countries=[...codesFor(row)];
      const where=countries.length?labels(countries[0])+(countries.length>1?' +'+(countries.length-1):''):'No mapped receiver';
      const contested=row.claims.some(c=>c.basis?.includes('Contested attribution'));
      return `<div class="incidentLine">
        <button class="case-row" data-case="${row.id}"><span>#${row.id} · ${row.start||'Start unknown'}</span>
        <b>${esc(row.title)}</b><small>${esc(where)}${contested?' · <em>Contested</em>':''}</small></button>
        <button class="pinCase" data-save="${row.id}">${icon('bookmark',17)}</button>
      </div>`;
    }).join(''));
    shown+=batch.length;
    if(shown<rows.length)$('rows').insertAdjacentHTML('beforeend','<button class="text-link" data-more>Show more</button>');
    refreshSaved();
  }
  function refreshSaved(){
    if(!document.body.classList.contains('history'))return;
    for(const button of $('rows').querySelectorAll('[data-save]')){
      const saved=!!workspace.entry(+button.dataset.save);
      button.setAttribute('aria-pressed',String(saved));
      button.title=saved?'Saved · open case':'Add incident #'+button.dataset.save+' to case';
      button.setAttribute('aria-label',button.title);
    }
    if(selected&&$('recordEditor'))workspace.editor(selected,q,result.matches);
  }
  function layout(detail){
    $('logHead').hidden=$('archiveTools').hidden=$('rows').hidden=detail;
    $('detail').hidden=!detail;
    $('filter').hidden=$('logFoot').hidden=$('filters').hidden=true;
  }
  function reset(name,fresh=false){
    if(fresh)q=emptyQuery();
    q.region=name;
    if(name!=='Global'&&q.country&&places.get(q.country)?.region!==name)q.country='';
    if(fresh)byCase=false;
    selected=null;drilled=false;layout(false);render();
  }
  function clear(){
    syncRegion('Global');reset('Global',true);globe.region('Global');
  }
  function restore(query,id){
    syncRegion(query.region);q=query;drilled=false;byCase=true;selected=null;
    openLog();layout(false);render();
    if(id)showIncident(index.records.get(id).item);
    else resetCamera();
  }
  function pick(place){
    if(presentation.active())return presentation.focus(place);
    if(selected){globe.focus(place);openLog();return}
    if(index.countryLookup.get(q.term.trim().toLowerCase())===place.code)q.term='';
    q.country=place.code;drilled=true;byCase=true;render();globe.focus(place);openLog();
  }
  function showIncident(item){
    selected=item;
    lastScroll=$('rows').scrollTop;
    layout(true);overview();
    const eligible=result.receivers.get(item.id);
    const related=[...codesFor(item)].map(code=>({...places.get(code),archive:true,count:1}));
    globe.show(related,null);
    if(related.length)globe.focus(related[0]);
    $('openLog').innerHTML=icon('list')+'Details';
    const detail=$('detail');
    const receivers=new Map();
    for(const r of eligible){
      const name=r.code||r.label||'Blank country field';
      if(!receivers.has(name))receivers.set(name,[]);
      receivers.get(name).push(shortCode(r.category));
    }
    const receiverButtons=[...receivers].map(([code,categories])=>`<div>${places.has(code)?
      '<button data-point="'+code+'">'+esc(labels(code))+' '+icon('locate',14)+'</button>':'<strong>'+esc(code)+' · unmapped</strong>'}
      <p>${list(categories)}</p></div>`).join('');
    const claims=item.claims.map(c=>`<div class="claim">
      <strong>Attribution #${c.id}</strong><p>Date · ${list(c.date)}</p>
      <p>Basis · ${list(c.basis)}</p><p>Type · ${list(c.type)}</p>
      <p>Claim issued by · ${list([...(c.actor||[]),...(c.company||[])])}</p>
      <p>Attributing country · ${list(c.country)}</p></div>`).join('');
    const disputed=item.claims.some(c=>c.basis?.includes('Contested attribution'));
    detail.innerHTML=`
      <div class="detail-actions"><button id="archiveBack" class="back">${icon('left',17)} Incidents</button><button id="hideArchive" class="square" aria-label="Hide details">${icon('panel')}</button></div>
      <p class="identity">EUREPOC · INCIDENT #${item.id}</p>
      <h3>Reported title</h3><p>${esc(item.title)}</p>
      ${disputed?'<p class="warning">Contested attribution recorded by EuRepoC.</p>':''}
      <div id="recordEditor"></div>
      <dl><div><dt>Start</dt><dd>${item.start||'Unavailable'}</dd></div><div><dt>End</dt><dd>${item.end||'Unavailable'}</dd></div></dl>
      <p class="note">Earliest and latest coded access or attempt. These dates may be approximate. Reporting dates can differ.</p>
      ${referencesHTML(item,true)}
      <h3>Incident type</h3><p>${esc(item.type||'Unavailable')}</p>
      <h3>Matching receivers</h3><div class="receiverPoints">${receiverButtons}</div>
      ${eligible.length!==item.receivers.length?'<p class="note">Other receiver rows are outside this query. The brief includes all recorded receiver pairs.</p>':''}
      <h3>Attribution claims</h3>
      <p class="warning">Claims may be disputed. Political attribution cannot establish a geographic origin. Only receiver locations appear on the map.</p>
      <p>Named in claims · ${list(item.named)}</p>
      <p>Country labels in claims · ${list(item.associated)}</p>
      <p class="note">These lists summarize the incident. They do not pair individual actors with countries or statements.</p>
      ${item.idMismatch?'<p class="warning">The global CSV omits some attribution IDs. This view uses the separate attribution table.</p>':''}
      ${claims}
      <p class="note">European Repository of Cyber Incidents · May 2024 · ${link(data.record,'V1.2')} · ${link(data.license,'CC BY 4.0')}</p>
      <button id="archiveCitation" class="text-link">Source and transformations</button>`;
    workspace.editor(item,q,result.matches);
    detail.scrollTop=0;
    $('archiveBack').onclick=back;
    $('hideArchive').onclick=hideLog;
    $('archiveCitation').onclick=showSources;
    for(const el of detail.querySelectorAll('[data-point]'))el.onclick=()=>{
      globe.focus(places.get(el.dataset.point));if(matchMedia('(max-width:880px)').matches)hideLog();
    };
  }
  function back(){
    selected=null;layout(false);overview();
    $('openLog').innerHTML=icon('list')+'Incidents';$('rows').scrollTop=lastScroll;
    globe.show(result.pins,null);resetCamera();
  }
  function resetCamera(){
    if(presentation.active())return presentation.reset();
    const code=selected?[...codesFor(selected)][0]:q.country||
      index.countryLookup.get(q.term.trim().toLowerCase())||(result.pins.length===1?result.pins[0].code:null);
    if(places.has(code))globe.focus(places.get(code));else globe.region(q.region);
  }
  $('byPlace').onclick=()=>{if(drilled){q.country='';drilled=false}byCase=false;render();resetCamera()};
  $('byCase').onclick=()=>{byCase=true;render()};
  $('placeFilter').onclick=()=>{q.country='';drilled=false;render();resetCamera()};
  $('refine').onclick=$('summaryFilter').onclick=()=>edit(q);
  $('resetSearch').onclick=clear;
  $('year').onchange=e=>{
    if(e.target.value==='range'){
      e.target.value=(q.from||q.to)?'range':q.year;edit(q);
      $('dateMode').value='range';$('dateMode').dispatchEvent(new Event('change',{bubbles:true}));return;
    }
    Object.assign(q,{year:e.target.value,from:'',to:'',includeUnknown:false});render();resetCamera();
  };
  search.oninput=()=>{
    const single=result.pins.length===1;
    q.term=search.value;render();
    if(single||result.pins.length===1||!q.term)resetCamera();
  };
  function rowClick(e){
    const button=e.target.closest('button');if(!button)return;
    const d=button.dataset;
    if(d.code)pick(places.get(d.code));
    if(d.case)showIncident(index.records.get(+d.case).item);
    if(d.save){
      if(workspace.entry(+d.save))workspace.open();
      else workspace.collect(+d.save,q,result.matches);
    }
    if('more' in d)more();
    if('reset' in d)clear();
    if('list' in d){byCase=true;render()}
  }
  function sourceText(){
    return `<h3>Incident archive · Historical receiver locations</h3>
      <p>${esc(data.creator)} (2024). <em>${esc(data.title)}</em> (version ${data.version}) [Dataset]. Published ${data.published}. ${link(data.record,'Zenodo record')} · ${link('https://doi.org/'+data.doi,data.doi)} · ${link(data.license,'CC BY 4.0')}</p>
      <p>Adapted from the May 2024 snapshot only. ${esc(data.changes)}</p>
      <p>The 2,889 source IDs include 81 with no start date. Coverage runs from January 2000 through 2 May 2024. Start and end are the earliest and latest coded access or attempt, respectively. They may be approximate and are distinct from reporting dates. Missing dates stay unknown.</p>
      <p>There are 3,986 unique incident and receiver-country pairs across 163 countries and territories. The 219 incidents without a country point remain searchable. No origin or physical network path is inferred. Reporting and selection bias limit comparison.</p>
      <p>Filters combine across fields. Geography and target category must match a single receiver row. Attribution codes must share a claim ID. Exact country names and two-letter codes restrict receiver rows. Other terms match ID, title, type, actor, issuer or eligible receiver label. ${link(data.codebook,'EuRepoC Codebook 1.2, p. 2')}</p>
      <p>Points use Natural Earth labels, five adjusted points and two illustrative territory anchors. Marker sizes use a square-root scale with a minimum size. The list gives exact counts.</p>
      <p>Claims are grouped by incident and attribution ID. Attribution dates retain source precision. Ten incidents have incomplete attribution ID lists in the global file. The separate attribution CSV supplies those records.</p>
      <details><summary>Original CSV retrieval times and checksums</summary>${data.sources.map(f=>`<code>${f.file}<br>${f.retrievedAt}<br>MD5 ${f.md5}<br>SHA-256 ${f.sha256}</code>`).join('')}</details>`;
  }

  function preview(e){
    if(e.pointerType!=='mouse')return;
    const code=e.target.closest('[data-code]')?.dataset.code;
    if(code)globe.preview(result.pins.find(p=>p.code===code));
  }
  return {index,restore,reset,pick,rowClick,sourceText,back,resetCamera,preview,hasDetail:()=>!!selected};
}
