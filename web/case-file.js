import {emptyQuery} from './query.js';

// Only these summaries and the #842 receiver rows are in the guided case.
// Dates below distinguish publication, filing and public release from event time.
export const sources={
  fed:{id:'01',name:'New York Fed',title:'Statement on the payments',date:'2016-03-09',when:'9 Mar 2016',locator:'Statement, paragraphs 1–2',kind:'Institutional statement',
    url:'https://www.newyorkfed.org/newsevents/statements/2016/0311-2016',
    summary:'The New York Fed said the messages passed authentication. It reported no evidence at that time that its own systems had been compromised.',
    limit:'A valid message does not establish that the account holder authorized the payment.'},
  affidavit:{id:'02',name:'FBI affidavit',title:'Where the transfers ended',date:'2018-09-06',when:'Unsealed 6 Sep 2018',locator:'Park complaint · PDF pp. 60–61, ¶¶144–146',kind:'Sworn account',
    url:'https://www.justice.gov/opa/press-release/file/1092091/dl#page=60',
    summary:'The agent described about $81M reaching Philippine accounts and being laundered. The Sri Lankan bank intervened before the intended recipient got the $20M. The affidavit put the loss at about $81M.',
    limit:'Paragraph 146 dates the opening of the Philippine accounts to May 2015. Paragraph 144 describes recovery only as of the affidavit. These are investigative assertions.'},
  joint:{id:'03',name:'Bangladesh Bank & New York Fed',title:'Joint recovery statement',date:'2019-02-01',when:'1 Feb 2019',locator:'Joint statement · first paragraph',kind:'Institutional statement',
    url:'https://www.newyorkfed.org/newsevents/statements/2019/0201-2019',
    summary:'The two banks confirmed the 2016 theft and described an agreement to assist Bangladesh Bank in recovering funds through litigation.',
    limit:'The statement gives no final balance. A recovery effort is not a recovery amount.'},
  indictment:{id:'04',name:'Federal indictment',title:'Payment amounts and destinations',date:'2020-12-08',when:'Filed 8 Dec 2020 · unsealed 17 Feb 2021',locator:'C.D. Cal. 2:20-cr-00614-DMG · PDF p. 17, Act 6',kind:'Criminal allegation',
    url:'https://www.justice.gov/d9/press-releases/attachments/2021/02/17/dprk_hacking_-_indictment_0_0.pdf#page=17',
    summary:'Prosecutors place the transfer orders on 4 February 2016. They allege an attempt involving roughly $951M and describe $81M and $20M in transfers from funds held in New York.',
    limit:'A transfer to a bank and receipt by the intended beneficiary are separate events. This passage does not settle the final loss.'},
  doj:{id:'05',name:'U.S. Department of Justice',title:'Expanded case announced',date:'2021-02-17',when:'17 Feb 2021',locator:'Announcement · opening and bank heists section',kind:'Prosecution statement',
    url:'https://www.justice.gov/archives/opa/pr/three-north-korean-military-hackers-indicted-wide-ranging-scheme-commit-cyberattacks-and',
    summary:'DOJ announced charges against three people in an alleged conspiracy spanning multiple countries and institutions. The release describes FBI participation in the investigation.',
    limit:'The broader case covers other events. Its aggregate figures cannot be assigned to this theft. The release and indictment are related records.'},
  civil:{id:'06',name:'New York appellate court',title:'The timing of the account holds',date:'2024-02-29',when:'29 Feb 2024',locator:'Bangladesh Bank v Rizal · 226 AD3d 60, 66–67',kind:'Civil allegation',
    url:'https://www.nycourts.gov/reporter/3dseries/2024/2024_01112.htm',
    summary:'The opinion recounts the claim that $58.2M remained when stop requests were forwarded to the branch and that staff took over six hours to impose holds.',
    limit:'The appeal concerned where the lawsuit could proceed. It did not establish liability, the precise sequence of events or how much could have been saved.'}
};
export const note='Independent public-source case study. No agency affiliation or endorsement. Charges are allegations. Defendants are presumed innocent unless proven guilty.';
export const limits='Selected public material through February 2024, plus the May 2024 archive. No live data or independent forensic verification. Countries locate institutions in the records. They do not establish an attacker’s origin or a physical path.';
export const vintage='2026-12-27';
export const method='One distinct EuRepoC incident. Each receiver category stays paired with its original row. Coded dates represent the earliest and latest access or attempt, possibly approximate. Unknown dates stay unknown. The connection to the public filings is editorial. The sources are not independent votes.';
export const payments=[
  {code:'US',amount:951,status:'Attempted',label:'New York Fed',caption:'Funds held in the United States',detail:'The indictment puts the attempted amount at about $951M. Keep it separate from the transfers below.'},
  {code:'PH',amount:81,status:'Transferred',label:'Philippines',caption:'Bank accounts in the Philippines',detail:'Prosecutors describe about $81M sent to Philippine accounts. This is a transfer amount before any recovery.'},
  {code:'LK',amount:20,status:'Transferred',label:'Sri Lanka',caption:'Bank account in Sri Lanka',detail:'The indictment describes a $20M transfer to a Sri Lankan bank account. Did the beneficiary receive it?'}
];
export const leads={
  holds:{name:'Reconstruct the delay',code:'PH',source:'civil',question:'When did the branch act?',
    fact:'A civil filing alleges that $58.2M remained when stop requests were forwarded to a Philippine branch and that staff waited over six hours to place holds.',
    limit:'The appeal did not resolve those facts. The $58.2M is a disputed balance within the same episode.',
    request:'Compare the original stop notices, delivery receipts and account hold logs. Normalize timestamps to UTC, retain the original offsets and flag any unexplained interval.'},
  recovery:{name:'Reconcile recoveries',code:'BD',source:'joint',question:'What remains outstanding?',
    fact:'In 2019 the two banks described a joint recovery effort. Their statement did not give a final balance.',
    limit:'Missing recovery amounts stay unknown. Never assume that no money was returned.',
    request:'Obtain a dated reconciliation from the bank. Match each confirmed return to its original transfer and check for duplicate credits before calculating an outstanding balance.'}
};
export function caseRecord(data,index){
  if(data.doi!=='10.5281/zenodo.11108195')throw Error('Unexpected incident archive');
  const query={...emptyQuery(),term:'#842',country:'BD'};
  const found=index.search(query),entry=found.matches[0];
  if(found.matches.length!==1||entry.id!==842||found.pins.length!==1||found.pins[0].code!=='BD')throw Error('Unexpected case selection');
  const rows=found.receivers.get(842);
  if(!rows||rows.flatMap(row=>row.sourceIds).sort().join()!=='842_0_0,842_0_1')throw Error('Receiver rows changed');
  const {title,creator,version,published,record,doi,license}=data;
  return {id:entry.id,query,start:entry.start,end:entry.end,rows,archive:{title,creator,version,published,record,doi,license}};
}

export function assessment(include){
  const sent=payments.filter(p=>p.status==='Transferred').reduce((sum,p)=>sum+p.amount,0);
  const stopped=include?20:null; // Affidavit ¶144, not inferred from the indictment.
  return {sent,stopped,initial:include?sent-stopped:null,net:null,
    title:include?'About $81M in initial losses.':'The loss is unresolved.',
    text:include?'The FBI affidavit puts the initial loss at about $81M. The bank in Sri Lanka stopped the other $20M before it reached the recipient.':
      'The indictment describes about $101M in transfers. Without the affidavit, this review cannot establish how much reached the intended recipients.',
    qualification:'The selected records do not establish the final loss after recoveries.'};
}
export function buildReport(record,state,createdAt){
  const a=assessment(state.include);
  const lead=leads[state.lead];
  const docs=['fed','indictment',...(state.include?['affidavit']:[]),'joint','doj',...(state.lead==='holds'?['civil']:[])];
  return {schema:'nightglass.bangladesh.v1',createdAt,reviewed:vintage,record,
    event:'Bangladesh Bank',eventDate:'2016-02-04',unit:'Approximate USD millions',payments,
    includeAffidavit:state.include,assessment:a,
    calculation:'The reported $81M and $20M transfers total $101M. Adding the $951M attempt would count the same funds twice.'+
      (state.include?' Subtracting the stopped $20M payment leaves $81M, consistent with the affidavit.':' Receipt by the intended beneficiaries remains unresolved.'),
    lead:{...lead,status:'Proposed for human review. No request sent.'},analystNote:state.share?state.note.trim():'',
    sources:Object.fromEntries(docs.map(k=>[k,sources[k]])),method,limits,note,
    workflow:'Local reconstruction using prepared examples and deterministic calculations. The OpenAI integration is proposed. No model ran or received data.'};
}
