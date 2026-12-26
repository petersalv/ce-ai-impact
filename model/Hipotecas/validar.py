"""Contraste con eliminación iterativa de efectos fijos y fórmula en razones."""
from pathlib import Path
import hashlib,json,csv,math
from collections import defaultdict
import numpy as np
from scipy.stats import t
if not __debug__:raise RuntimeError('No ejecutar con -O')
P=Path(__file__).parent
def read(k):return json.loads((P/k).read_bytes())
def rows(k):
    with (P/k).open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f,delimiter=';'))
def n(s):return float(s.replace(',','.'))
def near(a,b):assert math.isclose(a,b,abs_tol=1e-8),(a,b)
for k,v in read('procedencia.json')['sha256'].items():assert hashlib.sha256((P.parent/k).read_bytes()).hexdigest()==v
d=read('datos.json')
def fit(items,bank):
    v=np.array([[n(r['paro_fin'])-n(r['paro_inicio']),n(r['inicio']),n(r['fin'])] for r in items])
    w=np.stack([v[:,0],np.diff(np.log(v[:,1:]/(100-v[:,1:])),axis=1).ravel() if bank else v[:,2]-v[:,1]],axis=1)
    groups=[]
    for field in ('geo','periodo'):
        indices=defaultdict(list)
        for i,r in enumerate(items):indices[r[field]].append(i)
        groups.append([np.array(x) for x in indices.values()])
    for _ in range(100):
        prev=w.copy()
        for blocks in groups:
            for ix in blocks:w[ix]-=w[ix].mean(axis=0)
        if abs(prev-w).max()<1e-12:break
    else:raise ArithmeticError('No converge')
    x,y=w.T
    b=x@y/(x@x)
    u=x*(y-b*x)/(x@x)
    m=len(groups[0]);N=len(x);k=m+len(groups[1])
    se=math.sqrt(sum(u[ix].sum()**2 for ix in groups[0])*m/(m-1)*(N-1)/(N-k))
    return b,t.ppf(.975,m-1)*se
for name,count in [('Banca',420),('Vivienda',405)]:
    sample=rows(name+'.csv')
    assert len(sample)==len({(r['geo'],r['periodo']) for r in sample})==count
    m=d['modelos'][name]
    b,h=fit(sample,name=='Banca')
    near(b,m['beta']);near(b-h,m['inferior']);near(b+h,m['superior'])
    near(fit([r for r in sample if 'b' not in r['marcas_inicio']+r['marcas_fin']],name=='Banca')[0],m['sin_rupturas'])
    for g,val in m['sin_pais'].items():
        near(fit([r for r in sample if r['geo']!=g],name=='Banca')[0],val)
    if name=='Banca':
        assert b-h<0<b+h
        by={g:fit([r for r in sample if r['geo']!=g],False)[0] for g in m['paises']}
        print('Cambio de signo lineal al excluir', [g for g,v in by.items() if v<0])
        assert by['EL']<0
    print(name,b,h)
base=read('../Paro2027/datos.json')['paises']
ref=rows('fuentes/eba.csv')
assert {r['geo'] for r in ref if r['mar26_revisado']!=r['mar26_inicial']}=={'GR','ES','LV'}
eba={r['geo'].replace('GR','EL'):float(r['jun26']) for r in ref}
assert len(eba)==28 and len(base)==len(d['paises'])==len(rows('Paises.csv'))==28
for r in rows('Paises.csv'):
    g=r['geo'];a=d['paises'][g]
    for k,v in a.items():
        if isinstance(v,(int,float)):near(n(r[k]),v)
        else:assert r[k]==(v or '')
    shock=100*base[g]['nuevos_parados']/base[g]['activos_implicitos']
    near(shock,a['subida_paro_pp'])
    near(a['retraso_vivienda_2027_pct']-a['retraso_vivienda_pct'],shock*d['modelos']['Vivienda']['beta'])
    if g=='EU27_2020':
        assert a['npl_2027_pct'] is None and a['subida_npl_pp'] is None
        continue
    near(eba[g],a['npl_eba_pct'])
    assert a['excede_muestra_bce']=='sí'
    for k,c in [('npl_2027_pct','beta'),('npl_limite_inf_pct','inferior'),('npl_limite_sup_pct','superior')]:
        ratio=eba[g]/(100-eba[g])*math.exp(shock*d['modelos']['Banca'][c])
        near(a[k],100*ratio/(1+ratio))
    near(a['npl_2027_pct']-eba[g],a['subida_npl_pp'])
    near(a['millones_adicionales_por_mil_millones'],10*a['subida_npl_pp'])
print('Verificados 825 cambios, 48 exclusiones por país, intervalos y 28 filas.')
with (P/'fuentes/bsi_202606.csv').open(encoding='utf-8-sig',newline='') as fp:
    orig=list(csv.DictReader(fp))
balances={r['REF_AREA'].replace('GR','EL'):float(r['OBS_VALUE']) for r in orig if r['REF_AREA']!='U2'}
assert len(balances)==27 and set(balances)==set(base)-{'EU27_2020'}
brief=rows('Resumen.csv')
assert len(brief)==28 and {r['geo'] for r in brief}==set(base)
for r in brief:
    g=r['geo']
    m=list(balances) if g=='EU27_2020' else [g]
    stock=sum(balances[c] for c in m)
    near(n(r['credito_vivienda_jun26_meur']),stock)
    for k,j in [('npl_2027_pct','saldo_dudoso_adicional_equivalente_meur'),('npl_limite_inf_pct','sensibilidad_inf_meur'),('npl_limite_sup_pct','sensibilidad_sup_meur')]:
        delta=sum(balances[c]/100*d['paises'][c][k] for c in m)-sum(balances[c]/100*eba[c] for c in m)
        near(d['paises'][g][j],delta)
        if j in r:
            near(n(r[j]),delta)
            near(n(r['cambio_equivalente_pp']),100*delta/stock)
print('Crédito y variaciones verificados en los 27 países y la UE.')
