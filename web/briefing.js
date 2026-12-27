import {icon} from './icons.js';
import {queryLabels} from './query.js';
import {referencesHTML} from './analysis.js';

const $=id=>document.getElementById(id);
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

// Presentation never writes to the case or replaces the analyst's working query.
export function createBriefing(data,index,globe,restore){
  const root=$('briefing'),panel=$('briefPanel');
  let entries=[],position=0,exit,returnTo,pins=[],focused;
  const active=()=>!root.hidden;

  function focus(place){
    focused=place;
    globe.show(pins,place);
    if(place)globe.framePlace(place);
    else globe.region('Global');
    for(const button of panel.querySelectorAll('[data-receiver]')){
      button.setAttribute('aria-pressed',String(place?.code===button.dataset.receiver));
    }
  }
  function record(next){
    if(next<0||next>=entries.length)return;
    position=next;
    const {id,query,note}=entries[next],item=index.records.get(id).item;
    const rows=index.search(query).receivers.get(id);
    if(!rows?.length)throw Error('Missing receiver context for incident #'+id);
    // These are the actual eligible country/category pairs, never the claims.
    const groups=new Map();
    for(const r of rows){
      const k=r.code||r.label||'Blank country field';
      if(!groups.has(k))groups.set(k,[]);
      groups.get(k).push(r);
    }
    pins=[...groups.keys()].filter(k=>index.places.has(k)).map(k=>({...index.places.get(k),archive:true,count:1}));
    const receivers=[...groups].map(([key,list])=>{
      const place=index.places.get(key);
      return `<div class="briefReceiver">
        ${place?'<button data-receiver="'+key+'">'+icon('locate',15)+esc(place.name)+'</button>':'<b>'+esc(key)+' · Unmapped</b>'}
        ${list.map(r=>'<p>'+esc(r.category||'Category unavailable')+'</p>').join('')}
      </div>`;
    }).join('');
    const disputed=item.claims.some(c=>c.basis?.includes('Contested attribution'));
    const queryText=queryLabels(query,index.places).join(' · ')||'All archive records';
    panel.innerHTML=`
      <div class="briefStamp">EuRepoC · May 2024 <span>#${id}</span></div>
      <div class="briefByline">Reported title</div>
      <h1>${esc(item.title)}</h1>
      <p class="briefType">${esc(item.type||'Type unavailable')}</p>
      <div class="briefDates">
        <div>Start<b>${item.start||'Unknown'}</b></div>
        <div>End<b>${item.end||'Unknown'}</b></div>
      </div>
      <p class="briefSub">Earliest and latest coded access or attempt. Dates may be approximate.</p>
      <h3>Matching receivers</h3>
      ${pins.length?'':'<p class="noLocation">No matching country point. The globe provides geographic context only.</p>'}
      <div class="briefReceivers">${receivers}</div>
      <p class="briefCaution">${disputed?'<b>Contested attribution</b> ':''}Historical reporting only. Receiver locations and attribution claims cannot establish an origin or physical path.</p>
      <details><summary>Query and receiver evidence</summary>
        <p>${esc(queryText)}</p>
        <p>Country and category must match one source row. Repeats count once per incident.</p>
        ${rows.map(r=>'<p>'+esc(r.label||'Blank country field')+' · '+esc(r.category||'Blank category field')+'<br><code>'+esc(r.sourceIds.join(', '))+'</code></p>').join('')}
      </details>
      ${referencesHTML(item,true)}
      ${note?.trim()?'<details class="briefNote"><summary>Reveal analyst note</summary><p>'+esc(note)+'</p></details>':''}
      <p class="briefCredit"><a href="${data.record}" target="_blank" rel="noreferrer">EuRepoC V1.2 ↗</a> · CC BY 4.0 · Adapted fields</p>`;
    $('briefCounter').textContent=(position+1)+' / '+entries.length;
    $('briefMeter').firstElementChild.style.width=100*(position+1)/entries.length+'%';
    $('briefPrev').disabled=position===0;
    $('briefNext').disabled=position===entries.length-1;
    focus(pins[0]);
    panel.scrollTop=0;
  }
  function start(items,title,back){
    if(!items.length||active())return;
    entries=items;
    returnTo=back;
    exit=globe.preserve();
    $('briefTitle').textContent=title;
    document.body.classList.add('presenting');
    root.hidden=false;
    globe.resize();
    record(0);
    $('leaveBrief').focus({preventScroll:true});
  }
  function close(inspect=false){
    const {query,id}=entries[position];
    root.hidden=true;
    document.body.classList.remove('presenting');
    panel.replaceChildren();
    globe.resize();
    exit();
    if(inspect)restore(structuredClone(query),id);
    else if(returnTo)returnTo();
    else $('presentRecord')?.focus({preventScroll:true});
    entries=[];pins=[];focused=returnTo=exit=null;
  }
  panel.onclick=e=>{
    const code=e.target.closest('[data-receiver]')?.dataset.receiver;
    if(code)focus(pins.find(p=>p.code===code));
  };
  $('briefPrev').onclick=()=>record(position-1);
  $('briefNext').onclick=()=>record(position+1);
  $('leaveBrief').onclick=()=>close();
  $('briefInspect').onclick=()=>close(true);
  $('briefFull').onclick=()=>$('fullscreen').click();
  document.addEventListener('keydown',e=>{
    if(!active()||e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){
      if(!$('layers').hidden)$('layersButton').click();
      else close();
      e.stopImmediatePropagation();
    }else if(e.key.toLowerCase()==='f')$('briefFull').click();
    else if(e.target!==$('overlay')&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();record(position+(e.key==='ArrowLeft'?-1:1));
    }
  });
  return {active,start,focus,reset:()=>focus(focused)};
}
