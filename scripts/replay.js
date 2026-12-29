// End-of-day public record. The dates to the right of the slider are navigation only.
const dayMs = 86400000;
const first = '2025-03-24';
const last = data.reports.at(-1).filed;
const offset = iso => (Date.parse(iso)-Date.parse(first))/dayMs;
const stops = [...new Set([
  ...data.forms.map(f=>f.filed), ...data.reports.map(r=>r.filed),
  ...data.deals.flatMap(d=>[d.agreement_announced,d.completion_release,d.completion_8k])
].filter(Boolean))].sort();
let cutoff = '2026-03-10';

// Only return sources and fields already available. In particular, no old CSV,
// quarter estimates, future totals or later close dates are copied into the view.
function evidenceAt(date) {
  const docs = [];
  for (const f of data.forms) {
    if (f.filed > date) continue;
    docs.push({when:f.filed, type:'form', name:f.name, url:f.url,
               index:f.url.replace('xslF345X05/ownership.xml', f.accession+'-index.htm'), rows:f.items, net:f.net, sold:f.sold});
  }
  for (const d of data.deals) {
    if (d.agreement_announced && d.agreement_announced<=date)
      docs.push({when:d.agreement_announced, type:'agreement', name:d.id, url:d.agreement_release});
    if (d.completion_release<=date)
      docs.push({when:d.completion_release, type:'release', name:d.id, url:d.release_url});
    if (d.completion_8k<=date)
      docs.push({when:d.completion_8k, type:'8-K', name:d.id, url:d.completion_report, index:d.filing_url,
                 closed:d.close_source==='8-K' ? d.close : null});
  }
  for (const q of data.reports) {
    if (q.filed > date) continue;
    const dates = data.deals.filter(d=>d.date_public<=date && d.date_url===q.report_url)
        .map(d=>({name:d.id,closed:d.close}));
    docs.push({when:q.filed, type:'10-Q', name:q.quarter, url:q.report_url, index:q.filing_url, period:q.period_end,
      acquisitions:q.quarter_acquisitions_m, revenue:q.quarter_revenue_m, dates,
      cumulative:Object.entries(q.notes).map(([id,n])=>[id,n.revenue])});
  }
  return docs.sort((a,b)=>b.when.localeCompare(a.when)||Number(b.type==='8-K')-Number(a.type==='8-K'));
}
function describe(d) {
  const name=d.name;
  if (d.type==='form') return [
    'Form 4 · '+name,
    d.rows.map(r=>r.date+' '+r.code+' '+signed(r.delta)).join('  /  '),
    t('Net common shares ','普通股净变动 ')+signed(d.net)];
  if (d.type==='agreement') return [name,t('Acquisition agreement announced.','公布收购协议。')];
  if (d.type==='release') return [name,t('Completion announced. The release gives no separate closing date.',
      '公司宣布完成收购。公告未单列交割日期。')];
  if (d.type==='8-K') return [name+' · 8-K',d.closed?t('Closed on ','交割于 ')+d.closed:
      t('Completion confirmed. No exact closing date in this filing.','确认已完成，文件未注明具体交割日。')];
  return [name+' · 10-Q',
    t('Quarter ended ','季度截至 ')+d.period+
    t(' · Acquisitions contributed ',' · 收购业务贡献 ')+`$${d.acquisitions}M / $${d.revenue}M`,
    t('Revenue since closing · ','交割后累计收入 · ')+d.cumulative.map(([k,v])=>k+' $'+v+'M').join('  /  '),
    ...d.dates.map(r=>r.name+t(' closed on ',' 交割于 ')+r.closed)];
}
function mainClue(docs) {
  const release=docs.find(d=>d.type==='release'&&d.name==='NuCrypt');
  const trade=docs.find(d=>d.type==='form'&&d.name==='Roberts Christopher Bruce');
  const confirmation=docs.find(d=>d.dates?.some(r=>r.name==='NuCrypt'));
  const latest=docs[0];
  if(!latest) return [t('No documents yet','还没有文件'),'',[]];
  if(confirmation && trade && latest.when===confirmation.when) {
    const closed=confirmation.dates.find(r=>r.name==='NuCrypt').closed;
    const days=offset(trade.rows.find(r=>r.code==='S').date)-offset(closed);
    return [t(`Closed ${days} days before the sale`,`交割比卖出早 ${days} 天`),
      t(`NuCrypt closed on ${closed}. The Q1 filing on ${confirmation.when} gives the date in Note 3. Roberts first sold on March 10 in this Form 4.`,
        `NuCrypt 交割于 ${closed}。这份表里 Roberts 首次卖出在 3 月 10 日。交割日见 ${confirmation.when} 提交的一季报附注 3。`),
      [[confirmation.url,t('Note 3','附注 3')],[trade.url,'Form 4']]];
  }
  const report=docs.find(d=>d.name==='NuCrypt'&&d.type==='8-K');
  if(release&&report&&!confirmation) {
    if(!trade) return [t('When did NuCrypt close?','NuCrypt 哪天交割？'),
      t('QCi announced completion on March 5. Neither the release nor the 8-K gives a closing date.',
        '3 月 5 日，QCi 宣布收购完成。公告和 8-K 都没写具体交割日。'),
      [[release.url,t('Release','公告')],[report.url,'8-K']]];
    return [t('How long from closing to first sale?','交割到首次卖出，隔了几天？'),
      t('QCi announced the NuCrypt closing on March 5. Roberts exercised and sold on March 10, then sold again on March 11.',
        'NuCrypt 完成公告发布于 3 月 5 日。Roberts 3 月 10 日行权并卖出，11 日再卖出。'),
      [[trade.url,'Form 4'],[release.url,t('Release','公告')]]];
  }
  const [label,...facts]=describe(latest);
  return [label,facts.join(' · '),[[latest.url,t('Read the document','查看原文')]]];
}
const artwork=el('order').querySelector('.art svg').cloneNode(true);
for(const n of artwork.querySelectorAll('[id]'))n.id='replay-'+n.id;
artwork.querySelector('[fill="url(#dots)"]').setAttribute('fill','url(#replay-dots)');
el('clue-art').append(artwork);
function choose(unknown){
  pressed(el('five'),!unknown);pressed(el('unknown'),unknown);
  el('clue-art').querySelector('[data-mouse]').dataset.mouse=unknown?'jump':'idle';
  el('answer').textContent=(unknown?t('Exactly. ','答对了。'):'')+
    t('Five days from the announcement. Closing date unknown.',
      '五天是从公告日算起。交割日仍未知。');
}
el('five').onclick=()=>choose(false);
el('unknown').onclick=()=>choose(true);
const slider=el('date-range'), picker=el('as-of');
slider.max=offset(last);
picker.min=first;picker.max=last;
function replay(date) {
  if(!date||date<first||date>last){picker.value=cutoff;return}
  cutoff=date;
  const docs=evidenceAt(date);
  el('clue-art').querySelector('[data-mouse]').dataset.mouse=
    !docs.length||date===last?'sleep':docs[0].when===date?'jump':'idle';
  el('replay-day').textContent=date.slice(-2);
  const available=new Set(docs.map(d=>d.url));
  el('quiz').hidden=!(available.has(form.url)&&available.has(nu.release_url)&&
      available.has(nu.completion_report)&&!available.has(nu.date_url));
  pressed(el('five'),false);pressed(el('unknown'),false);
  el('answer').textContent='';
  slider.value=offset(date);
  slider.setAttribute('aria-valuetext',date);
  if(picker.value!==date)picker.value=date;
  el('earlier').disabled=!stops.some(d=>d<date);
  el('later').disabled=!stops.some(d=>d>date);
  for(const b of document.querySelectorAll('[data-jump]'))pressed(b,b.dataset.jump===date);
  const [title,text,links]=mainClue(docs);
  el('clue').textContent=title;
  el('clue-body').textContent=text;
  el('clue-links').innerHTML=links.map(l=>link(...l)).join('');
  el('clue-date').textContent=docs.length?t('LATEST  /  ','最近披露  /  ')+docs[0].when:'QUBT';
  el('public-count').textContent=t(`${docs.length} document${docs.length===1?'':'s'} through ${date}`,`截至 ${date} · ${docs.length} 份文件`);
  el('documents').innerHTML=docs.map(d=>{
    const [label,...facts]=describe(d);
    const stamp=d.index?link(d.index,d.when):d.when;
    return `<article><time>${stamp}</time><div>${link(d.url,label)}<p>${facts.join('<br>')}</p></div></article>`;
  }).join('');
}
slider.oninput=()=>{
  replay(new Date(Date.parse(first)+Number(slider.value)*dayMs).toISOString().slice(0,10));
  el('clue-art').querySelector('[data-mouse]').dataset.mouse='run';
};
slider.onchange=()=>replay(cutoff);
picker.onchange=()=>replay(picker.value);
el('earlier').onclick=()=>replay(stops.filter(d=>d<cutoff).at(-1));
el('later').onclick=()=>replay(stops.find(d=>d>cutoff));
for(const b of document.querySelectorAll('[data-jump]'))b.onclick=()=>replay(b.dataset.jump);

// Detach the retrospective panels, including their source links and captions.
// Retain the old selection when switching back to the full map.
const panels=[...document.querySelectorAll('header nav a,main>section,footer')].map(node=>{
  const anchor=document.createComment('panel');
  node.before(anchor);
  return {node, anchor, historical:node.id==='replay'};
});
let historical = !['#order','#rows','#deals'].includes(location.hash);
function mode(past) {
  historical=past;
  for (const p of panels) {
    if(p.historical===past)p.anchor.after(p.node);
    else p.node.remove();
  }
  pressed(el('then'),past);pressed(el('review'),!past);
  render();
  document.body.classList.remove('loading');
}
el('then').onclick=()=>mode(true);
el('review').onclick=()=>mode(false);
