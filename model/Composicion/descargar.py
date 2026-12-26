"""Copias locales de datos públicos. Los ficheros existentes se conservan."""
from pathlib import Path
import requests, concurrent.futures,sys,json
folder=Path(__file__).resolve().parent/'fuentes'
eu='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/'
s='&sex=T&age=Y_GE15'
files={
'n21.json':'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/lfsq_eisn21?time=2025-Q1&time=2025-Q2&time=2025-Q3&time=2025-Q4&sex=T&age=Y_GE15',
'n26.json':'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/lfsq_eisn21?time=2026-Q1&time=2026-Q2&time=2026-Q3&sex=T&age=Y_GE15',
'nace.xlsx':'https://www-cloud.cso.ie/en/media/csoie/methods/cars/NACE2.1-NACE2_Table_V1.05_%282%29.xlsx',
'cso.xlsx':'https://www.cso.ie/en/media/csoie/methods/cars/NACE2.1-NACE2_Table_V1.05_%282%29.xlsx',
'uk24.xlsx':'https://www.ons.gov.uk/file?uri=%2Femploymentandlabourmarket%2Fpeopleinwork%2Femploymentandemployeetypes%2Fadhocs%2F24574digitoccupationalcodingsocbyagehighestqualificationsex4digitindustrysicanditl3regionukjuly2023tojune2024%2F4digitoccupationbyvariousfactorsj23j24.xlsx',
'uk26.xlsx':'https://www.ons.gov.uk/file?uri=%2Femploymentandlabourmarket%2Fpeopleinwork%2Femploymentandemployeetypes%2Fadhocs%2F35014digitoccupationalcodingsocbyagehighestqualificationsex4digitindustrysicanditl3regionukapril2025tomarch2026%2F4digitoccupationbyvariousfactorsa25m26.xlsx',
'ons.xlsx':'https://www.ons.gov.uk/file?uri=%2Femploymentandlabourmarket%2Fpeopleinwork%2Femploymentandemployeetypes%2Fadhocs%2F3335employmentby4digitoccupationand2digitindustrycodesuk2011to2025%2F4digitsocby2digitindustryfinal20112025.xlsx',
'onsisco.xlsx':'https://www.ons.gov.uk/file?uri=%2Fmethodology%2Fclassificationsandstandards%2Fstandardoccupationalclassificationsoc%2Fsoc2020%2Fsoc2020volume2codingrulesandconventions%2Fsoc2020volume2thecodingindexexcel20260827v4.xlsx',
'bls.xlsx':'https://www.bls.gov/emp/ind-occ-matrix/matrix.xlsx',
'census.xlsx':'https://www.census.gov/eos/www/naics/concordances/2017_NAICS_to_ISIC_4.xlsx',
'ilo2.gz':'https://rplumber.ilo.org/data/indicator?format=.csv.gz&id=EMP_TEMP_SEX_OCU_EC2_NB_A',
'ilosize.gz':'https://rplumber.ilo.org/data/indicator?format=.csv.gz&id=EMP_TEMP_SEX_OCU_EST_NB_A',
'EES_TEES_SEX_OC2_NB_A.csv.gz':'https://rplumber.ilo.org/data/indicator?format=.csv.gz&id=EES_TEES_SEX_OC2_NB_A',
'EMP_TEMP_SEX_OC2_NB_A.csv.gz':'https://rplumber.ilo.org/data/indicator?format=.csv.gz&id=EMP_TEMP_SEX_OC2_NB_A',
'EES_TEES_ECO_OCU_NB_A.csv.gz':'https://rplumber.ilo.org/data/indicator?format=.csv.gz&id=EES_TEES_ECO_OCU_NB_A',
'ilotoc.csv':'https://rplumber.ilo.org/metadata/toc/indicator?format=.csv&lang=en',
'iloeco.gz':'https://rplumber.ilo.org/data/indicator?format=.csv.gz&id=EMP_TEMP_ECO_OCU_NB_A',
'ses53.json':'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/earn_ses22_53?sex=T&time=2022',
'ses03.json':'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/earn_ses22_03?sex=T&time=2022&age=TOTAL',
'tam24.json':'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sbs_sc_ovw?time=2024&indic_sbs=ENT_NR&indic_sbs=EMP_NR',
'tam25.json':'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sbs_sc_ovwn21?time=2025&indic_sbs=ENT_NR&indic_sbs=EMP_NR',
'oews25.zip':'https://www.bls.gov/oes/special-requests/oesm25in4.zip',
'cruce24.json':eu+'lfsa_eisn2?time=2024'+s,
'cruce25.json':eu+'lfsa_eisn2?time=2025'+s,
'cruce26.json':eu+'lfsq_eisn21?time=2026-Q3'+s,
'ocu24.json':eu+'lfsa_egai2d?time=2024'+s,
'ocu25.json':eu+'lfsa_egai2d?time=2025'+s,
'ses.json':eu+'earn_ses22_54?sex=T&time=2022',
'ilo.csv':'https://rplumber.ilo.org/data/indicator/table_of_contents',
'toc.xml':'https://ec.europa.eu/eurostat/api/dissemination/catalogue/toc/xml?lang=en',
'prueba24.json':eu+'sbs_sc_ovw?time=2024&geo=EU27_2020&indic_sbs=ENT_NR',
'prueba25.json':eu+'sbs_sc_ovwn21?time=2025&geo=EU27_2020&indic_sbs=ENT_NR',
}
def fetch(key):
    p=folder/key
    if p.exists():return
    try:
        r=requests.get(files[key],timeout=55)
        r.raise_for_status()
        desc=''
        if key.endswith('.json'):
            d=r.json()
            if not d.get('value'):raise ValueError(r.text[:125])
            desc=list(zip(d['id'],d['size']))
        if key.endswith('.zip'):assert r.content.startswith(b'PK')
        if len(r.content)<100 or b'<html' in r.content[:110].lower():raise ValueError(r.text[:110])
        p.write_bytes(r.content)
        print(key,len(r.content),desc,flush=True)
    except Exception as e:print(key,str(e)[:190],flush=True)
if __name__=='__main__':
    folder.mkdir(exist_ok=True)
    with concurrent.futures.ThreadPoolExecutor(5) as pool:list(pool.map(fetch,sys.argv[1:] or files))
