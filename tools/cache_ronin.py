"""Prepare the local Ronin reading packet. Nothing is fetched without --fetch."""
import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT/'.cache'/'ronin'
DOCS = json.loads((ROOT/'web'/'ronin-sources.json').read_bytes())
# These two pages were readable in the official web view but blocked unattended
# download. Short manually selected US government extracts, not cached pages.
MANUAL = {
    'fbi': 'Lazarus Group and APT38, cyber actors associated with the DPRK, are responsible for the theft of $620 million in Ethereum reported on March 29.',
    'doj': 'German Federal Criminal Police’s (the Bundeskriminalamt) seizure of the ChipMixer back-end servers and more than $46 million in cryptocurrency.'
}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def fetch():
    import requests
    CACHE.mkdir(parents=True, exist_ok=True)
    for key, doc in DOCS.items():
        if key in MANUAL:
            continue
        url = doc['url'].split('#')[0]
        r = requests.get(url,timeout=20,allow_redirects=False)
        if r.status_code != 200 or len(r.content)<5000 or len(r.content)>20000000:
            raise RuntimeError('Unavailable public record: '+key)
        meta = dict(url=url, final=r.url, sha256=sha(r.content),
                    fetched=datetime.now(timezone.utc).isoformat(timespec='seconds'))
        (CACHE/key).write_bytes(r.content)
        (CACHE/(key+'.json')).write_text(json.dumps(meta),encoding='utf8')


def prepare():
    import fitz
    from bs4 import BeautifulSoup
    rows, receipts = {}, {}
    for key, doc in DOCS.items():
        if key in MANUAL:
            rows[key] = MANUAL[key]
            receipts[key] = dict(url=doc['url'],reviewed='2026-12-28',method='Manual excerpt',
                                 excerptSha256=sha(MANUAL[key].encode()))
            continue
        raw = (CACHE/key).read_bytes()
        meta = json.loads((CACHE/(key+'.json')).read_bytes())
        if sha(raw)!=meta['sha256'] or meta['url']!=doc['url'].split('#')[0] or meta['final']!=meta['url']:
            raise ValueError('Check original: '+key)
        receipts[key] = meta
        if key in ('corp','filing'):
            with fitz.open(stream=raw,filetype='pdf') as pdf:
                text=' '.join(pdf[0 if key=='corp' else 23].get_text().split())
                if key=='corp':
                    rows[key]=text[text.index('Sky Mavis Pte. Ltd., a company'):text.index('1.2. Data')]
                else:
                    rows[key]=text[text.index('The FBI’s investigation also'):text.index(' D. NGUYEN')]
            continue
        soup=BeautifulSoup(raw,'html.parser')
        paragraphs=[' '.join(p.get_text(' ',strip=True).split()) for p in soup.select('p')]

        def paragraph(start):
            hit, = [p for p in paragraphs if p.startswith(start)]
            return hit

        if key=='chain':
            theft=paragraph('The attack began when')
            rows['assets']=theft[theft.index('They used this majority'):]
            rows['trace']=paragraph('Above, we see that')
            rows[key]=paragraph('But today I had')+' '+paragraph('These are the results thus far')
        elif key=='bridge':
            rows[key]=' '.join(paragraph(start) for start in ['173,600 ETH','56,000 wETH','This leaves 71,600 ETH'])
        elif key=='norway':
            rows[key]=' '.join(paragraph(start) for start in ['Økokrim has seized','It is also one of','– We work with the FBI'])
        elif key=='oslo':
            rows[key]=paragraph('Oslo District Court')+' '+paragraph('The entire amount was')
        elif key=='dutch':
            p=paragraph('De officier van justitie start')
            rows[key]=p[:p.index('witgewassen.')+len('witgewassen.')]
            rows['dates']=p[p.index('De hack werd op 29 maart'):].split('. ')[0]+'.'
    if len(rows)!=12:
        raise ValueError('Incomplete packet')
    print(sha(json.dumps(rows,sort_keys=True).encode()))
    (CACHE/'packet.json').write_text(json.dumps(dict(rows=rows,receipts=receipts),indent=2),encoding='utf8')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch',action='store_true')
    if parser.parse_args().fetch:
        fetch()
    prepare()
