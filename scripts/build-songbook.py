#!/usr/bin/env python3
"""Build the owner's private source-score catalog from extracted PDFs."""
import argparse,json,re,subprocess
from pathlib import Path

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('source',type=Path)
p.add_argument('catalog',type=Path)
p.add_argument('--pdftotext',default='pdftotext')
p.add_argument('--pdfinfo',default='pdfinfo')
a=p.parse_args()
private=(Path.cwd()/'private').resolve()
if not a.catalog.resolve().is_relative_to(private):p.error('Catalog output must stay inside private/')
text=subprocess.check_output([a.pdftotext,'-layout',str(a.source/'Hymns Index.pdf'),'-'],text=True,encoding='utf-8')
titles={}
for ln in text.splitlines():
 m=re.fullmatch(r'\s*(\d{1,3})\s{2,}(\S.*?)\s*',ln)
 if m:
  n=int(m[1]); title=m[2]
  if n in titles: raise ValueError(f'duplicate title number: {n}')
  titles[n]=title
if set(titles)!=set(range(1,303)):raise ValueError(f'expected 302 index titles; got {len(titles)}')
score={}; files=[]; spread_count=0
for f in a.source.glob('*.pdf'):
 m=re.fullmatch(r'(\d+)-(\d+)(?: \(1\))?\.pdf',f.name)
 if not m:continue
 first,last=map(int,m.groups()); key=f'{first}-{last}'
 if key in files:continue
 meta=subprocess.check_output([a.pdfinfo,str(f)],text=True,encoding='utf-8')
 pages=int(re.search(r'^Pages:\s*(\d+)\s*$',meta,re.M)[1]); count=last-first+1
 if pages!=(count+1)//2:raise ValueError(f'{key}: unexpected {pages} spreads for {count} songs')
 files.append(key);spread_count+=pages
 for n in range(first,last+1):
  if n not in titles or n in score:raise ValueError(f'bad score mapping: {n}')
  spread=min((n-first)//2+1,pages)
  # Hymn 53 fills the first spread alone; 54 and 55 share the next one.
  if key=='53-55' and n>=54:spread=2
  score[n]={'id':key,'page':spread,'pages':pages}
if set(score)!=set(range(1,222)).union(range(287,303)):raise ValueError('unexpected score coverage')
raw={'version':1,'edition':'Akha Hymns · source edition','songs':[{'number':n,'title':t,'blocks':[],'score':score.get(n)} for n,t in sorted(titles.items())]}
a.catalog.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
a.catalog.write_text(json.dumps(raw,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
print(json.dumps({'indexed':len(titles),'scores':len(score),'volumes':len(files),'spreads':spread_count,'missing':len(titles)-len(score)}))
