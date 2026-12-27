#!/usr/bin/env python3
"""Writes www/parts/<part>.bin (16-bit weights, normalisation folded in) and the WebAssembly part of www/parts/worker.js.
  python3 export.py <sing|bass> <weights.h5> <thresholds.json>      (needs tensorflow, clang with wasm-ld; ENGINE=folder with vnet.py)"""
import os, sys, json, struct, base64, pathlib, re, subprocess, tempfile
part = sys.argv.pop(1)
sys.path.insert(0, os.environ.get('ENGINE', '/home/user/instrument-engine'))
import numpy as np
from vnet import net
here = pathlib.Path(__file__).resolve().parent; www = here.parents[1] / 'app/src/main/assets/www/parts'
m = net()
if sys.argv[1] != 'random': m.load_weights(sys.argv[1])
G = lambda n: [np.array(w) for w in m.get_layer(n).get_weights()]
out, blob = [], bytearray()
def add(n, a):
    a = np.asarray(a, 'f4'); out.append([n, list(a.shape)]); blob.extend(a.astype('<f2').tobytes())
def fold(n):
    g, b, mu, var = G(n); s = g / np.sqrt(var + m.get_layer(n).epsilon); return s, b - mu * s
s, b = fold('n0'); add('c0', G('c0')[0].reshape(-1, 6, len(s)) * s); add('c0b', b)
for i in range(6):
    s, b = fold(f'm{i}'); w = G(f'd{i}')[0]; add(f'd{i}', w[:, :, :, 0] * s); add(f'd{i}b', b)
    s, b = fold(f'n{i+1}'); add(f'p{i}', G(f'p{i}')[0][0, 0] * s); add(f'p{i}b', b)
w, b = G('ph'); add('ph', w[0, 0, :, 0]); add('phb', b)
w, b = G('z0'); add('z0', w); add('z0b', b)
r = G('bg')
for k, n in enumerate(('gf', 'gb')):
    for t, x in zip(('w', 'u', 'b'), r[3*k:3*k+3]): add(n + t, x)
for n in ('sing', 'start'): w, b = G(n); add(n, w[:, 0]); add(n + 'b', b)
th = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else {'th': [.4, .4]}
head = json.dumps({'v': 1, 'th': th['th'], 'index': out}).encode(); head += b' ' * (-len(head) % 4)
www.mkdir(exist_ok=True); (www / (part + '.bin')).write_bytes(struct.pack('<4sI', b'MBS1', len(head)) + head + blob)
with tempfile.TemporaryDirectory() as t:
    subprocess.run(['clang', '--target=wasm32', '-O3', '-msimd128', '-ffast-math', '-nostdlib', '-Wl,--no-entry', '-Wl,--import-memory', '-Wl,--strip-all', '-o', t + '/k.wasm', str(here / 'kernel.c')], check=True)
    code = base64.b64encode(pathlib.Path(t + '/k.wasm').read_bytes()).decode()
js = www / 'worker.js'
if js.exists(): js.write_text(re.sub(r"const WASM='[^']*'", lambda _: f"const WASM='{code}'", js.read_text()))
print(part, len(blob) + len(head) + 8, 'bytes')
if len(sys.argv) > 3:  # reference numbers for test: random picture through TensorFlow
    rng = np.random.default_rng(3); a = rng.random((1, 300, 180, 6), 'f4') * 3; q = rng.random((1, 300, m.inputs[1].shape[2]), 'f4') * 3; o = m([a, q], training=False)
    np.concatenate([a.ravel(), q.ravel(), o[0].numpy().ravel(), o[1].numpy().ravel(), o[2].numpy().ravel()]).astype('<f4').tofile(sys.argv[3])
