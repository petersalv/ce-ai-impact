from translate import *
import shutil
names='examples-spain soc-isco workforce-summary enterprises-2024 enterprises-2025 revenue-real-estate-example revenue-detail revenue-countries revenue-occupations revenue-sections revenue-brackets mortgage-bank-panel mortgage-countries mortgage-summary mortgage-housing-panel unemployment-ameco unemployment-countries unemployment-occupations unemployment-sections exposure-high exposure-isco exposure-esco budget-crosswalk budget-education budget-occupations budget-inputs budget-countries'.split()
# Same order on every system. The pairing with names depends on it.
files=sorted(R.glob('*/*.csv'),key=lambda p:p.relative_to(R).as_posix().lower())
mapping=dict(zip(files,names,strict=True))
links={p.relative_to(R).as_posix():'data/'+s+'.csv' for p,s in mapping.items()}
links.update({'Composicion/Composicion_2024.zip':'data/workforce-2024.zip','Composicion/Composicion_2025.zip':'data/workforce-2025.zip','LEEME.md':'README.md','Hipotecas/fuentes/eba.csv':'data/eba.csv','Hipotecas/fuentes/bsi_202606.csv':'data/bsi_202606.csv','Paro2027/fuentes/ameco1.zip':'data/ameco1.zip',**pages})
sources={'Composicion':'workforce','Perfiles2027':'exposure','Fiscal':'revenue','Hipotecas':'mortgage','Paro2027':'unemployment','Social2027':'budget'}
for k,n in sources.items():links[k+'/procedencia.json']='data/'+n+'-sources.json'
def read(p):
 with p.open(encoding='utf-8-sig',newline='') as f:yield from csv.reader(f,delimiter=';')
def rows(p,n):
 it=read(p)
 h=next(it)
 yield [fields[x] for x in h]
 for line in it:
  assert len(line)==len(h)
  r=[tr(dec(x)) for x in line]
  if n.startswith('enterprises'):
   t=nace[int(r[3])]
   for i in [6,8,10,12]:
    if r[i]:r[i+1]='Official total' if r[i]=='TOTAL' else t[r[i]]
  elif n.startswith('exposure'):
   r[1]=esco[r[0]] if '.' in r[0] else isco[r[0]]
   r[3]=isco[r[2]]
  elif n=='revenue-real-estate-example':r[4]=groups[r[3][0]]+' · unspecified' if 'xx' in r[3] else isco[r[3]]
  elif n in ('revenue-detail','revenue-sections','unemployment-sections'):r[3]=nace[2024][r[2]]
  elif n in ('revenue-occupations','unemployment-occupations'):r[3]=isco[r[2]]
  if n=='revenue-detail':r[5]=isco[r[4]]
  if 'pais' in h and n!='unemployment-ameco' and r[0] in countries:r[h.index('pais')]=countries[r[0]]
  yield r
def provenance():
 for k,n in sources.items():
  p=R/k/'procedencia.json'
  urls={};hashes={};dates={}
  def visit(x,path):
   if isinstance(x,dict):
    for a,v in x.items():visit(v,path+'/'+a)
   if isinstance(x,list):
    for i,v in enumerate(x):visit(v,path+'/'+str(i))
   if isinstance(x,str):
    if x.startswith('http'):urls[path]=x
    if re.fullmatch('[a-f0-9]{64}',x):hashes[path]=x
    if re.match(r'^20\d\d-\d\d-\d\d',x):dates[path]=x
  visit(load(p),'')
  save(A/(n+'-sources.json'),dict(source_manifest_sha256=sha(p),key_convention='Original paths retained as source identifiers.',urls=urls,sha256=hashes,dates=dates))
 for k,v in links.items():
  if '/fuentes/' in k:
   if v.endswith('/eba.csv'):
    it=read(R/k);next(it);out(E/v,[['geo','jun25','mar26_revised','jun26','mar26_initial'],*it])
   else:shutil.copyfile(R/k,E/v)
if __name__=='__main__':
 for p,n in mapping.items():
  print(n,flush=True)
  out(A/(n+'.csv'),rows(p,n))
 provenance()
