from catalogue import *
keys=load(T/'keys.json')
ui={keys[int(i)]:v for i,v in load(T/'ui.json').items()}
fields=dict(zip(load(T/'fields.json'),(T/'columns.txt').read_text().split(),strict=True))
groups['0']='Armed forces occupations'
w=page(list(pages)[2])[2]
en.update(ui)
en.update({'sin total de contraste':'no comparable total','parcial':'partial','diferencia con total publicado':'differs from published total','Otros':'Other','UE-27':'EU-27','División':'Division','Clase':'Class','Sector · muestra limitada':'Industry · limited sample','Sector y tamaño':'Industry and size','División británica':'UK division','Fuera del intervalo fiscal publicado':'Outside the published tax range','Media de familia profesional':'Occupational group mean','Sin cifra pública de asalariados':'No published employee count','cercana':'close','Solo OIT':'ILO only','Referencia superior':'Parent group','Sin autonomía':'No autonomy data','Sin estimación':'Unscored','Básico · CINE 0–2':'Low · ISCED 0–2','Medio · CINE 3–4':'Medium · ISCED 3–4','Superior · CINE 5–8':'Tertiary · ISCED 5–8','Sin asignar':'Unassigned','Personal administrativo y de oficina':groups['4'],'superior':'above average','inferior':'below average','en la media':'average','CIUO':'ISCO'})
def pair(values,labels):
 en.update(zip(values,labels.split('|'),strict=True))
pair([x[0] for x in w['examples']],'Call centre|Translation agency|Accounting and tax advisory firm|Software development|Studio with three graphic designers|Advertising agency|Law firm|Freight transport|Hotel|Restaurant')
pair([x[0] for x in profiles['compare'].values()],'Management|Business and finance|Computing and mathematics|Architecture and engineering|Natural and social sciences|Community and social services|Legal|Education and libraries|Arts, sports and media|Healthcare practitioners and technical occupations|Healthcare support|Protective services|Food preparation and serving|Cleaning and grounds maintenance|Personal services|Sales|Administrative support|Farming, fishing and forestry|Construction and extraction|Installation, maintenance and repair|Production|Transport and material moving')
pair([x[0] for x in profiles['fn'].values()],'Service operations|Knowledge management|Strategy and corporate finance|Supply chain management|Human resources|Manufacturing|Product or service development|Risk management|Software engineering|Information technology|Marketing and sales')
for c,v in profiles['families'].items():en[v['name']]=groups[c]
for c,v in profiles['sub'].items():en[v['name']]=groups[c]
for c,v in w['sub'].items():en[v]=groups[c]
for obj,labels in zip(page(list(pages)[3])[2]['benchmarks'],[
 'Graphic design|Graphic-Design-Bench · April 2026|Layout, typography, infographics, templates and animation.|In 50 tasks, general understanding was stronger than spatial accuracy, vector generation or fine typography.|This preprint does not test negotiation, client approval or every tool available at year end.',
 'Programming and development|METR · November 2026, section 3.A.1|Rebuilding programs from specifications and verifiable tests.|METR reports that Opus 5.5 solved 77% of medium and large programs in the MirrorCode subset.|Verifiability matters. This percentage cannot be read as a share of a programmer’s work.|MirrorCode design · Epoch AI and METR',
 'Written translation|WMT26 · ACL, results, p. 896|Human evaluation of document translation across 23 language pairs.|Results for 46 systems varied by language and domain. Top scores per pair were higher for software than social media.|A single score cannot be applied to all languages, simultaneous interpreting or sign language.|ACL Anthology record']):
 pair([obj[a] for a in ('area','source','tested','finding','limit','extraTitle') if a in obj],labels)
def tr(x):
 if x=='personas':return x
 if x in en:return en[x]
 if x.startswith('El ejemplo de este puesto'):return 'This example is classified as “'+en[x.split('«')[1].split('»')[0]]+'”. Divergence combines pressure on entry-level positions with continuing demand for advanced roles.'
 for prefix,label in comments.items():
  if x.startswith(prefix):return label
 return x.replace('heredada de ','inherited from ').replace('Irlanda (','Ireland (').replace('paro23 ','unemployment23 ').replace('paro ','unemployment ')
def rec(d):
 if isinstance(d,dict):return {k:rec(v) for k,v in d.items()}
 if isinstance(d,list):return [rec(v) for v in d]
 return tr(d) if isinstance(d,str) else d
def data(k,d):
 n=pages[k]
 if n=='Employment.html':
  for series in d['series']:
   for v in series['codes'].values():v[0]=v[2]
  d['names']={c:countries[c] for c in d['names']}
  return d
 if n=='Workforce.html':
  d['names']=[isco[c] for c in d['jobs']]
  d['exact']={c:esco[c] for c in d['exact']}
  for i,y in enumerate(d['years']):y['names']=nace[2024+i]
  d['fam']=[groups[str(i+1)] for i in range(len(d['fam']))]
 if n=='Occupations.html':
  for c,v in d['profs'].items():v['name']=isco[c]
  for c,v in d['esco'].items():v['es']=esco[c]
 if n=='Revenue.html':
  for c,v in d['profiles'].items():v['name']=isco[c]
  d['sections']={c:nace[2024][c] for c in d['sections']}
 if n=='Unemployment.html':
  for field,labels in [('sectores',nace[2024]),('perfiles',isco)]:
   for rows in d[field].values():
    for row in rows:row['nombre']=labels[row['codigo']]
 return rec(d)
comments={'En enseñanza secundaria':'Secondary teaching shows little demand reduction from automation and more time for students.','En atención al cliente':'Customer service may need fewer entry-level representatives and more specialists. SOC 43-4051 corresponds to ESCO 4225.1.','La atención física':'Hands-on care and procedures requiring dexterity limit substitution for nursing assistants.','Los cuidados personales':'Personal care requires real-time adaptation and direct contact. The home care match is approximate.','En mecánica de automóviles':'AI supports automotive diagnostics and documentation. Mechanics still carry out repairs.','Para conductores de camión':'Heavy truck drivers still drive and handle loads. Assistants may reduce coordination work.'}
en.update({'limitada':'limited','sustitución':'substitution','ampliación':'augmentation','apoyo':'support','divergencia':'divergence','Gráficos 5 y 6, pp. 10–14':'Figures 5 and 6, pp. 10–14','Gráfico 14, panel 3':'Figure 14, panel 3','Gráfico 14, panel 4':'Figure 14, panel 4','16 de julio, contratación y demanda':'16 July, hiring and demand','paro':'unemployment','paro23':'unemployment23'})
en.update({'Posible expansión de demanda':'Potential demand growth','Presión de automatización':'Automation pressure','Página 25':'Page 25','Página 26':'Page 26','Interacción humana esencial':'Human interaction essential','Atención humana esencial':'Human care essential'})

