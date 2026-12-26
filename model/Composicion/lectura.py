from pathlib import Path
import zipfile,xml.etree.ElementTree as ET,re
root=Path(__file__).resolve().parent
src=root/'fuentes'
def sheet(k,n,style=False):
    with zipfile.ZipFile(src/(k+'.xlsx')) as z:

        strings=[''.join(t.text or '' for t in s.findall('.//{*}t')) for s in ET.fromstring(z.read('xl/sharedStrings.xml'))]
        with z.open('xl/worksheets/sheet%d.xml'%n) as f:
            for _,r in ET.iterparse(f):
                if not r.tag.endswith('}row'):continue
                result={}
                for c in r.findall('{*}c'):
                    v=c.findtext('{*}v')
                    if v is not None:
                        a=re.match('[A-Z]+',c.get('r'))[0]
                        value=strings[int(v)] if c.get('t')=='s' else v
                        result[a]=(value,c.get('s')) if style else value
                r.clear()
                yield result
if __name__=='__main__':
    for k,n in [('uk24',4),('uk26',4),('ons',15),('onsisco',3)]:
        print(k)
        for i,row in enumerate(sheet(k,n)):
            print(i,len(row),list(row.items())[:5])
            if i>=9:break
