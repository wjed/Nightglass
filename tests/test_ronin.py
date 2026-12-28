"""Local Ronin evidence and response checks. No network or model requests."""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import ronin_ai as ai


class RoninTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.packet = ai.load_packet()

    def setUp(self):
        self.data = dict(case='ronin', kind='ask', include=False, question='What was seized?')
        self.rows, _ = ai.prepare(self.packet, self.data)
        self.reply = dict(points=[], gap='No receipt here.', followUp='Review the receipt.')

    def test_inputs(self):
        ai.parse(self.data)
        for invalid in [dict(key='secret'), dict(include=1), dict(question=' '),
                        dict(case='other'), dict(kind='audit'), dict(question='x'*421)]:
            with self.assertRaises(ai.CaseError):
                ai.parse({**self.data, **invalid})

    def test_selection(self):
        for include in [False, True]:
            rows, prompt = ai.prepare(self.packet, dict(self.data, include=include))
            payload = json.loads(prompt.splitlines()[-1])
            self.assertEqual(len(rows), 11 + int(include))
            self.assertEqual(set(payload['evidence']), set(rows))
            self.assertEqual('oslo' in rows, include)
            self.assertEqual(self.packet['rows']['oslo'] in prompt, include)
            self.assertIn('norway', rows)

    def test_abstention_and_rejection(self):
        self.assertEqual(ai.check(self.reply, self.data, self.rows)['points'], [])
        for key, quote in [('oslo', self.packet['rows']['oslo'][:70]),
                           ('norway', 'This is a fabricated citation.')]:
            self.reply['points'] = [dict(ref=key, extract=quote, claim='Test claim')]
            with self.assertRaises(ai.CaseError):
                ai.check(self.reply, self.data, self.rows)
        self.reply['points'] = []
        with self.assertRaises(ai.CaseError):
            ai.check(self.reply, dict(self.data, kind='audit', question=''), self.rows)

    def test_public_runs_match_selections(self):
        runs = json.loads((ROOT/'web'/'ronin-runs.json').read_bytes())
        for name, kind, include in [('prior','audit',False), ('updated','audit',True), ('brief','brief',True)]:
            run = runs[name]
            self.assertTrue(run['recorded'])
            self.assertEqual((run['kind'], run['include']), (kind, include))
            rows, _ = ai.prepare(self.packet, dict(self.data, include=include))
            self.assertEqual(set(run['passages']), set(rows))
            self.assertFalse({'context', 'documents'} & run.keys())
            refs = set()
            for point in run['points']:
                self.assertNotIn('extract', point)
                ref = point['ref']
                refs.add(ref)
                self.assertIn(ref, rows)
                self.assertEqual(point['source'], ai.ALIASES.get(ref, ref))
            self.assertTrue({'norway', 'doj', 'dutch'} <= refs)
            self.assertEqual('oslo' in refs, include)


if __name__ == '__main__':
    unittest.main()
