import {reportTheme} from './report-theme.js';

export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+' ↗</a>';
export function archiveText(record){
  const a=record.archive;
  return '<h3>'+link(a.record,'EuRepoC #842 · May 2024')+'</h3><p>Bangladesh · One incident · Two receiver rows</p>'+
    record.rows.map(row=>'<p>'+esc(row.label)+' · '+esc(row.category)+' · <code>'+esc(row.sourceIds.join(', '))+'</code></p>').join('')+
    '<p>Coded access or attempt · '+esc(record.start||'Unknown')+' to '+esc(record.end||'Unknown')+
    '. The federal filing also mentions earlier access without dating it here.</p><p>'+esc(a.creator)+' · '+esc(a.title)+' · '+esc(a.published)+
    ' · DOI '+esc(a.doi)+' · '+link(a.license,'CC BY 4.0')+'. Adapted to show selected dates and receiver categories.</p>';
}
function draftHTML(r){
  const d=r.aiDraft;
  if(!d)return '';
  return '<h1>Supervisor draft</h1><p class="tag">'+(d.recorded?'Recorded example':'Generated on request')+
    ' · '+esc(d.cliModel||d.provider)+' · '+esc(d.createdAt)+' · Human review required</p>'+
    d.points.map(p=>'<section><p>'+esc(p.claim)+'</p><p class="source">'+link(
      ['A145','A146'].includes(p.ref)?r.sources[p.source].url.replace('#page=60','#page=61'):r.sources[p.source].url,
      '['+r.sources[p.source].id+'] '+p.locator)+(p.extract?' · <q>'+esc(p.extract)+'</q>':'')+'</p></section>').join('')+
    '<aside><b>Limit</b> '+esc(d.gap)+'</aside><p><b>Proposed check</b> '+esc(d.followUp)+'</p>'+
    '<p>Selected passages · '+esc(d.passages.join(', '))+'</p><h2>Case figures for cross-checking</h2>';
}
export function caseHTML(r){
  const a=r.assessment,docs=Object.values(r.sources).sort((x,y)=>x.id.localeCompare(y.id));
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <title>Nightglass · Bangladesh Bank intelligence brief</title>
  <style>*{box-sizing:border-box}body{margin:0;font:16px/1.54 "Segoe UI",Arial,sans-serif;color:#242931}
  main{max-width:860px;margin:auto;padding:5%;overflow-wrap:anywhere}
  header{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;border-bottom:1px solid #666;padding-bottom:15px}
  h1{font-size:clamp(30px,5vw,50px);line-height:1.06;letter-spacing:-.04em;margin:.25em 0 .4em}
  h2{margin:1.3em 0 .4em;font-size:24px;letter-spacing:-.02em}h3{font-size:16px;margin:18px 0 4px}p{margin:.4em 0 .8em}
  .lede{font-size:21px}aside{padding:12px;border-left:2px solid #333;white-space:pre-wrap}
  .tag,footer,.source{font-size:13px}section{padding:4px 0 10px;border-bottom:1px solid #83899066}
  footer{margin-top:25px}a{color:inherit}table{width:100%;border-collapse:collapse}td,th{padding:7px 4px;text-align:left;border-bottom:1px solid #93979c70}
  ${reportTheme}
  @page{margin:16mm}@media print{main{padding:0}body{font-size:11pt}.appendix{break-before:page}section,aside,footer{break-inside:avoid}
  .source a:after{content:"  " attr(href);font-size:9pt;display:block}h1,h2,h3{break-after:avoid}}
  </style></head><body><main>
  <header><strong>Nightglass</strong><span>Historical intelligence brief · #842</span></header>
  <p class="tag">4 FEB 2016 &nbsp; / &nbsp; BANGLADESH BANK</p>${draftHTML(r)}
  ${r.aiDraft?'<h2>'+esc(a.title)+'</h2>':'<h1>'+esc(a.title)+'</h1>'}
  <p class="lede">${esc(a.text)} [04${r.includeAffidavit?', 02':''}]</p>
  <aside>${esc(a.qualification)} [03]</aside>
  <h2>What the figures measure</h2><p>Approximate USD millions · Federal indictment [04]</p>
  <table><thead><tr><th>Institution or country</th><th>Stage</th><th>Amount</th></tr></thead><tbody>
  ${r.payments.map(p=>'<tr><td>'+esc(p.label)+'</td><td>'+esc(p.status)+'</td><td>$'+p.amount+'M</td></tr>').join('')}
  </tbody></table><p>${esc(r.calculation)}</p>
  <p>The New York Fed reported that the messages passed authentication. This does not prove customer authorization. [01]</p>
  <h2>Proposed next step · ${esc(r.lead.name)} [${r.sources[r.lead.source].id}]</h2>
  <p>${esc(r.lead.fact)} ${esc(r.lead.limit)}</p><aside>${esc(r.lead.request)}</aside><p class="tag">${esc(r.lead.status)}</p>
  ${r.analystNote?'<h2>Analyst note · Unverified</h2><aside>'+esc(r.analystNote)+'</aside>':''}
  <p>${esc(r.note)}</p>
  <div class="appendix"><h2>Evidence and limits</h2>
  <p>FBI affidavit ${r.includeAffidavit?'included':'excluded'}. References retain their original document numbers. Only sources in the selected brief appear here.</p>
  ${docs.map(d=>'<section><h3>['+d.id+'] '+esc(d.name)+' · '+esc(d.kind)+'</h3><p class="source">'+link(d.url,d.title)+' · '+esc(d.when)+' · '+esc(d.locator)+'</p><p>'+esc(d.summary)+' '+esc(d.limit)+'</p></section>').join('')}
  ${archiveText(r.record)}
  <footer><p>${esc(r.method)}</p><p>${esc(r.limits)}</p><p>${esc(r.workflow)}</p><p>Sources reviewed ${esc(r.reviewed)} UTC · Generated ${esc(r.createdAt)}</p></footer>
  </div></main></body></html>`;
}
export function exportCase(r,format){
  if(!['html','json'].includes(format))return;
  const html=format==='html';
  const url=URL.createObjectURL(new Blob([html?caseHTML(r):JSON.stringify(r,null,2)],{
    type:html?'text/html;charset=utf-8':'application/json;charset=utf-8'
  }));
  const anchor=document.createElement('a');
  anchor.href=url;anchor.download='nightglass-brief-bangladesh-'+r.createdAt.slice(0,10)+'.'+format;
  document.body.append(anchor);anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
