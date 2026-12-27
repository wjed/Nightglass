import {emptyQuery} from './query.js';

// Hand-selected, public records. The crosswalk is editorial. No name-based joins.
const indictment='https://www.justice.gov/d9/press-releases/attachments/2021/02/17/dprk_hacking_-_indictment_0_0.pdf';
export const citations={
  sony:{publisher:'FBI',title:'Sony investigation update',published:'2014-12-19',locator:'Opening findings and attribution statement',url:'https://www.fbi.gov/news/press-releases/press-releases/update-on-sony-investigation'},
  bank:{publisher:'New York Fed & Bangladesh Bank',title:'Joint statement on recovery efforts',published:'2019-02-01',locator:'Opening paragraph',url:'https://www.newyorkfed.org/newsevents/statements/2019/0201-2019'},
  nhs:{publisher:'UK National Audit Office',title:'WannaCry and the NHS',published:'2017-10-27',locator:'Key findings on cancelled appointments',url:'https://www.nao.org.uk/reports/investigation-wannacry-cyber-attack-and-the-nhs/'},
  complaint:{publisher:'US Department of Justice',title:'Criminal complaint unsealed',published:'2018-09-06',locator:'Opening three paragraphs and investigative links',url:'https://www.justice.gov/archives/opa/pr/north-korean-regime-backed-programmer-charged-conspiracy-conduct-multiple-cyber-attacks-and'},
  expansion:{publisher:'US Department of Justice',title:'Expanded indictment announced',published:'2021-02-17',locator:'Opening summary and investigative credits',url:'https://www.justice.gov/archives/opa/pr/three-north-korean-military-hackers-indicted-wide-ranging-scheme-commit-cyberattacks-and'}
};
const acts=[
  {id:644,country:'US',name:'Sony Pictures',shortName:'Sony',period:'Nov 2014',sector:'Entertainment',impact:'sony',
    headline:'Thousands of computers disabled',
    finding:'The FBI reported that stolen data and widespread computer damage forced Sony Pictures to take its network offline.',
    limit:'The FBI attributed the attack to North Korea but withheld some of its evidence. EuRepoC also records contested attribution.',
    act:1,page:16,allegation:'Prosecutors allege the destructive phase began on 24 November 2014 and the attackers released stolen material.',
    distinction:'The archive’s January start concerns possible access. November marks the destruction alleged in court.'},
  {id:842,country:'BD',name:'Bangladesh Bank',shortName:'Bank',period:'Feb 2016',sector:'Central banking',impact:'bank',
    headline:'The banks pursued recovery',
    finding:'Bangladesh Bank and the New York Fed confirmed the 2016 theft and described their joint recovery efforts.',
    limit:'The banks did not identify the perpetrators or state the final loss. Completed transfers do not measure outstanding losses.',
    act:6,page:17,allegation:'The filing alleges about $951 million in attempted transfers on 4 February 2016. It describes about $81 million sent to the Philippines and $20 million to Sri Lanka.',
    distinction:'Do not add the attempted and completed amounts. The filing describes earlier access without giving a first-access date here.'},
  {id:1016,country:'GB',name:'WannaCry',shortName:'WannaCry',period:'May 2017',sector:'Healthcare',impact:'nhs',
    headline:'6,912 appointments cancelled',
    finding:'NHS England identified 6,912 cancellations after the 12 May outbreak. It estimated the total exceeded 19,000 appointments, including those already counted.',
    limit:'The audit documents disruption in England. It does not identify the authors. The UK is one selected receiver in a multinational record.',
    act:13,page:18,allegation:'Prosecutors allege the group wrote the ransomware used in the global WannaCry attack on or before 12 May 2017.',
    distinction:'Authorship does not establish deliberate targeting of the NHS. The public outbreak date differs from the archive start.'}
];
export const linkage=[
  {ref:'complaint',heading:'One alleged conspiracy',body:'DOJ linked the Sony attack, the bank theft and the creation of WannaCry in one complaint. It described account and software overlaps and used the industry name Lazarus Group.'},
  {ref:'expansion',heading:'An expanded case',body:'DOJ announced charges against three defendants, expanding the earlier case. It credits FBI Los Angeles with leading the investigation, with help from Charlotte and the Cyber Division.'}
];
export const legal='Charges are allegations. Defendants are presumed innocent unless proven guilty. This retrospective covers the cited releases through February 2021 and makes no claim about later outcomes.';
export const coverage='Selected public reports only. Receiver countries provide context. They cannot establish origins, physical paths, rates or causation. Archive coverage varies and ends on 2 May 2024. No live data.';
export const method='Each selected EuRepoC incident ID is counted once. The exact ID and the chosen receiver country must match. Category and original row IDs stay together. Repeated rows and overlapping countries do not increase the incident total. Dates are the earliest and latest coded access or attempt, potentially approximate. Missing dates stay unknown. The dossier links publications to records by documented event, organization and period. It does not use archive titles or attribution codes as corroboration.';
export const attribution='Independent public-source demonstration. No agency affiliation or endorsement.';
export const reviewed='2026-12-27';
export const docket='2:20-cr-00614-DMG';
export function exhibits(data,index){
  if(data.doi!=='10.5281/zenodo.11108195')throw Error('Unexpected case study snapshot');
  return acts.map(a=>{
    const query={...emptyQuery(),term:'#'+a.id,country:a.country};
    const match=index.search(query),item=match.matches[0],pin=match.pins[0];
    if(match.matches.length!==1||item.id!==a.id||match.pins.length!==1||pin.code!==a.country)
      throw Error('Missing or ambiguous case study record #'+a.id);
    const dispute=item.claims.filter(c=>c.basis?.includes('Contested attribution')).map(c=>c.id);
    return {...a,query,rows:match.receivers.get(a.id),start:item.start,end:item.end,dispute,
      otherReceivers:item.countries.filter(c=>c!==a.country),place:pin.name,
      pin:{...pin,id:a.id,exhibit:a.name,year:a.period.slice(-4),shortName:a.shortName,below:a.country==='GB'},
      court:{publisher:'US District Court · Central District of California',docket,title:'Indictment · Alleged act '+a.act,
        filed:'2020-12-08',unsealed:'2021-02-17',locator:'PDF p. '+a.page+', overt act '+a.act,url:indictment+'#page='+a.page}};
  });
}
export function judgment(includeCourt,n){
  if(!n)throw Error('Select at least one exhibit');
  if(!includeCourt)return {
    title:n===1?'Brief the documented impact.':'Brief the impacts separately.',
    text:n===1?'The selected impact report describes harm. It cannot establish a connection to another incident.':'The selected reports document harm. They do not establish that the same people were responsible across these incidents.',
    gap:'The shared prosecution record is outside this brief. A recurring group label alone cannot identify individual actors.',
    next:'Review each impact on its own terms. Obtain evidence independent of the shared label before linking incidents.'};
  return {
    title:n===1?'One incident in a wider case.':'One prosecution links the incidents.',
    text:n===1?'The selected incident appears in a broader federal indictment. This brief covers only one alleged act.':'The indictment alleges a common conspiracy. It supports joint review while leaving individual responsibility unresolved.',
    gap:'The complaint, indictment and DOJ announcements belong to one prosecution. Counting them as independent confirmations would overstate the evidence.',
    next:'Keep impact findings separate from allegations. Seek independent corroboration of the links between people and each event before drawing a stronger conclusion.'};
}
// For a subset, retain the prosecution context without briefing excluded incidents.
export function caseContext(n){
  if(n===acts.length)return linkage;
  return [{...linkage[0],body:'DOJ described an alleged conspiracy involving a group known in the private sector as Lazarus Group. Prosecutors cited account and software overlaps.'},linkage[1]];
}
export function buildReport(data,entries,state,createdAt){
  const chosen=entries.filter(e=>state.ids.includes(e.id));
  const court=state.court;
  const scope=court?'Impact reports and prosecution records':'Impact reports only';
  const sourceKeys=chosen.map(e=>e.impact).concat(court?linkage.map(l=>l.ref):[]);
  const {doi,record,license,creator,title,version,published,changes,codebook,sources}=data;
  return {schema:'nightglass.public-brief.v1',createdAt,reviewed,scope,
    ids:chosen.map(e=>e.id),judgment:judgment(court,chosen.length),analystNote:state.share?state.note.trim():'',
    entries:chosen.map(({id,name,place,period,sector,headline,impact,finding,limit,query,rows,start,end,dispute,otherReceivers,allegation,distinction,act,page,court:document})=>({
      id,name,place,period,sector,headline,impact,finding,limit,query,rows,start,end,dispute,otherReceivers,
      ...(court?{allegation,distinction,act,page,court:document}:{})
    })),
    linkage:court?caseContext(chosen.length):[],sources:Object.fromEntries(sourceKeys.map(k=>[k,citations[k]])),
    archive:{doi,record,license,creator,title,version,published,changes,codebook,sources},
    attribution,coverage,method,legal};
}
