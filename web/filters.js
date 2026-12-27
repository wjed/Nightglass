import {emptyQuery,shortCode} from './query.js';

const $=id=>document.getElementById(id);
export function filterEditor(index,years,apply){
  const dialog=$('archiveFilters');
  let current;
  const inputs={category:'category',basis:'basis',claimType:'claimType',type:'incidentType'};
  for(const [field,name] of Object.entries(inputs)){
    const select=$(name);
    select.add(new Option('Any',''));
    for(const code of index.choices[field]){
      const option=new Option(shortCode(code),code);
      option.title=code;
      select.add(option);
    }
  }
  $('dateMode').add(new Option('All starts, including unknown',''));
  $('dateMode').add(new Option('Date range','range'));
  $('dateMode').add(new Option('Unknown start only','blank'));
  for(const year of years)$('dateMode').add(new Option(year,year));
  function read(){
    const draft={...current,country:$('country').value};
    for(const [field,name] of Object.entries(inputs))draft[field]=$(name).value;
    const date=$('dateMode').value,range=date==='range';
    draft.year=range?'':date;
    draft.from=range?$('dateFrom').value:'';
    draft.to=range?$('dateTo').value:'';
    draft.includeUnknown=range&&$('includeUnknown').checked;
    return draft;
  }
  function preview(){
    const draft=read();
    const range=$('dateMode').value==='range';
    $('rangeFields').hidden=!range;
    const invalid=range&&((!draft.from&&!draft.to)||(draft.from&&draft.to&&draft.from>draft.to));
    $('applyQuery').disabled=!!invalid;
    if(invalid){
      $('previewCount').textContent=draft.from?'The end of this range must follow or equal the start.':'Enter at least one date.';
      return;
    }
    const {matches,pins,mapped}=index.search(draft);
    $('applyQuery').textContent='Show '+matches.length.toLocaleString('en-US')+' incident'+(matches.length===1?'':'s');
    $('previewCount').textContent=pins.length+' receiver locations · '+(matches.length-mapped)+' without a matching country point';
  }
  function fill(q){
    const {region,term}=q;
    $('filterRegion').textContent=region+' · '+(term?'Search “'+term+'”':'All search terms');
    const country=$('country');
    country.replaceChildren(new Option('All receiver countries',''));
    if(region==='Global')country.add(new Option('No mapped country','unmapped'));
    const options=[...index.places.values()].filter(p=>region==='Global'||p.region===region).sort((a,b)=>a.name.localeCompare(b.name));
    for(const p of options)country.add(new Option(p.name,p.code));
    country.value=q.country;
    for(const [field,name] of Object.entries(inputs))$(name).value=q[field];
    $('dateMode').value=(q.from||q.to)?'range':q.year;
    $('dateFrom').value=q.from;$('dateTo').value=q.to;
    $('includeUnknown').checked=q.includeUnknown;
    preview();
  }
  $('refineForm').oninput=preview;
  $('refineForm').onchange=preview;
  $('refineForm').onsubmit=e=>{
    e.preventDefault();if($('applyQuery').disabled)return;
    dialog.close();apply(read());
  };
  $('resetDraft').onclick=()=>fill({...emptyQuery(),term:current.term,region:current.region});
  return q=>{current=q;fill(q);dialog.showModal();dialog.scrollTop=0};
}