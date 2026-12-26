"""Translate metadata only and preserve all numeric shares in their original order."""
from labels import *
import zipfile,functools
@functools.lru_cache(None)
def label(s):
 t=source(s)
 assert not re.search('[ñáéíóú]',t),t
 return t
def make(y):
 target=A/f'workforce-{y}.zip'
 old=R/f'Composicion/Composicion_{y}.zip'
 header='geo territory year nace activity size enterprises enterprise_flag persons_employed employment_flag size_reference uk_level uk_cells small_sample_uk_cells missing_lfs_groups activity_weights status adjustment_source band_weight_pct exposure_2027_points high_or_critical_pct_total coverage_pct inherited_pct_total'.split()
 count=0
 with zipfile.ZipFile(old) as z,zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=4) as dst:
  codes=sorted(x for x in z.namelist() if x.startswith(str(y)+'_'))
  assert len(codes)==28
  for x in codes:
   with z.open(x) as src,dst.open(x,'w') as stream:
    first=src.readline().decode('utf-8-sig').strip().split(';')
    assert len(first)==465
    stream.write(('\ufeff'+';'.join(header+first[23:])+'\r\n').encode())
    lines=0
    buf=io.StringIO()
    writer=csv.writer(buf,delimiter=';')
    for raw in src:
     fields=raw.rstrip(b'\r\n').split(b';',23)
     assert len(fields)==24
     row=next(csv.reader([';'.join(v.decode('utf8') for v in fields[:23])],delimiter=';'))
     if len(row)!=23:
      whole=next(csv.reader([raw.decode('utf8')],delimiter=';'))
      assert len(whole)==465
      row=whole[:23];fields[-1]=';'.join(whole[23:]).encode()
     assert row[3] in nace[y],row
     row[1]=countries[row[0]];row[4]=nace[y][row[3]]
     for i in [5,11,15,16]:row[i]=en.get(row[i],row[i])
     for i in [10,17]:row[i]=label(row[i])
     for i in range(18,23):row[i]=row[i].replace(',','.')
     buf.seek(0);buf.truncate(0);writer.writerow(row)
     stream.write(buf.getvalue()[:-2].encode()+b';'+fields[-1].replace(b',',b'.')+b'\r\n')
     lines+=1
    assert lines==len(nace[y])*14
    count+=lines
  buf=io.StringIO()
  writer=csv.writer(buf,delimiter=';')
  writer.writerow(['column','isco08','name'])
  for item in first[23:]:
   c=item[4:]
   writer.writerow([item,c,isco[c] if c in isco else 'Unallocated · '+groups[c[0]]])
  dst.writestr('columns.csv',b'\xef\xbb\xbf'+buf.getvalue().encode())
  dst.writestr('README.md',f"""# Workforce composition · {y}

Each of the 28 files covers one geography, including the EU aggregate. Each NACE activity has 14 overlapping views. Select one hierarchy level, one geography and one size view. Use UTF-8, semicolons, decimal points and text codes. The 442 pct_ fields are shares on a 0 to 100 scale. The nine xx fields represent employment without a unit group. Empty fields can mean unavailable data. An exposure score is not a probability of job loss.

See columns.csv for the ISCO dictionary and methods/Workforce.md in the release for the model, limitations and validation. The verified source archive has SHA-256 {sha(old)}.
""")
 with zipfile.ZipFile(target) as z:assert z.testzip() is None
 print(y,count,sha(target),flush=True)
if __name__=='__main__':
 for y in (2024,2025):make(y)
