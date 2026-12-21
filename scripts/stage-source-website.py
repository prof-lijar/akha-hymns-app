#!/usr/bin/env python3
"""Generate the cleared public website assets from the supplied score edition."""
import argparse,json,re,shutil
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--publish-edition',action='store_true',required=True)
a=p.parse_args()
root=Path(__file__).resolve().parent.parent
raw=json.loads((root/'private/songbook.json').read_text());songs=raw['songs']
assert len(songs)==302 and len({s['number'] for s in songs})==302
assert sum(bool(s.get('score')) for s in songs)==237
coverage={s['score']['id']:s['score']['pages'] for s in songs if s.get('score')}
assert len(coverage)==49 and sum(coverage.values())==119
source=root/'private/rendered/score'; target=root/'docs/read'
for ident,count in sorted(coverage.items()):
 assert re.fullmatch(r'[1-9]\d{0,2}-[1-9]\d{0,2}',ident) and 1<=count<=99
 dest=target/'score'/ident; dest.mkdir(parents=True,exist_ok=True)
 for i in range(1,count+1):
  name=str(i)+'.png'; f=source/ident/name
  with f.open('rb') as stream: assert stream.read(8)==b'\x89PNG\r\n\x1a\n'
  shutil.copyfile(f,dest/name)
new=[{k:s[k] for k in ('number','title','score')} for s in songs]
(target/'songbook.mjs').write_text('export const songs = '+json.dumps(new,ensure_ascii=True,separators=(',',':'))+';\n',encoding='utf-8')
print('Bundled 302 real titles and 119 source spreads for 237 hymns.')
