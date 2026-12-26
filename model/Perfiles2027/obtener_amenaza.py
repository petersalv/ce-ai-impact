"""Extrae las estadísticas publicadas por Anthropic sin guardar el histórico completo."""
import requests, hashlib, csv, io, json
from pathlib import Path
src=Path(__file__).parent/'fuentes'
base='https://huggingface.co/datasets/Anthropic/EconomicIndex/resolve/031142af9fc9bc0bf3178a4e39fe02beaf93ff78/'
def fetch(source):
    name=source.split('/')[-1]
    out=src/('aei_'+name)
    if out.exists(): return
    with requests.get(base+source,stream=True,timeout=75) as r:
        print(name,r.status_code,r.headers.get('content-length'),flush=True)
        if r.status_code!=200: return
        sha=hashlib.sha256()
        def lines():
            for chunk in r.iter_content(1024*512):
                sha.update(chunk)
                yield chunk
        if source.startswith('v1.0'):
            keep=[b'GLOBAL,global,soc_occupation,0,'+x.encode()+b',' for x in ('ai_autonomy_mean','collaboration_bucket_automation_pct','use_case_work_pct','pct')]
            rows=[]
            rest=b''
            for chunk in lines():
                *block,rest=(rest+chunk).split(b'\n')
                for t in block:
                    if t.startswith(b'date_start') or (t[:7] in (b'2026-04',b'2026-07',b'2026-10') and any(v in t for v in keep)):rows.append(t)
            if any(v in rest for v in keep):rows.append(rest)
            print(len(rows),rows[:2],flush=True)
            if len(rows)<2:return
            data=b'\n'.join(rows)+b'\n'
        else:data=b''.join(lines())
        out.write_bytes(data)
        out.with_suffix('.json').write_text(json.dumps(dict(url=base+source,original=sha.hexdigest(),extracto=hashlib.sha256(data).hexdigest()),indent=2))
if __name__=='__main__':
    for s in ['labor_market_impacts/task_penetration.csv','v1.0/1p_api.csv','v1.0/claude_ai.csv']:
        try:fetch(s)
        except requests.RequestException as e: print(s,type(e).__name__)

