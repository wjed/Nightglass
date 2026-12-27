"""Read-only check of V1.2 CSV, supplied publisher JSON, and Nightglass's extract."""
import csv
import hashlib
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
cache = root / '.cache'
meta = json.loads((cache / 'record.json').read_bytes())
assert meta['metadata']['doi'] == '10.5281/zenodo.11108195'
files = {f['key']: f for f in meta['files']}
csv_path = cache / 'EuRepoC_Global_Database_1.2.csv'
json_path = Path(sys.argv[1])
for name, path in [(csv_path.name, csv_path), ('eurepoc_global_database_1.2.json', json_path)]:
    raw = path.read_bytes()
    assert len(raw) == files[name]['size']
    assert 'md5:' + hashlib.md5(raw, usedforsecurity=False).hexdigest() == files[name]['checksum']
    print(name, files[name]['checksum'])

csv.field_size_limit(10_000_000)
rows = {}
with csv_path.open(encoding='utf-8-sig', newline='') as stream:
    reader = csv.reader(stream, strict=True)
    header = next(reader)
    assert len(header) == len(set(header)) == 83
    previous = reader.line_num
    for number, values in enumerate(reader, 2):
        assert len(values) == len(header), number
        row = dict(zip(header, values))
        key = row['ID']
        assert key.isascii() and key.isdigit() and int(key) not in rows
        rows[int(key)] = row
        if 204 <= number <= 206 or previous < 206 and reader.line_num >= 204:
            print(f'CSV logical row {number}, physical lines {previous+1}-{reader.line_num}, ID {key}')
        previous = reader.line_num
    print(reader.line_num, 'physical lines including header,', len(rows), 'data records')

def indexed(records, field):
    result = {}
    for r in records:
        key = r[field]
        assert type(key) is int and key not in result, key
        result[key] = r
    return result

publisher = indexed(json.loads(json_path.read_bytes()), 'ID')
app = indexed(json.loads((root / 'web/data/archive.json').read_bytes())['incidents'], 'id')
assert rows.keys() == publisher.keys() == app.keys() and len(rows) == 2889
differences = []
for key, row in rows.items():
    source, record = publisher[key], app[key]
    assert source['name'] == row['name'] == record['title'], key
    assert source['description'] == row['description'], key
    assert source['start_date'] == (row['start_date'] or None) == record['start'], key
    assert source['end_date'] == row['end_date'], key
    assert record['end'] == (None if row['end_date'] == 'Not available' else row['end_date']), key
    for field in ['sources_url', 'sources_attribution']:
        # Preserve order and duplicates for the publisher comparison.
        csv_refs = row[field].split('; ') if row[field] else ['Not available']
        if csv_refs != source[field]:
            differences.append((key, field))
            assert len(csv_refs) == 2 and source[field][:2] == csv_refs and len(source[field]) == 3
        clean = list(dict.fromkeys(x.strip() for x in csv_refs if x.strip() not in ('', 'Not available')))
        assert record['references'][field] == clean, (key, field)
    if key in (2, 11, 3158):
        pairs = {(r['receiver_country'], c) for r in source['receivers'] for c in r['receiver_category']}
        assert pairs == {(r['label'], r['category']) for r in record['receivers']}, key
assert differences == [(3431, 'sources_url')] and app[3431]['referenceNote']
missing = sum(r['start'] is None for r in app.values()), sum(r['end'] is None for r in app.values())
assert missing == (81, 1622)
print('IDs, names, descriptions, dates agree. Unknown starts / ends:', *missing)
print('Reference differences after aligning empty CSV fields with JSON "Not available":', differences)
print('JSON has one additional URL. Extract retains only the CSV references. No reference destinations accessed.')
