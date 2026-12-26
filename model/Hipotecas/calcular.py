"""Asociación histórica entre desempleo, mora bancaria y retrasos de vivienda."""
import csv,json,hashlib,math
from pathlib import Path
import numpy as np
from scipy.stats import t as student
from obtener import P,urls,eba
if not __debug__:raise RuntimeError('No ejecutar con -O')
H=P.parent
R=H.parent
EU='EU27_2020'
def read(p):return json.loads(p.read_bytes())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def save(k,v):(H/k).write_text(json.dumps(v,ensure_ascii=False,indent=2,allow_nan=False),encoding='utf8',newline='\n')
def export(name,rows):
    with (H/name).open('w',encoding='utf-8-sig',newline='') as fp:
        w=csv.writer(fp,delimiter=';')
        w.writerow(rows[0].keys())
        for r in rows:
            assert list(r)==list(rows[0])
            w.writerow([str(v).replace('.',',') if isinstance(v,float) else v for v in r.values()])
def series(name,**choices):
    d=read(P/name)
    ix={k:d['dimension'][k]['category']['index'] for k in d['id']}
    assert set(choices)<=ix.keys()
    out,flags={},{}
    for g in countries:
        for period in ix['time']:
            params=dict(choices,geo=g,time=period)
            n=0
            for key,sz in zip(d['id'],d['size']):
                assert key in params or sz==1
                n=n*sz+(ix[key][params[key]] if key in params else 0)
            if str(n) in d['value']:
                out[g,period]=d['value'][str(n)]
                flags[g,period]=d.get('status',{}).get(str(n),'')
    return out,flags

def logit(p):return math.log(p/(100-p))
def regression(records):
    # Diferencias interanuales y efectos fijos de país y periodo.
    countries=sorted({r['geo'] for r in records})
    periods=sorted({r['periodo'] for r in records})
    x=np.array([[r['delta_paro']]+[int(r['geo']==g) for g in countries]+
                [int(r['periodo']==t) for t in periods[1:]] for r in records],float)
    y=np.array([r['respuesta'] for r in records])
    clusters=np.array([r['geo'] for r in records])
    n,k=x.shape
    m=len(countries)
    b,_,rank,_=np.linalg.lstsq(x,y,rcond=None)
    assert rank==k
    weights=x@np.linalg.inv(x.T@x)[:,0]
    scores=weights*(y-x@b)
    variance=m/(m-1)*(n-1)/(n-k)*sum(scores[clusters==g].sum()**2 for g in countries)
    margin=student.ppf(.975,m-1)*math.sqrt(variance)
    leave={}
    for g in countries:
        keep=clusters!=g
        leave[g]=float(np.linalg.lstsq(x[keep],y[keep],rcond=None)[0][0])
    alt=np.array([r['fin']-r['inicio'] for r in records])
    return dict(beta=b[0],inferior=b[0]-margin,superior=b[0]+margin,n=n,paises=countries,
                inicio=periods[0],fin=periods[-1],maximo=float(x[:,0].max()),sin_pais=leave,
                lineal=float(weights@alt))

def changes(values,flags,u,uf,bank):
    results=[]
    for (g,t),v in sorted(values.items()):
        prev=str(int(t[:4])-1)+t[4:]
        if g==EU or (g,prev) not in values or (g,t) not in u or (g,prev) not in u:continue
        old=values[g,prev]
        marks=[flags.get((g,tt),'')+' '+uf[g,tt] for tt in (prev,t)]
        results.append(dict(geo=g,periodo=t,anterior=prev,paro_inicio=u[g,prev],paro_fin=u[g,t],
                     inicio=old,fin=v,delta_paro=u[g,t]-u[g,prev],
                     respuesta=logit(v)-logit(old) if bank else v-old,
                     marcas_inicio=marks[0].strip(),marcas_fin=marks[1].strip()))
    return results

base=R/'Paro2027/datos.json'
assert sha(base)==read(R/'Paro2027/procedencia.json')['sha256']['Paro2027/datos.json']
countries=read(base)['paises']
ecb={}
with (P/'sup.csv').open(encoding='utf-8-sig',newline='') as fp:
    for r in csv.DictReader(fp):
        g=r['REF_AREA']
        if r['KEY']!='SUP.Q.'+g+'.W0.S14.I7006._T.ALL._Z._Z._Z.PCT.C':continue
        g='EL' if g=='GR' else g
        if g not in countries or r['OBS_STATUS']!='A' or not r['OBS_VALUE']:continue
        assert r['UNIT_MEASURE']=='PC' and (g,r['TIME_PERIOD']) not in ecb
        ecb[g,r['TIME_PERIOD']]=float(r['OBS_VALUE'])
quarter,qf=series('trimestral.json',age='Y15-74',sex='T',unit='PC_ACT',s_adj='SA')
annual,af=series('paro.json',age='Y15-74',sex='T',unit='PC_ACT')
late,lf=series('retrasos.json',hhcomp='TOTAL',rskpovth='TOTAL',unit='PC')
owners,of=series('tenencia.json',hhcomp='TOTAL',rskpovth='TOTAL',tenure='OWN_L',unit='PC')
models={}
for name,rows in [('Banca',changes(ecb,{},quarter,qf,True)),('Vivienda',changes(late,lf,annual,af,False))]:
    export(name+'.csv',rows)
    fit=regression(rows)
    stable=[r for r in rows if 'b' not in r['marcas_fin']+r['marcas_inicio']]
    fit['sin_rupturas']=regression(stable)['beta']
    models[name]=fit
    print(name,fit['n'],fit['beta'],fit['inferior'],fit['superior'],fit['maximo'],min(fit['sin_pais'].values()),max(fit['sin_pais'].values()),fit['sin_rupturas'])
with (P/'eba.csv').open(encoding='utf8') as fp:
    ratios={('EL' if r['geo']=='GR' else r['geo']):r for r in csv.DictReader(fp,delimiter=';')}
assert set(ratios)==set(countries)-{EU}|{'EU/EEA'}
def stress(p,beta,shock):
    return 100/(1+math.exp(-logit(p)-beta*shock))
bank=models['Banca']
housing=models['Vivienda']
out={}
for g,a in countries.items():
    u=a['subida_pp']
    r=ratios.get(g)
    npl=float(r['jun26']) if r else None
    ref=late[g,'2025']
    def simulate(b):return stress(npl,b,u) if r else None
    sim=simulate(bank['beta'])
    change=sim-npl if r else None
    row=dict(geo=g,pais=a['pais'],subida_paro_pp=u,nuevos_parados=a['nuevos_parados'],
      npl_eba_pct=npl,npl_2027_pct=sim,subida_npl_pp=change,
      millones_adicionales_por_mil_millones=10*change if r else None,
      npl_limite_inf_pct=simulate(bank['inferior']),npl_limite_sup_pct=simulate(bank['superior']),
      npl_jun25_pct=float(r['jun25']) if r else None,npl_bce_jun26_pct=ecb.get((g,'2026-Q2')),
      poblacion_propietaria_con_prestamo_pct=owners[g,'2025'],retraso_vivienda_pct=ref,
      retraso_vivienda_2027_pct=ref+housing['beta']*u,subida_retraso_pp= housing['beta']*u,
      muestra_bce='sí' if g in bank['paises'] else 'no',
      excede_muestra_bce=('sí' if u>bank['maximo'] else 'no') if r else '',
      excede_muestra_vivienda='sí' if u>housing['maximo'] else 'no',
      flags_tenencia=of[g,'2025'],flags_retraso=lf[g,'2025'],lagunas_empleo=a['secciones_ausentes'])
    assert 0<row['retraso_vivienda_2027_pct']<100
    out[g]=row
# El saldo doméstico de cada país se cuenta una vez. U2 representa la zona euro.
with (P/'bsi_202606.csv').open(encoding='utf-8-sig',newline='') as fp:
    balances={}
    for r in csv.DictReader(fp):
        area=r['REF_AREA']
        if area=='U2':continue
        g='EL' if area=='GR' else area
        assert g in countries and g not in balances
        assert r['KEY']==f'BSI.M.{area}.N.A.A22.A.1.U6.2250.Z01.E'
        assert (r['TIME_PERIOD'],r['UNIT'],r['UNIT_MULT'],r['OBS_STATUS'])==('2026-06','EUR','6','A')
        balances[g]=float(r['OBS_VALUE'])
        assert 0<balances[g]<math.inf
assert set(balances)==set(countries)-{EU} and len(balances)==27
summary={}
for g in [*balances,EU]:
    members=list(balances) if g==EU else [g]
    total=math.fsum(balances[k] for k in members)
    def amount(field):
        return math.fsum(balances[k]*(out[k][field]-out[k]['npl_eba_pct'])/100 for k in members)
    central=amount('npl_2027_pct')
    vals=dict(credito_vivienda_jun26_meur=total,cambio_equivalente_pp=100*central/total,
              saldo_dudoso_adicional_equivalente_meur=central,
              sensibilidad_inf_meur=amount('npl_limite_inf_pct'),sensibilidad_sup_meur=amount('npl_limite_sup_pct'))
    out[g].update(vals)
    summary[g]=dict(geo=g,pais=out[g]['pais'],**dict(list(vals.items())[:3]))
export('Resumen.csv',list(summary.values()))
export('Paises.csv',list(out.values()))
save('datos.json',dict(paises=out,modelos=models))
save('procedencia.json',dict(consulta='2026-12-18',series=urls,anexos_eba=eba,
    nota='eba.csv es una transcripción de porcentajes. No se dispone de huella de los PDF.',
    sha256={k.relative_to(R).as_posix():sha(k) for k in [base,P/'eba.csv',*[P/name for name in urls],
             H/'Banca.csv',H/'Vivienda.csv',H/'Resumen.csv',H/'Paises.csv',H/'datos.json']}))
print(out['ES'],out[EU])
