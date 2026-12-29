const iso=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
const dayDiff=(end,start)=>Math.round((Date.parse(end)-Date.parse(start))/86400000)
const dayAdd=(start,n)=>new Date(Date.parse(start)+n*86400000).toISOString().slice(0,10)
const datesOf=docs=>[...new Set(docs.map(d=>d.day))].sort()
function filings([cik,rows]){
  return rows.map(([day,kind,accession,items])=>({day,kind,accession,items,indexOnly:true,title:kind,
    url:'https://www.sec.gov/Archives/edgar/data/'+cik+'/'+accession.replaceAll('-','')+'/'+accession+'-index.html'}))
}
function snapshot(all,asof){
  if(!iso(asof))throw Error('date')
  const docs=all.filter(x=>x.day<=asof).sort((a,b)=>b.day.localeCompare(a.day))
  const note=docs.find(x=>x.closes?.NuCrypt)
  const release=docs.find(x=>x.kind==='news'&&x.title==='NuCrypt')
  const trade=docs.find(x=>x.rows&&x.title.startsWith('Roberts '))
  const firstSale=trade?.rows.find(r=>r.code==='S')?.date
  return {asof,docs,release,trade,note,firstSale,
    gap:note&&firstSale?dayDiff(firstSale,note.closes.NuCrypt):null,
    afterNews:firstSale&&release?dayDiff(firstSale,release.day):null}
}
function changes(form){
  const net=form.rows.reduce((n,row)=>n+row.delta,0)
  const sales=form.rows.reduce((n,row)=>n+(row.code==='S'?-row.delta:0),0)
  return {net,sales}
}
function audit(docs,strict){
  const forms=docs.filter(d=>d.rows)
  if(!forms.length)return []
  const rows=forms.flatMap(f=>{
    const obs=changes(f)
    return Object.entries(obs).flatMap(([metric,value])=>['total','zero'].map(method=>({
      method,metric,context:f.accession,id:[f.accession,metric,method].join('/'),
      value:method==='zero'?0:value,source:method==='zero'?'zero':f.url
    })))
  })
  const input={scope:'QUBT Table I · selected forms',contexts:forms.map(f=>f.accession),rows,
    when:[{left:'total',right:'zero',metric:'sales',op:'>'}],
    expect:[{left:'total',right:'zero',metric:'net',op:strict?'<':'<='}]}
  const report=investigate(input)
  return report.results.map((r,i)=>({row:forms[i],...changes(forms[i]),status:r.status,proof:r.certificate||null}))
}
function readEvents(text){
  const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(l=>l.trim())
  if(!lines.length||lines.length>4000)throw Error('size')
  const events=[]
  for(let i=0;i<lines.length;i++){
    const l=lines[i]
    const sep=l.includes('\t')?'\t':l.includes(',')?',':'，'
    const parts=l.split(sep).map(p=>p.trim().replace(/^"|"$/g,''))
    if(i===0&&/^(公开日期|披露日|日期|date|filed)$/i.test(parts[0]))continue
    const day=parts.shift()
    const url=parts.length>1&&/^https?:\/\//i.test(parts.at(-1))?parts.pop():''
    const title=parts.join(sep).trim()
    if(!iso(day)||!title||title.length>1200)throw Error(String(i+1))
    if(url){let parsed;try{parsed=new URL(url)}catch{throw Error(String(i+1))}
      if(parsed.username||parsed.password)throw Error(String(i+1))}
    events.push({day,kind:'event',title,url})
  }
  if(!events.length)throw Error('size')
  return events.sort((a,b)=>a.day.localeCompare(b.day))
}
