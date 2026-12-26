"""Descarga fuentes fiscales públicas sin sobrescribir las copias anteriores."""
import requests,concurrent.futures,hashlib,json,sys
from pathlib import Path
src=Path(__file__).parent/'fuentes'
src.mkdir(exist_ok=True)
eu='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'
urls={'net.json':eu+'earn_nt_net?time=2025&currency=EUR',
      'ses.json':eu+'earn_ses22_28?time=2022&sex=T&age=TOTAL',
      'cuña.json':eu+'earn_nt_taxwedge?time=2025',
      'sal2024.json':eu+'sbs_ovw_act?time=2024&indic_sbs=SAL_NR',
      'net24.json':eu+'earn_nt_net?time=2024&currency=EUR',
      'masa.json':eu+'sbs_ovw_act?time=2024&indic_sbs=WAGE_MEUR',
}
def fetch(k):
    f=src/k;u=urls[k]
    if f.exists():return
    try:
        r=requests.get(u,timeout=42)
        r.raise_for_status()
        b=r.content
        if k.endswith('.json'):assert json.loads(b)['value']
        if k.endswith('.csv'):assert b'OBS_VALUE' in b[:5000]
        if k.endswith('.xml'):assert b'Dataflow' in b
        f.write_bytes(b)
        print(k,len(b),flush=True)
    except Exception as e:print(k,str(e)[:135],flush=True)
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(4) as ex:list(ex.map(fetch,sys.argv[1:] or urls))
    if not any((src/k).exists() for k in urls):raise SystemExit(1)
