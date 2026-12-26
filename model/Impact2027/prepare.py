"""Prepare immutable inputs for the nine technology cases and the interactive policy controls."""
from pathlib import Path
import csv, json, math, subprocess
from Fiscal.tablas import s
from .calculate import ROOT, EU, close, digest

HERE = Path(__file__).parent

def read(p):
    return json.loads((ROOT/p).read_bytes())

def family(c, g, code):
    # The upper technology cases also include managers. Reconstruct their
    # national major-group wages, respecting the original tax boundaries.
    wage = s(g,'OC'+code)
    if not wage:
        return None
    pay = c['ref']*wage/s(g,'TOTAL')
    for a,b in zip(c['anchors'],c['anchors'][1:]):
        if a['gross']<=pay<=b['gross']:
            share=(pay-a['gross'])/(b['gross']-a['gross'])
            tax,worker,employer=[a[k]+(b[k]-a[k])*share for k in ('tax','worker','firm')]
            return pay-tax-worker,tax+worker+employer
    return None

def prepare(target,names,impact):
    ref=read('Fiscal/procedencia.json')
    for path in ['Composicion/datos.json','Composicion/motor.js','Perfiles2027/escenarios.json','Fiscal/datos.json']:
        assert ref[path]['sha256']==digest(ROOT/path)
    assert ref['ses.json']['sha256']==digest(ROOT/'Fiscal/fuentes/ses.json')
    inputs=json.loads(subprocess.check_output(['node',str(HERE/'prepare.cjs')],cwd=ROOT))
    fiscal=read('Fiscal/datos.json')['countries']
    budget=read('Social2027/datos.json')['paises']
    labour=read('Paro2027/datos.json')['paises']
    mt=read('Hipotecas/datos.json')
    bank,home=mt['modelos']['Banca'],mt['modelos']['Vivienda']
    with (target/'workforce-summary.csv').open(encoding='utf-8-sig') as f:
        people={r['geo']:int(r['sbs_people_employed']) for r in csv.DictReader(f,delimiter=';')
                if r['year']=='2024' and r['size']=='All sizes'}
    scope={}
    for g in [EU,*sorted(fiscal,key=names.get)]:
        u=labour[g]
        scope[g]=dict(name=names[g],people=people[g],employees=u['asalariados_SBS'],mean_points=inputs['means'][g],
            included=u['incluidos_SBS'],classified=u['incluidos_SBS']-u['sin_perfil'],
            arrears=mt['paises'][g]['retraso_vivienda_pct'],missing=impact[g]['missing_sections'])
    members={}
    details=[]
    for g,c in fiscal.items():
        b,u,m=budget[g],labour[g],mt['paises'][g]
        weights=inputs['counts'][g]
        rates={k:family(c,g,k) for k in sorted({i[0] for i in weights})}
        cases=[]
        for run in inputs['runs']:
            ids=run['ids']
            valid=[i for i in ids if rates[i[0]] is not None]
            people,valued=[math.fsum(weights[i] for i in group) for group in (ids,valid)]
            takehome,revenue=[math.fsum(weights[i]*rates[i[0]][j] for i in valid)/1e6 for j in (0,1)]
            cases.append([people,valued,takehome,revenue])
        close(cases[4][0],c['n'])
        close(cases[4][1],c['base'])
        close(cases[4][3],c['loss']/1e6)
        for i,n in sorted(weights.items()):
            details.append([g,i,n,*(rates[i[0]] or ('',''))])
        members[g]=dict(labour=u['activos_implicitos'],unemployed=u['paro_base'],gdp=b['pib_meur'],
            balance=b['saldo_base_meur'],debt=impact[g]['baseline_debt_meur'],factor=b['factor_25_27'],
            cost=b['coste_unitario_2027'],retention=impact[g]['benefit_retention_pct']/100,
            loans=m['credito_vivienda_jun26_meur'],npl=m['npl_eba_pct'],cases=cases)
    for name,headers,rows in [
        ('scenario-groups','advance_pct task_cut isco points',inputs['scores']),
        ('scenario-weights','geo isco employees takehome_2025_eur_per_worker revenue_2025_eur_per_worker',details)]:
        with (target/(name+'.csv')).open('w',encoding='utf-8-sig',newline='') as f:
            writer=csv.writer(f,delimiter=';')
            writer.writerow(headers.split())
            writer.writerows(rows)
    model=dict(scope=scope,runs=inputs['runs'],members=members,autonomy=inputs['autonomy'],
        bank=dict(low=bank['inferior'],central=bank['beta'],high=bank['superior']),housing=home['beta'],
        maxBank=bank['maximo'],maxHousing=home['maximo'],
        reference=dict(adoption=100,displacement=100,returning=0,months=6,rollout=1))
    raw=json.dumps(model,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
    (target/'scenario-inputs.json').write_bytes(raw)
    command="""const m=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
const {scenarioCSV,scenarioRows}=require('./Impact2027/scenarios.js');
process.stdout.write(scenarioCSV(scenarioRows(m,m.reference)))"""
    result=subprocess.check_output(['node','-e',command],input=raw,cwd=ROOT)
    (target/'scenarios.csv').write_bytes(b'\xef\xbb\xbf'+result)
    command="""const m=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
const {rankCountries,rankingCSV}=require('./Impact2027/ranking.js');
process.stdout.write(rankingCSV(m.runs.flatMap((_,i)=>rankCountries(m,i,m.reference))))"""
    result=subprocess.check_output(['node','-e',command],input=raw,cwd=ROOT)
    (target/'vulnerability.csv').write_bytes(b'\xef\xbb\xbf'+result)
    central=[line for line in result.splitlines()[1:] if line.split(b';')[2:4]==[b'7.5',b'50']]
    assert len(central)==28
    (target/'vulnerability-central.csv').write_bytes(b'\xef\xbb\xbf'+b'\r\n'.join([result.splitlines()[0],*central])+b'\r\n')
    return model
