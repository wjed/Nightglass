import {esc,link} from './case-report.js';

export const rules='This review counts distinct pools explicitly reported transferred to Ronin Network in the selected records. It excludes valuations, service volume, reimbursement and seizures without evidence of transfer. Seizures can overlap. No currency conversion or global recovery estimate.';
export const caveat='Selected historical public records from 2022–2024. No live chain access or independent verification of transactions. Allegations remain attributed to their sources. Markers locate institutions, legal ties and investigative roles. They do not locate wallets, attackers or money movements.';
export const groups=[
  ['dutch','Nearly $450M','Alleged processing','The Dutch figure concerns alleged laundering through Tornado Cash.'],
  ['chain','Over $30M','Reported seizures','No itemized list of recipients or distinct pools.'],
  ['doj','Over $46M','ChipMixer seizure','A service-wide seizure. The share tied to Ronin is unknown.'],
  ['norway','Almost NOK 60M','Seized in Norway','A seizure notice alone cannot establish a transfer.'],
  ['oslo','Same Norwegian pool','Transferred to Ronin','The later notice links the transfer to the previous seizure. Count it once.']
];
export function buildRonin(docs,include,audit,brief,prior=null){
  function output(r,selected=include){
    if(!r||r.include!==selected)return null;
    const {context,...rest}=r;
    return rest;
  }
  const sources=Object.fromEntries(Object.entries(docs).filter(([key])=>key!=='oslo'||include));
  return {schema:'nightglass.ronin.v1',createdAt:new Date().toISOString(),case:'Ronin Bridge',
    includeTransferNotice:include,documentedPools:include?1:0,worldwideReturned:null,
    conclusion:include?'Norway reports one transfer to Ronin Network.':'A transfer to Ronin is unconfirmed in this selection.',
    review:groups.slice(0,include?5:4).map(([source,amount,status,note])=>({source,amount,status,note})),
    rules,caveat,sources,audit:output(audit),brief:output(brief),
    previousAudit:include?output(prior,false):null};
}
export const runLabel=r=>(r.recorded?'Recorded':'Live run')+' · '+r.createdAt.slice(0,19).replace('T',' ')+' UTC · '+(r.cliModel||r.provider);
export function roninHTML(r){
  const ref=k=>link(r.sources[k].url,r.sources[k].name);
  const block=(run,title)=>!run?'':'<section><h2>'+title+'</h2><small>'+esc(runLabel(run))+' · Human review required</small>'+
    run.points.map(p=>'<p>'+esc(p.claim)+' '+ref(p.source)+(p.extract?'<br><q>'+esc(p.extract)+'</q>':'')+'</p>').join('')+
    '<p><b>Unresolved</b> '+esc(run.gap)+'</p><p><b>Proposed check</b> '+esc(run.followUp)+'</p></section>';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Nightglass · Ronin Bridge review</title>
<style>body{font:16px/1.55 system-ui;color:#192229;margin:0 auto;padding:5%;max-width:840px;overflow-wrap:anywhere}header{letter-spacing:.13em;font:bold 13px monospace;text-transform:uppercase;border-bottom:2px solid;padding-bottom:18px}h1{letter-spacing:-.045em;line-height:1.08;font-size:clamp(30px,4vw,45px)}h2{font-size:21px;margin:30px 0 8px}h3{font-size:16px;margin:0}a{color:#125363}small,q{color:#425364}article{padding:12px 0;border-top:1px solid #a4b4bd}p{margin:12px 0}aside{border-left:3px solid #196b6c;padding-left:16px}section{margin:26px 0}footer{border-top:1px solid #889097;padding-top:15px}article,p,aside{break-inside:avoid}h2,h3{break-after:avoid}@media print{body{padding:0;font-size:11pt}.sources{break-before:page}.sources a:after{content:" " attr(href);font-size:9pt;display:block}}</style></head><body>
<header>Nightglass &nbsp; / &nbsp; Ronin Bridge &nbsp; / &nbsp; Supervisor brief</header>
<h1>${esc(r.conclusion)}</h1>
<aside>Worldwide recovery remains unknown. Norwegian transfer notice ${r.includeTransferNotice?'included':'withheld'}. Numbers describe different events and cannot be added.</aside>
${block(r.brief,'OpenAI draft')}
<h2>Recovery review</h2>
${r.review.map(e=>'<article><b>'+esc(e.amount)+' · '+esc(e.status)+'</b><br>'+esc(e.note)+' '+ref(e.source)+'</article>').join('')}
<p>${esc(r.rules)}</p>
${block(r.audit,'OpenAI audit')}
${block(r.previousAudit,'Earlier audit · June 2024 record withheld')}
<section class="sources"><h2>Selected public records</h2>${Object.entries(r.sources).map(([k,s])=>'<article><h3>'+ref(k)+' · '+esc(s.title)+'</h3><small>'+esc(s.date)+' · '+esc(s.locator)+'</small><p>'+esc(s.summary)+'</p></article>').join('')}</section>
<footer>${esc(r.caveat)} No affiliation with the FBI. No requests sent to investigators. OpenAI text may contain errors. Compiled ${esc(r.createdAt)}.</footer></body></html>`;
}
export function saveRonin(r,format){
  const html=format==='html';
  const url=URL.createObjectURL(new Blob([html?roninHTML(r):JSON.stringify(r,null,2)],{type:html?'text/html':'application/json'}));
  const a=document.createElement('a');
  a.download='nightglass-brief-ronin-'+r.createdAt.slice(0,10)+'.'+format;a.href=url;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
