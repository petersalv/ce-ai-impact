from pathlib import Path
import zipfile,csv
root=Path(__file__).parent
for year,n in [(2024,890),(2025,348)]:
    path=root/('Composicion_'+str(year)+'.zip')
    tables=sorted((root/'tablas').glob(str(year)+'_*.csv'))
    assert len(tables)==28
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
        for p in tables:
            with p.open(encoding='utf-8-sig',newline='') as f:
                rows=csv.reader(f,delimiter=';')
                header=next(rows)
                assert len(header)==465
                i=0
                for r in rows:
                    assert len(r)==len(header)
                    i+=1
                    if r[16]=='sin base':assert not any(r[19:])
                    else:
                        assert abs(sum(float(x.replace(',','.')) for x in r[23:] if x)-100)<0.00005
                        number=lambda j:float((r[j] or '0').replace(',','.'))
                        assert 0<=number(19)<=100 and 0<=number(20)<=number(21)<=100
                        assert 0<=number(22)<=number(21)
                        if number(21)>0:assert r[19] and r[20]
                assert i==n*14
            z.write(p,p.name)
        for k in ['tablas/columnas.csv','metodo.md','equivalencias_SOC_CIUO.csv','procedencia.json','validacion.json','contraste_paises.json','validacion_tramos.json','calibracion_familias.json','fuentes/revision_20261217/revision.json']:
            z.write(root/k,Path(k).name)
    with zipfile.ZipFile(path) as z:assert z.testzip() is None
    print(year,path.stat().st_size,flush=True)
