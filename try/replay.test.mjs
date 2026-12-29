import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const read=n=>fs.readFileSync(new URL(n,import.meta.url),'utf8')
const data=JSON.parse(read('index.html').match(/const db=(\{.*\})\n/)[1])
const {snapshot,datesOf,dayAdd,audit,readEvents,filings}=vm.runInNewContext(read('check.js')+'\n'+read('logic.js')+'\n;({snapshot,datesOf,dayAdd,audit,readEvents,filings})',{URL})
const last=datesOf(data.docs).at(-1)
test('Show only what survives physically removing all later records',()=>{
  let days=0
  for(let date='2025-03-24'; date<=last; date=dayAdd(date,1)){
    const target=snapshot(data.docs,date)
    const cutoff=snapshot(data.docs.filter(row=>row.day<=date),date)
    assert.deepEqual(target,cutoff)
    if(date<'2026-03-11')assert.equal(target.trade,undefined)
    if(date<'2026-05-11')assert.ok(!JSON.stringify(target.docs).includes('2026-03-04'))
    days++
  }
  console.log('Daily cutoffs:',days)
})
test('March 10, March 11 and May 11 answer different questions',()=>{
 const states=['2026-03-10','2026-03-11','2026-05-11'].map(d=>snapshot(data.docs,d))
 assert.deepEqual(states.map(s=>s.docs.length),[16,17,18])
 assert.deepEqual(states.map(s=>s.gap),[null,null,6])
 assert.deepEqual(states.map(s=>s.afterNews),[null,5,5])
})
test('12 reconciled filings yield 6 or 3 counterexamples',()=>{
 const a=audit(snapshot(data.docs,last).docs,true)
 assert.equal(a.length,12)
 assert.equal(a.filter(x=>x.proof).length,6)
 assert.equal(a[0].sales,78262);assert.equal(a[0].net,321738)
 assert.equal(audit(data.docs,false).filter(x=>x.proof).length,3)
})
test('Same-day records, date validation and URL parsing',()=>{
 assert.throws(()=>readEvents('2025-02-29,missing'))
 const a=readEvents('日期,事件\n2026-03-11,1\n2026-03-11,2,https://example.org/\n2026-03-15,3')
 assert.equal(snapshot(a,'2026-03-11').docs.length,2)
 assert.equal(datesOf(a).length,2)
 assert.equal(a[1].url,'https://example.org/')
 for(const idx of Object.values(data.indexes)){
   assert(filings(idx).every(x=>/sec\.gov\/Archives/.test(x.url)))
 }
})
test('Quantify retrospective leakage in the selected sample',()=>{
 const forms=data.docs.filter(d=>d.rows)
 const sales=forms.flatMap(d=>d.rows.filter(r=>r.code==='S').map(r=>({filed:d.day,trade:r.date})))
 assert.equal(sales.length,20)
 const hidden=sales.filter(r=>r.filed>r.trade).length
 console.log('Sale rows filed after the trade',hidden,'of',sales.length)
 assert.equal(hidden,16)
})
