from pathlib import Path
import json,zipfile,io
here=Path(__file__).resolve().parent
urls={'ameco18.zip':'https://ec.europa.eu/economy_finance/db_indicators/ameco/documents/ameco18.zip','spr_net_func.json':'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/spr_net_func?sinceTimePeriod=2022'}
if __name__=='__main__':
 import requests
 dest=here/'sources'
 dest.mkdir(exist_ok=True)
 for name,url in urls.items():
  if (dest/name).exists():continue
  r=requests.get(url,timeout=60)
  r.raise_for_status()
  if name.endswith('.zip'):assert zipfile.is_zipfile(io.BytesIO(r.content))
  else:assert r.json()['value']
  with (dest/name).open('xb') as f:f.write(r.content)
  print(name,len(r.content))
