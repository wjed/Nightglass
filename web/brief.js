import {buildIndex} from './query.js';
import {reportTheme} from './report-theme.js';
import {compare,validateSnapshots,comparisonMethod,sets} from './comparison.js';
import {matchedReceivers,receiverHTML as matchedHTML,rowMethod} from './receiver-match.js';
import {startYears,yearTable} from './comparison.js';
import {summarize,method,provenance,breakdownHTML,referencesHTML} from './analysis.js';
// The export query and the query captured at collection can differ.
const rules = [
  'Combine filters with AND. Empty filters impose no restriction. Region, country and target category must match the same receiver row. An unavailable category matches a blank or missing category. The unmapped option selects incidents without any mapped country.',
  'A number or #ID matches an incident ID. An exact country name or two-letter code restricts receiver rows. Other text matches a case-insensitive substring of the reported title, incident type, eligible receiver label, alleged actor or attribution issuer.',
  'Use the coded start date. A year and a date range are alternatives. Both range bounds are inclusive. Include missing starts in a range only when includeUnknown is true. The blank year selects only missing starts.',
  'Match an exact incident type code. An unavailable type has no known code. Attribution basis and type must match the same claim. An unavailable attribution field matches a missing value on that claim.',
  'Each record retains the query and unique match count at collection. The JSON export includes the sorted matching incident IDs.'
];
const limitations = [
  'This historical snapshot covers January 2000 through 2 May 2024. Public reporting and selection bias limit coverage. The selected records provide no live telemetry.',
  'Count each incident once globally and once per receiver country. Country totals overlap. A receiver label does not establish a network path or attack origin.',
  'Reported titles and attributions may be disputed. Political statements, alleged actors and country labels do not prove responsibility or geographic origin.',
  'Start and end mark the earliest and latest coded access or attempt. Reporting dates can differ. Source dates may be approximate. Missing dates remain unknown. Saved and exported timestamps come from the local clock and describe only the analyst workflow.'
];

export function makeBrief(data, workspace, createdAt) {
  const records = new Map(data.incidents.map(i => [i.id, i]));
  const seen = new Set();
  const entries = [];
  for (const {id, note, savedAt, query, resultIds} of workspace.entries) {
    if (seen.has(id)) continue;
    if (!records.has(id)) throw new Error('Unknown EuRepoC incident ID ' + id);
    const matches = [...new Set(resultIds)].sort((a,b) => a-b);
    if (!matches.includes(id) || matches.some(key => !records.has(key))) {
      throw new Error('Missing or invalid query context for incident ' + id);
    }
    seen.add(id);
    entries.push({id, savedAt, note, query, resultIds:matches, incident:records.get(id)});
  }
  const {incidents,places,...source} = data;
  const index=buildIndex(data);
  const summaries=[];
  function addSummary(query,label,expected){
    const signature=JSON.stringify(query,Object.keys(query).sort());
    const prior=summaries.find(s=>JSON.stringify(s.query,Object.keys(s.query).sort())===signature);
    const result=prior?null:index.search(query);
    const resultIds=prior?.resultIds??result.matches.map(i=>i.id).sort((a,b)=>a-b);
    if(expected&&JSON.stringify(expected)!==JSON.stringify(resultIds))
      throw Error('Saved query no longer reproduces its matching IDs.');
    if(prior){prior.context.push(label);return}
    summaries.push({context:[label],query,resultIds,...summarize(result)});
  }
  if(workspace.currentQuery)addSummary(workspace.currentQuery,'Current query at export');
  for(const e of entries)addSummary(e.query,'Saved with #'+e.id,e.resultIds);
  const pair=workspace.pair;
  let comparison=null;
  if(pair?.a&&pair?.b){
    validateSnapshots(data,index,pair);
    const groups=compare(pair.a,pair.b);
    const counts=Object.fromEntries(Object.entries(groups).map(([key,ids])=>[key,ids.length]));
    comparison={...pair,counts,shared:groups.shared,onlyA:groups.onlyA,onlyB:groups.onlyB,
      method:[...comparisonMethod,rowMethod],startYears:startYears(index,pair),matchedReceivers:matchedReceivers(index,pair,groups.shared)};
  }
  // Retain a codebook for replaying region and country queries, without coordinates.
  return structuredClone({
    schema:'nightglass.eurepoc.case.v1', createdAt, title:workspace.title, note:workspace.note,
    source:{...source,codebookPage:2}, limitations, queryRules:rules,
    summaries,summaryMethod:method,referenceProvenance:provenance,comparison,
    places:places.map(({code,name,region})=>({code,name,region})), entries
  });
}

const esc = text => String(text ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const field = (label,value) => `<div><dt>${label}</dt><dd>${esc(value || 'Unavailable')}</dd></div>`;
const contents = values => values?.join(' · ');
const block = (label,note) => note ? `<aside><strong>${label}</strong><div>${esc(note)}</div></aside>` : '';
const bullets = lines => '<ul>'+lines.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>';
const link = url => /^https:\/\//i.test(url) ? `<a rel="noreferrer" href="${esc(url)}">${esc(url)}</a>` : esc(url);

function querySummary(q, place) {
  const fields = [field('Region',q.region||'Global')];
  if (q.country) fields.push(field('Receiver',q.country==='unmapped'?'No mapped country':place(q.country)));
  if (q.term) fields.push(field('Search',q.term));
  let date='All dates, including unknown';
  if (q.year) date=q.year==='blank'?'Unknown only':q.year;
  else if (q.from || q.to) date=(q.from||'No lower bound')+' to '+(q.to||'no upper bound')+
    (q.includeUnknown?' and unknown starts':' excluding unknown starts');
  fields.push(field('Start date',date));
  if (q.type) fields.push(field('Incident type',q.type));
  if (q.category) fields.push(field('Target category',q.category));
  if (q.basis) fields.push(field('Claim basis',q.basis));
  if (q.claimType) fields.push(field('Claim type',q.claimType));
  return fields.join('');
}

function comparisonHTML(pair,place){
  if(!pair)return '';
  return `<section><h2>Frozen query comparison</h2>
    <p>EuRepoC ${esc(pair.dataset.version)} · DOI ${esc(pair.dataset.doi)} · Distinct incident IDs</p>
    <dl>${Object.entries(sets).map(([key,label])=>field(label,String(pair.counts[key]))).join('')}</dl>
    ${['a','b'].map(key=>'<h3>Query '+key.toUpperCase()+'</h3><dl>'+field('Frozen at',pair[key].frozenAt)+querySummary(pair[key].query,place)+'</dl>').join('')}
    ${bullets(pair.method)}
    <h3>Coded start years · A vs. B</h3>${yearTable(pair.startYears)}
    ${pair.matchedReceivers.length?'<h3>Matching receiver rows by shared incident</h3>':''}
    ${pair.matchedReceivers.map(m=>'<details class="rowEvidence"><summary>#'+m.id+' · Why both?</summary>'+matchedHTML(m)+'</details>').join('')}
    ${['shared','onlyA','onlyB'].map(key=>'<details><summary>'+sets[key]+' · '+pair.counts[key]+(pair.counts[key]===1?' ID':' IDs')+'</summary><p>'+esc(pair[key].join(', ')||'No matching IDs')+'</p></details>').join('')}
    </section>`;
}

function claimHTML(c) {
  return `<div class="claim"><strong>Attribution #${esc(c.id)}</strong>
    <dl>${field('Claim date',contents(c.date))}${field('Basis',contents(c.basis))}
    ${field('Type',contents(c.type))}${field('Actor issuing claim',contents(c.actor))}
    ${field('Company',contents(c.company))}${field('Attributing country',contents(c.country))}</dl></div>`;
}

function receiverHTML(rows) {
  const byLabel=new Map();
  for (const {code,label,category} of rows) {
    const key=(label||'Missing label')+(code?' ('+code+')':' (unmapped)');
    if (!byLabel.has(key)) byLabel.set(key,new Set());
    byLabel.get(key).add(category||'Unavailable');
  }
  return [...byLabel].map(([label,values])=>field(esc(label),contents([...values]))).join('');
}

function recordHTML({incident:i,note,query,resultIds,savedAt}, place) {
  const contested = i.claims.some(c=>c.basis?.includes('Contested attribution'));
  return `<article id="incident-${esc(i.id)}">
    <div class="kicker">EuRepoC #${esc(i.id)} · Reported title${contested?' · Contested attribution':''}</div>
    <h2>${esc(i.title)}</h2>
    <dl>${field('Coded start',i.start)}${field('Coded end',i.end)}${field('Incident type',i.type)}</dl>
    ${block('Analyst note',note)}
    <h3>All reported receivers and target categories</h3>
    <dl>${receiverHTML(i.receivers)}</dl>
    <h3>Attribution claims</h3>
    <p>These are source claims. The following incident-level lists cannot be paired with each other or assigned to individual statements.</p>
    <dl>${field('Alleged actors',contents(i.named))}${field('Country labels in claims',contents(i.associated))}</dl>
    ${i.idMismatch?'<p class="warn">The global CSV omits some attribution IDs. The separate attribution CSV supplies the claims below.</p>':''}
    ${i.claims.map(claimHTML).join('')||'<p>Claim details unavailable.</p>'}
    ${referencesHTML(i)}
    <h3>Query when collected</h3>
    <dl>${field('Saved at',savedAt)}${field('Unique matches',String(resultIds.length))}${querySummary(query,place)}</dl>
  </article>`;
}

const css = `
  *{box-sizing:border-box}body{margin:0;background:#edf0f2;color:#26292d;font:15px/1.5 'Segoe UI',Arial,sans-serif;overflow-wrap:anywhere}
  main{max-width:900px;margin:32px auto;background:white;padding:5% 6%;border-top:5px solid #32363a}
  header,.kicker,dt{color:#5d6368}header{display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px}
  .kicker,header strong{font-size:.8em;text-transform:uppercase;font-weight:650;letter-spacing:.08em}
  h1,h2,h3,.kicker{break-after:avoid}h1,h2{line-height:1.2;letter-spacing:-.025em;margin:.35em 0}
  h1{font-size:2.1em}h2{font-size:1.4em}h3{font-size:1em;margin:1.1em 0 .25em}
  article,footer{padding-top:1.55em;margin-top:1.65em;border-top:2px solid #42474d}
  dl,p,ul{margin:.4em 0 .8em}dl>div{display:grid;grid-template-columns:10em 1fr;gap:10px;padding:3px 0;break-inside:avoid}
  dd{margin:0}aside{margin:1em 0;padding:.75em 1em;background:#f6f7f8;border-left:3px solid #5d6368}
  aside div{white-space:pre-wrap}aside strong{color:#42474d}ul{padding-left:1.3em}li{margin-bottom:.25em}
  .claim,.file{border-top:1px solid #d2d6d9;padding-top:.65em;break-inside:avoid}
  .claim,footer{font-size:.93em}.warn{color:#42474d;font-weight:600}a{color:#42474d}
  .breakdown{display:grid;grid-template-columns:1fr 1.1fr;gap:18px;font-size:.9em}
  .breakdown ul{padding:0}.breakdown li{display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #e2e5e8;padding:3px 0;break-inside:avoid}
  .yearBuckets ul{columns:2;column-gap:12px}.citations{font-size:.88em;overflow-wrap:anywhere}
  .citations h4{margin:10px 0 4px}.citations ol{padding-left:24px;margin-top:6px}
  .rowEvidence{border-top:1px solid #d2d6d9;padding:6px 0}
  .rowEvidence summary{cursor:pointer;color:#42474d}
  .pairYears table{width:100%;border-collapse:collapse;font-size:13px;text-align:right}
  .pairYears th,.pairYears td{padding:4px 8px;border-bottom:1px solid #e2e5e8}
  .pairYears th:first-child{text-align:left}
  .receiverSides{display:grid;grid-template-columns:1fr 1fr;gap:18px;font-size:13px}
  .receiverSides h3 span{font-weight:400;margin-left:8px}
  .receiverSides ul{list-style:none;padding:0}.receiverSides li{border-top:1px solid #e2e5e8;padding:6px 0;break-inside:avoid}
  .receiverSides li span{display:block}.receiverSides code{color:#5d6368}
  @media(max-width:620px){.breakdown,.receiverSides{display:block}}
  code{display:block;font-size:.91em}p,li{orphans:2;widows:2}
  @media(max-width:570px){main{margin:0;padding:20px}dl>div{display:block}dt{font-size:.87em}h1{font-size:1.6em}}
  @page{margin:16mm}@media print{body{background:white;font-size:10pt}main{margin:0;max-width:none;padding:12pt 0}a{text-decoration:none}}
`;

export function briefHTML(brief) {
  const {source:s,entries}=brief;
  const places=new Map(brief.places.map(p=>[p.code,p.name]));
  const place=code=>places.has(code)?places.get(code)+' ('+code+')':code;
  const title=esc(brief.title||'Investigation brief');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${title} · Nightglass</title><style>${css}${reportTheme}</style></head><body><main>
    <header><strong>Nightglass · Investigation brief</strong><span>Exported ${esc(brief.createdAt)}</span></header>
    <h1>${title}</h1>
    <p>${entries.length} collected incident${entries.length===1?'':'s'} · EuRepoC V1.2 · Published ${esc(s.published)} · CC BY 4.0</p>
    ${block('Analyst case note',brief.note)}
    ${comparisonHTML(brief.comparison,place)}
    <h3>Interpretation and limits</h3>${bullets(brief.limitations)}
    <h2>Query summaries</h2>${bullets(brief.summaryMethod)}
    ${brief.summaries.map(s=>`<section><h3>${esc(s.context.join(' · '))}</h3>
      <dl>${querySummary(s.query,place)}</dl><strong>${s.denominator.toLocaleString('en-US')} distinct incident IDs in this query</strong>
      ${breakdownHTML(s)}</section>`).join('')}
    ${entries.map(e=>recordHTML(e,place)).join('')}
    <footer><h2>Source and method</h2>
    <p>${esc(s.creator)} (2024). <em>${esc(s.title)}</em> (version ${esc(s.version)}) [Dataset].
    ${link('https://doi.org/'+s.doi)} · ${link(s.record)}<br>CC BY 4.0 · ${link(s.license)}</p>
    <p>${esc(s.changes)} Use the global ID to find the source incident, incident_id for receiver rows and attribution_id for each statement. Analyst notes are separate from the cited data.</p>
    <p>Date definitions · EuRepoC codebook V1.2, p. ${esc(s.codebookPage)} · ${link(s.codebook)}</p>
    <h3>Replaying the queries</h3>${bullets(brief.queryRules)}
    <h3>Original files</h3>${s.sources.map(f=>`<div class="file"><strong>${esc(f.file)}</strong>
      <div>Retrieved ${esc(f.retrievedAt)}</div><code>SHA-256 ${esc(f.sha256)}</code>
      <code>MD5 ${esc(f.md5)}</code></div>`).join('')}
    </footer></main></body></html>`;
}

export function downloadBrief(data,workspace,format) {
  if (!['html','json'].includes(format)) throw new Error('Unsupported brief format');
  const createdAt=new Date().toISOString();
  const brief=makeBrief(data,workspace,createdAt);
  const html=format==='html';
  const file=new Blob([html?briefHTML(brief):JSON.stringify(brief,null,2)],{
    type:html?'text/html;charset=utf-8':'application/json;charset=utf-8'
  });
  const anchor=document.createElement('a');
  anchor.href=URL.createObjectURL(file);
  anchor.download='nightglass-case-'+createdAt.slice(0,10)+'.'+format;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(anchor.href),30000);
}
