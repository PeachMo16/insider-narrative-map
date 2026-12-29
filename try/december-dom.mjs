// Optional, offline interaction checks. Run with jsdom installed or JSDOM_MODULE set.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {JSDOM,VirtualConsole}=await import(process.env.JSDOM_MODULE||'jsdom')
const page=readFileSync(new URL('./index.html',import.meta.url),'utf8')
const errors=[]
function open(suffix){
  const vc=new VirtualConsole()
  vc.on('jsdomError',e=>errors.push(e))
  let clipboard,download
  const {window:w}=new JSDOM(page,{url:new URL(suffix,'https://example.invalid/try/insider/index.html').href,virtualConsole:vc,runScripts:'dangerously',beforeParse(w){
    w.navigator.clipboard={writeText:async url=>{clipboard=url}}
    w.Blob=Blob
    w.URL.createObjectURL=b=>{download=b;return 'blob:offline'}
    w.URL.revokeObjectURL=()=>{}
    w.HTMLAnchorElement.prototype.click=function(){assert(this.download)}
    w.fetch=()=>{throw new Error('Unexpected network call')}
  }})
  const id=s=>w.document.getElementById(s)
  return {id,click:s=>id(s).click(),clipboard:()=>clipboard,download:async()=>JSON.parse(await download.text()),
    change:(s,v)=>{id(s).value=v;id(s).dispatchEvent(new w.Event('change'))},close:()=>w.close()}
}
for(const lang of ['zh','en']){
  const p=open('?lang='+lang+'#december')
  const {id,click,change}=p
  const checkStart=()=>{
    assert.equal(id('which').value,'december')
    assert.equal(id('cut').value,'2026-12-07')
    assert.equal(id('links').querySelectorAll('a').length,1)
    assert.match(id('links').querySelector('a').href,/quantumcomputinginc\.com/)
    for(const key of ['story','list','saved','scope','notice'])assert.doesNotMatch(id(key).outerHTML,/8-K|sec\.gov|2026-12-08|127473/)
  }
  checkStart()
  assert.match(id('title').textContent,lang==='zh'?/申报日/:/filing date/)
  click('next')
  assert.equal(id('cut').value,'2026-12-08')
  assert.equal(id('links').querySelectorAll('a').length,3)
  assert.match(id('facts').textContent,/7\.01/)
  assert.match(id('links').lastElementChild.lastElementChild.innerHTML,/0001213900-26-127473-index.htm/)
  click('download')
  const both=await p.download()
  assert.equal(both.records.length,2)
  assert.equal(both.records[0].day,'2026-12-08')
  click('copy')
  const url=new URL(p.clipboard())
  assert.equal(url.hash,'#december')
  assert.equal(url.searchParams.get('lang'),lang)
  const shared=open(url.href)
  assert.equal(shared.id('cut').value,'2026-12-08')
  assert.equal(shared.id('which').value,'december')
  shared.close()
  click('prev')
  checkStart()
  click('lang')
  checkStart()
  click('download')
  const first=await p.download()
  assert.equal(first.records.length,1)
  assert.doesNotMatch(JSON.stringify(first),/8-K|sec\.gov|2026-12-08|127473/)
  change('cut','2026-12-06')
  assert.equal(id('list').childElementCount,0)
  assert.equal(id('links').childElementCount,0)
  click('next')
  checkStart()
  change('which','case')
  assert.equal(id('cut').value,'2026-03-10')
  click('next')
  assert.equal(id('cut').value,'2026-03-11')
  assert.match(id('links').textContent,/Form 4/)
  change('which','december')
  checkStart()
  p.close()
  console.log(lang,'December replay and return to the March case passed')
}
assert.deepEqual(errors,[])
