from labels import *
from zipfile import ZipFile
from itertools import zip_longest
def check(y):
 count=0
 labels={i:set() for i in [5,10,11,15,16,17]}
 orig=R/f'Composicion/Composicion_{y}.zip'
 copy=A/f'workforce-{y}.zip'
 with ZipFile(orig) as a,ZipFile(copy) as b:
  for name in sorted(n for n in a.namelist() if n.startswith(str(y)+'_')):
   with a.open(name) as x,b.open(name) as z:
    assert x.readline().strip().split(b';')[23:]==z.readline().strip().split(b';')[23:]
    for old,new in zip_longest(x,z):
     left,tail=old.rstrip().rsplit(b';',442)[0],old.rstrip().rsplit(b';',442)[1:]
     right,*nums=new.rstrip().rsplit(b';',442)
     assert b';'.join(tail).replace(b',',b'.')==b';'.join(nums) and len(nums)==442
     row,other=csv.reader([left.decode(),right.decode()],delimiter=';')
     assert len(row)==len(other)==23
     assert all(dec(row[i])==other[i] for i in (0,2,3,6,7,8,9,12,13,14,18,19,20,21,22))
     assert other[1]==countries[row[0]] and other[4]==nace[y][row[3]]
     for i in labels:labels[i].add(other[i])
     count+=1
 assert count==28*14*len(nace[y])
 print(y,count,{i:sorted(vals)[:15] for i,vals in labels.items()},flush=True)
 return dict(rows=count,shares=count*442,source_sha256=sha(orig),english_sha256=sha(copy))
if __name__=='__main__':save(T/'matrix-checks.json',{y:check(y) for y in (2024,2025)})
