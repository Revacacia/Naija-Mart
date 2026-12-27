#!/usr/bin/env python3
"""Prepare a Mint CC0 realistic car for Naija Mart mobile traffic.

Mint cars arrive as one static mesh, but the body and four wheels are
separate welded islands. Split those islands into named nodes (body +
wheel-fl/fr/rl/rr, each wheel pivoted at its axle centre) so the game can
spin the wheels. Then run glTF-Transform for mobile geometry/textures:

  python3 scripts/optimize-car-glb.py in.glb split.glb
  npx @gltf-transform/cli weld split.glb a.glb
  npx @gltf-transform/cli simplify a.glb b.glb --ratio 0.4 --error 0.001
  npx @gltf-transform/cli resize b.glb c.glb --width 512 --height 512
  npx @gltf-transform/cli webp c.glb d.glb
  npx @gltf-transform/cli quantize d.glb out.glb
  npx @gltf-transform/cli prune out.glb final.glb

Source models: Mint free library, CC0 1.0 Universal (see
public/models/LICENSE-cars.txt).
"""
import json
import struct
import sys

import numpy as np

src, dst = sys.argv[1], sys.argv[2]
data = open(src, 'rb').read()
assert data[:4] == b'glTF'
jlen = struct.unpack('<I', data[12:16])[0]
gltf = json.loads(data[20:20 + jlen])
off = 20 + jlen
blen = struct.unpack('<I', data[off:off + 4])[0]
binchunk = data[off + 8:off + 8 + blen]


def accessor(i):
    a = gltf['accessors'][i]
    v = gltf['bufferViews'][a['bufferView']]
    raw = binchunk[v.get('byteOffset', 0) + a.get('byteOffset', 0):]
    dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    return np.frombuffer(raw, dtype=dt, count=a['count'] * n).reshape(-1, n).copy()


prim = gltf['meshes'][0]['primitives'][0]
pos = accessor(prim['attributes']['POSITION']).astype(np.float64)
nor = accessor(prim['attributes']['NORMAL']).astype(np.float64)
uv = accessor(prim['attributes']['TEXCOORD_0']).astype(np.float64)
idx = accessor(prim['indices']).ravel().reshape(-1, 3).astype(np.int64)

# Weld by rounded position to find body/wheel islands.
keys = {}
wid = np.empty(len(pos), dtype=np.int64)
reps = []
for i, q in enumerate(pos):
    k = tuple(np.round(q, 5))
    if k not in keys:
        keys[k] = len(reps)
        reps.append(q)
    wid[i] = keys[k]
parent = list(range(len(reps)))


def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x


for tri in idx:
    a, b, c = (find(int(x)) for x in wid[tri])
    if a != b:
        parent[b] = a
    a = find(a)
    if a != c:
        parent[c] = a

comp_of_tri = np.array([find(int(wid[t[0]])) for t in idx])
roots, counts = np.unique(comp_of_tri, return_counts=True)
order = roots[np.argsort(-counts)]
if len(order) < 5:
    raise SystemExit(f'expected body + 4 wheel islands, found {len(order)} components')
body_root, wheel_roots = order[0], list(order[1:5])

# Front is +Z in the delivered Mint cars (shorter front overhang).
def tri_center(root):
    verts = np.unique(idx[comp_of_tri == root].ravel())
    q = pos[verts]
    return (q.max(0) + q.min(0)) / 2, q.max(0) - q.min(0)


wheels = []
for root in wheel_roots:
    center, size = tri_center(root)
    side = 'l' if center[0] < 0 else 'r'
    axle = 'f' if center[2] > 0 else 'r'
    wheels.append((f'wheel-{axle}{side}', root, center, size))
if len({w[0] for w in wheels}) != 4:
    raise SystemExit(f'wheel naming collision: {wheels}')

parts = [('body', body_root, np.zeros(3))] + [(n, r, c) for n, r, c, _ in wheels]

out = bytearray()
new_views = []
new_accessors = []


def add_view(raw, target=None):
    while len(out) % 4:
        out.append(0)
    view = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(raw)}
    if target:
        view['target'] = target
    out.extend(raw)
    new_views.append(view)
    return len(new_views) - 1


def add_accessor(arr, typ, comp, target, normalized=False):
    raw = arr.tobytes()
    acc = {'bufferView': add_view(raw, target), 'componentType': comp,
           'count': len(arr), 'type': typ}
    if typ == 'VEC3' and comp == 5126:
        acc['min'] = [float(x) for x in arr.min(0)]
        acc['max'] = [float(x) for x in arr.max(0)]
    if normalized:
        acc['normalized'] = True
    new_accessors.append(acc)
    return len(new_accessors) - 1


meshes = []
nodes = []
for name, root, center in parts:
    tris = idx[comp_of_tri == root]
    verts = np.unique(tris.ravel())
    remap = {int(v): i for i, v in enumerate(verts)}
    local_idx = np.vectorize(remap.get)(tris).astype(np.uint32).ravel()
    p = (pos[verts] - center).astype(np.float32)
    n = nor[verts].astype(np.float32)
    t = uv[verts].astype(np.float32)
    meshes.append({'name': name, 'primitives': [{
        'attributes': {
            'POSITION': add_accessor(p, 'VEC3', 5126, 34962),
            'NORMAL': add_accessor(n, 'VEC3', 5126, 34962),
            'TEXCOORD_0': add_accessor(t, 'VEC2', 5126, 34962),
        },
        'indices': add_accessor(local_idx.reshape(-1, 1), 'SCALAR', 5125, 34963),
        'material': 0,
    }]})
    node = {'name': name, 'mesh': len(meshes) - 1}
    if name != 'body':
        node['translation'] = [float(x) for x in center]
    nodes.append(node)

# Copy embedded images unchanged; glTF-Transform resizes/compresses later.
images = []
for img in gltf.get('images', []):
    v = gltf['bufferViews'][img['bufferView']]
    raw = binchunk[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    images.append({**img, 'bufferView': add_view(raw)})

new_gltf = {
    'asset': {'version': '2.0',
              'generator': 'Naija Mart car splitter (Mint CC0 source)',
              'copyright': 'Mint free 3D model library, CC0 1.0 Universal'},
    'scene': 0,
    'scenes': [{'nodes': list(range(len(nodes)))}],
    'nodes': nodes,
    'meshes': meshes,
    'materials': gltf['materials'],
    'textures': gltf.get('textures', []),
    'images': images,
    'samplers': gltf.get('samplers', []),
    'accessors': new_accessors,
    'bufferViews': new_views,
    'buffers': [{'byteLength': len(out)}],
}
js = json.dumps(new_gltf, separators=(',', ':')).encode()
js += b' ' * ((4 - len(js) % 4) % 4)
out += b'\0' * ((4 - len(out) % 4) % 4)
total = 12 + 8 + len(js) + 8 + len(out)
with open(dst, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, total))
    f.write(struct.pack('<II', len(js), 0x4E4F534A))
    f.write(js)
    f.write(struct.pack('<II', len(out), 0x004E4942))
    f.write(out)
print(dst, total, [(n, int((comp_of_tri == r).sum())) for n, r, _ in parts])
