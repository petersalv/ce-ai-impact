import requests, concurrent.futures, pathlib
out=pathlib.Path('fuentes')
out.mkdir(exist_ok=True)
base='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'
urls={
'sbs24':'sbs_ovw_act?indic_sbs=SAL_NR&time=2024',
'sbs24oc':'sbs_ovw_act?indic_sbs=EMP_NR&time=2024',
'sbs25':'sbs_ovw_actn21?geo=EU27_2020&time=2025',
'asal':'lfsq_eegan2?sex=T&time=2026-Q3&time=2026-Q2',
'asal21':'lfsq_eegan21?sex=T&time=2026-Q3&time=2026-Q2',
'ocup':'lfsq_egan22d?sex=T&time=2026-Q3&time=2026-Q2',
'sect':'lfsq_egan2?sex=T&time=2026-Q3&time=2026-Q2',
'a64':'nama_10_a64_e?na_item=SAL_DC&unit=THS_PER&time=2025&time=2024&time=2023',
'a10':'namq_10_a10_e?na_item=SAL_DC&unit=THS_PER&s_adj=SCA&time=2026-Q3',
'es.html':'https://eur-lex.europa.eu/legal-content/ES/TXT/HTML/?uri=CELEX:02006R1893-20080429',
'es21.html':'https://eur-lex.europa.eu/legal-content/ES/TXT/HTML/?uri=CELEX:32023R0137',
'boe.html':'https://www.boe.es/buscar/act.php?id=BOE-A-2007-8824',
'boe21.html':'https://www.boe.es/buscar/act.php?id=BOE-A-2025-587',
'sbs25oc':'sbs_ovw_actn21?indic_sbs=EMP_NR&time=2025',
'ocup21':'lfsq_egan212d?sex=T&age=Y_GE15&time=2026-Q3',
'sect21':'lfsq_egan21?sex=T&age=Y_GE15&time=2026-Q3',
'asaldiv':'lfsq_eegan212d?sex=T&age=Y_GE15&time=2026-Q3',
}
def fetch(k):
    p=out/(k if '.' in k else k+'.json')
    if p.exists():return
    try:
        u=urls[k]
        r=requests.get(u if u.startswith('https') else base+u,timeout=65)
        if r.ok and ('.' in k or 'value' in r.json()):
            p.write_bytes(r.content)
            print(k,len(r.content),r.json()['size'] if '.' not in k else 'html',flush=True)
        else: print(k,r.status_code,r.text[:300],flush=True)
    except Exception as e: print(k,e,flush=True)
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(4) as t: list(t.map(fetch,urls))
