"""Verify the receiver rows against the pinned V1.2 CSV without using the importer."""
import csv
import json
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parents[1]
with (root / '.cache/EuRepoC_Receiver_Dataset_1.2.csv').open(encoding='utf-8-sig', newline='') as stream:
    expected = Counter((r['id'], int(r['incident_id']), r['country'], r['category'])
                       for r in csv.DictReader(stream, strict=True))
assert sum(expected.values()) == len({row[0] for row in expected}) == 11183

archive = json.loads((root / 'web/data/archive.json').read_bytes())
actual = Counter()
for incident in archive['incidents']:
    for row in incident['receivers']:
        assert isinstance(row['sourceIds'], list) and row['sourceIds']
        for source_id in row['sourceIds']:
            actual[source_id, incident['id'], row['label'] or '', row['category'] or ''] += 1
assert actual == expected, ((expected - actual).most_common(3), (actual - expected).most_common(3))

def pairs(incident_id):
    return Counter((country, category) for _, key, country, category in actual.elements()
                   if key == incident_id)

state = 'State institutions / political system'
critical = 'Critical infrastructure'
assert pairs(11) == Counter({(country, category): n
                             for country in ('United States', 'United Kingdom')
                             for category, n in [(state, 2), (critical, 1)]})
assert pairs(3158) == Counter({('Canada', critical): 1, ('United States', state): 1})
print('All 11,183 receiver IDs and rows match the CSV, including #11 repeats and #3158 pairings.')
