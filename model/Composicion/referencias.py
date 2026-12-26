"""Matrices de referencia. No se asigna una ocupación a una empresa individual."""
from lectura import *
import numpy as np, pandas as pd, json, collections, csv, functools
from collections import defaultdict, Counter
from descargar import files
profiles=json.loads((root.parent/'Perfiles2027'/'datos.json').read_bytes())
jobs=sorted(c for c in profiles['profs'] if c[0]!='0')
jos={c:i for i,c in enumerate(jobs)}
def arr():return np.zeros(len(jobs))
# La CIUO reserva 4419 a tareas concretas: correspondencia, publicidad, recortes de prensa,
# directorios o franqueo. ONS envía ahí además los puestos de oficina genéricos, que son 4110.
OFICINA_ESPECIFICA=re.compile(r'correspond|advertis|publicity|press|cutting|compil|director(y|ies)|copyholder|holder, copy|reader|clipper|abstractor|copy|catalogue|addressing|addressograph|enclos|envelope|insert|mail|coupon|voucher|paper',re.I)
def destino(r):
    if r['M']!='4419':return r['M']
    titulo=' '.join(r.get(c,'') for c in 'IJK')
    return '4419' if OFICINA_ESPECIFICA.search(titulo) else '4110'
def cross():
    counts=defaultdict(Counter)
    for r in sheet('onsisco',3):
        if r.get('M') in jos and re.fullmatch('[1-9][0-9]{3}',r.get('G','')):
            counts[r['G']][destino(r)]+=1
    mat={}
    with open(root/'equivalencias_SOC_CIUO.csv','w',encoding='utf-8-sig',newline='') as f:
        out=csv.writer(f,delimiter=';')
        out.writerow(['SOC2020','CIUO08','entradas_indice','entradas_validas_SOC','fraccion_modelo'])
        for k,ct in sorted(counts.items()):
            v=arr()
            for j,n in sorted(ct.items()):
                v[jos[j]]=n
                out.writerow([k,j,n,sum(ct.values()),str(n/sum(ct.values())).replace('.',',')])
            mat[k]=v/v.sum()
    return mat
def obs(k,n,l,mapping):
    # La hoja 4 de APS es la única que cruza SOC y SIC a cuatro dígitos.
    source=sheet(k,n,True)
    for _ in range(7):next(source)
    cols={j:v.split()[0].zfill(l) for j,(v,_) in next(source).items() if v.split()[0].isdigit()}
    assert len(cols)==(615 if l==4 else 88)
    full={k:arr() for k in cols.values()}
    counts={k:Counter() for k in full}
    valid=0
    for row in source:
        soc=row.get('B',('',None))[0][:4]
        if not soc.isdigit():continue
        if soc not in mapping:continue
        valid+=1
        for col,a in cols.items():
            value,st=row.get(col,('-',None))
            if value in ('*','-',''):counts[a][value]+=1;continue
            val=float(value)
            assert st in (('6','7') if l==4 else ('8','9','10','11'))
            small=st in ('7','9','11')
            counts[a]['low' if small else 'ok']+=1
            # El SOC agrupa autores y traductores. Solo la actividad específica
            # de traducción desambigua esa celda, no la división completa.
            if l==4 and a=='7430' and soc=='3412':
                full[a][jos['2643']]+=val*(.5 if small else 1)
            else:full[a]+=mapping[soc]*val*(0.5 if small else 1)
    print(k,n,'SOC válidas',valid,'actividades con empleo utilizable',sum(x.sum()>0 for x in full.values()))
    return full,counts
def norm(a):return a/max(a.sum(),1e-12)
def uk():
    m=cross()
    raw=[obs('uk24',4,4,m),obs('uk26',4,4,m)]
    divs=[obs('ons',i,2,m) for i in [14,15]]
    # Selección del suavizado con dos olas independientes de actividad, en dos bloques por división.
    tests=[]
    for c,v in raw[0][0].items():
        target=raw[1][0].get(c,arr())
        parent=divs[0][0].get(c[:2],arr())
        if v.sum()>=1000 and target.sum()>=1000 and parent.sum()>0:
            tests.append((int(c[:2])%2,v,norm(parent),norm(target)))
    def mae(z,fold):
        return np.mean([abs(norm(v+z*p)-q).sum()/2 for f,v,p,q in tests if f==fold])
    params=[0,1000,2500,5000,10000,20000,40000,80000]
    def brier(z,fold):
        return float(np.mean([np.sum((norm(v+z*p)-q)**2) for f,v,p,q in tests if f==fold]))
    selected=min(params,key=lambda v:brier(v,0))
    print('Cuadrático',[(v,brier(v,0))for v in params])
    test={'ntrain':sum(t[0]==0 for t in tests),'nvalid':sum(t[0]==1 for t in tests),'tau':selected,
      'brier':brier(selected,1),'raw':brier(0,1),'model':mae(selected,1),'class':mae(0,1),'division':float(np.mean([abs(p-q).sum()/2 for f,v,p,q in tests if f==1]))}
    print('Prueba temporal',test)
    from calibrar import contrast
    test['within']=contrast(raw,divs,jobs,selected)
    groups=defaultdict(set)
    for r in sheet('nace',1):
        if r.get('B')=='4':groups[r['A'].replace('.','')[:3]].add(r['D'].replace('.',''))
    result=[]
    for y in range(2):
        data,stats=raw[y]
        prior,pstats=divs[y]
        sums=defaultdict(arr);t=defaultdict(Counter)
        for c,v in data.items():
            sums[c[:3]]+=v;t[c[:3]].update(stats[c])
        dest={}
        def add(key,a,ct,orig):
            dest[key]=[[[int(i),round(a[i],4)] for i in np.flatnonzero(a)],ct['ok'],ct['low'],ct['*'],orig]
        if not y:
            for c,v in data.items():add(c,v,stats[c],[c])
            for c,v in sums.items():add(c,v,t[c],[c])
        else:
            # Distribución inversa de una referencia antigua dividida en varias nuevas.
            n=Counter(c for old in groups.values() for c in old)
            for k,old in groups.items():
                a=arr();ct=Counter()
                for c in sorted(old):
                    a+=data.get(c,arr())/n[c];ct.update(stats.get(c,Counter()))
                add(k,a,ct,sorted(old))
        for c,v in prior.items():add('D'+c,v,pstats[c],[c])
        result.append(dest)
    return result,test
cc={'AUT':'AT','CYP':'CY','CZE':'CZ','GRC':'EL','FRA':'FR','PRT':'PT','SVK':'SK'}
def ilo():
    t=pd.read_csv(src/'ilo2.gz',usecols=[0,1,3,4,5,6,7,8])
    a=t[t.ref_area.isin(cc)&(t.sex=='SEX_T')&t.classif1.str.fullmatch('OCU_ISCO08_[1-9]')&t.classif2.str.fullmatch('EC2_ISIC4_[A-Z][0-9]{2}')&t.time.between(2023,2025)].copy()
    a['div']=a.classif2.str[-2:]
    a['fam']=a.classif1.str[-1]
    result=[]
    for year in [2024,2025]:
        per={}
        for g,geo in cc.items():
            t=a[(a.ref_area==g)&(a.time<=year)]
            y=int(t.time.max())
            b=t[t.time==y]
            assert not b.duplicated(['div','fam']).any()
            per[geo]=[y,{div:{r.fam:[r.obs_value,int(r.obs_status=='U')] for r in z.itertuples() if pd.notna(r.obs_value)} for div,z in b.groupby('div')}]
        result.append(per)
    return result
if __name__=='__main__':
    ukdata,scores=uk()
    (root/'ref.json').write_text(json.dumps(dict(uk=ukdata,validation=scores,ilo=ilo()),allow_nan=False,separators=(',',':')),encoding='utf8',newline='\n')
