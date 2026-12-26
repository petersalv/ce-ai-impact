"""Crea un conjunto estrictamente ocupacional. Solo necesita la biblioteca estándar."""
from pathlib import Path
import collections, json, statistics, hashlib, csv, sys
root=Path(__file__).resolve().parent
v1=root.parent/'IA2027'
read=lambda f:json.loads(f.read_bytes())
def put(name,obj):
 (root/name).write_text(json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(',',':')),encoding='utf8',newline='\n')
hashfile=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
raw=v1/'fuentes'
# Reports that are linked but not redistributed. The hash identifies the copy that was read.
absent=read(root/'fuentes'/'no_incluidos.json')
esco=root/'fuentes'/'esco121.json'
v=read(v1/'base.json')
data=read(raw/'perfiles.json')
def stat(code,kind='EMP'):
 i=0
 for a in data['id']:
  dic=data['dimension'][a]['category']['index']
  i=i*len(dic)+dic[dict(wstatus=kind,isco08=code).get(a,next(iter(dic)))]
 return round(data['value'][str(i)]*1000)
assert stat('TOTAL')==210391200
groups=v['major']
for k,g in groups.items():
 g.update(n=stat('OC'+k),aut=stat('OC'+k,'SELF'))
groups['0']={'name':'Fuerzas armadas','n':stat('OC0')}
national={'n':stat('TOTAL'),'aut':stat('TOTAL','SELF'),'unknown':stat('NRP')}
assert sum(g['n'] for g in groups.values())+national['unknown']==national['n']
# Mapeo manual prudente según la función principal. No se asigna un sector.
# El valor es la suma de las tres bandas de reducción de 17C (% de encuestados).
fn={
 'atencion':['Operaciones de servicio',44,'4222 4223 4225 4229'],
 'logistica':['Gestión de la cadena de suministro',38,'1324 3323 3331 4321 4323'],
 'ventas':['Marketing y ventas',31,'1221 1222 1420 2431 2432 2433 2434 3321 3322 3324 5222 5242 5243 5244'],
 'software':['Ingeniería de software',36,'2512 2513 2514 2519'],
 'personas':['Recursos humanos',35,'1212 2423 2424 3333 4416'],
 'produccion':['Fabricación',37,'1321 2141 3122 4322'],
 'tic':['Informática',37,'1330 2511 2521 2522 2523 2529 3511 3512 3513 3514'],
 'finanzas':['Estrategia y finanzas corporativas',32,'1211 1213 2413 2421'],
 'conocimiento':['Gestión de conocimiento',28,'2622'],
 'riesgos':['Gestión de riesgos',27,''],
 'producto':['Desarrollo de producto o servicio',30,'1223 2163']
}
# 17C, en orden de reducción prevista >20 %, 11–20 % y 3–10 %.
bands={'atencion':[8,11,25],'logistica':[6,6,26],'ventas':[5,6,20],
       'software':[8,11,17],'personas':[7,8,20],'produccion':[5,9,23],
       'tic':[4,5,28],'finanzas':[6,7,19],'conocimiento':[5,8,15],
       'riesgos':[3,8,16],'producto':[6,8,16]}
assert all(sum(bands[k])==v[1] for k,v in fn.items())
# BCG, figuras 5 y 6. Solo ejemplos con equivalente ocupacional identificable.
bcg={'2413':'sustitución','4222':'sustitución','3321':'divergencia','3512':'divergencia',
     '2512':'ampliación','2611':'ampliación','3212':'apoyo','3256':'apoyo',
     '2211':'limitada','2212':'limitada','2330':'limitada','2341':'limitada'}
# ESCO, tabla 1 del informe europeo de OpenAI. Sin extensión del ejemplo a toda una familia.
oai={'3333.1':'Presión de automatización','4225.1':'Presión de automatización',
'4221.7':'Posible expansión de demanda','2433.3':'Posible expansión de demanda',
'2221.2':'Atención humana esencial','2330.1.10':'Interacción humana esencial',
'2635.3.9':'Interacción humana esencial','3412.2':'Responsabilidad humana esencial'}
deloitte={'2514':1,'2512':2,'2513':3,'2643':4,'2641':5,'4120':11,'2611':115,'2221':167,
          '7121':275,'9312':276,'7114':277,'8183':278,'9111':279}
p=v['profs']
for k,(name,signal,codes) in fn.items():
 for c in codes.split():
  assert not p[c].get('mc')
  p[c]['mc']=k
for c,b in bcg.items():p[c]['bcg']=b
for c,b in deloitte.items():p[c]['del']=b
for c,z in p.items():
 if 'lab' in z:assert abs(statistics.mean(t[0] for t in z['tasks'])-z['lab']['ilo'])<1e-10
names={'0110':'Oficiales de las fuerzas armadas','0210':'Suboficiales de las fuerzas armadas','0310':'Otros rangos de las fuerzas armadas','1439':'Otros directores de servicios','3139':'Otros técnicos de control de procesos','3435':'Otros profesionales de apoyo artístico y cultural','5249':'Otros vendedores','7319':'Otros artesanos','8189':'Otros operadores de instalaciones fijas y máquinas'}
assert names.keys()==v['missing'].keys()
for c,n in names.items():
 members=[]
 if c[0]!='0':
  for digits in [3,2,1]:
   members=sorted(k for k in v['profs'] if k.startswith(c[:digits]) and 'tasks' in v['profs'][k])
   if members:break
  assert members
 p[c]=dict(name=n,en=v['missing'][c],refs=members,ancestor=members and c[:digits] or '')
with (raw/'ciuo.csv').open(encoding='cp1252') as f:
 ids={r['unit'] for r in csv.DictReader(f) if r['ISCO_version']=='ISCO-08'}
assert set(p)==ids and len(p)==436
desc=read(esco)
uc={}
for j in desc['_embedded']['results']:
 code=j['code']
 assert code[:4] in p and code not in uc and j['preferredLabel']['es']
 uc[code]=dict(es=j['preferredLabel']['es'],en=j['preferredLabel']['en'],id=j['uri'].split('/')[-1])
 if code in oai:uc[code]['oa']=oai[code]
assert len(uc)==desc['total']==3039 and set(oai)<=set(uc) and len({x['id'] for x in uc.values()})==3039
from consultoras import add_evidence
refs,compare=add_evidence(p,raw)
base=dict(studies=refs,compare=compare,profs=p,esco=uc,families=groups,sub=v['group'],us=v['us'][:2],fn={k:[a,b,bands[k]] for k,(a,b,c) in fn.items()},national=national)
ce=read(root/'referencias2026.json')
assert ce['sha256']==absent['tp087_en.pdf']
put('datos.json',base)
sources={k:v for k,v in read(v1/'procedencia.json').items() if k in ['isco','horasi','uso','ciuo.csv','oit.xlsx','ms.csv','claude.csv','esco_11.json','esco.csv']}
for k,o in sources.items():
 assert hashfile(raw/(k if '.' in k else k+'.json'))==o['sha256']
sources['perfiles']={'url':'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/lfsq_egais?geo=EU27_2020&sex=T&age=Y_GE15&time=2026-Q3','sha256':hashfile(raw/'perfiles.json')}
from obtener import urls
sources['comprobacion_uso2026']={'url':'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/isoc_ai_iaiu?geo=EU27_2020&time=2026&indic_is=I_IUAIWP&unit=PC_IND','fecha':'2026-12-16','sha256':hashfile(root/'fuentes'/'uso2026.json')}
for k,u in urls.items():
 path=root/'fuentes'/k
 sources[k]=dict(url=u,sha256=hashfile(path) if path.exists() else absent.get(k))
sources['derivados']={x.relative_to(root.parent).as_posix():hashfile(x) for x in (v1/'base.json',v1/'contraste.py',root/'preparar.py',root/'consultoras.py',root/'datos.json')}
sources['estudios_por_puesto']=refs
sources['referencias2026.json']={'url':ce['url'],'sha256':hashfile(root/'referencias2026.json')}
put('procedencia.json',sources)
print('Contraste de familia',sum('comparison' in x for x in p.values()))
print(national)
print('clases por disponibilidad de laboratorios y consultoras',collections.Counter(('lab'in r,bool(r.get('studies'))) for r in p.values() if 'tasks'in r))
print('ESCO',collections.Counter('OIT' if 'tasks' in p[k[:4]] else 'padre' if p[k[:4]]['refs'] else 'sin base' for k in uc))
print('CIUO residuales',[(k,v['ancestor']) for k,v in p.items() if 'refs'in v])
