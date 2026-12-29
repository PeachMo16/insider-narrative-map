// Exercise the pure archive filter embedded in the shipped file. No DOM packages required.
import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const html=readFileSync(new URL('../docs/timeline.html',import.meta.url),'utf8');
const data=JSON.parse(html.match(/id="payload">(.+)<\/script>/)[1]);
const filter=html.slice(html.indexOf('function evidenceAt('),html.indexOf('function describe('));
const archive=vm.runInNewContext(filter+'\nevidenceAt',{data});
const iso=timestamp=>new Date(timestamp).toISOString().slice(0,10);
const before=date=>iso(Date.parse(date)-86400000);

test('all public dates have a hard boundary, in either direction',()=>{
  const entries=archive('2026-11-09');
  assert.equal(new Set(entries.map(r=>r.url)).size,22);
  assert.equal(entries.filter(r=>r.type==='form').length,12);
  for (const r of entries) {
    assert.ok(archive(r.when).some(d=>r.url===d.url));
    assert.ok(!archive(before(r.when)).some(d=>r.url===d.url));
  }
  for(let ms=Date.parse('2025-03-24');ms<=Date.parse('2026-11-09');ms+=86400000) {
    const now=iso(ms);
    const visible=archive(now);
    assert.equal(visible.length,entries.filter(r=>r.when<=now).length);
    for(const r of visible) {
      assert.ok(r.when<=now);
      assert.ok(!r.rows||r.rows.every(item=>item.date<=r.when));
      assert.ok(!r.closed||r.closed<=r.when);
      assert.ok(!r.dates||r.dates.every(item=>item.closed<=r.when));
    }
  }
});

test('announcement, sale and the evidence for a closing date arrive separately',()=>{
  const snapshot=date=>JSON.stringify(archive(date));
  assert.doesNotMatch(snapshot('2026-03-04'),/NuCrypt/);
  assert.match(snapshot('2026-03-05'),/NuCrypt/);
  assert.doesNotMatch(snapshot('2026-03-10'),/Roberts|2026-03-04|026432/);
  assert.match(snapshot('2026-03-11'),/Roberts/);
  assert.doesNotMatch(snapshot('2026-05-10'),/2026-03-04|10-Q|NHanced/);
  assert.match(snapshot('2026-05-11'),/2026-03-04/);
  assert.doesNotMatch(snapshot('2026-06-22'),/NHanced/);
  assert.match(snapshot('2026-06-23'),/2026-06-22/);
  assert.doesNotMatch(snapshot('2026-08-09'),/Q2/);
  assert.match(snapshot('2026-08-10'),/Q2/);
  assert.doesNotMatch(snapshot('2026-11-08'),/Q3|8\.8"/);
  assert.match(snapshot('2026-11-09'),/Q3/);
});
