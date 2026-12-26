from datos import *
import html
def boe(rev):
    raw=Path('fuentes/boe'+rev+'.html').read_text(encoding='utf8')
    codes=collections.defaultdict(list)
    for row in re.findall(r'<tr\b.*?>(.*?)</tr>',raw,re.S):
        t=[' '.join(html.unescape(re.sub('<.*?>','',x,flags=re.S)).split()) for x in re.findall(r'<td\b.*?>(.*?)</td>',row,re.S)]
        if len(t)==5 and re.fullmatch(r'\d{2}(\.\d\d?)?',t[4]):
            codes[t[4].replace('.','')].append(t[3].rstrip('.'))
    return codes
if __name__=='__main__':
    for rev,k in [('','sbs24'),('21','sbs25oc')]:
        labs=boe(rev)
        nn='nace_r2'+('_1' if rev else '')
        raw=read(k)['dimension'][nn]['category']['label'].copy()
        if rev:raw.update(read('ocup21')['dimension'][nn]['category']['label'])
        else:raw.update(read('a64')['dimension'][nn]['category']['label'])
        print(len(labs))
        for c,v in raw.items():
            if re.fullmatch('[A-Z][0-9]+',c) and len(labs[c[1:]])!=1:print(c,v,labs[c[1:]])
        print(list(labs.items())[:6])
