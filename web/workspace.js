import {icon} from './icons.js';
import {downloadBrief} from './brief.js';
import {queryLabels} from './query.js';
import {dataset,validateSnapshots} from './comparison.js';
import {comparisonView} from './compare-view.js';

const $=id=>document.getElementById(id);
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
// Retain the original key so existing local cases survive the rename.
const key='meridian.case.11108195.v1';
const empty=()=>({title:'',note:'',entries:[]});
const ids=rows=>rows.map(i=>i.id).sort((a,b)=>a-b);
const eq=(a,b)=>a.length===b.length&&a.every((id,i)=>id===b[i]);

export function createWorkspace(data,index,{restore,refreshSaved,currentQuery,present}){
  let state=empty(), blocked=false, warning='';
  const entry=id=>state.entries.find(e=>e.id===id);
  function check(item){
    const matchIds=ids(index.search(item.query).matches);
    if(!matchIds.includes(item.id)||!eq(matchIds,item.resultIds))
      throw Error('Stored query no longer matches this snapshot.');
  }
  try{
    const raw=localStorage.getItem(key);
    if(raw){
      const parsed=JSON.parse(raw);
      if(parsed.doi!==data.doi||!Array.isArray(parsed.entries)||new Set(parsed.entries.map(e=>e.id)).size!==parsed.entries.length)
        throw Error('Wrong source or repeated entries.');
      for(const item of parsed.entries)check(item);
      state=parsed;
      try{validateSnapshots(data,index,state.pair)}
      catch{
        delete state.pair;
        blocked=true;
        warning='Comparison could not be verified. This tab will not overwrite the saved case. Export before leaving.';
      }
    }
  }catch{
    blocked=true;
    warning='The saved case could not be read or verified. Changes stay in this tab. Export before leaving.';
  }
  function status(){
    $('savedCount').textContent=state.entries.length;
    $('saveState').textContent=warning||'Saved in this browser';
    $('saveState').classList.toggle('error',!!warning);
    if($('inlineStatus'))$('inlineStatus').textContent=warning||'Local notes · autosaved';
  }
  function persist(){
    try{
      if(!blocked){
        localStorage.setItem(key,JSON.stringify({...state,doi:data.doi}));
        warning='';
      }
    }catch{warning='Storage is unavailable or full. Changes stay in this tab. Export before leaving.'}
    status();
  }
  function confirm(text,all,action){
    $('confirmTitle').textContent=all?'Clear local case?':'Remove saved record?';
    $('confirmMessage').textContent=text;
    $('confirmAction').textContent=all?'Clear case':'Remove';
    $('confirmAction').onclick=()=>{$('confirmDelete').close();action()};
    $('confirmDelete').showModal();
  }
  function remove(id,callback){
    confirm('Remove #'+id+' and its analyst note from this case? The original archive record stays intact.',false,()=>{
      state.entries=state.entries.filter(e=>e.id!==id);persist();refreshSaved();callback();
    });
  }
  function collect(id,query,results){
    if(entry(id))return;
    const item={id,note:'',query:structuredClone(query),savedAt:new Date().toISOString(),resultIds:ids(results)};
    check(item);state.entries.push(item);persist();refreshSaved();
  }
  function editor(record,query,results){
    const root=$('recordEditor');
    if(!root)return;
    const saved=entry(record.id);
    root.innerHTML=`<div class="recordActions">
      <button id="collect" aria-pressed="${!!saved}">${icon(saved?'check':'bookmark',16)}${saved?'Saved':'Add to case'}</button>
      <button id="viewCase">${icon('folder',16)} Case (${state.entries.length})</button></div>
      <button id="presentRecord">${icon('present',16)} Present incident</button>
      ${saved?'<label>Analyst note<textarea id="recordNote" rows="2" maxlength="12000" placeholder="Observations or open questions"></textarea></label><small id="inlineStatus"></small>':''}`;
    $('collect').onclick=()=>{
      if(saved)return remove(record.id,()=>editor(record,query,results));
      collect(record.id,query,results);editor(record,query,results);
      $('recordNote').focus({preventScroll:true});
    };
    $('viewCase').onclick=open;
    $('presentRecord').onclick=()=>{
      const sameQuery=saved&&Object.keys(query).every(k=>saved.query[k]===query[k]);
      present([{id:record.id,query,note:sameQuery?saved.note:''}], 'Incident #'+record.id);
    };
    if(saved){
      $('recordNote').value=saved.note;
      $('recordNote').oninput=e=>{saved.note=e.target.value;persist()};
      $('collect').title='Remove from case';
    }
    status();
  }
  function render(){
    const n=state.entries.length;
    $('caseTitle').value=state.title;$('caseNote').value=state.note;
    $('collectionCount').textContent=n+' collected incident'+(n===1?'':'s');
    $('presentCase').disabled=!n;
    const compared=!!(state.pair?.a&&state.pair?.b);
    $('pairStatus').textContent=compared?'Both exports include frozen queries A and B and their ID comparison.':
      state.pair?'Freeze both queries in Compare to include them in exports.':'';
    $('exportHTML').disabled=$('exportJSON').disabled=!n&&!compared;
    $('exportStatus').textContent='';
    $('collectedRows').innerHTML=state.entries.map(item=>{
      const incident=index.records.get(item.id).item;
      const filters=queryLabels(item.query,index.places).join(' · ')||'All incidents';
      return `<article data-entry="${item.id}">
        <div class="recordLine"><strong>#${item.id} · ${incident.start||'Start unknown'}</strong><button data-remove aria-label="Remove #${item.id}" title="Remove from case">${icon('close',16)}</button></div>
        <button class="recordTitle" data-review>${escape(incident.title)} ${icon('right',14)}</button>
        <p class="criteriaSummary">${escape(filters)} · ${item.resultIds.length.toLocaleString('en-US')} matched</p>
        <button class="replayQuery" data-replay>Restore query</button>
        <label>Analyst note<textarea rows="2" maxlength="12000" placeholder="Add your assessment"></textarea></label>
      </article>`;
    }).join('')||'<p class="empty">Open an archive incident and choose <b>Add to case</b> to save the record with its current query.</p>';
    for(const el of $('collectedRows').querySelectorAll('article')){
      const saved=entry(Number(el.dataset.entry));
      const note=el.querySelector('textarea');
      note.value=saved.note;
      note.oninput=()=>{saved.note=note.value;persist()};
      el.querySelector('[data-remove]').onclick=()=>remove(saved.id,render);
      for(const b of el.querySelectorAll('[data-replay],[data-review]'))b.onclick=()=>{
        try{
          check(saved);
          $('workspace').close();
          restore(structuredClone(saved.query),b.hasAttribute('data-review')?saved.id:null);
        }catch(err){$('exportStatus').textContent=err.message}
      };
    }
    status();
  }
  function open(){
    render();$('workspace').showModal();$('workspace').scrollTop=0;
    document.querySelector('.caseBody').scrollTop=0;
  }
  $('showCase').onclick=open;
  $('presentCase').onclick=()=>{
    $('workspace').close();
    present(state.entries,state.title.trim()||'Collected incidents',open);
  };
  $('caseTitle').oninput=e=>{state.title=e.target.value;persist()};
  $('caseNote').oninput=e=>{state.note=e.target.value;persist()};
  $('workspace').onclose=refreshSaved;
  $('emptyCase').onclick=()=>confirm('This clears all collected records, notes and frozen queries for this local case. Previously exported files are unchanged.',true,()=>{
    state=empty();blocked=false;persist();refreshSaved();render();
  });
  for(const [id,format] of [['exportHTML','html'],['exportJSON','json']]){
    $(id).onclick=()=>{
      try{
        downloadBrief(data,{...state,currentQuery:currentQuery()},format);
        $('exportStatus').textContent=(format==='html'?'HTML brief':'JSON evidence file')+' prepared for local download.';
      }catch(err){$('exportStatus').textContent='Export failed. '+err.message}
    };
  }
  comparisonView(index,{currentQuery,restore,openCase:open,read:()=>state.pair||{},
    status:()=>warning||'Saved locally with case',
    save:(slot,item)=>{
      state.pair??={dataset:dataset(data)};
      state.pair[slot]=item;persist();
    }});
  status();
  return {editor,entry,collect,open};
}
