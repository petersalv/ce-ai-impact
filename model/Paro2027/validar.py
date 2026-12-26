"""Contraste independiente de la publicación, desde las series originales y las cuotas."""
import csv, json, zipfile, hashlib, io
from collections import Counter
from decimal import Decimal as D
from pathlib import Path
if not __debug__: raise RuntimeError('No usar -O')
P=Path(__file__).resolve().parent
R=P.parent
EU='EU27_2020'
def read(path):return json.loads(path.read_bytes())
def rows(path):
    with path.open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f,delimiter=';'))
def number(s):return D(str(s).replace(',','.'))
def check(x,y,tol='0.000001'):
    assert abs(number(x)-number(y))<D(tol),(x,y)
for path,digest in read(P/'procedencia.json')['sha256'].items():
    assert hashlib.sha256((R/path).read_bytes()).hexdigest()==digest,path
with zipfile.ZipFile(P/'fuentes/ameco1.zip') as f:
    data=f.read('AMECO1.TXT').decode('latin1').splitlines()
header=data[0].split(';')
raw={r.split(';',1)[0]:r.split(';') for r in data[1:]}
for r in rows(P/'AMECO.csv'):
    v=raw[r['codigo']]
    assert r['pais']==v[1] and r['unidad']==v[4] and r['original']==v[header.index(r['año'])].replace('.',',')
out=read(P/'datos.json')
countries=out['paises']
assert len(countries)==28
assert len({r['ameco'] for r in countries.values()})==28
sal=read(R/'Fiscal/fuentes/sal2024.json')
assert sal['id']==['freq','nace_r2','indic_sbs','geo','time']
idx=lambda k:sal['dimension'][k]['category']['index']
assert list(idx('time'))==['2024'] and list(idx('indic_sbs'))==['SAL_NR']
def head(g,s):
    if s=='S':return head(g,'S95')+head(g,'S96')
    return sal['value'].get(str(idx('nace_r2')[s]*sal['size'][3]+idx('geo')[g]))
quotas=read(R/'Fiscal/cuotas.json')
profiles={k for k,v in read(R/'Perfiles2027/escenarios.json')['runs'][1]['by'].items() if v.get('risk') and v['risk']>.6}
assert profiles==quotas['profiles'].keys() and len(profiles)==32
tot=Counter()
sectors=Counter()
jobs=Counter()
gross=Counter()
loss=Counter()
seen=set()
for r in rows(R/'Fiscal/Detalle.csv'):
    g,s,c=r['geo'],r['nace'],r['CIUO']
    assert (g,s,c) not in seen and c in profiles
    seen.add((g,s,c))
    emp=head(g,s)
    assert emp==int(r['asalariados_seccion'])
    n=emp*number(quotas['countries'][g]['z'][s]['weights'][c])
    check(n,r['personas_escenario'])
    for k in (g,EU):
        tot[k]+=n
        sectors[k,s]+=n
        jobs[k,c]+=n
        gross[k]+=n*number(r['bruto_individual_eur'])
        loss[k]+=number(r['recaudacion_anual_eur'] or 0)
assert len(seen)==14560
assert set(tot)==set(countries)
for r in rows(R/'Fiscal/Paises.csv'):
    g=r['geo']
    check(tot[g],r['asalariados_despedidos_escenario'])
    assert r['pais']==countries[g]['pais']
active=D(0)
unemployed=D(0)
for g in [k for k in countries if k!=EU]+[EU]:
    x=countries[g]
    def series(k):return number(raw[x['ameco']+'.1.0.0.0.'+k][header.index('2027')])
    u=series('NUTN')*1000
    z=series('ZUTN')
    n=tot[g]
    if g!=EU:
        a=u/(z/100)
        active+=a
        unemployed+=u
    else:
        a=active
        assert unemployed==u
    rate=u/a*100
    check(rate,z,'0.050001')
    rel=n/u
    inc=rate*rel
    for key,val in dict(activos_implicitos=a,paro_base=u,tasa_oficial_pct=z,tasa_base_pct=rate,
            nuevos_parados=n,asalariados_expuestos=n,ocupados_implicitos=a-u,paro_simulado=u+n,
            ocupados_simulados=a-u-n,tasa_simulada_pct=rate*(1+rel),subida_pp=inc,
            aumento_relativo_pct=100*rel,activos_desplazados_pct=inc).items():
        check(val,x[key])
    check(gross[g],x['masa_bruta_eur_2025'],'0.2')
    check(loss[g],x['perdida_fiscal_eur_2025'],'0.01')
    check(loss[g]/inc,x['perdida_eur_por_pp'],'0.01')
    assert 0<x['subida_min_redondeo_pp']<inc<x['subida_max_redondeo_pp']
    for label,counts,keys in [('sectores',sectors,quotas['sections']),('perfiles',jobs,profiles)]:
        items=out[label][g]
        assert len(items)==len(keys) and {i['codigo'] for i in items}==set(keys)
        for i in items:
            key=g,i['codigo']
            if key not in counts:
                assert key in [('PT','B'),('PT','C'),('IE','B'),('IE','D')] and i['nuevos_parados'] is None
            else:
                check(i['nuevos_parados'],counts[key])
                check(i['aporte_pp'],counts[key]/a*100)
for name,items in out.items():
    expected=list(items.values()) if name=='paises' else [r for part in items.values() for r in part]
    for r,e in zip(rows(P/(name.capitalize()+'.csv')),expected,strict=True):
        assert r.keys()==e.keys()
        for k,v in e.items():
            if isinstance(v,(float,int)):check(r[k],v)
            else:assert r[k]==(v or '')
print('28 territorios, 14.560 cruces, 476 filas sectoriales y 896 profesionales verificados.')
