#!/usr/bin/env python3
"""The game as a ZIP for "Run in browser" on itch.io: python3 tools/package-itch.py [--out DIR]
Same files as the web version, index.html at the top. Left out: the service worker and the app manifest, which belong to an address of their own."""
import argparse,json,re,subprocess,zipfile
from pathlib import Path
R=Path(__file__).resolve().parents[1];W=R/'app/src/main/assets/www';a=argparse.ArgumentParser();a.add_argument('--out',default=str(R.parent/'delivery'));A=a.parse_args()
OFF={'sw.js','manifest.webmanifest'}
files=[f for f in subprocess.run(['git','-C',str(W),'ls-files','-z','.'],check=True,capture_output=True).stdout.decode().split('\0') if f and f not in OFF]
html=(W/'index.html').read_text();html,n=re.subn(r'<link rel="manifest"[^>]*>\n?','',html);assert n==1,'manifest link'
html,n=re.subn(r'<meta name="claude:search"[^>]*>\n?','',html);assert n<=1
size=sum((W/f).stat().st_size for f in files)
# The limits itch.io has had for games in the browser.
assert len(files)<=1000 and size<=500e6 and max((W/f).stat().st_size for f in files)<=200e6 and max(map(len,files))<=240,'Too big for itch.io'
out=Path(A.out).resolve();assert R not in [out,*out.parents],'The delivery directory must be outside the repository'
out.mkdir(parents=True,exist_ok=True);dst=out/f"MIDI-Beat-v{json.loads((R/'version.json').read_text())['name']}-itch-web.zip"
with zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for f in files:
        i=zipfile.ZipInfo(f,(2026,1,1,0,0,0));i.external_attr=0o100644<<16;i.compress_type=zipfile.ZIP_DEFLATED
        z.writestr(i,html if f=='index.html' else (W/f).read_bytes())
with zipfile.ZipFile(dst) as z:assert z.testzip() is None and 'index.html' in z.namelist()
print(dst,len(files),'files',round(size/1e6,1),'MB unpacked',round(dst.stat().st_size/1e6,1),'MB zip')
