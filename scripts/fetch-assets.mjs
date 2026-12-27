#!/usr/bin/env node
// Naija Mart photoreal asset pipeline — cloud/CLI only, NO login, NO payment.
// Sources are restricted to libraries whose licence + download route were
// verified (see docs/ASSET-PIPELINE.md). Every fetch writes a licence
// manifest entry (assets-manifest.json) so provenance is never lost.
//
// Usage:
//   node scripts/fetch-assets.mjs sources
//   node scripts/fetch-assets.mjs search "shelf" [--type models|textures|hdris]
//   node scripts/fetch-assets.mjs fetch <polyhaven-id> [--res 1k|2k] [--name out-name]
//   node scripts/fetch-assets.mjs fetch-texture <ambientcg-id> [--res 1K|2K]
//   node scripts/fetch-assets.mjs optimize <file.glb> [--ratio 0.5] [--texture 1024] [--meshopt]
//   node scripts/fetch-assets.mjs manifest
import { mkdir, writeFile, readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const UA = 'NaijaMart/1.0 (https://naija-mart-simulator.vercel.app; supermarket simulator asset pipeline)';
const MANIFEST = path.join(ROOT, 'assets-manifest.json');

export const SOURCES = [
  { id: 'polyhaven', name: 'Poly Haven', licence: 'CC0', commercial: true, login: false,
    style: 'photoreal scanned props/furniture/plants/buildings + PBR textures + HDRIs',
    api: 'https://api.polyhaven.com', verdict: 'PRIMARY for models/textures/HDRI' },
  { id: 'ambientcg', name: 'ambientCG', licence: 'CC0', commercial: true, login: false,
    style: 'photoreal PBR material sets (brick/asphalt/concrete/tile), few models',
    api: 'https://ambientcg.com/api/v3', verdict: 'PRIMARY for surface PBR textures' },
  { id: 'mint', name: 'Mint free 3D models', licence: 'CC0 1.0', commercial: true, login: false,
    style: 'realistic footwear/clothing props, embedded PBR GLB, direct download',
    api: 'https://mint.gg/free-3d-models/download/<slug>.glb', verdict: 'PRIMARY for footwear (no Poly Haven shoes)' },
  { id: 'kenney', name: 'Kenney', licence: 'CC0', commercial: true, login: false,
    style: 'low-poly flat-colour cartoon kits', api: 'direct zip downloads',
    verdict: 'REJECT for photoreal goal (style), ok for placeholder blockout only' },
  { id: 'quaternius', name: 'Quaternius', licence: 'CC0', commercial: true, login: false,
    style: 'low-poly stylised packs', api: 'direct pack downloads',
    verdict: 'REJECT for photoreal goal (style)' },
  { id: 'sketchfab', name: 'Sketchfab', licence: 'per-model CC0/CC-BY/CC-BY-SA/Standard', commercial: 'per model',
    login: true, style: 'huge range incl. photoreal supermarket props',
    api: 'search public, DOWNLOAD requires OAuth login + attribution for CC-BY',
    verdict: 'EXCLUDED by no-login rule; revisit only if Shem approves an account' },
  { id: 'huggingface', name: 'Hugging Face', licence: 'per-repo (varies, check card)', commercial: 'per repo',
    login: false, style: 'Danfo Classic came from here (CC BY 4.0); mixed quality',
    api: 'https://huggingface.co/api', verdict: 'CASE-BY-CASE: verify licence on repo card before fetch' },
  { id: 'github', name: 'GitHub', licence: 'per-repo (Rocketbox humans MIT already in game)', commercial: 'per repo',
    login: false, style: 'people (Rocketbox), sample models, tools',
    api: 'raw file download', verdict: 'CASE-BY-CASE: licence file must be in repo' },
  { id: 'opengameart', name: 'OpenGameArt', licence: 'per-asset CC0/CC-BY/GPL mix', commercial: 'per asset',
    login: false, style: 'mostly 2D/low-poly', api: 'direct download',
    verdict: 'CASE-BY-CASE, rarely photoreal' },
];

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
async function getJson(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}
async function download(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return Buffer.from(await r.arrayBuffer());
}
async function loadManifest() {
  try { return JSON.parse(await readFile(MANIFEST, 'utf8')); } catch { return { assets: [] }; }
}
async function record(entry) {
  const m = await loadManifest();
  m.assets = m.assets.filter((a) => a.file !== entry.file);
  m.assets.push(entry);
  await writeFile(MANIFEST, JSON.stringify(m, null, 2) + '\n');
}
const sha = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 16);

// Pack a .gltf + external .bin/images into one .glb (embed as bufferViews).
export function packGlb(gltf, externals) {
  const chunks = [];
  let offset = 0;
  const push = (buf) => {
    const pad = (4 - (buf.length % 4)) % 4;
    const view = { buffer: 0, byteOffset: offset, byteLength: buf.length };
    chunks.push(buf, Buffer.alloc(pad));
    offset += buf.length + pad;
    return view;
  };
  gltf.bufferViews = gltf.bufferViews || [];
  // external binary buffer(s) -> keep their bufferViews, shift offsets
  for (const bufDef of gltf.buffers || []) {
    if (!bufDef.uri || bufDef.uri.startsWith('data:')) continue;
    const data = externals.get(path.basename(decodeURIComponent(bufDef.uri)));
    if (!data) throw new Error('missing buffer ' + bufDef.uri);
    const base = offset;
    chunks.push(data, Buffer.alloc((4 - (data.length % 4)) % 4));
    offset += data.length + ((4 - (data.length % 4)) % 4);
    for (const v of gltf.bufferViews) if (v.buffer === gltf.buffers.indexOf(bufDef)) v.byteOffset = (v.byteOffset || 0) + base;
    delete bufDef.uri;
    bufDef.byteLength = offset; // provisional, fixed below
  }
  for (const img of gltf.images || []) {
    if (!img.uri || img.uri.startsWith('data:')) continue;
    const data = externals.get(path.basename(decodeURIComponent(img.uri)));
    if (!data) throw new Error('missing image ' + img.uri);
    img.bufferView = gltf.bufferViews.length;
    img.mimeType = img.uri.endsWith('.png') ? 'image/png' : 'image/jpeg';
    gltf.bufferViews.push(push(data));
    delete img.uri;
  }
  for (const v of gltf.bufferViews) v.buffer = 0;
  const bin = Buffer.concat(chunks);
  gltf.buffers = [{ byteLength: bin.length }];
  const json = Buffer.from(JSON.stringify(gltf));
  const jsonPad = (4 - (json.length % 4)) % 4;
  const total = 12 + 8 + json.length + jsonPad + 8 + bin.length;
  const head = Buffer.alloc(12);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(total, 8);
  const jHead = Buffer.alloc(8);
  jHead.writeUInt32LE(json.length + jsonPad, 0); jHead.writeUInt32LE(0x4e4f534a, 4);
  const bHead = Buffer.alloc(8);
  bHead.writeUInt32LE(bin.length, 0); bHead.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, jHead, json, Buffer.alloc(jsonPad, 0x20), bHead, bin]);
}

async function fetchPolyhaven(id, res, name) {
  const files = await getJson(`https://api.polyhaven.com/files/${id}`);
  const gltfBranch = files.gltf?.[res]?.gltf;
  if (!gltfBranch) throw new Error(`${id}: no gltf at ${res} (have ${Object.keys(files.gltf || {})})`);
  const externals = new Map();
  const main = JSON.parse((await download(gltfBranch.url)).toString());
  for (const [rel, f] of Object.entries(gltfBranch.include || {})) {
    externals.set(path.basename(rel), await download(f.url));
    console.log('  +', rel, Math.round(f.size / 1024) + 'KB');
  }
  const glb = packGlb(main, externals);
  const outName = (name || id.toLowerCase().replace(/_/g, '-')) + '.glb';
  const out = path.join(ROOT, 'public/models/hero', outName);
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, glb);
  await record({ file: `public/models/hero/${outName}`, source: 'polyhaven', id,
    licence: 'CC0', commercial: true, attributionRequired: false,
    page: `https://polyhaven.com/a/${id}`, resolution: res,
    bytes: glb.length, sha256_16: sha(glb), fetched: new Date().toISOString().slice(0, 10) });
  console.log(`OK ${outName} ${(glb.length / 1048576).toFixed(2)}MB CC0`);
  return out;
}

async function fetchMint(slug, name) {
  const url = `https://mint.gg/free-3d-models/download/${slug}.glb`;
  const glb = await download(url);
  if (glb.subarray(0, 4).toString() !== 'glTF') throw new Error(`${slug}: not a GLB`);
  const outName = (name || slug) + '.glb';
  const out = path.join(ROOT, 'public/models/hero', outName);
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, glb);
  await record({ file: `public/models/hero/${outName}`, source: 'mint', id: slug,
    licence: 'CC0 1.0', commercial: true, attributionRequired: false,
    page: `https://mint.gg/free-3d-models/${slug}`,
    bytes: glb.length, sha256_16: sha(glb), fetched: new Date().toISOString().slice(0, 10) });
  console.log(`OK ${outName} ${(glb.length / 1048576).toFixed(2)}MB CC0`);
  return out;
}

async function fetchAmbient(id, res) {
  const url = `https://ambientcg.com/get?file=${id}_${res}-JPG.zip`;
  const zip = await download(url);
  const dir = path.join(ROOT, 'public/textures/pbr', id.toLowerCase());
  await mkdir(dir, { recursive: true });
  const zipPath = path.join(dir, 'src.zip');
  await writeFile(zipPath, zip);
  try { execFileSync('unzip', ['-o', '-q', zipPath, '-x', '*.blend', '*.mtlx', '*.tres', '*.usdc', '*Preview*', '-d', dir]); }
  catch { /* unzip exits 11 when an exclude pattern matches nothing */ }
  execFileSync('rm', [zipPath]);
  await record({ file: `public/textures/pbr/${id.toLowerCase()}/`, source: 'ambientcg', id,
    licence: 'CC0', commercial: true, attributionRequired: false,
    page: `https://ambientcg.com/view?id=${id}`, resolution: res,
    bytes: zip.length, sha256_16: sha(zip), fetched: new Date().toISOString().slice(0, 10) });
  console.log(`OK ambientCG ${id} ${res} ${(zip.length / 1048576).toFixed(2)}MB zip -> ${dir}`);
}

function optimize(file, ratio, texture, meshopt, error = '0.0001') {
  // gltf-transform via npx (cloud, no login): weld/prune/resize/simplify.
  // --meshopt writes EXT_meshopt_compression; game loader sets MeshoptDecoder.
  // Draco/KTX2 need decoder/transcoder hosting — see docs/ASSET-PIPELINE.md.
  const tmp = file.replace(/\.glb$/, '.opt.glb');
  const cmd = ['-y', '@gltf-transform/cli', 'optimize', file, tmp,
    '--texture-size', String(texture), '--simplify-ratio', String(ratio),
    '--simplify-error', String(error),
    '--compress', meshopt ? 'meshopt' : 'false'];
  console.log('npx', cmd.join(' '));
  execFileSync('npx', cmd, { stdio: 'inherit' });
  execFileSync('mv', [tmp, file]);
  return file;
}
async function recordOptimized(file) {
  const rel = path.relative(ROOT, file);
  const m = await loadManifest();
  const entry = m.assets.find((a) => a.file === rel);
  if (!entry) return;
  const buf = await readFile(file);
  entry.bytes = buf.length;
  entry.sha256_16 = sha(buf);
  entry.optimized = 'gltf-transform meshopt/webp';
  await writeFile(MANIFEST, JSON.stringify(m, null, 2) + '\n');
}

async function main() {
  const [cmd, arg] = args;
  if (cmd === 'sources') {
    for (const s of SOURCES) console.log(`${s.name} | ${s.licence} | login:${s.login} | ${s.style}\n  -> ${s.verdict}`);
  } else if (cmd === 'search') {
    const type = flag('type', 'models');
    const slugs = await getJson(`https://api.polyhaven.com/search?q=${encodeURIComponent(arg)}&t=${type}`);
    const list = Array.isArray(slugs) ? slugs : (slugs.results || []).map((r) => r.slug);
    console.log('Poly Haven (CC0):', list.slice(0, 20).join(', ') || 'none');
    if (type === 'textures') {
      const acg = await getJson(`https://ambientcg.com/api/v3/assets?limit=10&q=${encodeURIComponent(arg)}&type=Material`);
      console.log('ambientCG (CC0):', acg.assets.map((a) => a.id).join(', ') || 'none');
    }
  } else if (cmd === 'fetch') {
    await fetchPolyhaven(arg, flag('res', '1k'), flag('name'));
  } else if (cmd === 'fetch-mint') {
    await fetchMint(arg, flag('name'));
  } else if (cmd === 'fetch-texture') {
    await fetchAmbient(arg, flag('res', '1K'));
  } else if (cmd === 'optimize') {
    await recordOptimized(optimize(path.resolve(arg), flag('ratio', '1'), flag('texture', '1024'), args.includes('--meshopt'), flag('error', '0.0001')));
  } else if (cmd === 'manifest') {
    const m = await loadManifest();
    for (const a of m.assets) console.log(`${a.file} | ${a.source}/${a.id} | ${a.licence} | ${(a.bytes / 1048576).toFixed(2)}MB | ${a.page}`);
    console.log(m.assets.length, 'assets,', (m.assets.reduce((s, a) => s + a.bytes, 0) / 1048576).toFixed(2) + 'MB total');
  } else {
    console.log('commands: sources | search <q> | fetch <polyhaven-id> | fetch-mint <slug> | fetch-texture <ambientcg-id> | optimize <glb> | manifest');
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
}
