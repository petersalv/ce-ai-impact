import os
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
from nombres import *
from obtener_empresas import urls as company_urls
from descarga import urls,base
urls.update({'empresas'+year:url.removeprefix(base) for year,url in company_urls.items()})
esp={'C1020':'Procesado y conservación de pescados, crustáceos y moluscos','C1041':'Fabricación de aceites y grasas','C1051':'Preparación de leche y fabricación de productos lácteos','D3511':'Producción de energía eléctrica','F4120':'Construcción de edificios residenciales y no residenciales','J5911':'Producción de cine, vídeo y programas de televisión','J5913':'Distribución de cine, vídeo y programas de televisión','P8542':'Educación terciaria','Q8730':'Asistencia residencial a personas mayores o con discapacidad','Q8810':'Servicios sociales sin alojamiento para personas mayores o con discapacidad','R9101':'Bibliotecas y archivos'}
ramas={'C10-C12':'Alimentación, bebidas y tabaco','C13-C15':'Textil, confección, cuero y calzado','C31_C32':'Muebles y otras manufacturas','E37-E39':'Aguas residuales, residuos y descontaminación','J59_J60':'Cine, vídeo, música, radio y televisión','J62_J63':'Programación, consultoría informática y servicios de información','M69_M70':'Actividades jurídicas, contabilidad, sedes centrales y consultoría de gestión','M74_M75':'Otras actividades profesionales, científicas y técnicas y veterinaria','N80-N82':'Seguridad, servicios a edificios, jardinería y apoyo administrativo','Q87_Q88':'Asistencia residencial y servicios sociales sin alojamiento','R90-R92':'Creación artística, bibliotecas, museos, juegos de azar y apuestas'}
s0='Agricultura, ganadería, silvicultura y pesca|Industrias extractivas|Industria manufacturera|Energía eléctrica, gas, vapor y aire acondicionado|Agua, saneamiento, residuos y descontaminación|Construcción|Comercio y reparación de vehículos|Transporte y almacenamiento|Hostelería|Información y comunicaciones|Finanzas y seguros|Actividades inmobiliarias|Actividades profesionales, científicas y técnicas|Actividades administrativas y servicios auxiliares|Administración pública, defensa y Seguridad Social obligatoria|Educación|Sanidad y servicios sociales|Actividades artísticas, recreativas y de entretenimiento|Otros servicios|Hogares como empleadores y producción para uso propio|Organismos extraterritoriales'.split('|')
s1=s0[:6]+['Comercio mayorista y minorista']+s0[7:9]+['Edición, radiodifusión y producción y distribución de contenidos','Telecomunicaciones, informática y servicios de información']+s0[10:]
s1[18]='Actividades artísticas, deportivas y recreativas'
countries=dict(x.split(' ',1) for x in 'EU27_2020 Unión Europea (UE-27)|BE Bélgica|BG Bulgaria|CZ Chequia|DK Dinamarca|DE Alemania|EE Estonia|IE Irlanda|EL Grecia|ES España|FR Francia|HR Croacia|IT Italia|CY Chipre|LV Letonia|LT Lituania|LU Luxemburgo|HU Hungría|MT Malta|NL Países Bajos|AT Austria|PL Polonia|PT Portugal|RO Rumanía|SI Eslovenia|SK Eslovaquia|FI Finlandia|SE Suecia|IS Islandia|NO Noruega|CH Suiza|BA Bosnia y Herzegovina|MK Macedonia del Norte|RS Serbia|TR Turquía|UA Ucrania|ME Montenegro|AL Albania|LI Liechtenstein|XK Kosovo'.split('|'))
noms=[boe(''),boe('21')]
def name(c,r):
    if c=='NRP':return 'Actividad sin declarar'
    if len(c)==1:return (s1 if r else s0)[ord(c)-65]
    if c in ramas:return ramas[c]
    if not r and c in esp:return esp[c]
    v=noms[r][c[1:]]
    assert len(v)==1,(c,v)
    return v[0]
def extract(ks,r,t=None):
    k=ks[0]
    sbs=k.startswith(('sbs','empresas'))
    econ=k=='a64'
    d=read(k)
    total=next(iter(get(k))) if sbs else 'TOTAL'
    sel={}
    for f in ks:
        norm=read(f)['dimension']['nace_r2_1' if r else 'nace_r2']['category']['label']
        for c,eng in norm.items():
            if c==total:continue
            if len(c)==1 or c=='NRP':lev=1
            elif econ and (c in ramas or re.fullmatch('[A-Z][0-9]{2}',c)):lev=2
            elif not econ and re.fullmatch('[A-Z][0-9]{2,4}',c):lev=len(c)-1
            else:continue
            sel[c]=[name(c,r),lev,eng]
    if econ:
        for c in 'BFIT':sel[c+'*']=[sel[c][0],2,sel[c][2]]
    if sbs:sel['T' if r else 'S']=['Otros servicios (divisiones 95 y 96)',1,'Other services (95 and 96)']
    geos={}
    for g in d['dimension']['geo']['category']['index']:
        if g.startswith('EA'):continue
        row=get(k,t,geo=g)
        if row[total][0]==None:continue
        for f in ks[1:]:row.update(get(f,t,geo=g))
        if sbs:
            p='T' if r else 'S'
            a,b=row[p+'95'],row[p+'96']
            row[p]=[a[0]+b[0],'Σ'+''.join(sorted(set(a[1]+b[1])))] if a[0]!=None and b[0]!=None else [None,'']
        vals={}
        for c in ['TOTAL']+list(sel):
            v,z=row[total if c=='TOTAL' else c.rstrip('*')]
            vals[c]=[None if v==None else round(v*(1 if sbs else 1000)),z]
        geos[g]=vals
        assert g in countries
    if econ:
        leaves=[v for c,v in sel.items() if v[1]==2]
        print('A64',len(leaves),sum(geos[EU][c][0] or 0 for c,v in sel.items() if v[1]==2),geos[EU]['TOTAL'])
        assert len(leaves)==64
    print(k,t, len(geos)-1, set(geos)-set(list(countries)[:28]),collections.Counter(v[1] for v in sel.values()))
    return dict(codes=sel,geo=geos,rev='2.1' if r else '2',date=t or list(d['dimension']['time']['category']['index'])[-1],updated=d['updated'][:10],src=[urls[f].split('?')[0] for f in ks],api=[base+urls[f] for f in ks],total=total)
data=[extract(['asal21'],1),extract(['a64'],0,'2024'),extract(['sbs24'],0),extract(['sect21','ocup21'],1),extract(['sbs25oc'],1),extract(['sbs24oc'],0)]
assert sum(v[0] for c,v in data[0]['geo'][EU].items() if c!='TOTAL')==180707300
assert sum(v[0] is not None for c,v in data[2]['geo'][EU].items() if len(c)==5 and c!='TOTAL')==472
assert sum(v[0] or 0 for c,v in data[2]['geo'][EU].items() if len(c)==5 and c!='TOTAL')==124640990
import csv,hashlib
metadata={}
for year,rev,checks in [('2025',1,(33785568,3590639,237)),('2024',0,(33978235,3516793,517))]:
    key='empresas'+year
    assert list(read(key)['dimension']['indic_sbs']['category']['index'])==['ENT_NR']
    z=extract([key],rev)
    data.append(z)
    total,es,known=checks
    assert z['geo'][EU]['TOTAL'][0]==total and z['geo']['ES']['TOTAL'][0]==es
    assert sum(z['geo'][EU][c][0]!=None for c,a in z['codes'].items() if a[1]==4-rev)==known
    for g in list(countries)[:28]:
        row=z['geo'][g]
        assert sum(row[c][0] for c,a in z['codes'].items() if a[1]==1)==row['TOTAL'][0],g
    meta={'api':z['api'][0],'actualizacion':z['updated'],'sha256':hashlib.sha256(Path('fuentes/'+key+'.json').read_bytes()).hexdigest()}
    metadata[year]=meta
    with open('Empresas_'+year+'.csv','w',encoding='utf-8-sig',newline='') as f:
        out=csv.writer(f,delimiter=';')
        out.writerow(['geo','territorio','ambito','periodo','NACE_rev','nivel','sector','nombre_sector','division','nombre_division','grupo','nombre_grupo','codigo','actividad','empresas','total_oficial','porcentaje_del_total','marca','fuente','indicador'])
        for g,row in z['geo'].items():
            for c,(name_es,lev,en) in {'TOTAL':['Total oficial',0,'Total'],**z['codes']}.items():
                n,flag=row[c]
                tt=row['TOTAL'][0]
                chain=[]
                for l in [1,2,3]:
                    parent=c[:1 if l==1 else l+1] if lev>=l else ''
                    chain.extend([parent,z['codes'][parent][0] if parent else ''])
                out.writerow([g,countries[g],'Agregado' if g==EU else 'UE-27' if g in list(countries)[1:28] else 'Otros',year,z['rev'],['Total','Sección','División','Grupo','Clase'][lev],*chain,c,name_es,n,tt,'' if n==None else format(100*n/tt,'.8f').replace('.',','),flag,z['src'][0],'ENT_NR'])
Path('fuentes_empresas.json').write_text(json.dumps(metadata,indent=2),encoding='utf8',newline='\n')
obj=json.dumps(dict(names=countries,series=data),ensure_ascii=False,separators=(',',':'))
if Path('modelo.html').exists():
    Path('../Tools/reference/Empleo en Europa.html.source').write_text(Path('modelo.html').read_text(encoding='utf8').replace('/*DATOS*/',obj.replace('</','<\\/')),encoding='utf8',newline='\n')
