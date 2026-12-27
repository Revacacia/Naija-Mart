#!/usr/bin/env python3
"""Prepare Danfo Classic (Melange Studio, CC BY 4.0) for Naija Mart mobile.

Source: https://huggingface.co/MrMelange/Danfo-Classic-3D
  "Danfo Classic.glb" clean version, 815,951 tris / 17MB / 524 meshes.
This script merges static geometry by material (524 draw calls -> ~80),
drops hidden engine/chassis/suspension detail and the map-screen texture,
and keeps the passenger sliding door + 4 wheels as separate pivoted nodes
so the game can slide/spin/steer them. Then decimate + quantize:

  python3 scripts/prepare-danfo-glb.py danfo.glb merged.glb
  npx @gltf-transform/cli weld merged.glb a.glb
  npx @gltf-transform/cli simplify a.glb b.glb --ratio 0.12 --error 0.01
  npx @gltf-transform/cli quantize b.glb c.glb
  npx @gltf-transform/cli prune c.glb public/models/danfo-classic.glb

Credit (CC BY 4.0): "Danfo Classic by Melange Studio" — see
public/models/LICENSE-danfo.txt and the in-game help panel.
"""
import json
import re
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
    dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    stride = v.get('byteStride')
    if stride and stride != dt().itemsize * n:
        arr = np.frombuffer(raw, dtype=np.uint8, count=stride * a['count']).reshape(a['count'], stride)
        return arr[:, :dt().itemsize * n].copy().view(dt).reshape(a['count'], n).astype(np.float64)
    return np.frombuffer(raw, dtype=dt, count=a['count'] * n).reshape(-1, n).copy().astype(np.float64)


def quat_mat(q):
    x, y, z, w = q
    return np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


# world matrices for every node
parent = {}
for i, n in enumerate(gltf['nodes']):
    for c in n.get('children', []):
        parent[c] = i
world = {}


def node_world(i):
    if i in world:
        return world[i]
    n = gltf['nodes'][i]
    m = np.eye(4)
    if 'matrix' in n:
        m = np.array(n['matrix']).reshape(4, 4).T
    else:
        if 'scale' in n:
            m[:3, :3] = np.diag(n['scale'])
        if 'rotation' in n:
            m[:3, :3] = quat_mat(n['rotation']) @ m[:3, :3]
        if 'translation' in n:
            m[:3, 3] = n['translation']
    if i in parent:
        m = node_world(parent[i]) @ m
    world[i] = m
    return m


# Hidden / never-seen detail: engine internals, chassis, suspension,
# brakes, linkages, map screen (also drops the only texture).
DROP = re.compile(
    r'^(Air cleaner|Battery|Carburettor|Chassis|Cross members|Cylinder|Coil|'
    r'Damper|Drum|Engine (bay|case|deck|tin)|Exhaust header|Fan (belt|shroud)|'
    r'Front (beam|lower|upper)|Fuel cap neck|Gear (linkage|box)|Generator|'
    r'Half shaft|Handbrake cables|Hub carrier|Brake (backplate|drum)|'
    r'Knuckle|Map screen|Pivot (crank|fan|fuel|generator|half|steering links)|'
    r'Rear arm|Slide (damper|steering|track)|Steering (box|drag|links)|'
    r'Track rod|Upright|Caliper|Key switch|Slide speaker)', re.I)

# Moving buckets: node subtree root name -> (bucket, pivot point or None)
BUCKETS = {
    'Slide door L': ('door', None),          # passenger door (model +X)
    'Wheel FL': ('wheelFL', None), 'Wheel FR': ('wheelFR', None),
    'Wheel RL': ('wheelRL', None), 'Wheel RR': ('wheelRR', None),
}
bucket_of = {}


def mark(i, bucket):
    bucket_of[i] = bucket
    for c in gltf['nodes'][i].get('children', []):
        mark(c, bucket)


for i, n in enumerate(gltf['nodes']):
    if n.get('name') in BUCKETS:
        mark(i, BUCKETS[n['name']][0])

# axle centres (model space) for wheel pivots
AXLES = {'wheelFL': (0.7722, 0.318, 1.22), 'wheelFR': (-0.7722, 0.318, 1.22),
         'wheelRL': (0.7722, 0.318, -1.22), 'wheelRR': (-0.7722, 0.318, -1.22)}

# collect merged geometry: (bucket, material) -> pos/nor/uv/idx lists
groups = {}
kept = dropped = 0
for i, n in enumerate(gltf['nodes']):
    if 'mesh' not in n:
        continue
    name = n.get('name', '')
    if DROP.match(name):
        dropped += 1
        continue
    kept += 1
    bucket = bucket_of.get(i, 'static')
    m = node_world(i)
    rot = m[:3, :3]
    # normal matrix (uniform-ish scales only in this model)
    nrot = np.linalg.inv(rot).T
    for prim in gltf['meshes'][n['mesh']]['primitives']:
        pos = accessor(prim['attributes']['POSITION'])
        nor = accessor(prim['attributes']['NORMAL']) if 'NORMAL' in prim['attributes'] else np.tile([0, 1, 0], (len(pos), 1))
        uv = accessor(prim['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in prim['attributes'] else np.zeros((len(pos), 2))
        if 'indices' in prim:
            idx = accessor(prim['indices']).ravel().astype(np.int64)
        else:
            idx = np.arange(len(pos))
        pos = pos @ rot.T + m[:3, 3]
        nor = nor @ nrot.T
        nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)
        if bucket in AXLES:
            pos = pos - np.array(AXLES[bucket])
        key = (bucket, prim.get('material', 0))
        g = groups.setdefault(key, {'pos': [], 'nor': [], 'uv': [], 'idx': [], 'base': 0})
        g['pos'].append(pos); g['nor'].append(nor); g['uv'].append(uv)
        g['idx'].append(idx + g['base']); g['base'] += len(pos)

print(f'kept {kept} meshes, dropped {dropped}, groups {len(groups)}')

# build output GLB
out_bin = bytearray()
buffer_views, accessors, meshes, nodes = [], [], [], []


def add_accessor(arr, comp_type, typ, normalized=False):
    raw = arr.tobytes()
    while len(out_bin) % 4:
        out_bin.append(0)
    buffer_views.append({'buffer': 0, 'byteOffset': len(out_bin), 'byteLength': len(raw)})
    out_bin.extend(raw)
    acc = {'bufferView': len(buffer_views) - 1, 'componentType': comp_type,
           'count': len(arr), 'type': typ}
    if typ == 'VEC3' and comp_type == 5126:
        acc['min'] = [float(v) for v in arr.min(axis=0)]
        acc['max'] = [float(v) for v in arr.max(axis=0)]
    accessors.append(acc)
    return len(accessors) - 1


bucket_nodes = {}
tris = 0
for (bucket, mat), g in sorted(groups.items()):
    pos = np.vstack(g['pos']).astype(np.float32)
    nor = np.vstack(g['nor']).astype(np.float32)
    uv = np.vstack(g['uv']).astype(np.float32)
    idx = np.concatenate(g['idx']).astype(np.uint32)
    tris += len(idx) // 3
    prim = {'attributes': {
        'POSITION': add_accessor(pos, 5126, 'VEC3'),
        'NORMAL': add_accessor(nor, 5126, 'VEC3'),
        'TEXCOORD_0': add_accessor(uv, 5126, 'VEC2')},
        'indices': add_accessor(idx.reshape(-1, 1), 5125, 'SCALAR'),
        'material': mat}
    meshes.append({'name': f'{bucket}-{mat}', 'primitives': [prim]})
    node = {'name': f'{bucket}-{mat}', 'mesh': len(meshes) - 1}
    nodes.append(node)
    bucket_nodes.setdefault(bucket, []).append(len(nodes) - 1)

roots = []
for bucket, kids in bucket_nodes.items():
    if bucket == 'static':
        roots.extend(kids)
    else:
        node = {'name': bucket, 'children': kids}
        if bucket in AXLES:
            node['translation'] = list(AXLES[bucket])
        nodes.append(node)
        roots.append(len(nodes) - 1)

materials = []
for m in gltf['materials']:
    m = json.loads(json.dumps(m))
    # drop texture refs (map screen removed); plain colours only
    pbr = m.get('pbrMetallicRoughness', {})
    pbr.pop('baseColorTexture', None)
    pbr.pop('metallicRoughnessTexture', None)
    m.pop('normalTexture', None); m.pop('occlusionTexture', None); m.pop('emissiveTexture', None)
    materials.append(m)

out = {'asset': {'version': '2.0', 'generator': 'Naija Mart prepare-danfo-glb.py',
                 'copyright': 'Danfo Classic by Melange Studio, CC BY 4.0'},
       'scene': 0, 'scenes': [{'name': 'Danfo Classic', 'nodes': roots}],
       'nodes': nodes, 'meshes': meshes, 'materials': materials,
       'accessors': accessors, 'bufferViews': buffer_views,
       'buffers': [{'byteLength': len(out_bin)}]}

js = json.dumps(out).encode()
js += b' ' * ((4 - len(js) % 4) % 4)
with open(dst, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(out_bin)))
    f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
    f.write(struct.pack('<II', len(out_bin), 0x004E4942)); f.write(out_bin)
print(f'{dst}: {tris} tris, {len(nodes)} nodes, {len(out_bin)/1e6:.1f}MB bin')
