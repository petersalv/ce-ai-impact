"""Recupera originales públicos sin sustituir el corte ya utilizado."""
from pathlib import Path
import requests,concurrent.futures,hashlib
P=Path(__file__).resolve().parent/'fuentes'
euro='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'
urls={'sup.csv':'https://data-api.ecb.europa.eu/service/data/SUP/Q....I7006.......?format=csvdata',
      'bsi_202606.csv':'https://data-api.ecb.europa.eu/service/data/BSI/M..N.A.A22.A.1.U6.2250.Z01.E?startPeriod=2026-06&endPeriod=2026-06&format=csvdata',
      'trimestral.json':euro+'une_rt_q?sex=T&age=Y15-74&unit=PC_ACT&s_adj=SA&sinceTimePeriod=2020-Q1',
      'retrasos.json':euro+'ilc_mdes06?sinceTimePeriod=2010',
      'tenencia.json':euro+'ilc_lvho02?sinceTimePeriod=2024',
      'paro.json':euro+'une_rt_a?sex=T&age=Y15-74&unit=PC_ACT&sinceTimePeriod=2010'}
eba=['https://eba.europa.eu/sites/default/files/2026-09/26394108-1837-4b5b-bce2-fba1d3c574b1/EBA%20Dashboard%20-%20Q2%202026.pdf',
     'https://www.eba.europa.eu/sites/default/files/2026-06/67e6b7ed-66da-4c0d-953d-4e6842933598/EBA%20Dashboard%20-%20Q1%202026.pdf']
def get(k):
    f=P/k
    if not f.exists():
        r=requests.get(urls[k],timeout=60)
        r.raise_for_status()
        if k.endswith('.json'):assert r.json()['value']
        else:assert b'OBS_VALUE' in r.content[:500]
        f.write_bytes(r.content)
    print(k,hashlib.sha256(f.read_bytes()).hexdigest())
if __name__=='__main__':
    P.mkdir(exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(4) as ex:list(ex.map(get,urls))
