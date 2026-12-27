// One query evaluates both the incident list and its receiver markers.
export const emptyQuery = () => ({
  region:'Global', country:'', term:'', year:'', from:'', to:'', includeUnknown:false,
  category:'', type:'', basis:'', claimType:''
});

export const shortCode = value => value === 'unavailable' ? 'Unavailable'
  : value?.split(' (')[0].replace('Corporate Targets','Corporate targets') || 'Unavailable';
const absent = value => !value || value === 'Not available';
const coded = (values,choice) => !choice || (choice==='unavailable'
  ? !values?.length || values.some(absent)
  : !!values?.includes(choice));

export function buildIndex(data){
  const places=new Map(data.places.map(p=>[p.code,p]));
  const countryLookup=new Map(data.places.flatMap(p=>[[p.code.toLowerCase(),p.code],[p.name.toLowerCase(),p.code]]));
  const records=new Map();
  const codes={category:new Set(),type:new Set(),basis:new Set(),claimType:new Set()};
  const add=(field,values=[])=>values.forEach(v=>{if(!absent(v))codes[field].add(v)});
  for(const item of data.incidents){
    if(records.has(item.id))throw new Error('Duplicate source ID '+item.id);
    const types=item.type.split(';').map(s=>s.trim()).filter(Boolean);
    add('type',types);
    add('category',item.receivers.map(r=>r.category));
    for(const c of item.claims){add('basis',c.basis);add('claimType',c.type)}
    const text=[item.title,item.type,...item.named,...item.claims.flatMap(c=>[...(c.actor||[]),...(c.company||[])])]
      .filter(v=>!absent(v)).join('\n').toLowerCase();
    records.set(item.id,{item,types,text});
  }
  const choices=Object.fromEntries(Object.entries(codes).map(([k,v])=>[k,[...v].sort().concat('unavailable')]));
  function search(q){
    const term=q.term.trim().toLowerCase();
    const countryTerm=countryLookup.get(term);
    const exactId=/^#?\d+$/.test(term)?Number(term.replace('#','')):null;
    const matches=[],totals=new Map(),receivers=new Map(),receiverScope=new Map();
    let mapped=0;
    for(const {item,types,text} of records.values()){
      if(exactId!==null&&item.id!==exactId)continue;
      if(q.year==='blank'?item.start!==null:q.year&&!item.start?.startsWith(q.year+'-'))continue;
      if(q.from||q.to){
        if(!item.start&&!q.includeUnknown)continue;
        if(item.start&&((q.from&&item.start<q.from)||(q.to&&item.start>q.to)))continue;
      }
      if(!coded(types,q.type))continue;
      // Both codes must belong to one attribution ID. No cross-claim joins.
      if((q.basis||q.claimType)&&!item.claims.some(c=>coded(c.basis,q.basis)&&coded(c.type,q.claimType)))continue;
      if(q.country==='unmapped'&&item.countries.length)continue;
      const labelOnly=term&&exactId===null&&!countryTerm&&!text.includes(term);
      // Codebook 1.2 p.2. Require a single receiver row satisfying every geographic
      // and category constraint. The projected markers use these same rows.
      const eligible=item.receivers.filter(r=>
        (q.region==='Global'||places.get(r.code)?.region===q.region)&&
        (!q.country||q.country==='unmapped'||q.country===r.code)&&
        (!countryTerm||countryTerm===r.code)&&
        (!labelOnly||r.label.toLowerCase().includes(term))&&
        coded([r.category],q.category));
      if(!eligible.length)continue;
      matches.push(item);receivers.set(item.id,eligible);
      // A free-text match in the incident metadata leaves receiver labels unrestricted.
      const rowFilter=q.region!=='Global'||q.category||countryTerm||labelOnly||(q.country&&q.country!=='unmapped');
      receiverScope.set(item.id,rowFilter?'filtered':q.country==='unmapped'?'unmapped':'all');
      const seen=new Set(eligible.map(r=>r.code).filter(Boolean));
      if(seen.size)mapped++;
      for(const code of seen)totals.set(code,(totals.get(code)||0)+1);
    }
    const pins=[...totals].map(([code,count])=>({...places.get(code),archive:true,count}))
      .sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
    matches.sort((a,b)=>(b.start||'').localeCompare(a.start||'')||b.id-a.id);
    return {matches,receivers,receiverScope,pins,mapped};
  }
  return {search,places,records,choices,countryLookup};
}

export function queryLabels(q,places){
  const country=q.country==='unmapped'?'No mapped receiver':places.get(q.country)?.name;
  return [
    q.region!=='Global'&&q.region,country,q.term&&'“'+q.term+'”',
    q.year==='blank'?'Start unavailable':q.year,
    (q.from||q.to)&&[(q.from||'Any start'),(q.to||'onward')].join(' – ')+(q.includeUnknown?' + unknown':''),
    ...[q.category,q.type,q.basis,q.claimType].filter(Boolean).map(shortCode)
  ].filter(Boolean);
}
