"""Local checks using cached originals. No model or external HTTP requests."""
import http.client
import json
import re
import sys
import threading
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import case_ai as ai
import serve

ASK = dict(kind='ask',question='What did the Fed state?',lead='holds',include=False)


def response():
    return dict(points=[dict(claim='The Fed reported authentication.',ref='F2',
                             extract='fully authenticated by the SWIFT messaging system',place='US')],
                gap='Authorization is unresolved.',followUp='')


class Evidence(unittest.TestCase):
    def setUp(self):
        self.reader = ai.Reader()

    def test_scope(self):
        for include,lead,n in [(False,'holds',7),(True,'holds',10),(False,'recovery',5),(True,'recovery',8)]:
            rows = ai.select(self.reader.index,include,lead)
            self.assertEqual(len(rows),n)
            self.assertEqual('A144' in rows,include)
            self.assertEqual('C1' in rows,lead=='holds')
            self.assertEqual('was stopped by the recipient bank' in ai.prompt(ASK,rows),include)
            self.assertEqual('waited over six hours' in ai.prompt(ASK,rows),lead=='holds')

    def test_authenticity(self):
        rows = ai.select(self.reader.index,False,'holds')
        for change in [dict(ref='A144'),dict(extract='words never in this filing'),dict(place='other'),
                       dict(claim='The loss was $555M.'),dict(claim='<img onerror>')]:
            reply=response()
            reply['points'][0].update(change)
            with self.assertRaises(ai.CaseError):
                ai.validate(reply,ASK,rows)
        for invalid in [None,dict(points=['bad']),dict(points=[]),dict(points=[{}])]:
            with self.assertRaises(ai.CaseError):
                ai.validate(invalid,ASK,rows)
        abstain=dict(points=[],gap='Outside the selected material.',followUp='')
        self.assertFalse(ai.validate(abstain,ASK,rows)['points'])
        with self.assertRaises(ai.CaseError):
            ai.validate(abstain,dict(ASK,kind='brief'),rows)

    def test_limits_and_fields(self):
        with patch.object(ai,'run_codex',return_value=response()) as call:
            for change in [dict(note='local'),dict(question='X'*421),dict(kind='send'),dict(lead='unknown'),
                           dict(include=1),dict(question=' '),dict(key='private')]:
                with self.assertRaises(ai.CaseError):
                    self.reader.ask(dict(ASK,**change))
            with self.reader.lock, self.assertRaises(ai.CaseError):
                self.reader.ask(ASK)
            call.assert_not_called()
            for i in range(6):
                self.reader.ask(ASK)
            with self.assertRaises(ai.CaseError):
                self.reader.ask(ASK)
            self.assertEqual(call.call_count,6)

    def test_local_server(self):
        with serve.bind(0) as server, patch.object(ai,'run_codex',return_value=response()) as call:
            server.live = self.reader
            server.token = 'local-test-only'
            thread = threading.Thread(target=server.serve_forever,daemon=True)
            thread.start()
            try:
                host = f'127.0.0.1:{server.server_port}'
                def req(method='GET',path='/',headers=None,body=None):
                    conn=http.client.HTTPConnection(host,timeout=4)
                    conn.request(method,path,body,headers or {})
                    r=conn.getresponse()
                    answer=r.status,r.read()
                    conn.close()
                    return answer
                status,html=req()
                self.assertEqual(status,200)
                self.assertIn(b'nightglass-session',html)
                self.assertEqual(req(path='/../.cache/bank-documents/index.json')[0],404)
                self.assertEqual(req(headers={'Host':'other.invalid'})[0],403)
                headers={'Origin':'http://'+host,'Content-Type':'application/json','X-Nightglass':server.token}
                for k,v in [('Origin','https://wjed.github.io'),('Host','host.invalid'),
                            ('X-Nightglass',''),('Content-Type','text/plain'),('Sec-Fetch-Site','cross-site')]:
                    self.assertEqual(req('POST','/api/case',{**headers,k:v},json.dumps(ASK))[0],403)
                self.assertEqual(req('POST','/api/case',headers,'X'*4200)[0],400)
                call.assert_not_called()
                status,raw=req('POST','/api/case',headers,json.dumps(ASK))
                self.assertEqual(status,200)
                reply=json.loads(raw)
                self.assertNotIn('affidavit',reply['documents'])
                self.assertIn(reply['points'][0]['extract'],reply['context']['F2'])
                call.assert_called_once()
                server.live=None
                self.assertNotIn(b'nightglass-session',req()[1])
                self.assertEqual(req('POST','/api/case',headers,json.dumps(ASK))[0],404)
            finally:
                server.shutdown()


if __name__=='__main__':
    unittest.main()
