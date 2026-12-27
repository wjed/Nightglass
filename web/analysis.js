import {shortCode} from './query.js';

const escapeHTML=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=n=>n.toLocaleString('en-US');
export const method=[
  'The denominator is all distinct EuRepoC incident IDs matching the query, including records without country points. Only populated buckets and the unknown start bucket are shown.',
  'Each ID belongs to one coded start year or Unknown. Start is the earliest coded access or attempt. It can be approximate and differs from the reporting date. The 2024 snapshot ends on 2 May.',
  'Count an ID once per target category on matching receiver rows. Country and category must match that same row. Country and category totals overlap and cannot be added. Blank and “Not available” categories are grouped as Unavailable. The source code “Unknown” remains separate.'
];
export const provenance='EuRepoC V1.2 provides these record-level references in the global CSV. They have not been independently verified. Attribution references are not assigned to individual claims.';

export function summarize({matches,receivers}){
  const years=new Map([['blank',0]]),categories=new Map();
  const seen=new Set();
  const add=(map,key)=>map.set(key,(map.get(key)||0)+1);
  for(const i of matches){
    if(seen.has(i.id))continue;
    seen.add(i.id);
    add(years,i.start?.slice(0,4)||'blank');
    const distinct=new Set(receivers.get(i.id).map(r=>
      !r.category||r.category==='Not available'?'unavailable':r.category));
    for(const code of distinct)add(categories,code);
  }
  return {
    denominator:seen.size,
    years:[...years].map(([value,count])=>({value,count})).sort((a,b)=>b.value.localeCompare(a.value)),
    categories:[...categories].map(([value,count])=>({value,count})).sort((a,b)=>b.count-a.count||a.value.localeCompare(b.value,'en'))
  };
}

export function narrow(query,field,value){
  const q={...query};
  if(field==='category'){
    q.category=value;
  }else if(value==='blank'||!(q.from||q.to)){
    Object.assign(q,{year:value,from:'',to:'',includeUnknown:false});
  }else{
    // A year drill must intersect the existing bounds, never widen a partial year.
    const start=value+'-01-01',end=value+'-12-31';
    Object.assign(q,{year:'',from:q.from&&q.from>start?q.from:start,to:q.to&&q.to<end?q.to:end,includeUnknown:false});
  }
  return q;
}

export function breakdownHTML(stats,interactive=false){
  const {denominator:n,years,categories}=stats;
  function row(field,{value,count}){
    const name=field==='year'?(value==='blank'?'Unknown':value):shortCode(value);
    const fraction=n?100*count/n:0;
    const content='<span>'+escapeHTML(name)+'</span><b>'+fmt(count)+'</b>';
    const title=escapeHTML((field==='category'&&value!=='unavailable'?value:name)+' · '+fmt(count)+' of '+fmt(n));
    if(!interactive)return '<li>'+content+'</li>';
    return `<button type="button" data-bucket="${field}" data-value="${escapeHTML(value)}"
      style="--share:${fraction}%" title="${title}" aria-label="${title}" ${count?'':'disabled'}>${content}</button>`;
  }
  const group=(items,field)=>items.map(x=>row(field,x)).join('');
  const wrap=(items,field)=>interactive?group(items,field):'<ul>'+group(items,field)+'</ul>';
  return `<div class="breakdown">
    <section><h3>Coded start year</h3><div class="yearBuckets">${wrap(years,'year')}</div></section>
    <section><h3>Target category</h3><div class="categoryBuckets">${categories.length?wrap(categories,'category'):'<p>No matching incidents</p>'}</div></section>
  </div>`;
}

// Keep malformed or non-web references as text. Do not fetch or preview destinations.
function citation(raw){
  const literal=escapeHTML(raw);
  if(!/^https?:\/\/[^\s<>"\\]+$/i.test(raw))return literal;
  try{
    const url=new URL(raw);
    if(url.username||url.password||!url.hostname.includes('.')||url.hostname.endsWith('.local')||
      /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname))return literal;
    return '<a rel="noopener noreferrer" target="_blank" referrerpolicy="no-referrer" href="'+literal+'">'+literal+'</a>';
  }catch{return literal}
}
export function referencesHTML(item,interactive=false){
  const groups=[['sources_url','Incident'],['sources_attribution','Attribution']];
  const total=groups.reduce((n,[key])=>n+(item.references?.[key]?.length||0),0);
  const title='Source references · '+(total?fmt(total):'Unavailable');
  const note=item.referenceNote?'<p class="warn">'+escapeHTML(item.referenceNote)+'</p>':'';
  const body='<p>'+escapeHTML(provenance)+'</p>'+note+groups.map(([key,label])=>{
    const entries=item.references?.[key]||[];
    return '<h4>'+label+' · ID '+item.id+' · '+key+'</h4>'+(entries.length?
      '<ol>'+entries.map(v=>'<li>'+citation(v)+'</li>').join('')+'</ol>':'<p>Unavailable</p>');
  }).join('');
  return interactive?'<details class="citations"><summary>'+title+'</summary>'+body+'</details>':
    '<section class="citations"><h3>'+title+'</h3>'+body+'</section>';
}
