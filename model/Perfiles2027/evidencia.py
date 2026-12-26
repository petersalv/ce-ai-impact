"""Genera referencias de laboratorio auditables sin cambiar el catálogo común."""
from pathlib import Path
import json,csv,hashlib,statistics,collections,bisect
root=Path(__file__).parent
raw=root.parent/'IA2027'/'fuentes'
read=lambda f:json.loads(f.read_bytes())
def rows(f):
    with f.open(encoding='utf-8-sig',newline='') as h:yield from csv.DictReader(h)
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
D=read(root/'datos.json')
sources={}
lab={k:p['lab'] for k,p in D['profs'].items() if p.get('lab')}
# La equivalencia de 51-9162 es propia de ESCO 2514.4. No representa al grupo.
soc='15-1251'
series_raw={}
for name in ['ms','claude']:
    f=raw/(name+'.csv')
    sources[name]=sha(f)
    data={list(r.values())[0]:float(list(r.values())[2]) for r in rows(f)}
    series_raw[name]=data
    lab['2514'][name]=data[soc]
lab['2514'].update(grade='cercana',soc=[soc])
# Recalcular los rangos, sin conservar percentiles del cruce retirado.
base=sorted(p['ilo'] for p in lab.values())
for key in ['ms','claude']:
    s=sorted(p[key] for p in lab.values())
    for p in lab.values():
        pos=s.index(p[key])+(s.count(p[key])-1)/2
        p[key+'Rank']=pos/(len(s)-1)
        p[key+'Scale']=(base[int(pos)]+base[round(2*pos)-int(pos)])/2
socdata=collections.defaultdict(dict)
for series in ['1p_api','claude_ai']:
    f=root/'fuentes'/('aei_'+series+'.csv')
    meta=read(f.with_suffix('.json'))
    assert sha(f)==meta['extracto']
    sources[series]=meta
    for r in rows(f):
        if r['metric_id']!='ai_autonomy_mean':continue
        assert r['geo_id']=='GLOBAL' and r['hierarchy_level']=='0'
        code=r['node_external_id']
        value=float(r['value'])
        assert 1<=value<=5
        socdata[code][series+'_'+r['date_start'][:7]]=value
        socdata[code]['name']=r['node_name']
def med(xs):
    xs=list(xs)
    return statistics.median(xs) if xs else None
for c,p in lab.items():
    bysoc={}
    for code in p['soc']:
        # No ponderar más a un SOC por tener más subespecialidades O*NET.
        match=[v for k,v in socdata.items() if k[:7]==code]
        bysoc[code]={}
        for product in ['1p_api','claude_ai']:
            for mo in ['04','07','10']:
                key=product+'_2026-'+mo
                bysoc[code][key]=med(v[key] for v in match if key in v)
    p['autonomy']=bysoc
# Solo equivalencias exactas y únicas por URI, sin aproximar por texto.
uri={'http://data.europa.eu/esco/occupation/'+v['id']:k for k,v in D['esco'].items()}
links=collections.defaultdict(dict)
sources['cruce_esco']=sha(raw/'esco.csv')
with (raw/'esco.csv').open(encoding='utf-8-sig',newline='') as fp:
    for row in list(csv.reader(fp))[17:]:
        if row[-1]=='exactMatch' and row[3] in uri:
            links[uri[row[3]]][row[0]]=row[1]
bench={k:sorted(x[k] for x in lab.values()) for k in series_raw}
def position(key,v):
    a=bench[key]
    i,j=bisect.bisect_left(a,v),bisect.bisect_right(a,v)
    if i!=j:return (i+j-1)/2
    if i==0:return 0
    if i==len(a):return i-1
    return i-1+(v-a[i-1])/(a[i]-a[i-1])
special={}
for k,correspondence in links.items():
    if len(correspondence)!=1 or not D['profs'][k[:4]].get('tasks'):continue
    onet,title=next(iter(correspondence.items()))
    code=onet[:7]
    if any(code not in data for data in series_raw.values()):continue
    item={'soc':[code],'onet':onet,'title':title,'grade':'exacta'}
    for key,data in series_raw.items():
        value=item[key]=data[code]
        pos=position(key,value)
        i=int(pos)
        item[key+'Rank']=pos/(len(base)-1)
        item[key+'Scale']=base[i]+(pos-i)*(base[min(i+1,len(base)-1)]-base[i])
    item['autonomy']={code:{a:v for a,v in socdata.get(onet,{}).items() if a!='name'}}
    special[k]=item
print('ESCO con correspondencia específica',len(special))
# Rectificación de diciembre. Se conserva marzo como contraste histórico.
updated=root/'fuentes'/'aei_exposicion_dic26.csv'
latest={r['occ_code']:float(r['observed_exposure']) for r in rows(updated)}
assert latest.keys()==series_raw['claude'].keys()
sources['exposicion_dic26']={'url':'https://huggingface.co/datasets/Anthropic/EconomicIndex/resolve/f2c8dc763ffb71835f6d1a05b76cd4e67351c2a9/labor_market_impacts/2026_12/job_exposure.csv','sha256':sha(updated)}
for item in [*lab.values(),*special.values()]:
    item['claudeDec']=statistics.median(latest[c] for c in item['soc'])
out={'fuentes':sources,'labs':lab,'special':special}
(root/'evidencia.json').write_text(json.dumps(out,ensure_ascii=False,sort_keys=True,separators=(',',':')),encoding='utf8',newline='\n')
print('Cruces revisados',len(lab))

