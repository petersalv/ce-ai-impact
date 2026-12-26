import json,re,collections,functools
from pathlib import Path
EU='EU27_2020'
@functools.cache
def read(k):return json.loads(Path('fuentes/'+k+'.json').read_bytes())
def get(k,t=None,geo=EU,age='Y_GE15',**kwargs):
    d=read(k)
    labels={a:list(b['category']['index']) for a,b in d['dimension'].items()}
    n=next(x for x in labels if x.startswith('nace'))
    x={'time':t or labels['time'][-1],'geo':geo,'age':age,**kwargs}
    out={}
    for c in labels[n]:
        i=0
        x[n]=c
        for a,b in labels.items():i=i*len(b)+b.index(x.get(a,b[0]))
        out[c]=[d['value'].get(str(i)),d.get('status',{}).get(str(i),'')]
    return out
if __name__=='__main__':
    for k in ['asal21','asal','sect','ocup','a64','sbs24','sbs24oc','ocup21','sect21','sbs25oc']:
        if not Path('fuentes/'+k+'.json').exists():continue
        d=read(k)
        print(k,d['label'],d['extension'].get('status'),list(d['dimension']['geo']['category']['index']))
        if 'age' in d['dimension'] and 'Y_GE15' not in d['dimension']['age']['category']['index']:print(d['dimension']['age']);continue
        for t in (['2025','2024','2023'] if k=='a64' else [None]):
            o=get(k,t)
            print(t, list(o.items())[:2],len(o),sum(v[0]!=None for v in o.values()))
            if k=='a64':print({c:v for c,v in o.items() if v[0]!=None and t=='2025'})
            if k.startswith('asal'):print(o)
            for l in [1,3,4,5]:
                m={c:v[0] for c,v in o.items() if len(c)==l and re.fullmatch('[A-Z]([0-9]+)?',c)}
                a={c:v for c,v in m.items() if v!=None}
                if m:print(l,len(m),len(a),round(sum(a.values()),2),sorted(a.items(),key=lambda x:-x[1])[:6])
