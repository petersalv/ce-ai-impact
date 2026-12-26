"""Resolve labels by classification, revision and code. No network or translation service."""
import csv,io,json,re,hashlib
from pathlib import Path
R=Path(__file__).resolve().parents[1]
T=R/'Tools'
E=R/'output'
A=E/'data'
for directory in [E,A,E/'methods']:directory.mkdir(exist_ok=True)
def load(p):return json.loads(Path(p).read_bytes())
def sha(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for block in iter(lambda:f.read(1024*1024),b''):h.update(block)
 return h.hexdigest()
def save(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2,allow_nan=False),encoding='utf8',newline='\n')
def out(path,rows):
 with path.open('w',encoding='utf-8-sig',newline='') as f:csv.writer(f,delimiter=';').writerows(rows)
pages={'Inicio.html':'index.html','Empleo en Europa.html':'Employment.html','Composición profesional de las empresas.html':'Workforce.html','Perfiles e IA 2027.html':'Occupations.html','Impacto fiscal UE-27.html':'Revenue.html','Paro UE-27 2027.html':'Unemployment.html','Paro y déficit 2027.html':'Budget.html','Morosidad hipotecaria 2027.html':'Mortgages.html'}
def page(k):
 path=T/'reference'/(k+'.source') if k in pages else R/k
 text=path.read_bytes().decode('utf8')
 before,tail=text.split('<script>')
 head,tail=tail.split('=',1)
 data,i=json.JSONDecoder().raw_decode(tail)
 script,after=tail[i:].split('</script>')
 return before,head,data,script,after
emp=page('Empleo en Europa.html')[2]
areas=load(R/'Composicion/fuentes/ocu24.json')['dimension']
countries=areas['geo']['category']['label'].copy()
countries.update({'EU27_2020':'European Union (EU-27)','DE':'Germany','TR':'Türkiye','XK':'Kosovo','UK':'United Kingdom','MK':'North Macedonia','ES':'Spain','FR':'France','NL':'Netherlands','MD':'Moldova','AL':'Albania','BA':'Bosnia and Herzegovina','LI':'Liechtenstein','UA':'Ukraine','ME':'Montenegro','RS':'Serbia','IS':'Iceland','NO':'Norway','CH':'Switzerland','CZ':'Czechia','EL':'Greece','IT':'Italy','CY':'Cyprus'})
assert emp['names'].keys()<=countries.keys()
groups={k[2:]:v for k,v in areas['isco08']['category']['label'].items() if k.startswith('OC')}
en={v:countries[g] for g,v in emp['names'].items()}
en['Unión Europea']='European Union'
profiles=load(R/'Perfiles2027/datos.json')
isco={k:v['en'] for k,v in profiles['profs'].items()}
esco={k:v['preferredLabel']['en'] for v in load(R/'Perfiles2027/fuentes/esco121.json')['_embedded']['results'] for k in [v['code']]}
assert len(isco)==436 and len(esco)==3039 and all(profiles['esco'][k]['en']==v for k,v in esco.items())
nace={y:{c:t[2] for c,t in emp['series'][7-i]['codes'].items()} for i,y in enumerate([2024,2025])}
for i,y in enumerate(load(R/'Composicion/datos.json')['years']):
 assert set(y['names'])==set(nace[2024+i])
 assert all(v==emp['series'][7-i]['codes'][c][0] and nace[2024+i][c] for c,v in y['names'].items())
sizes={'Todos los tamaños':'All sizes','Micro · 0–9':'Micro · 0–9','Pequeña · 10–49':'Small · 10–49','Mediana · 50–249':'Medium · 50–249','Grande · 250 o más':'Large · 250 or more','1 ocupado':'1 person employed','1.000 o más':'1,000 or more','Autónomo sin asalariados':'Self-employed without employees'}
en.update(sizes)
en.update({'agregado':'aggregate','sin desglose':'no breakdown','división':'division','clase':'class','grupo':'group','correspondencia':'crosswalk','aproximados':'estimated','locales':'local','sin base':'no data','simulación':'simulation','todos':'all'})
def dec(s):return s.replace(',','.') if re.fullmatch(r'-?\d+,\d+(?:e[+-]?\d+)?',s,re.I) else s
def source(s):
 for k,v in [('Países UE','EU countries'),('conjunto empresarial','business economy'),('OIT','ILO'),('transferencia de','transferred from'),('pesos SBS','SBS weights'),('Perfil compartido','Shared profile'),('cuenta propia sin asalariados','self-employed without employees'),*sizes.items()]:s=s.replace(k,v)
 return s
if __name__=='__main__':
 print({g:countries[g] for g in emp['names']})
 dictionary=[['classification','code','english_name','reference']]
 dictionary.extend(['ISCO-08',k,v,'ILO task workbook' if 'tasks' in profiles['profs'][k] else 'ISCO-08 directory'] for k,v in isco.items())
 dictionary.extend(['ESCO 1.2.1',k,v,'https://data.europa.eu/esco/occupation/'+profiles['esco'][k]['id']] for k,v in esco.items())
 for y,t in nace.items():
  for k,v in t.items():
   ref='Project aggregate of divisions 95 and 96' if (y,k) in [(2024,'S'),(2025,'T')] else 'Eurostat SBS '+str(y)
   dictionary.append(['NACE 2' if y==2024 else 'NACE 2.1',k,v,ref])
 out(A/'classification-labels.csv',dictionary)
