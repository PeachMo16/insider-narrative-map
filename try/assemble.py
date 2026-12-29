"""Build the standalone replay from frozen public materials."""
from pathlib import Path
import sys, json, datetime as dt, re, os
ROOT=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
sys.path.insert(0,str(ROOT.parent/'scripts'))
from build import research
def compose():
    case=research()
    docs=[]
    def doc(kind,day,title,url,**facts):
        dt.date.fromisoformat(day)
        assert url.startswith("https://www.sec.gov/")
        docs.append(dict(kind=kind,day=day,title=title,url=url,**facts))
    for f in case['forms']:
        doc("4",f['filed'],f['name'],f['url'],rows=f['items'],accession=f['accession'])
    for d in case['deals']:
        if d["agreement_announced"]:
            doc("deal",d["agreement_announced"],d["id"],d["agreement_release"])
        doc("news",d["completion_release"],d["id"],d["release_url"])
        doc("8-K",d["completion_8k"],d["id"],d["completion_report"],
            **({"closed":d["close"]} if d["close_source"]=="8-K" else {}))
    for r in case["reports"]:
        doc("10-Q",r['filed'],r['quarter'],r['report_url'],
            closes={d["id"]:d["close"] for d in case["deals"] if d["date_url"]==r["report_url"]},
            total=r["quarter_revenue_m"],fromDeals=r["quarter_acquisitions_m"])
    assert len(docs)==22
    return sorted(docs,key=lambda d:d['day'])
def index_from(path):
    raw=json.loads(path.read_text())
    cik=str(int(raw["cik"]))
    filings=raw["filings"]["recent"]
    docs=[]
    for i,kind in enumerate(filings['form']):
        if kind.split('/')[0] not in {'4','8-K','10-Q','10-K','6-K','20-F','40-F','DEF 14A','SC 13D'}:continue
        day=filings["filingDate"][i]
        if day<'2024-01-01':continue
        acc=filings["accessionNumber"][i]
        if not re.fullmatch(r'\d{10}-\d\d-\d{6}',acc):raise ValueError(acc)
        docs.append([day,kind,acc,filings["items"][i] or ''])
    return [cik,docs[::-1]]
def build():
    refresh='--refresh' in sys.argv and '--check' not in sys.argv
    home=Path(os.environ.get('PEACH_HOME',Path.home()))
    sources=home/'uncle-watch/data'
    indexes={t:index_from(sources/t/'submissions.json') for t in ['RGTI','GOOG','IONQ','POET','QUBT'] if refresh and (sources/t/'submissions.json').exists()}
    ref_path=home/'gold-digger/tools/refute.mjs'
    if refresh and ref_path.exists():
        src=ref_path.read_text()
        ref=src[src.index('const operators'):src.index('export function paperStudy')]+src[src.index('const key ='):src.index('function describe')]
        ref=ref.replace('export function','function')
        ref='const isDeepStrictEqual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);\n'+ref
        (ROOT/'check.js').write_text('/* PeachMo16 · Gold Digger · tools/refute.mjs (plain JSON) */\n'+ref.rstrip()+'\n')
    db=dict(docs=compose(),indexes=indexes,december=json.loads((ROOT/'december.json').read_text()))
    if len(indexes)==5:(ROOT/'indexes.json').write_text(json.dumps(indexes,separators=(',',':')))
    else:db["indexes"]=json.loads((ROOT/'indexes.json').read_text())
    page=(ROOT/'shell.html').read_text()
    page=page.replace('</style>',(ROOT/'theme.css').read_text()+'</style>')
    for key,v in [('DATA',json.dumps(db,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')),('CHECK',(ROOT/'check.js').read_text()),('CORE',(ROOT/'logic.js').read_text()),('UI',(ROOT/'screen.js').read_text())]:
        assert page.count('/*'+key+'*/')==1
        page=page.replace('/*'+key+'*/',v)
    return page
if __name__=='__main__':
    output=ROOT/'index.html'
    html=build()
    if '--check' in sys.argv:assert html==output.read_text(),'Run python3 try/assemble.py'
    else:output.write_text(html)
    print('Insider Map',len(html), 'characters')
