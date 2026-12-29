// 烤模型：node build.mjs [名字前缀…]
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { MeshoptEncoder as ME, MeshoptSimplifier as MS } from 'meshoptimizer';
import { clamp } from './sdf.mjs'; import { sculpt } from './sculpt.mjs'; import { solids } from './solids.mjs'; import { ZOMBIES, skinOf, crewSkin } from './zombies.mjs'; import { FOES } from './foes.mjs'; import * as AL from './allies.mjs'; import { ages } from './ages.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, '../assets'), cache = path.join(here, '.cache'); fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(cache, { recursive: true });
const quant = (g, skin) => { // 每顶点 24 字节：位置16×3、法线8×3、颜色遮蔽8×4、材质8×4、蒙皮8×4
  const n = g.P.length / 3, s = g.P.reduce((a, v) => Math.max(a, Math.abs(v)), 0), I = n < 65536 ? new Uint16Array(g.I) : g.I, V = new Uint8Array(n * 24), D = new DataView(V.buffer);
  for (let i = 0; i < n; i++) { const o = i * 24; for (let j = 0; j < 3; j++) { D.setInt16(o + j * 2, Math.round(g.P[i * 3 + j] / s * 32767), true); D.setInt8(o + 8 + j, Math.round(g.N[i * 3 + j] * 127)); } for (let j = 0; j < 4; j++) { V[o + 12 + j] = Math.round(clamp(g.C[i * 4 + j]) * 255); V[o + 16 + j] = Math.round(clamp(g.M[i * 4 + j]) * 255); } if (skin) { const [a, b, w] = skin([g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2]]); V[o + 20] = a; V[o + 21] = b; V[o + 22] = Math.round(w * 255); } }
  const enc = I => ME.encodeIndexBuffer(new Uint8Array(I.buffer), I.length, I.BYTES_PER_ELEMENT), o = { s, n, i: I.length, w: I.BYTES_PER_ELEMENT, bufs: [ME.encodeVertexBuffer(V, n, 24), enc(I)] };
  if (skin) { o.i2 = []; for (const [t, e] of [[2400, .014], [800, .04]]) { const [l] = MS.simplify(new Uint32Array(g.I), g.P, 3, t * 3, e, ['Prune']); o.i2.push(l.length); o.bufs.push(enc(n < 65536 ? new Uint16Array(l) : l)); } } // 远看用的中模和影子用的粗模，只多两份索引
  return o;
};
const jobs = {}; for (const k in solids) jobs[k] = () => quant(solids[k]()); for (const k in ages) jobs[k] = () => quant(ages[k]()); const HB = { bb: [[-.8, -.05, -.4], [.8, 2.2, .4]], tol: .0042 };
for (const S of [ZOMBIES, FOES, AL.PEOPLE]) for (const k in S) jobs[k] = () => quant(sculpt(S[k](), HB), S === AL.PEOPLE ? crewSkin : skinOf); for (const k in AL.DOGS) jobs[k] = () => quant(sculpt(AL.DOGS[k](), { bb: [[-.4, -.05, -1], [.4, 1.2, .9]], tol: .0036 }), AL.dogSkin); for (const k in AL.BIRDS) jobs[k] = () => quant(sculpt(AL.BIRDS[k](), { bb: [[-1.3, -.4, -.7], [1.3, .5, .6]], tol: .0032 }), AL.birdSkin);
if (process.env.JOB) { const k = process.env.JOB, t = Date.now(), q = jobs[k](); fs.writeFileSync(path.join(cache, k + '.json'), JSON.stringify({ ...q, bufs: q.bufs.map(b => Buffer.from(b.buffer, b.byteOffset, b.byteLength).toString('base64')) })); console.log(k, q.n, '顶点', q.i / 3, '面', q.i2 ? '粗模 ' + q.i2.map(v => v / 3) : '', Date.now() - t, 'ms'); process.exit(); }
const only = process.argv.slice(2), todo = Object.keys(jobs).filter(k => !only.length || only.some(o => k.startsWith(o)) || !fs.existsSync(path.join(cache, k + '.json')));
await Promise.all([0, 1, 2, 3].map(async () => { while (todo.length) { const k = todo.shift(); await new Promise((r, j) => spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, JOB: k }, stdio: 'inherit' }).on('exit', c => c ? j(new Error(k)) : r())); } }));
const head = {}, chunks = []; let off = 0;
for (const k in jobs) { const q = JSON.parse(fs.readFileSync(path.join(cache, k + '.json'))); q.bufs = q.bufs.map(b => Buffer.from(b, 'base64')); head[k] = { s: q.s, n: q.n, i: q.i, w: q.w, i2: q.i2, o: off, l: q.bufs.map(b => b.length) }; for (const b of q.bufs) { const pad = (4 - b.length % 4) % 4; chunks.push(b, Buffer.alloc(pad)); off += b.length + pad; } }
fs.writeFileSync(path.join(out, 'models.json'), JSON.stringify({ head, bin: Buffer.concat(chunks).toString('base64') })); console.log('共', (off / 1024).toFixed(0), 'KB');
