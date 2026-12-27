import {emptyQuery} from './query.js';

export const sets={a:'A',b:'B',shared:'Shared',onlyA:'A only',onlyB:'B only'};
export const comparisonMethod=[
  'Each frozen query counts distinct incident IDs, including unmapped records. Shared IDs occur in both queries. A only and B only exclude the shared IDs.',
  'Country and category must match the same receiver row within each query. A shared incident can match different receiver rows in A and B.',
  'Historical reporting reflects selection and coverage biases. Counts cannot establish attack rates, causal change, live activity, origins or physical paths.'
];

export function snapshot(index,query,frozenAt=new Date().toISOString()){
  const resultIds=[...new Set(index.search(query).matches.map(i=>i.id))].sort((a,b)=>a-b);
  return {query:structuredClone(query),resultIds,frozenAt};
}

export function compare(left,right){
  const A=new Set(left.resultIds),B=new Set(right.resultIds);
  const a=[...A].sort((x,y)=>x-y),b=[...B].sort((x,y)=>x-y);
  return {a,b,shared:a.filter(id=>B.has(id)),onlyA:a.filter(id=>!B.has(id)),onlyB:b.filter(id=>!A.has(id))};
}

export function dataset(data){
  return {doi:data.doi,version:data.version,sha256:data.sources.map(s=>s.sha256)};
}

export const yearNote='EuRepoC V1.2 · May 2024 snapshot. Each distinct ID counts once per query by earliest coded access or attempt. Unknown means no coded start. Years absent from both sides are omitted. Coverage varies and 2024 ends on 2 May. Historical reporting cannot establish live rates, causes or origins.';

export function startYears(index,pair){
  const rows=new Map([['Unknown',{year:'Unknown',a:0,b:0}]]);
  const denominators={};
  for(const side of ['a','b']){
    const ids=new Set(pair[side].resultIds);
    denominators[side]=ids.size;
    for(const id of ids){
      const year=index.records.get(id).item.start?.slice(0,4)||'Unknown';
      if(!rows.has(year))rows.set(year,{year,a:0,b:0});
      rows.get(year)[side]++;
    }
  }
  return {denominators,rows:[...rows.values()].sort((x,y)=>y.year.localeCompare(x.year)),method:yearNote};
}

export function yearTable({denominators,rows}){
  const num=n=>n.toLocaleString('en-US');
  return `<div class="pairYears"><p>${yearNote}</p>
    <table aria-label="Distinct incident IDs by coded start year"><thead><tr><th scope="col">Start year</th>
    ${['a','b'].map(k=>'<th scope="col">'+k.toUpperCase()+' · n = '+num(denominators[k])+'</th>').join('')}</tr></thead>
    <tbody>${rows.map(r=>'<tr><th scope="row">'+r.year+'</th><td>'+num(r.a)+'</td><td>'+num(r.b)+'</td></tr>').join('')}</tbody></table></div>`;
}

export function validateSnapshots(data,index,pair){
  if(!pair)return;
  if(JSON.stringify(pair.dataset)!==JSON.stringify(dataset(data)))throw Error('Comparison source mismatch.');
  for(const item of [pair.a,pair.b]){
    if(!item)continue;
    if(!Number.isFinite(Date.parse(item.frozenAt))||
      !Object.entries(emptyQuery()).every(([key,v])=>typeof item.query[key]===typeof v)||
      JSON.stringify(snapshot(index,item.query).resultIds)!==JSON.stringify(item.resultIds)){
      throw Error('The frozen comparison could not be reproduced.');
    }
  }
}
