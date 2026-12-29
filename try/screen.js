const $=id=>document.getElementById(id),text=(id,v)=>$(id).textContent=v
const query=new URLSearchParams(location.search)
let en=query.get('lang')==='en'
const t=(cn,english)=>en?english:cn,lang=()=>t('zh','en')
const selected=query.get('ticker')?.toUpperCase()
const focusForm=query.get('form')
let source=(selected && Object.hasOwn(db.indexes,selected) && (selected!=='QUBT'||query.get('view')==='index'||(focusForm&&!db.docs.some(d=>d.accession===focusForm))))?selected:'case'
if(location.hash==='#december')source='december'
let own=[], remote=[], remoteTicker='', cutoff='', all=[], days=[], visible, verdict='', pageSize=15
let strict=query.get('claim')!=='nonincrease',active=query.get('form')||''
const mk=(tag,value='',cls='')=>{const e=document.createElement(tag);e.textContent=value;e.className=cls;return e}
function link(label,url){
  if(!url)return mk('span',label)
  const a=mk('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a
}
const format=n=>n.toLocaleString('en-US',{signDisplay:'exceptZero'}).replace('-','−')
const nfmt=n=>n.toLocaleString('en-US')
const name=()=>source==='case'||source==='december'?'QUBT':source==='own'?t('我的时间表','My timeline'):source==='remote'?remoteTicker:source
function setup(){
  document.documentElement.lang=lang()
  const labels={back:['四个项目','All projects'],lang:['English','中文'],prev:['← 上一次','← Previous'],next:['下一次公开 →','Next disclosure →'],
    openImport:['用自己的时间表','Use my timeline'],pasteTitle:['粘贴时间表','Paste your timeline'],
    format:['每行填公开日期、事件和可选的原文链接，列之间用制表符或逗号。','One row per event. Paste the public date, event and optional source link, separated by tabs or commas.'],
    use:['回放','Replay'],sample:['填入示例','Fill example'],lookup:['查 SEC 目录','Find SEC filings'],more:['再看 15 份','Show 15 more'],
    cross:['有卖出，表里的普通股就少了吗？','Does a sale always mean fewer shares?'],
    strict:['一定减少','Always lower'],tie:['不会增加','Never higher'],
    note:['仅合计每份表一的普通股变动。期权和动机不在这里判断。','Net changes in common shares in Table I only. Options and motives are outside this check.'],
    record:['留下当时的判断','Keep a prediction'],prompt:['后面的文件会证实什么？','What will a later filing confirm?'],
    save:['记在这天','Save for this date'],copy:['复制这一刻的链接','Copy replay link'],download:['导出当天证据','Export as-of evidence'],
    archive:['复核三处日期更正 ↗','Review three corrections ↗'],watch:['追踪新文件','Watch filings'],uncle:['去 Uncle Watch 对账','Compare balances in Uncle Watch']}
  for(const [id,pair] of Object.entries(labels))text(id,t(...pair))
  for(const [id,a,b] of [['cut','截至日期','As of'],['range','按日回放','Replay date'],['which','选择资料','Source']])$(id).ariaLabel=t(a,b)
  $('paste').placeholder=example()
  $('back').href='../index.html?lang='+lang()
  $('online').hidden=!/^https?:$/.test(location.protocol)||!['localhost','127.0.0.1'].includes(location.hostname)
  const choices=[['case',t('QUBT · 收购与卖出','QUBT · Deal and sale')],['december',t('QUBT · 十二月消息','QUBT · December news')],...Object.keys(db.indexes).map(s=>[s,s+t(' · 申报目录',' · Filing index')])]
  if(own.length)choices.push(['own',t('我的时间表','My timeline')])
  if(remote.length)choices.push(['remote',remoteTicker+' · SEC'])
  $('which').replaceChildren(...choices.map(([id,label])=>new Option(label,id)))
  $('which').value=source
}
function select(key,at){
  source=key
  all=key==='case'?db.docs:key==='december'?db.december:key==='own'?own:key==='remote'?remote:filings(db.indexes[key])
  days=datesOf(all)
  setup()
  if(cutoff)active=''
  cutoff=''
  const initial=iso(at)?at:key==='case'?'2026-03-10':key==='own'||key==='december'?days[0]:days.at(-1)
  $('range').max=dayDiff(days.at(-1),days[0])
  $('range').disabled=days.length<2
  $('importer').hidden=true
  $('challenge').open=false;$('papers').open=false
  text('notice','');text('memory','')
  replay(initial)
}
const formName=kind=>/^[345](?:\/A)?$/.test(kind)?'Form '+kind:kind
function titleOf(d){
  if(d.kind==='event')return d.title
  if(d.kind==='release')return d.title+t(' · 公司新闻稿',' · Company release')
  if(d.indexOnly)return formName(d.kind)+(d.items?' · '+d.items:'')+' · '+d.accession
  if(d.rows)return d.title+' · Form 4'
  if(d.kind==='deal')return d.title+t(' 收购协议公开',' · Agreement announced')
  if(d.kind==='news')return d.title+t(' 宣布完成收购',' · Completion announced')
  if(d.kind==='8-K')return d.title+' · 8-K'
  return d.title+' · 10-Q'
}
function bodyOf(d){
  if(!d||d.indexOnly||d.kind==='event')return ''
  if(d.kind==='release')return t('QCi 宣布与 PacSci 达成协议。','QCi announced an agreement with PacSci.')
  if(d.periodOfReport)return t('事件日 ','Event date ')+d.periodOfReport+t(' · 申报日 ',' · Filed ')+d.day
  if(d.rows){
    const {sales,net}=changes(d)
    return t('卖出 '+nfmt(sales)+' 股，表一净变化 '+format(net)+' 股。','Sold '+nfmt(sales)+' shares. Table I net change '+format(net)+'.')
  }
  if(d.closes)return t('当季收购业务收入 ','Revenue from acquisitions this quarter ')+'$'+d.fromDeals+'M / $'+d.total+'M'+Object.entries(d.closes).map(([n,v])=>' · '+n+t(' 交割日 ',' closed ')+v).join('')
  if(d.closed)return t('交割日 ','Closed ')+d.closed
  return d.kind==='8-K'||d.kind==='news'?t('这份文件没有给出交割日。','No closing date in this document.'):''
}
// Build a disclosure trail only from the documents present in this snapshot.
// Each point is a public date, never the date of an underlying transaction.
const shortDate=(day,month='long')=>new Intl.DateTimeFormat(t('zh-CN','en-US'),{month,day:'numeric',timeZone:'UTC'}).format(new Date(day))
function sourceTrail(s,advanced){
  const {release,trade,note}=s
  const filing=s.docs.find(d=>d.title==='NuCrypt'&&d.kind==='8-K'&&d.day===release.day)
  const points=[[release,[[t('公告','Release'),release]]]]
  if(filing)points[0][1].push(['8-K',filing])
  if(trade)points.push([trade,[['Form 4',trade]]])
  if(note)points.push([note,[[t('季报附注 3','Note 3'),note]]])
  drawTrail(points,advanced)
}
function drawTrail(points,advanced){
  const strip=mk('ol','',advanced?'trail advance':'trail')
  if(source==='december')strip.classList.add('two-days')
  strip.setAttribute('aria-label',t('按公开日期查看原文','Sources by disclosure date'))
  for(const [doc,refs] of points){
    const step=mk('li'), stamp=mk('time',shortDate(doc.day,'short'))
    stamp.dateTime=doc.day
    stamp.setAttribute('aria-label',doc.day)
    if(doc===points.at(-1)[0])step.setAttribute('aria-current','step')
    const sources=mk('div')
    for(const [label,item] of refs)sources.append(link(label,item.url))
    step.append(stamp,sources)
    strip.append(step)
  }
  $('links').replaceChildren(strip)
}
function narrative(s,advanced=false){
  const {release,trade,note,afterNews,gap,firstSale}=s
  const newest=s.docs.find(d=>d.accession===focusForm&&d.day===s.docs[0]?.day)||s.docs[0],featured=source==='case'&&release&&(!note||newest===note)
  const refs=[]
  let title='',body='',label=''
  const december=source==='december'&&Boolean(newest)
  if(december){
    label='QUBT  /  PACSCI'
    if(newest.kind==='release'){
      title=t('只看新闻稿，能知道申报日吗？','Can a press release tell you the filing date?')
      body=t('12 月 7 日，QCi 宣布与 PacSci 达成协议。点「下一次公开」核对申报日。','On December 7, QCi announced an agreement with PacSci. Select “Next disclosure” to check the filing date.')
    }else{
      title=t('消息比申报早一天。','The news came a day before the filing.')
      body=t('8-K 封面的 12 月 7 日是事件日。SEC 列出的申报日是 12 月 8 日。第 7.01 项引用了前一天的新闻稿。','The 8-K cover gives December 7 as the event date. The SEC lists December 8 as the filing date. Item 7.01 cites the previous day’s release.')
    }
  }else if(featured){
    if(note){
      title=t('从交割到首次卖出，隔了 '+gap+' 天。',gap+' days from closing to the first sale.')
      const close=shortDate(note.closes.NuCrypt), sale=shortDate(firstSale)
      body=t('季报附注 3 确认，交割日是 '+close+'。这份申报中最早的卖出在 '+sale+'。相隔 '+afterNews+' 天的是公告和卖出。','Note 3 puts the closing on '+close+'. The first sale in this filing was on '+sale+'. The '+afterNews+'-day gap runs from the announcement.')
    }else if(trade){
      title=t('交割到首次卖出，隔了几天？','How long from closing to the first sale?')
      const filed=shortDate(trade.day),sale=shortDate(firstSale),news=shortDate(release.day)
      body=t(filed+' 公开的 Form 4 显示，Roberts 在 '+sale+' 卖出了股票。公司在 '+news+' 宣布已完成收购。','The '+filed+' Form 4 reveals Roberts’ '+sale+' sale. The company announced completion on '+news+'.')
    }else{
      title=t('公司说收购完成了。哪天交割的？','The deal is done. When did it close?')
      body=t('3 月 5 日，QCi 宣布已完成收购 NuCrypt。公告和当天的 8-K 都没写交割日。','On March 5, QCi announced it had acquired NuCrypt. Neither the release nor the 8-K specifies the closing date.')
      if(s.asof==='2026-03-10'){
        title=t('3 月 10 日，尚未见新的卖出申报。','March 10. No new sale disclosed yet.')
        body=t('最新消息停在 3 月 5 日。QCi 宣布已完成对 NuCrypt 的收购。','The latest records here are from March 5, when QCi announced it had acquired NuCrypt.')
      }
    }
    label='QUBT  /  NUCRYPT'
  }else if(newest){
    label=name()+'  /  '+newest.day
    title=newest.indexOnly?formName(newest.kind)+t(' 已公开',' was filed'):titleOf(newest)
    body=newest.indexOnly?[newest.accession,newest.items].filter(Boolean).join('  ·  '):bodyOf(newest)
    if(newest.url)refs.push([t('原文','Source'),newest.url])
  }else{
    title=t('这天还没有可看的记录','No records by this date')
    body=t('前进到首份公开资料。','Advance to the first record.')
  }
  text('kicker',label);text('title',title);text('facts',body)
  if(december)drawTrail([...s.docs].reverse().map(d=>[d,d.kind==='release'
    ?[[t('新闻稿','Release'),d]]
    :[['8-K',d],[t('SEC 日期','SEC dates'),{url:d.indexUrl}]]]),advanced)
  else if(featured)sourceTrail(s,advanced)
  else $('links').replaceChildren(...refs.map(a=>link(...a)))
  $('vote').replaceChildren();text('answer','')
  if(newest&&!featured){
    const others=s.docs.filter(d=>d.day===newest.day&&d!==newest)
    if(others.length){
      const b=mk('button',t('同日另有 '+others.length+' 条 ↓',others.length+' more that day ↓'),'flat')
      b.onclick=()=>{pageSize=Math.max(pageSize,others.length+1);showPapers();$('papers').open=true;$('papers').scrollIntoView()}
      $('vote').append(b)
      if(source==='own'&&others.length<=4)for(const r of others)$('links').append(link(r.title,r.url))
    }
  }
  if(trade&&release&&!note){
    for(const [id,label] of [['five',t('5 天','5 days')],['wait',t('当时还不知道','Still unknown')]]){
      const b=mk('button',label);b.id=id;b.onclick=()=>{if(verdict!==id)remember(label);verdict=id;narrative(s);$(id).focus({preventScroll:true})}
      b.setAttribute('aria-pressed',String(id===verdict));$('vote').append(b)
    }
    if(verdict)text('answer',t('能确定的是公告过了 '+afterNews+' 天。交割日仍待披露。','Only the '+afterNews+' days from the announcement are known. The closing date is still missing.'))
  }
}
function showPapers(){
  text('count',t('截至当天公开的 '+visible.docs.length+' 份记录',visible.docs.length+(visible.docs.length===1?' record':' records')+' public by this date'))
  $('list').replaceChildren()
  for(const d of visible.docs.slice(0,pageSize)){
    const item=mk('div','','entry'),body=mk('div')
    body.append(link(titleOf(d),d.url),mk('p',bodyOf(d)))
    if(d.rows){
      const b=mk('button',t('看整张表','Inspect rows'),'flat')
      b.onclick=()=>{active=d.accession;$('challenge').open=true;check();$('challenge').scrollIntoView()}
      body.append(b)
    }
    item.append(mk('time',d.day),body);$('list').append(item)
  }
  $('more').hidden=pageSize>=visible.docs.length
}
function check(){
  const items=audit(visible.docs,strict)
  $('challenge').hidden=!items.length
  $('cards').replaceChildren();$('evidence').replaceChildren()
  text('result','')
  if(!items.length){active='';return}
  $('strict').setAttribute('aria-pressed',strict)
  $('tie').setAttribute('aria-pressed',!strict)
  const bad=items.filter(x=>x.proof)
  text('result',t('截至这天，'+items.length+' 份表里有 '+bad.length+' 个反例。',bad.length+' counterexamples across '+items.length+' filings so far.'))
  const selected=items.find(x=>x.row.accession===active)||bad[0]||items[0]
  active=selected.row.accession
  items.forEach((x,i)=>{
    const b=mk('button',String(i+1).padStart(2,'0'),(x.proof?'fail ':'')+(x===selected?'current':''))
    b.append(mk('br'),x.proof?'!':'✓')
    b.setAttribute('aria-pressed',x===selected)
    b.setAttribute('aria-label',x.row.title+' '+x.row.day+(x.proof?t(' 反例',' counterexample'):''))
    b.onclick=()=>{active=x.row.accession;check();$('cards').children[i].focus()}
    $('cards').append(b)
  })
  const {row,net}=selected
  const box=$('evidence')
  const saleRows=items.flatMap(x=>x.row.rows.filter(r=>r.code==='S').map(r=>({trade:r.date,filed:x.row.day})))
  const early=saleRows.filter(r=>r.trade<r.filed).length
  text('note',t('按交易日画图，会提前显示 '+saleRows.length+' 笔卖出中的 '+early+' 笔。这里只算申报表一的普通股，未计期权。','Plotting by trade date would show '+early+' of '+saleRows.length+' sales too soon. Table I common shares only, excluding options.'))
  box.append(link(row.title+' · '+row.day+' ↗',row.url))
  for(const r of row.rows){
    const line=mk('div','','head amount')
    const code=r.code==='S'?t('卖出','Sale'):r.code==='M'?t('行权','Exercise'):t('获授','Grant')
    line.append(mk('span',r.date+' · '+code),mk('b',format(r.delta)))
    box.append(line)
  }
  box.append(mk('strong',(selected.proof?t('反例','Counterexample'):t('符合','Consistent'))+t(' · 表一净变化 ',' · Table I net ')+format(net)))
  if(!$('back').hidden){
    const action=mk('a',t('在 Uncle Watch 逐行看脚注 →','Inspect these footnotes in Uncle Watch →'))
    action.href='../uncle/index.html?'+new URLSearchParams({ticker:'QUBT',asof:row.day,filing:row.accession,lang:lang()})
    box.append(action)
  }
}
const example=()=>t('2026-01-15,项目开始\n2026-02-12,公布第一轮结果','2026-01-15,Project begins\n2026-02-12,Results released')
const storeKey='peach.insider.predictions.v1'
let notes=[]
try{const a=JSON.parse(localStorage.getItem(storeKey));if(Array.isArray(a))notes=a}catch{}
const sourceKey=()=>source==='remote'?'SEC/'+remoteTicker:source==='own'?'session/'+session:source
let session=0
function records(){return notes.filter(n=>n&&n.key===sourceKey()&&n.cut<=cutoff)}
function remember(label){
  notes.push({key:sourceKey(),cut:cutoff,label})
  let saved=false
  if(source!=='own')try{localStorage.setItem(storeKey,JSON.stringify(notes.filter(n=>!n.key.startsWith('session/'))));saved=true}catch{}
  text('memory',saved?t('已记在此浏览器。','Saved in this browser.'):t('仅本页保留，导出可留存。','This tab only. Export to keep it.'))
  displayNotes()
}
function displayNotes(){
  $('saved').replaceChildren()
  for(const n of records().slice().reverse()){
    const row=mk('div','','entry')
    const jump=mk('button',n.cut,'flat')
    jump.onclick=()=>replay(n.cut)
    const more=visible.docs.filter(d=>d.day>n.cut),body=mk('div')
    body.append(mk('p',n.label))
    if(more.length){
      body.append(mk('small',t('后来公开 ','Later records ')+more.length+' · '),link(titleOf(more[0]),more[0].url))
    }
    row.append(jump,body);$('saved').append(row)
  }
}
function replay(day){
  if(!iso(day)){$('cut').value=cutoff;return}
  if(cutoff!==day){verdict='';pageSize=15;if(cutoff)active='';text('notice','');text('memory','');$('judgment').value=''}
  const previous=cutoff
  cutoff=day;visible=snapshot(all,day)
  $('cut').value=day;$('range').value=dayDiff(day,days[0])
  $('prev').disabled=day<=days[0];$('next').disabled=day>=days.at(-1)
  $('range').setAttribute('aria-valuetext',day)
  $('copy').hidden=['own','remote'].includes(source)
  $('archive').hidden=source!=='case'
  $('uncle').hidden=$('back').hidden||source==='own'||source==='december'
  $('watch').hidden=$('uncle').hidden
  const named=visible.docs.find(d=>d.accession===focusForm&&d.day===cutoff)
  $('uncle').href='../uncle/index.html?'+new URLSearchParams({ticker:name(),asof:cutoff,lang:lang(),...(named?{filing:named.accession}:{})})
  $('watch').href='../index.html?'+new URLSearchParams({watch:'sec',q:name(),lang:lang(),asof:cutoff})+'#watch'
  text('scope',source==='december'?t('QUBT 选样 · 按每份原文的公开日回放。','Selected QUBT records by public date.'):source==='case'?t('QUBT 选样 · 按公开日回放，交易日可能更早。','Selected QUBT documents by public date. Trades may be earlier.'):source==='own'?t('按你给的公开日期排序。','Ordered by the dates you provided.'):t('部分申报目录 · 最新收录至 ','Selected filing index · snapshot through ')+days.at(-1))
  narrative(visible,Boolean(previous&&visible.docs[0]?.day>previous))
  showPapers();check();displayNotes()
}
$('which').onchange=()=>select($('which').value)
$('lang').onclick=()=>{en=!en;setup();replay(cutoff)}
$('next').onclick=()=>replay(days.find(s=>s>cutoff))
$('prev').onclick=()=>replay(days.filter(s=>s<cutoff).at(-1))
$('range').oninput=()=>replay(dayAdd(days[0],Number($('range').value)))
$('cut').onchange=()=>replay($('cut').value)
$('more').onclick=()=>{pageSize+=15;showPapers()}
$('strict').onclick=()=>{strict=true;check()}
$('tie').onclick=()=>{strict=false;check()}
$('keep').onsubmit=e=>{e.preventDefault();const v=$('judgment').value.trim();if(v)remember(v);$('judgment').value=''}
$('openImport').onclick=()=>{$('importer').hidden=!$('importer').hidden;if(!$('importer').hidden)$('paste').focus()}
$('sample').onclick=()=>{$('paste').value=example();text('bad','')}
$('importer').onsubmit=e=>{
  e.preventDefault()
  try{
    const items=readEvents($('paste').value)
    own=items;session++;select('own');text('bad','')
  }catch(err){
    text('bad',err.message==='size'?t('请放 1 至 4000 行。','Use 1–4,000 rows.'):t('请检查第 '+err.message+' 行的日期与内容。','Check the date and event on line '+err.message+'.'))
  }
}
$('lookup').onclick=async()=>{
 const ticker=$('ticker').value.toUpperCase().trim()
 if(!/^[A-Z0-9.-]{1,12}$/.test(ticker)){text('bad',t('请输入公司代码。','Enter a ticker.'));return}
 $('lookup').disabled=true;text('bad',t('正在读取目录…','Reading index…'))
 try{
   const r=await fetch('/api/index?ticker='+encodeURIComponent(ticker))
   if(!r.ok)throw Error('offline')
   const data=await r.json()
   if(!data.index[1].length)throw Error('empty')
   remote=filings(data.index);remoteTicker=ticker
   select('remote',iso(query.get('asof'))?query.get('asof'):null);text('bad','')
 }catch{text('bad',t('没有读到这家公司的目录。可粘贴时间表，或用本地服务连接 SEC。','No filing index available. Paste events or connect to SEC with the local service.'))}
 finally{$('lookup').disabled=false}
}
function urlNow(){
  const u=new URL(location.href)
  if(source==='december'){
    u.search=new URLSearchParams({lang:lang(),asof:cutoff})
    u.hash='december'
    return u.href
  }
  u.search=new URLSearchParams({lang:lang(),asof:cutoff,ticker:name(),view:source==='case'?'case':'index'})
  u.hash=''
  if(focusForm&&visible.docs.some(d=>d.indexOnly&&d.accession===focusForm&&d.day===cutoff))u.searchParams.set('form',focusForm)
  if($('challenge').open&&active){
    u.searchParams.set('form',active)
    u.searchParams.set('claim',strict?'decrease':'nonincrease')
    u.hash='challenge'
  }
  return u.href
}
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(urlNow());text('notice',location.protocol==='file:'?t('已复制本机链接。发给别人可用导出。','Local link copied. Export for others.'):t('已复制此日期的链接。','Copied.'))}
  catch{text('notice',urlNow())}
}
$('download').onclick=()=>{
  const rows=audit(visible.docs,strict)
  const report={scope:name(),asof:cutoff,records:visible.docs,predictions:records(),comparison:strict?'net<0':'net<=0',check:rows.map(({row,net,sales,status,proof})=>({accession:row.accession,net,sales,status,proof}))}
  const a=mk('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
  a.download='evidence-'+cutoff+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
select(source,query.get('asof'))
if(location.hash==='#import')$('openImport').click()
if(location.hash==='#challenge'||(source==='case'&&focusForm&&active===focusForm))$('challenge').open=true
if(source!=='december'&&selected&&(!Object.hasOwn(db.indexes,selected)||query.get('view')==='live')&&/^[A-Z0-9.-]{1,15}$/.test(selected)){
 $('ticker').value=selected;$('importer').hidden=false
 text('bad',selected+t(' 需要联网更新。下方仍是样本。',' needs a live index. The sample is still shown below.'))
 if(!$('online').hidden)$('lookup').click()
}
