"""Desgloses laborales y efecto directo sobre el saldo público de 2027."""
import csv,hashlib,io,json,zipfile,math
from obtener import P,urls
if not __debug__:raise RuntimeError('No ejecutar con -O')
H=P.parent
R=H.parent
EU='EU27_2020'
levels={'ED0-2':'Básico · CINE 0–2','ED3_4':'Medio · CINE 3–4','ED5-8':'Superior · CINE 5–8'}
jobs={'OC2':'Profesionales científicos e intelectuales','OC3':'Técnicos y profesionales de apoyo','OC4':'Personal administrativo y de oficina','OC5':'Servicios y ventas'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(k):return json.loads((R/k).read_bytes())
def save(k,v):(H/k).write_text(json.dumps(v,ensure_ascii=False,allow_nan=False,indent=2),encoding='utf8',newline='\n')
def export(name,rows):
    with (H/name).open('w',encoding='utf-8-sig',newline='') as fp:
        w=csv.writer(fp,delimiter=';')
        w.writerow(rows[0].keys())
        for r in rows:
            assert list(r)==list(rows[0])
            w.writerow([str(v).replace('.',',') if isinstance(v,float) else v for v in r.values()])
inputs=['Paro2027/datos.json','Fiscal/datos.json']
for k in inputs:
    meta=load(k.split('/')[0]+'/procedencia.json')
    assert sha(R/k)==(meta['sha256'][k] if 'sha256' in meta else meta[k]['sha256'])
paro=load(inputs[0])['paises']
fiscal=load(inputs[1])
areas=fiscal['countries']
assert set(areas)==set(paro)-{EU} and len(areas)==27
macro={}
for chapter in (6,16):
    with zipfile.ZipFile(P/f'ameco{chapter}.zip') as z:
        assert z.infolist()[0].date_time[:3]==(2026,11,24 if chapter==6 else 27) and z.testzip() is None
        for r in csv.DictReader(io.StringIO(z.read(f'AMECO{chapter}.TXT').decode('latin1')),delimiter=';'):
            macro[r['CODE']]=r
series=['lfsa_egised','edat','lfsa_ugpis','lfsa_ugadra','spr_exp_fun','paro','paro23','spr_ubr_ben']
sources={k:json.loads((P/(k+'.json')).read_bytes()) for k in series}
trace=[]
def record(g,src,key,year,unit,val,mark=''):
    trace.append(dict(geo=g,tabla=src,serie=key,periodo=year,unidad=unit,valor=val,marca=mark))
def stat(g,k,y=2025,**kwargs):
    d=sources[k]
    args=dict(geo=g,time=str(y),**kwargs)
    assert args.keys()<=set(d['id'])
    index=0
    for field,size in zip(d['id'],d['size']):
        codes=d['dimension'][field]['category']['index']
        assert field in args or size==1
        val=args.get(field,next(iter(codes)))
        if val not in codes:
            assert field=='geo' and k=='spr_ubr_ben'
            return None
        index=index*size+codes[val]
    i=str(index)
    value=d['value'].get(i)
    mark=d.get('status',{}).get(i,'')
    flags[k].update(mark)
    record(g,k,','.join(f'{a}={v}' for a,v in kwargs.items()),y,args.get('unit',next(iter(d['dimension']['unit']['category']['index']))),value,mark)
    return value
def am(g,code,year=2027):
    key=paro[g]['ameco']+'.'+code
    r=macro[key]
    val=float(r[str(year)])
    record(g,'AMECO',key,year,r['UNIT'],val)
    return val
def allocate(total,parts):
    # No se imputa el residuo a una categoría no publicada.
    known=sum(v or 0 for v in parts)
    assert total>0 and known<=total+.21,(total,known)
    return [(v or 0)/max(total,known) for v in parts]+[max(0,1-known/total)]
def sums(rows,k):return math.fsum(r[k] for r in rows)
def rates(g,code,name,u,e,d):
    assert d>=0
    a=u+e if u is not None else None
    if code!='ND' and d>e:assert (g,code)==('LU','OC4')
    return dict(geo=g,pais=paro[g]['pais'],codigo=code,grupo=name,ocupados_base=e,parados_base=u,
        nuevos=d,parados_simulados=u+d if a is not None else None,
        tasa_base=100*u/a if a and code!='ND' else None,tasa_simulada=100*(u+d)/a if a and code!='ND' and d<=e else None)
results={}
education={}
occup={}
cross=[]
for g in [*areas,EU]:
    agg=g==EU
    p=paro[g]
    n=p['nuevos_parados']
    flags={k:set() for k in series}
    def total(k):return sums(results.values(),k)
    def employed(c,l='TOTAL'):return stat(g,'lfsa_egised',isco08=c,isced11=l,age='Y_GE15')
    def unemp(c):return stat(g,'lfsa_ugpis',isco08=c)
    ntot=employed('TOTAL')
    utot=unemp('TOTAL')
    occ=[]
    extra=[0.0]*4
    for c,label in jobs.items():
        d=math.fsum(item['n'] for a in (areas.values() if agg else [areas[g]]) for k,item in a['by'].items() if k[0]==c[-1])
        emp=employed(c)
        u=unemp(c)
        occ.append(rates(g,c,label,None if u is None else u/utot*p['paro_base'],emp/ntot*p['ocupados_implicitos'],d))
        if agg:continue
        obs=[employed(c,l) for l in levels]
        weights=allocate(emp,obs)
        for i,l in enumerate([*levels,'ND']):
            extra[i]+=d*weights[i]
            cross.append(dict(geo=g,ocupacion=c,nivel=l,ocupados_grupo_miles=emp,
                ocupados_nivel_miles=obs[i] if i<3 else None,cuota=weights[i],nuevos_grupo=d,nuevos_nivel=d*weights[i]))
    occup[g]=occ
    if agg:
        edu=[rates(g,l,desc,*(math.fsum(v[i][k] for v in education.values()) for k in ['parados_base','ocupados_base','nuevos']))
             for i,(l,desc) in enumerate({**levels,'ND':'Sin asignar'}.items())]
    else:
        def shares(kind):
            get=lambda level:stat(g,'edat',isced11=level,wstatus=kind,age='Y15-74')
            return allocate(get('TOTAL'),[get(l) for l in levels])
        ew,uw=shares('EMP'),shares('UNE')
        edu=[rates(g,l,desc,uw[i]*p['paro_base'],ew[i]*p['ocupados_implicitos'],extra[i])
             for i,(l,desc) in enumerate({**levels,'ND':'Sin asignar'}.items())]
    education[g]=edu
    for rows in [occ,edu]:assert abs(sums(rows,'nuevos')-n)<.001
    assert abs(sums(edu,'parados_simulados')-p['paro_simulado'])<.001
    cost=stat(g,'spr_exp_fun',2024,spdep='CASH_P_UNE_FULL',spdepm='TOTAL',unit='MIO_EUR')
    un24=stat(g,'paro',2024,age='Y15-74',unit='THS_PER')*1000
    coverage=stat(g,'lfsa_ugadra',age='Y15-74',duration='M_LT12',regis_es='UNE_BEN')
    aas=stat(g,'spr_ubr_ben',2024,spdep='CASH_P_UNE_FULL',sex='T',age='TOTAL',indic_sp='AAS')
    assert 0<coverage<100 and cost>0 and un24>0
    avg=cost*1e6/aas if aas else None
    gdp=am(g,'1.0.99.0.UVGD')*1000
    bal=am(g,'1.0.99.0.UBLG')*1000
    official=am(g,'1.0.319.0.UBLG')
    assert abs(100*bal/gdp-official)<.0001
    if agg:
        assert abs(cost-total('gasto_meur_2024'))<.1
        check24=total('contraste_2024_meur')
        assert abs(gdp-total('pib_meur'))<.2 and abs(bal-total('saldo_base_meur'))<.2
        gdp,bal=total('pib_meur'),total('saldo_base_meur')
        f24=f25=None
        benefit=total('prestaciones_meur')
        revenue=total('recaudacion_perdida_meur')
    else:
        def price(y):return am(g,'3.1.99.0.PVGD',y)
        end=price(2027)
        f24,f25=end/price(2024),end/price(2025)
        cost23=stat(g,'spr_exp_fun',2023,spdep='CASH_P_UNE_FULL',spdepm='TOTAL',unit='MIO_EUR')
        un23=1000*stat(g,'paro23',2023,age='Y15-74',unit='THS_PER')
        check24=cost23*un24/un23*price(2024)/price(2023)
        benefit=cost*n/un24*f24
        revenue=p['perdida_fiscal_eur_2025']*f25/1e6
    burden=revenue+benefit
    endbal=bal-burden
    key=edu[2]
    results[g]=dict(geo=g,pais=p['pais'],nuevos=n,superior_nuevos=key['nuevos'],superior_base_pct=key['tasa_base'],
        superior_simulada_pct=key['tasa_simulada'],sin_asignar=edu[-1]['nuevos'],oficina_nuevos=occ[2]['nuevos'],
        cobertura_menos_12m_pct_2025=coverage,gasto_meur_2024=cost,parados_2024=un24,
        contraste_2024_meur=check24,error_contraste_pct=100*(check24/cost-1),
        perceptores_medios_2024=aas,euros_por_perceptor_2024=avg,
        euros_por_parado_2024=cost*1e6/un24,factor_24_27=f24,factor_25_27=f25,
        coste_unitario_2027=benefit*1e6/n,prestaciones_meur=benefit,
        recaudacion_perdida_2025_meur=p['perdida_fiscal_eur_2025']/1e6,recaudacion_perdida_meur=revenue,
        deterioro_meur=burden,pib_meur=gdp,saldo_base_meur=bal,saldo_simulado_meur=endbal,
        saldo_base_pct=bal/gdp*100,saldo_simulado_pct=endbal/gdp*100,deterioro_pp=burden/gdp*100,
        deficit_base_pct=max(0,-bal/gdp*100),deficit_simulado_pct=max(0,-endbal/gdp*100),
        secciones_ausentes=p['secciones_ausentes'],sin_valor_fiscal=p['sin_valor_fiscal'],
        marcas=' · '.join(k+' '+''.join(sorted(v)) for k,v in flags.items() if v))
export('Paises.csv',list(results.values()))
export('Educacion.csv',sum(education.values(),[]))
export('Ocupaciones.csv',sum(occup.values(),[]))
export('Cruces.csv',cross)
export('Originales.csv',trace)
save('datos.json',dict(paises=results,educacion=education,ocupacion=occup))
sources_used=[k+'.json' for k in series+['lfsa_agaed','lfsa_egaed','lfsa_urgaed']]+['ameco6.zip','ameco16.zip']
save('procedencia.json',dict(consulta='2026-12-18',fechas_ameco={'6':'2026-11-24','16':'2026-11-27'},urls={k:urls[k] for k in sources_used},
    fechas={k:v['updated'] for k,v in sources.items()},sha256={p.relative_to(R).as_posix():sha(p) for p in
    [*[P/k for k in sources_used],*[R/k for k in inputs],H/'datos.json',*sorted(H.glob('*.csv'))]}))
print('Perceptores comparables',sum(bool(a['perceptores_medios_2024']) for a in results.values()))
for g in ['ES',EU]:print(g,results[g]['saldo_simulado_pct'],results[g]['error_contraste_pct'])
print('Mediana de error absoluto',sorted(abs(results[g]['error_contraste_pct']) for g in areas)[13])
