"""Verificación independiente del indicador publicado a partir de las cuotas redondeadas."""
from pathlib import Path
import json,csv,zipfile,io
root=Path(__file__).parent
scores=json.loads((root.parent/'Perfiles2027'/'escenarios.json').read_bytes())['runs'][1]['by']
count=0
for yr in (2024,2025):
    with zipfile.ZipFile(root/f'Composicion_{yr}.zip') as z:
        for f in z.namelist():
            if not f.startswith(str(yr)+'_'):continue
            with io.TextIOWrapper(z.open(f),encoding='utf-8-sig',newline='') as stream:
                rows=csv.reader(stream,delimiter=';')
                header=next(rows)
                assert header[19]=='amenaza_2027_puntos'
                points=[scores[k[4:]]['risk']*100 for k in header[23:456]]
                assert len(points)==433 and header[456]=='pct_1xx'
                for row in rows:
                    count+=1
                    if row[16]=='sin base':
                        assert not any(row[19:])
                        continue
                    weighted=coverage=high=0.
                    for idx,x in enumerate(row[23:456]):
                        if not x:continue
                        n=float(x.replace(',','.'))
                        coverage+=n
                        weighted+=points[idx]*n
                        if points[idx]>=60:high+=n
                    def val(i):return float((row[i] or '0').replace(',','.'))
                    assert abs(coverage-val(21))<0.000023 and abs(high-val(20))<0.000023
                    assert abs(weighted-val(19)*coverage)<.0023,(f,row[:6])
                    if coverage>.000023:assert row[19]
    print(yr,count,flush=True)
assert count==485296

