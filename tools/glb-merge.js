// Merge many static GLBs into one GLB (one top-level node per source file, named after it), with identical images stored once.
// Writes <out>.glb and <out>.json: { name: { min:[x,y,z], max:[x,y,z] } } in the model's own space (node transforms applied).
// usage: node tools/glb-merge.js <out-basename> <file.glb>...   (static meshes only: skins/animations are dropped)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [out, ...files] = process.argv.slice(2);
if (!out || !files.length) { console.error('usage: node tools/glb-merge.js <out> <glb...>'); process.exit(1); }
function readGlb(f) {
  const b = fs.readFileSync(f); if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('not a glb: ' + f);
  let o = 12, json = null, bin = Buffer.alloc(0);
  while (o < b.length) { const len = b.readUInt32LE(o), type = b.readUInt32LE(o + 4), data = b.subarray(o + 8, o + 8 + len); if (type === 0x4e4f534a) json = JSON.parse(data.toString('utf8')); else if (type === 0x004e4942) bin = data; o += 8 + len; }
  return { json, bin };
}
const G = { asset: { version: '2.0', generator: 'astra glb-merge' }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], textures: [], images: [], samplers: [], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }] };
const chunks = []; let binLen = 0;
const pushBin = (buf) => { const pad = (4 - (binLen % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); binLen += pad; } const off = binLen; chunks.push(buf); binLen += buf.length; return off; };
const imgByHash = new Map(), boxes = {};
// node TRS / matrix -> 4x4 column-major
function mat(n) {
  if (n.matrix) return n.matrix.slice();
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0, 2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
}
const mul = (a, b) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };
const apply = (m, p) => [0, 1, 2].map((i) => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]);
for (const f of files) {
  const name = path.basename(f, '.glb').replace(/[^\w.-]+/g, '_');
  const { json: J, bin } = readGlb(f);
  const acc0 = G.accessors.length, mat0 = G.materials.length, tex0 = G.textures.length, smp0 = G.samplers.length, mesh0 = G.meshes.length, node0 = G.nodes.length;
  // images: dedupe by content hash; a repeated image's bytes are not copied again
  const viewOf = (v) => bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
  const dupView = new Map(), imgMap = (J.images || []).map((im) => {
    if (im.uri) throw new Error('external image in ' + f);
    const h = crypto.createHash('sha1').update(viewOf(J.bufferViews[im.bufferView])).digest('hex');
    if (imgByHash.has(h)) { dupView.set(im.bufferView, true); return imgByHash.get(h); }
    imgByHash.set(h, -1 - im.bufferView); return h; // resolved below once the view is copied
  });
  const bvMap = (J.bufferViews || []).map((v, i) => { if (dupView.has(i)) return -1; G.bufferViews.push({ ...v, buffer: 0, byteOffset: pushBin(Buffer.from(viewOf(v))) }); return G.bufferViews.length - 1; });
  imgMap.forEach((h, k) => { if (typeof h !== 'string') return; const im = J.images[k]; const gi = G.images.length; G.images.push({ mimeType: im.mimeType, bufferView: bvMap[im.bufferView], name: im.name }); imgByHash.set(h, gi); imgMap[k] = gi; });
  for (const s of J.samplers || []) G.samplers.push(s);
  for (const t of J.textures || []) G.textures.push({ ...t, source: imgMap[t.source], sampler: t.sampler != null ? smp0 + t.sampler : undefined });
  const fixTex = (o) => { if (o && o.index != null) o.index += tex0; };
  for (const m of J.materials || []) { const c = JSON.parse(JSON.stringify(m)); fixTex(c.pbrMetallicRoughness?.baseColorTexture); fixTex(c.pbrMetallicRoughness?.metallicRoughnessTexture); fixTex(c.normalTexture); fixTex(c.occlusionTexture); fixTex(c.emissiveTexture); G.materials.push(c); }
  for (const a of J.accessors || []) G.accessors.push({ ...a, bufferView: a.bufferView != null ? bvMap[a.bufferView] : undefined });
  for (const m of J.meshes || []) G.meshes.push({ ...m, primitives: m.primitives.map((p) => ({ ...p, attributes: Object.fromEntries(Object.entries(p.attributes).map(([k, v]) => [k, acc0 + v])), indices: p.indices != null ? acc0 + p.indices : undefined, material: p.material != null ? mat0 + p.material : undefined, targets: undefined })) });
  for (const n of J.nodes || []) { const c = { ...n }; delete c.skin; if (c.mesh != null) c.mesh += mesh0; if (c.children) c.children = c.children.map((i) => node0 + i); G.nodes.push(c); }
  // wrapper node per file, bbox from the scene's nodes
  const roots = (J.scenes?.[J.scene || 0]?.nodes || []).map((i) => node0 + i), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const visit = (i, m) => { const n = G.nodes[i], M = mul(m, mat(n)); if (n.mesh != null) for (const p of G.meshes[n.mesh].primitives) { const a = G.accessors[p.attributes.POSITION]; if (!a.min) continue; for (let c = 0; c < 8; c++) { const q = apply(M, [c & 1 ? a.max[0] : a.min[0], c & 2 ? a.max[1] : a.min[1], c & 4 ? a.max[2] : a.min[2]]); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); } } } (n.children || []).forEach((ch) => visit(ch, M)); };
  roots.forEach((r) => visit(r, mat({})));
  boxes[name] = { min: lo.map((v) => +v.toFixed(3)), max: hi.map((v) => +v.toFixed(3)) };
  G.scenes[0].nodes.push(G.nodes.length); G.nodes.push({ name, children: roots });
}
G.buffers[0].byteLength = binLen;
for (const k of ['samplers', 'textures', 'images', 'materials']) if (!G[k].length) delete G[k];
const js = Buffer.from(JSON.stringify(G)), jsPad = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
const binBuf = Buffer.concat(chunks), binPad = Buffer.concat([binBuf, Buffer.alloc((4 - (binBuf.length % 4)) % 4)]);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + jsPad.length + 8 + binPad.length, 8);
const ch = (type, data) => { const h = Buffer.alloc(8); h.writeUInt32LE(data.length, 0); h.writeUInt32LE(type, 4); return Buffer.concat([h, data]); };
fs.writeFileSync(out + '.glb', Buffer.concat([head, ch(0x4e4f534a, jsPad), ch(0x004e4942, binPad)]));
fs.writeFileSync(out + '.json', JSON.stringify(boxes));
console.log(path.basename(out), files.length, 'models,', G.images.length, 'images,', ((12 + 16 + jsPad.length + binPad.length) / 1e6).toFixed(1), 'MB');
