"""Explicit offline preparation step. Only --fetch downloads public records."""
import argparse
import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.cache' / 'bank-documents'
HOSTS = {'www.newyorkfed.org', 'www.justice.gov', 'www.nycourts.gov'}
KEYS = ('fed', 'joint', 'indictment', 'affidavit', 'civil')


def urls():
    js = (ROOT / 'web/case-file.js').read_text(encoding='utf-8')
    pairs = re.findall(r"^  (\w+):\{id:'\d+'.*?\n    url:'([^']+)'", js, re.M)
    return {k:v.split('#')[0] for k,v in pairs if k in KEYS}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def fetch():
    import requests
    CACHE.mkdir(parents=True, exist_ok=True)
    for key, url in urls().items():
        if urlparse(url).hostname not in HOSTS or not url.startswith('https://'):
            raise ValueError('Invalid document host')
        pdf = key in ('indictment', 'affidavit')
        name = key + ('.pdf' if pdf else '.html')
        response = requests.get(url, timeout=22, allow_redirects=False)
        if response.status_code != 200:
            raise RuntimeError(f'{key} unavailable ({response.status_code})')
        data = response.content
        if len(data) > 26000000 or len(data) < 5000 or (pdf and not data.startswith(b'%PDF')):
            raise ValueError('Unexpected response for '+key)
        receipt = dict(url=url, final=response.url, file=name, sha256=digest(data),
                       fetched=datetime.now(timezone.utc).isoformat(timespec='seconds'))
        (CACHE/name).write_bytes(data)
        (CACHE/(key+'.json')).write_text(json.dumps(receipt,indent=2), encoding='utf-8')
        print(key, receipt['sha256'], flush=True)


def extract():
    import fitz
    from bs4 import BeautifulSoup
    documents, passages = {}, {}
    for key, url in urls().items():
        meta = json.loads((CACHE/(key+'.json')).read_bytes())
        data = (CACHE/meta['file']).read_bytes()
        if digest(data) != meta['sha256'] or meta['url'] != url or meta['final'] != url:
            raise ValueError('Changed source '+key)
        documents[key] = meta

        def add(code, locator, text):
            passages[code] = dict(source=key, locator=locator, text=' '.join(text.split()))

        if key in ('indictment','affidavit'):
            with fitz.open(stream=data, filetype='pdf') as pdf:
                def page(n):
                    return ' '.join(pdf[n-1].get_text().split())
                if key == 'indictment':
                    text = page(17)
                    add('I6', 'PDF p. 17 · Act 6', text[text.index('Overt Act No. 6:'):text.index('Overt Act No. 7:')])
                else:
                    text = page(60)
                    add('A144', 'PDF p. 60 · ¶144', text[text.index('144. In February'):text.index(' 9 None of')])
                    text = page(61)
                    for n in [145,146]:
                        add('A'+str(n), f'PDF p. 61 · ¶{n}', text[text.index(f'{n}. '):text.index(f'{n+1}. ')])
        else:
            soup = BeautifulSoup(data,'html.parser')
            paras = [' '.join(p.get_text(' ',strip=True).split()) for p in soup.select('p')]
            for i, start in enumerate({
                'fed': ['"To date, there is no evidence', 'The payment instructions in question'],
                'joint': ['The New York Fed and Bangladesh Bank continue', 'The New York Fed and Bangladesh Bank believe'],
                'civil': ['Upon discovery of the theft', 'At the time the stop payment requests']
            }[key], 1):
                para, = [p for p in paras if p.startswith(start)]
                add(key[0].upper()+str(i), '226 AD3d 66–67 · Stop requests '+str(i)
                    if key=='civil' else 'Statement · ¶'+str(i), para)
    if len(documents)!=5 or len(passages)!=10:
        raise ValueError('Incomplete evidence set')
    (CACHE/'index.json').write_text(json.dumps(dict(documents=documents, passages=passages),indent=2),encoding='utf-8')
    print('Passages', digest(json.dumps(passages,sort_keys=True).encode()))


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--fetch', action='store_true')
    if parser.parse_args().fetch:
        fetch()
    extract()
