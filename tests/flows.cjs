// With the local server running, execute "node tests/flows.cjs".
// The browser helper uses a fresh temporary profile. No external links are opened.
const assert = require('node:assert/strict');
const { session } = require('./browser.cjs');
const report = require('../web/data/ic3.json');

// Route counts include either endpoint. Complaint counts are country aggregates.
const regionalTotals = [
  ['North America', 13, 2, '9,133'],
  ['South America', 7, 2, '4,908'],
  ['Europe', 14, 6, '12,604'],
  ['Africa', 8, 2, '2,751'],
  ['Asia', 19, 7, '18,957'],
  ['Oceania', 5, 1, '2,069'],
  ['Global', 42, 20, '50,422']
];

session(async ({ page, wait }) => {
  const text = selector => page.$eval(selector, e => e.innerText.trim());
  const click = selector => page.click(selector);
  const visible = selector => page.$eval(selector, e => !!e.getClientRects().length);
  const attr = (selector, key) => page.$eval(selector, (e, k) => e.getAttribute(k), key);
  const legend = () => page.$$eval('#legend b', els => els.map(e => +e.innerText));
  const region = async name => {
    await click('#regionButton');
    await click('#regions [data-value="' + name + '"]');
    assert.equal(await text('#regionLabel'), name === 'Global' ? 'Global view' : name);
  };
  const checkRows = async (count, complaints) => {
    assert.equal(await text('#metric'), complaints ?? String(count));
    assert.equal(await text('#logCount'), String(count));
    assert.equal(await page.$$eval(complaints ? '.report-row' : '.event-row', es => es.length), count);
  };
  const press = key => page.keyboard.press(key);
  const seekEnd = async () => {
    await page.focus('#scrub');
    await press('End');
    assert.equal(await text('#time'), '15:00:00');
  };

  assert.match(await text('#status'), /simulated/i);
  await checkRows(42);
  assert.deepEqual(await legend(), [11, 10, 12, 9]);
  const times = await page.$$eval('#rows time', els => els.map(e => e.dateTime));
  assert.equal(times[0], '2026-06-18T14:59:12Z');
  assert.equal(times[41], '2026-06-18T14:00:00Z');
  assert.deepEqual(times, [...times].sort().reverse());
  await click('.event-row');
  assert.match(await text('#detail'), /SIMULATED.*SIM-042/i);
  assert.match(await text('#detail'), /14:59:12 UTC/);
  assert.match(await text('#detail'), /Amsterdam.*Washington/s);
  assert.match(await text('#detail'), /Attribution\s*None/);
  await click('#detailSource');
  assert.equal(await visible('#reader'), true);
  assert.match(await text('#sourceText'), /50,422/);
  assert.match(await text('#sourceText'), /duplicate/i);
  assert.match(await text('#sourceText'), /invented|fictional/i);
  assert.equal(await attr('#sourceText a[href*="ic3.gov"]', 'href'), report.url);
  await click('#sourceText summary');
  assert.ok((await text('#sourceText')).includes(report.retrievedAt));
  assert.ok((await text('#sourceText')).includes(report.sha256));
  await press('Escape');
  assert.equal(await visible('#reader'), false);
  await click('#back');
  console.log('Full exercise, event detail, dates and source receipts passed.');

  for (const [name, n] of regionalTotals) {
    await region(name);
    await checkRows(n);
  }
  for (const [type, count] of [['ddos',11], ['phishing',12], ['access',9], ['malware',10]]) {
    const button = '#legend [data-type="' + type + '"]';
    await click(button);
    await checkRows(count);
    await click(button);
    await checkRows(42);
  }
  await click('#filter');
  await page.type('#query', 'ToKyO');
  await checkRows(4);
  await click('#priorities [data-value="High"]');
  await checkRows(2);
  await click('#legend [data-type="malware"]');
  await checkRows(1);
  assert.match(await text('.event-row'), /Tokyo.*Seattle/s);
  await page.type('#query', 'missing');
  await checkRows(0);
  await click('#clear');
  await checkRows(42);
  console.log('All regions, type selection, search, priority and reset passed.');

  await click('#ic3Tab');
  assert.match(await text('#status'), /IC3/i);
  for (const id of ['#timeline', '#filters', '#addEvent']) assert.equal(await visible(id), false);
  const displayed = await page.$$eval('.report-row', rows => rows.map(row => [
    row.querySelector('b').innerText, Number(row.querySelector('strong').innerText.replaceAll(',', ''))
  ]));
  assert.deepEqual(displayed, report.countries.map(c => [c.name, c.count]));
  assert.equal(displayed.reduce((s, [, n]) => s + n, 0), 50422);
  for (const [name, , n, complaints] of regionalTotals) {
    await region(name);
    await checkRows(n, complaints);
  }
  await click('.report-row');
  assert.match(await text('#detail'), /Canada.*7,479.*2025/s);
  assert.match(await text('#detail'), /duplicate/i);
  assert.equal(await attr('#detail a', 'href'), report.url);
  await click('#simTab');
  assert.equal(await visible('#detail'), false);
  await checkRows(42);
  console.log('Separate IC3 mode, country details, all 20 counts and regional totals passed.');

  await click('#rate');
  await click('#speeds [data-value="120"]');
  assert.match(await text('#rate'), /120/);
  await click('#play');
  await page.waitForFunction(() => document.querySelector('#scrub').valueAsNumber >= 85, {timeout: 7000});
  await click('#play');
  const paused = await text('#time');
  assert.match(paused, /^14:/);
  await wait(250);
  assert.equal(await text('#time'), paused);
  await checkRows(times.filter(t => t.slice(11, 19) <= paused).length);
  await click('#restart');
  assert.equal(await text('#time'), '14:00:00');
  await checkRows(1);
  await page.focus('#scrub');
  await press('PageUp');
  assert.equal(await text('#time'), '14:06:00');
  await checkRows(5);
  await seekEnd();
  await checkRows(42);
  console.log('Replay speed, auto-restart, pause and keyboard timeline passed.');

  await click('#addEvent');
  await page.select('#from', 'Sydney');
  await page.select('#to', 'Sydney');
  await click('#newEvent [type=submit]');
  assert.match(await text('#error'), /different cities/i);
  await page.select('#to', 'London');
  await page.select('#newType', 'access');
  await page.select('#newPriority', 'High');
  await page.$eval('#newTime', e => { e.value = '14:58:59'; });
  await click('#newEvent [type=submit]');
  assert.match(await text('#detail'), /SIMULATED.*LOCAL-1/s);
  assert.match(await text('#detail'), /Sydney.*London.*14:58:59 UTC.*High/s);
  await click('#back');
  await checkRows(43);
  await click('#ic3Tab');
  await checkRows(20, '50,422');
  await click('#simTab');
  await checkRows(43);
  await click('#filter');
  await page.type('#query', 'local-1');
  await checkRows(1);
  await click('.event-row');
  await click('#removeEvent');
  await checkRows(0);
  await click('#clear');
  await checkRows(42);
  console.log('Session event validation, creation, source isolation and removal passed.');

  // Scrub across two other event types while the matching row count stays the same.
  await click('#restart');
  await click('#legend [data-type="phishing"]');
  const box = await page.$eval('#scrub', e => e.getBoundingClientRect().toJSON());
  await page.mouse.click(box.x + box.width * .055, box.y + box.height / 2);
  await checkRows(1);
  assert.deepEqual(await legend(), [1, 1, 1, 0]);
  console.log('Filtered timeline and legend counts passed.');
}).catch(e => {
  console.error(e);
  process.exitCode = 1;
});
