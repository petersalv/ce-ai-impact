"""Extrae las variables de entrada. Python 3.10+, biblioteca estándar."""
from pathlib import Path
import collections, json, statistics, csv, zipfile, hashlib, re, xml.etree.ElementTree as ET
from obtener import folder,urls,root
here=folder.parent
prior=here.parent
old=prior/'Datos y metodología Eurostat'/'fuentes'
eu='EU27_2020'
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_bytes())
def write(p,x):p.write_text(json.dumps(x,ensure_ascii=False,separators=(',',':')),encoding='utf8',newline='\n')
used={}
def dataset(k):
    p=(old if k=='asal21' else folder)/(k+'.json')
    d=load(p)
    u=urls.get(k,'lfsq_eegan21?sex=T&time=2026-Q3&time=2026-Q2')
    used[k]=dict(url=root+u,desc=d['label'],fecha=d['updated'][:10],sha256=digest(p))
    return d
def at(d,**flt):
    n=0
    for axis in d['id']:
        m=d['dimension'][axis]['category']['index']
        if axis not in flt: assert len(m)==1,axis
        n=n*len(m)+m[flt.get(axis,next(iter(m)))]
    assert not(set(flt)-set(d['id']))
    return d['value'].get(str(n)),d.get('status',{}).get(str(n),'')
def label(d,axis):return d['dimension'][axis]['category']['label']
def raw(k):
    used[k]=dict(url=urls[k],sha256=digest(folder/k))
    return folder/k
# Leemos exclusivamente los campos de códigos, textos de tareas y puntuaciones de la OIT.
def profiles():
    with zipfile.ZipFile(raw('oit.xlsx')) as z:
        lookup=[''.join(t.itertext()) for t in ET.fromstring(z.read('xl/sharedStrings.xml'))]
        rows=ET.fromstring(z.read('xl/worksheets/sheet1.xml')).find('{*}sheetData')
        data={}
        for row in rows[1:]:
            fields={c.get('r')[0]:(lookup[int(c.findtext('{*}v'))] if c.get('t')=='s' else c.findtext('{*}v')) for c in row if c.get('r')[0] in 'CDEFNOQST'}
            p=data.setdefault(fields['C'],dict(name=fields['D'],score=float(fields['Q']),sd=float(fields['S']),grad=fields['T'],tasks=[]))
            p['tasks'].append([float(fields['N']),fields['F'].strip(),fields['O']])
    assert len(data)==427 and sum(len(p['tasks']) for p in data.values())==3265
    with raw('ciuo.csv').open(encoding='cp1252') as f:
        ids={r['unit']:r['description'] for r in csv.DictReader(f) if r['ISCO_version']=='ISCO-08'}
    assert set(data)<=set(ids)
    for c,p in data.items():
        p['tasks'].sort(key=lambda t:-t[0])
        assert all(0<=row[0]<=1 for row in p['tasks'])
    return data,{c:ids[c] for c in ids.keys()-data.keys()}
profs,missing=profiles()
for line in (here/'etiquetas.txt').read_text(encoding='utf8').splitlines():
    sub,names=line.split(' ',1)
    codes=sorted(c for c in profs if c.startswith(sub))
    for c,es in zip(codes,names.split('|'),strict=True):
        profs[c]['en'],profs[c]['name']=profs[c]['name'],es
assert all('en' in o for o in profs.values())
from contraste import contrast
contrast(profs,raw)
fam=('Dirección y gerencia|Profesionales científicos e intelectuales|Técnicos y profesionales de apoyo|Personal administrativo|Servicios y ventas|Agricultura y pesca cualificadas|Oficios y artesanía|Operadores y ensambladores|Ocupaciones elementales').split('|')
subs=('Alta dirección y legisladores|Dirección administrativa y comercial|Dirección de producción y servicios especializados|Dirección de hostelería, comercio y otros servicios|Ciencia e ingeniería|Salud|Docencia|Empresas y administración|Tecnologías de la información y la comunicación|Derecho, ciencias sociales y cultura|Apoyo en ciencia e ingeniería|Apoyo sanitario|Apoyo en empresas y administración|Apoyo jurídico, social y cultural|Técnicos de informática y comunicaciones|Oficinistas y operadores de teclado|Atención al cliente|Registros contables y de materiales|Otro personal administrativo|Servicios personales|Ventas|Cuidados personales|Servicios de protección|Agricultura y ganadería comerciales|Silvicultura, pesca y caza comerciales|Actividades de subsistencia|Construcción y acabados|Metal y maquinaria|Artesanía e impresión|Electricidad y electrónica|Alimentación, madera, textil y otros oficios|Operadores de instalaciones fijas|Ensambladores|Conductores y operadores móviles|Limpieza y asistencia|Peones agrícolas, forestales y pesqueros|Peones de minería, construcción, industria y transporte|Ayudantes de cocina|Ventas y servicios ambulantes|Recogida de residuos y otras ocupaciones elementales').split('|')
isco=dataset('isco')
hours=dataset('horasi')
subkeys=[c[2:] for c in label(isco,'isco08') if len(c)==4 and c[2]!='0']
assert len(subkeys)==len(subs)==40
group={k:dict(name=n,n=at(isco,isco08='OC'+k)[0]) for k,n in zip(subkeys,subs)}
major={}
for i,n in enumerate(fam,1):
    g=str(i)
    h=at(hours,age='Y_GE15',isco08='OC'+g,wstatus='EMP',worktime='TOTAL')[0]
    major[g]=dict(name=n,h=h)
    keys=[x for x in group if x[0]==g]
    for key in keys:
        if group[key]['n'] is None:
            assert key=='63'
            group[key]['imputed']=True
            # Solo para ponderaciones internas, residuo de la familia.
            group[key]['n']=round(at(isco,isco08='OC'+g)[0]-sum(group[x]['n'] or 0 for x in keys),1)
    assert all(group[x]['n']>0 for x in keys)
use=dataset('uso')
us=[at(use,ind_type=c,indic_is='I_IUAIWP',unit='PC_IND')[0] for c in ['ISCO0_5','ISCO6_9','SAL_SELF_FAM']]
assert us==[27.59,5.3,21.8]
local=prior/'Tools/reference/Empleo en Europa.html.source'
series=json.JSONDecoder().raw_decode(local.read_text(encoding='utf8').split('const {names,series}=',1)[1])[0]['series']
used['base']={'sha256':digest(local),'url':'../Empleo en Europa.html','series':[x['api'] for x in series]}
def distribution(rev):
    cur=rev=='21'
    cr=dataset('cruce' if cur else 'cruce25')
    ai=dataset('ia' if cur else 'ia25')
    aut=dataset('auto' if cur else 'auto25')
    sal=dataset('asal21' if cur else 'asal25')
    hs=dataset('horas21') if cur else None
    ax='nace_r2_1' if cur else 'nace_r2'
    sections={}
    for c in label(cr,ax):
        extra={ax:c}
        net=at(cr,**extra,isco08='TOTAL')[0]
        if not net:continue
        obs=[at(cr,**extra,isco08='OC'+g) for g in major]
        selfn=at(aut,**extra,wstatus='SELF')
        emp=at(sal,**extra,**({'age':'Y_GE15','geo':eu,'time':'2026-Q3'} if cur else {}))
        sections[c]=dict(n=net,mix=[v for v,f in obs],low=[str(i+1) for i,(v,f) in enumerate(obs) if f and v],aut=selfn,emp=emp,weekly=at(hs,**extra,wstatus='EMP',worktime='TOTAL')[0] if cur else None)
    dig={}
    for c in label(ai,ax):
        z=[at(ai,**{ax:c},**({'ai_tech':a,'unit':'PC_ENT'} if cur else {'indic_is':'E_AI_T'+a}))[0] for a in ('NLG','PVSG')]
        if None not in z:dig[c]=z
    return dict(sec=sections,dig=dig,ref='C10-T951_X_L' if cur else 'C10-S951_X_K')
snap={'21':distribution('21'),'2':distribution('2')}
def proxy(c,rev):
    m=snap[rev]['dig']
    g=c[0]
    if c in m:return c
    if not re.fullmatch('[A-Z][0-9]{2,4}',c):return g if g in m else ''
    if c[:4] in m:return c[:4]
    if c[:3] in m:return c[:3]
    div=int(c[1:3])
    for agg in m:
        r=re.fullmatch(g+r'(\d{2})[-_]'+g+r'(\d{2})(?:_X_'+g+r'(\d{2}))?',agg)
        if r and int(r[1])<=div<=int(r[2]) and str(div)!=r[3]:
            if agg in ['C10-C18','C26-C33','C27_C28']:continue
            if agg=='C19-C23' and c[:3] in ['C22','C23']:continue
            return agg
    return g if g in m else ''
tables={}
for idx,levels in [(3,['s','d']),(4,['s25','d25','g25']),(5,['s24','d24','g24','c24']),(1,['','a64'])]:
    ser=series[idx]
    rev=ser['rev'].replace('.','')
    for j,key in enumerate(levels,1):
        if not key:continue
        items=[]
        for c,(name,lev,eng) in ser['codes'].items():
            if lev!=j or c=='NRP':continue
            v,flag=ser['geo'][eu][c]
            if key=='a64':v,flag=None,''
            sec=c[0]
            assert sec in snap[rev]['sec']
            items.append(dict(c=c.replace('*',''),name=name,s=sec,a=proxy(c,rev),n=v,flag=flag))
        tables[key]=dict(rev=rev,items=items)
assert [len(tables[k]['items']) for k in ('s','d','g25','c24','a64')]==[22,87,251,547,64]
assert snap['21']['sec']['TOTAL']['n']==210391.2
for s in tables['s']['items']:
    assert s['n']==round(snap['21']['sec'][s['s']]['n']*1000)
print('Cobertura',[(k,len(x['items']),sum(bool(r['a']) for r in x['items'])) for k,x in tables.items()])
print('ISCO sin puntuación',missing)
write(here/'base.json',dict(profs=profs,missing=missing,major=major,group=group,us=us,snap=snap,tables=tables))
write(here/'procedencia.json',used)
