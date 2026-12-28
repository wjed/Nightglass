import {sources} from './case-file.js';
import {esc} from './case-report.js';
import {recordings} from './recordings.js';
import {icon} from './icons.js';

const session=document.querySelector('meta[name="nightglass-session"]')?.content;
export const liveMode=!!session&&!!document.querySelector('meta[name="nightglass-bank"]');
const examples=[
  recordings.ask.question,
  'What did the New York Fed actually hold, and which amounts were sent overseas?',
  'Did the entire $101 million reach its intended recipients?',
  'Which timestamps would help check the alleged delay in placing holds?'
];
const placeNames={BD:'Bangladesh',US:'United States',PH:'Philippines',LK:'Sri Lanka'};
const button=(id,label,cls='')=>'<button type="button" class="'+cls+'" data-reader="'+id+'">'+label+'</button>';

function findings(r){
  const brief=r.kind==='brief';
  return '<div class="aiResult"><div class="aiMeta">'+(r.recorded?'Recorded':'Generated')+' · '+
    esc(r.createdAt.slice(0,19).replace('T',' '))+' UTC · '+esc(r.cliModel||r.provider)+'</div>'+
    '<h2>'+esc(brief?'Supervisor draft':r.question)+'</h2>'+
    r.points.map((p,i)=>'<article><p>'+esc(p.claim)+'</p><div class="aiEvidence">'+
      '<button data-do="source-'+p.source+'" data-citation="'+i+'" title="'+esc(sources[p.source].name)+'">['+sources[p.source].id+'] '+esc(p.locator)+'</button>'+
      (placeNames[p.place]?button('visit'+i,icon('locate',14)+placeNames[p.place]):'')+'</div>'+
      (p.extract?'<q>'+esc(p.extract)+'</q>':'')+'</article>').join('')+
    '<div class="aiGap"><b>'+(r.points.length?'Limit':'Insufficient evidence')+'</b> '+esc(r.gap)+'</div>'+
    (r.followUp?'<p><b>Proposed check</b> '+esc(r.followUp)+'</p>':'')+
    '<p class="aiSmall">'+(r.recorded?'Saved example from a real run. ':r.points.length?'Extracts matched to the source text. ':'')+
    'Check the claims before relying on them.'+(brief?' Exports include this draft.':'')+'</p>'+
    '<div class="aiRow">'+button('clear',brief?'Discard draft':'Close answer')+
    (!brief&&liveMode?button('focus','Brief this question '+icon('right',14)):'')+'</div></div>';
}

export function createReader({state,stage,go,visit,changeScope}){
  const panel=document.getElementById('caseAI'),scroll=document.getElementById('caseScroll');
  let result=null,question='',scope='',busy=false,error='',counter=0,interval,started,focus='';
  const key=()=>state.include+'-'+state.lead;
  function draft(){
    if(result?.kind!=='brief'||scope!==key())return null;
    const {context,...exportable}=result;
    return exportable;
  }
  function citation(index){
    const p=result?.points[index];
    return p&&result.context?.[p.ref]?{...p,text:result.context[p.ref],receipt:result.documents[p.source]}:null;
  }
  const visible=()=>result&&((result.kind==='brief')===(stage()===4));
  const clear=()=>{
    result=null;focus='';question='';counter++;busy=false;error='';clearInterval(interval);
  };
  const exports=()=>{
    const save=document.querySelector('#fileActions [data-do="html"]');
    if(save)save.innerHTML=icon('download',17)+(draft()?'Save AI brief':'Save brief');
    for(const b of document.querySelectorAll('#fileActions [data-do="html"],#fileActions [data-do="json"]')){
      b.disabled=busy;
    }
  };
  function tick(){
    const timer=panel.querySelector('time');
    if(timer)timer.textContent=Math.floor((Date.now()-started)/1000)+'s';
  }
  function render(){
    if(scope!==key()){clear();scope=key()}
    const i=stage(),brief=i===4,has=visible();
    const offline=panel.querySelector('#offlineInfo');
    const candidate=recordings[brief?'brief':'ask'];
    const canPlay=candidate.lead===state.lead&&candidate.include===state.include;
    const count=3+Number(state.include)+Number(state.lead==='holds');
    const title=liveMode?'Live':'Offline';
    const prompt=i===3&&state.lead==='recovery'?'What records would establish the outstanding balance?':examples[i];
    const heading='<div class="aiHeading">'+icon('spark',18)+'<b>OpenAI</b>'+
      '<span class="readerStatus">'+title+'</span>'+
      (liveMode?'<span class="readerScope">'+count+' records · '+(state.include?'With affidavit':'No affidavit')+'</span>':'')+'</div>';
    panel.classList.toggle('reading',!!has||busy||!!error||brief&&liveMode);
    panel.classList.toggle('live',liveMode);
    let content='';
    if(busy){
      content='<div class="aiPending" role="status"><i></i>Waiting for OpenAI <time></time></div>'+
        '<p class="aiSmall">Checking the selected passages. A response can take up to two minutes.</p>';
    }else if(has)content=findings(result);
    else if(liveMode){
      content=(error?'<p role="alert">'+esc(error)+'</p>':'')+
        (brief?'<p class="aiSmall">Generate a cited draft using the selected records and lead. Notes stay local.</p>':
          button('suggest',esc(prompt),'askHint'))+
        '<form class="askBox"><input id="caseQuestion" autocomplete="off" maxlength="420" aria-label="'+
        (brief?'Optional brief focus':'Ask the case documents')+'" value="'+esc(brief?focus:question)+'" placeholder="'+
        (brief?'Optional focus for the brief':'Ask the case documents…')+'">'+
        '<button type="submit">'+(brief?'Generate brief':'Ask')+icon('right',15)+'</button></form>'+
        '<div class="aiDisclosure">Public material only. Your input and selected passages go to OpenAI through Codex.</div>'+
        (i<2?button('scope',state.include?'Exclude FBI affidavit':'Include FBI affidavit','aiScope'):'');
    }else if(canPlay&&(i===0||brief)){
      content=button('record',icon('present',16)+(brief?'View recorded AI brief':'View recorded answer'),'replayRun');
    }
    let slot=panel.querySelector('.readerSlot');
    if(!slot){slot=document.createElement('div');slot.className='readerSlot';panel.prepend(slot)}
    slot.innerHTML=heading+content;
    if(offline)offline.hidden=!!has||busy||liveMode;
    exports();tick();
  }
  function show(){
    render();
    scroll.scrollTop=0;
  }
  function present(r){
    result=r;
    show();
    const first=r.points.find(p=>placeNames[p.place]);
    if(first)visit(first.place,first);
  }
  async function submit(){
    if(!liveMode||busy)return;
    const kind=stage()===4?'brief':'ask';
    const input=(kind==='brief'?focus:question).trim();
    if(kind==='ask'&&!input){panel.querySelector('input')?.focus();return}
    const payload={kind,question:input,include:state.include,lead:state.lead};
    const request=++counter;
    busy=true;error='';started=Date.now();interval=setInterval(tick,1000);show();
    try{
      const response=await fetch('/api/case',{method:'POST',headers:{'Content-Type':'application/json','X-Nightglass':session},
        body:JSON.stringify(payload),cache:'no-store',signal:AbortSignal.timeout(115000)});
      const reply=await response.json();
      if(request!==counter)return;
      busy=false;clearInterval(interval);
      if(!response.ok){error=reply.error||'No answer returned.';show();return}
      if(reply.kind!==kind||reply.lead!==state.lead||reply.include!==state.include)throw Error('Stale result');
      if(kind==='ask')reply.question=input;
      present(reply);
    }catch{
      if(request!==counter)return;
      busy=false;clearInterval(interval);error='The local reader did not respond. Check the launcher, then retry.';show();
    }
  }
  panel.oninput=e=>{
    if(e.target.id==='caseQuestion'){
      if(stage()===4)focus=e.target.value;else question=e.target.value;
    }
  };
  panel.onsubmit=e=>{e.preventDefault();submit()};
  panel.onclick=e=>{
    const b=e.target.closest('[data-reader]');
    if(!b)return;
    const action=b.dataset.reader;
    if(action==='clear'){clear();show();visit()}
    if(action==='scope')changeScope(!state.include);
    if(action==='record')present(recordings[stage()===4?'brief':'ask']);
    if(action==='suggest'){
      question=b.textContent;const input=panel.querySelector('input');input.value=question;input.focus();
    }
    if(action==='focus'){focus=result.question;go(4)}
    if(action.startsWith('visit')){
      const p=result.points[+action.slice(5)];visit(p.place,p);
    }
  };
  return {render,clear,draft,citation};
}
