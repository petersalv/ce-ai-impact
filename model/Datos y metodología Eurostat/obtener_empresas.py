from pathlib import Path
import requests, concurrent.futures
root=Path(__file__).resolve().parent
base='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'
urls={'2024':base+'sbs_ovw_act?indic_sbs=ENT_NR&time=2024','2025':base+'sbs_ovw_actn21?indic_sbs=ENT_NR&time=2025'}
def download(year):
    p=root/'fuentes'/('empresas'+year+'.json')
    if not p.exists():
        r=requests.get(urls[year],timeout=55)
        r.raise_for_status()
        d=r.json()
        assert 'ENT_NR' in d['dimension']['indic_sbs']['category']['index'] and d['value']
        p.write_bytes(r.content)
        print(year,d['size'],d['updated'],d['extension'].get('status'))
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(2) as pool:list(pool.map(download,urls))
