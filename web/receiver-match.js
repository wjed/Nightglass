// Use the same eligible rows as the globe. Expand source IDs only for inspection.
export const rowMethod='Each side shows the country and category from each matching EuRepoC Receiver Dataset V1.2 CSV row, identified by its id. Repeated pairs retain separate row IDs and count once per incident. The columns are independent. Row positions do not indicate a relationship across queries.';
const scopeLabels={
  all:'No receiver constraint. All receiver rows for this incident are shown.',
  unmapped:'No mapped country required. All receiver rows for this unmapped incident are shown.',
  filtered:'Only rows satisfying this query’s receiver constraints are shown.'
};

export function matchedReceivers(index,pair,ids){
  if(!ids.length)return [];
  const a=index.search(pair.a.query),b=index.search(pair.b.query);
  function side(result,id){
    const rows=result.receivers.get(id);
    if(!rows?.length)throw Error('Cannot reproduce the receiver match for #'+id);
    return {scope:result.receiverScope.get(id),rows:rows.flatMap(r=>
      r.sourceIds.map(sourceId=>({id:sourceId,country:r.label,category:r.category})))};
  }
  return ids.map(id=>({id,a:side(a,id),b:side(b,id)}));
}

const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function receiverHTML(match,labels={}){
  return '<div class="receiverSides">'+['a','b'].map(key=>{
    const {scope,rows}=match[key];
    return `<section data-side="${key}">
      <h3>Query ${key.toUpperCase()} <span>${rows.length} ${rows.length===1?'row':'rows'}</span></h3>
      ${labels[key]?'<strong>'+esc(labels[key])+'</strong>':''}
      <p>${scopeLabels[scope]}</p>
      <ul>${rows.map(r=>`<li><div><b>${esc(r.country||'Blank country field')}</b>
        <span>${esc(r.category||'Blank category field')}</span></div><code>${esc(r.id)}</code></li>`).join('')}</ul>
    </section>`;
  }).join('')+'</div>';
}
