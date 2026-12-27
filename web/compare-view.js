import {snapshot,compare,sets,comparisonMethod,startYears,yearTable} from './comparison.js';
import {queryLabels} from './query.js';
import {matchedReceivers,receiverHTML,rowMethod} from './receiver-match.js';

const $=id=>document.getElementById(id);
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=n=>n.toLocaleString('en-US');
const idCount=item=>num(item.resultIds.length)+(item.resultIds.length===1?' ID':' IDs');

export function comparisonView(index,{read,save,currentQuery,restore,openCase,status}){
  const dialog=$('compareDialog'),body=$('compareBody');
  const label=q=>esc(queryLabels(q,index.places).join(' · ')||'All archive records');
  let selected='shared',page=0,pending='',groups;
  const size=12;
  function slot(key){
    const item=read()[key],letter=key.toUpperCase();
    const action=pending===key?'Confirm replacement':item?'Replace '+letter:'Freeze '+letter;
    return `<section class="freezeSlot">
      <h3>Query ${letter} <span>${item?idCount(item):'Empty slot'}</span></h3>
      <p>${item?label(item.query):'Freeze the current filters and matching IDs here.'}</p>
      ${item?'<time>'+esc(item.frozenAt.replace('T',' ').slice(0,19))+' UTC</time>':''}
      <div><button data-freeze="${key}">${action}</button>
      ${pending===key?'<button data-cancel-freeze>Cancel</button>':item?'<button data-restore="'+key+'">Restore '+letter+'</button>':''}</div>
    </section>`;
  }
  function render(){
    const {a,b}=read(),now=snapshot(index,currentQuery());
    groups=a&&b?compare(a,b):null;
    body.innerHTML=`<p class="activeQuery"><b>Current · ${idCount(now)}</b> ${label(now.query)}</p>
      <div class="freezeGrid">${slot('a')}${slot('b')}</div>
      <div class="freezeFoot"><span>${esc(status())} · EuRepoC V1.2</span>
      ${groups?'<button id="pairCase">Case &amp; export →</button>':'<button data-dismiss>Return to filters →</button>'}</div>
      ${groups?'<details id="compareYears"><summary>Coded start years · A vs. B</summary>'+yearTable(startYears(index,{a,b}))+'</details><div id="compareSets"></div><div id="compareList"></div>':
      '<p>Freeze one query, change the archive filters, then freeze the other. Empty results are valid.</p>'}
      <div class="pairNotes">${comparisonMethod.map(t=>'<p>'+esc(t)+'</p>').join('')}</div>`;
    if(groups)list();
  }
  function list(){
    const ids=groups[selected],offset=page*size;
    $('compareSets').innerHTML=Object.entries(sets).map(([key,name])=>
      `<button data-set="${key}" aria-pressed="${selected===key}">${name}<b>${num(groups[key].length)}</b></button>`).join('');
    const members=ids.slice(offset,offset+size);
    const lookup=new Set(groups.shared);
    $('compareList').innerHTML=`<div class="pairNav" aria-live="polite">
      <span>${sets[selected]} · ${ids.length?num(offset+1)+'–'+num(offset+members.length)+' of '+num(ids.length):'No incidents'}</span>
      ${ids.length>size?'<button data-step="-1" '+(!page?'disabled':'')+'>Previous</button><button data-step="1" '+(offset+size>=ids.length?'disabled':'')+'>Next</button>':''}</div>
      <div class="pairRows">${members.map(id=>{
        const item=index.records.get(id).item;
        const sides=lookup.has(id)?['a','b']:[selected==='a'||selected==='onlyA'?'a':'b'];
        return `<article data-match="${id}"><div><b>#${id} · ${item.start||'Start unknown'}</b><p>${esc(item.title)}</p></div>
          <div>${lookup.has(id)?'<button data-why aria-haspopup="dialog">Why both?</button>':''}${sides.map(k=>'<button data-view="'+k+'">View '+k.toUpperCase()+'</button>').join('')}</div></article>`;
      }).join('')}</div>`;
  }
  $('compareButton').onclick=()=>{
    pending='';page=0;selected='shared';render();dialog.showModal();dialog.scrollTop=0;
  };
  body.onclick=e=>{
    const btn=e.target.closest('button');if(!btn||btn.disabled)return;
    const d=btn.dataset;
    if('why' in d){
      const id=Number(btn.closest('[data-match]').dataset.match),pair=read();
      const [match]=matchedReceivers(index,pair,[id]);
      const criteria=item=>queryLabels(item.query,index.places).join(' · ')||'All archive records';
      $('matchedBody').innerHTML='<p class="matchTitle">#'+id+' · '+esc(index.records.get(id).item.title)+'</p>'+
        receiverHTML(match,{a:criteria(pair.a),b:criteria(pair.b)})+
        '<p>'+esc(rowMethod)+'</p><p>'+esc(comparisonMethod[2])+'</p>';
      $('receiverMatch').showModal();$('receiverMatch').scrollTop=0;
    }else if(d.freeze){
      if(read()[d.freeze]&&pending!==d.freeze){pending=d.freeze;render();return}
      save(d.freeze,snapshot(index,currentQuery()));pending='';page=0;selected='shared';render();
    }else if('cancelFreeze' in d){pending='';render()}
    else if(d.set){selected=d.set;page=0;list()}
    else if(d.step){page+=Number(d.step);list()}
    else if(d.restore||d.view){
      const item=read()[d.restore||d.view];
      dialog.close();restore(structuredClone(item.query),d.view?Number(btn.closest('[data-match]').dataset.match):null);
    }else if(btn.id==='pairCase'){dialog.close();openCase()}
  };
}
