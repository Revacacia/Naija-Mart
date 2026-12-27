#!/usr/bin/env python3
"""Strip Rocketbox VRM face morphs/normal maps and shrink textures for mobile.
Input models: Microsoft Rocketbox (MIT, Copyright 2020 Microsoft)."""
import io, json, struct, sys
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
data = open(src, 'rb').read()
assert data[:4] == b'glTF'
jlen = struct.unpack('<I', data[12:16])[0]
gltf = json.loads(data[20:20+jlen])
off = 20 + jlen
blen = struct.unpack('<I', data[off:off+4])[0]
binchunk = data[off+8:off+8+blen]

def view_bytes(i):
    v = gltf['bufferViews'][i]
    s = v.get('byteOffset', 0)
    return binchunk[s:s+v['byteLength']]

# Remove morph targets, VRM extension, normal maps, specular extension.
for mesh in gltf.get('meshes', []):
    mesh.pop('weights', None)
    for prim in mesh['primitives']:
        prim.pop('targets', None)
for mat in gltf.get('materials', []):
    mat.pop('normalTexture', None)
    mat.pop('extensions', None)
    mat['pbrMetallicRoughness']['roughnessFactor'] = 0.9
gltf.pop('extensions', None)
gltf['extensionsUsed'] = []
gltf['asset']['copyright'] = 'Microsoft Rocketbox Avatar Library, Copyright (c) 2020 Microsoft, MIT License'
gltf['asset']['generator'] = 'Naija Mart mobile optimizer (morphs/normals stripped, textures resized)'

# Resize images: colour 512, opacity 512. Re-encode JPEG/WebP.
new_images = []
for img in gltf.get('images', []):
    raw = view_bytes(img['bufferView'])
    im = Image.open(io.BytesIO(raw))
    im.thumbnail((512, 512), Image.LANCZOS)
    buf = io.BytesIO()
    if 'opacity' in (img.get('name') or ''):
        im = im.convert('RGBA'); im.save(buf, 'WEBP', quality=80, method=6); mime = 'image/webp'
    else:
        im = im.convert('RGB'); im.save(buf, 'JPEG', quality=82, optimize=True); mime = 'image/jpeg'
    new_images.append((buf.getvalue(), mime, img.get('name')))

# Collect referenced accessors (attributes/indices/skin inverse bind matrices).
used_acc = set()
for mesh in gltf.get('meshes', []):
    for prim in mesh['primitives']:
        used_acc.update(prim['attributes'].values())
        if 'indices' in prim: used_acc.add(prim['indices'])
for skin in gltf.get('skins', []):
    if 'inverseBindMatrices' in skin: used_acc.add(skin['inverseBindMatrices'])

# Rebuild buffer with only used accessor data + resized images, remapping views.
out = bytearray(); new_views = []
def add_view(raw, target=None):
    while len(out) % 4: out.append(0)
    v = {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(raw)}
    if target: v['target'] = target
    out.extend(raw); new_views.append(v)
    return len(new_views) - 1

acc_view = {}
for ai in sorted(used_acc):
    acc = gltf['accessors'][ai]
    old = gltf['bufferViews'][acc['bufferView']]
    acc_view[ai] = add_view(view_bytes(acc['bufferView']), old.get('target'))
    acc['bufferView'] = acc_view[ai]
# Drop unused accessors, remap indices everywhere they are referenced.
remap = {old: i for i, old in enumerate(sorted(used_acc))}
gltf['accessors'] = [gltf['accessors'][i] for i in sorted(used_acc)]
for mesh in gltf.get('meshes', []):
    for prim in mesh['primitives']:
        prim['attributes'] = {k: remap[v] for k, v in prim['attributes'].items()}
        if 'indices' in prim: prim['indices'] = remap[prim['indices']]
for skin in gltf.get('skins', []):
    if 'inverseBindMatrices' in skin: skin['inverseBindMatrices'] = remap[skin['inverseBindMatrices']]
for img, (raw, mime, name) in zip(gltf.get('images', []), new_images):
    img['bufferView'] = add_view(raw); img['mimeType'] = mime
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
