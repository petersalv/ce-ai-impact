"""Reduce los cuatro ficheros masivos de ILOSTAT a las celdas que usa ajustar.py.
Uso: python extraer_asalariados.py [carpeta con los .csv.gz; por defecto, fuentes]"""
import csv,gzip,hashlib,json,re,sys
from pathlib import Path
root=Path(__file__).parent
PAISES=dict(zip('AUT BEL BGR CYP CZE DEU DNK EST GRC ESP FIN FRA HRV HUN IRL ITA LTU LUX LVA MLT NLD POL PRT ROU SWE SVN SVK'.split(),'AT BE BG CY CZ DE DK EE EL ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK'.split()))
SERIES={'EES_TEES_SEX_OC2_NB_A':'OC2','EMP_TEMP_SEX_OC2_NB_A':'OC2','EES_TEES_ECO_OCU_NB_A':'ECO','EMP_TEMP_ECO_OCU_NB_A':'ECO'}
def rows(folder,name,kind):
    with gzip.open(folder/(name+'.csv.gz'),'rt',encoding='utf-8-sig',newline='') as f:
        for r in csv.DictReader(f):
            if r['ref_area'] not in PAISES or not r['obs_value']:continue
            # Eslovaquia no publica 2024 a dos dígitos: se conserva también 2023.
            if r['time']!='2024' and not (kind=='OC2' and r['ref_area']=='SVK' and r['time']=='2023'):continue
            if kind=='OC2':
                if r['sex']!='SEX_T' or not re.fullmatch('OC2_ISCO08_[1-9][0-9]',r['classif1']):continue
                yield [name,PAISES[r['ref_area']],r['time'],'',r['classif1'][-2:],r['obs_value'],r['obs_status']]
            elif re.fullmatch('ECO_ISIC4_[A-U]',r['classif1']) and re.fullmatch('OCU_ISCO08_[1-9]',r['classif2']):
                yield [name,PAISES[r['ref_area']],r['time'],r['classif1'][-1],r['classif2'][-1],r['obs_value'],r['obs_status']]
if __name__=='__main__':
    folder=Path(sys.argv[1]) if len(sys.argv)>1 else root/'fuentes';out=[];meta={}
    for name,kind in SERIES.items():
        out+=sorted(rows(folder,name,kind))
        meta[name]=dict(url='https://rplumber.ilo.org/data/indicator?format=.csv.gz&id='+name,sha256=hashlib.sha256((folder/(name+'.csv.gz')).read_bytes()).hexdigest(),downloaded='2026-12-22')
    with (root/'fuentes/ilo_asalariados.csv').open('w',encoding='utf8',newline='') as f:
        w=csv.writer(f,delimiter=';',lineterminator='\n');w.writerow('serie geo periodo seccion_isic4 ciuo miles marca'.split());w.writerows(out)
    (root/'fuentes/ilo_asalariados.json').write_text(json.dumps(meta,indent=1),encoding='utf8',newline='\n')
    print(len(out),'celdas')
