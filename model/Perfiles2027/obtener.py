import requests, concurrent.futures
from pathlib import Path
src=Path(__file__).parent/'fuentes'
urls={
 'tp087_en.pdf':'https://economy-finance.ec.europa.eu/document/download/aa8889d7-7a94-4e80-98b3-23cac9220430_en?filename=tp087_en.pdf',
 'cognizant26.pdf':'https://www.cognizant.com/en_us/insights/research/documents/new-work-new-world-2026-how-ai-is-reshaping-work_new.pdf',
 'mgi_europa.html':'https://www.mckinsey.com/mgi/our-research/agents-robots-and-us-how-ai-reshapes-work-and-skills-in-europe',
 'pwc26.pdf':'https://www.pwc.com/gx/en/issues/artificial-intelligence/job-barometer/2026/2026-global-ai-jobs-barometer-global-findings.pdf',
 'esco121.json':'https://ec.europa.eu/esco/api/search?language=es&type=occupation&offset=0&limit=4000&viewObsolete=false&selectedVersion=v1.2.1',
 'mckinsey.pdf':'https://www.mckinsey.com/~/media/mckinsey/business%20functions/quantumblack/our%20insights/the%20state%20of%20ai/the-state-of-ai-in-2026-on-the-road-to-roi_final.pdf',
 'bcg.pdf':'https://web-assets.bcg.com/pdf-src/prod-live/ai-will-reshape-more-jobs-than-it-replaces.pdf',
 'openai.pdf':'https://cdn.openai.com/pdf/the-ai-jobs-transition-framework-for-the-eu.pdf'
}
def fetch(k):
 p=src/k
 if p.exists():return
 try:
  r=requests.get(urls[k],headers={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'},timeout=65)
  r.raise_for_status()
  if k.endswith('pdf'): assert r.content.startswith(b'%PDF')
  elif k.endswith('json'):print(k,r.json()['total'])
  else:assert 'automation potential' in r.text
  p.write_bytes(r.content)
  print(k,len(r.content),flush=True)
 except Exception as exc:print(k,str(exc)[:240])
if __name__=='__main__':
 src.mkdir(exist_ok=True)
 with concurrent.futures.ThreadPoolExecutor(4) as t:list(t.map(fetch,urls))
