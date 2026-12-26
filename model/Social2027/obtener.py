"""Originales públicos para educación, prestaciones y saldo presupuestario."""
from pathlib import Path
import concurrent.futures,requests,io,zipfile,sys
P=Path(__file__).resolve().parent/'fuentes'
eu='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'
ameco='https://ec.europa.eu/economy_finance/db_indicators/ameco/documents/'
urls={f'ameco{i}.zip':ameco+f'ameco{i}.zip' for i in [6,16,17]}
urls.update({k+'.json':eu+k+'?time=2025&sex=T' for k in ['lfsa_egised','lfsa_agaed','lfsa_egaed','lfsa_ugpis','lfsa_urgaed']})
urls.update({k+'.json':eu+k+'?sinceTimePeriod=2022' for k in ['spr_exp_fun','spr_ubr_ben']})
urls['paro23.json']=eu+'une_rt_a?sex=T&age=Y15-74&unit=THS_PER&time=2023'
urls['paro.json']=eu+'une_rt_a?sex=T&age=Y15-74&unit=THS_PER&time=2024&time=2025'
urls['lfsa_ugadra.json']=eu+'lfsa_ugadra?sex=T&sinceTimePeriod=2024'
urls['edat.json']=eu+'edat_lfs_9902?sex=T&time=2025&age=Y15-74'
urls['catalogo.xml']='https://ec.europa.eu/eurostat/api/dissemination/catalogue/toc/xml?lang=en'
def get(k):
    f=P/k
    if f.exists():return True
    try:
        r=requests.get(urls[k],timeout=55)
        r.raise_for_status()
        if k.endswith('.json'):assert r.json()['value']
        elif k.endswith('.xml'):assert b'lfsa_' in r.content
        else:assert zipfile.is_zipfile(io.BytesIO(r.content))
        f.write_bytes(r.content)
        print(k,len(r.content),flush=True)
        return True
    except Exception as e:print(k,str(e)[:175],flush=True);return False
if __name__=='__main__':
    P.mkdir(exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(4) as ex:ok=list(ex.map(get,sys.argv[1:] or urls))
    if not all(ok):sys.exit(1)
