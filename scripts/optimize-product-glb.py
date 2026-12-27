#!/usr/bin/env python3
"""Mobile-optimize a CC0 product/human GLB without runtime decoders.

Keeps geometry, skinning and base-colour/opacity textures; drops morphs,
normal/roughness maps and tangents; resizes textures; and de-duplicates
buffer views (some source GLBs repeat one huge view per accessor).
"""
import io, json, struct, sys
import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
data = open(src, 'rb').read()
assert data[:4] == b'glTF'
jlen = struct.unpack('<I', data[12:16])[0]
gltf = json.loads(data[20:20 + jlen])
off = 20 + jlen
blen = struct.unpack('<I', data[off:off + 4])[0]
binchunk = data[off + 8:off + 8 + blen]

def view_bytes(i):
    v = gltf['bufferViews'][i]
    s = v.get('byteOffset', 0)
    return binchunk[s:s + v['byteLength']]

# Which textures survive? Base colour + any opacity/alpha-looking image.
keep_tex = set()
for mat in gltf.get('materials', []):
    pbr = mat.get('pbrMetallicRoughness', {})
    if 'baseColorTexture' in pbr:
        keep_tex.add(pbr['baseColorTexture']['index'])
    mat.pop('normalTexture', None)
    mat.pop('occlusionTexture', None)
    mat.pop('emissiveTexture', None)
    mat.pop('extensions', None)
    pbr.pop('metallicRoughnessTexture', None)
    pbr['roughnessFactor'] = max(pbr.get('roughnessFactor', 0.85), 0.55)
    pbr['metallicFactor'] = 0.0
for i, tex in enumerate(gltf.get('textures', [])):
    img = gltf['images'][tex['source']]
    if 'opacity' in (img.get('name') or '').lower():
        keep_tex.add(i)

for mesh in gltf.get('meshes', []):
    mesh.pop('weights', None)
    for prim in mesh['primitives']:
        prim.pop('targets', None)
        prim['attributes'].pop('TANGENT', None)
gltf.pop('extensions', None)
gltf['extensionsUsed'] = []
gltf.setdefault('asset', {})['generator'] = 'Naija Mart mobile optimizer'

# Resize surviving images.
new_images = {}
for ti in sorted(keep_tex):
    img = gltf['images'][gltf['textures'][ti]['source']]
    raw = view_bytes(img['bufferView'])
    im = Image.open(io.BytesIO(raw))
    im.thumbnail((512, 512), Image.LANCZOS)
    buf = io.BytesIO()
    if 'opacity' in (img.get('name') or '').lower() or im.mode in ('RGBA', 'LA'):
        im = im.convert('RGBA'); im.save(buf, 'WEBP', quality=82, method=6); mime = 'image/webp'
    else:
        im = im.convert('RGB'); im.save(buf, 'JPEG', quality=84, optimize=True); mime = 'image/jpeg'
    new_images[ti] = (buf.getvalue(), mime, img.get('name'))

# Remap textures/images to only survivors.
tex_remap = {old: i for i, old in enumerate(sorted(keep_tex))}
for mat in gltf.get('materials', []):
    pbr = mat.get('pbrMetallicRoughness', {})
    if 'baseColorTexture' in pbr:
        pbr['baseColorTexture']['index'] = tex_remap[pbr['baseColorTexture']['index']]
gltf['textures'] = [{'source': i} for i in range(len(tex_remap))]
gltf['images'] = [{'name': new_images[old][2], 'mimeType': new_images[old][1]} for old in sorted(keep_tex)]

used_acc = set()
for mesh in gltf.get('meshes', []):
    for prim in mesh['primitives']:
        used_acc.update(prim['attributes'].values())
        if 'indices' in prim: used_acc.add(prim['indices'])
for skin in gltf.get('skins', []):
    if 'inverseBindMatrices' in skin: used_acc.add(skin['inverseBindMatrices'])
for anim in gltf.get('animations', []):
    for sampler in anim.get('samplers', []):
        used_acc.add(sampler['input']); used_acc.add(sampler['output'])


# Quantize bulky float attributes on static product meshes. GLTFLoader
# expands normalized int8 normals / uint16 UVs and uint16 indices natively.
COMP = {5120:('b',1),5121:('B',1),5122:('h',2),5123:('H',2),5125:('I',4),5126:('f',4)}
NCOMP = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def accessor_array(ai):
    acc = gltf['accessors'][ai]; view = gltf['bufferViews'][acc['bufferView']]
    fmt, size = COMP[acc['componentType']]; n = NCOMP[acc['type']]
    start = view.get('byteOffset', 0) + acc.get('byteOffset', 0)
    stride = view.get('byteStride', size * n)
    raw = np.frombuffer(binchunk, dtype=np.uint8, count=stride * acc['count'], offset=start)
    raw = raw.reshape(acc['count'], stride)[:, :size * n].copy()
    return raw.view('<' + fmt).reshape(acc['count'], n)
quantized = {}
if not gltf.get('skins'):
    for mesh in gltf.get('meshes', []):
        for prim in mesh['primitives']:
            for attr, ai in list(prim['attributes'].items()):
                if ai in quantized: continue
                acc = gltf['accessors'][ai]
                if attr == 'NORMAL' and acc['componentType'] == 5126:
                    vals = np.clip(np.round(accessor_array(ai) * 127), -127, 127).astype('<i1')
                    quantized[ai] = (vals.tobytes(), 5120, True)
                elif attr.startswith('TEXCOORD') and acc['componentType'] == 5126:
                    vals = np.clip(np.round(accessor_array(ai) * 65535), 0, 65535).astype('<u2')
                    quantized[ai] = (vals.tobytes(), 5123, True)
                elif attr.startswith('COLOR') and acc['componentType'] == 5126:
                    vals = np.clip(np.round(accessor_array(ai) * 255), 0, 255).astype('<u1')
                    quantized[ai] = (vals.tobytes(), 5121, True)
            ai = prim.get('indices')
            if ai is not None and ai not in quantized:
                acc = gltf['accessors'][ai]
                vals = accessor_array(ai)
                if vals.max() < 65535:
                    quantized[ai] = (vals.astype('<u2').tobytes(), 5123, False)

out = bytearray(); new_views = []; view_cache = {}
def add_view(raw, target=None, stride=None):
    key = (raw, target, stride)
    if key in view_cache: return view_cache[key]
    while len(out) % 4: out.append(0)
    v = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(raw)}
    if target: v['target'] = target
    if stride: v['byteStride'] = stride
    out.extend(raw); new_views.append(v)
    view_cache[key] = len(new_views) - 1
    return view_cache[key]

for ai in sorted(used_acc):
    acc = gltf['accessors'][ai]
    old = gltf['bufferViews'][acc['bufferView']]
    if ai in quantized:
        raw, comp, normalized = quantized[ai]
        acc['bufferView'] = add_view(raw, old.get('target'))
        acc['componentType'] = comp; acc['normalized'] = normalized; acc.pop('byteOffset', None)
    else:
        acc['bufferView'] = add_view(view_bytes(acc['bufferView']), old.get('target'), old.get('byteStride'))
remap = {old: i for i, old in enumerate(sorted(used_acc))}
gltf['accessors'] = [gltf['accessors'][i] for i in sorted(used_acc)]
for mesh in gltf.get('meshes', []):
    for prim in mesh['primitives']:
        prim['attributes'] = {k: remap[v] for k, v in prim['attributes'].items()}
        if 'indices' in prim: prim['indices'] = remap[prim['indices']]
for skin in gltf.get('skins', []):
    if 'inverseBindMatrices' in skin: skin['inverseBindMatrices'] = remap[skin['inverseBindMatrices']]
for anim in gltf.get('animations', []):
    for sampler in anim.get('samplers', []):
        sampler['input'] = remap[sampler['input']]; sampler['output'] = remap[sampler['output']]
for img, old in zip(gltf['images'], sorted(keep_tex)):
    img['bufferView'] = add_view(new_images[old][0])
gltf['bufferViews'] = new_views
gltf['buffers'] = [{'byteLength': len(out)}]

js = json.dumps(gltf, separators=(',', ':')).encode()
js += b' ' * ((4 - len(js) % 4) % 4)
out += b'\0' * ((4 - len(out) % 4) % 4)
total = 12 + 8 + len(js) + 8 + len(out)
with open(dst, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, total))
    f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
    f.write(struct.pack('<II', len(out), 0x004E4942)); f.write(out)
print(dst, total)
