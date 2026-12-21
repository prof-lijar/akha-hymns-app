#!/usr/bin/env python3
"""Inspect the ZIP, optionally extract PDF bytes into an explicitly private folder."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import zipfile

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('zip_file',type=Path)
p.add_argument('--extract-to',type=Path)
args=p.parse_args()
if args.extract_to is not None:
    private=(Path.cwd()/'private').resolve()
    output=args.extract_to.resolve()
    if not output.is_relative_to(private):
        p.error('--extract-to must be under this project’s private/ folder')
else:
    output=None

covered=set(); seen={}; copies=[]; counts={'files':0,'pdfs':0}; used=set()
with zipfile.ZipFile(args.zip_file) as z:
    entries=[e for e in z.infolist() if not e.is_dir()]
    if len(entries)>500 or sum(e.file_size for e in entries)>100_000_000:
        p.error('Archive exceeds content intake size limits')
    for e in entries:
        counts['files']+=1
        name=PurePosixPath(e.filename).name
        if not name.lower().endswith('.pdf'): continue
        counts['pdfs']+=1
        data=z.read(e)
        if not data.startswith(b'%PDF-'):p.error('Expected a PDF: '+name)
        if name in used:p.error('Repeated output filename: '+name)
        used.add(name)
        digest=hashlib.sha256(data).hexdigest()
        if digest in seen:copies.append([seen[digest],name]);continue
        seen[digest]=name
        m=re.fullmatch(r'(\d+)-(\d+)(?: \(\d+\))?\.pdf',name,re.I)
        if m:
            first,last=map(int,m.groups())
            if not 1<=first<=last<=5000:p.error('Invalid hymn range: '+name)
            covered.update(range(first,last+1))
        if output is not None:
            output.mkdir(mode=0o700,parents=True,exist_ok=True)
            with (output/name).open('xb') as f:f.write(data)
missing=sorted(set(range(min(covered),max(covered)+1))-covered) if covered else []
print(json.dumps({**counts,'candidate_hymn_count':len(covered),'missing_numbers':missing,'duplicate_pdfs':copies},indent=2))
