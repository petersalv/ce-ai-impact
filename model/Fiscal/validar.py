"""Recalcula el agregado fiscal desde los CSV, sin usar el motor de interpolación."""
import csv,hashlib,json,math,collections
from pathlib import Path
p=Path(__file__).parent
read=lambda k:json.loads((p/k).read_bytes())
def rows(f):
    with (p/f).open(encoding='utf-8-sig',newline='') as h:return list(csv.DictReader(h,delimiter=';'))
def n(s):return float(s.replace(',','.'))
def near(a,b,t=.01):assert abs(a-b)<t,(a,b)
for name,meta in read('procedencia.json').items():
    f=(p/'fuentes'/name if 'url' in meta else p.parent/name)
    assert hashlib.sha256(f.read_bytes()).hexdigest()==meta['sha256']
base=read('../Perfiles2027/escenarios.json')['runs'][1]['by']
active={k for k,v in base.items() if v.get('risk') is not None and v['risk']>.6}
assert len(active)==32
d=read('datos.json')
assert active==d['profiles'].keys()
profiles={(r['geo'],r['CIUO']):r for r in rows('Perfiles.csv')}
summary=rows('Paises.csv')
detail=rows('Detalle.csv')
assert len(profiles)==864 and len(summary)==27 and len(rows('Sectores.csv'))==459 and len(detail)==14560
anchors=collections.defaultdict(list)
for row in rows('Tramos.csv'):
    g=row['geo'];gross=n(row['bruto_eur'])
    val=n(row['coste_eur'])-gross+n(row['impuestos_eur'])+n(row['cotizacion_trabajador_eur'])
    if row['nivel_pct']=='67':near(val/n(row['coste_eur'])*100,n(row['cuña_publicada_67_pct']),.051)
    anchors[g].append((gross,val))
units={}
for key,row in profiles.items():
    g,code=key
    assert code in active and len(anchors[g])==6
    salary=n(row['salario_bruto_individual_eur'])
    v=None
    for (x,a),(y,b) in zip(anchors[g],anchors[g][1:]):
        if x<=salary<=y:v=(a*(y-salary)+b*(salary-x))/(y-x)
    if v!=None:near(v,n(row['recaudacion_individual_eur']))
    else:assert code=='5244' and g in ('EL','CY','LV') and not row['recaudacion_individual_eur']
    units[key]=v
group=collections.Counter();heads=collections.Counter();priced=collections.Counter()
for r in detail:
    g,c=r['geo'],r['CIUO']
    q=n(r['personas_escenario']);near(q,n(r['asalariados_seccion'])*n(r['cuota_pct'])/100,.001)
    heads[g]+=q
    if units[g,c]!=None:
        priced[g]+=q;group[g]+=units[g,c]*q
        near(q*units[g,c],n(r['recaudacion_anual_eur']))
    else:assert not r['recaudacion_anual_eur']
for row in summary:
    g=row['geo']
    near(group[g],n(row['recaudacion_anual_dejada_de_ingresar_eur']),.1)
    near(heads[g],n(row['asalariados_despedidos_escenario']))
    near(priced[g],n(row['asalariados_valorados']))
    near(group[g],d['countries'][g]['loss'],.1)
print('Fiscal · comprobación independiente superada',len(detail),sum(heads.values()),sum(priced.values()),sum(group.values()))

