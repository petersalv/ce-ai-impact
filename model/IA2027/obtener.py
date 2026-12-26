from pathlib import Path
import requests,json,hashlib,concurrent.futures,datetime
folder=Path(__file__).parent/'fuentes'
folder.mkdir(exist_ok=True)
root="https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/"
f='?geo=EU27_2020&sex=T&age=Y_GE15&time='
urls={
'claude.csv':'https://huggingface.co/datasets/Anthropic/EconomicIndex/resolve/031142af9fc9bc0bf3178a4e39fe02beaf93ff78/labor_market_impacts/job_exposure.csv',
'esco_11.json':'https://ec.europa.eu/esco/api/search?language=en&type=occupation&offset=0&limit=4000&viewObsolete=false&selectedVersion=v1.1.0',
'esco_search.json':'https://ec.europa.eu/esco/api/search?language=en&type=occupation&offset=0&limit=4000&viewObsolete=false',
'esco.csv':'https://esco.ec.europa.eu/system/files/2023-08/ONET_%28Occupations%29_0_updated.csv',
'ms.csv':'https://raw.githubusercontent.com/microsoft/working-with-ai/main/ai_applicability_scores.csv',
'anthropic.json':'https://huggingface.co/api/datasets/Anthropic/EconomicIndex',
'ms.md':'https://raw.githubusercontent.com/microsoft/working-with-ai/main/README.md',
'cruce':'lfsq_eisn21'+f+'2026-Q3',
'cruce25':'lfsa_eisn2'+f+'2025',
'perfiles':'lfsq_egais'+f+'2026-Q3',
'isco':'lfsa_egai2d'+f+'2025',
'ia25':'isoc_eb_ain2?geo=EU27_2020&time=2025&unit=PC_ENT',
'horasi':'lfsq_ewhuis?geo=EU27_2020&sex=T&time=2026-Q3',
'ia':'isoc_e_aitn?geo=EU27_2020&time=2026',
'uso':'isoc_ai_iaiu?geo=EU27_2020&time=2025',
'ciuo.csv':'https://www.ilo.org/ilostat-files/Documents/isco.csv',
'ciuo2.csv':'https://webapps.ilo.org/ilostat-files/Documents/isco.csv',
'horas21':'lfsq_ewhun21?geo=EU27_2020&sex=T&age=Y_GE15&time=2026-Q3',
'auto25':'lfsa_esgan2'+f+'2025',
'asal25':'lfsa_eegan2'+f+'2025',
'auto':'lfsq_esgan21'+f+'2026-Q3',
'glosario.md':'https://raw.githubusercontent.com/pgmyrek/2025_GenAI_scores_ISCO08/main/DATA_DICTIONARY.md',
'oit.xlsx':'https://raw.githubusercontent.com/pgmyrek/2025_GenAI_scores_ISCO08/main/Final_Scores_ISCO08_Gmyrek_et_al_2025.xlsx',
'oit_repo':'https://api.github.com/repos/pgmyrek/2025_GenAI_scores_ISCO08/contents',
}
def fetch(k):
    u=urls[k]
    if not u.startswith('https:'):u=root+u
    dest=folder/(k if '.' in k else k+'.json')
    if dest.exists() and dest.stat().st_size>0:return
    try:
        r=requests.get(u,timeout=60)
        if not r.ok or len(r.content)<100 or (u.startswith(root) and not r.json().get('value')):
            print(k,r.status_code,r.text[:220],flush=True);return
        dest.write_bytes(r.content)
        print(k,len(r.content),[(a,n) for a,n in zip(r.json()['id'],r.json()['size'])] if u.startswith(root) else '',flush=True)
    except Exception as e:print(k,str(e)[:250],flush=True)
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(4) as t:list(t.map(fetch,urls))
