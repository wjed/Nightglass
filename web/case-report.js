import {reportTheme} from './report-theme.js';

export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+' ↗</a>';
export const sourceDate=s=>s.published||'filed '+s.filed+' · unsealed '+s.unsealed;
export function evidenceRows(e){
  const rows=e.rows.map(r=>'<li>'+esc(r.label)+' · '+esc(r.category)+'<br><code>'+esc(r.sourceIds.join(' · '))+'</code></li>').join('');
  return '<p>Coded start <b>'+esc(e.start||'Unknown')+'</b> · End <b>'+esc(e.end||'Unknown')+'</b></p>'+
    '<p>Query <code>#'+e.id+' + '+esc(e.query.country)+'</code> · All other filters open · One distinct ID</p><ul>'+rows+'</ul>'+
    (e.otherReceivers.length?'<p>Other receiver codes include '+esc(e.otherReceivers.join(', '))+'. The selected rows do not identify particular victims.</p>':'')+
    (e.dispute.length?'<p class="caution">Contested attribution · EuRepoC claim '+esc(e.dispute.join(', '))+'</p>':'');
}
const cite=s=>'<p class="source">'+link(s.url,s.publisher+' · '+s.title)+'<br>'+esc(sourceDate(s))+' · '+esc(s.locator)+'</p>';
const css=`
*{box-sizing:border-box}body{background:#edf0f2;color:#1d2023;font:16px/1.48 "Segoe UI",Arial,sans-serif;margin:0}
main{max-width:900px;background:#fff;margin:auto;padding:5% 6%}
header,footer{font-size:13px;color:#5d6368;border-block:1px solid #d2d6d9;padding-block:12px}
header{display:flex;justify-content:space-between;flex-wrap:wrap;gap:5px}
h1{font-size:clamp(30px,5vw,47px);letter-spacing:-.04em;line-height:1.04;margin:.3em 0 .5em;max-width:20em}
h2{font-size:24px;line-height:1.15;margin:0 0 .6em}h3{font-size:16px;margin:18px 0 4px}
.tag{letter-spacing:1.5px;text-transform:uppercase;font-size:12px;color:#42474d;font-weight:700}
p{margin:.45em 0 1em}.lede{font-size:20px}section{margin:24px 0;padding-top:18px;border-top:2px solid #42474d}
aside{background:#f6f7f8;padding:12px 18px;border-left:3px solid #5d6368;white-space:pre-wrap;overflow-wrap:anywhere}
a{color:#42474d;text-underline-offset:3px}code{color:#42474d}li{margin-bottom:6px}
.source,article{font-size:14px;overflow-wrap:anywhere}.source{color:#5d6368;line-height:1.45}
.caution{color:#42474d}article{border-top:1px solid #e2e5e8;padding:14px 0 4px}
@page{margin:17mm}@media print{body{background:white;font-size:10.5pt}main{max-width:none;padding:0}section,article,.source{break-inside:avoid}h1,h2,h3{break-after:avoid}h1{font-size:27pt}.lede{font-size:13pt}.source,article,footer{font-size:9pt}.appendix{break-before:page;break-inside:auto}.source a:after{content:"  " attr(href);font-size:8pt;display:block}}
`;
export function caseHTML(r){
  const {archive:a,judgment:j}=r;
  const header=r.linkage.length?'Public case review · C.D. Cal. '+r.entries[0].court.docket:'Historical impact assessment';
  const body=r.entries.map(e=>`<section>
    <p class="tag">${esc(e.period)} · ${esc(e.place)} · EuRepoC #${e.id}</p>
    <h2>${esc(e.name)}</h2><p>${esc(e.finding)}</p>${cite(r.sources[e.impact])}
    ${e.court?'<h3>Allegation</h3><p>'+esc(e.allegation)+'</p>'+cite(e.court)+'<p>'+esc(e.distinction)+'</p>':''}
    <p class="caution"><b>Limit</b> · ${esc(e.limit)}</p>
    </section>`).join('');
  const context=r.linkage.map(l=>'<h3>'+esc(l.heading)+'</h3><p>'+esc(l.body)+'</p>'+cite(r.sources[l.ref])).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
    <meta name="viewport" content="width=device-width,initial-scale=1"><title>Nightglass · Intelligence brief</title>
    <style>${css}${reportTheme}</style></head><body><main>
    <header><b>Nightglass / Intelligence brief</b><span>Exported ${esc(r.createdAt)}</span></header>
    <p class="tag">${esc(header)}</p>
    <h1>${esc(j.title)}</h1><p class="lede">${esc(j.text)}</p>
    <p><b>${esc(r.scope)}</b> · ${r.ids.length} distinct incident ID${r.ids.length===1?'':'s'} · #${r.ids.join(', #')}</p>
    <p>${esc(j.gap)}</p><aside><b>Recommended next step</b> · ${esc(j.next)}</aside>
    ${r.analystNote?'<h3>Analyst note · User supplied, unverified</h3><aside>'+esc(r.analystNote)+'</aside>':''}
    ${context?'<section><h2>Basis for joint review</h2>'+context+'<p class="caution">'+esc(r.legal)+'</p></section>':''}
    ${body}
    <section class="appendix"><h2>Record trail</h2>
    <p>${esc(r.method)}</p><p>${esc(r.coverage)}</p>
    ${r.entries.map(e=>'<article><b>#'+e.id+' · '+esc(e.name)+'</b>'+evidenceRows(e)+'</article>').join('')}
    <p class="source">${esc(a.creator)} · ${link(a.record,a.title)} · ${esc(a.published)} · DOI ${esc(a.doi)} · ${link(a.license,'CC BY 4.0')} · ${link(a.codebook,'Codebook 1.2, p. 2')}<br>${esc(a.changes)}</p>
    <p>Public documents reviewed ${esc(r.reviewed)} UTC. Source links require internet. Nightglass provides an editorial assessment, with no independent forensic verification.</p></section>
    <footer>${esc(r.attribution)}</footer></main></body></html>`;
}
export function exportCase(r,format){
  if(!['html','json'].includes(format))return;
  const html=format==='html';
  const url=URL.createObjectURL(new Blob([html?caseHTML(r):JSON.stringify(r,null,2)],{
    type:html?'text/html;charset=utf-8':'application/json;charset=utf-8'
  }));
  const anchor=document.createElement('a');
  anchor.href=url;
  anchor.download='nightglass-brief-'+r.createdAt.slice(0,10)+'.'+format;
  document.body.append(anchor);anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
