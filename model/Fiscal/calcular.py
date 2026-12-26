"""Escenario de cese total por encima del umbral. Euros de referencia de 2025."""
from tablas import *
from obtener import urls
import csv,hashlib,math
root=src.parent
data=json.loads((root/'cuotas.json').read_bytes())
jobs=data['profiles']
sections=data['sections']
masa=T('masa.json')
prev=T('net24.json')
total='B-S_X_O_S94'
assert len(jobs)==32 and all(p['pts']>60 for p in jobs.values())
assert len(countries)==27 and set(countries)==set(data['countries'])
def file_csv(name,rows):
    with (root/name).open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.writer(f,delimiter=';')
        writer.writerow(rows[0].keys())
        for row in rows:
            writer.writerow([format(v,'.8f').replace('.',',') if isinstance(v,float) else v for v in row.values()])
def save(name,obj):
    (root/name).write_text(json.dumps(obj,ensure_ascii=False,allow_nan=False,separators=(',',':')),encoding='utf8',newline='\n')
def estimate(anchors,pay):
    if not pay:return dict(pay=None,why='Sin salario comparable')
    for a,b in zip(anchors,anchors[1:]):
        if not (a['gross']<=pay<=b['gross']):continue
        f=(pay-a['gross'])/(b['gross']-a['gross'])
        values={k:a[k]+f*(b[k]-a[k]) for k in ('tax','worker','firm')}
        return dict(pay=pay,lo=a['level'],hi=b['level'],fraction=f,unit=sum(values.values()),**values)
    return dict(pay=pay,why='Fuera del intervalo fiscal publicado')
def agg(rows):
    n=sum(v['n'] for v in rows)
    ok=[v for v in rows if v['assessed']]
    base=sum(v['n'] for v in ok)
    result={k:sum(v[k] for v in ok) if base>0 else None for k in ('tax','worker','firm','loss')}
    return dict(n=n,base=base,**result)
def result(v):
    return dict(asalariados_despedidos_escenario=v['n'],asalariados_valorados=v['base'],impuesto_renta_eur=v['tax'],cotizacion_trabajador_eur=v['worker'],cotizacion_empresa_implicita_eur=v['firm'],recaudacion_anual_dejada_de_ingresar_eur=v['loss'])
def sum_or_missing(rows,key):
    vs=[v[key] for v in rows if v[key]!=None]
    return sum(vs) if vs else None
totals=[];occup=[];sector=[];detail=[];source=[];countries_out={}
for g,name in countries.items():
    entry=data['countries'][g]
    payroll=x(masa,g,total)*1e6
    people=x(sal,g,total)
    aw24=prev.get(g,estruct='GRS',ecase='P1_NCH_AW100')
    aw25=fiscal(g,100)[1]
    ref=payroll/people*aw25/aw24
    anchors=[]
    for level in [50,67,80,100,125,167]:
        cost,gross,tax,worker,netpay,family=fiscal(g,level)
        assert family==0 and cost>=gross>0 and abs(gross-aw25*level/100)<.1
        firm=cost-gross
        wedge=100*(firm+worker+tax)/cost
        if level==67:assert abs(wedge-w.get(g))<=.051,(g,wedge,w.get(g))
        anchors.append(dict(level=level,gross=gross,tax=tax,worker=worker,firm=firm,cost=cost))
        source.append(dict(geo=g,pais=name,nivel_pct=level,coste_eur=cost,bruto_eur=gross,impuestos_eur=tax,cotizacion_trabajador_eur=worker,empresa_por_diferencia_eur=firm,cuña_calculada_pct=wedge,cuña_publicada_67_pct=w.get(g) if level==67 else None))
    families={}
    for i in sorted({k[0] for k in jobs}):
        occ=s(g,'OC'+i);avg=s(g,'TOTAL')
        pay=ref*occ/avg if occ and avg else None
        families[i]=dict(nom=D['fam'][int(i)-1],ses=occ,**estimate(anchors,pay))
    cells=[];miss=[];included=0;unknown=0;sector_out={}
    for c,sec in sections.items():
        n=x(sal,g,c)
        if n==None:
            miss.append(c)
            sector.append(dict(geo=g,pais=name,nace=c,actividad=sec,asalariados=None,sin_perfil=None,**{k:None for k in result(agg([]))},estado='Sin cifra pública de asalariados'))
            continue
        r=entry['z'][c]
        included+=n
        un=n*max(0,1-r['known'])
        unknown+=un
        group=[]
        for code,p in jobs.items():
            share=r['weights'][code]
            count=n*share
            f=families[code[0]]
            ok='unit' in f
            v=dict(code=code,n=count,assessed=ok)
            for k in ('tax','worker','firm','loss'):
                v[k]=count*f['unit' if k=='loss' else k] if ok else None
            cells.append(v);group.append(v)
            detail.append(dict(geo=g,pais=name,nace=c,actividad=sec,CIUO=code,perfil=p['name'],puntos=p['pts'],asalariados_seccion=n,cuota_pct=100*share,personas_escenario=count,bruto_individual_eur=f['pay'],impuesto_renta_eur=v['tax'],cotizacion_trabajador_eur=v['worker'],empresa_implicita_eur=v['firm'],recaudacion_anual_eur=v['loss'],estado=f.get('why','Estimación')))
        out=agg(group)
        sector_out[c]=dict(emp=n,unknown=un,**out)
        sector.append(dict(geo=g,pais=name,nace=c,actividad=sec,asalariados=n,sin_perfil=un,**result(out),estado='Parcial' if out['base']<out['n'] else 'Estimación'))
    by={}
    for code,p in jobs.items():
        res=agg([r for r in cells if r['code']==code])
        by[code]=res
        f=families[code[0]]
        occup.append(dict(geo=g,pais=name,CIUO=code,perfil=p['name'],amenaza_puntos=p['pts'],familia_CIUO=code[0],salario_bruto_individual_eur=f['pay'],referencia_fiscal_inferior_pct=f.get('lo'),referencia_superior_pct=f.get('hi'),fraccion_interpolada=f.get('fraction'),impuesto_individual_eur=f.get('tax'),cotizacion_individual_eur=f.get('worker'),empresa_individual_eur=f.get('firm'),recaudacion_individual_eur=f.get('unit'),**result(res),estado=f.get('why','Media de familia profesional'),secciones_ausentes=','.join(miss)))
    summary=agg(cells)
    invalid=[k for k,v in families.items() if 'why' in v]
    row=dict(name=name,payroll=payroll,people=people,included=included,unknown=unknown,missing=miss,invalid=invalid,aw24=aw24,aw25=aw25,ref=ref,mean22=s(g,'TOTAL'),anchors=anchors,families=families,by=by,sectors=sector_out,**summary)
    countries_out[g]=row
    totals.append(dict(geo=g,pais=name,asalariados_SBS_2024=people,asalariados_secciones_utilizadas=included,empleo_sin_perfil=unknown,masa_salarial_2024_eur=payroll,bruto_referencia_2024=aw24,bruto_referencia_2025=aw25,media_salarial_actualizada_eur=ref,**result(summary),secciones_ausentes=','.join(miss),familias_sin_importe=','.join(invalid),estado='Parcial' if miss or invalid else 'Sin huecos adicionales'))
    assert abs(sum_or_missing(list(by.values()),'loss')-summary['loss'])<.01
    if miss or invalid or g=='ES':print(g,miss,invalid,round(summary['n']),round(summary['base']),round(summary['loss']))
file_csv('Paises.csv',totals);file_csv('Perfiles.csv',occup);file_csv('Sectores.csv',sector);file_csv('Detalle.csv',detail);file_csv('Tramos.csv',source)
model=dict(countries=countries_out,profiles=jobs,sections=sections,cut=data['threshold'])
save('datos.json',model)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
control={k:dict(url=u,actualizado=T(k).dt,sha256=sha(src/k)) for k,u in urls.items()}
for p in [R/'Composicion'/'datos.json',R/'Composicion'/'motor.js',R/'Perfiles2027'/'escenarios.json',root/'cuotas.json',root/'datos.json']:
    control[p.relative_to(R).as_posix()]=dict(sha256=sha(p))
save('procedencia.json',control)
print('UE',len(detail),{k:round(sum(r[k] for r in countries_out.values())) for k in ['people','included','unknown','n','base','loss','tax','worker','firm']})

