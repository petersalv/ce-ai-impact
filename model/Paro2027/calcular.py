"""Genera la simulación única desde AMECO y las personas del módulo fiscal."""
import csv, io, json, zipfile, hashlib
from pathlib import Path
from math import fsum

P = Path(__file__).resolve().parent
R = P.parent
ZIP = P/'fuentes/ameco1.zip'
URL = 'https://ec.europa.eu/economy_finance/db_indicators/ameco/documents/ameco1.zip'
SHA = 'd5b31ca3b68951aaa066bbf550d3f6de62ce8febcd02293b12d4597472a204c2'
EU = 'EU27_2020'
codes = dict(zip('BE BG CZ DK DE EE IE EL ES FR HR IT CY LV LT LU HU MT NL AT PL PT RO SI SK FI SE EU27_2020'.split(),
                 'BEL BGR CZE DNK DEU EST IRL GRC ESP FRA HRV ITA CYP LVA LTU LUX HUN MLT NLD AUT POL PRT ROM SVN SVK FIN SWE EU27'.split(),strict=True))

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def write(name,obj):
    (P/name).write_text(json.dumps(obj,ensure_ascii=False,allow_nan=False,indent=2),encoding='utf8',newline='\n')

def export(name,rows):
    with (P/name).open('w',encoding='utf-8-sig',newline='') as f:
        out=csv.writer(f,delimiter=';')
        out.writerow(rows[0].keys())
        for row in rows:
            assert row.keys()==rows[0].keys()
            out.writerow([str(v).replace('.',',') if isinstance(v,float) else v for v in row.values()])

if not __debug__: raise RuntimeError('Ejecutar sin -O para mantener los controles')
assert sha(ZIP)==SHA,'Edición de AMECO distinta de la revisada'
with zipfile.ZipFile(ZIP) as z:
    assert z.testzip() is None
    raw=list(csv.DictReader(io.StringIO(z.read('AMECO1.TXT').decode('latin1')),delimiter=';'))
source={r['CODE']:r for r in raw}
assert len(source)==len(raw)
units={'NUTN':'1000 persons','ZUTN':'(Percentage of active population)','NELN':'1000 persons',
       'NLLN':'1000 persons','NLTN':'1000 persons','NWTN':'1000 persons','NWTD':'1000 persons'}
extract=[]
def value(g,k,year='2027'):
    r=source[codes[g]+'.1.0.0.0.'+k]
    assert r['UNIT']==units[k]
    v=r[year]
    extract.append(dict(geo=g,codigo=r['CODE'],pais=r['COUNTRY'],serie=r['TITLE'].strip(),
                        unidad=r['UNIT'],año=year,original=v.replace('.',',')))
    if k=='NLLN':
        assert v=='NA'
        return None
    return float(v)*(1 if k=='ZUTN' else 1000)

fiscal=R/'Fiscal/datos.json'
f=json.loads(fiscal.read_bytes())
countries=f['countries']
assert set(countries)==set(codes)-{EU} and len(f['profiles'])==32
assert all(v['pts']>60 for v in f['profiles'].values())
checks=json.loads((R/'Fiscal/procedencia.json').read_bytes())
assert checks['Fiscal/datos.json']['sha256']==sha(fiscal)
table={}
parts={'sectores':{},'perfiles':{}}
for g in codes:
    eu=g==EU
    group=list(countries.values()) if eu else [countries[g]]
    def total(k):return fsum(a[k] for a in group)
    def summed(k):return fsum(a[k] for a in table.values())
    u=value(g,'NUTN')
    z=value(g,'ZUTN')
    value(g,'NLLN')
    survey=value(g,'NELN')
    other=value(g,'NLTN')
    national=value(g,'NWTN','2024')
    domestic=value(g,'NWTD','2024')
    assert u>0 and 0<z<100 and national>0 and domestic>0
    # Usamos las 27 bases implícitas aditivas. La tasa UE publicada solo sirve de contraste.
    active=summed('activos_implicitos') if eu else u*100/z
    low=summed('activos_min_redondeo') if eu else u*100/(z+.05)
    high=summed('activos_max_redondeo') if eu else u*100/(z-.05)
    if eu:assert abs(u-summed('paro_base'))<.01
    rate=100*u/active
    assert abs(rate-z)<.050001
    n=total('n')
    assert 0<n<active-u
    change=100*n/active
    wages=fsum(a['by'][c]['n']*a['families'][c[0]]['pay'] for a in group for c in f['profiles'])
    missing=' · '.join(a['name']+' ('+', '.join(a['missing'])+')' for a in group if a['missing'])
    unpaid=total('n')-total('base')
    row=dict(geo=g,pais='Unión Europea' if eu else group[0]['name'],ameco=codes[g],
             tasa_oficial_pct=z,paro_base=u,activos_implicitos=active,ocupados_implicitos=active-u,
             tasa_base_pct=rate,asalariados_expuestos=n,nuevos_parados=n,paro_simulado=u+n,
             ocupados_simulados=active-u-n,tasa_simulada_pct=100*(u+n)/active,
             subida_pp=change,activos_desplazados_pct=change,aumento_relativo_pct=100*n/u,
             masa_bruta_eur_2025=wages,perdida_fiscal_eur_2025=total('loss'),
             perdida_eur_por_pp=total('loss')/change,sin_valor_fiscal=unpaid,
             asalariados_SBS=total('people'),incluidos_SBS=total('included'),sin_perfil=total('unknown'),
             secciones_ausentes=missing,activos_min_redondeo=low,activos_max_redondeo=high,
             subida_min_redondeo_pp=100*n/high,subida_max_redondeo_pp=100*n/low,
             empleo_NELN=survey,activos_NLTN=other,asalariados_nacionales_2024=national,
             asalariados_interiores_2024=domestic)
    table[g]=row
    for label,key,lookup in [('sectores','sectors','sections'),('perfiles','by','profiles')]:
        items=[]
        for c,desc in f[lookup].items():
            counts=[a[key][c]['n'] for a in group if c in a[key]]
            qty=fsum(counts) if counts else None
            name=desc if key=='sectors' else desc['name']
            items.append(dict(geo=g,pais=row['pais'],codigo=c,nombre=name,nuevos_parados=qty,
                              aporte_pp=100*qty/active if counts else None,paises_con_dato=len(counts)))
        assert abs(fsum(x['nuevos_parados'] or 0 for x in items)-n)<.001
        parts[label][g]=items
export('AMECO.csv',extract)
export('Paises.csv',list(table.values()))
for key,groups in parts.items():
    export(key.capitalize()+'.csv',[r for items in groups.values() for r in items])
write('datos.json',dict(paises=table,**parts))
write('procedencia.json',dict(url=URL,edicion='2026-11-24',consulta='2026-12-18',
    sha256={k.relative_to(R).as_posix():sha(k) for k in [ZIP,fiscal,R/'Fiscal/procedencia.json',
          R/'Fiscal/Detalle.csv',R/'Fiscal/Perfiles.csv',R/'Fiscal/Paises.csv',R/'Fiscal/Sectores.csv',
          P/'datos.json',*sorted(P.glob('*.csv'))]}))
for g in ['ES',EU]:
    print(g,{k:round(v,5) for k,v in table[g].items() if isinstance(v,float)})
