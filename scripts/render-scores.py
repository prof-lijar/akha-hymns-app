#!/usr/bin/env python3
"""Render private original sheets for the shared visual reader."""
import argparse, concurrent.futures, json, re, subprocess, tempfile
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('catalog',type=Path);p.add_argument('source',type=Path);p.add_argument('output',type=Path);p.add_argument('--pdftoppm',default='pdftoppm')
a=p.parse_args(); allowed=(Path.cwd()/'private').resolve()
if not a.output.resolve().is_relative_to(allowed):p.error('Rendered originals must remain inside private/')
index=json.loads(a.catalog.read_text()); volumes={s['score']['id']:s['score']['pages'] for s in index['songs'] if s['score']}
assert volumes and all(re.fullmatch(r'[1-9][0-9]{0,2}-[1-9][0-9]{0,2}',i) and 1<=n<=99 for i,n in volumes.items())
def work(item):
 key,n=item; src=a.source/(key+'.pdf'); src=src if src.exists() else a.source/(key+' (1).pdf'); out=a.output/key; out.mkdir(mode=0o700,parents=True,exist_ok=True)
 with tempfile.TemporaryDirectory(dir=out) as td:
  prefix=Path(td)/'sheet'
  r=subprocess.run([a.pdftoppm,'-gray','-scale-to','1700','-png',str(src),str(prefix)],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
  if r.returncode: raise RuntimeError(f'{key}: rasterizer failed ({r.returncode})')
  for i in range(1,n+1):
   matches=[f for f in Path(td).glob('sheet-*.png') if int(f.stem.split('-')[-1])==i]
   if len(matches)!=1 or matches[0].stat().st_size<4096: raise ValueError(f'{key}: missing or empty spread {i}')
   matches[0].replace(out/(str(i)+'.png'))
 return n
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool: count=sum(pool.map(work,sorted(volumes.items())))
print(f'Validated and rendered {count} original spreads across {len(volumes)} PDFs.')
