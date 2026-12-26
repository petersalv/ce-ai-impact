"""Control independiente de los originales JSON-stat, AMECO y de los desgloses publicados."""
from pathlib import Path
import math,statistics,hashlib,io,json,csv,zipfile,collections
import numpy as np
if not __debug__:raise RuntimeError('No ejecutar con -O')
H=Path(__file__).parent
P=H/'fuentes'
R=H.parent
EU='EU27_2020'
def read(p):return json.loads(p.read_bytes())
def rows(p):
    with p.open(encoding='utf-8-sig',newline='') as fp:return list(csv.DictReader(fp,delimiter=';'))
def n(s):return float(s.replace(',','.'))
def near(a,b,t=.00001):assert abs(a-b)<t,(a,b,t)
for k,h in read(H/'procedencia.json')['sha256'].items():assert hashlib.sha256((R/k).read_bytes()).hexdigest()==h,k
def table(k):
    d=read(P/(k+'.json'))
    labels=[sorted(d['dimension'][j]['category']['index'],key=d['dimension'][j]['category']['index'].get) for j in d['id']]
    v=np.full(d['size'],np.nan)
    for i,x in d['value'].items():v.flat[int(i)]=x
    def cell(geo,**args):
        args['geo']=geo
        pos=tuple(labels[i].index(args[j]) if j in args else 0 for i,j in enumerate(d['id']))
        return v[pos]
    return cell
def am(i):
    with zipfile.ZipFile(P/f'ameco{i}.zip') as z:
        a=list(csv.reader(io.StringIO(z.read(z.namelist()[0]).decode('latin1')),delimiter=';'))
    return {(r[0],y):float(r[a[0].index(y)]) for r in a[1:] if r[0].endswith(('.99.0.UBLG','.319.0.UBLG','.99.0.UVGD','.99.0.PVGD')) for y in ('2023','2024','2025','2027') if r[a[0].index(y)]!='NA'}
d=read(H/'datos.json')
a=d['paises']
base=read(R/'Paro2027/datos.json')['paises']
assert len(a)==28 and set(base)==set(a)
macro=am(6)|am(16)
emp,act,rate,ed,prev,mix,sp,u24,u23,cov=map(table,['lfsa_egaed','lfsa_agaed','lfsa_urgaed','edat','lfsa_ugpis','lfsa_egised','spr_exp_fun','paro','paro23','lfsa_ugadra'])
jobs=collections.Counter()
loss=collections.Counter()
for r in rows(R/'Fiscal/Perfiles.csv'):
    g=r['geo']
    jobs[g,'OC'+r['CIUO'][0]]+=n(r['asalariados_despedidos_escenario'])
    loss[g]+=n(r['recaudacion_anual_dejada_de_ingresar_eur'] or '0')
missing=0
for g,b in base.items():
    p=a[g]
    q=b['ameco']
    def m(k,y='2027'):return macro[q+'.'+k,y]
    def price(y):return m('3.1.99.0.PVGD',y)
    near(p['pib_meur'],1000*m('1.0.99.0.UVGD'),.1)
    near(p['saldo_base_meur'],1000*m('1.0.99.0.UBLG'),.1)
    near(p['saldo_base_pct'],m('1.0.319.0.UBLG'),.0001)
    near(p['cobertura_menos_12m_pct_2025'],cov(g,age='Y15-74',regis_es='UNE_BEN',duration='M_LT12',time='2025'))
    for part in ('educacion','ocupacion'):
        items=d[part][g]
        assert len(items)==4
        near(sum(r['nuevos'] for r in items),b['nuevos_parados'])
        for r in items:
            if r['parados_base'] is None:
                assert r['tasa_simulada'] is None and r['parados_simulados'] is None
                missing+=1
                continue
            near(r['parados_simulados'],r['parados_base']+r['nuevos'])
            if r['codigo']=='ND':continue
            if r['tasa_simulada'] is None:
                assert (g,r['codigo'])==('LU','OC4')
                continue
            active=r['parados_base']+r['ocupados_base']
            near(r['tasa_simulada']-r['tasa_base'],100*r['nuevos']/active)
            assert 0<=r['tasa_base']<=r['tasa_simulada']<=100
    near(sum(r['parados_simulados'] for r in d['educacion'][g]),b['paro_simulado'])
    near(sum(r['ocupados_base'] for r in d['educacion'][g]),b['ocupados_implicitos'])
    if g!=EU:
        def cost(y):return sp(g,spdep='CASH_P_UNE_FULL',spdepm='TOTAL',unit='MIO_EUR',time=y)
        near(cost('2024')*price('2027')/price('2024')/(1000*u24(g,time='2024'))*b['nuevos_parados'],p['prestaciones_meur'])
        near(cost('2023')*price('2024')*u24(g,time='2024')/(price('2023')*u23(g)),p['contraste_2024_meur'])
        near(loss[g]/1e6*price('2027')/price('2025'),p['recaudacion_perdida_meur'])
        for row in d['ocupacion'][g]:
            c=row['codigo']
            near(jobs[g,c],row['nuevos'])
            previous=prev(g,isco08=c)
            if np.isnan(previous):assert row['parados_base'] is None
            else:near(previous/prev(g,isco08='TOTAL')*b['paro_base'],row['parados_base'])
        for r in d['educacion'][g][:3]:
            level=r['codigo']
            args=dict(age='Y15-74',isced11=level)
            near(100*ed(g,wstatus='UNE',isced11=level)/act(g,**args),rate(g,**args),.1)
            near(ed(g,wstatus='EMP',isced11=level),emp(g,**args))
            near(ed(g,wstatus='ACT',isced11=level),act(g,**args))
            quantity=0
            for c in ['OC2','OC3','OC4','OC5']:
                cells={j:mix(g,isco08=c,isced11=j,age='Y_GE15') for j in ('ED0-2','ED3_4','ED5-8')}
                if np.isfinite(cells[level]):
                    quantity+=jobs[g,c]*cells[level]/max(mix(g,isco08=c,isced11='TOTAL'),np.nansum(list(cells.values())))
            near(quantity,r['nuevos'])
    else:
        for k in ['prestaciones_meur','recaudacion_perdida_meur','saldo_simulado_meur','superior_nuevos','deterioro_meur','oficina_nuevos','contraste_2024_meur']:
            near(sum(v[k] for code,v in a.items() if code!=EU),p[k])
    near(p['saldo_simulado_pct'],p['saldo_base_pct']-100*(p['prestaciones_meur']+p['recaudacion_perdida_meur'])/p['pib_meur'])
    near(p['saldo_simulado_meur'],p['saldo_simulado_pct']*p['pib_meur']/100)
    near(p['deterioro_pp'],p['saldo_base_pct']-p['saldo_simulado_pct'])
    near(p['deficit_simulado_pct'],max(-p['saldo_simulado_pct'],0))
assert {g for g,v in a.items() if v['saldo_simulado_pct']>0}=={'IE','CY'}
for name,key in [('Paises','paises'),('Educacion','educacion'),('Ocupaciones','ocupacion')]:
    expected=list(d[key].values()) if key=='paises' else sum(d[key].values(),[])
    for r,e in zip(rows(H/(name+'.csv')),expected,strict=True):
        assert r.keys()==e.keys()
        for k,v in e.items():
            if isinstance(v,(int,float)):near(n(r[k]),v)
            else:assert r[k]==(v or '')
cross=rows(H/'Cruces.csv')
assert len(cross)==432
for r in cross:near(n(r['cuota'])*n(r['nuevos_grupo']),n(r['nuevos_nivel']))
print('Verificados 28 territorios, 432 cruces, 224 filas de grupos y',missing,'celdas de paro anterior sin publicar.')
print('Mediana de error retrospectivo absoluto',statistics.median(abs(v['error_contraste_pct']) for k,v in a.items() if k!=EU))
