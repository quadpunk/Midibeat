#!/usr/bin/env python3
"""Freckles in the finished face pictures made softer and fewer, most beside the nose, where the picture is stretched and they would run together. Needs numpy, scipy and pillow.
   Run once, on pictures as tools/build-performer.py bakes them: python3 tools/soften-freckles.py singer percussion ..."""
import base64,io,re,sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import median_filter,gaussian_filter
at=Path(__file__).resolve().parents[1]/'app/src/main/assets/www/graphics'
for name in sys.argv[1:]:
    for f in (at/f'ultra-performer-{name}.js',at/f'ultra-performer-{name}-lite.js'):
        t=f.read_text();m=re.search(r'"picture":\s*"([A-Za-z0-9+/=]+)"',t);im=np.asarray(Image.open(io.BytesIO(base64.b64decode(m[1]))).convert('RGB')).astype(float);n=im.shape[1];k=n/512
        top=im[:n];y,x=np.mgrid[:n,:n]/k;base=np.stack([median_filter(top[...,c],int(13*k)|1) for c in range(3)],-1);spot=np.clip(base-top,0,None)
        # where freckles are, without brows, eyes and lips
        ax=abs(x-256);where=((y>186)&(y<292)&(ax<215)|(y>88)&(y<186)&(ax<26)).astype(float)*(1-((abs(y-326)<44)&(ax<66)));where=gaussian_filter(where,3*k)
        side=np.exp(-((ax-30)/20)**2);keep=.52-.34*side;big=gaussian_filter(spot.sum(-1),2.2*k);keep=keep*np.where(big>70,.75,1.)
        soft=np.stack([gaussian_filter(spot[...,c],.55*k) for c in range(3)],-1);new=base-soft*keep[...,None];top2=top*(1-where[...,None])+np.minimum(new,base)*where[...,None]
        out=im.copy();out[:n]=top2;b=io.BytesIO();Image.fromarray(np.clip(out+.5,0,255).astype('u1')).save(b,'JPEG',quality=91,subsampling=0 if n>400 else 2)
        f.write_text(t.replace(m[1],base64.b64encode(b.getvalue()).decode()));print(f.name,len(m[1]),'->',len(b.getvalue())*4//3)
