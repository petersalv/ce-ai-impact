from labels import *
import html
strings=load(T/'strings.json')
def stripmethod(k,b):
 if k.startswith(('Perfiles','Composi')):
  return re.sub(r'(<article[^>]*>)<h1>.*?</article>',r'\1__METHOD__</article>',b,flags=re.S)
 if k.startswith(('Paro','Impacto','Morosidad')):
  i=b.index('<h3>',b.index('id="metodo"'))
  end=b.rindex('</p>')+4
  return b[:i]+'__METHOD__'+b[end:]
 return b
def chunks(s):
 return re.split(r'(<[^>]*>|<[^>]*$|^[^<>]*?">)',s)
def plain(t):return t.strip() and '<' not in t and not t.endswith('">') and re.search('[a-zA-Záéíóú]',t) and not t.startswith(('http','/default','__METHOD__'))
def texts(k):
 b=stripmethod(k,page(k)[0])
 for t in chunks(re.sub('<style>.*?</style>','',b,flags=re.S)):
  if plain(t):yield t.strip()
 for t in re.findall(r'(?:placeholder|aria-label|title)="([^"]+)"',b):
  if plain(t):yield t
def js(k):
 for _,_,x in strings[k]:
  for t in chunks(x):
   if plain(t) and (len(t)>1):yield t.strip()
if __name__=='__main__':
 items={}
 for key in [texts,js]:
  for k in pages:
   for s in key(k):
    if s not in en:items.setdefault(s,len(items))
   print(key.__name__,k,len(items))
 save(T/'keys.json',list(items))
