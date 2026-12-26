"""Contraste ordinal. Las únicas equivalencias aceptadas son exactas o cercanas."""
from collections import defaultdict, Counter
from statistics import median,mean,correlation
import json,csv
def contrast(profs,raw):
    def records(p):
        return list(csv.reader(raw(p).read_text(encoding='utf-8-sig').splitlines(keepends=True)))
    def score(p):
        return {r[0]:float(r[2]) for r in records(p)[1:]}
    a=score('claude.csv')
    m=score('ms.csv')
    e=json.loads(raw('esco_11.json').read_bytes())
    codes={r['uri']:r['code'][:4] for r in e['_embedded']['results']}
    assert len(codes)==e['total']==3008
    ref=records('esco.csv')
    assert ref[16][0]=='O*NET Id'
    mapping=defaultdict(lambda:[set(),set()])
    for r in ref[17:]:
        c=r[3][-4:] if '/isco/' in r[3] else codes[r[3]]
        if c not in profs or r[0][:7] not in a.keys()&m.keys():continue
        if r[-1] in ('exactMatch','exactISCO','closeMatch'):
            mapping[c][int(r[-1]=='closeMatch')].add(r[0][:7])
    pairs={}
    for c,(exact,close) in mapping.items():
        soc=sorted(exact or close)
        assert len(set(soc))==len(soc)
        pairs[c]={'soc':soc,'grade':'exacta' if exact else 'cercana','claude':median(a[x] for x in soc),'ms':median(m[x] for x in soc),'ilo':mean(x[0] for x in profs[c]['tasks'])}
    n=len(pairs)
    def pct(k):
        v=sorted(p[k] for p in pairs.values())
        return {x:(v.index(x)+(v.count(x)-1)/2)/(n-1) for x in set(v)}
    base=sorted(p['ilo'] for p in pairs.values())
    def quant(p):
        f=p*(n-1)
        j=int(f)
        return base[j]+(f-j)*(base[min(j+1,n-1)]-base[j])
    for key in ['ilo','claude','ms']:
        ranks=pct(key)
        for p in pairs.values():
            p[key+'Rank']=ranks[p[key]]
            p[key+'Scale']=quant(ranks[p[key]])
    for c,p in pairs.items():
        profs[c]['lab']=p
    print('Coincidencias',n,Counter(p['grade'] for p in pairs.values()))
    for u,v in [('ilo','claude'),('ilo','ms'),('claude','ms')]:
        print(u,v,'Spearman',round(correlation([p[u+'Rank'] for p in pairs.values()],[p[v+'Rank'] for p in pairs.values()]),3))
