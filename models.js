/* Rap Sheet models. Part 1: GPTS, by GPT-6.3 Astra */
(function (global) {
"use strict";
const T = global.THREE;
const PI = Math.PI;
const TAU = PI * 2;
const sin = Math.sin;
const cos = Math.cos;
const abs = Math.abs;
const max = Math.max;
const min = Math.min;
const sqrt = Math.sqrt;
const clamp = (v, a, b) => max(a, min(b, v));
// New Crescent | Summer 1984
// Local coordinates: +X forward, +Y up, Z across.
const P = {
teal: 0x0f3b3a,
green: 0x1f5a45,
navy: 0x12254a,
blue: 0x2f7fb8,
cream: 0xf3e6c4,
gold: 0xe0a83a,
brick: 0xb5432e,
salmon: 0xf29a8e,
violet: 0x5a4b8a
};
function mix(a, b, t) {
const s = 1 - t;
return (
(Math.round(((a >> 16) & 255) * s + ((b >> 16) & 255) * t) << 16) |
(Math.round(((a >> 8) & 255) * s + ((b >> 8) & 255) * t) << 8) |
Math.round((a & 255) * s + (b & 255) * t)
);
}
function dark(c, t) {
return mix(c, 0x000000, t);
}
function light(c, t) {
return mix(c, 0xffffff, t);
}
const INK = dark(P.navy, 0.38);
const IRON = dark(P.teal, 0.48);
const WHITE = light(P.cream, 0.62);
const IVORY = light(P.cream, 0.22);
const BUTTER = mix(P.gold, P.cream, 0.56);
const WINDOW = mix(P.gold, P.cream, 0.30);
const GLASS = mix(P.blue, P.teal, 0.58);
const SHADE = mix(P.violet, P.navy, 0.52);
const BARK = mix(dark(P.brick, 0.55), P.teal, 0.51);
const BARK2 = mix(BARK, P.gold, 0.14);
const OLIVE = mix(P.green, P.gold, 0.29);
const BROWN = mix(P.brick, P.gold, 0.43);
const LEAF = [
dark(P.teal, 0.18),
P.teal,
P.green,
mix(P.green, P.gold, 0.17)
];
const MOSS = mix(P.green, P.cream, 0.32);
const ROOFS = [P.navy, SHADE, dark(P.green, 0.32), dark(P.brick, 0.32)];
const PAINT = [
[P.cream, P.teal, P.brick],
[mix(P.salmon, P.cream, 0.26), P.green, P.navy],
[mix(P.blue, P.cream, 0.48), P.navy, P.brick],
[mix(P.gold, P.cream, 0.38), P.teal, P.green],
[mix(P.green, P.cream, 0.57), P.teal, P.brick],
[mix(P.violet, P.cream, 0.61), P.navy, P.teal],
[mix(P.brick, P.cream, 0.43), P.green, P.navy]
];
function random(seed) {
let a = 2166136261;
const str = String(seed == null ? 1 : seed);
for (let i = 0; i < str.length; i++) {
a ^= str.charCodeAt(i);
a = Math.imul(a, 16777619);
}
return function () {
a |= 0;
a = (a + 0x6d2b79f5) | 0;
let t = Math.imul(a ^ (a >>> 15), 1 | a);
t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
}
function pick(r, list) {
return list[Math.floor(r() * list.length)];
}
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function cross(a, b) {
return [
a[1] * b[2] - a[2] * b[1],
a[2] * b[0] - a[0] * b[2],
a[0] * b[1] - a[1] * b[0]
];
}
function unit(v) {
const l = sqrt(dot(v, v));
return l > 1e-10 ? mul(v, 1 / l) : [0, 1, 0];
}
function lerp(a, b, t) {
return add(a, mul(sub(b, a), t));
}
const colorCache = new Map();
function rgb(c) {
if (c && c.isColor) return c;
if (!colorCache.has(c)) colorCache.set(c, new T.Color(c));
return colorCache.get(c);
}
const materials = Object.create(null);
function material(name) {
const key = name === "glow" ? "glow" : name === "sign" ? "sign" : "body";
if (!materials[key]) {
materials[key] = new T.MeshLambertMaterial({
color: 0xffffff,
vertexColors: true,
side: T.DoubleSide
});
materials[key].name = "GPTS_" + key;
}
return materials[key];
}
// A geometry accumulator. Frames let several facades share one mesh.
class Batch {
constructor() {
this.p = [];
this.n = [];
this.c = [];
this.frame();
}
frame(x = 0, z = 0, angle = 0, y = 0) {
this.x = x;
this.y = y;
this.z = z;
this.co = cos(angle);
this.si = sin(angle);
return this;
}
vertex(p, n, c) {
const a = this.co;
const b = this.si;
this.p.push(
this.x + a * p[0] - b * p[2],
this.y + p[1],
this.z + b * p[0] + a * p[2]
);
this.n.push(
a * n[0] - b * n[2],
n[1],
b * n[0] + a * n[2]
);
this.c.push(c.r, c.g, c.b);
}
tri(a, b, c, color, na, nb, nc) {
if (!na) {
const f = cross(sub(b, a), sub(c, a));
if (dot(f, f) < 1e-18) return;
na = nb = nc = unit(f);
}
const k = rgb(color);
this.vertex(a, na, k);
this.vertex(b, nb || na, k);
this.vertex(c, nc || na, k);
}
quad(a, b, c, d, color, na, nb, nc, nd) {
this.tri(a, b, c, color, na, nb, nc);
this.tri(a, c, d, color, na, nc, nd);
}
get triangles() {
return this.p.length / 9;
}
bake(parent, name = "body") {
if (!this.p.length) return null;
const g = new T.BufferGeometry();
g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
g.setAttribute("normal", new T.Float32BufferAttribute(this.n, 3));
g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3));
g.computeBoundingBox();
g.computeBoundingSphere();
const m = new T.Mesh(g, material(name));
m.name = name;
m.castShadow = name !== "glow";
m.receiveShadow = true;
parent.add(m);
return m;
}
}
function group(name, parent, x = 0, y = 0, z = 0) {
const g = new T.Group();
g.name = name;
g.position.set(x, y, z);
if (parent) parent.add(g);
return g;
}
function finish(name, b, glow, sign) {
const root = group(name);
b.bake(root);
if (glow) glow.bake(root, "glow");
if (sign) sign.bake(root, "sign");
return root;
}
// Solid primitives with deliberately sharp edges.
function box(b, x, y, z, dx, dy, dz, c) {
const x0 = x - dx / 2, x1 = x + dx / 2;
const y0 = y - dy / 2, y1 = y + dy / 2;
const z0 = z - dz / 2, z1 = z + dz / 2;
const a = [x0, y0, z0], d = [x0, y0, z1];
const e = [x1, y0, z0], f = [x1, y0, z1];
const A = [x0, y1, z0], D = [x0, y1, z1];
const E = [x1, y1, z0], F = [x1, y1, z1];
b.quad(e, E, F, f, c);
b.quad(d, D, A, a, c);
b.quad(A, D, F, E, c);
b.quad(a, e, f, d, c);
b.quad(a, A, E, e, c);
b.quad(f, F, D, d, c);
}
function prism(b, outline, y0, y1, c, caps = 3) {
const p = outline.slice();
let area = 0;
for (let i = 0; i < p.length; i++) {
const a = p[i], d = p[(i + 1) % p.length];
area += a[0] * d[1] - d[0] * a[1];
}
if (area > 0) p.reverse();
const lo = p.map(v => [v[0], y0, v[1]]);
const hi = p.map(v => [v[0], y1, v[1]]);
for (let i = 0; i < p.length; i++) {
const j = (i + 1) % p.length;
b.quad(lo[i], lo[j], hi[j], hi[i], c);
}
for (let i = 1; i < p.length - 1; i++) {
if (caps & 1) b.tri(lo[0], lo[i + 1], lo[i], c);
if (caps & 2) b.tri(hi[0], hi[i], hi[i + 1], c);
}
}
function panel(b, x, y, z, w, h, c) {
const l = z - w / 2, r = z + w / 2;
const d = y - h / 2, u = y + h / 2;
b.quad([x, d, l], [x, u, l], [x, u, r], [x, d, r], c);
}
function sidePanel(b, z, x, y, w, h, c) {
const l = x - w / 2, r = x + w / 2;
const d = y - h / 2, u = y + h / 2;
if (z >= 0) {
b.quad([l, d, z], [r, d, z], [r, u, z], [l, u, z], c);
} else {
b.quad([r, d, z], [l, d, z], [l, u, z], [r, u, z], c);
}
}
function strip(b, x, y0, z0, y1, z1, width, c) {
const dy = y1 - y0, dz = z1 - z0;
const l = sqrt(dy * dy + dz * dz) || 1;
const a = -dz * width * 0.5 / l;
const d = dy * width * 0.5 / l;
b.quad(
[x, y0 - a, z0 - d],
[x, y1 - a, z1 - d],
[x, y1 + a, z1 + d],
[x, y0 + a, z0 + d], c
);
}
function sideStrip(b, z, x0, y0, x1, y1, w, c) {
const dx = x1 - x0, dy = y1 - y0;
const l = sqrt(dx * dx + dy * dy) || 1;
const a = -dy * w * 0.5 / l;
const d = dx * w * 0.5 / l;
b.quad(
[x0 - a, y0 - d, z],
[x1 - a, y1 - d, z],
[x1 + a, y1 + d, z],
[x0 + a, y0 + d, z], c
);
}
// Profile rows are [height, radiusX, radiusZ, offsetX, offsetZ].
// A profile is smooth around its circumference, with separate end caps.
function loft(b, x, y, z, rows, c, n = 8, caps = 3, flat = false) {
const rings = [];
const normals = [];
for (let k = 0; k < rows.length; k++) {
const q = rows[k];
const prev = rows[max(0, k - 1)];
const next = rows[min(rows.length - 1, k + 1)];
const dy = next[0] - prev[0] || 1;
const rx = q[1], rz = q[2] == null ? rx : q[2];
const drx = (next[1] - prev[1]) / dy;
const drz = ((next[2] == null ? next[1] : next[2]) -
(prev[2] == null ? prev[1] : prev[2])) / dy;
const dx = ((next[3] || 0) - (prev[3] || 0)) / dy;
const dz = ((next[4] || 0) - (prev[4] || 0)) / dy;
const ring = [], ns = [];
for (let i = 0; i < n; i++) {
const a = i * TAU / n;
const u = cos(a), v = -sin(a);
ring.push([
x + (q[3] || 0) + rx * u,
y + q[0],
z + (q[4] || 0) + rz * v
]);
const nx = u / max(rx, 0.0001);
const nz = v / max(rz, 0.0001);
ns.push(unit([
nx,
-nx * (dx + drx * u) - nz * (dz + drz * v),
nz
]));
}
rings.push(ring);
normals.push(ns);
}
for (let k = 0; k < rings.length - 1; k++) {
const a = rings[k], d = rings[k + 1];
const na = normals[k], nd = normals[k + 1];
for (let i = 0; i < n; i++) {
const j = (i + 1) % n;
if (flat) {
b.quad(a[i], a[j], d[j], d[i], c);
} else {
b.quad(a[i], a[j], d[j], d[i], c, na[i], na[j], nd[j], nd[i]);
}
}
}
const first = rings[0];
const last = rings[rings.length - 1];
for (let i = 1; i < n - 1; i++) {
if (caps & 1) b.tri(first[0], first[i + 1], first[i], c);
if (caps & 2) b.tri(last[0], last[i], last[i + 1], c);
}
}
function cylinder(b, x, y, z, r0, r1, h, c, n = 8, caps = 3) {
loft(b, x, y - h * 0.5, z, [[0, r0], [h, r1]], c, n, caps);
}
function puff(b, x, y, z, rx, ry, rz, c, n = 7, rings = 4) {
const rows = [], ns = [];
const bottom = [x, y - ry, z];
const top = [x, y + ry, z];
for (let j = 1; j < rings; j++) {
const a = -PI / 2 + PI * j / rings;
const row = [], normals = [];
for (let i = 0; i < n; i++) {
const k = TAU * i / n;
const u = cos(a) * cos(k);
const v = sin(a);
const w = -cos(a) * sin(k);
row.push([x + rx * u, y + ry * v, z + rz * w]);
normals.push(unit([u / rx, v / ry, w / rz]));
}
rows.push(row);
ns.push(normals);
}
const last = rows.length - 1;
for (let i = 0; i < n; i++) {
const j = (i + 1) % n;
b.tri(bottom, rows[0][j], rows[0][i], c,
[0, -1, 0], ns[0][j], ns[0][i]);
for (let k = 0; k < last; k++) {
b.quad(
rows[k][i], rows[k][j], rows[k + 1][j], rows[k + 1][i], c,
ns[k][i], ns[k][j], ns[k + 1][j], ns[k + 1][i]
);
}
b.tri(top, rows[last][i], rows[last][j], c,
[0, 1, 0], ns[last][i], ns[last][j]);
}
}
// Parallel-transported rings avoid twisting at the bends of branches.
function tube(b, path, radii, c, n = 6, caps = 0, flat = false) {
const rings = [], ns = [];
let u;
for (let k = 0; k < path.length; k++) {
const prev = path[max(0, k - 1)];
const next = path[min(path.length - 1, k + 1)];
const t = unit(sub(next, prev));
if (!u) {
u = unit(cross(abs(t[1]) < 0.87 ? [0, 1, 0] : [0, 0, 1], t));
} else {
const projected = sub(u, mul(t, dot(u, t)));
u = dot(projected, projected) > 0.00001
? unit(projected)
: unit(cross(abs(t[1]) < 0.87 ? [0, 1, 0] : [0, 0, 1], t));
}
const v = cross(t, u);
const ring = [], normal = [];
const delta = sub(next, prev);
const slope = (
radii[min(path.length - 1, k + 1)] -
radii[max(0, k - 1)]
) / max(0.001, sqrt(dot(delta, delta)));
for (let i = 0; i < n; i++) {
const a = TAU * i / n;
const radial = add(mul(u, cos(a)), mul(v, sin(a)));
ring.push(add(path[k], mul(radial, radii[k])));
normal.push(unit(sub(radial, mul(t, slope))));
}
rings.push(ring);
ns.push(normal);
}
for (let k = 0; k < path.length - 1; k++) {
for (let i = 0; i < n; i++) {
const j = (i + 1) % n;
const a = rings[k], d = rings[k + 1];
if (flat) {
b.quad(a[i], a[j], d[j], d[i], c);
} else {
b.quad(a[i], a[j], d[j], d[i], c,
ns[k][i], ns[k][j], ns[k + 1][j], ns[k + 1][i]);
}
}
}
const a = rings[0], d = rings[rings.length - 1];
for (let i = 1; i < n - 1; i++) {
if (caps & 1) b.tri(a[0], a[i + 1], a[i], c);
if (caps & 2) b.tri(d[0], d[i], d[i + 1], c);
}
}
function rod(b, a, d, radius, c, n = 6, caps = 3) {
tube(b, [a, d], [radius, radius], c, n, caps);
}
// -------------------------------------------------------------------------
// VEGETATION
// -------------------------------------------------------------------------
function cloud(b, x, y, z, rx, ry, rz, color, low, phase, count) {
const n = count || (low ? 12 : 18);
const rim = [], upper = [], normals = [], upperNormals = [];
const top = [x + rx * 0.06, y + ry, z - rz * 0.05];
const bottom = [x, y - ry * 0.69, z];
for (let i = 0; i < n; i++) {
const a = TAU * i / n + phase;
const notch = i % 3 === 0;
const scale = (notch ? 0.81 : 1.0) + 0.036 * sin(a * 2.0 + phase);
const h = (notch ? -0.14 : 0.035) + sin(a * 3.0 + phase) * 0.09;
const u = cos(a), v = -sin(a);
rim.push([x + u * rx * scale, y + ry * h, z + v * rz * scale]);
upper.push([
x + u * rx * 0.70 * scale,
y + ry * (0.70 + h * 0.52),
z + v * rz * 0.70 * scale
]);
normals.push(unit([u, -0.12, v]));
upperNormals.push(unit([u * 0.60, 0.86, v * 0.60]));
}
for (let i = 0; i < n; i++) {
const j = (i + 1) % n;
b.tri(bottom, rim[j], rim[i], color,
[0, -1, 0], normals[j], normals[i]);
if (low) {
b.tri(top, rim[i], rim[j], color,
[0, 1, 0], normals[i], normals[j]);
} else {
b.quad(rim[i], rim[j], upper[j], upper[i], color,
normals[i], normals[j], upperNormals[j], upperNormals[i]);
b.tri(top, upper[i], upper[j], color,
[0, 1, 0], upperNormals[i], upperNormals[j]);
}
}
}
function hangingMoss(b, p, a, length, width, color, low) {
const side = [cos(a), 0, sin(a)];
const sway = [-sin(a) * width * 0.46, 0, cos(a) * width * 0.46];
const left = sub(p, mul(side, width));
const right = add(p, mul(side, width));
const middle = add(add(p, sway), [0, -length * 0.56, 0]);
const ml = sub(middle, mul(side, width * 0.68));
const mr = add(middle, mul(side, width * 0.62));
const end = add(add(p, mul(side, width * 0.22)), [0, -length, 0]);
b.quad(left, ml, mr, right, color);
b.tri(ml, end, mr, color);
if (!low) {
b.tri(left, add(ml, [0, -length * 0.23, 0]), middle, color);
b.tri(right, middle, add(mr, [0, -length * 0.33, 0]), color);
}
}
function oak(seed = 1, low = false) {
const r = random(seed);
const b = new Batch();
const twist = r() * TAU;
const leanX = 0.16 + r() * 0.32;
const leanZ = (r() - 0.5) * 0.66;
const H = 0.95 + r() * 0.12;
loft(b, 0, 0, 0, [
[0, 1.06, 0.94, 0, 0],
[0.39, 0.79, 0.74, -0.06, 0.03],
[1.32, 0.65, 0.60, 0.05, -0.08],
[2.24, 0.62, 0.54, leanX * 0.76, leanZ * 0.42],
[3.08, 0.72, 0.63, leanX, leanZ],
[3.83, 0.36, 0.34, leanX + 0.14, leanZ]
], BARK, low ? 5 : 8, 0);
if (!low) {
for (let i = 0; i < 5; i++) {
const a = twist + TAU * i / 5;
const d = [cos(a), 0, sin(a)];
const v = [-sin(a), 0, cos(a)];
const far = mul(d, 1.30 + r() * 0.45);
const q = add(mul(d, 0.46), [0.1, 1.23, 0]);
const l = add(mul(d, 0.52), mul(v, 0.38));
const h = sub(mul(d, 0.52), mul(v, 0.38));
const crest = add(mul(d, 0.92), [0, 0.30, 0]);
b.tri(l, far, crest, BARK);
b.tri(far, h, crest, BARK);
b.tri(l, crest, q, BARK2);
b.tri(crest, h, q, BARK);
}
}
const angles = low
? [0, 0.95, 1.65, 2.95, 4.57, 5.49]
: [0, 0.78, 1.57, 2.48, 3.39, 4.68, 5.51];
for (let i = 0; i < angles.length; i++) {
const a = angles[i] + (r() - 0.5) * 0.22;
const u = [cos(a), 0, sin(a)];
const v = [-sin(a), 0, cos(a)];
const main = i === 0 || abs(sin(a)) > 0.91;
const reach = main ? 9.15 + r() * 1.50 : 6.5 + r() * 1.65;
const curl = (r() < 0.5 ? -1 : 1) * (0.55 + r() * 0.72);
const rise = (i % 3) * 0.32 + r() * 0.45;
const point = (t, h, side) => [
leanX + u[0] * reach * t + v[0] * side,
h * H,
leanZ + u[2] * reach * t + v[2] * side
];
const p0 = point(0, 2.67 + rise * 0.50, 0);
const p1 = point(0.19, 3.77 + rise * 0.66, -curl * 0.22);
const p2 = point(0.40, 4.43 + rise, curl * 0.29);
const p3 = point(0.64, 4.69 + rise, curl);
const p4 = point(0.84, 5.27 + rise, curl * 0.66);
const p5 = point(1, 5.93 + rise, curl * 0.12);
const size = main ? 1.0 : 0.79;
tube(b,
low ? [p0, p1, p2, p4, p5] : [p0, p1, p2, p3, p4, p5],
(low ? [0.52, 0.42, 0.32, 0.16, 0.055] :
[0.52, 0.44, 0.34, 0.24, 0.15, 0.055]).map(k => k * size),
BARK, low ? 4 : 5
);
const branchEnd = point(0.76, 6.58 + rise, -curl * 1.42);
if (!low || i % 2 === 0) {
const fork = point(0.54, 5.44 + rise, -curl * 0.73);
if (low) {
tube(b, [p2, fork, branchEnd], [0.20, 0.12, 0.04], BARK, 3);
} else {
tube(b, [p2, fork, point(0.67, 5.83 + rise, -curl * 1.32), branchEnd],
[0.23, 0.16, 0.095, 0.03], BARK, 4);
}
}
const crown = point(0.83, 6.20 + rise, curl * 0.38);
const radius = 2.59 + r() * 0.55;
cloud(b, crown[0], crown[1], crown[2],
radius, 1.49 + r() * 0.32, radius * 0.93,
LEAF[1 + (i % 2)], low, r() * TAU);
puff(b, p5[0], p5[1] + 0.42, p5[2],
1.72, 1.02, 1.63, LEAF[2 + (i % 2)], 5, 3);
if (!low) {
puff(b, branchEnd[0], branchEnd[1] + 0.20, branchEnd[2],
1.91, 1.18, 1.77, LEAF[(i + 1) % 3 + 1], 5, 3);
}
const m = lerp(p2, p4, 0.50);
m[1] -= 0.07;
hangingMoss(b, m, a + 0.52, 0.72 + r() * 1.02,
0.22 + r() * 0.13, MOSS, low);
hangingMoss(b, p4, a - 0.85, 0.59 + r() * 0.88,
0.19, mix(MOSS, P.teal, 0.24), low);
}
cloud(b, leanX, 6.13 * H, leanZ,
5.46, 1.98, 5.28, LEAF[1], low, twist, low ? 12 : 15);
cloud(b, leanX - 1.33, 7.04 * H, leanZ + 1.23,
4.36, 1.94, 4.09, LEAF[2], low, twist + 1.8, low ? 12 : 15);
cloud(b, leanX + 1.13, 7.64 * H, leanZ - 0.73,
3.68, 1.79, 3.83, LEAF[3], low, twist - 0.6, low ? 12 : 15);
return finish("oak", b);
}
function blade(b, start, axis, length, rise, droop, width, color, low, split) {
const d = [cos(axis), 0, sin(axis)];
const v = [-sin(axis), 0, cos(axis)];
const count = low ? 3 : 5;
const spine = [], left = [], right = [];
for (let i = 0; i <= count; i++) {
const t = i / count;
const p = add(start, mul(d, length * t));
p[1] += rise * sin(t * PI * 0.79) - droop * t * t;
const w = width * Math.pow(max(0, sin(PI * t)), 0.66);
const fold = w * 0.29;
spine.push(p);
left.push(add(add(p, mul(v, w)), [0, -fold, 0]));
right.push(add(sub(p, mul(v, w)), [0, -fold, 0]));
}
for (let i = 0; i < count; i++) {
const j = i + 1;
const shade = mix(color, P.teal, 0.23);
if (i === 0) {
b.tri(spine[i], spine[j], left[j], color);
b.tri(spine[i], right[j], spine[j], shade);
} else if (j === count) {
b.tri(spine[i], spine[j], left[i], color);
b.tri(spine[i], right[i], spine[j], shade);
} else if (split && !low) {
const notchL = lerp(left[j], spine[j], 0.34);
const notchR = lerp(right[j], spine[j], 0.23);
b.quad(spine[i], spine[j], notchL, left[i], color);
b.quad(spine[i], right[i], notchR, spine[j], shade);
} else {
b.quad(spine[i], spine[j], left[j], left[i], color);
b.quad(spine[i], right[i], right[j], spine[j], shade);
}
}
}
function palm(seed = 1, low = false) {
const r = random(seed);
const b = new Batch();
const h = 6.3 + r() * 2.8;
const a = r() * TAU;
const lean = 0.49 + r() * 0.91;
const p = t => [
cos(a) * lean * sin(t * PI * 0.66),
h * t,
sin(a) * lean * t * t
];
const path = low ? [p(0), p(0.44), p(0.78), p(1)] :
[p(0), p(0.16), p(0.38), p(0.61), p(0.82), p(1)];
const baseColor = mix(P.gold, BARK, 0.58);
tube(b, path, low ? [0.33, 0.22, 0.18, 0.25] :
[0.34, 0.26, 0.22, 0.19, 0.18, 0.25], baseColor, low ? 5 : 7);
if (!low) {
for (let i = 1; i < 9; i++) {
const t = i * 0.102;
const k = 0.26 - t * 0.075;
tube(b, [p(t), p(t + 0.016)], [k + 0.022, k],
mix(BARK, P.gold, 0.24), 6);
}
}
const top = p(1);
puff(b, top[0], top[1] - 0.11, top[2],
0.49, 0.57, 0.49, BARK, 6, 3);
const count = low ? 10 : 16;
for (let i = 0; i < count; i++) {
const angle = i * 2.39996 + a;
const upright = i >= count * 0.66;
blade(b, top, angle,
upright ? 1.56 + r() * 0.75 : 2.64 + r() * 0.93,
upright ? 1.73 + r() * 0.75 : 0.90 + r() * 0.83,
upright ? 0.39 : 1.47 + r() * 0.99,
upright ? 0.39 : 0.48,
LEAF[1 + i % 3], low, true);
}
return finish("palm", b);
}
function cypress(seed = 1, low = false) {
const r = random(seed);
const b = new Batch();
const h = 7.6 + r() * 2.8;
const lean = (r() - 0.5) * 0.55;
const wood = mix(BARK, P.gold, 0.12);
loft(b, 0, 0, 0, [
[0, 0.94, 0.88],
[0.54, 0.70, 0.65],
[1.53, 0.43, 0.39, 0.04],
[h * 0.48, 0.29, 0.26, lean * 0.4],
[h * 0.77, 0.19, 0.17, lean * 0.8],
[h * 0.96, 0.07, 0.07, lean]
], wood, low ? 6 : 9, 0);
const knees = low ? 5 : 9;
for (let i = 0; i < knees; i++) {
const a = TAU * i / knees + r() * 0.35;
const radius = 1.13 + r() * 1.24;
const x = cos(a) * radius, z = sin(a) * radius;
const hh = 0.36 + r() * 0.65;
loft(b, x, 0, z, [
[0, 0.20, 0.18],
[hh * 0.62, 0.13, 0.12, -cos(a) * 0.055],
[hh, 0.045, 0.045, -cos(a) * 0.10]
], wood, low ? 4 : 5, 2);
if (!low) {
const v = [-sin(a) * 0.24, 0, cos(a) * 0.24];
const toe = [x * 0.81, 0, z * 0.81];
const shoulder = [cos(a) * 0.30, 1.60, sin(a) * 0.30];
const ridge = [cos(a) * 0.73, 0.37, sin(a) * 0.73];
b.tri(add(toe, v), ridge, shoulder, wood);
b.tri(shoulder, ridge, sub(toe, v), BARK);
}
}
const count = low ? 5 : 8;
for (let i = 0; i < count; i++) {
const a = i * 2.39996 + 0.31;
const t = i / count;
const y = h * (0.47 + 0.40 * t);
const radius = 2.38 - t * 0.88 + r() * 0.43;
const q = [lean + cos(a) * radius, y + 1.38, sin(a) * radius];
tube(b, [
[lean * 0.56, y, 0],
[lean + cos(a) * radius * 0.66, y + 0.49, sin(a) * radius * 0.66],
q
], [0.17, 0.11, 0.038], wood, low ? 3 : 4);
cloud(b, q[0], q[1] + 0.22, q[2],
1.74, 0.86, 1.59, LEAF[1 + i % 3], low, a, low ? 9 : 12);
if (i % 2 === 0) {
hangingMoss(b, [q[0], q[1] - 0.15, q[2]], a,
1.0 + r() * 1.38, 0.29, MOSS, low);
}
}
cloud(b, lean, h, 0, 2.28, 1.25, 2.08, LEAF[3], low, 0.6);
return finish("cypress", b);
}
function banana(seed = 1, low = false) {
const r = random(seed);
const b = new Batch();
const count = low ? 2 : 3;
for (let j = 0; j < count; j++) {
const a = j * 2.39996 + r() * 0.6;
const x = j ? cos(a) * 0.48 : 0;
const z = j ? sin(a) * 0.48 : 0;
const h = (j ? 1.32 : 2.17) + r() * 0.49;
const tip = [x + cos(a) * 0.29, h, z + sin(a) * 0.29];
tube(b, [[x, 0, z], [x, h * 0.56, z], tip],
[0.19, 0.16, 0.105], mix(P.green, P.gold, 0.34), low ? 5 : 7);
const leaves = low ? 6 : 9;
for (let i = 0; i < leaves; i++) {
const angle = a + i * 2.39996;
const t = i / leaves;
blade(b, tip, angle,
(1.54 + r() * 0.82) * (j ? 0.80 : 1),
0.64 + 1.53 * t,
1.39 - t * 1.06,
0.40 + r() * 0.16,
LEAF[1 + (i + j) % 3], low, true);
}
if (!low && j === 0) {
const fruit = add(tip, [0.34, -0.46, 0.12]);
rod(b, tip, fruit, 0.044, OLIVE, 5, 0);
for (let i = 0; i < 3; i++) {
puff(b, fruit[0] + 0.05 * i, fruit[1] - i * 0.16, fruit[2],
0.17 - i * 0.025, 0.19, 0.145,
i === 2 ? P.brick : mix(P.green, P.gold, 0.55), 5, 3);
}
}
}
return finish("banana", b);
}
function blossom(b, p, direction, size, color, low) {
const n = unit(direction);
const u = unit(cross(abs(n[1]) > 0.90 ? [1, 0, 0] : [0, 1, 0], n));
const v = cross(n, u);
const center = add(p, mul(n, size * 0.15));
const count = low ? 5 : 10;
const points = [];
for (let i = 0; i < count; i++) {
const a = TAU * i / count;
const radius = size * (low || i % 2 === 0 ? 1.0 : 0.61);
points.push(add(p, add(mul(u, cos(a) * radius), mul(v, sin(a) * radius))));
}
for (let i = 0; i < count; i++) {
b.tri(center, points[i], points[(i + 1) % count], color);
}
if (!low) {
const q = add(center, mul(n, 0.006));
b.tri(add(q, mul(u, -size * 0.20)),
add(q, mul(v, size * 0.24)),
add(q, mul(u, size * 0.20)), P.gold);
}
}
function azalea(seed = 1, low = false) {
const r = random(seed);
const b = new Batch();
const count = low ? 4 : 7;
for (let i = 0; i < count; i++) {
const a = i * 2.39996;
const k = i ? 0.31 + r() * 0.38 : 0;
const x = cos(a) * k;
const z = sin(a) * k;
const h = 0.46 + r() * 0.29;
const radius = 0.51 + r() * 0.24;
puff(b, x, h * 0.67, z,
radius, h * 0.67, radius * 0.93,
LEAF[1 + i % 3], low ? 5 : 7, low ? 3 : 4);
const flowers = low ? 3 : 5;
for (let j = 0; j < flowers; j++) {
const angle = r() * TAU;
const t = 0.22 + r() * 0.74;
const f = sqrt(1 - t * t);
const dir = [cos(angle) * f, t, sin(angle) * f];
const pos = [
x + dir[0] * radius * 1.02,
h * 0.67 + dir[1] * h * 0.69,
z + dir[2] * radius * 0.96
];
blossom(b, pos, dir, 0.091 + r() * 0.087,
j % 3 ? P.salmon : mix(P.salmon, P.cream, 0.35), low);
}
}
return finish("azalea", b);
}
// -------------------------------------------------------------------------
// THE NEUTRAL GROUND STREETCAR
// -------------------------------------------------------------------------
function barrelRoof(b, x0, x1, y, width, rise, c, n) {
const left = [], right = [];
for (let i = 0; i <= n; i++) {
const a = PI * i / n;
const z = -cos(a) * width * 0.5;
const h = y + sin(a) * rise;
left.push([x0, h, z]);
right.push([x1, h, z]);
}
for (let i = 0; i < n; i++) {
const a = PI * i / n, d = PI * (i + 1) / n;
const na = unit([0, sin(a) / rise, -cos(a) / (width * 0.5)]);
const nd = unit([0, sin(d) / rise, -cos(d) / (width * 0.5)]);
b.quad(left[i], left[i + 1], right[i + 1], right[i], c, na, nd, nd, na);
b.tri([x1, y, 0], right[i], right[i + 1], c);
b.tri([x0, y, 0], left[i + 1], left[i], c);
}
}
function streetcar(low = false) {
const b = new Batch(), glow = new Batch();
const bodyGreen = mix(P.green, P.gold, 0.16);
const trim = mix(P.gold, P.cream, 0.23);
const red = dark(P.brick, 0.08);
const outline = [
[-6.65, -0.95], [-6.28, -1.32], [6.28, -1.32],
[6.65, -0.95], [6.65, 0.95], [6.28, 1.32],
[-6.28, 1.32], [-6.65, 0.95]
];
box(b, 0, 0.58, 0, 12.57, 0.38, 2.23, INK);
prism(b, outline, 0.73, 1.62, bodyGreen);
prism(b, outline, 1.62, 1.73, trim);
prism(b, outline, 1.73, 3.16, red);
prism(b, outline, 3.16, 3.29, P.green);
for (const s of [-1, 1]) {
b.frame();                       // fix: the second pair of trucks was drawn in the first side's frame
for (const x of [-4.42, 4.42]) {
box(b, x, 0.55, s * 0.94, 2.66, 0.43, 0.34, IRON);
for (const d of [-0.79, 0.79]) {
rod(b, [x + d, 0.43, s * 0.81],
[x + d, 0.43, s * 1.17], 0.43, INK, low ? 8 : 12);
if (!low) {
rod(b, [x + d, 0.43, s * 1.17],
[x + d, 0.43, s * 1.22], 0.24, SHADE, 8);
rod(b, [x + d, 0.43, s * 1.22],
[x + d, 0.43, s * 1.25], 0.105, IRON, 6);
}
}
}
const angle = s * PI / 2;
b.frame(0, s * 1.32, angle);
glow.frame(0, s * 1.32, angle);
const count = 12;
const span = 10.48;
const step = span / count;
panel(b, 0.012, 2.43, 0, 12.42, 1.40, red);
panel(b, 0.024, 1.03, 0, 12.47, 0.074, trim);
panel(b, 0.024, 1.50, 0, 12.47, 0.045, trim);
for (let i = 0; i < count; i++) {
const z = -span / 2 + step * (i + 0.5);
const w = step - 0.105;
panel(glow, 0.036, 2.42, z, w, 1.18,
i % 4 === 0 ? BUTTER : WINDOW);
panel(b, 0.046, 2.79, z, w, 0.065, red);
if (!low) {
panel(b, 0.052, 2.94, z, 0.04, 0.24, red);
panel(b, 0.032, 1.26, z, w - 0.08, 0.32, P.green);
panel(b, 0.039, 1.26, z, w - 0.16, 0.24, bodyGreen);
}
}
for (const d of [-1, 1]) {
const z = d * 5.74;
panel(b, 0.045, 1.97, z, 0.93, 2.28, dark(P.green, 0.24));
for (const k of [-1, 1]) {
panel(glow, 0.057, 2.37, z + k * 0.202, 0.34, 1.18, WINDOW);
if (!low) panel(b, 0.061, 1.32, z + k * 0.202, 0.32, 0.63, OLIVE);
}
panel(b, 0.070, 1.95, z, 0.052, 2.10, trim);
box(b, 0.12, 0.66, z, 0.34, 0.13, 1.13, IRON);
if (!low) box(b, 0.23, 0.48, z, 0.26, 0.10, 1.05, IRON);
}
box(b, 0.025, 3.18, 0, 0.12, 0.12, 12.62, P.cream);
if (!low) {
box(b, 0.025, 1.72, 0, 0.10, 0.072, 12.54, trim);
}
}
b.frame();
glow.frame();
barrelRoof(b, -6.76, 6.76, 3.27, 2.94, 0.56,
mix(P.cream, P.gold, 0.10), low ? 6 : 10);
box(b, 0, 3.78, 0, 9.13, 0.21, 1.19, bodyGreen);
barrelRoof(b, -4.67, 4.67, 3.87, 1.41, 0.21, P.cream, low ? 4 : 6);
if (!low) {
for (const s of [-1, 1]) {
for (let i = 0; i < 9; i++) {
sidePanel(glow, s * 0.601, -3.96 + i * 0.99,
3.794, 0.78, 0.12, BUTTER);
}
}
}
for (const s of [-1, 1]) {
const angle = s > 0 ? 0 : PI;
b.frame(6.65 * s, 0, angle);
glow.frame(6.65 * s, 0, angle);
for (let i = -1; i <= 1; i++) {
panel(glow, 0.017, 2.40, i * 0.61, 0.53, 1.16, BUTTER);
panel(b, 0.031, 2.78, i * 0.61, 0.53, 0.065, red);
}
panel(b, 0.024, 1.52, 0, 1.87, 0.055, trim);
box(b, 0.024, 3.18, 0, 0.13, 0.23, 1.80, P.green);
panel(b, 0.098, 3.18, 0, 1.37, 0.15, INK);
box(b, 0.082, 0.76, 0, 0.24, 0.18, 2.02, IRON);
rod(b, [0.01, 1.29, 0], [0.22, 1.29, 0],
0.315, IRON, low ? 8 : 12);
rod(b, [0.22, 1.29, 0], [0.257, 1.29, 0],
0.268, trim, low ? 8 : 12);
rod(glow, [0.257, 1.29, 0], [0.278, 1.29, 0],
0.216, light(P.cream, 0.43), low ? 8 : 12);
for (const d of [-1, 1]) {
rod(glow, [0.025, 1.11, d * 0.74], [0.079, 1.11, d * 0.74],
0.088, s > 0 ? P.gold : P.brick, 6);
if (!low) {
rod(b, [0.11, 1.01, d * 0.88], [0.11, 2.88, d * 0.88],
0.035, trim, 5, 0);
}
}
const bars = low ? 5 : 9;
for (let i = 0; i < bars; i++) {
const t = i / (bars - 1) * 2 - 1;
const z0 = t * 0.80;
const z1 = t * 1.13;
const x1 = 0.34 - abs(t) * 0.08;
b.quad(
[0.04, 0.75, z0 - 0.042],
[x1, 0.17, z1 - 0.052],
[x1, 0.17, z1 + 0.052],
[0.04, 0.75, z0 + 0.042], IRON
);
}
rod(b, [0.26, 0.17, -1.15], [0.26, 0.17, 1.15],
0.057, IRON, 5);
}
b.frame();
glow.frame();
box(b, 0.69, 4.13, 0, 1.31, 0.16, 0.69, IRON);
cylinder(b, 0.64, 4.31, 0, 0.19, 0.14, 0.31, P.gold, 7);
tube(b, [[0.64, 4.42, 0], [-1.07, 5.15, 0], [-4.02, 6.15, 0]],
[0.079, 0.060, 0.044], IRON, low ? 4 : 6, 3);
rod(b, [-4.02, 6.15, -0.23], [-4.02, 6.15, 0.23],
0.085, IRON, 6);
if (!low) {
rod(b, [1.11, 4.25, 0], [-1.09, 5.04, 0], 0.041, P.gold, 5);
rod(b, [-4.02, 6.11, 0], [-6.23, 3.64, 0],
0.017, BARK, 3, 0);
}
return finish("streetcar", b, glow);
}
// -------------------------------------------------------------------------
// ARCHITECTURE
// -------------------------------------------------------------------------
function facade(b, g, x, z, a) {
b.frame(x, z, a);
g.frame(x, z, a);
}
function opening(b, g, x, y, z, w, h, shutter, doorColor, door, detail) {
const cy = y + h * 0.5;
const trim = 0.10;
const sw = w * 0.34;
const glass = door ? h * 0.58 : h - 0.22;
const gy = door ? y + h * 0.64 : cy;
panel(b, x + 0.016, cy, z, w + trim * 2, h + 0.18, IVORY);
if (detail > 0) {
panel(b, x + 0.028, cy, z, w, h, door ? doorColor : INK);
}
panel(g, x + 0.041, gy, z, w - 0.15, glass,
door ? WINDOW : BUTTER);
if (detail > 0) {
panel(b, x + 0.056, gy + glass * 0.21, z, w - 0.10, 0.064,
door ? doorColor : IVORY);
}
if (detail > 1) {
panel(b, x + 0.061, gy, z, 0.058, glass, door ? doorColor : IVORY);
if (door) {
panel(b, x + 0.045, y + h * 0.16, z, w * 0.78, h * 0.21,
mix(doorColor, P.cream, 0.17));
panel(b, x + 0.051, y + h * 0.16, z, w * 0.68, h * 0.16, doorColor);
}
box(b, x + 0.092, y - 0.035, z, 0.20, 0.105, w + 0.29, IVORY);
} else if (door) {
panel(b, x + 0.050, y + h * 0.16, z, w - 0.10, h * 0.28, doorColor);
}
for (const s of [-1, 1]) {
const zz = z + s * (w * 0.5 + 0.115 + sw * 0.5);
if (detail > 1) {
box(b, x + 0.060, cy, zz, 0.099, h + 0.035, sw, shutter);
const slat = mix(shutter, P.cream, 0.22);
for (let k = 0; k < 3; k++) {
const yy = y + h * (0.22 + k * 0.275);
b.quad(
[x + 0.114, yy + 0.037, zz - sw * 0.39],
[x + 0.114, yy + 0.037, zz + sw * 0.39],
[x + 0.151, yy - 0.042, zz + sw * 0.39],
[x + 0.151, yy - 0.042, zz - sw * 0.39], slat
);
}
} else {
panel(b, x + 0.069, cy, zz, sw, h, shutter);
if (detail > 0) {
panel(b, x + 0.077, cy, zz, sw * 0.83, 0.072,
mix(shutter, P.cream, 0.24));
}
}
}
}
function flankWindows(b, g, depth, width, floors, floorH, base, count, low) {
for (const s of [-1, 1]) {
facade(b, g, 0, s * width / 2, s * PI / 2);
for (let j = 0; j < floors; j++) {
const y = base + j * floorH + 1.52;
for (let i = 0; i < count; i++) {
const z = (i - (count - 1) / 2) * depth / (count + 0.65);
panel(b, 0.012, y, z, 1.17, 1.95, IVORY);
panel(g, 0.024, y, z, 0.94, 1.72, WINDOW);
if (!low) {
panel(b, 0.034, y + 0.18, z, 1.01, 0.067, IVORY);
panel(b, 0.038, y, z, 0.06, 1.74, IVORY);
}
}
}
}
facade(b, g, 0, 0, 0);
}
function ironRail(b, x, y, z0, z1, bays, low, compact) {
const w = z1 - z0;
const center = (z0 + z1) * 0.5;
const top = y + 0.96;
if (low) {
panel(b, x, top, center, w, 0.095, IRON);
} else {
box(b, x, top, center, 0.105, 0.105, w + 0.04, IRON);
}
panel(b, x, y + 0.14, center, w, 0.075, IRON);
const n = bays * (low ? 1 : compact ? 2 : 3);
const d = w / n;
for (let i = 0; i < n; i++) {
const a = z0 + i * d;
const m = a + d * 0.5;
const e = a + d;
if (low) {
strip(b, x, y + 0.16, a, top - 0.04, m, 0.066, IRON);
strip(b, x, top - 0.04, m, y + 0.16, e, 0.066, IRON);
if (!compact) panel(b, x, y + 0.54, m, 0.055, 0.80, IRON);
} else {
const w0 = 0.048;
strip(b, x, y + 0.54, a, top - 0.05, m, w0, IRON);
strip(b, x, top - 0.05, m, y + 0.54, e, w0, IRON);
strip(b, x, y + 0.54, e, y + 0.19, m, w0, IRON);
strip(b, x, y + 0.19, m, y + 0.54, a, w0, IRON);
panel(b, x, y + 0.54, a, 0.048, 0.81, IRON);
}
}
}
function bracket(b, x, y, z, size, color, low) {
const a = [x, y, z];
const d = [x - size, y, z];
const e = [x, y - size, z];
const f = [x - size * 0.28, y - size * 0.28, z];
b.tri(a, d, f, color);
b.tri(a, f, e, color);
if (!low) {
sideStrip(b, z, x - size * 0.86, y,
x - size * 0.50, y - size * 0.32, 0.073, color);
sideStrip(b, z, x - size * 0.50, y - size * 0.32,
x, y - size * 0.86, 0.073, color);
}
}
function fern(b, x, y, z, low, phase) {
const pot = y - 0.54;
if (low) {
b.quad(
[x, pot, z - 0.13], [x, pot + 0.20, z - 0.25],
[x, pot + 0.20, z + 0.25], [x, pot, z + 0.13], P.brick
);
panel(b, x, y - 0.18, z, 0.036, 0.36, IRON);
} else {
loft(b, x, pot, z, [[0, 0.14], [0.21, 0.26]],
P.brick, 6, 3);
for (const s of [-1, 1]) {
strip(b, x, y, z, pot + 0.21, z + s * 0.22, 0.022, IRON);
}
}
const count = low ? 5 : 7;
for (let i = 0; i < count; i++) {
const a = phase + TAU * i / count;
const r = 0.38 + (i % 3) * 0.074;
const root = [x, pot + 0.20, z];
const tip = [x + cos(a) * r, pot - 0.12 - 0.13 * (i % 2), z + sin(a) * r];
const mid = [x + cos(a) * r * 0.61, pot + 0.37, z + sin(a) * r * 0.61];
const v = [-sin(a) * 0.105, 0, cos(a) * 0.105];
const c = LEAF[1 + i % 3];
if (low) {
b.tri(add(root, v), sub(root, v), tip, c);
} else {
b.tri(root, add(mid, v), sub(mid, v), c);
b.tri(add(mid, v), tip, mid, c);
b.tri(mid, tip, sub(mid, v), c);
}
}
}
function steps(b, x, z, width, height, count, low, color = IVORY) {
const tread = 0.305;
const rise = height / count;
for (let i = 0; i < count; i++) {
const xx = x + (count - i - 0.5) * tread;
const yy = (i + 1) * rise;
if (!low) {
box(b, xx, yy * 0.5, z, tread + 0.008, yy, width, color);
} else {
panel(b, xx + tread / 2, yy - rise / 2, z, width, rise, color);
b.quad(
[xx - tread / 2, yy, z - width / 2],
[xx - tread / 2, yy, z + width / 2],
[xx + tread / 2, yy, z + width / 2],
[xx + tread / 2, yy, z - width / 2],
color
);
}
}
if (low) {
for (const s of [-1, 1]) {
const zz = z + s * width / 2;
b.tri([x, 0, zz], [x, height, zz], [x + count * tread, 0, zz],
mix(color, P.violet, 0.16));
}
}
}
function townhouse(seed = 1, floors = 2, widthMetres = 8, low = false) {
const r = random(seed);
const b = new Batch(), g = new Batch();
const paint = pick(r, PAINT);
const w = max(3.5, Number(widthMetres) || 8);
const levels = max(1, Math.floor(Number(floors) || 2));
const depth = 9.15 + r() * 2.53;
const x = depth / 2;
const fh = 3.39;
const base = 0.18;
const height = base + levels * fh;
const bays = clamp(Math.round(w / 2.72), 2, 5);
const bay = w / bays;
const compact = levels * bays > 9;
const dense = levels * bays > 15;
const gallery = 1.64;
const edge = x + gallery;
const postZ = w / 2 - 0.15;
const trim = r() < 0.68 ? IVORY : mix(P.gold, P.cream, 0.56);
box(b, 0, height / 2, 0, depth, height, w, paint[0]);
box(b, 0, height + 0.13, 0, depth + 0.39, 0.26, w + 0.43, trim);
box(b, 0, height + 0.32, 0, depth + 0.20, 0.13, w + 0.21, pick(r, ROOFS));
panel(b, x + 0.022, 0.15, 0, w, 0.30, mix(paint[0], P.navy, 0.23));
if (!low) {
box(b, x + 0.13, height - 0.14, 0, 0.32, 0.17, w + 0.29, trim);
for (const s of [-1, 1]) {
box(b, x + 0.045, height * 0.5, s * (w / 2 - 0.10),
0.15, height, 0.21, trim);
}
}
for (let j = 0; j < levels; j++) {
const y = base + j * fh;
for (let i = 0; i < bays; i++) {
const z = (i - (bays - 1) / 2) * bay;
const isDoor = j > 0 || i === 0 || (bays >= 4 && i === bays - 1);
const ww = min(1.39, bay * 0.48);
const h = isDoor ? 2.71 : 2.26;
const yy = y + (isDoor ? 0.045 : 0.43);
const detail = low ? (compact ? 0 : 1) : (compact ? 1 : 2);
opening(b, g, x, yy, z, ww, h, paint[1], paint[2], isDoor, detail);
if (!low && !dense) {
panel(b, x + 0.065, y + 2.92, z, ww + 0.32, 0.105, trim);
}
}
if (j > 0) {
box(b, x + gallery / 2, y - 0.095, 0,
gallery + 0.11, 0.19, w + 0.28, trim);
panel(b, edge + 0.061, y - 0.135, 0, w + 0.27, 0.069, IRON);
ironRail(b, edge - 0.015, y, -postZ, postZ, bays, low, compact);
for (const s of [-1, 1]) {
const zz = s * postZ;
sidePanel(b, zz, x + gallery / 2, y + 0.96, gallery, 0.091, IRON);
if (!low) {
sidePanel(b, zz, x + gallery / 2, y + 0.14, gallery, 0.065, IRON);
for (let k = 1; k < 4; k++) {
sidePanel(b, zz, x + gallery * k / 4, y + 0.55,
0.051, 0.81, IRON);
}
}
}
}
}
facade(b, g, 0, 0, PI);
for (let j = 0; j < levels; j++) {
const y = base + j * fh;
for (let i = 0; i < bays; i++) {
const z = (i - (bays - 1) / 2) * bay;
const ww = min(1.39, bay * 0.48);
opening(b, g, x, y + 0.43, z, ww, 2.26, paint[1], paint[2], false, low ? 0 : 1);
}
}
facade(b, g, 0, 0, 0);
box(b, x + gallery / 2, height + 0.044, 0,
gallery + 0.27, 0.16, w + 0.41, paint[1]);
const posts = bays + 1;
for (let i = 0; i < posts; i++) {
const z = -postZ + 2 * postZ * i / (posts - 1);
if (low) {
panel(b, edge, height / 2, z, 0.105, height, IRON);
sidePanel(b, z, edge, height / 2, 0.105, height, IRON);
} else {
box(b, edge, height / 2, z, 0.11, height, 0.11, IRON);
for (let j = 0; j < levels; j++) {
const y = base + (j + 1) * fh - 0.11;
bracket(b, edge, y, z, 0.54, IRON, compact);
if (!compact) {
if (i > 0) strip(b, edge, y - 0.40, z, y, z - 0.40, 0.067, IRON);
if (i < posts - 1) strip(b, edge, y - 0.40, z, y, z + 0.40, 0.067, IRON);
}
}
}
}
const fernCount = low ? (compact ? 1 : 2) : (compact ? 2 : min(4, bays + 1));
for (let i = 0; i < fernCount; i++) {
const z = (i - (fernCount - 1) / 2) * w / fernCount;
fern(b, edge - 0.30,
base + fh * (1 + (i % min(2, levels))) - 0.12,
z, low, r() * TAU);
}
flankWindows(b, g, depth, w, levels, fh, base,
low ? (compact ? 1 : 2) : (compact ? 2 : 3), low);
return finish("townhouse", b, g);
}
function gableRoof(b, x0, x1, base, halfWidth, rise, roofColor, wallColor) {
const a = [x0, base, -halfWidth];
const d = [x0, base + rise, 0];
const e = [x0, base, halfWidth];
const A = [x1, base, -halfWidth];
const D = [x1, base + rise, 0];
const E = [x1, base, halfWidth];
b.quad(a, d, D, A, roofColor);
b.quad(d, e, E, D, roofColor);
b.tri(A, D, E, wallColor);
b.tri(e, d, a, wallColor);
}
function shotgun(seed = 1, low = false) {
const r = random(seed);
const b = new Batch(), g = new Batch();
const paint = pick(r, PAINT);
const w = 4.64 + r() * 0.64;
const depth = 11.12 + r() * 2.67;
const x = depth / 2;
const porch = 1.90;
const edge = x + porch;
const base = 0.84;
const h = 4.10;
const rise = 1.26 + r() * 0.36;
const roof = pick(r, ROOFS);
const trim = IVORY;
const doorSide = r() < 0.5 ? 1 : -1;
box(b, -0.12, base / 2, 0, depth - 0.34, base, w - 0.39,
mix(BARK, P.brick, 0.35));
box(b, 0, (base + h) / 2, 0, depth, h - base, w, paint[0]);
box(b, x + porch / 2, base - 0.105, 0, porch + 0.12, 0.21, w + 0.12, trim);
if (!low) {
for (let i = 0; i < 5; i++) {
const z = -w * 0.40 + i * w * 0.20;
box(b, edge - 0.14, (base - 0.20) / 2, z, 0.27, base - 0.20, 0.27,
mix(P.brick, BARK, 0.36));
}
for (let j = 0; j < 7; j++) {
const y = base + 0.32 + 0.39 * j;
const c = mix(paint[0], P.navy, 0.10);
panel(b, x + 0.008, y, 0, w, 0.032, c);
for (const s of [-1, 1]) {
sidePanel(b, s * (w / 2 + 0.009), 0, y, depth, 0.032, c);
}
}
}
const doorZ = doorSide * w * 0.229;
opening(b, g, x, base + 0.02, doorZ, 1.10, 2.65,
paint[1], paint[2], true, low ? 1 : 2);
opening(b, g, x, base + 0.49, -doorZ, 1.18, 2.09,
paint[1], paint[2], false, low ? 1 : 2);
facade(b, g, 0, 0, PI);
opening(b, g, x, base + 0.49, 0, 1.18, 2.09,
paint[1], paint[2], false, low ? 0 : 1);
facade(b, g, 0, 0, 0);
gableRoof(b, -x - 0.31, edge + 0.24, h, w / 2 + 0.33, rise, roof, paint[0]);
const front = edge + 0.26;
for (const s of [-1, 1]) {
strip(b, front, h - 0.025, s * (w / 2 + 0.33), h + rise, 0, 0.18, trim);
box(b, porch / 2, h - 0.04, s * (w / 2 + 0.12),
depth + porch + 0.57, 0.18, 0.19, trim);
}
box(b, edge, h - 0.12, 0, 0.25, 0.24, w + 0.31, trim);
panel(b, front, h + 0.44, 0, 0.72, 0.55, paint[1]);
for (let i = 0; i < (low ? 2 : 4); i++) {
panel(b, front + 0.012, h + 0.27 + i * (low ? 0.25 : 0.115),
0, 0.58, 0.045, trim);
}
if (!low) {
for (const s of [-1, 1]) {
for (let i = 0; i < 3; i++) {
strip(b, front + 0.017, h + 0.12, s * 0.48,
h + 0.23 + i * 0.17, s * (1.91 - i * 0.31), 0.055, trim);
}
}
}
const posts = [-w * 0.46, 0, w * 0.46];
for (const z of posts) {
box(b, edge - 0.11, (base + h) / 2, z,
0.16, h - base, 0.16, trim);
bracket(b, edge - 0.10, h - 0.22, z, 0.59, paint[1], low);
for (const s of [-1, 1]) {
if (abs(z + s * 0.48) < w / 2) {
strip(b, edge - 0.018, h - 0.76, z, h - 0.22,
z + s * 0.49, 0.092, paint[1]);
}
}
if (!low) {
box(b, edge - 0.11, base + 0.22, z, 0.26, 0.44, 0.26, trim);
box(b, edge - 0.11, h - 0.34, z, 0.27, 0.14, 0.27, trim);
}
}
const railZ = -doorSide * w * 0.23;
panel(b, edge - 0.025, base + 0.83, railZ, w * 0.46, 0.10, trim);
panel(b, edge - 0.025, base + 0.15, railZ, w * 0.46, 0.075, trim);
const n = low ? 5 : 9;
for (let i = 1; i < n; i++) {
const z = -doorSide * w * 0.46 * i / n;
if (low) panel(b, edge - 0.025, base + 0.49, z, 0.078, 0.68, trim);
else box(b, edge - 0.064, base + 0.49, z, 0.078, 0.68, 0.078, trim);
}
steps(b, edge + 0.01, doorZ, 1.64, base, 5, low);
flankWindows(b, g, depth, w, 1, 3.2, base, low ? 3 : 4, low);
if (!low) {
for (const s of [-1, 1]) {
facade(b, g, 0, s * w / 2, s * PI / 2);
for (let i = 0; i < 4; i++) {
const z = (i - 1.5) * depth / 4.65;
for (const d of [-1, 1]) {
box(b, 0.047, base + 1.52, z + d * 0.753,
0.083, 1.93, 0.29, paint[1]);
for (let j = 0; j < 3; j++) {
panel(b, 0.098, base + 0.99 + j * 0.52, z + d * 0.753,
0.23, 0.06, mix(paint[1], P.cream, 0.22));
}
}
}
}
facade(b, g, 0, 0, 0);
}
fern(b, edge - 0.38, h - 0.22, -doorZ, low, r() * TAU);
return finish("shotgun", b, g);
}
function hipRoof(b, x0, x1, z0, z1, y, rise, c) {
const a = [x0, y, z0], d = [x0, y, z1];
const e = [x1, y, z1], f = [x1, y, z0];
const half = min((x1 - x0) * 0.40, (z1 - z0) * 0.40);
const m = (z0 + z1) * 0.5;
const p = [x0 + half, y + rise, m];
const q = [x1 - half, y + rise, m];
b.tri(a, d, p, c);
b.quad(d, e, q, p, c);
b.tri(e, f, q, c);
b.quad(f, a, p, q, c);
}
function mansion(seed = 1, low = false) {
const r = random(seed);
const b = new Batch(), g = new Batch();
const w = 14.2 + r() * 1.6;
const depth = 10.4 + r() * 1.4;
const x = depth / 2;
const porch = 3.18;
const edge = x + porch;
const base = 0.94;
const fh = 3.58;
const h = base + fh * 2;
const wall = mix(P.cream, WHITE, 0.30);
const shadow = mix(P.cream, P.violet, 0.18);
const shutters = pick(r, [P.teal, P.green, P.navy]);
box(b, porch / 2, base / 2, 0, depth + porch, base, w + 0.32, shadow);
box(b, 0, (base + h) / 2, 0, depth, h - base, w, wall);
box(b, x + porch / 2, base + fh - 0.13, 0,
porch + 0.11, 0.26, w + 0.27, WHITE);
box(b, porch / 2, h + 0.11, 0, depth + porch + 0.59,
0.37, w + 0.69, WHITE);
hipRoof(b, -x - 0.49, edge + 0.47, -w / 2 - 0.52, w / 2 + 0.52,
h + 0.28, 2.12, pick(r, ROOFS));
const span = w - 0.83;
const bay = span / 5;
for (let j = 0; j < 2; j++) {
for (let i = 0; i < 5; i++) {
const z = (i - 2) * bay;
const door = i === 2;
opening(b, g, x, base + j * fh + (door ? 0.035 : 0.45), z,
door ? 1.50 : 1.31, door ? 2.94 : 2.40, shutters,
j === 0 ? P.brick : shutters, door, low ? 0 : 2);
}
}
facade(b, g, 0, 0, PI);
for (let j = 0; j < 2; j++) {
for (let i = 0; i < 5; i++) {
const z = (i - 2) * bay;
opening(b, g, x, base + j * fh + 0.45, z, 1.31, 2.40,
shutters, j === 0 ? P.brick : shutters, false, low ? 0 : 1);
}
}
facade(b, g, 0, 0, 0);
for (let i = 0; i < 6; i++) {
const z = -span / 2 + i * bay;
const xx = edge - 0.24;
const y0 = base + 0.29;
const y1 = h - 0.39;
if (low) {
loft(b, xx, 0, z, [[base, 0.275], [h, 0.214]], WHITE, 5, 0);
panel(b, xx + 0.24, h - 0.17, z, 0.69, 0.27, WHITE);
} else {
box(b, xx, base + 0.17, z, 0.75, 0.34, 0.75, WHITE);
cylinder(b, xx, base + 0.38, z, 0.35, 0.29, 0.12, WHITE, 8, 0);
loft(b, xx, 0, z, [[y0 + 0.12, 0.273], [y1, 0.225]],
WHITE, 9, 0);
cylinder(b, xx, h - 0.33, z, 0.24, 0.35, 0.19, WHITE, 8, 0);
box(b, xx, h - 0.15, z, 0.74, 0.19, 0.74, WHITE);
}
}
const railY = base + fh;
const railX = edge - 0.33;
panel(b, railX, railY + 0.94, 0, span, 0.12, WHITE);
panel(b, railX, railY + 0.15, 0, span, 0.105, WHITE);
for (let i = 0; i < 5; i++) {
const z0 = -span / 2 + i * bay;
const n = low ? 3 : 6;
for (let k = 1; k < n; k++) {
const z = z0 + bay * k / n;
panel(b, railX, railY + 0.55, z, low ? 0.11 : 0.088, 0.78, WHITE);
if (!low) {
panel(b, railX + 0.01, railY + 0.50, z, 0.164, 0.27, WHITE);
}
}
}
const px = edge + 0.51;
const pw = bay * 1.60;
b.tri([px, h + 0.25, -pw], [px, h + 1.83, 0],
[px, h + 0.25, pw], wall);
strip(b, px + 0.024, h + 0.24, -pw, h + 1.84, 0, 0.19, WHITE);
strip(b, px + 0.024, h + 1.84, 0, h + 0.24, pw, 0.19, WHITE);
panel(b, px + 0.025, h + 0.28, 0, pw * 2 + 0.15, 0.19, WHITE);
if (!low) {
rod(b, [px, h + 0.90, 0], [px + 0.068, h + 0.90, 0],
0.44, WHITE, 12);
rod(g, [px + 0.069, h + 0.90, 0], [px + 0.082, h + 0.90, 0],
0.34, WINDOW, 12);
panel(b, px + 0.092, h + 0.90, 0, 0.68, 0.055, WHITE);
panel(b, px + 0.094, h + 0.90, 0, 0.055, 0.68, WHITE);
for (const s of [-1, 1]) {
box(b, -x * 0.60, h + 1.12, s * w * 0.31,
0.85, 2.30, 0.75, mix(P.brick, P.cream, 0.18));
box(b, -x * 0.60, h + 2.29, s * w * 0.31,
1.01, 0.19, 0.94, WHITE);
}
}
steps(b, edge + 0.025, 0, 3.65, base, 5, low, WHITE);
flankWindows(b, g, depth, w, 2, fh, base, low ? 2 : 4, low);
return finish("mansion", b, g);
}
function awning(b, x, y, z, width, depth, color, low, count) {
const n = low ? max(3, Math.round(count * 0.60)) : count;
const step = width / n;
const drop = 0.43;
const front = x + depth;
for (let i = 0; i < n; i++) {
const z0 = z - width / 2 + step * i;
const z1 = z0 + step;
const mid = (z0 + z1) / 2;
const c = i % 2 ? IVORY : color;
b.quad([x, y, z0], [x, y, z1],
[front, y - drop, z1], [front, y - drop, z0], c);
const yy = y - drop;
if (low) {
panel(b, front, yy - 0.105, mid, step, 0.21, c);
} else {
const l = [front, yy, z0], d = [front, yy, z1];
const m = [front, yy - 0.31, mid];
const a = [front, yy - 0.20, z0];
const e = [front, yy - 0.20, z1];
b.tri(l, a, m, c);
b.tri(l, m, d, c);
b.tri(d, m, e, c);
}
}
for (const s of [-1, 1]) {
const zz = z + s * width / 2;
b.tri([x, y, zz], [front, y - drop, zz], [x, y - drop, zz], color);
if (!low) {
rod(b, [x, y - 1.04, zz], [front, y - drop - 0.04, zz],
0.031, IRON, 4, 0);
}
}
}
function corner(seed = 1, low = false) {
const r = random(seed);
const b = new Batch(), g = new Batch(), sign = new Batch();
const paint = pick(r, PAINT);
const wall = paint[0];
const trim = paint[1];
const stripe = pick(r, [P.brick, P.green, P.blue, P.gold]);
const a = 5.15;
const cut = 2.55;
const q = a - cut;
const h = 4.73;
const outline = [
[-a, -a], [a, -a], [a, q], [q, a], [-a, a]
];
const expand = s => outline.map(p => [p[0] * s, p[1] * s]);
prism(b, outline, 0, h, wall);
prism(b, expand(1.023), h - 0.23, h + 0.055, trim);
prism(b, expand(1.036), h + 0.055, h + 0.19, IVORY);
if (!low) {
prism(b, expand(1.012), 0.055, 0.31, trim);
prism(b, expand(0.97), h + 0.19, h + 0.32, SHADE);
}
const length = a + q;
const center = (q - a) * 0.5;
for (let face = 0; face < 2; face++) {
if (face === 0) facade(b, g, a, center, 0);
else facade(b, g, center, a, PI / 2);
panel(b, 0.025, 1.77, 0, length - 0.36, 2.86, trim);
const count = 3;
const ww = (length - 0.63) / count;
for (let i = 0; i < count; i++) {
const z = (i - 1) * ww;
panel(g, 0.049, 1.94, z, ww - 0.16, 2.12,
i === 1 ? BUTTER : WINDOW);
panel(b, 0.065, 2.59, z, ww - 0.12, 0.095, trim);
if (!low) {
box(b, 0.092, 1.90, z - ww / 2, 0.16, 2.45, 0.13, trim);
panel(b, 0.079, 2.80, z, 0.064, 0.39, trim);
panel(b, 0.079, 1.75, z, 0.075, 1.66, trim);
panel(b, 0.087, 0.61, z, ww - 0.23, 0.40, wall);
panel(b, 0.092, 0.61, z, ww - 0.37, 0.27, trim);
}
}
if (!low) {
box(b, 0.085, 0.84, 0, 0.19, 0.12, length - 0.24, IVORY);
box(b, 0.085, 3.15, 0, 0.20, 0.14, length - 0.15, IVORY);
for (const s of [-1, 1]) {
box(b, 0.075, 1.78, s * (length / 2 - 0.15),
0.21, 3.55, 0.26, trim);
box(b, 0.095, 3.27, s * (length / 2 - 0.15),
0.31, 0.17, 0.44, IVORY);
}
}
awning(b, 0.10, 3.52, 0, length + 0.14, 1.12, stripe, low, 11);
panel(b, 0.025, 4.02, 0, length - 0.44, 0.16, IVORY);
if (!low) {
for (let i = -2; i <= 2; i++) {
box(b, 0.095, 4.38, i * 1.36, 0.20, 0.29, 0.20, trim);
}
}
}
const cx = (a + q) * 0.5;
const cw = cut * sqrt(2);
facade(b, g, cx, cx, PI / 4);
sign.frame(cx, cx, PI / 4);
panel(b, 0.024, 1.63, 0, cw - 0.18, 3.23, trim);
panel(b, 0.048, 1.58, 0, 2.13, 3.10, IVORY);
panel(b, 0.061, 1.50, 0, 1.89, 2.91, paint[2]);
for (const s of [-1, 1]) {
panel(g, 0.075, 1.88, s * 0.45, 0.71, 1.79, BUTTER);
panel(b, 0.086, 2.40, s * 0.45, 0.75, 0.074, paint[2]);
panel(b, 0.089, 0.53, s * 0.45, 0.70, 0.63, trim);
if (!low) {
box(b, 0.11, 1.38, s * 0.12, 0.091, 0.43, 0.046, P.gold);
box(b, 0.092, 1.72, s * 1.31, 0.20, 3.41, 0.22, IVORY);
box(b, 0.10, 3.28, s * 1.31, 0.32, 0.20, 0.43, trim);
}
}
panel(b, 0.10, 1.55, 0, 0.09, 2.96, paint[2]);
awning(b, 0.11, 3.54, 0, cw + 0.27, 1.08, stripe, low, 7);
box(b, 0.14, 4.06, 0, 0.24, 1.04, cw + 0.19, trim);
panel(b, 0.267, 4.06, 0, cw - 0.035, 0.90, P.gold);
panel(sign, 0.279, 4.06, 0, cw - 0.16, 0.78, IVORY);
if (!low) {
for (const s of [-1, 1]) {
const z = s * 1.45;
rod(b, [0.10, 2.66, z], [0.43, 2.66, z], 0.045, IRON, 5);
cylinder(b, 0.43, 2.58, z, 0.20, 0.07, 0.18, IRON, 6);
puff(g, 0.43, 2.38, z, 0.134, 0.17, 0.134, BUTTER, 6, 3);
cylinder(b, 0.43, 2.23, z, 0.065, 0.13, 0.085, IRON, 6);
}
facade(b, g, -a, 0, PI);
for (let i = -1; i <= 1; i++) {
opening(b, g, 0, 1.12, i * 2.88, 1.14, 1.61, trim, paint[2], false, 1);
}
facade(b, g, 0, -a, -PI / 2);
opening(b, g, 0, 0.08, 2.12, 1.14, 2.55, trim, paint[2], true, 1);
opening(b, g, 0, 1.03, -1.61, 1.28, 1.82, trim, paint[2], false, 1);
}
const root = finish("corner", b, g, sign);
const board = root.getObjectByName("sign");
if (board) {
const pos = board.geometry.getAttribute("position");
const uv = [];
const w = cw - 0.16;
for (let i = 0; i < pos.count; i++) {
const x = pos.getX(i) - cx;
const z = pos.getZ(i) - cx;
const localZ = (-x + z) / sqrt(2);
uv.push(0.5 - localZ / w, (pos.getY(i) - 3.67) / 0.78);
}
board.geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
board.userData.width = w;
board.userData.height = 0.78;
}
return root;
}
// -------------------------------------------------------------------------
// STREET FURNITURE
// -------------------------------------------------------------------------
function lamp(low = false) {
const b = new Batch(), g = new Batch();
const metal = dark(P.green, 0.52);
const brass = mix(P.gold, P.green, 0.21);
const n = low ? 6 : 9;
loft(b, 0, 0, 0, [
[0, 0.32],
[0.16, 0.32],
[0.24, 0.24],
[0.75, 0.19],
[0.93, 0.13],
[3.65, 0.082],
[3.84, 0.145],
[4.11, 0.094]
], metal, n, 3);
for (const y of [0.19, 0.84, 3.73]) {
const radius = y < 0.20 ? 0.30 : y < 1 ? 0.19 : 0.14;
cylinder(b, 0, y, 0, radius, radius, 0.068, brass, n, 0);
}
puff(b, 0, 4.14, 0, 0.136, 0.17, 0.136, brass, 6, 3);
for (const s of [-1, 1]) {
const path = [
[0, 3.73, 0],
[0, 3.95, s * 0.29],
[0, 4.20, s * 0.48],
[0, 4.30, s * 0.84],
[0, 4.23, s * 1.13],
[0, 4.03, s * 1.23]
];
tube(b, path, [0.10, 0.088, 0.077, 0.072, 0.066, 0.063],
metal, low ? 4 : 6);
if (!low) {
tube(b, [
[0, 3.38, 0],
[0, 3.61, s * 0.46],
[0, 3.92, s * 0.66],
[0, 4.15, s * 0.55],
[0, 4.17, s * 0.39],
[0, 4.04, s * 0.35]
], [0.061, 0.05, 0.047, 0.043, 0.038, 0.034], metal, 5);
puff(b, 0, 4.01, s * 0.35, 0.069, 0.069, 0.069, brass, 5, 3);
}
const z = s * 1.23;
cylinder(b, 0, 3.99, z, 0.086, 0.086, 0.19, brass, 6);
cylinder(b, 0, 3.80, z, 0.354, 0.095, 0.25, metal, 6);
cylinder(b, 0, 3.65, z, 0.35, 0.35, 0.072, brass, 6);
loft(g, 0, 0, z, [[3.04, 0.18], [3.60, 0.29]], BUTTER, 6, 3, true);
for (let i = 0; i < 6; i++) {
const a = TAU * i / 6;
const p = [cos(a) * 0.18, 3.04, z + sin(a) * 0.18];
const q = [cos(a) * 0.29, 3.61, z + sin(a) * 0.29];
if (low) {
const v = [-sin(a) * 0.024, 0, cos(a) * 0.024];
b.quad(sub(p, v), add(p, v), add(q, v), sub(q, v), metal);
} else {
rod(b, p, q, 0.024, metal, 4, 0);
}
}
cylinder(b, 0, 3.01, z, 0.11, 0.235, 0.12, metal, 6);
puff(b, 0, 2.90, z, 0.071, 0.11, 0.071, brass, 5, 3);
}
return finish("lamp", b, g);
}
// -------------------------------------------------------------------------
// CHARACTER SHOP
// -------------------------------------------------------------------------
function optionColor(v, fallback) {
if (v == null) return fallback;
if (typeof v === "number") return v;
if (v && v.isColor) return v.getHex();
if (typeof v === "string") {
if (Object.prototype.hasOwnProperty.call(P, v)) return P[v];
if (/^[a-fA-F0-9]{6}$/.test(v)) return parseInt(v, 16);
if (/^#[a-fA-F0-9]{6}$/.test(v)) return parseInt(v.slice(1), 16);
try {
return new T.Color(v).getHex();
} catch (_) {
return fallback;
}
}
return fallback;
}
function buildScale(value) {
if (typeof value === "number" && Number.isFinite(value)) {
return clamp(value, 0.76, 1.38);
}
switch (value) {
case "slim":
case "thin":
case "lean": return 0.82;
case "athletic": return 1.08;
case "broad":
case "stocky": return 1.20;
case "heavy":
case "large": return 1.32;
default: return 1;
}
}
function joint(root, name, parent, x, y, z) {
const g = group(name, parent, x, y, z);
root.userData.joints[name] = g;
return g;
}
function shoe(b, color, scale) {
loft(b, 0, 0, 0, [
[-0.46, 0.161, 0.084 * scale, 0.055],
[-0.423, 0.166, 0.087 * scale, 0.058],
[-0.359, 0.139, 0.078 * scale, 0.038],
[-0.332, 0.085, 0.071 * scale, -0.008]
], color, 6, 3);
panel(b, 0.219, -0.438, 0, 0.106 * scale, 0.019,
mix(color, P.cream, 0.26));
}
function characterHead(root, opts, skin, hair, hat, top, outfit) {
const head = joint(root, "head", root, 0.012, 1.49, 0);
const b = new Batch();
const skinShadow = mix(skin, P.brick, 0.16);
const brow = mix(hair, INK, 0.28);
const hasHat = hat !== "none";
loft(b, 0, 0, 0, [
[0.006, 0.078, 0.087, 0.029],
[0.066, 0.129, 0.126, 0.022],
[0.169, 0.143, 0.147, 0.008],
[0.243, 0.132, 0.139, -0.008],
[0.278, 0.090, 0.102, -0.012]
], skin, 8, 3);
for (const s of [-1, 1]) {
puff(b, -0.012, 0.129, s * 0.143, 0.037, 0.052, 0.024,
skinShadow, 5, 2);
const z = s * 0.058;
const eyeX = 0.145;
panel(b, eyeX, 0.153, z, 0.043, 0.026, IVORY);
panel(b, eyeX + 0.0028, 0.153, z - s * 0.003, 0.021, 0.027, INK);
strip(b, 0.144, 0.186, z - 0.028,
0.183 + s * 0.005, z + 0.028, 0.013, brow);
}
const noseTip = [0.188, 0.112, 0];
const noseTop = [0.145, 0.165, 0];
const noseL = [0.145, 0.105, -0.023];
const noseR = [0.145, 0.105, 0.023];
b.tri(noseTop, noseL, noseTip, skin);
b.tri(noseTop, noseTip, noseR, skin);
b.tri(noseL, noseR, noseTip, skinShadow);
strip(b, 0.149, 0.071, -0.032, 0.066, 0.006,
0.008, mix(P.brick, INK, 0.40));
strip(b, 0.149, 0.066, 0.006, 0.075, 0.035,
0.008, mix(P.brick, INK, 0.40));
loft(b, -0.017, 0, 0, [
[0.201, 0.143, 0.151],
[hasHat ? 0.248 : 0.267, 0.144, 0.149, -0.006],
[hasHat ? 0.268 : 0.310, 0.086, 0.104, -0.011]
], hair, 8, 2);
for (const s of [-1, 1]) {
const z = s * 0.133;
b.quad(
[-0.128, 0.225, z * 0.74],
[-0.111, 0.104, z * 0.77],
[0.041, 0.145, z],
[0.069, 0.231, z], hair
);
b.tri([0.064, 0.231, z], [0.093, 0.154, z * 0.85],
[0.122, 0.222, z * 0.63], hair);
}
if (!hasHat) {
b.tri([0.112, 0.251, -0.095], [0.146, 0.205, -0.051],
[0.135, 0.233, 0.047], hair);
b.tri([0.100, 0.261, 0.012], [0.131, 0.208, 0.072],
[0.109, 0.232, 0.106], hair);
}
let hatColor = optionColor(opts.hatColor,
outfit === "police" ? P.navy : outfit === "band" ? P.brick : top);
if (hat === "fedora" || hat === "straw") {
const straw = hat === "straw";
hatColor = straw ? mix(P.gold, P.cream, 0.58) :
optionColor(opts.hatColor, dark(P.teal, 0.30));
loft(b, 0, 0, 0, [
[0.219, straw ? 0.237 : 0.206, straw ? 0.225 : 0.198],
[0.236, straw ? 0.237 : 0.206, straw ? 0.225 : 0.198]
], hatColor, 9, 3);
loft(b, -0.008, 0, 0, [
[0.232, 0.146, 0.152],
[0.263, 0.144, 0.149],
[0.310, 0.112, 0.121, -0.012]
], hatColor, 8, 2);
loft(b, -0.008, 0, 0, [
[0.237, 0.148, 0.154],
[0.258, 0.147, 0.153]
], straw ? P.brick : P.gold, 8, 0);
} else if (hat === "cap") {
loft(b, -0.007, 0, 0, [
[0.213, 0.153, 0.158],
[0.276, 0.139, 0.143],
[0.310, 0.070, 0.087, -0.013]
], hatColor, 8, 2);
const brim = outfit === "police" ? INK : dark(hatColor, 0.15);
b.quad([0.087, 0.228, -0.130], [0.092, 0.228, 0.130],
[0.217, 0.206, 0.091], [0.217, 0.206, -0.091], brim);
b.tri([0.217, 0.206, -0.091], [0.217, 0.206, 0.091],
[0.247, 0.203, 0], brim);
if (outfit === "police") {
b.quad([0.150, 0.264, -0.026], [0.150, 0.282, 0],
[0.150, 0.264, 0.026], [0.150, 0.237, 0], P.gold);
}
} else if (hat === "band") {
loft(b, 0, 0, 0, [
[0.193, 0.151, 0.154],
[0.235, 0.154, 0.157]
], hatColor, 8, 0);
b.tri([-0.121, 0.223, 0.065], [-0.239, 0.175, 0.092],
[-0.143, 0.192, 0.112], hatColor);
b.tri([-0.140, 0.216, 0.047], [-0.227, 0.126, 0.022],
[-0.147, 0.180, 0.079], hatColor);
}
b.bake(head, "headShape");
}
function person(opts = {}) {
opts = opts || {};
const outfit = opts.outfit || "jacket";
const uniform = outfit === "police";
const band = outfit === "band";
const tracksuit = outfit === "tracksuit";
const dress = outfit === "dress";
const coverall = outfit === "coverall";
const suit = outfit === "suit";
const build = buildScale(opts.build);
const limbScale = 0.76 + build * 0.24;
const skin = optionColor(opts.skin, mix(P.salmon, P.gold, 0.38));
const hair = optionColor(opts.hair, dark(BARK, 0.32));
const top = optionColor(opts.top,
uniform ? P.navy :
band ? P.brick :
suit ? dark(P.teal, 0.24) :
dress ? P.salmon :
coverall ? P.blue :
tracksuit ? P.violet : P.teal);
const bottom = optionColor(opts.bottom,
uniform ? dark(P.navy, 0.24) :
band ? P.navy :
coverall || tracksuit || suit || dress ? top : P.navy);
const shoes = optionColor(opts.shoes, tracksuit ? IVORY : INK);
const hat = opts.hat || (uniform ? "cap" : "none");
const root = group("person");
root.userData.joints = {};
const b = new Batch();
const waist = 0.187 * build;
const shoulder = 0.244 * build;
const chest = 0.154 * (0.80 + build * 0.20);
const hip = 0.105 * build;
loft(b, 0, 0, 0, [
[0.827, 0.142, 0.198 * build],
[0.950, 0.145, waist],
[1.175, chest, shoulder * 0.92],
[1.342, chest * 1.01, shoulder],
[1.422, 0.116, shoulder * 0.84],
[1.459, 0.086, 0.109]
], top, 8, 3);
cylinder(b, 0.007, 1.482, 0, 0.085, 0.082, 0.124, skin, 7, 0);
if (dress) {
loft(b, 0, 0, 0, [
[0.59, 0.229, 0.301 * build, 0.016],
[0.77, 0.184, 0.243 * build],
[0.98, 0.149, waist * 1.03]
], bottom, 8, 3);
loft(b, 0, 0, 0, [
[0.98, 0.152, waist * 1.05],
[1.035, 0.154, waist * 1.07]
], P.gold, 8, 0);
b.tri([0.112, 1.439, -0.094], [0.158, 1.299, 0],
[0.112, 1.439, 0.094], skin);
} else {
loft(b, 0, 0, 0, [
[0.815, 0.144, 0.196 * build],
[0.912, 0.147, 0.207 * build],
[0.967, 0.147, waist * 1.04]
], bottom, 8, 1);
loft(b, 0, 0, 0, [
[0.931, 0.152, waist * 1.09],
[0.981, 0.152, waist * 1.09]
], uniform || !tracksuit ? INK : mix(top, P.cream, 0.25), 8, 0);
if (!tracksuit) panel(b, 0.159, 0.956, 0, 0.075, 0.043, P.gold);
}
if (suit || outfit === "jacket") {
const shirt = suit ? WHITE : mix(P.cream, P.gold, 0.13);
const lapel = mix(top, P.cream, 0.17);
const front = chest + 0.008;
b.tri([0.118, 1.431, -0.099], [front, 1.102, 0],
[0.118, 1.431, 0.099], shirt);
for (const s of [-1, 1]) {
b.quad(
[0.105, 1.431, s * 0.084],
[front + 0.004, 1.305, s * 0.143 * build],
[front + 0.004, 1.259, s * 0.082],
[front + 0.004, 1.104, 0], lapel
);
}
if (suit) {
b.quad([0.136, 1.392, -0.021], [0.136, 1.392, 0.021],
[front + 0.011, 1.207, 0.029], [front + 0.011, 1.207, -0.029], P.brick);
b.tri([front + 0.011, 1.207, -0.029],
[front + 0.011, 1.207, 0.029],
[front + 0.011, 1.166, 0], P.brick);
}
panel(b, chest + 0.008, 1.038, 0.013, 0.016, 0.113, P.gold);
}
if (uniform || coverall) {
const front = chest + 0.013;
const pocket = mix(top, P.cream, 0.16);
panel(b, front, 1.188, 0, 0.019, 0.405, pocket);
for (const s of [-1, 1]) {
const z = s * shoulder * 0.45;
panel(b, chest * 0.94, 1.239, z, 0.114 * build, 0.123, pocket);
panel(b, chest * 0.94 + 0.004, 1.272, z,
0.121 * build, 0.034, dark(top, 0.22));
b.tri([0.094, 1.440, s * 0.11], [front, 1.322, s * 0.026],
[front, 1.362, s * 0.113], pocket);
}
if (uniform) {
const x = chest + 0.014;
const z = -0.097 * build;
b.quad([x, 1.302, z - 0.037], [x, 1.320, z],
[x, 1.302, z + 0.037], [x, 1.236, z], P.gold);
box(b, -0.006, 0.922, 0.213 * build, 0.133, 0.156, 0.073, INK);
box(b, 0.034, 0.953, -0.211 * build, 0.106, 0.105, 0.061, INK);
}
}
if (band) {
panel(b, chest + 0.012, 1.19, 0, 0.028, 0.432, P.gold);
for (let i = 0; i < 4; i++) {
const y = 1.076 + i * 0.079;
for (const s of [-1, 1]) {
strip(b, chest + 0.017, y, 0, y + 0.031,
s * shoulder * 0.64, 0.019, P.gold);
}
}
loft(b, 0, 0, 0, [[1.427, 0.110, 0.136], [1.477, 0.098, 0.121]],
P.gold, 7, 0);
}
if (tracksuit) {
panel(b, chest + 0.012, 1.191, 0, 0.023, 0.428, IVORY);
for (const s of [-1, 1]) {
strip(b, chest + 0.015, 1.278, 0, 1.347,
s * shoulder * 0.79, 0.047, IVORY);
}
}
b.bake(root, "torso");
for (const s of [-1, 1]) {
const side = s < 0 ? "L" : "R";
const hipJoint = joint(root, "hip" + side, root, 0, 0.88, s * hip);
const knee = joint(root, "knee" + side, hipJoint, 0.006, -0.42, 0);
const upperLeg = new Batch(), lowerLeg = new Batch();
const legColor = dress ? skin : bottom;
const legWidth = (dress ? 0.075 : 0.094) * limbScale;
loft(upperLeg, 0, 0, 0, [
[-0.446, 0.079 * limbScale, legWidth * 0.82, 0.008],
[-0.213, 0.095 * limbScale, legWidth * 0.96, 0.002],
[0.042, 0.111 * limbScale, legWidth * 1.05, -0.009]
], legColor, 6, 3);
loft(lowerLeg, 0, 0, 0, [
[-0.371, 0.065 * limbScale, legWidth * 0.74, -0.009],
[-0.155, 0.082 * limbScale, legWidth * 0.86, -0.015],
[0.025, 0.078 * limbScale, legWidth * 0.82]
], legColor, 6, 3);
if (tracksuit || band) {
const stripeColor = band ? P.gold : IVORY;
sideStrip(upperLeg, s * legWidth * 0.93, 0.002, 0.011,
0.006, -0.410, 0.034, stripeColor);
sideStrip(lowerLeg, s * legWidth * 0.83, 0, -0.017,
-0.008, -0.353, 0.034, stripeColor);
}
shoe(lowerLeg, shoes, limbScale);
upperLeg.bake(hipJoint, "thigh" + side);
lowerLeg.bake(knee, "shin" + side);
const shoulderJoint = joint(root, "shoulder" + side, root,
-0.005, 1.365, s * shoulder * 0.96);
const elbow = joint(root, "elbow" + side, shoulderJoint,
0.006, -0.314, s * 0.039);
const upperArm = new Batch(), lowerArm = new Batch();
const shortSleeve = dress || uniform;
const sleeve = top;
const foreColor = shortSleeve ? skin : top;
loft(upperArm, 0, 0, 0, [
[-0.332, 0.061 * limbScale, 0.061 * limbScale, 0.006, s * 0.039],
[-0.127, 0.077 * limbScale, 0.078 * limbScale, -0.006, s * 0.024],
[0.021, 0.090 * limbScale, 0.083 * limbScale, -0.006],
[0.061, 0.049 * limbScale, 0.049 * limbScale, -0.006]
], shortSleeve ? skin : sleeve, 6, 3);
if (shortSleeve) {
loft(upperArm, 0, 0, 0, [
[-0.159, 0.084 * limbScale, 0.086 * limbScale, -0.004, s * 0.027],
[0.019, 0.095 * limbScale, 0.091 * limbScale, -0.004],
[0.065, 0.050, 0.055, -0.006]
], sleeve, 6, 2);
}
loft(lowerArm, 0, 0, 0, [
[-0.267, 0.052 * limbScale, 0.053 * limbScale, 0.038, s * 0.008],
[-0.112, 0.066 * limbScale, 0.065 * limbScale, 0.012, s * 0.008],
[0.021, 0.063 * limbScale, 0.064 * limbScale]
], foreColor, 6, 3);
if (!shortSleeve) {
loft(lowerArm, 0, 0, 0, [
[-0.266, 0.057, 0.058, 0.038, s * 0.008],
[-0.224, 0.061, 0.061, 0.030, s * 0.008]
], band ? P.gold : suit ? IVORY : dark(top, 0.19), 6, 0);
}
if (tracksuit) {
sideStrip(upperArm, s * 0.085 * limbScale, 0, 0.009,
0.008, -0.306, 0.033, IVORY);
sideStrip(lowerArm, s * 0.065 * limbScale, 0, 0.005,
0.037, -0.246, 0.032, IVORY);
}
if (uniform || band) {
box(upperArm, 0, 0.038, s * 0.018, 0.138, 0.036, 0.137,
band ? P.gold : dark(top, 0.34));
}
puff(lowerArm, 0.045, -0.328, s * 0.010,
0.074, 0.098, 0.063, skin, 6, 3);
puff(lowerArm, 0.092, -0.300, -s * 0.027,
0.040, 0.049, 0.034, skin, 5, 2);
upperArm.bake(shoulderJoint, "upperArm" + side);
lowerArm.bake(elbow, "forearm" + side);
}
characterHead(root, opts, skin, hair, hat, top, outfit);
root.userData.height = 1.8;
root.userData.outfit = outfit;
return root;
}
// -------------------------------------------------------------------------
// GUMBO
// -------------------------------------------------------------------------
function dog(low = false) {
const root = group("dog");
root.userData.joints = {};
const b = new Batch();
const fur = mix(P.gold, P.brick, 0.49);
const back = mix(fur, BARK, 0.40);
const darker = mix(fur, BARK, 0.64);
const biscuit = mix(P.gold, P.cream, 0.59);
const muzzle = mix(P.cream, P.gold, 0.21);
const n = low ? 6 : 8;
puff(b, -0.047, 0.471, 0, 0.466, 0.227, 0.206, fur, n, low ? 3 : 4);
puff(b, 0.203, 0.494, 0, 0.253, 0.260, 0.214, fur, n, low ? 3 : 4);
puff(b, -0.116, 0.595, 0, 0.373, 0.126, 0.185, back, n, 3);
tube(b, [[0.228, 0.495, 0], [0.333, 0.658, 0], [0.393, 0.741, 0]],
[0.184, 0.174, 0.149], fur, n);
puff(b, 0.341, 0.473, 0, 0.126, 0.192, 0.155, biscuit, n, 3);
for (const s of [-1, 1]) {
b.tri([0.297, 0.573, s * 0.131],
[0.354, 0.322, s * 0.084],
[0.410, 0.532, s * 0.065], biscuit);
b.tri([0.167, 0.565, s * 0.198],
[0.053, 0.412, s * 0.226],
[0.239, 0.465, s * 0.179], fur);
b.tri([-0.217, 0.585, s * 0.174],
[-0.347, 0.436, s * 0.223],
[-0.126, 0.492, s * 0.200], back);
}
tube(b, [[0.308, 0.614, 0], [0.341, 0.682, 0]],
[0.189, 0.181], P.brick, low ? 7 : 10, 0);
if (!low) {
rod(b, [0.473, 0.552, 0], [0.495, 0.552, 0],
0.053, P.gold, 7);
}
b.bake(root, "coat");
for (const front of [true, false]) {
for (const s of [-1, 1]) {
const name = "leg" + (front ? "F" : "B") + (s < 0 ? "L" : "R");
const pivot = joint(root, name, root,
front ? 0.240 : -0.307, 0.465, s * 0.129);
const leg = new Batch();
const color = front && s < 0 ? biscuit : fur;
const xk = front ? 0.012 : 0.066;
const xa = front ? 0.018 : -0.038;
tube(leg, [
[0, 0.022, 0],
[xk, -0.167, s * 0.012],
[xa, -0.337, s * 0.010],
[xa + 0.015, -0.399, s * 0.012]
], front ? [0.084, 0.063, 0.041, 0.044] :
[0.112, 0.085, 0.044, 0.047], color, low ? 5 : 6, 3);
puff(leg, xa + 0.052, -0.412, s * 0.011,
0.095, 0.053, 0.066, front || s > 0 ? biscuit : darker,
low ? 5 : 6, 3);
leg.bake(pivot, name + "Shape");
}
}
const tail = joint(root, "tail", root, -0.445, 0.563, 0);
const tb = new Batch();
tube(tb, [
[0, 0, 0],
[-0.162, 0.080, 0.014],
[-0.276, 0.213, 0.043],
[-0.299, 0.358, 0.056]
], [0.073, 0.081, 0.068, 0.040], back, low ? 5 : 7, 1);
tube(tb, [
[-0.298, 0.339, 0.055],
[-0.270, 0.427, 0.045],
[-0.209, 0.472, 0.032]
], [0.051, 0.041, 0.009], biscuit, low ? 5 : 6, 2);
tb.bake(tail, "tailShape");
const head = joint(root, "head", root, 0.379, 0.698, 0);
const hb = new Batch();
puff(hb, 0.058, 0.091, 0, 0.226, 0.202, 0.202,
fur, n, low ? 3 : 4);
puff(hb, 0.216, 0.035, 0, 0.170, 0.105, 0.131,
muzzle, n, 3);
puff(hb, 0.211, -0.016, 0, 0.136, 0.075, 0.114,
darker, low ? 5 : 7, 3);
puff(hb, 0.261, -0.065, 0, 0.078, 0.072, 0.059,
P.salmon, low ? 5 : 7, 3);
puff(hb, 0.364, 0.085, 0, 0.070, 0.049, 0.081,
INK, low ? 6 : 8, 3);
for (const s of [-1, 1]) {
const z = s * 0.109;
puff(hb, 0.205, 0.153, z, 0.037, 0.043, 0.037, INK, 5, 3);
if (!low) {
puff(hb, 0.236, 0.167, z - 0.006, 0.010, 0.012, 0.010,
WHITE, 4, 2);
strip(hb, 0.205, 0.210, z - 0.035,
0.216 + s * 0.012, z + 0.035, 0.021, biscuit);
}
const a = [0.136, 0.105, s * 0.163];
const d = [0.201, 0.036, s * 0.129];
const e = [0.044, 0.018, s * 0.238];
const f = [0.100, -0.045, s * 0.186];
hb.tri(a, d, e, biscuit);
hb.tri(e, d, f, biscuit);
if (!low) {
hb.tri([0.091, 0.165, s * 0.164],
[0.012, 0.068, s * 0.247], a, fur);
}
}
// One alert ear and one permanently misbehaving ear.
const earA = [-0.089, 0.182, -0.126];
const earB = [0.118, 0.210, -0.136];
const earC = [-0.050, 0.426, -0.205];
const earD = [-0.103, 0.178, -0.189];
hb.tri(earA, earB, earC, darker);
hb.tri(earB, earD, earC, back);
hb.tri(earD, earA, earC, darker);
hb.tri([-0.057, 0.221, -0.158],
[0.077, 0.229, -0.149],
[-0.044, 0.370, -0.193], mix(P.salmon, fur, 0.44));
const foldA = [-0.094, 0.191, 0.124];
const foldB = [0.115, 0.207, 0.133];
const foldC = [0.021, 0.298, 0.235];
const foldD = [0.062, 0.241, 0.285];
const foldE = [0.088, 0.080, 0.280];
const foldF = [-0.067, 0.121, 0.255];
hb.tri(foldA, foldB, foldC, back);
hb.quad(foldA, foldC, foldD, foldF, darker);
hb.quad(foldC, foldB, foldE, foldD, back);
hb.tri(foldD, foldE, foldF, darker);
hb.tri(foldA, foldF, foldB, darker);
hb.tri([-0.034, 0.253, -0.080],
[0.106, 0.352, -0.043],
[0.095, 0.240, 0.008], back);
hb.tri([-0.068, 0.249, -0.026],
[0.006, 0.344, 0.053],
[0.081, 0.254, 0.087], fur);
hb.bake(head, "headShape");
return root;
}
global.GPTS = {
oak,
palm,
cypress,
banana,
azalea,
streetcar,
townhouse,
shotgun,
mansion,
corner,
lamp,
person,
dog
};
})(window);
/* Part 2: GPTS2, Gumbo and Ti-Boy, by GPT-6.3 Astra */
(function (global) {
"use strict";
const T = global.THREE;
const PI = Math.PI;
const TAU = PI * 2;
const sin = Math.sin;
const cos = Math.cos;
const sqrt = Math.sqrt;
const abs = Math.abs;
const min = Math.min;
const max = Math.max;
const pow = Math.pow;
// Rap Sheet: Neutral Ground
// New Crescent, Louisiana, 1984
// Metres. +X forward. +Y up. Anatomical left is -Z.
const D = {
coat: 0x8e4a22,
chest: 0xb0662f,
mask: 0x5a3020,
ear: 0x22170f,
eye: 0x22170f,
nose: 0x120e0d,
collar: 0x7a2433,
white: 0xffffff
};
const C = {
skin: 0xd99a6c,
skinShadow: 0xba7851,
hair: 0x583721,
hairShade: 0x381f12,
highlight: 0xad7440,
beard: 0x39261e,
mouth: 0x1c1010,
teeth: 0xffffff,
shirt: 0x252831,
shirtEdge: 0x222329,
jeans: 0x385a7b,
denim: 0x213b69,
cuff: 0x42629a,
belt: 0x211c1b,
boot: 0x65442f,
sole: 0x141416,
frame: 0x14202d,
lens: 0x181d27,
reflection: 0x475362,
chrome: 0xc9d2da,
steel: 0x8d99a6,
gunmetal: 0x4c5661
};
const add = (a, b) => [
a[0] + b[0], a[1] + b[1], a[2] + b[2]
];
const sub = (a, b) => [
a[0] - b[0], a[1] - b[1], a[2] - b[2]
];
const mul = (a, s) => [
a[0] * s, a[1] * s, a[2] * s
];
const dot = (a, b) =>
a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
a[1] * b[2] - a[2] * b[1],
a[2] * b[0] - a[0] * b[2],
a[0] * b[1] - a[1] * b[0]
];
function unit(a) {
const d = sqrt(dot(a, a));
return d > 1e-10 ? mul(a, 1 / d) : [0, 1, 0];
}
function lerp(a, b, t) {
return [
a[0] + (b[0] - a[0]) * t,
a[1] + (b[1] - a[1]) * t,
a[2] + (b[2] - a[2]) * t
];
}
function spow(x, p) {
return x < 0 ? -pow(-x, p) : pow(x, p);
}
const colors = new Map();
function color(hex) {
if (!colors.has(hex)) colors.set(hex, new T.Color(hex));
return colors.get(hex);
}
const material = new T.MeshLambertMaterial({
color: 0xffffff,
vertexColors: true,
side: T.DoubleSide
});
material.name = "GPTS2_character";
function rootGroup(name) {
const g = new T.Group();
g.name = name;
g.userData.joints = {};
return g;
}
function joint(root, parent, name, x, y, z) {
const g = new T.Group();
g.name = name;
g.position.set(x, y, z);
parent.add(g);
root.userData.joints[name] = g;
return g;
}
// One merged geometry per independently moving part.
class Batch {
constructor() {
this.p = [];
this.n = [];
this.c = [];
}
get count() {
return this.p.length / 9;
}
vertex(p, n, c) {
this.p.push(p[0], p[1], p[2]);
this.n.push(n[0], n[1], n[2]);
this.c.push(c.r, c.g, c.b);
}
tri(a, b, c, hex, na, nb, nc) {
const f = cross(sub(b, a), sub(c, a));
if (dot(f, f) < 1e-18) return;
if (!na) {
na = nb = nc = unit(f);
}
const k = color(hex);
this.vertex(a, na, k);
this.vertex(b, nb || na, k);
this.vertex(c, nc || na, k);
}
quad(a, b, c, d, hex, na, nb, nc, nd) {
this.tri(a, b, c, hex, na, nb, nc);
this.tri(a, c, d, hex, na, nc, nd);
}
// Project onto the actual triangulated surface from +X.
// Used for facial features that follow the underlying curved geometry.
front(y, z, first = 0, last = this.count) {
let result = -Infinity;
const p = this.p;
const end = min(this.count, last) * 9;
for (let i = first * 9; i < end; i += 9) {
const ay = p[i + 1], az = p[i + 2];
const by = p[i + 4], bz = p[i + 5];
const cy = p[i + 7], cz = p[i + 8];
if (y < min(ay, by, cy) - 1e-7 ||
y > max(ay, by, cy) + 1e-7 ||
z < min(az, bz, cz) - 1e-7 ||
z > max(az, bz, cz) + 1e-7) continue;
const dy0 = by - ay, dz0 = bz - az;
const dy1 = cy - ay, dz1 = cz - az;
const det = dy0 * dz1 - dz0 * dy1;
if (abs(det) < 1e-12) continue;
const u = ((y - ay) * dz1 - (z - az) * dy1) / det;
const v = (dy0 * (z - az) - dz0 * (y - ay)) / det;
if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
const x = p[i] +
u * (p[i + 3] - p[i]) +
v * (p[i + 6] - p[i]);
if (x > result) result = x;
}
return result;
}
bake(parent, name, origin) {
if (!this.p.length) return;
const pos = new Float32Array(this.p);
if (origin) {
for (let i = 0; i < pos.length; i += 3) {
pos[i] -= origin[0];
pos[i + 1] -= origin[1];
pos[i + 2] -= origin[2];
}
}
const geometry = new T.BufferGeometry();
geometry.setAttribute("position", new T.BufferAttribute(pos, 3));
geometry.setAttribute("normal", new T.Float32BufferAttribute(this.n, 3));
geometry.setAttribute("color", new T.Float32BufferAttribute(this.c, 3));
geometry.computeBoundingBox();
geometry.computeBoundingSphere();
const mesh = new T.Mesh(geometry, material);
mesh.name = name;
mesh.castShadow = true;
mesh.receiveShadow = true;
parent.add(mesh);
return mesh;
}
}
function box(b, x, y, z, dx, dy, dz, hex) {
const x0 = x - dx * 0.5, x1 = x + dx * 0.5;
const y0 = y - dy * 0.5, y1 = y + dy * 0.5;
const z0 = z - dz * 0.5, z1 = z + dz * 0.5;
const a = [x0, y0, z0], d = [x0, y0, z1];
const e = [x1, y0, z0], f = [x1, y0, z1];
const A = [x0, y1, z0], D0 = [x0, y1, z1];
const E = [x1, y1, z0], F = [x1, y1, z1];
b.quad(e, E, F, f, hex);
b.quad(d, D0, A, a, hex);
b.quad(A, D0, F, E, hex);
b.quad(a, e, f, d, hex);
b.quad(a, A, E, e, hex);
b.quad(f, F, D0, d, hex);
}
function panel(b, x, y, z, w, h, hex) {
const l = z - w * 0.5, r = z + w * 0.5;
const d = y - h * 0.5, u = y + h * 0.5;
b.quad([x, d, l], [x, u, l], [x, u, r], [x, d, r], hex);
}
// Arbitrary circular-section loft with smooth longitudinal normals.
function skin(b, rings, hex, caps = 3, flat = false) {
const m = rings.length;
const n = rings[0].length;
const normals = [];
if (!flat) {
for (let k = 0; k < m; k++) {
const row = [];
for (let i = 0; i < n; i++) {
const around = sub(
rings[k][(i + 1) % n],
rings[k][(i + n - 1) % n]
);
const along = sub(
rings[min(m - 1, k + 1)][i],
rings[max(0, k - 1)][i]
);
row.push(unit(cross(around, along)));
}
normals.push(row);
}
}
const getColor = typeof hex === "function"
? hex
: function () { return hex; };
for (let k = 0; k < m - 1; k++) {
const a = rings[k], d = rings[k + 1];
for (let i = 0; i < n; i++) {
const j = (i + 1) % n;
const c = getColor(k, i, n);
if (flat) {
b.quad(a[i], a[j], d[j], d[i], c);
} else {
b.quad(
a[i], a[j], d[j], d[i], c,
normals[k][i], normals[k][j],
normals[k + 1][j], normals[k + 1][i]
);
}
}
}
const lo = rings[0];
const hi = rings[m - 1];
for (let i = 1; i < n - 1; i++) {
if (caps & 1) {
b.tri(lo[0], lo[i + 1], lo[i], getColor(-1, i, n));
}
if (caps & 2) {
b.tri(hi[0], hi[i], hi[i + 1], getColor(m - 1, i, n));
}
}
return rings;
}
// Vertical sections: [y, centreX, radiusX, radiusZ, centreZ].
function loft(b, rows, hex, n = 8, caps = 3, exponent = 1, flat = false) {
const rings = [];
for (let k = 0; k < rows.length; k++) {
const row = rows[k], ring = [];
for (let i = 0; i < n; i++) {
const a = TAU * i / n;
ring.push([
row[1] + row[2] * spow(cos(a), exponent),
row[0],
(row[4] || 0) - row[3] * spow(sin(a), exponent)
]);
}
rings.push(ring);
}
return skin(b, rings, hex, caps, flat);
}
function ball(b, x, y, z, rx, ry, rz, hex, n = 8, h = 4) {
const rings = [], normals = [];
const floor = [x, y - ry, z];
const crown = [x, y + ry, z];
for (let k = 1; k < h; k++) {
const a = -PI * 0.5 + PI * k / h;
const row = [], ns = [];
for (let i = 0; i < n; i++) {
const t = TAU * i / n;
const u = cos(a) * cos(t);
const v = sin(a);
const w = -cos(a) * sin(t);
row.push([x + rx * u, y + ry * v, z + rz * w]);
ns.push(unit([u / rx, v / ry, w / rz]));
}
rings.push(row);
normals.push(ns);
}
const last = rings.length - 1;
for (let i = 0; i < n; i++) {
const j = (i + 1) % n;
b.tri(floor, rings[0][j], rings[0][i], hex,
[0, -1, 0], normals[0][j], normals[0][i]);
for (let k = 0; k < last; k++) {
b.quad(
rings[k][i], rings[k][j],
rings[k + 1][j], rings[k + 1][i], hex,
normals[k][i], normals[k][j],
normals[k + 1][j], normals[k + 1][i]
);
}
b.tri(crown, rings[last][i], rings[last][j], hex,
[0, 1, 0], normals[last][i], normals[last][j]);
}
}
// Parallel-transported cross sections for curved tails and necks.
function sweep(b, path, radii, hex, n = 6, caps = 0, pointed = false) {
const rings = [];
const count = pointed ? path.length - 1 : path.length;
let u;
for (let k = 0; k < count; k++) {
const t = unit(sub(
path[min(path.length - 1, k + 1)],
path[max(0, k - 1)]
));
if (!u) {
u = unit(cross(abs(t[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0], t));
} else {
const q = sub(u, mul(t, dot(u, t)));
u = dot(q, q) > 1e-8
? unit(q)
: unit(cross(abs(t[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0], t));
}
const v = cross(t, u);
const ring = [];
for (let i = 0; i < n; i++) {
const a = TAU * i / n;
ring.push(add(path[k], add(
mul(u, cos(a) * radii[k]),
mul(v, sin(a) * radii[k])
)));
}
rings.push(ring);
}
skin(b, rings, hex, pointed ? caps & 1 : caps);
if (pointed) {
const last = rings[rings.length - 1];
const base = path[path.length - 2];
const tip = path[path.length - 1];
const tangent = unit(sub(tip, base));
for (let i = 0; i < n; i++) {
const j = (i + 1) % n;
const na = unit(add(unit(sub(last[i], base)), mul(tangent, 0.34)));
const nb = unit(add(unit(sub(last[j], base)), mul(tangent, 0.34)));
b.tri(last[i], last[j], tip, hex, na, nb, tangent);
}
}
}
function rod(b, a, d, radius, hex, n = 6, caps = 3) {
sweep(b, [a, d], [radius, radius], hex, n, caps);
}
function ringTube(b, center, axis, major, minor, hex, n, m) {
const t = unit(axis);
const u = unit(cross(t, [0, 0, 1]));
const v = cross(t, u);
const rows = [], normals = [];
for (let i = 0; i < n; i++) {
const a = TAU * i / n;
const radial = add(mul(u, cos(a)), mul(v, sin(a)));
const spine = add(center, mul(radial, major));
const row = [], ns = [];
for (let j = 0; j < m; j++) {
const q = TAU * j / m;
const normal = add(mul(radial, cos(q)), mul(t, sin(q)));
row.push(add(spine, mul(normal, minor)));
ns.push(normal);
}
rows.push(row);
normals.push(ns);
}
for (let i = 0; i < n; i++) {
const ii = (i + 1) % n;
for (let j = 0; j < m; j++) {
const jj = (j + 1) % m;
b.quad(
rows[i][j], rows[ii][j], rows[ii][jj], rows[i][jj], hex,
normals[i][j], normals[ii][j], normals[ii][jj], normals[i][jj]
);
}
}
}
function projected(b, y, z, first, last, fallback, lift = 0.002) {
const x = b.front(y, z, first, last);
return [Number.isFinite(x) ? x + lift : fallback, y, z];
}
function faceSpot(b, y, z, ry, rz, hex, first, last, fallback, n) {
const center = projected(b, y, z, first, last, fallback, 0.0038);
const points = [];
for (let i = 0; i < n; i++) {
const a = TAU * i / n;
points.push(projected(
b, y + cos(a) * ry, z + sin(a) * rz,
first, last, fallback, 0.0028
));
}
for (let i = 0; i < n; i++) {
b.tri(center, points[i], points[(i + 1) % n], hex);
}
}
// -------------------------------------------------------------------------
// GUMBO
// -------------------------------------------------------------------------
function gumboBody(b, low) {
// Each longitudinal section reserves a changing arc for the chest.
// The two colours meet on the same continuous surface.
const sections = low ? [
[-0.527, 0.575, 0.087, 0.094, 0.40],
[-0.425, 0.580, 0.225, 0.196, 0.40],
[-0.230, 0.575, 0.233, 0.205, 0.34],
[-0.035, 0.588, 0.243, 0.213, 0.82],
[ 0.132, 0.583, 0.267, 0.235, 1.08],
[ 0.270, 0.575, 0.208, 0.195, 1.48],
[ 0.353, 0.573, 0.090, 0.103, 2.13]
] : [
[-0.536, 0.575, 0.072, 0.079, 0.48],
[-0.476, 0.578, 0.177, 0.166, 0.48],
[-0.343, 0.578, 0.244, 0.214, 0.42],
[-0.207, 0.576, 0.227, 0.201, 0.25],
[-0.037, 0.588, 0.239, 0.209, 0.74],
[ 0.132, 0.583, 0.267, 0.235, 1.04],
[ 0.254, 0.577, 0.229, 0.207, 1.35],
[ 0.327, 0.573, 0.155, 0.161, 1.73],
[ 0.361, 0.574, 0.065, 0.084, 2.17]
];
const n = low ? 8 : 10;
const patchStart = low ? 2 : 3;
const patchArc = 2;
const rings = [];
for (let k = 0; k < sections.length; k++) {
const q = sections[k];
const row = [];
for (let i = 0; i < n; i++) {
let a;
if (i <= patchArc) {
a = q[4] * i / patchArc;
} else if (i >= n - patchArc) {
a = TAU - q[4] * (n - i) / patchArc;
} else {
a = q[4] + (TAU - 2 * q[4]) *
(i - patchArc) / (n - 2 * patchArc);
}
row.push([
q[0],
q[1] - q[2] * cos(a),
-q[3] * sin(a)
]);
}
rings.push(row);
}
skin(b, rings, function (k, i, count) {
if (k === sections.length - 1) return D.chest;
if (k >= patchStart && (i < patchArc || i >= count - patchArc)) {
return D.chest;
}
return D.coat;
}, 3);
const axis = unit([0.625, 0.781, 0]);
const collarCenter = [0.148, 0.739, 0];
sweep(b, [
add(collarCenter, mul(axis, -0.153)),
add(collarCenter, mul(axis, 0.142))
], [0.213, 0.208], D.coat, low ? 8 : 10);
ringTube(b, collarCenter, axis, 0.221, 0.035,
D.collar, low ? 10 : 12, low ? 4 : 5);
}
function gumboLeg(root, front, s, low) {
const name = "leg" + (front ? "F" : "B") + (s < 0 ? "L" : "R");
const pivot = [
front ? 0.153 : -0.330,
front ? 0.641 : 0.628,
s * (front ? 0.139 : 0.136)
];
const j = joint(root, root, name, pivot[0], pivot[1], pivot[2]);
const b = new Batch();
const x = pivot[0], z = pivot[2];
const outer = s * 0.014;
const rows = front ? [
[0.081, x + 0.014, 0.063, 0.064, z + outer],
[0.153, x + 0.004, 0.062, 0.061, z + outer],
[0.289, x - 0.008, 0.070, 0.066, z + outer],
[0.414, x - 0.014, 0.086, 0.081, z + outer * 0.8],
[0.556, x - 0.003, 0.111, 0.098, z],
[0.697, x + 0.002, 0.101, 0.086, z * 0.92]
] : [
[0.081, x - 0.012, 0.064, 0.064, z + outer],
[0.171, x - 0.042, 0.061, 0.063, z + outer],
[0.260, x - 0.057, 0.072, 0.071, z + outer],
[0.381, x + 0.033, 0.100, 0.088, z + outer * 0.6],
[0.530, x + 0.024, 0.135, 0.111, z],
[0.684, x - 0.009, 0.121, 0.096, z * 0.92]
];
const selected = low
? [rows[0], rows[2], rows[4], rows[5]]
: rows;
loft(b, selected, D.coat, low ? 5 : 7, 2);
const pawX = x + (front ? 0.063 : 0.032);
const pawZ = z + outer;
ball(b, pawX, 0.085, pawZ,
front ? 0.139 : 0.132,
0.085,
front ? 0.108 : 0.103,
D.coat, low ? 5 : 7, low ? 3 : 4);
b.bake(j, name + "Shape", pivot);
}
function gumboTail(root, low) {
const origin = [-0.422, 0.629, 0];
const j = joint(root, root, "tail", origin[0], origin[1], origin[2]);
const b = new Batch();
const path = [
[-0.405, 0.609, 0.000],
[-0.519, 0.666, 0.012],
[-0.593, 0.751, 0.037],
[-0.607, 0.851, 0.071],
[-0.566, 0.949, 0.104],
[-0.491, 1.005, 0.125],
[-0.402, 1.019, 0.134]
];
if (low) {
sweep(b,
[path[0], path[1], path[2], path[4], path[5], path[6]],
[0.095, 0.099, 0.083, 0.057, 0.034, 0],
D.coat, 5, 0, true);
} else {
sweep(b, path,
[0.095, 0.100, 0.091, 0.079, 0.060, 0.035, 0],
D.coat, 7, 0, true);
}
b.bake(j, "tailShape", origin);
}
function gumboEar(b, s, low) {
// Tall, solid tapered wedges. The front and back have different profiles.
const front = [
[0.348, 0.990, s * 0.022],
[0.350, 1.080, s * 0.035],
[0.263, 1.250, s * 0.133],
[0.309, 1.105, s * 0.186],
[0.326, 0.995, s * 0.174]
];
const back = [
[0.216, 0.981, s * 0.026],
[0.225, 1.073, s * 0.039],
[0.240, 1.238, s * 0.133],
[0.202, 1.101, s * 0.181],
[0.195, 0.985, s * 0.167]
];
const frontCenter = [0.349, 1.087, s * 0.106];
const backCenter = [0.186, 1.078, s * 0.109];
function tri(a, d, e, color) {
if (s > 0) b.tri(a, d, e, color);
else b.tri(a, e, d, color);
}
function quad(a, d, e, f, color) {
if (s > 0) b.quad(a, d, e, f, color);
else b.quad(a, f, e, d, color);
}
const inner = [];
if (!low) {
for (let i = 0; i < front.length; i++) {
const p = lerp(front[i], frontCenter, i === 2 ? 0.065 : 0.119);
p[0] += 0.003;
inner.push(p);
}
}
for (let i = 0; i < 5; i++) {
const k = (i + 1) % 5;
quad(front[i], back[i], back[k], front[k], D.coat);
tri(backCenter, back[k], back[i], D.coat);
if (low) {
tri(frontCenter, front[i], front[k], D.ear);
} else {
quad(front[i], front[k], inner[k], inner[i], D.coat);
tri(frontCenter, inner[i], inner[k], D.ear);
}
}
}
function gumboHead(root, low) {
const origin = [0.191, 0.735, 0];
const j = joint(root, root, "head", origin[0], origin[1], origin[2]);
const b = new Batch();
ball(b, 0.290, 0.854, 0,
0.264, 0.249, 0.268, D.coat,
low ? 10 : 12, low ? 5 : 6);
gumboEar(b, -1, low);
gumboEar(b, 1, low);
const muzzleFirst = b.count;
ball(b, 0.469, 0.766, 0,
0.146, 0.119, 0.202, D.mask,
low ? 8 : 12, low ? 4 : 5);
const muzzleLast = b.count;
for (const s of [-1, 1]) {
const eyeY = 0.913;
const eyeZ = s * 0.119;
const eyeFirst = b.count;
ball(b, 0.512, eyeY, eyeZ,
0.053, 0.062, 0.058, D.eye,
low ? 6 : 8, low ? 3 : 4);
const eyeLast = b.count;
faceSpot(b, eyeY + 0.021, eyeZ - 0.013,
low ? 0.014 : 0.0155,
low ? 0.013 : 0.0145,
D.white, eyeFirst, eyeLast, 0.559,
low ? 4 : 6);
}
ball(b, 0.596, 0.808, 0,
0.066, 0.057, 0.087,
D.nose, low ? 6 : 8, low ? 3 : 4);
const smile = [];
const count = low ? 6 : 10;
for (let i = 0; i <= count; i++) {
const t = i / count * 2 - 1;
const z = t * 0.128;
const y = 0.706 + 0.043 * t * t;
const w = 0.0062 * (1 - 0.58 * pow(abs(t), 4));
smile.push([
projected(b, y - w, z, muzzleFirst, muzzleLast, 0.555, 0.0045),
projected(b, y + w, z, muzzleFirst, muzzleLast, 0.555, 0.0045)
]);
}
for (let i = 0; i < count; i++) {
b.quad(smile[i][0], smile[i][1],
smile[i + 1][1], smile[i + 1][0], D.ear);
}
b.bake(j, "headShape", origin);
}
function gumbo(low = false) {
low = !!low;
const root = rootGroup("gumbo");
const b = new Batch();
gumboBody(b, low);
b.bake(root, "coat");
gumboLeg(root, true, -1, low);
gumboLeg(root, true, 1, low);
gumboLeg(root, false, -1, low);
gumboLeg(root, false, 1, low);
gumboTail(root, low);
gumboHead(root, low);
root.userData.height = 1.25;
root.userData.shoulderHeight = 0.85;
return root;
}
// -------------------------------------------------------------------------
// CHAD "TI-BOY" ARCENEAUX
// -------------------------------------------------------------------------
const SCALE = 1.88 / 1.80;
const HIP_Y = 0.88 * SCALE;
const KNEE_DY = 0.42 * SCALE;
const KNEE_Y = HIP_Y - KNEE_DY;
const SHOULDER_Y = 1.365 * SCALE;
const ELBOW_DY = 0.314 * SCALE;
const HEAD_Y = 1.49 * SCALE;
const HEAD_TOP = 1.88 - HEAD_Y;
const HIP_Z = 0.130;
const SHOULDER_Z = 0.318;
function tiBoyBody(b, low) {
const jeans = low ? [
[0.853, -0.011, 0.164, 0.237],
[1.018,  0.000, 0.171, 0.233]
] : [
[0.851, -0.011, 0.157, 0.222],
[0.923, -0.007, 0.177, 0.250],
[1.018,  0.000, 0.171, 0.233]
];
loft(b, jeans, C.jeans, low ? 6 : 8, 3, 0.82);
const shirt = low ? [
[0.996,  0.000, 0.178, 0.239],
[1.112, -0.002, 0.186, 0.253],
[1.335,  0.008, 0.207, 0.325],
[1.431, -0.006, 0.191, 0.342],
[1.514, -0.004, 0.124, 0.161]
] : [
[0.996,  0.000, 0.178, 0.239],
[1.098, -0.002, 0.181, 0.249],
[1.232,  0.003, 0.197, 0.288],
[1.353,  0.009, 0.212, 0.324],
[1.437, -0.007, 0.190, 0.344],
[1.514, -0.004, 0.124, 0.161]
];
loft(b, shirt, C.shirt, low ? 8 : 10, 3, 0.84);
loft(b, [
[0.964, 0.000, 0.178, 0.243],
[1.009, 0.000, 0.181, 0.246]
], C.belt, low ? 8 : 10, 0, 0.80);
panel(b, 0.184, 0.986, 0, 0.075, 0.041, C.gunmetal);
if (!low) {
panel(b, 0.186, 0.986, 0, 0.050, 0.023, C.belt);
}
loft(b, [
[1.456, -0.004, 0.119, 0.130],
[1.599,  0.007, 0.104, 0.111]
], C.skin, low ? 6 : 8, 0);
if (!low) {
loft(b, [
[1.482, -0.004, 0.141, 0.155],
[1.513, -0.004, 0.124, 0.139]
], C.shirtEdge, 8, 0);
}
}
function tiBoyArm(root, s, low) {
const suffix = s < 0 ? "L" : "R";
const shoulder = joint(root, root, "shoulder" + suffix,
-0.005 * SCALE, SHOULDER_Y, s * SHOULDER_Z);
const elbow = joint(root, shoulder, "elbow" + suffix,
0.006 * SCALE, -ELBOW_DY, s * 0.041);
const upper = new Batch();
const lower = new Batch();
const n = low ? 6 : 8;
const armRows = [
[-ELBOW_DY - 0.025,  0.007, 0.080, 0.080, s * 0.041],
[-0.245,             0.009, 0.100, 0.095, s * 0.043],
[-0.173,             0.003, 0.108, 0.101, s * 0.036],
[-0.090,            -0.006, 0.096, 0.090, s * 0.022]
];
loft(upper,
low ? [armRows[0], armRows[2], armRows[3]] : armRows,
C.skin, n, 1);
const sleeve = [
[-0.174, -0.004, 0.110, 0.108, s * 0.032],
[-0.118, -0.009, 0.119, 0.115, s * 0.022],
[ 0.008, -0.012, 0.131, 0.120, s * 0.001],
[ 0.069, -0.011, 0.074, 0.079, -s * 0.022]
];
loft(upper,
low ? [sleeve[0], sleeve[2], sleeve[3]] : sleeve,
C.shirt, n, 3);
if (!low) {
loft(upper, [
[-0.178, -0.004, 0.112, 0.110, s * 0.032],
[-0.151, -0.006, 0.116, 0.113, s * 0.029]
], C.shirtEdge, 8, 0);
}
const forearm = [
[-0.283, 0.041, 0.062, 0.061, s * 0.010],
[-0.204, 0.031, 0.074, 0.073, s * 0.013],
[-0.096, 0.012, 0.091, 0.087, s * 0.011],
[ 0.030, 0.000, 0.081, 0.079, 0]
];
loft(lower,
low ? [forearm[0], forearm[2], forearm[3]] : forearm,
C.skin, n, 2);
ball(lower, 0.050, -0.342, s * 0.011,
0.085, 0.106, 0.071,
C.skin, low ? 6 : 7, low ? 3 : 4);
ball(lower, 0.105, -0.315, -s * 0.026,
0.043, 0.058, 0.038,
C.skin, low ? 4 : 5, low ? 2 : 3);
if (!low) {
const z = s * 0.068;
for (let i = 0; i < 2; i++) {
const y = -0.352 - i * 0.027;
lower.quad(
[0.038, y, z],
[0.075, y - 0.004, z],
[0.078, y - 0.009, z],
[0.040, y - 0.005, z],
C.skinShadow
);
}
}
upper.bake(shoulder, "upperArm" + suffix);
lower.bake(elbow, "forearm" + suffix);
}
function tiBoyBoot(b, low) {
const y = -KNEE_Y;
const rows = [
[y,         0.060, 0.178, 0.101],
[y + 0.045, 0.062, 0.183, 0.106],
[y + 0.111, 0.052, 0.166, 0.098],
[y + 0.196, 0.003, 0.104, 0.092]
];
loft(b, low ? [rows[0], rows[2], rows[3]] : rows,
function (k) {
if (k < 0 || (!low && k === 0)) return C.sole;
return C.boot;
}, low ? 6 : 8, 3, 0.65);
if (!low) {
loft(b, [
[y + 0.151, 0.003, 0.107, 0.096],
[y + 0.189, 0.002, 0.106, 0.095]
], C.sole, 7, 0);
}
}
function tiBoyChromeFoot(b, low) {
const ground = -KNEE_Y;
// A narrower ankle makes the exposed mechanism legible against the jeans.
// The strut enters both the cuff and heel housing.
loft(b, [
[ground + 0.102, -0.012, 0.054, 0.061],
[ground + 0.288, -0.018, 0.058, 0.065]
], function (k, i, n) {
if (i === 0 || i === n - 1) return C.chrome;
return i % 2 ? C.steel : C.gunmetal;
}, low ? 6 : 8, 0, 0.71, true);
box(b, -0.016, ground + 0.134, 0,
0.158, 0.111, 0.169, C.gunmetal);
if (!low) {
rod(b,
[-0.014, ground + 0.141, -0.090],
[-0.014, ground + 0.141, 0.090],
0.046, C.chrome, 7);
rod(b,
[-0.014, ground + 0.141, 0.089],
[-0.014, ground + 0.141, 0.097],
0.025, C.gunmetal, 6);
}
const hull = [
[ground,         0.019, 0.145, 0.096],
[ground + 0.085, 0.019, 0.145, 0.101]
];
loft(b, hull, function (k, i) {
if (k < 0) return C.gunmetal;
if (k > 0) return C.chrome;
return i % 3 === 0 ? C.chrome : C.steel;
}, low ? 6 : 8, 3, 0.63, true);
const heel = [-0.100, ground + 0.082];
const nose = [0.160, ground + 0.080];
const a = [heel[0], heel[1], -0.083];
const d = [heel[0], heel[1], 0.083];
const e = [nose[0], nose[1], 0.088];
const f = [nose[0], nose[1], -0.088];
const A = [-0.073, ground + 0.149, -0.075];
const B = [-0.073, ground + 0.149, 0.075];
b.quad(a, A, B, d, C.steel);
b.quad(A, f, e, B, C.chrome);
b.tri(a, f, A, C.gunmetal);
b.tri(d, B, e, C.steel);
for (let i = 0; i < 3; i++) {
const z = (i - 1) * 0.065;
const length = i === 1 ? 0.123 : 0.110;
const height = i === 1 ? 0.073 : 0.067;
const start = 0.115;
const end = start + length;
const x0 = start, x1 = end;
const z0 = z - 0.030, z1 = z + 0.030;
const y0 = ground, y1 = ground + height;
const p = [x0, y0, z0], q = [x0, y0, z1];
const r = [x1, y0, z0], t = [x1, y0, z1];
const P0 = [x0, y1, z0], Q = [x0, y1, z1];
const R = [x1 - 0.012, y1, z0], S = [x1 - 0.012, y1, z1];
b.quad(p, r, t, q, C.gunmetal);
b.quad(P0, Q, S, R, C.chrome);
b.quad(r, R, S, t, C.steel);
b.quad(p, P0, R, r, C.gunmetal);
b.quad(t, S, Q, q, C.steel);
b.quad(q, Q, P0, p, C.gunmetal);
}
}
function tiBoyLeg(root, s, low) {
const suffix = s < 0 ? "L" : "R";
const robot = s > 0;
const hip = joint(root, root, "hip" + suffix,
0, HIP_Y, s * HIP_Z);
const knee = joint(root, hip, "knee" + suffix,
0.006 * SCALE, -KNEE_DY, 0);
const upper = new Batch();
const lower = new Batch();
const n = low ? 6 : 8;
const thigh = [
[-KNEE_DY - 0.026,  0.009, 0.100, 0.097, s * 0.008],
[-0.278,            0.002, 0.110, 0.108, s * 0.006],
[-0.115,           -0.004, 0.129, 0.119, s * 0.002],
[ 0.052,           -0.017, 0.136, 0.128, 0]
];
loft(upper,
low ? [thigh[0], thigh[2], thigh[3]] : thigh,
C.jeans, n, 3, 0.87);
const cuffY = -KNEE_Y + (robot ? 0.255 : 0.151);
const shin = [
[cuffY,          -0.013, 0.088, 0.089, s * 0.007],
[cuffY + 0.045,  -0.014, 0.092, 0.093, s * 0.007],
[-0.119,         -0.009, 0.104, 0.103, s * 0.008],
[ 0.031,          0.002, 0.100, 0.098, s * 0.008]
];
loft(lower, low ? [shin[0], shin[2], shin[3]] : shin,
function (k) {
if (k < 0) return C.denim;
if (!low && k === 0) return robot ? C.cuff : C.denim;
return C.jeans;
}, n, 3, 0.88);
if (low && robot) {
loft(lower, [
[cuffY - 0.002, -0.013, 0.091, 0.093, s * 0.007],
[cuffY + 0.033, -0.013, 0.095, 0.096, s * 0.007]
], C.cuff, 6, 0, 0.88);
}
if (robot) tiBoyChromeFoot(lower, low);
else tiBoyBoot(lower, low);
upper.bake(hip, "thigh" + suffix);
lower.bake(knee, robot ? "shinR_chromeFoot" : "shinL_boot");
}
function tiBoyBeard(b, low) {
const n = low ? 8 : 10;
const rings = [[], [], []];
for (let i = 0; i < n; i++) {
const a = TAU * i / n;
const u = spow(cos(a), 0.78);
const v = -spow(sin(a), 0.78);
const front = max(0, cos(a));
const side = abs(sin(a));
rings[0].push([
0.022 + 0.105 * u,
-0.011 + 0.018 * (1 - front),
0.111 * v
]);
rings[1].push([
0.018 + 0.151 * u,
0.037 + 0.021 * (1 - front),
0.151 * v
]);
rings[2].push([
0.008 + 0.162 * u,
0.099 + 0.054 * side * side + 0.020 * (1 - front),
0.171 * v
]);
}
skin(b, rings, C.beard, 1);
}
function tiBoySmile(b, first, last, low) {
const n = low ? 4 : 6;
const outer = [], teeth = [];
for (let i = 0; i <= n; i++) {
const t = i / n * 2 - 1;
const z = 0.082 * t;
const curve = t * t;
const upper = 0.077 + 0.012 * curve;
const lower = 0.035 + 0.049 * curve;
outer.push([
projected(b, lower, z, first, last, 0.168, 0.0040),
projected(b, upper, z, first, last, 0.170, 0.0040)
]);
const zz = z * 0.93;
const top = 0.074 + 0.011 * curve;
const bottom = 0.045 + 0.037 * curve;
teeth.push([
projected(b, bottom, zz, first, last, 0.172, 0.0070),
projected(b, top, zz, first, last, 0.173, 0.0070)
]);
}
for (let i = 0; i < n; i++) {
b.quad(outer[i][0], outer[i][1],
outer[i + 1][1], outer[i + 1][0], C.mouth);
b.quad(teeth[i][0], teeth[i][1],
teeth[i + 1][1], teeth[i + 1][0], C.teeth);
}
for (const s of [-1, 1]) {
const p = (y, z, lift) => projected(
b, y, z * s, first, last, 0.172, lift
);
const center = p(0.102, 0.007, 0.010);
const crest = p(0.118, 0.036, 0.007);
const outerEdge = p(0.105, 0.073, 0.006);
const tip = p(0.082, 0.096, 0.005);
const inner = p(0.089, 0.048, 0.011);
const middle = p(0.096, 0.043, 0.014);
b.tri(center, crest, middle, C.beard);
b.tri(crest, outerEdge, middle, C.beard);
b.tri(middle, outerEdge, tip, C.beard);
b.tri(middle, tip, inner, C.beard);
b.tri(center, middle, inner, C.beard);
}
}
function tiBoyNose(b) {
const bridge = [0.155, 0.193, 0];
const left = [0.145, 0.126, -0.036];
const right = [0.145, 0.126, 0.036];
const lowL = [0.170, 0.111, -0.026];
const lowR = [0.170, 0.111, 0.026];
const point = [0.213, 0.126, 0];
const base = [0.160, 0.110, 0];
b.tri(bridge, left, point, C.skin);
b.tri(bridge, point, right, C.skin);
b.tri(left, lowL, point, C.skinShadow);
b.tri(point, lowR, right, C.skin);
b.tri(lowL, base, point, C.skinShadow);
b.tri(point, base, lowR, C.skinShadow);
}
function tiBoyGlasses(b, low) {
for (const s of [-1, 1]) {
const center = 0.086;
const cy = 0.182;
const hw = 0.078;
const hh = 0.047;
const bevel = 0.012;
const outline = low ? [
[-hw, -hh + bevel],
[-hw, hh],
[hw, hh],
[hw, -hh + bevel],
[hw - bevel, -hh],
[-hw + bevel, -hh]
] : [
[-hw, -hh + bevel],
[-hw, hh - bevel],
[-hw + bevel, hh],
[hw - bevel, hh],
[hw, hh - bevel],
[hw, -hh + bevel],
[hw - bevel, -hh],
[-hw + bevel, -hh]
];
function point(q, inset, back) {
const z = center + q[0] * (1 - inset);
const y = cy + q[1] * (1 - inset * 1.25);
const x = 0.187 - 0.046 * (z / 0.164);
return [x - back, y, s * z];
}
const outer = outline.map(q => point(q, 0, 0));
const inside = outline.map(q => point(q, 0.175, 0.003));
const rear = outline.map(q => point(q, 0, 0.033));
const n = outer.length;
for (let i = 0; i < n; i++) {
const j = (i + 1) % n;
if (s > 0) {
b.quad(outer[i], outer[j], inside[j], inside[i], C.frame);
b.quad(outer[i], rear[i], rear[j], outer[j], C.frame);
} else {
b.quad(outer[i], inside[i], inside[j], outer[j], C.frame);
b.quad(outer[i], outer[j], rear[j], rear[i], C.frame);
}
}
for (let i = 1; i < n - 1; i++) {
if (s > 0) b.tri(inside[0], inside[i], inside[i + 1], C.lens);
else b.tri(inside[0], inside[i + 1], inside[i], C.lens);
}
const shine = (z, y) => [
0.187 - 0.046 * (z / 0.164) - 0.001,
y, z * s
];
b.quad(
shine(0.043, 0.204),
shine(0.056, 0.213),
shine(0.106, 0.213),
shine(0.091, 0.204),
C.reflection
);
if (low) {
const z = s * 0.162;
b.quad(
[0.148, 0.198, z],
[-0.077, 0.186, s * 0.164],
[-0.074, 0.163, s * 0.164],
[0.148, 0.174, z],
C.frame
);
} else {
box(b, 0.035, 0.187, s * 0.160,
0.220, 0.027, 0.020, C.frame);
}
}
if (low) {
panel(b, 0.183, 0.192, 0, 0.046, 0.026, C.frame);
} else {
box(b, 0.174, 0.192, 0, 0.028, 0.027, 0.047, C.frame);
}
}
function tiBoyHair(b, low) {
const n = low ? 9 : 12;
const rings = [[], [], []];
const top = [-0.059, HEAD_TOP, -0.018];
for (let i = 0; i < n; i++) {
const a = TAU * i / n;
const u = cos(a), v = -sin(a);
const front = max(0, u);
const rear = max(0, -u);
const side = abs(v);
const lock = 0.004 * sin(3 * a + 0.4);
rings[0].push([
-0.007 + 0.159 * u,
0.123 + 0.108 * front + 0.015 * side - 0.019 * rear + lock,
0.168 * v
]);
rings[1].push([
-0.020 + 0.192 * u,
0.229 + 0.051 * front - 0.037 * rear + lock,
0.182 * v - 0.004
]);
rings[2].push([
-0.052 + 0.146 * u,
0.287 + 0.020 * front - 0.019 * rear + lock,
0.140 * v - 0.014
]);
}
skin(b, rings, C.hair, 1);
const upper = rings[2];
const crownNormals = [];
for (let i = 0; i < n; i++) {
crownNormals.push(unit([
cos(TAU * i / n) * 0.50,
0.88,
-sin(TAU * i / n) * 0.50
]));
}
for (let i = 0; i < n; i++) {
const j = (i + 1) % n;
b.tri(top, upper[i], upper[j], C.hair,
[0, 1, 0], crownNormals[i], crownNormals[j]);
}
// Broad locks follow the same ring edges as the underlying hair.
function hairLock(index, width, colorHex, crownFraction) {
const i = (index + n) % n;
const j = (i + 1) % n;
const a = TAU * (i + 0.5) / n;
function lift(p, amount, rise) {
return [
p[0] + cos(a) * amount,
p[1] + rise,
p[2] - sin(a) * amount
];
}
const root = lift(
lerp(lerp(rings[0][i], rings[0][j], 0.55),
lerp(rings[1][i], rings[1][j], 0.55), 0.29),
0.0020, 0.0011
);
const a1 = lift(lerp(rings[1][i], rings[1][j], 0.50 - width),
0.0033, 0.0022);
const b1 = lift(lerp(rings[1][i], rings[1][j], 0.50 + width),
0.0033, 0.0022);
const a2 = lift(lerp(rings[2][i], rings[2][j], 0.39 - width * 0.70),
0.0028, 0.0031);
const b2 = lift(lerp(rings[2][i], rings[2][j], 0.39 + width * 0.70),
0.0028, 0.0031);
const end = lift(
lerp(lerp(upper[i], upper[j], 0.32), top, crownFraction),
0.0005, 0.0025
);
b.tri(root, a1, b1, colorHex);
b.quad(a1, a2, b2, b1, colorHex);
b.tri(a2, end, b2, colorHex);
}
hairLock(-1, 0.26, C.highlight, 0.66);
hairLock(1, 0.23, C.highlight, 0.54);
hairLock(Math.floor(n * 0.37), 0.21, C.highlight, 0.58);
if (!low) {
hairLock(-3, 0.20, C.highlight, 0.47);
hairLock(0, 0.14, C.hairShade, 0.76);
hairLock(3, 0.19, C.hairShade, 0.45);
hairLock(-5, 0.23, C.hairShade, 0.69);
}
}
function tiBoyHead(root, low) {
const j = joint(root, root, "head", 0.012 * SCALE, HEAD_Y, 0);
const b = new Batch();
const face = [
[0.005,  0.014, 0.095, 0.104],
[0.060,  0.012, 0.142, 0.143],
[0.128,  0.002, 0.155, 0.166],
[0.207, -0.009, 0.155, 0.165],
[0.257, -0.015, 0.119, 0.133]
];
loft(b,
low ? [face[0], face[1], face[3], face[4]] : face,
C.skin, low ? 8 : 10, 3, 0.81);
for (const s of [-1, 1]) {
ball(b, -0.028, 0.135, s * 0.158,
0.043, 0.063, 0.032,
C.skin, low ? 5 : 6, low ? 2 : 3);
}
const beardFirst = b.count;
tiBoyBeard(b, low);
const beardLast = b.count;
for (const s of [-1, 1]) {
b.quad(
[-0.067, 0.207, s * 0.156],
[ 0.053, 0.201, s * 0.160],
[ 0.079, 0.118, s * 0.147],
[-0.041, 0.105, s * 0.169],
C.beard
);
if (!low) {
b.tri(
[0.029, 0.199, s * 0.164],
[0.102, 0.156, s * 0.130],
[0.075, 0.121, s * 0.149],
C.beard
);
}
}
tiBoySmile(b, beardFirst, beardLast, low);
tiBoyNose(b);
tiBoyHair(b, low);
tiBoyGlasses(b, low);
b.bake(j, "headShape");
}
function tiboy(low = false) {
low = !!low;
const root = rootGroup("tiboy");
const b = new Batch();
tiBoyBody(b, low);
b.bake(root, "torso");
tiBoyLeg(root, -1, low);
tiBoyLeg(root, 1, low);
tiBoyArm(root, -1, low);
tiBoyArm(root, 1, low);
tiBoyHead(root, low);
root.userData.height = 1.88;
return root;
}
global.GPTS2 = {
gumbo,
tiboy
};
})(window);
/* GPTS3, light trees and lamps, by GPT-6.3 Astra */
(function (global) {
"use strict";
const T = global.THREE;
const PI = Math.PI, TAU = PI * 2;
const sin = Math.sin, cos = Math.cos;
const V = (x, y, z) => new T.Vector3(x, y, z);
const UP = V(0, 1, 0), DOWN = V(0, -1, 0);
const BARK = 0x4a3a33;
const UNDER = 0x1f5a45;
const GREEN = 0x2f7a4f;
const SUN = 0x5f9a4c;
const GOLD = 0x8fae4e;
const MOSS = 0x8fae8a;
const IRON = 0x0f2b21;
const BRASS = 0xb7983c;
const GLASS = 0xebcb87;
const colors = new Map();
function color(c) {
if (!colors.has(c)) colors.set(c, new T.Color(c));
return colors.get(c);
}
function material(name) {
const m = new T.MeshLambertMaterial({
color: 0xffffff,
vertexColors: true,
side: T.DoubleSide
});
m.name = "GPTS3_" + name;
return m;
}
const bodyMaterial = material("body");
const glowMaterial = material("glow");
function random(seed) {
let a = 2166136261;
const s = String(seed == null ? 1 : seed);
for (let i = 0; i < s.length; i++) {
a ^= s.charCodeAt(i);
a = Math.imul(a, 16777619);
}
return function () {
a = (a + 0x6d2b79f5) | 0;
let t = Math.imul(a ^ (a >>> 15), 1 | a);
t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
}
class Batch {
constructor() {
this.p = [];
this.n = [];
this.c = [];
this.i = [];
}
vertex(p, n, hex) {
const c = color(hex);
this.p.push(p.x, p.y, p.z);
this.n.push(n.x, n.y, n.z);
this.c.push(c.r, c.g, c.b);
return this.p.length / 3 - 1;
}
triangle(a, b, c) {
this.i.push(a, b, c);
}
quad(a, b, c, d) {
this.i.push(a, b, c, a, c, d);
}
flat(a, b, c, d, hex) {
const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
const ia = this.vertex(a, n, hex);
const ib = this.vertex(b, n, hex);
const ic = this.vertex(c, n, hex);
if (d) this.quad(ia, ib, ic, this.vertex(d, n, hex));
else this.triangle(ia, ib, ic);
}
bake(parent, name) {
if (!this.i.length) return;
const g = new T.BufferGeometry();
g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
g.setAttribute("normal", new T.Float32BufferAttribute(this.n, 3));
g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3));
g.setIndex(this.i);
g.computeBoundingBox();
g.computeBoundingSphere();
const m = new T.Mesh(g, name === "glow" ? glowMaterial : bodyMaterial);
m.name = name;
m.castShadow = name !== "glow";
m.receiveShadow = true;
parent.add(m);
}
}
function finish(name, body, glow) {
const root = new T.Group();
root.name = name;
body.bake(root, "body");
if (glow) glow.bake(root, "glow");
return root;
}
function join(b, a, d) {
const n = a.length;
for (let i = 0; i < n; i++) {
const j = (i + 1) % n;
b.quad(a[i], a[j], d[j], d[i]);
}
}
// Open tapered tubes. Ends terminate inside adjoining geometry.
function tube(b, path, radii, sides, hex, reference) {
let last, u = reference.clone();
for (let k = 0; k < path.length; k++) {
const prev = path[Math.max(0, k - 1)];
const next = path[Math.min(path.length - 1, k + 1)];
const tangent = next.clone().sub(prev);
const length = tangent.length() || 1;
tangent.multiplyScalar(1 / length);
u.addScaledVector(tangent, -u.dot(tangent)).normalize();
const v = tangent.clone().cross(u);
const slope = (
radii[Math.min(path.length - 1, k + 1)] -
radii[Math.max(0, k - 1)]
) / length;
const ring = [];
for (let i = 0; i < sides; i++) {
const a = TAU * i / sides;
const radial = u.clone().multiplyScalar(cos(a))
.addScaledVector(v, sin(a));
const p = path[k].clone().addScaledVector(radial, radii[k]);
const normal = radial.addScaledVector(tangent, -slope).normalize();
ring.push(b.vertex(p, normal, hex));
}
if (last) join(b, last, ring);
last = ring;
}
}
// Vertical sections: [height, radius, centreX, centreZ, rotation].
function shaft(b, rows, sides, hex) {
let last;
for (let k = 0; k < rows.length; k++) {
const q = rows[k];
const previous = rows[Math.max(0, k - 1)];
const next = rows[Math.min(rows.length - 1, k + 1)];
const slope = (previous[1] - next[1]) /
(next[0] - previous[0] || 1);
const ring = [];
for (let i = 0; i < sides; i++) {
const a = TAU * i / sides + (q[4] || 0);
const x = cos(a), z = -sin(a);
ring.push(b.vertex(
V((q[2] || 0) + x * q[1], q[0], (q[3] || 0) + z * q[1]),
V(x, slope, z).normalize(),
hex
));
}
if (last) join(b, last, ring);
last = ring;
}
}
// Scalloped crowns share a smooth rim between the upper and lower shells.
// Each crown costs exactly two triangles per rim vertex.
function crown(b, x, z, y, rx, rz, bottom, top, angle,
sides, phase, upper, lower, accent) {
const ca = cos(angle), sa = sin(angle);
const rim = [], normals = [];
const lo = [], hi = [];
const peak = V(
x + rx * 0.066 * cos(phase),
top,
z + rz * 0.060 * sin(phase)
);
const belly = V(
x - rx * 0.058 * cos(phase),
bottom,
z - rz * 0.050 * sin(phase)
);
const scallop = sides >= 10 ? 0.795 : 0.875;
for (let i = 0; i < sides; i++) {
const a = TAU * i / sides;
const u = cos(a), v = -sin(a);
const radius = (i & 1 ? scallop : 1.055) +
0.034 * sin(a * 2 + phase);
const dx = rx * u * radius;
const dz = rz * v * radius;
const h = y +
(i & 1 ? -0.175 : 0.115) +
0.118 * sin(a * 3 + phase);
rim.push(V(
x + ca * dx - sa * dz,
h,
z + sa * dx + ca * dz
));
const nx = u / rx, nz = v / rz;
normals.push(V(
ca * nx - sa * nz,
0.003,
sa * nx + ca * nz
).normalize());
}
const centerLo = b.vertex(belly, DOWN, lower);
const centerHi = b.vertex(peak, UP, upper);
const centerGold = accent ? b.vertex(peak, UP, GOLD) : -1;
for (let i = 0; i < sides; i++) {
lo.push(b.vertex(rim[i], normals[i], lower));
hi.push(b.vertex(rim[i], normals[i], upper));
}
for (let i = 0; i < sides; i++) {
const j = (i + 1) % sides;
b.triangle(centerLo, lo[j], lo[i]);
if (accent && i >= 1 && i <= Math.floor(sides * 0.29)) {
b.triangle(
centerGold,
b.vertex(rim[i], normals[i], GOLD),
b.vertex(rim[j], normals[j], GOLD)
);
} else {
b.triangle(centerHi, hi[i], hi[j]);
}
}
}
function moss(b, p, angle, width, length, sway) {
const side = V(cos(angle), 0, sin(angle));
const middle = V(
p.x - sin(angle) * sway,
p.y - length * 0.57,
p.z + cos(angle) * sway
);
const a = p.clone().addScaledVector(side, -width);
const d = p.clone().addScaledVector(side, width);
const e = middle.clone().addScaledVector(side, width * 0.68);
const f = middle.clone().addScaledVector(side, -width * 0.52);
const tip = p.clone().addScaledVector(side, width * 0.32);
tip.y -= length;
const normal = V(-sin(angle), 0.07, cos(angle)).normalize();
const ia = b.vertex(a, normal, MOSS);
const id = b.vertex(d, normal, MOSS);
const ie = b.vertex(e, normal, MOSS);
const iff = b.vertex(f, normal, MOSS);
const it = b.vertex(tip, normal, MOSS);
b.quad(ia, iff, ie, id);
b.triangle(iff, it, ie);
}
function oak(seed, far) {
const r = random(seed);
const b = new Batch();
const twist = r() * TAU;
const leanX = 0.12 + r() * 0.29;
const leanZ = (r() - 0.5) * 0.54;
const height = 0.972 + r() * 0.053;
const width = 0.965 + r() * 0.068;
const trunk = [
[0.00, 1.075, 0, 0, twist],
[0.61, 0.746, -0.055, 0.045, twist + 0.14],
[2.15, 0.594, leanX * 0.59, leanZ * 0.42, twist + 0.30],
[3.86, 0.653, leanX, leanZ, twist + 0.46]
];
if (far) {
shaft(b, [
trunk[0],
[1.18, 0.662, 0.025, 0.012, twist + 0.19],
trunk[3]
], 4, BARK);
} else {
shaft(b, trunk, 5, BARK);
}
// The first two limbs carry the avenue-facing crown on either side.
const directions = [
PI * 0.5,
-PI * 0.5,
0,
PI * 0.805,
-PI * 0.805
];
const limbs = [];
for (let i = 0; i < 5; i++) {
const major = i < 2;
const angle = directions[i] + (r() - 0.5) * (major ? 0.118 : 0.20);
const reach = (major ? 8.91 + r() * 0.55 : 7.63 + r() * 0.64) * width;
const bend = (r() < 0.5 ? -1 : 1) * (0.59 + r() * 0.55);
const rise = r() * 0.37;
const u = V(cos(angle), 0, sin(angle));
const v = V(-sin(angle), 0, cos(angle));
function point(distance, y, side) {
return V(
leanX + u.x * distance + v.x * side,
y * height,
leanZ + u.z * distance + v.z * side
);
}
const base = point(-0.12, 2.79 + 0.14 * (i % 3), 0);
const elbow = point(reach * 0.43, 4.34 + rise, bend);
const tip = point(reach, 6.19 + rise, bend * 0.13);
const center = point(
(major ? 6.03 : 5.34) * width,
6.23 + rise,
bend * 0.30
);
limbs.push({
angle, base, elbow, tip, center, rise, v,
phase: r() * TAU,
mossLength: 0.80 + r() * 0.87,
mossWidth: 0.17 + r() * 0.13,
mossT: 0.07 + r() * 0.36
});
}
for (let i = 0; i < (far ? 2 : 5); i++) {
const q = limbs[i];
const main = i < 2;
tube(b, [q.base, q.elbow, q.tip],
main ? [0.555, 0.321, 0.086] : [0.453, 0.259, 0.074],
3, BARK, q.v);
if (!far) {
const p = q.elbow.clone().lerp(q.tip, q.mossT);
p.y += 0.032;
moss(b, p, q.angle + 0.79,
q.mossWidth, q.mossLength, 0.105);
}
}
if (far) {
for (let i = 0; i < 2; i++) {
const q = limbs[i];
crown(b,
q.center.x, q.center.z * 0.88,
(6.34 + q.rise) * height,
5.05 * width, 7.21 * width,
(4.73 + q.rise * 0.36) * height,
(8.19 + q.rise) * height,
q.angle, 8, q.phase,
GREEN, UNDER, false);
}
crown(b,
leanX - 0.21, leanZ,
7.14 * height,
9.79 * width, 7.70 * width,
5.24 * height, 9.70 * height,
0, 8, twist,
SUN, GREEN, true);
} else {
for (let i = 0; i < 5; i++) {
const q = limbs[i];
const major = i < 2;
crown(b,
q.center.x, q.center.z, q.center.y,
(major ? 4.22 : 4.69) * width,
(major ? 5.61 : 5.09) * width,
(4.70 + q.rise * 0.42) * height,
(7.83 + q.rise) * height,
q.angle, 10, q.phase,
i === 3 ? SUN : GREEN, UNDER, false);
}
crown(b,
leanX - 0.47, leanZ + 0.21,
7.03 * height,
7.42 * width, 7.26 * width,
5.17 * height, 8.88 * height,
0.18, 12, twist + 0.82,
SUN, GREEN, false);
crown(b,
leanX + 0.29, leanZ - 0.39,
8.13 * height,
5.49 * width, 5.31 * width,
6.59 * height, 9.70 * height,
-0.25, 14, twist + 1.61,
SUN, GREEN, true);
}
return finish(far ? "oakFar" : "oakNear", b);
}
// Lanterns use one continuous glass frustum, pointed metal caps
// and radial iron strips. All glass shares a single draw call.
function lantern(b, glow, z, far) {
const n = far ? 4 : 6;
const bottom = [], top = [];
const upper = V(0, 4.015, z);
const lower = V(0, 2.825, z);
const offset = far ? PI * 0.25 : 0;
const rb = far ? 0.249 : 0.188;
const rt = far ? 0.445 : 0.337;
for (let i = 0; i < n; i++) {
const a = TAU * i / n + offset;
bottom.push(V(cos(a) * rb, 3.035, z - sin(a) * rb));
top.push(V(cos(a) * rt, 3.605, z - sin(a) * rt));
}
for (let i = 0; i < n; i++) {
const j = (i + 1) % n;
glow.flat(bottom[i], bottom[j], top[j], top[i], GLASS);
b.flat(upper, top[i], top[j], null, IRON);
b.flat(lower, bottom[j], bottom[i], null, BRASS);
if (!far) {
const a = TAU * i / n;
const normal = V(cos(a), 0, -sin(a));
const tangent = V(-sin(a), 0, -cos(a));
const p = bottom[i].clone().addScaledVector(normal, 0.005);
const q = top[i].clone().addScaledVector(normal, 0.005);
b.flat(
p.clone().addScaledVector(tangent, -0.022),
p.clone().addScaledVector(tangent, 0.022),
q.clone().addScaledVector(tangent, 0.025),
q.clone().addScaledVector(tangent, -0.025),
IRON
);
}
}
}
function finial(b) {
const ring = [];
const tip = b.vertex(V(0, 4.31, 0), UP, BRASS);
const base = b.vertex(V(0, 3.96, 0), DOWN, BRASS);
for (let i = 0; i < 4; i++) {
const a = TAU * i / 4;
ring.push(b.vertex(
V(0.145 * cos(a), 4.14, -0.145 * sin(a)),
V(cos(a), 0, -sin(a)),
BRASS
));
}
for (let i = 0; i < 4; i++) {
const j = (i + 1) % 4;
b.triangle(tip, ring[i], ring[j]);
b.triangle(base, ring[j], ring[i]);
}
}
function farArm(b, path) {
const left = [], right = [];
for (let i = 0; i < path.length; i++) {
const p = path[i];
const prev = path[Math.max(0, i - 1)];
const next = path[Math.min(path.length - 1, i + 1)];
const dy = next.y - prev.y;
const dz = next.z - prev.z;
const len = Math.sqrt(dy * dy + dz * dz) || 1;
const w = 0.093 - i * 0.007;
const offset = V(0.043, -dz * w / len, dy * w / len);
left.push(p.clone().sub(offset));
right.push(p.clone().add(offset));
}
for (let i = 0; i < path.length - 1; i++) {
b.flat(left[i], left[i + 1], right[i + 1], right[i], IRON);
}
}
function lamp(far) {
const b = new Batch();
const glow = new Batch();
if (far) {
shaft(b, [
[0.00, 0.351],
[0.82, 0.174],
[4.275, 0.106]
], 3, IRON);
} else {
shaft(b, [
[0.00, 0.336],
[0.20, 0.310],
[0.79, 0.198],
[0.95, 0.141],
[3.71, 0.099],
[4.08, 0.123]
], 4, IRON);
finial(b);
}
for (const s of [-1, 1]) {
const path = [
V(0, 3.705, 0),
V(0, 4.105, s * 0.411),
V(0, 4.313, s * 0.807),
V(0, 4.211, s * 1.108),
V(0, 3.958, s * 1.230)
];
if (far) {
farArm(b, path);
} else {
tube(b, path,
[0.106, 0.091, 0.082, 0.075, 0.065],
3, IRON, V(1, 0, 0));
}
lantern(b, glow, s * 1.23, far);
}
return finish(far ? "lampFar" : "lampNear", b, glow);
}
// Triangle totals including glow:
// oakNear 257, oakFar 88, lampNear 168, lampFar 60.
global.GPTS3 = {
oakNear: function (seed) { return oak(seed, false); },
oakFar: function (seed) { return oak(seed, true); },
lampNear: function () { return lamp(false); },
lampFar: function () { return lamp(true); }
};
})(window);
/* GPTCARS, by GPT-6.3 Astra */
(function (global) {
'use strict';
const THREE = global.THREE;
if (!THREE) throw new Error('GPTCARS requires THREE.');
const PI = Math.PI;
const TAU = PI * 2;
// Length, width, tyre radius, rear axle, front axle, shoulder height,
// roof height, rear glass base/top, front glass top/base, factory paint.
const SPECS = {
sedan:   [46,22,3.58,-14.2,14.2,9.35,14.75,-12.8,-8.6, 5.6,11.9,0x537e91],
taxi:    [46,22,3.65,-14.2,14.2,9.50,14.95,-13.1,-8.8, 5.8,12.1,0xe57829],
coupe:   [44,21,3.60,-13.7,13.7,9.05,13.65,-13.8,-8.6, 2.2, 9.4,0x994638],
caddy:   [56,24,3.85,-17.6,17.8,9.95,15.05,-15.9,-11.8,5.3,12.3,0x77434e],
pickup:  [48,22,3.95,-14.9,15.0,10.45,17.25,-3.7,-3.1, 7.3,12.4,0xb64f39],
van:     [50,24,4.05,-15.9,16.1,10.85,21.35,-21.7,-21.0,11.7,19.2,0xe2d4ad],
truck:   [66,26,5.05,-21.8,22.0,12.65,24.65, 7.4, 7.9,23.7,29.2,0x39749a],
cop:     [46,22,3.65,-14.2,14.2,9.50,14.95,-13.1,-8.8, 5.8,12.1,0x244b83],
fed:     [48,22,3.62,-15.0,15.0,9.45,14.80,-13.8,-9.3, 5.6,12.1,0x28323d],
armored: [58,26,4.80,-18.9,19.1,12.15,23.15,-25.7,-24.9,13.2,22.7,0x54726c],
pony:    [45,21,3.65,-13.9,14.0,9.00,13.45,-18.2,-7.5, 2.9,10.3,0xf2ead5],
gt:      [45,21,3.72,-13.8,13.9,9.20,13.35,-16.3,-6.8, 3.0,11.4,0xf1ecdb],
xcab:    [50,21,3.85,-15.8,15.8,10.20,16.95,-7.0,-6.4, 6.8,12.2,0x3479a8],
compact: [44,21,3.43,-13.5,13.6,9.05,14.45,-12.5,-8.9, 5.9,11.4,0xd4bc91],
wagon:   [52,22,3.73,-16.0,16.2,9.65,15.65,-22.7,-21.0,5.9,12.4,0x4a7768],
exotic:  [44,22,3.62,-13.7,13.8,8.90,12.25,-14.0,-6.9, 3.4,12.8,0xc63d2d],
hatch:   [38,19,3.33,-11.5,11.7,8.95,14.75,-15.8,-14.2,4.1,10.1,0xe0a63b],
float:   [84,30,4.65,-26.0,26.0,11.00,34.00,0,0,0,0,0x78488b]
};
const TYPES = Object.freeze(Object.keys(SPECS));
const CACHE = new Map();
const C = {
ink:     0x172433,
black:   0x111923,
tyre:    0x202735,
tread:   0x171e29,
rubber:  0x29313c,
glass:   0x164448,
glint:   0x86b9b4,
chrome:  0xd4d8ca,
steel:   0x8eaaa9,
shadow:  0x50656e,
cream:   0xf4e5bd,
white:   0xf1eee0,
orange:  0xe47c2c,
yellow:  0xf2b843,
gold:    0xe4a535,
amber:   0xf19630,
red:     0xb72e2b,
burgundy:0x67262b,
blue:    0x254b80,
wood:    0x93512d,
woodHi:  0xc98443,
woodLo:  0x673b2b,
vinyl:   0xe1d2ad,
violet:  0x74418d,
purple:  0x442865,
green:   0x248264,
mint:    0x64b890,
pink:    0xe66b72,
coral:   0xd94d42,
soot:    0x292a2b
};
// Negative colour IDs route faces into independently addressable meshes.
const PAINT = -1;
const HEAD = -2;
const TAIL = -3;
const RED = -4;
const BLUE = -5;
const SIGNAL = -6;
const X = [1,0,0];
const NX = [-1,0,0];
const Y = [0,1,0];
const NY = [0,-1,0];
const Z = [0,0,1];
const NZ = [0,0,-1];
const mix = (a,b,t) => a + (b-a)*t;
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
const lerp3 = (a,b,t) => [
mix(a[0],b[0],t),
mix(a[1],b[1],t),
mix(a[2],b[2],t)
];
function makeBatch() {
return {
positions: [],
colors: [],
indices: [],
shared: new Map()
};
}
function finishBatch(batch) {
const geometry = new THREE.BufferGeometry();
geometry.setAttribute(
'position',
new THREE.Float32BufferAttribute(batch.positions,3)
);
geometry.setAttribute(
'color',
new THREE.Float32BufferAttribute(batch.colors,3)
);
geometry.setIndex(batch.indices);
geometry.computeVertexNormals();
geometry.computeBoundingBox();
geometry.computeBoundingSphere();
return geometry;
}
function build(type,low,wreck) {
const spec = SPECS[type];
const L = spec[0];
const W = spec[1]*0.5;
const R = spec[2];
const rear = spec[3];
const front = spec[4];
const H = spec[5];
const roofY = spec[6];
const cb = spec[7];
const rb = spec[8];
const rf = spec[9];
const cf = spec[10];
const is = name => type === name;
const sport = is('gt') || is('pony') || is('exotic');
const pickup = is('pickup') || is('xcab');
const heavy = is('truck') || is('armored');
const van = is('van') || is('armored');
const tall = pickup || van || is('truck');
const luxury = is('caddy') || is('coupe');
const official = is('cop') || is('fed');
const square = tall || is('wagon') || is('hatch');
const batches = {
paint: makeBatch(),
trim: makeBatch(),
glow: makeBatch(),
sirenR: makeBatch(),
sirenB: makeBatch()
};
let wheelTarget = null;
let doorTarget = null;
let doorPaintBatch = null;
let doorTrimBatch = null;
let smoothSerial = 0;
const smooth = () => ++smoothSerial;
const colorCache = new Map();
const wheelWidth = is('float') ? 3.8 :
heavy ? 3.65 :
sport ? 3.05 :
pickup || is('van') ? 2.94 : 2.65;
const wheelZ = W-wheelWidth*0.5-(is('float') ? 0.08 : 0.04);
function damage(p) {
if (!wreck || wheelTarget) return p;
const x = p[0], y = p[1], z = p[2];
const f = clamp((x-L*0.235)/(L*0.265),0,1);
const b = clamp((-x-L*0.31)/(L*0.19),0,1);
const upper = clamp((y-H+0.25)/Math.max(1,roofY-H),0,1);
const belt = clamp((y-R*0.65)/Math.max(1,H-R*0.65),0,1);
const side = z/W;
const dx = -f*(2.0 + 1.45*belt + 0.85*side)
+ b*(0.68 + 0.47*belt)
- upper*0.82;
const dy = -f*belt*(1.48 + 0.9*side)
+ f*(1-f)*belt*2.3
- b*belt*(0.63 - 0.42*side)
- upper*(1.25 + 1.1*side)
+ belt*side*0.20;
const dz = z*(1 - 0.075*f - 0.035*b - 0.025*upper)
- upper*0.52 - f*belt*0.36;
return [
clamp(x+dx,-L*0.5,L*0.5),
Math.max(0.15,y+dy),
clamp(dz,-W,W)
];
}
function route(c) {
if (doorTarget) return c === PAINT ? doorPaintBatch : doorTrimBatch;
if (wheelTarget) return wheelTarget;
if (c === PAINT) return batches.paint;
if (c === RED) return batches.sirenR;
if (c === BLUE) return batches.sirenB;
if (c === HEAD || c === TAIL || c === SIGNAL) return batches.glow;
return batches.trim;
}
function rgb(c) {
const key = c + '/' + (wheelTarget ? 1 : 0);
if (colorCache.has(key)) return colorCache.get(key);
let hex = c;
if (c === PAINT) hex = 0xffffff;
if (c === HEAD) hex = wreck ? 0x706451 : 0xffefb0;
if (c === TAIL) hex = wreck ? 0x552b29 : 0xf44230;
if (c === SIGNAL) hex = wreck ? 0x70442c : 0xffa53b;
if (c === RED) hex = wreck ? 0x603139 : 0xff393e;
if (c === BLUE) hex = wreck ? 0x304258 : 0x389aff;
const col = new THREE.Color(hex);
if (wreck && c >= 0 && !wheelTarget) {
col.lerp(new THREE.Color(C.soot),0.51);
col.multiplyScalar(0.80);
}
if (wreck && wheelTarget) col.multiplyScalar(0.71);
const out = [col.r,col.g,col.b];
colorCache.set(key,out);
return out;
}
// Convex polygons. Each smoothing group owns only the vertices of
// one continuous surface, preserving the creases between panels.
function face(c,points,hint,group) {
if (points.length < 3) return;
const batch = route(c);
const col = rgb(c);
const n = points.length;
let nx = 0, ny = 0, nz = 0;
for (let i=0;i<n;i++) {
const a = points[i], b = points[(i+1)%n];
nx += (a[1]-b[1])*(a[2]+b[2]);
ny += (a[2]-b[2])*(a[0]+b[0]);
nz += (a[0]-b[0])*(a[1]+b[1]);
}
if (nx*nx+ny*ny+nz*nz < 1e-15) return;
const flip = hint &&
nx*hint[0]+ny*hint[1]+nz*hint[2] < 0;
const ids = [];
for (let i=0;i<n;i++) {
const p = damage(points[i]);
let id;
let key;
if (group) {
key = group + ':' + c + ':' +
Math.round(p[0]*10000) + ':' +
Math.round(p[1]*10000) + ':' +
Math.round(p[2]*10000);
id = batch.shared.get(key);
}
if (id === undefined) {
id = batch.positions.length/3;
batch.positions.push(p[0],p[1],p[2]);
batch.colors.push(col[0],col[1],col[2]);
if (group) batch.shared.set(key,id);
}
ids.push(id);
}
for (let i=1;i<n-1;i++) {
if (flip) batch.indices.push(ids[0],ids[i+1],ids[i]);
else batch.indices.push(ids[0],ids[i],ids[i+1]);
}
}
function quad(c,a,b,d,e,hint,group) {
face(c,[a,b,d,e],hint,group);
}
function box(c,x0,x1,y0,y1,z0,z1,noBottom) {
const a=[x0,y0,z0], b=[x1,y0,z0];
const d=[x1,y0,z1], e=[x0,y0,z1];
const f=[x0,y1,z0], g=[x1,y1,z0];
const h=[x1,y1,z1], j=[x0,y1,z1];
quad(c,a,b,g,f,NZ);
quad(c,e,j,h,d,Z);
quad(c,a,f,j,e,NX);
quad(c,b,d,h,g,X);
quad(c,f,g,h,j,Y);
if (!noBottom) quad(c,a,e,d,b,NY);
}
function rectX(c,x,y0,y1,z0,z1,s) {
quad(c,[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0],[s,0,0]);
}
function rectZ(c,z,x0,x1,y0,y1,s) {
quad(c,[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],[0,0,s]);
}
function rectY(c,y,x0,x1,z0,z1) {
quad(c,[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],Y);
}
function discX(c,x,y,z,ry,rz,s,n) {
const p=[];
for (let i=0;i<n;i++) {
const a=i*TAU/n;
p.push([x,y+Math.sin(a)*ry,z+Math.cos(a)*rz]);
}
face(c,p,[s,0,0]);
}
function discZ(c,x,y,z,rx,ry,s,n) {
const p=[];
for (let i=0;i<n;i++) {
const a=i*TAU/n-PI*0.5;
p.push([x+Math.cos(a)*rx,y+Math.sin(a)*ry,z]);
}
face(c,p,[0,0,s]);
}
function prism(c,lower,upper,capBottom) {
let cx=0,cz=0;
for (let i=0;i<lower.length;i++) {
cx+=lower[i][0];
cz+=lower[i][2];
}
cx/=lower.length;
cz/=lower.length;
for (let i=0;i<lower.length;i++) {
const j=(i+1)%lower.length;
quad(c,lower[i],lower[j],upper[j],upper[i],[
(lower[i][0]+lower[j][0])*0.5-cx,
0,
(lower[i][2]+lower[j][2])*0.5-cz
]);
}
face(c,upper,Y);
if (capBottom) face(c,lower,NY);
}
function chamferBox(c,x0,x1,y0,y1,z0,z1,cut,inset,bottom) {
function ring(y,k) {
const a=x0+k,b=x1-k,d=z0+k,e=z1-k;
const t=Math.min(cut,(b-a)*0.35,(e-d)*0.35);
return [
[a+t,y,d],[b-t,y,d],[b,y,d+t],[b,y,e-t],
[b-t,y,e],[a+t,y,e],[a,y,e-t],[a,y,d+t]
];
}
prism(c,ring(y0,0),ring(y1,inset||0),bottom);
}
function cylinderY(c,x,y0,y1,z,r0,r1,n,bottom) {
const lower=[],upper=[];
for (let i=0;i<n;i++) {
const t=TAU*i/n;
const u=Math.cos(t),v=Math.sin(t);
lower.push([x+r0*u,y0,z+r0*v]);
upper.push([x+r1*u,y1,z+r1*v]);
}
prism(c,lower,upper,bottom);
}
// Each wheel is built about its own axle at local (0,0,0).
function buildWheel(s) {
wheelTarget=makeBatch();
const n=low ? 8 : 16;
const half=wheelWidth*0.5;
const edge=half-0.09;
const hubColor=official ? C.steel :
is('float') ? C.gold :
is('gt') || is('exotic') ? C.white : C.chrome;
function point(i,r,z) {
const a=TAU*i/n-PI*0.5;
return [Math.cos(a)*r,Math.sin(a)*r,s*z];
}
function strip(c,r0,z0,r1,z1,mode) {
const g=smooth();
for (let i=0;i<n;i++) {
const a=(i+0.5)*TAU/n-PI*0.5;
const hint=mode===0 ? [Math.cos(a),Math.sin(a),0] :
mode===1 ? [0,0,s] :
[Math.cos(a),Math.sin(a),s];
quad(c,point(i,r0,z0),point(i+1,r0,z0),
point(i+1,r1,z1),point(i,r1,z1),hint,g);
}
}
function cap(c,r,z,side) {
const p=[];
for (let i=0;i<n;i++) p.push(point(i,r,z));
face(c,p,[0,0,side*s]);
}
if (low) {
strip(C.tread,R,-half,R,edge,0);
cap(C.tyre,R,edge,1);
cap(C.tread,R,-half,-1);
discZ(hubColor,0,0,s*(edge+0.045),R*0.60,R*0.60,s,6);
} else {
strip(C.tread,R,-half,R,edge-0.39,0);
strip(C.tyre,R,edge-0.39,R*0.895,edge,2);
strip(C.tyre,R*0.895,edge,R*0.655,edge,1);
strip(hubColor,R*0.655,edge,R*0.535,edge-0.115,1);
cap(C.tread,R,-half,-1);
cap(official ? C.ink : C.shadow,R*0.535,edge-0.115,1);
if (luxury || is('taxi') || is('sedan') || is('wagon')) {
discZ(C.chrome,0,0,s*(edge-0.035),R*0.465,R*0.465,s,12);
discZ(C.steel,0,0,s*(edge+0.005),R*0.255,R*0.255,s,8);
discZ(C.ink,0,0,s*(edge+0.035),R*0.115,R*0.115,s,6);
} else {
const spokes=heavy ? 6 : 5;
for (let i=0;i<spokes;i++) {
const a=i*TAU/spokes+0.16;
function spokePoint(r,t) {
return [
Math.cos(a+t)*r*R,
Math.sin(a+t)*r*R,
s*(edge-0.018)
];
}
quad(hubColor,
spokePoint(0.16,-0.35),spokePoint(0.525,-0.15),
spokePoint(0.525,0.15),spokePoint(0.16,0.35),
[0,0,s]);
}
discZ(official ? C.chrome : C.steel,
0,0,s*(edge+0.023),R*0.225,R*0.225,s,8);
if (heavy || sport) {
discZ(C.ink,0,0,s*(edge+0.05),R*0.11,R*0.11,s,6);
}
}
}
const geometry=finishBatch(wheelTarget);
wheelTarget=null;
return geometry;
}
const wheelNeg=buildWheel(-1);
const wheelPos=buildWheel(1);
/*CB0*/
// SET wheelZ = W-wheelWidth*0.5-(is('float') ? 0.08 : 0.04)
// SET baseW = bodyW-0.86
// SET topW = baseW-(heavy ? 1.04 : van ? 0.96 : pickup ? 1.52 : sport ? 2.48 : luxury ? 2.13 : 2.02)
// SET roofBevel = heavy ? 0.76 : sport ? 0.43 : 0.58

const flare=sport ? 0.48 : pickup || heavy ? 0.44 : 0.39;
const bodyW=W-flare;
const room=L*0.5+Math.min(rear,-front);
const archRadius=low ? (R+0.08)/Math.cos(PI/8) :
 Math.min(R+(sport ? 0.84 : 0.74),room-0.93);
const bumperDepth=Math.min(heavy ? 1.66 : luxury ? 1.54 : sport ? 1.15 : 1.32,
 room-archRadius-0.22);
const x0=-L*0.5+bumperDepth;
const x1=L*0.5-bumperDepth;
const sill=heavy ? 3.05 : sport ? 1.67 : tall ? 2.38 : 2.05;
const bevel=heavy ? 1.04 : sport ? 0.60 : 0.86;
const insideW=W-wheelWidth-0.54;
const a0=x0+Math.min(1.85,rear-archRadius-x0-0.10);
const a1=x1-Math.min(1.85,x1-front-archRadius-0.10);
const deckH=Math.max(H,2*R+0.30);
const rake=Math.min(Math.max(0,deckH-2*R-0.30)/front,is('exotic') ? 0.032 : is('gt') ? 0.025 :
 is('pony') ? 0.016 : is('coupe') ? 0.012 : is('sedan') || is('taxi') || is('compact') || is('wagon') ? 0.012 : 0);

function endFactor(x) {
 if (x<a0) return (a0-x)/(a0-x0);
 if (x>a1) return (x-a1)/(x1-a1);
 return 0;
}
function sideW(x) {
 return bodyW-endFactor(x)*(square ? 0.64 : 1.07);
}
function deckY(x) {
 return deckH-rake*x-endFactor(x)*(x>0 ? (sport ? 1.12 : 0.77) : 0.48);
}
function beltY(x) {
 return deckY(x)-bevel;
}
function lowerColor() {
 if (is('compact') || sport || is('fed') || is('hatch')) return C.rubber;
 if (is('cop')) return C.blue;
 if (is('taxi')) return C.cream;
 if (heavy) return C.shadow;
 if (is('wagon') || luxury || pickup) return C.steel;
 return PAINT;
}
/* swinging doors: front-door (and, on 4-door-shaped bodies, rear-door) shutline bounds,
 * matching the decal lines bodyExtras() draws for this body shape. The panel sits between
 * the two wheel arches where the cross-section is x-invariant, so a flat sub-span of the
 * main side skin can be lifted out whole and hinged without any seam at the cut.
 * doorXs mirrors the seam coordinates bodyExtras() uses for the ink shutlines, so the
 * live door mesh's edges line up with the painted seam: 3 points => front+rear door
 * (B-pillar in the middle), 2 points => a single door (2-door bodies/pickups), fewer
 * than 2 => no modelled hinge line (van/armored sliding-door seam, truck cab, float). */
const doorXs = pickup ? (is('xcab') ? [-2.2,8.1] : [-2.1,8.0]) :
 van ? [7.3] :
 sport || is('coupe') ? [-4.1,8.1] :
 is('truck') || is('float') ? [] :
 [-7.9,-0.45,8.2];
const hasSwingDoor = doorXs.length>=2 && !low && !wreck;   // wrecks and the low-LOD body stay one solid panel: no live door mesh ever fills those, so never cut them
const hasRearDoor = doorXs.length>=3 && !low && !wreck;
const DOOR_LO = hasSwingDoor ? doorXs[doorXs.length-2] : 0;
const DOOR_HI = hasSwingDoor ? doorXs[doorXs.length-1] : 0;
const REAR_DOOR_LO = hasRearDoor ? doorXs[0] : 0;
const REAR_DOOR_HI = hasRearDoor ? doorXs[1] : 0;
function doorSection(x,s) {
 const w=bodyW, h=beltY(x), d=deckY(x);
 return [
  [x,sill,s*(w-0.74)],
  [x,R,s*w],
  [x,h,s*w],
  [x,h+bevel*0.52,s*(w-0.16)],
  [x,d,s*(w-0.73)]
 ];
}
function buildDoor(s,lo,hi) {
 // Two sub-batches, mirroring the body's paint/trim split: PAINT faces stay
 // white-baked and get tinted by the per-instance body color at render time,
 // while trim faces (rocker lowerColor(), black door jamb) keep their own
 // baked color so they read the same as the matching trim on the rest of the car.
 doorTarget = true; doorPaintBatch = makeBatch(); doorTrimBatch = makeBatch();
 const l=doorSection(lo,s), r=doorSection(hi,s);
 const out=[0,0,s], up=[0,1,s];
 quad(lowerColor(),l[0],r[0],r[1],l[1],out);
 quad(PAINT,l[1],r[1],r[2],l[2],out);
 if (!low) quad(PAINT,l[2],r[2],r[3],l[3],up);
 const j=low ? 2 : 3;
 quad(PAINT,l[j],r[j],r[4],l[4],Y);
 if (!low) quad(C.black,l[0],r[0],[hi,r[0][1],s*insideW],[lo,l[0][1],s*insideW],NY);
 const hingeX=hi, hingeZ=s*bodyW;
 for (const batch of [doorPaintBatch,doorTrimBatch]) { const pos=batch.positions; for (let i=0;i<pos.length;i+=3) { pos[i]-=hingeX; pos[i+2]-=hingeZ; } }
 const paintGeo=finishBatch(doorPaintBatch), trimGeo=finishBatch(doorTrimBatch);
 paintGeo.userData.hingeX=trimGeo.userData.hingeX=hingeX;
 paintGeo.userData.hingeZ=trimGeo.userData.hingeZ=hingeZ;
 doorTarget=null; doorPaintBatch=null; doorTrimBatch=null;
 return {paint:paintGeo, trim:trimGeo, hingeX, hingeZ};
}
function body() {
 const n=low ? 4 : 8;
 const radius=low ? archRadius : (R+0.13)/Math.cos(PI/16);
 const lip=is('gt') || pickup || is('armored') ? C.rubber : PAINT;
 const cut=rear-archRadius;
 const kick=Math.max(sill,R-0.19);
 const ridge=is('caddy') ? 0.51 : sport ? 0.38 : 0.26;
 for (const s of [-1,1]) {
  const out=[0,0,s],up=[0,1,s];
  function section(x,v=0,u=0,back=false) {
   const tail=x<=cut+0.0001;
   const d=sideW(x);
   const tuck=back ? 0.53*Math.max(0,-u) : tail ? 0.53*(1-endFactor(x)) : 0;
   const w=d-tuck;
   const y=R+v*archRadius;
   const h=Math.max(beltY(x)+ridge*v,y+0.24);
   const p=w+0.29*v*v;
   const b=tail ? kick : sill;
   return [
    [x,b,s*(w-(tail ? 0.92 : 0.74))],
    [x,y,s*(w+(low ? (flare+0.34)*v*v*v : 0))],
    [x,h,s*p],
    [x,h+bevel*0.52,s*(p-0.16)],
    [x,deckY(x),s*(d-0.73)]
   ];
  }
  function skin(l,r) {
   quad(PAINT,l[1],r[1],r[2],l[2],out);
   if (!low) quad(PAINT,l[2],r[2],r[3],l[3],up);
   const j=low ? 2 : 3;
   quad(PAINT,l[j],r[j],r[4],l[4],Y);
  }
  function straight(a,b) {
   const l=section(a),r=section(b);
   quad(lowerColor(),l[0],r[0],r[1],l[1],out);
   skin(l,r);
   if (!low) quad(C.black,l[0],r[0],[b,r[0][1],s*insideW],[a,l[0][1],s*insideW],NY);
  }
  straight(x0,a0);
  straight(a0,cut);
  if (hasSwingDoor) {
   straight(rear+archRadius,hasRearDoor ? REAR_DOOR_LO : DOOR_LO);
   straight(DOOR_HI,front-archRadius);
   if (!low) {
    // The door panel(s) are cut whole out of the main skin (see straight()
    // calls above), so the body alone has no rocker wall or floor under that
    // span -- both live only on the door mesh and swing away with it. Without
    // something fixed to the body, an open door exposes a sightline straight
    // through the cabin and out underneath the car to whatever is behind it.
    const doorLo=hasRearDoor ? REAR_DOOR_LO : DOOR_LO;
    const l=section(doorLo), r=section(DOOR_HI);
    quad(lowerColor(),l[0],r[0],r[1],l[1],out);   // stationary rocker: blocks the low, near-horizontal sightline under the open door
    quad(C.black,l[0],r[0],[DOOR_HI,r[0][1],s*insideW],[doorLo,l[0][1],s*insideW],NY);   // stationary floor cap: blocks the view looking down through the gap
   }
  } else {
   straight(rear+archRadius,front-archRadius);
  }
  straight(front+archRadius,a1);
  straight(a1,x1);
  for (const c of [rear,front]) {
   const rows=[],rim=[],well=[];
   const back=c===rear;
   for (let i=0;i<=n;i++) {
    const t=PI*i/n,u=-Math.cos(t),v=i===n ? 0 : Math.sin(t);
    const row=section(c+u*archRadius,v,u,back);
    const z=row[1][2]+s*(flare+0.34)*v*v*v;
    const k=low ? row[1] : [c+u*radius,R+v*radius,z];
    rows.push(row);
    rim.push(k);
    well.push([k[0],k[1],s*insideW]);
   }
   for (let i=0;i<n;i++) {
    const l=rows[i],r=rows[i+1];
    const t=PI*(i+0.5)/n;
    quad(C.black,rim[i],rim[i+1],well[i+1],well[i],[Math.cos(t),-Math.sin(t),0]);
    if (!low) {
     skin(l,r);
     quad(lip,l[1],r[1],rim[i+1],rim[i],out);
    }
   }
   if (low) {
    for (const i of [0,n]) {
     const a=rows[i],m=rim[i===0 ? 1 : n-1],b=rows[2];
     face(PAINT,[a[1],m,a[2]],out);
     face(PAINT,[a[2],m,a[4]],up);
     quad(PAINT,m,b[1],b[4],a[4],Y);
    }
   }
   const plate=well.slice();
   for (const i of [0,n]) {
    const a=rows[i],k=rim[i],w=well[i],y=a[0][1];
    const kb=low ? a[0] : [k[0],y,a[0][2]+s*0.23];
    const wb=[k[0],y,w[2]];
    if (!low) quad(lip,a[0],kb,k,a[1],out);
    quad(C.black,kb,wb,w,k,i===0 ? X : NX);
    if (i===0) plate.unshift(wb);
    else plate.push(wb);
   }
   face(C.black,plate,out);
  }
 }
 const xs=[x0,a0,a1,x1];
 for (let i=0;i<3;i++) {
  const l=xs[i],r=xs[i+1],w=sideW(l)-0.73,t=sideW(r)-0.73;
  if (pickup && i===1) {
   const end=cb-0.40,bw=low ? insideW-0.08 : bodyW-1.45,floor=R+1.16;
   const h=deckH;
   for (const s of [-1,1]) {
    quad(PAINT,[l,h,s*w],[end,h,s*w],[end,h,s*bw],[l,h,s*bw],Y);
    quad(C.shadow,[l,h,s*bw],[end,h,s*bw],[end,floor,s*bw],[l,floor,s*bw],[0,0,-s]);
    if (!low) {
     const z=s*(bw+0.34);
     const u=s*(insideW-0.08),v=s*(bw+0.04);
     box(C.shadow,Math.max(l,rear-archRadius),Math.min(end,rear+archRadius),
      floor,2*R+0.27,Math.min(u,v),Math.max(u,v),true);
     box(C.steel,l,end,h,h+0.29,z-0.29,z+0.29,true);
    }
   }
   rectY(C.rubber,floor,l,end,-bw,bw);
   rectX(C.shadow,l,floor,h,-bw,bw,1);
   rectX(C.shadow,end,floor,h,-bw,bw,-1);
   rectY(PAINT,h,end,r,-w,w);
   if (!low) for (let j=-2;j<=2;j++) {
    const z=j*bw*0.32;
    rectY(C.shadow,floor+0.05,l+0.32,end-0.32,z-0.20,z+0.20);
   }
  } else {
   quad(PAINT,[l,deckY(l),-w],[r,deckY(r),-t],[r,deckY(r),t],[l,deckY(l),w],Y);
  }
 }
 for (const s of [-1,1]) {
  const x=s<0 ? x0 : x1,w=sideW(x),b=s<0 ? kick : sill;
  const e=w-(s<0 ? 0.92 : 0.74),h=beltY(x),d=deckY(x);
  const edge=[[x,b,e],[x,R,w],[x,h,w]];
  if (!low) edge.push([x,h+bevel*0.52,w-0.16]);
  edge.push([x,d,w-0.73]);
  face(PAINT,edge.concat(edge.slice().reverse().map(p=>[x,p[1],-p[2]])),[s,0,0]);
 }
 quad(C.black,[x0,kick,-insideW],[x0,kick,insideW],[cut,kick,insideW],[cut,kick,-insideW],NY);
 quad(C.black,[cut,kick,-insideW],[cut,kick,insideW],[rear,sill,insideW],[rear,sill,-insideW],NY);
 quad(C.black,[rear,sill,-insideW],[rear,sill,insideW],[x1,sill,insideW],[x1,sill,-insideW],NY);
}
function bumper(s) {
 const rearward=s<0;
 const x=rearward ? x0 : x1;
 const gap=rearward ? rear-archRadius-x0 : x1-front-archRadius;
 const end=s*L*0.5;
 const inner=x-s*Math.min(1.56,gap-0.06);
 const w=W-(rearward ? 0.30 : 0.15);
 const y1=R+0.44;
 const y0=rearward ? Math.max(sill-0.06,y1-(heavy ? 1.77 : 1.38)) : sill-0.16;
 const dark=sport || is('compact') || is('hatch') || heavy || is('fed');
 const c=dark ? C.rubber : C.chrome;
 const tip=end-s*Math.min(0.76,bumperDepth*0.75);
 const nose=w-(rearward ? 1.21 : 0.88);
 const path=[[inner,-w],[tip,-w],[end,-nose],[end,nose],[tip,w],[inner,w]];
 const ring=y=>path.map(p=>[p[0],y,p[1]]);
 const b=ring(y0),t=ring(y1);
 face(c,t,Y);
 if (!low) face(C.shadow,b,NY);
 const m=ring(y0+(y1-y0)*0.24),h=ring(y0+(y1-y0)*0.65);
 for (let j=0;j<5;j++) {
  const k=j+1,hint=[j===0 || j===4 ? 0 : s,0,Math.sign(j-2)];
  if (low) {
   quad(c,b[j],b[k],t[k],t[j],hint);
  } else {
   quad(c,b[j],b[k],m[k],m[j],hint);
   quad(C.ink,m[j],m[k],h[k],h[j],hint);
   quad(c,h[j],h[k],t[k],t[j],hint);
  }
 }
 if (!low) {
  for (const q of [-1,1]) {
   const z=q*(sideW(inner)-0.95);
   rectX(C.shadow,inner,y0,y1,Math.min(z,q*w),Math.max(z,q*w),-s);
  }
 }
}
function bodyExtras() {
 if (low) return;
 const bw=bodyW-0.86;
 const tw=bw-(heavy ? 1.04 : van ? 0.96 : pickup ? 1.52 : sport ? 2.48 : luxury ? 2.13 : 2.02);
 const top=roofY-(heavy ? 0.76 : sport ? 0.43 : 0.58);
 const trim=sport || heavy || is('fed') ? C.ink : C.chrome;
 const muscle=is('pony') || is('gt');
 const trunk=!pickup && !van && !is('truck') && !is('wagon') && !is('hatch');
 const tail=Math.min(cb,a1),nose=Math.max(cf,a0);
 const span=tail-a0,hood=a1-nose;
 function panel(col,l,r,w,dy) {
  const y=deckY(l)+dy,z=deckY(r)+dy;
  quad(col,[l,y,-w],[l,y,w],[r,z,w],[r,z,-w],Y);
 }
 function press(l,r,w,t,a,b) {
  const y=deckY(l),z=deckY(r);
  const foot=[[l,y,-w],[l,y,w],[r,z,t],[r,z,-t]];
  const lid=[[l+0.45,y+a,-w+0.78],[l+0.45,y+a,w-0.78],
   [r-0.46,z+b,t-0.78],[r-0.46,z+b,-t+0.78]];
  prism(PAINT,foot,lid,false);
 }
 if (hood>1.2) {
  panel(C.ink,nose+0.04,nose+0.81,bw-0.29,0.055);
  panel(C.steel,nose+0.81,nose+1.09,bw-0.29,0.056);
  if (hood>3.3) {
   const l=nose+1.18,r=a1-0.19;
   if (muscle) {
    press(l,r,bw*0.62,bw*0.47,0.72,0.34);
    const a=l+0.58,b=l+(r-l)*0.72;
    const w=bw*0.33,y=deckY(a)+0.57,z=deckY(b)+1.31;
    quad(PAINT,[a,y,-w],[b,z,-w],[b,z,w],[a,y,w],Y);
    for (const s of [-1,1])
     quad(PAINT,[a,y,s*w],[b,z,s*w],[b,deckY(b)+0.17,s*w],[a,deckY(a)+0.17,s*w],[0,0,s]);
    rectX(C.ink,b,deckY(b)+0.21,z,-w,w,1);
   } else {
    press(l,r,bw*(luxury ? 0.87 : 0.76),bw*(square ? 0.81 : 0.60),
     tall ? 0.71 : 0.54,is('exotic') ? 0.17 : 0.33);
   }
  }
 }
 if (trunk && span>1.10) {
  panel(C.ink,tail-1.06,tail-0.02,bw-0.08,0.085);
  if (span>2.72) {
   const l=a0+0.04,r=tail-1.14;
   press(l,r,bw-0.66,bw-0.55,0.35,0.47);
   for (const s of [-1,1]) {
    const y=deckY(l)+0.05,z=deckY(r)+0.05;
    quad(C.shadow,[l,y,s*(bw-0.68)],[l,y,s*(bw-0.27)],
     [r,z,s*(bw-0.16)],[r,z,s*(bw-0.57)],Y);
   }
   if (luxury) {
    const y=deckY(l)+0.045,z=deckY(l)+0.39;
    quad(C.chrome,[l,y,-bw+0.66],[l,y,bw-0.66],
     [l+0.45,z,bw-1.44],[l+0.45,z,-bw+1.44],[-1,1,0]);
   }
  }
 }
 if (muscle && cb>x0+0.95) {
  const l=x0+0.08,r=Math.min(a0+0.62,cb-0.15),w=sideW(l)-0.26;
  const y=deckY(r)+0.87;
  prism(PAINT,[[l,deckY(l)-0.09,-w],[l,deckY(l)-0.09,w],
   [r,deckY(r)-0.09,w],[r,deckY(r)-0.09,-w]],
   [[x0,y,-w-0.21],[x0,y,w+0.21],[r-0.31,y-0.39,w],[r-0.31,y-0.39,-w]],false);
  rectX(C.ink,x0-0.025,y-0.47,y-0.06,-w,w,-1);
 }
 for (const s of [-1,1]) {
  const up=[0,1,s];
  const A=[cb,deckY(cb)+0.015,s*bw],B=[cf,deckY(cf)+0.015,s*bw];
  const D=[rb,top,s*tw],E=[rf,top,s*tw];
  function uv(u,v,d=0.095) {
   const p=lerp3(lerp3(A,B,u),lerp3(D,E,u),v);
   return [p[0],p[1],p[2]+s*d];
  }
  quad(trim,uv(0,0.02),uv(1,0.02),uv(1,0.102),uv(0,0.102),up);
  quad(trim,uv(0,0.925),uv(1,0.925),uv(1,1),uv(0,1),up);
  quad(trim,uv(0,1),uv(1,1),[rf,top+0.12,s*(tw-0.15)],[rb,top+0.12,s*(tw-0.15)],Y);
  if (luxury) {
   function port(col,a,b,l,h,d) {
    quad(col,uv(a,l,d),uv(b,l,d),uv(b,h,d),uv(a,h,d),up);
   }
   port(C.vinyl,0.005,0.177,0.11,0.92,0.125);
   port(C.chrome,0.046,0.136,0.265,0.79,0.16);
   port(C.glass,0.063,0.119,0.322,0.73,0.19);
  }
  if (is('wagon')) {
   const z=s*(tw-0.98);
   const l=rb+0.96,r=rf-1.12;
   for (const x of [l+0.62,r-0.62])
    box(C.ink,x-0.36,x+0.36,roofY-0.07,roofY+0.47,z-0.27,z+0.27,true);
   box(C.chrome,l,r,roofY+0.45,roofY+0.89,z-0.23,z+0.23,false);
  }
  if (is('caddy') && span>0.50) {
   const a=x0,b=tail-0.18;
   const y=deckY(a),z=deckY(b),w=sideW(a)-0.56,t=bodyW-0.58;
   const h=y+1.45;
   prism(PAINT,[[a,y-0.89,s*(w-0.50)],[a,y-0.89,s*(w+0.50)],
    [b,z-0.71,s*(t+0.43)],[b,z-0.71,s*(t-0.43)]],
    [[a,h,s*(w-0.30)],[a,h,s*(w+0.30)],
    [b,z+0.34,s*(t+0.21)],[b,z+0.34,s*(t-0.21)]],false);
   rectX(C.chrome,a-0.13,R+0.55,h,s*w-0.51,s*w+0.51,-1);
   rectX(TAIL,a-0.16,R+0.74,h-0.16,s*w-0.34,s*w+0.34,-1);
  }
 }
}
/*CB1*/
/*TG0*/
function topGraphics() {
 const bw=bodyW-0.86;
 const tw=bw-(heavy ? 1.04 : van ? 0.96 : pickup ? 1.52 : sport ? 2.48 : luxury ? 2.13 : 2.02);
 const ry=roofY,w=tw-0.63;
 const roof=[rb+0.61,rf-0.61,ry,ry,w];
 const tail=Math.min(cb,a1),nose=Math.max(cf,a0);
 const muscle=is('pony') || is('gt');
 const x=(p,u)=>p[0]+(p[1]-p[0])*u;
 const y=(p,u)=>p[2]+(p[3]-p[2])*u;
 const pt=(p,u,z,d=0.05)=>[x(p,u),y(p,u)+d,z];
 function band(p,c,a,b,l,r,d=0.05) {
  if (p[1]<=p[0] || b<=a || r<=l) return;
  quad(c,pt(p,a,l,d),pt(p,a,r,d),pt(p,b,r,d),pt(p,b,l,d),Y);
 }
 function deck(l,r) {
  return [l,r,deckY(l),deckY(r),Math.min(sideW(l),sideW(r))-0.80];
 }
 function press(l,r,a,b,width) {
  return [l+0.45,r-0.46,deckY(l)+a,deckY(r)+b,width];
 }
 const trunk=!low && tail-a0>2.72 ?
  press(a0+0.04,tail-1.14,0.35,0.47,bw-1.50) :
  deck(a0+0.06,tail-(!low && tail-a0>1.10 ? 1.12 : 0.08));
 const hl=nose+1.18,hr=a1-0.19;
 const hood=!low && a1-nose>3.3 ?
  press(hl,hr,muscle ? 0.72 : tall ? 0.71 : 0.54,muscle ? 0.34 : is('exotic') ? 0.17 : 0.33,
   bw*(muscle ? 0.47 : square ? 0.81 : 0.60)-0.84) :
  deck(nose+(!low && a1-nose>1.2 ? 1.14 : 0.08),a1-0.06);
 const t=trunk[4],rx=u=>x(roof,u);
 function sidesOf(p,c,width) {
  const z=p[4];
  band(p,c,0,1,-z,-z+width);
  band(p,c,0,1,z-width,z);
 }
 function sunroof(frame) {
  const a=0.33,b=0.82,z=w*0.68;
  if (frame && !low) band(roof,C.chrome,a-0.035,b+0.035,-z-0.38,z+0.38,0.034);
  band(roof,C.glass,a,b,-z,z,0.078);
 }
 function check(p,a,b,l,r,n,across) {
  band(p,C.cream,a,b,l,r,0.034);
  const nx=across ? 2 : n,nz=across ? n : 2;
  const dx=(b-a)/nx,dz=(r-l)/nz;
  for (let i=0;i<nx;i++)
   for (let j=i%2;j<nz;j+=2)
    band(p,C.ink,a+i*dx,a+(i+1)*dx,l+j*dz,l+(j+1)*dz,0.078);
 }
 if (is('sedan')) {
  band(roof,C.shadow,0,1,-w+0.61,w-0.61);
  sidesOf(roof,C.ink,0.61);
  if (low) return;
  const h=roofY-0.58;
  function glass(v,s) {
   const p=lerp3([cb,deckY(cb)+0.015,s*bw],[rb,h,s*tw],v);
   return [p[0]-0.048,p[1]+0.048,p[2]];
  }
  quad(C.chrome,glass(0.008,-1),glass(0.008,1),glass(0.112,1),glass(0.112,-1),[-1,1,0]);
  for (const s of [-1,1]) {
   const z=s*(t-0.22),k=s*(t-0.72);
   band(trunk,C.ink,0,1,z-0.18,z+0.18);
   band(trunk,C.chrome,0,1,k-0.115,k+0.115);
  }
  return;
 }
 if (is('taxi')) {
  if (low) {
   sidesOf(roof,C.ink,0.94);
   band(trunk,C.cream,0,0.42,-t,t,0.034);
   for (let i=0;i<3;i++)
    band(trunk,C.ink,0,0.42,-t+i*t*0.8,-t+(i*0.8+0.4)*t,0.078);
  } else {
   check(trunk,0,0.48,-t,t,8,true);
   check(roof,0,1,-w,-w*0.57,6,false);
   check(roof,0,1,w*0.57,w,6,false);
  }
  return;
 }
 if (is('coupe')) {
  sidesOf(roof,C.cream,w*0.46);
  sidesOf(trunk,C.cream,t*0.41);
  if (low) return;
  for (const s of [-1,1]) {
   function lamp(u,v) {
    const p=lerp3(lerp3([cb,deckY(cb)+0.015,s*bw],[cf,deckY(cf)+0.015,s*bw],u),
     lerp3([rb,ry-0.58,s*tw],[rf,ry-0.58,s*tw],u),v);
    return [p[0],p[1],p[2]+s*0.184];
   }
   quad(C.cream,lamp(0.140,0.39),lamp(0.174,0.39),lamp(0.174,0.61),lamp(0.140,0.61),[0,1,s]);
  }
  return;
 }
 if (is('caddy')) {
  band(hood,C.chrome,0,1,-0.32,0.32);
  band(trunk,C.chrome,low ? 0 : 0.49,1,-0.32,0.32);
  if (low || trunk[1]<=trunk[0]) return;
  function wreath(i,r) {
   const a=PI*(0.18+1.64*i/8);
   return pt(trunk,0.25+0.22*r*Math.cos(a),1.65*r*Math.sin(a));
  }
  for (let i=0;i<8;i++)
   quad(C.gold,wreath(i,1),wreath(i+1,1),wreath(i+1,0.70),wreath(i,0.70),Y);
  face(C.burgundy,[pt(trunk,0.13,0),pt(trunk,0.21,-0.77),pt(trunk,0.34,-0.77),
   pt(trunk,0.34,0.77),pt(trunk,0.21,0.77)],Y);
  band(trunk,C.cream,0.245,0.30,-0.69,0.69,0.08);
  return;
 }
 if (muscle) {
  const edge=Math.min(bw*0.33-0.055,bw*0.47-0.85,w-0.08,t-0.08);
  function stripes(p) {
   if (is('gt')) {
    band(p,C.cream,0,1,0.24,edge);
    return;
   }
   const k=edge-(low ? 0 : 0.39);
   band(p,C.ink,0,1,-k,-0.31);
   band(p,C.ink,0,1,0.31,k);
   if (!low) {
    band(p,C.red,0,1,-edge,-k);
    band(p,C.red,0,1,k,edge);
   }
  }
  stripes(roof);
  stripes(trunk);
  if (low || a1-nose<=3.3) {
   stripes(hood);
   return;
  }
  const a=hl+0.58,b=hl+(hr-hl)*0.72;
  const scoop=[a,b,deckY(a)+0.57,deckY(b)+1.31];
  const u0=(a-hood[0])/(hood[1]-hood[0]);
  const u1=(b-hood[0])/(hood[1]-hood[0]);
  const da=y(hood,u0)-scoop[2],db=scoop[3]-y(hood,u1);
  const f=da>0 ? da/(da+db) : 0;
  const join=x(scoop,f),height=y(scoop,f);
  stripes([hood[0],join,hood[2],y(hood,u0+f*(u1-u0))]);
  stripes([join,b,height,scoop[3]]);
  stripes([b,hood[1],y(hood,u1),hood[3]]);
  if (cb>x0+0.95) {
   const r=Math.min(a0+0.62,cb-0.15),h=deckY(r)+0.87;
   stripes([x0,r-0.31,h,h-0.39]);
  }
  if (is('gt')) {
   band(trunk,C.ink,0.12,0.88,-t+0.30,-0.61,0.034);
   for (let i=0;i<4;i++)
    band(trunk,C.steel,0.18+i*0.17,0.24+i*0.17,-t+0.61,-0.92,0.078);
  }
  return;
 }
 if (is('exotic')) {
  band(roof,C.black,0,1,-w*0.76,w*0.76);
  const p=trunk[1]-trunk[0]>1.2 ? trunk : deck(x0+0.04,Math.min(a0,cb)-0.04);
  const z=p[4]*0.84;
  if (low) band(p,C.ink,0.13,0.90,-z,z);
  else for (let i=0;i<5;i++)
   band(p,C.ink,0.05+i*0.19,0.17+i*0.19,-z,z);
  return;
 }
 if (is('compact') || is('hatch')) {
  sunroof(true);
  if (is('compact') && trunk[1]-trunk[0]>1.1) band(trunk,C.ink,0.06,0.34,-t,t);
  else {
   const p=deck(x0+0.05,Math.min(a0,cb)-0.05);
   if (p[1]-p[0]>0.50) band(p,C.ink,0.07,0.93,-p[4],p[4]);
   else band(roof,C.ink,0.02,0.17,-w,w);
  }
  return;
 }
 if (is('wagon')) {
  if (low) return;
  const rail=tw-0.98;
  for (const u of [0.28,0.68]) {
   const a=rx(u);
   box(C.steel,a-0.28,a+0.28,ry+0.93,ry+1.24,-rail-0.18,rail+0.18,true);
  }
  const z=-w*0.23,d=Math.min(2.04,w*0.49);
  function board(h) {
   return [[rx(0.03),h,z-d*0.54],[rx(0.42),h,z-d],[rx(0.79),h,z-d*0.74],
    [rx(0.99),h,z],[rx(0.79),h,z+d*0.74],[rx(0.42),h,z+d],[rx(0.03),h,z+d*0.54]];
  }
  prism(C.coral,board(ry+1.28),board(ry+1.86),true);
  rectY(C.cream,ry+1.91,rx(0.035),rx(0.91),z-d*0.21,z+d*0.21);
  return;
 }
 if (pickup) {
  const p=deck(x0+0.04,a0-0.04);
  band(p,C.steel,0,1,-p[4],p[4]);
  if (low) return;
  const r=cb-0.48,l=Math.max(a0+0.08,r-3.21),z=bodyW-1.55;
  const bottom=l<rear+archRadius ? 2*R+0.31 : R+1.20;
  const h=Math.max(bottom+0.66,deckH+0.38);
  box(C.steel,l,r,bottom,h,-z,z,true);
  rectY(C.ink,h+0.05,l+0.28,l+0.69,-z+0.05,z-0.05);
  for (const s of [-1,1]) {
   const k=s*z*0.67;
   rectX(C.chrome,l-0.05,h-0.63,h-0.08,k-0.42,k+0.42,-1);
  }
  if (is('xcab')) {
   const a=rx(0.18),b=Math.min(rx(0.58),a+1.18);
   box(C.ink,a,b,ry+0.04,ry+1.14,-w,w,true);
   for (let i=0;i<4;i++) {
    const k=(i-1.5)*w*0.49,d=w*0.18;
    rectX(SIGNAL,a-0.05,ry+0.18,ry+1.05,k-d,k+d,-1);
    rectY(i===1 || i===2 ? C.cream : C.amber,ry+1.19,a+0.04,b-0.04,k-d,k+d);
   }
  }
  return;
 }
 if (is('van')) {
  for (const s of [-1,1]) {
   const z=s*w*0.60;
   band(roof,C.steel,0.03,0.97,z-0.29,z+0.29);
  }
  if (low) return;
  for (const u of [0.30,0.70])
   band(roof,C.ink,u-0.085,u+0.085,-w*0.38,w*0.38);
  for (const u of [0.13,0.87]) {
   const a=rx(u);
   box(C.steel,a-0.36,a+0.36,ry+0.04,ry+0.64,-w,w,true);
  }
  for (const s of [-1,1]) {
   const z=s*w*0.87;
   box(C.steel,rx(0.04),rx(0.96),ry+0.68,ry+1.16,z-0.25,z+0.25,true);
  }
  return;
 }
 if (is('truck')) {
  if (low) return;
  const a=rx(0.07),b=rx(0.71),z=w*0.92;
  const h=ry+0.04;
  prism(PAINT,[[a,h,-z],[a,h,z],[b,h,z],[b,h,-z]],
   [[a,ry+2.35,-z+0.38],[a,ry+2.35,z-0.38],[b,ry+0.34,z],[b,ry+0.34,-z]],false);
  const l=rx(0.80),r=rx(0.98);
  box(C.ink,l,r,h,ry+0.49,-w,w,true);
  for (let i=-2;i<=2;i++) {
   const k=i*w*0.41;
   rectY(SIGNAL,ry+0.54,l+0.05,r-0.05,k-0.48,k+0.48);
   rectX(SIGNAL,r+0.05,ry+0.09,ry+0.45,k-0.48,k+0.48,1);
  }
  return;
 }
 if (is('cop')) {
  for (const s of [-1,1])
   quad(C.blue,pt(roof,0.02,s*w),pt(roof,0.21,s*w),
    pt(roof,0.43,0),pt(roof,0.24,0),Y);
  band(trunk,C.blue,0.18,0.54,-t,t);
  return;
 }
 if (is('fed')) {
  sunroof(false);
  if (low) return;
  for (const s of [-1,1]) {
   const a=rx(0.115),z=s*w*0.79;
   box(C.ink,a-0.22,a+0.22,ry+0.04,ry+2.12,z-0.22,z+0.22,true);
  }
  return;
 }
 if (is('armored')) {
  const n=low ? 2 : 4;
  const depth=Math.min(0.24,3.65/(roof[1]-roof[0]));
  band(roof,C.yellow,0,depth,-w,w,0.034);
  for (let i=0;i<n;i++) {
   const k=-w+(2*i+1)*w/n;
   for (const s of [-1,1]) {
    const z=k+s*w/n;
    quad(C.ink,pt(roof,0,z,0.078),pt(roof,depth*0.49,z,0.078),
     pt(roof,depth,k,0.078),pt(roof,depth*0.51,k,0.078),Y);
   }
  }
 }
}
/*TG1*/
function cabin() {
const baseW=bodyW-0.86;
const topW=baseW-(heavy ? 1.04 : van ? 0.96 : pickup ? 1.52 : sport ? 2.48 : luxury ? 2.13 : 2.02);
const roofBevel=heavy ? 0.76 : sport ? 0.43 : 0.58;
const topY=roofY-roofBevel;
const roofColor=is('taxi') ? C.cream :
is('cop') ? C.white :
is('caddy') ? C.vinyl : PAINT;
const frameColor=is('taxi') ? C.cream :
is('cop') ? C.white : PAINT;
function base(x,s) {
return [x,deckY(x)+0.015,s*baseW];
}
function top(x,s) {
return [x,topY,s*topW];
}
function pane(c,p,u0,u1,v0,v1,offset,hint) {
function get(u,v) {
const a=lerp3(p[0],p[1],u);
const b=lerp3(p[3],p[2],u);
const t=lerp3(a,b,v);
return [
t[0]+hint[0]*offset,
t[1]+hint[1]*offset,
t[2]+hint[2]*offset
];
}
quad(c,get(u0,v0),get(u1,v0),get(u1,v1),get(u0,v1),hint);
}
function highlight(p,u0,u1,v0,v1,hint,dir) {
if (wreck) return;
const width=u1-u0;
const start=dir>0 ? 0.20 : 0.52;
const shift=dir>0 ? 0.22 : -0.22;
function get(u,v) {
const t=lerp3(
lerp3(p[0],p[1],u),
lerp3(p[3],p[2],u),v
);
return [
t[0]+hint[0]*0.109,
t[1]+hint[1]*0.109,
t[2]+hint[2]*0.109
];
}
const a=u0+width*start;
const b=a+width*0.125;
const d=width*shift;
const lo=mix(v0,v1,0.06);
const hi=mix(v0,v1,0.94);
quad(C.glint,get(a,lo),get(b,lo),get(b+d,hi),get(a+d,hi),hint);
}
function windowPane(p,u0,u1,v0,v1,hint,shine,dir) {
if (!low) {
pane(C.ink,p,u0-0.013,u1+0.013,
v0-0.025,v1+0.025,0.045,hint);
}
pane(wreck ? C.black : C.glass,p,u0,u1,v0,v1,0.078,hint);
if (shine) highlight(p,u0,u1,v0,v1,hint,dir||1);
}
for (const s of [-1,1]) {
const p=[base(cb,s),base(cf,s),top(rf,s),top(rb,s)];
const hint=[0,0,s];
quad(frameColor,p[0],p[1],p[2],p[3],hint);
if (is('caddy')) {
pane(C.vinyl,p,0,0.405,0.0,1.0,0.025,hint);
}
let windows;
if (is('van')) {
windows=[[0.695,0.958,0.125,0.895]];
} else if (is('armored')) {
windows=[[0.723,0.938,0.47,0.845]];
} else if (is('truck')) {
windows=[[0.09,0.945,0.215,0.90]];
} else if (is('xcab')) {
windows=[
[0.065,0.286,0.16,0.86],
[0.344,0.941,0.125,0.90]
];
} else if (is('pickup')) {
windows=[[0.075,0.938,0.125,0.90]];
} else if (is('wagon')) {
windows=[
[0.046,0.322,0.125,0.89],
[0.358,0.624,0.125,0.89],
[0.657,0.958,0.125,0.89]
];
} else if (is('caddy')) {
windows=[
[0.116,0.328,0.19,0.82],
[0.426,0.945,0.125,0.895]
];
} else if (sport || is('coupe')) {
windows=[
[0.115,0.327,0.17,0.84],
[0.374,0.946,0.125,0.895]
];
} else if (is('hatch')) {
windows=[
[0.068,0.413,0.13,0.89],
[0.461,0.948,0.13,0.89]
];
} else {
windows=[
[0.064,0.453,0.125,0.89],
[0.493,0.949,0.125,0.89]
];
}
for (let i=0;i<windows.length;i++) {
const w=windows[i];
windowPane(p,w[0],w[1],w[2],w[3],hint,
i===windows.length-1,s);
}
if (!low && is('van')) {
pane(PAINT,p,0.045,0.635,0.10,0.89,0.045,hint);
pane(C.shadow,p,0.658,0.669,0.035,0.94,0.061,hint);
pane(C.cream,p,0.035,0.635,0.18,0.27,0.065,hint);
pane(C.orange,p,0.035,0.635,0.28,0.38,0.068,hint);
}
if (is('armored')) {
pane(C.shadow,p,0.025,0.679,0.10,0.145,0.055,hint);
if (!low) {
for (let j=0;j<3;j++) {
const u=0.085+j*0.19;
pane(C.ink,p,u,u+0.115,0.61,0.737,0.06,hint);
pane(C.steel,p,u-0.012,u+0.127,0.745,0.782,0.064,hint);
}
pane(C.shadow,p,0.682,0.70,0.03,0.965,0.066,hint);
pane(C.steel,p,0.032,0.673,0.87,0.92,0.065,hint);
}
}
}
for (const s of [-1,1]) {
const bx=s<0 ? cb : cf;
const tx=s<0 ? rb : rf;
const p=[base(bx,-1),base(bx,1),top(tx,1),top(tx,-1)];
const normal=[s,0,0];
quad(s<0 && is('caddy') ? C.vinyl : frameColor,
p[0],p[1],p[2],p[3],normal);
if (s<0 && is('truck')) continue;
if (s<0 && (van || is('van'))) {
if (is('armored')) {
pane(C.shadow,p,0.069,0.931,0.06,0.93,0.045,normal);
pane(PAINT,p,0.089,0.483,0.085,0.90,0.071,normal);
pane(PAINT,p,0.517,0.911,0.085,0.90,0.071,normal);
if (!low) {
pane(C.ink,p,0.16,0.399,0.605,0.735,0.098,normal);
pane(C.ink,p,0.601,0.84,0.605,0.735,0.098,normal);
pane(C.steel,p,0.44,0.56,0.26,0.43,0.113,normal);
}
} else {
windowPane(p,0.075,0.466,0.32,0.87,normal,true,1);
windowPane(p,0.534,0.925,0.32,0.87,normal,false,1);
pane(C.ink,p,0.491,0.509,0.015,0.975,0.088,normal);
}
continue;
}
if (s>0 && is('armored')) {
windowPane(p,0.082,0.477,0.395,0.86,normal,true,1);
windowPane(p,0.523,0.918,0.395,0.86,normal,false,1);
continue;
}
const u0=s<0 && is('caddy') ? 0.155 : 0.064;
const v0=s<0 && pickup ? 0.185 : s>0 && is('truck') ? 0.18 : 0.13;
const v1=s<0 && is('caddy') ? 0.80 : 0.89;
windowPane(p,u0,1-u0,v0,v1,normal,
!(s<0 && is('pony')),s);
if (s<0 && is('pony')) {
const count=low ? 3 : 6;
for (let j=0;j<count;j++) {
const v=0.16+j*(0.69/count);
const h=low ? 0.075 : 0.052;
function bladePoint(u,t,offset) {
const a=lerp3(p[0],p[1],u);
const b=lerp3(p[3],p[2],u);
const q=lerp3(a,b,t);
return [q[0]-offset,q[1]+0.105,q[2]];
}
quad(C.ink,
bladePoint(0.075,v,0.30),
bladePoint(0.925,v,0.30),
bladePoint(0.925,v+h,0.14),
bladePoint(0.075,v+h,0.14),
[-1,1,0]);
}
}
}
const lo=[
top(rb,-1),top(rf,-1),top(rf,1),top(rb,1)
];
if (low) {
quad(roofColor,
[rb,roofY,-topW],[rf,roofY,-topW],
[rf,roofY,topW],[rb,roofY,topW],Y);
for (let i=0;i<4;i++) {
const j=(i+1)%4;
const a=lo[i],b=lo[j];
quad(roofColor,a,b,[b[0],roofY,b[2]],[a[0],roofY,a[2]],
[i===1 ? 1 : i===3 ? -1 : 0,0,i===0 ? -1 : i===2 ? 1 : 0]);
}
} else {
const hi=[
[rb+0.54,roofY,-topW+0.56],
[rf-0.54,roofY,-topW+0.56],
[rf-0.54,roofY,topW-0.56],
[rb+0.54,roofY,topW-0.56]
];
for (let i=0;i<4;i++) {
const j=(i+1)%4;
quad(roofColor,lo[i],lo[j],hi[j],hi[i],
[i===1 ? 1 : i===3 ? -1 : 0,1,i===0 ? -1 : i===2 ? 1 : 0]);
}
if (is('caddy')) {
const a=lerp3(hi[0],hi[1],0.47);
const b=lerp3(hi[3],hi[2],0.47);
quad(C.vinyl,hi[0],a,b,hi[3],Y);
quad(PAINT,a,hi[1],hi[2],b,Y);
rectY(C.chrome,roofY+0.033,a[0]-0.11,a[0]+0.11,a[2],b[2]);
} else {
const centerA=[rb+0.54,roofY+0.12,0];
const centerB=[rf-0.54,roofY+0.12,0];
const group=smooth();
quad(roofColor,hi[0],hi[1],centerB,centerA,Y,group);
quad(roofColor,centerA,centerB,hi[2],hi[3],Y,group);
}
}
}
function sides() {
const left=rear+archRadius+0.13;
const right=front-archRadius-0.13;
const lower=R+0.075;
const upper=Math.min(beltY(left),beltY(right))-0.12;
for (const s of [-1,1]) {
const z=bodyW*s;
const hint=[0,0,s];
function panel(c,l,r,b,t,offset) {
if (r<=l || t<=b) return;
rectZ(c,z+s*(offset||0.035),l,r,b,t,s);
}
function slant(c,l,r,b,t,shift,offset) {
const q=z+s*(offset||0.055);
quad(c,[l,b,q],[r,b,q],[r+shift,t,q],[l+shift,t,q],hint);
}
if (is('taxi')) {
panel(C.cream,left,right,lower+0.12,upper-0.28);
panel(C.orange,left,right,upper-0.93,upper-0.59,0.063);
if (!low) {
const count=8;
const dx=(right-left)/count;
for (let i=0;i<count;i+=2) {
panel(C.ink,left+dx*i,left+dx*(i+1),
upper-0.87,upper-0.59,0.082);
}
}
}
if (is('cop')) {
panel(C.white,left,right,lower,upper);
if (!low) {
panel(C.blue,left,right,lower+0.24,lower+0.63,0.06);
const q=z+s*0.076;
const x=2.8,y=(lower+upper)*0.5+0.28;
face(C.gold,[
[x-0.96,y+0.68,q],[x,y+1.18,q],
[x+0.96,y+0.68,q],[x+0.73,y-0.49,q],
[x,y-1.02,q],[x-0.73,y-0.49,q]
],hint);
}
}
if (is('wagon')) {
panel(C.woodHi,left,right,lower+0.18,upper-0.12);
panel(C.wood,left+0.28,right-0.28,
lower+0.48,upper-0.43,0.055);
if (!low) {
panel(C.woodLo,left+0.34,right-0.34,
lower+1.15,lower+1.38,0.071);
panel(C.woodHi,left+0.34,right-0.34,
upper-1.29,upper-1.10,0.071);
for (const x of [-4.1,4.1]) {
panel(C.woodHi,x-0.11,x+0.11,
lower+0.22,upper-0.16,0.085);
}
}
}
if (is('compact')) {
panel(C.rubber,left,right,lower,lower+0.82);
}
if (is('exotic')) {
slant(C.ink,left+0.3,1.5,lower+0.16,upper-0.40,1.20,0.06);
const count=low ? 2 : 4;
for (let i=0;i<count;i++) {
const y=lower+0.63+i*(upper-lower-1.18)/count;
const x=left+0.39+(y-lower)*0.23;
slant(PAINT,x,2.0+(y-lower)*0.23,y,y+0.31,0.075,0.11);
}
}
if (is('gt')) {
slant(C.ink,left+0.45,left+4.15,
lower+0.39,upper-0.55,0.95,0.055);
panel(C.rubber,left,right,lower,lower+0.54,0.065);
}
if (is('pony')) {
panel(C.ink,left,right,lower+0.06,lower+0.61);
if (!low) {
panel(C.red,left,right,lower+0.66,lower+0.90,0.065);
}
}
if (pickup) {
const stripeY=upper-1.61;
panel(is('xcab') ? C.cream : C.steel,
left,right,stripeY,stripeY+0.72);
if (!low) {
panel(is('xcab') ? C.orange : C.ink,
left,right,stripeY-0.43,stripeY-0.16,0.061);
}
}
if (is('van')) {
panel(C.cream,left,right,upper-1.62,upper-0.86);
panel(C.orange,left,right,upper-0.82,upper-0.20,0.055);
}
if (is('armored')) {
panel(C.shadow,left,right,lower,lower+1.34);
panel(C.steel,left,right,upper-0.81,upper-0.34);
}
if (!low) {
if (!sport && !heavy && !is('taxi') && !is('cop')) {
panel(luxury ? C.chrome : C.steel,
left,right,upper-0.43,upper-0.17,0.092);
}
if (!is('truck')) {
const doorXs=pickup ? (is('xcab') ? [-2.2,8.1] : [-2.1,8.0]) :
van ? [7.3] :
sport || is('coupe') ? [-4.1,8.1] : [-7.9,-0.45,8.2];
for (const x of doorXs) {
if (x>left && x<right) {
panel(C.ink,x-0.052,x+0.052,lower+0.22,upper-0.18,0.102);
}
}
const handles=pickup || tall || sport || is('coupe')
? [pickup ? 0.3 : van ? 8.3 : -2.9]
: [-6.1,1.35];
for (const x of handles) {
if (x>left+0.9 && x<right-0.9) {
panel(C.ink,x-0.81,x+0.81,
upper-1.46,upper-1.10,0.122);
panel(C.chrome,x-0.67,x+0.67,
upper-1.32,upper-1.13,0.144);
}
}
}
const mirrorX=cf-(heavy ? 1.6 : 1.03);
const mirrorY=deckY(mirrorX)+(heavy ? 2.30 : 0.88);
const mz=s*(W-0.52);
box(C.ink,mirrorX-0.75,mirrorX+0.84,
mirrorY-0.38,mirrorY+0.44,
Math.min(mz-s*0.49,mz+s*0.49),
Math.max(mz-s*0.49,mz+s*0.49),false);
rectX(C.steel,mirrorX-0.77,mirrorY-0.22,mirrorY+0.28,
Math.min(mz-s*0.36,mz+s*0.36),
Math.max(mz-s*0.36,mz+s*0.36),-1);
if (heavy || pickup) {
box(C.shadow,2.0,Math.min(10.2,right+0.3),
sill-0.24,sill+0.17,
Math.min(s*(bodyW-0.6),s*(W-0.09)),
Math.max(s*(bodyW-0.6),s*(W-0.09)),true);
}
}
}
}
function rearEnd() {
const x=x0;
const w=sideW(x)-0.19;
const y0=R+(heavy ? 0.78 : 0.58);
const y1=beltY(x)-0.17;
const h=y1-y0;
function panel(c,l,r,b,t,d) {
rectX(c,x-(d||0.045),y0+b*h,y0+t*h,l*w,r*w,-1);
}
function pair(c,l,r,b,t,d) {
panel(c,l,r,b,t,d);
panel(c,-r,-l,b,t,d);
}
function plate(b,t) {
panel(C.ink,-0.211,0.211,b-0.045,t+0.045,0.125);
panel(C.cream,-0.174,0.174,b,t,0.151);
}
function rounds(z,y,r) {
const count=low ? 6 : 10;
for (const s of [-1,1]) {
if (!low) discX(C.ink,x-0.11,y0+h*y,s*w*z,
r+0.16,r+0.16,-1,count);
discX(TAIL,x-0.145,y0+h*y,s*w*z,r,r,-1,count);
}
}
if (is('sedan')) {
panel(C.steel,-0.985,0.985,0.27,0.94);
panel(C.ink,-0.951,0.951,0.335,0.865,0.068);
pair(TAIL,0.48,0.92,0.40,0.80,0.095);
if (!low) {
pair(C.chrome,0.68,0.706,0.37,0.83,0.115);
pair(C.cream,0.395,0.457,0.43,0.78,0.111);
}
plate(0.29,0.66);
} else if (is('taxi')) {
panel(C.cream,-0.98,0.98,0.12,0.97);
pair(C.ink,0.545,0.955,0.17,0.92,0.066);
pair(TAIL,0.593,0.914,0.29,0.66,0.095);
pair(SIGNAL,0.593,0.914,0.70,0.845,0.095);
panel(C.orange,-0.49,0.49,0.77,0.92,0.087);
plate(0.26,0.64);
if (!low) {
pair(C.chrome,0.729,0.752,0.25,0.88,0.117);
panel(C.ink,-0.25,0.25,0.985,1.06,0.093);
}
} else if (is('coupe')) {
panel(C.ink,-0.97,0.97,0.19,0.88);
pair(TAIL,0.26,0.925,0.39,0.72,0.083);
pair(C.chrome,0.55,0.578,0.25,0.81,0.097);
plate(0.17,0.53);
} else if (is('caddy')) {
pair(C.chrome,0.735,0.983,0.02,1.085);
pair(TAIL,0.786,0.938,0.095,1.018,0.088);
panel(C.steel,-0.69,0.69,0.16,0.33,0.056);
plate(0.23,0.60);
if (!low) {
pair(C.cream,0.82,0.905,0.33,0.52,0.12);
panel(C.chrome,-0.695,0.695,0.83,0.91,0.082);
}
} else if (pickup) {
panel(is('xcab') ? C.ink : C.steel,-0.79,0.79,0.08,0.97);
panel(PAINT,-0.759,0.759,0.14,0.91,0.079);
pair(C.ink,0.81,0.98,0.025,0.99);
pair(TAIL,0.844,0.949,0.12,0.73,0.092);
pair(SIGNAL,0.844,0.949,0.76,0.93,0.092);
panel(C.ink,-0.143,0.143,0.69,0.80,0.109);
if (!low) {
panel(is('xcab') ? C.cream : C.chrome,
-0.74,0.74,0.29,0.48,0.112);
panel(C.ink,-0.20,0.20,0.016,0.25,0.129);
panel(C.cream,-0.165,0.165,0.045,0.217,0.145);
}
} else if (is('van')) {
pair(C.ink,0.785,0.975,0.06,0.99);
pair(TAIL,0.822,0.948,0.12,0.68,0.085);
pair(SIGNAL,0.822,0.948,0.73,0.93,0.085);
panel(C.ink,-0.018,0.018,0.02,1.18);
panel(C.orange,-0.762,0.762,0.72,0.88,0.077);
plate(0.16,0.48);
} else if (is('truck')) {
panel(C.shadow,-0.985,0.985,0.03,0.91);
pair(TAIL,0.65,0.93,0.35,0.74,0.082);
pair(SIGNAL,0.43,0.60,0.35,0.74,0.082);
plate(0.26,0.57);
} else if (is('cop')) {
panel(C.ink,-0.991,0.991,0.24,0.95);
pair(TAIL,0.288,0.95,0.39,0.80,0.086);
pair(C.white,0.527,0.595,0.415,0.775,0.103);
plate(0.26,0.63);
} else if (is('fed')) {
panel(C.black,-0.97,0.97,0.17,0.91);
pair(TAIL,0.545,0.925,0.32,0.74,0.084);
pair(C.steel,0.36,0.48,0.36,0.70,0.084);
plate(0.22,0.59);
} else if (is('armored')) {
panel(C.shadow,-0.98,0.98,0.035,0.985);
pair(C.ink,0.66,0.95,0.12,0.90,0.076);
pair(TAIL,0.71,0.90,0.23,0.55,0.106);
pair(SIGNAL,0.71,0.90,0.59,0.81,0.106);
plate(0.24,0.54);
if (!low) {
panel(C.steel,-0.55,0.55,0.76,0.87,0.10);
pair(C.ink,0.32,0.42,0.04,0.98,0.12);
}
} else if (is('pony')) {
panel(C.ink,-0.989,0.989,0.16,0.97);
pair(TAIL,0.322,0.94,0.31,0.82,0.084);
if (!low) {
pair(C.ink,0.49,0.532,0.26,0.87,0.105);
pair(C.ink,0.71,0.75,0.26,0.87,0.105);
pair(C.ink,0.30,0.96,0.55,0.60,0.109);
}
plate(0.19,0.59);
} else if (is('gt')) {
panel(C.ink,-0.988,0.988,0.16,0.94);
rounds(0.746,0.564,Math.min(1.12,h*0.29));
if (!low) rounds(0.461,0.564,Math.min(0.87,h*0.235));
plate(0.22,0.61);
} else if (is('compact')) {
panel(C.burgundy,-0.963,0.963,0.31,0.91);
pair(TAIL,0.325,0.806,0.42,0.805,0.082);
pair(SIGNAL,0.828,0.936,0.42,0.805,0.082);
plate(0.13,0.49);
} else if (is('wagon')) {
panel(C.woodHi,-0.79,0.79,0.13,0.96);
panel(C.wood,-0.745,0.745,0.215,0.87,0.075);
pair(C.chrome,0.802,0.983,0.045,1.035);
pair(TAIL,0.839,0.95,0.14,0.91,0.084);
plate(0.24,0.62);
if (!low) {
panel(C.woodLo,-0.72,0.72,0.69,0.755,0.106);
panel(C.chrome,-0.18,0.18,0.87,0.965,0.118);
}
} else if (is('exotic')) {
panel(C.ink,-0.985,0.985,0.08,0.96);
rounds(0.79,0.54,Math.min(1.07,h*0.30));
if (!low) {
rounds(0.51,0.54,Math.min(1.02,h*0.286));
for (let j=0;j<3;j++) {
panel(C.shadow,-0.326,0.326,0.37+j*0.17,
0.425+j*0.17,0.091);
}
}
plate(0.09,0.37);
} else if (is('hatch')) {
pair(C.ink,0.725,0.979,0.03,1.02);
pair(TAIL,0.772,0.94,0.12,0.61,0.085);
pair(SIGNAL,0.772,0.94,0.65,0.935,0.085);
panel(C.rubber,-0.673,0.673,0.73,0.94,0.058);
plate(0.21,0.58);
}
}
function frontEnd() {
const x=x1;
const w=sideW(x)-0.19;
const y0=R+(heavy ? 0.81 : 0.57);
const y1=beltY(x)-0.13;
const h=y1-y0;
function panel(c,l,r,b,t,d) {
rectX(c,x+(d||0.043),y0+b*h,y0+t*h,l*w,r*w,1);
}
function pair(c,l,r,b,t,d) {
panel(c,l,r,b,t,d);
panel(c,-r,-l,b,t,d);
}
if (is('gt')) {
panel(C.ink,-0.68,0.68,0.095,0.46);
pair(SIGNAL,0.735,0.942,0.36,0.68,0.079);
for (const s of [-1,1]) {
const z=s*W*0.645;
const bx=a1-3.36;
const fx=a1-0.69;
const y=deckY(fx)+0.055;
const hw=1.49;
const rise=1.34;
const a=[bx,deckY(bx)+0.05,z-hw];
const b=[bx,deckY(bx)+0.05,z+hw];
const d=[fx,y+rise,z+hw];
const e=[fx,y+rise,z-hw];
const f=[fx,y,z-hw];
const g=[fx,y,z+hw];
quad(PAINT,a,b,d,e,Y);
face(C.ink,[a,e,f],NZ);
face(C.ink,[b,g,d],Z);
quad(C.ink,f,g,d,e,X);
rectX(HEAD,fx+0.039,y+0.15,y+rise-0.13,z-hw+0.19,z+hw-0.19,1);
}
return;
}
if (is('exotic')) {
panel(C.ink,-0.59,0.59,0.02,0.41);
pair(C.ink,0.59,0.957,0.35,0.855);
pair(HEAD,0.636,0.90,0.46,0.76,0.081);
if (!low) {
pair(SIGNAL,0.715,0.924,0.11,0.29,0.079);
}
return;
}
const grilleWidth=heavy ? 0.59 : is('caddy') ? 0.58 :
is('compact') || is('hatch') ? 0.43 : 0.48;
const grilleColor=luxury || is('taxi') || is('sedan')
? C.chrome : C.shadow;
panel(grilleColor,-grilleWidth,grilleWidth,0.08,0.965);
panel(C.ink,-grilleWidth+0.045,grilleWidth-0.045,
0.165,0.885,0.073);
if (!low) {
if (is('caddy') || is('armored')) {
for (let i=-3;i<=3;i++) {
const p=i*0.13;
panel(C.steel,p-0.014,p+0.014,0.19,0.86,0.096);
}
} else {
const count=heavy ? 4 : 2;
for (let i=0;i<count;i++) {
const p=0.25+i*0.54/Math.max(1,count-1);
panel(official ? C.shadow : C.steel,
-grilleWidth+0.07,grilleWidth-0.07,p,p+0.057,0.096);
}
}
}
const inner=grilleWidth+0.055;
pair(C.ink,inner-0.033,0.975,0.23,0.94);
if ((is('coupe') || is('wagon')) && !low) {
const rad=Math.min(h*0.267,(0.95-inner)*w*0.225);
for (const s of [-1,1]) {
for (const u of [0.25,0.75]) {
const z=s*w*mix(inner,0.95,u);
discX(HEAD,x+0.087,y0+h*0.60,z,rad,rad,1,10);
}
}
} else {
pair(HEAD,inner,0.937,0.385,0.835,0.081);
}
if (!low) {
if (luxury || is('taxi') || is('sedan') || official) {
const split=(inner+0.937)*0.5;
pair(C.ink,split-0.017,split+0.017,0.34,0.89,0.105);
}
pair(SIGNAL,inner+0.043,0.924,0.105,0.246,0.083);
}
if (is('cop') || is('armored')) {
const width=is('armored') ? 5.95 : 4.28;
const outer=L*0.5-0.035;
if (!low) {
for (const s of [-1,1]) {
const z=s*width;
box(C.ink,x+0.24,outer,y0-0.77,y1+0.52,
z-0.28,z+0.28,false);
}
box(C.ink,outer-0.36,outer,
y1-0.20,y1+0.25,-width,width,false);
}
}
}
function roofAccessories() {
if (is('taxi')) {
const x=-0.63;
const y=roofY+0.14;
if (!low) {
chamferBox(C.ink,x-1.48,x+1.48,y,y+0.31,
-3.97,3.97,0.31,0.03,false);
}
const lower=[
[x-1.21,y+0.22,-3.58],[x+1.21,y+0.22,-3.58],
[x+1.21,y+0.22,3.58],[x-1.21,y+0.22,3.58]
];
const upper=[
[x-0.81,y+1.94,-3.10],[x+0.81,y+1.94,-3.10],
[x+0.81,y+1.94,3.10],[x-0.81,y+1.94,3.10]
];
prism(C.cream,lower,upper,false);
if (!low) {
for (const s of [-1,1]) {
const z=s*3.61;
quad(C.orange,
[x-1.18,y+0.24,z],[x+1.18,y+0.24,z],
[x+0.83,y+1.89,s*3.13],[x-0.83,y+1.89,s*3.13],
[0,0,s]);
}
rectY(C.yellow,y+1.968,x-0.73,x+0.73,-2.98,2.98);
}
}
if (is('cop')) {
const y=roofY+0.15;
const x=-0.41;
box(C.ink,x-1.20,x+1.20,y,y+0.41,-6.33,6.33,true);
if (low) {
box(RED,x-1.07,x+1.07,y+0.41,y+1.66,-6.04,-0.29,true);
box(BLUE,x-1.07,x+1.07,y+0.41,y+1.66,0.29,6.04,true);
} else {
chamferBox(RED,x-1.11,x+1.11,y+0.41,y+1.73,
-6.11,-0.35,0.38,0.11,false);
chamferBox(BLUE,x-1.11,x+1.11,y+0.41,y+1.73,
0.35,6.11,0.38,0.11,false);
box(C.chrome,x-0.99,x+0.99,y+0.42,y+1.58,-0.32,0.32,true);
}
}
if (is('wagon') && !low) {
for (const s of [-1,1]) {
const z=s*(W-3.73);
box(C.chrome,rb+1.48,rf-1.36,
roofY+0.42,roofY+0.74,z-0.17,z+0.17,false);
for (const x of [rb+1.73,rf-1.63]) {
box(C.ink,x-0.24,x+0.24,roofY+0.06,roofY+0.55,
z-0.23,z+0.23,true);
}
}
for (const x of [rb+5.0,rf-4.55]) {
box(C.steel,x-0.13,x+0.13,roofY+0.40,roofY+0.65,
-W+3.73,W-3.73,true);
}
}
if (is('armored')) {
const x=-5.4;
const y=roofY+0.14;
if (low) {
box(C.shadow,x-3.1,x+3.1,y,y+0.66,-3.1,3.1,true);
} else {
cylinderY(C.shadow,x,y,y+0.55,0,3.30,3.14,10,false);
cylinderY(C.steel,x,y+0.55,y+0.73,0,2.76,2.66,10,false);
box(C.ink,x-0.19,x+0.19,y+0.73,y+1.04,-1.16,1.16,true);
}
}
}
function deckAccessories() {
if (is('caddy')) {
for (const s of [-1,1]) {
const inner=s*(bodyW-1.38);
const outer=s*(bodyW-0.23);
const l=x0+0.29;
const r=cb+0.53;
const bottom=deckY(l)-0.13;
const p=[
[l,bottom,inner],[r,H-0.06,inner],
[r,H+0.09,inner],[l,H+1.42,inner]
];
const q=p.map(v=>[v[0],v[1],outer]);
face(PAINT,p,[0,0,-s]);
face(PAINT,q,[0,0,s]);
quad(C.chrome,p[3],p[2],q[2],q[3],Y);
quad(TAIL,p[0],q[0],q[3],p[3],NX);
}
if (!low) {
const y=H+0.066;
rectY(C.chrome,y,cf+0.35,a1-0.24,-0.11,0.11);
}
}
if (is('gt')) {
const x=-18.05;
const y=deckY(x);
const width=W-1.02;
const top=y+2.95;
for (const s of [-1,1]) {
const z=s*(width-0.56);
const dz=0.38;
const a=[x-0.58,y,z-dz];
const b=[x+1.29,y,z-dz];
const d=[x+0.32,top,z-dz];
const e=[x-1.49,top,z-dz];
const f=[x-0.58,y,z+dz];
const g=[x+1.29,y,z+dz];
const h=[x+0.32,top,z+dz];
const j=[x-1.49,top,z+dz];
quad(PAINT,a,b,d,e,NZ);
quad(PAINT,f,g,h,j,Z);
quad(PAINT,a,e,j,f,NX);
quad(PAINT,b,g,h,d,X);
}
if (low) {
box(PAINT,x-1.59,x+0.54,top-0.16,top+0.38,
-width,width,true);
} else {
chamferBox(PAINT,x-1.69,x+0.67,top-0.21,top+0.41,
-width,width,0.35,0.06,true);
rectX(C.ink,x-1.711,top-0.10,top+0.13,
-width+0.67,width-0.67,-1);
}
}
if (is('pony')) {
const x=-19.02;
const y=deckY(x)+0.04;
const w=W-1.35;
const lower=[
[x-0.84,y,-w],[x+0.89,y,-w],
[x+0.89,y,w],[x-0.84,y,w]
];
const upper=[
[x-0.98,y+0.92,-w+0.2],[x+0.49,y+0.75,-w+0.2],
[x+0.49,y+0.75,w-0.2],[x-0.98,y+0.92,w-0.2]
];
prism(C.ink,lower,upper,false);
if (!low) {
const bx=cf+1.01;
const fx=a1-1.03;
for (const s of [-1,1]) {
const z=s*3.47;
quad(C.rubber,
[bx,deckY(bx)+0.052,z-0.48],
[fx,deckY(fx)+0.052,z-0.48],
[fx,deckY(fx)+0.052,z+0.48],
[bx,deckY(bx)+0.052,z+0.48],Y);
}
}
}
if (is('exotic')) {
const left=a0+0.2;
const right=cb-0.15;
const n=low ? 3 : 6;
for (let j=0;j<n;j++) {
const x=mix(left,right,(j+0.45)/n);
const d=(right-left)*0.55/n;
const w=W-2.14;
quad(C.ink,
[x,deckY(x)+0.067,-w],
[x+d,deckY(x+d)+0.067,-w],
[x+d,deckY(x+d)+0.067,w],
[x,deckY(x)+0.067,w],Y);
}
}
if (!low && !tall && !sport && !is('wagon') && !is('hatch')) {
const b=cf+0.15;
const f=a1-0.36;
if (f>b+1.2) {
const w=bodyW*0.62;
quad(PAINT,
[b,deckY(b)+0.095,-w],
[f,deckY(f)+0.095,-w*0.83],
[f,deckY(f)+0.095,w*0.83],
[b,deckY(b)+0.095,w],Y);
for (const s of [-1,1]) {
quad(PAINT,
[b,deckY(b)+0.095,s*w],
[f,deckY(f)+0.095,s*w*0.83],
[f,deckY(f)+0.018,s*(w*0.83+0.51)],
[b,deckY(b)+0.018,s*(w+0.51)],
[0,1,s]);
}
}
}
if (!low && !pickup && !van && !is('truck')) {
const count=sport || is('caddy') ? 2 : 1;
for (let i=0;i<count;i++) {
const s=i===0 ? -1 : 1;
const z=s*W*0.61;
const y=sill+0.04;
const x=-L*0.5+0.135;
discX(C.chrome,x,y,z,0.47,0.65,-1,8);
discX(C.black,x-0.028,y,z,0.32,0.49,-1,8);
}
}
}
function cargoBox() {
const left=x0+0.21;
const right=cb-0.64;
const bottom=H-0.20;
const top=28.15;
const w=W-0.11;
if (low) {
box(C.cream,left,right,bottom,top,-w,w,true);
} else {
chamferBox(C.cream,left,right,bottom,top-0.55,
-w,w,0.48,0,false);
chamferBox(C.steel,left-0.035,right+0.035,top-0.55,top,
-w-0.035,w+0.035,0.53,0.15,false);
}
for (const s of [-1,1]) {
const z=s*(w+0.033);
rectZ(PAINT,z,left+0.53,right-0.53,bottom+2.25,bottom+5.21,s);
if (!low) {
rectZ(C.orange,z,left+0.53,right-0.53,
bottom+5.47,bottom+6.26,s);
rectZ(C.steel,z,left+0.48,right-0.48,bottom+0.18,bottom+0.72,s);
rectZ(C.steel,z,left+0.49,left+1.13,bottom+0.73,top-0.62,s);
rectZ(C.steel,z,right-1.13,right-0.49,bottom+0.73,top-0.62,s);
const x=right-5.1;
quad(C.orange,
[x-3.8,bottom+5.47,z],[x-1.6,bottom+5.47,z],
[x+2.4,bottom+10.1,z],[x+0.3,bottom+10.1,z],
[0,0,s]);
}
}
const x=left-0.04;
rectX(C.shadow,x,bottom+0.47,top-0.87,-w+0.88,w-0.88,-1);
rectX(C.steel,x-0.04,bottom+1.01,top-1.42,-w+1.47,w-1.47,-1);
if (!low) {
for (let i=1;i<=5;i++) {
const y=mix(bottom+1.04,top-1.46,i/6);
rectX(C.shadow,x-0.07,y-0.085,y+0.085,-w+1.51,w-1.51,-1);
}
rectX(C.ink,x-0.09,bottom+1.77,bottom+2.28,-2.15,2.15,-1);
for (const s of [-1,1]) {
const z=s*(w-0.91);
rectX(SIGNAL,x-0.09,top-1.14,top-0.65,
z-0.37,z+0.37,-1);
}
}
}
function wreckDetails() {
if (!wreck || low || is('float')) return;
const l=cf+0.26;
const r=a1-0.16;
if (r>l+1.35) {
const w=bodyW*0.73;
const p=[
[l,deckY(l)+0.14,-w*0.72],
[r,deckY(r)+0.14,-w],
[r,deckY(r)+0.14,w*0.37],
[mix(l,r,0.57),deckY(mix(l,r,0.57))+0.15,w*0.74]
];
face(C.soot,p,Y);
const k=mix(l,r,0.65);
face(C.black,[
[k,deckY(k)+0.19,-w*0.44],
[r,deckY(r)+0.19,-w*0.73],
[r,deckY(r)+0.19,w*0.18]
],Y);
}
if (!is('truck')) {
const x=mix(rb,rf,0.53);
const w=W*0.45;
face(C.soot,[
[rb+0.86,roofY+0.18,-w],
[x,roofY+0.22,-w*0.64],
[rf-0.91,roofY+0.18,w*0.72],
[x-1.42,roofY+0.22,w]
],Y);
}
}
// Parade float silhouette, with a stepped deck, paper rosettes,
// scalloped skirts, a ribbon bow and three curling jester points.
function paradeFloat() {
const w=W-0.08;
const rearX=-L*0.5+0.08;
const frontX=L*0.5-0.08;
if (low) {
box(PAINT,rearX,frontX,4.72,10.02,-w,w,true);
box(C.gold,rearX+0.16,frontX-0.16,10.02,11.08,
-w+0.12,w-0.12,true);
box(C.green,-34.1,30.4,11.08,15.07,-12.13,12.13,true);
box(C.violet,-23.7,20.1,15.07,19.62,-9.42,9.42,true);
} else {
chamferBox(PAINT,rearX,frontX,4.54,9.76,-w,w,2.04,0.19,false);
chamferBox(C.gold,rearX+0.1,frontX-0.1,9.76,10.99,
-w+0.07,w-0.07,1.95,0.13,false);
chamferBox(C.green,-34.6,30.8,10.99,14.62,
-12.56,12.56,1.47,0.31,false);
chamferBox(C.gold,-34.8,31.0,14.62,15.43,
-12.68,12.68,1.46,0.17,false);
chamferBox(C.violet,-24.1,20.6,15.43,19.21,
-9.68,9.68,1.34,0.41,false);
chamferBox(C.gold,-24.2,20.7,19.21,20.00,
-9.71,9.71,1.31,0.21,false);
for (const s of [-1,1]) {
const z=s*(W-0.025);
const count=13;
const dx=78/count;
for (let i=0;i<count;i++) {
const x=-39+i*dx;
const color=[C.gold,C.green,C.pink][i%3];
face(color,[
[x+0.12,9.69,z],[x+dx-0.12,9.69,z],
[x+dx-0.47,7.41,z],[x+dx*0.5,5.64,z],
[x+0.47,7.41,z]
],[0,0,s]);
face(C.cream,[
[x+dx*0.5,9.19,z+s*0.012],
[x+dx*0.73,8.37,z+s*0.012],
[x+dx*0.5,7.44,z+s*0.012],
[x+dx*0.27,8.37,z+s*0.012]
],[0,0,s]);
}
rectZ(C.purple,s*12.57,-32.72,28.93,11.53,12.30,s);
rectZ(C.cream,s*9.66,-22.4,18.92,16.25,16.84,s);
}
}
function flower(x,y,z,r,axis,s,c1,c2,centerColor) {
const n=low ? 6 : 8;
function p(angle,radius,depth) {
const a=Math.cos(angle)*radius;
const b=Math.sin(angle)*radius;
if (axis===0) return [x+s*depth,y+b,z+a];
if (axis===1) return [x+a,y+s*depth,z+b];
return [x+a,y+b,z+s*depth];
}
const hint=axis===0 ? [s,0,0] : axis===1 ? [0,s,0] : [0,0,s];
if (low) {
const center=p(0,0,0.16);
for (let i=0;i<n;i++) {
const a=i*TAU/n;
const b=(i+0.5)*TAU/n;
const d=(i+1)*TAU/n;
const q=p(a,r*0.49,0);
const t=p(b,r,0.17);
const k=p(d,r*0.49,0);
const color=i%2 ? c1 : c2;
face(color,[center,q,t],hint);
face(color,[center,t,k],hint);
}
const disk=[];
for (let i=0;i<6;i++) disk.push(p(i*TAU/6,r*0.30,0.29));
face(centerColor,disk,hint);
return;
}
for (let i=0;i<n;i++) {
const a=TAU*i/n;
const step=TAU/n;
const q=[
p(a-step*0.46,r*0.20,0.20),
p(a-step*0.48,r*0.63,0.15),
p(a-step*0.29,r*0.92,0.33),
p(a,r,0.42),
p(a+step*0.29,r*0.92,0.33),
p(a+step*0.48,r*0.63,0.15),
p(a+step*0.46,r*0.20,0.20)
];
const tip=p(a,r*0.57,0.72);
const primary=i%2 ? c1 : c2;
for (let j=0;j<q.length;j++) {
face(j===0 || j===1 ? c2 : primary,
[tip,q[j],q[(j+1)%q.length]],hint);
}
}
const lower=[],upper=[];
for (let i=0;i<10;i++) {
const a=i*TAU/10;
lower.push(p(a,r*0.315,0.47));
upper.push(p(a,r*0.252,0.94));
}
for (let i=0;i<10;i++) {
const j=(i+1)%10;
quad(C.gold,lower[i],lower[j],upper[j],upper[i],hint);
}
face(centerColor,upper,hint);
const star=[];
for (let i=0;i<10;i++) {
const a=i*TAU/10;
star.push(p(a,r*(i%2 ? 0.102 : 0.202),0.967));
}
const mid=p(0,0,0.971);
for (let i=0;i<10;i++) {
face(C.cream,[mid,star[i],star[(i+1)%10]],hint);
}
}
for (const s of [-1,1]) {
const z=s*(low ? 13.78 : 13.89);
flower(-25.2,14.25,z,5.2,2,s,C.pink,C.coral,C.gold);
flower(21.1,14.98,z,5.4,2,s,C.gold,C.orange,C.violet);
if (!low) {
flower(-2.8,16.95,z,6.13,2,s,C.mint,C.green,C.gold);
flower(8.8,13.98,z,3.6,2,s,C.pink,C.violet,C.cream);
flower(-14.56,13.72,z,3.6,2,s,C.gold,C.orange,C.purple);
}
}
flower(-40.91,10.47,0,6.10,0,-1,C.pink,C.coral,C.gold);
flower(40.91,10.47,0,6.10,0,1,C.gold,C.orange,C.violet);
if (!low) {
for (const s of [-1,1]) {
flower(-14.7,20.25,s*5.22,4.12,1,1,C.pink,C.coral,C.gold);
flower(-2.2,20.32,s*5.18,4.05,1,1,C.gold,C.orange,C.green);
}
}
const hatX=12.25;
const hatY=low ? 19.62 : 20.0;
cylinderY(C.purple,hatX,hatY,hatY+3.29,0,6.41,6.07,low ? 6 : 12,false);
cylinderY(C.gold,hatX,hatY+3.29,hatY+4.22,0,6.53,6.61,low ? 6 : 12,false);
function bell(center,r) {
const n=low ? 4 : 8;
const points=[];
for (let i=0;i<n;i++) {
const a=TAU*i/n;
points.push([
center[0]+r*Math.cos(a),
center[1],
center[2]+r*Math.sin(a)
]);
}
const top=[center[0],center[1]+r,center[2]];
const bottom=[center[0],center[1]-r,center[2]];
for (let i=0;i<n;i++) {
const j=(i+1)%n;
const a=(i+0.5)*TAU/n;
face(C.gold,[points[i],points[j],top],
[Math.cos(a),1,Math.sin(a)]);
face(C.orange,[points[i],points[j],bottom],
[Math.cos(a),-1,Math.sin(a)]);
}
}
function hatPoint(dx,dz,color,scale) {
const n=low ? 5 : 9;
const y=hatY+4.02;
const paths=low ? [
[hatX+dx*0.13,y,dz*0.13,3.76],
[hatX+dx*0.61,y+7.58*scale,dz*0.61,2.19],
[hatX+dx,y+5.30*scale,dz,0]
] : [
[hatX+dx*0.13,y,dz*0.13,3.87],
[hatX+dx*0.30,y+4.45*scale,dz*0.30,3.52],
[hatX+dx*0.56,y+7.63*scale,dz*0.56,2.68],
[hatX+dx*0.78,y+8.02*scale,dz*0.78,1.84],
[hatX+dx*0.94,y+6.93*scale,dz*0.94,0.99],
[hatX+dx,y+5.25*scale,dz,0]
];
const rings=[];
const dirLen=Math.sqrt(dx*dx+dz*dz);
const ux=dx/dirLen,uz=dz/dirLen;
for (let j=0;j<paths.length-1;j++) {
const k=paths[j];
const prev=paths[Math.max(0,j-1)];
const next=paths[j+1];
const horizontal=(next[0]-prev[0])*ux+(next[2]-prev[2])*uz;
const vertical=next[1]-prev[1];
const len=Math.sqrt(horizontal*horizontal+vertical*vertical)||1;
const v=vertical/len;
const h=horizontal/len;
const ring=[];
for (let i=0;i<n;i++) {
const a=i*TAU/n;
const b=k[3]*Math.cos(a);
const d=k[3]*Math.sin(a);
ring.push([
k[0]-uz*b+ux*v*d,
k[1]-h*d,
k[2]+ux*b+uz*v*d
]);
}
rings.push(ring);
}
const g=smooth();
for (let j=0;j<rings.length-1;j++) {
const a=rings[j],b=rings[j+1];
for (let i=0;i<n;i++) {
const k=(i+1)%n;
const hint=[
(a[i][0]+a[k][0])*0.5-paths[j][0],
(a[i][1]+a[k][1])*0.5-paths[j][1],
(a[i][2]+a[k][2])*0.5-paths[j][2]
];
quad(color,a[i],a[k],b[k],b[i],hint,g);
}
}
const tip=paths[paths.length-1].slice(0,3);
const last=rings[rings.length-1];
const center=paths[paths.length-2];
for (let i=0;i<n;i++) {
const k=(i+1)%n;
face(color,[last[i],last[k],tip],[
(last[i][0]+last[k][0])*0.5-center[0],
(last[i][1]+last[k][1])*0.5-center[1],
(last[i][2]+last[k][2])*0.5-center[2]
],g);
}
bell([tip[0],tip[1]-0.51,tip[2]],low ? 1.08 : 1.28);
}
hatPoint(2.1,-10.78,C.violet,0.97);
hatPoint(2.1,10.78,C.green,0.97);
hatPoint(13.2,0,C.coral,1.25);
if (!low) {
const x=hatX+6.29;
const y=hatY+1.94;
for (const s of [-1,1]) {
const pts=[
[x,y-0.42,s*0.35],
[x+1.30,y-2.47,s*5.68],
[x+1.96,y-1.84,s*7.37],
[x+1.96,y+1.83,s*7.37],
[x+1.30,y+2.46,s*5.68],
[x,y+0.42,s*0.35]
];
const center=[x+2.8,y,s*4.12];
for (let i=0;i<pts.length;i++) {
face(i%2 ? C.pink : C.coral,
[center,pts[i],pts[(i+1)%pts.length]],X);
}
face(C.coral,pts,NX);
quad(C.pink,
[x+0.25,y-0.35,s*0.45],[x+0.63,y-0.74,s*2.1],
[x+2.08,y-4.29,s*4.38],[x+1.41,y-3.75,s*1.45],
[1,0,s]);
}
chamferBox(C.gold,x+0.1,x+2.62,y-1.29,y+1.29,
-1.36,1.36,0.47,0.13,true);
for (let i=0;i<9;i++) {
const t=i*TAU/9;
const a=t-0.22,b=t+0.22;
const y0=hatY+0.15,y1=hatY+3.21;
face(i%2 ? C.green : C.pink,[
[hatX+6.45*Math.cos(t),y0,6.45*Math.sin(t)],
[hatX+6.39*Math.cos(a),(y0+y1)*0.5,6.39*Math.sin(a)],
[hatX+6.22*Math.cos(t),y1,6.22*Math.sin(t)],
[hatX+6.39*Math.cos(b),(y0+y1)*0.5,6.39*Math.sin(b)]
],[Math.cos(t),0,Math.sin(t)]);
}
}
for (const s of [-1,1]) {
const z=s*10.99;
rectX(HEAD,frontX+0.035,5.31,7.09,z-1.28,z+1.28,1);
rectX(TAIL,rearX-0.035,5.31,7.09,z-1.28,z+1.28,-1);
}
}
if (is('float')) {
paradeFloat();
} else {
body();
cabin();
sides();
bodyExtras();
if (!is('float')) topGraphics();
bumper(-1);
bumper(1);
rearEnd();
frontEnd();
roofAccessories();
deckAccessories();
if (is('truck')) cargoBox();
wreckDetails();
}
const result={
paint:finishBatch(batches.paint),
trim:finishBatch(batches.trim),
glow:finishBatch(batches.glow),
wheelNeg,
wheelPos,
wheelZ,
radius:R,
rear,
front
};
if (is('cop')) {
result.sirenR=finishBatch(batches.sirenR);
result.sirenB=finishBatch(batches.sirenB);
}
if (hasSwingDoor) {
result.doorNeg=buildDoor(-1,DOOR_LO,DOOR_HI);
result.doorPos=buildDoor(1,DOOR_LO,DOOR_HI);
if (hasRearDoor) {
result.doorNeg2=buildDoor(-1,REAR_DOOR_LO,REAR_DOOR_HI);
result.doorPos2=buildDoor(1,REAR_DOOR_LO,REAR_DOOR_HI);
}
}
return result;
}
function material(color) {
return new THREE.MeshLambertMaterial({
color:color,
vertexColors:true,
flatShading:false
});
}
function car(type,colorHex,opts) {
opts=opts||{};
type=String(type||'sedan').toLowerCase();
if (!Object.prototype.hasOwnProperty.call(SPECS,type)) {
type='sedan';
}
const low=!!opts.low;
const wreck=!!opts.wreck;
const key=type+'|'+Number(low)+'|'+Number(wreck);
let model=CACHE.get(key);
if (!model) {
model=build(type,low,wreck);
CACHE.set(key,model);
}
const spec=SPECS[type];
const group=new THREE.Group();
group.name=type;
const chosen=colorHex===undefined || colorHex===null
? spec[11] : colorHex;
const paintMaterial=material(chosen);
if (wreck) {
paintMaterial.color.lerp(new THREE.Color(0x382f2b),0.48);
paintMaterial.color.multiplyScalar(0.65);
}
const trimMaterial=material(0xffffff);
const wheelMaterial=material(0xffffff);
const glowMaterial=material(0xffffff);
function add(name,geometry,mat) {
const mesh=new THREE.Mesh(geometry,mat);
mesh.name=name;
group.add(mesh);
return mesh;
}
const paint=add('paint',model.paint,paintMaterial);
const trim=add('trim',model.trim,trimMaterial);
const wheelMeshes=[];
for (let i=0;i<4;i++) {
const side=i%2===0 ? -1 : 1;
const wheel=add(
'wheel'+i,
side<0 ? model.wheelNeg : model.wheelPos,
wheelMaterial
);
wheel.position.set(
i<2 ? model.front : model.rear,
model.radius,
side*model.wheelZ
);
// Local Z spins the tyre. Y steers the complete wheel.
wheel.rotation.order='YXZ';
wheel.userData.front=i<2;
wheel.userData.side=side;
wheel.userData.radius=model.radius;
wheelMeshes.push(wheel);
}
const glow=add('glow',model.glow,glowMaterial);
if (type==='cop') {
add('sirenR',model.sirenR,material(0xffffff));
add('sirenB',model.sirenB,material(0xffffff));
}
let triangles=0;
for (let i=0;i<group.children.length;i++) {
const g=group.children[i].geometry;
triangles+=(g.index ? g.index.count : g.attributes.position.count)/3;
}
group.userData.type=type;
group.userData.low=low;
group.userData.wreck=wreck;
group.userData.length=spec[0];
group.userData.width=spec[1];
group.userData.wheelRadius=model.radius;
group.userData.wheelbase=model.front-model.rear;
group.userData.frontAxle=model.front;
group.userData.rearAxle=model.rear;
group.userData.triangles=triangles;
group.userData.sharedGeometry=true;
if (model.doorNeg && model.doorPos) {
group.userData.doorNeg=model.doorNeg;
group.userData.doorPos=model.doorPos;
}
if (model.doorNeg2 && model.doorPos2) {
group.userData.doorNeg2=model.doorNeg2;
group.userData.doorPos2=model.doorPos2;
}
paint.castShadow=true;
trim.castShadow=true;
paint.receiveShadow=true;
trim.receiveShadow=true;
glow.castShadow=false;
for (let i=0;i<wheelMeshes.length;i++) {
wheelMeshes[i].castShadow=!low;
wheelMeshes[i].receiveShadow=true;
}
return group;
}
global.GPTCARS=Object.freeze({car,TYPES});
})(window);
/* Part 3: the original model kit (cars, props, fallbacks) */
/* models.js — stylised model factory for the 3D renderer (three.js r149, global THREE).
 * Exposes window.G3M. Conventions: 1 unit = 1 game px, Y up, origin on the ground at
 * the footprint centre, every model FACES +X (width along Z).
 * Geometry carries position / normal (auto-smoothed with a crease angle) / color / fx (gloss, emissive).
 * All geometries / materials are cached and shared; never dispose them. */
(function () {
  'use strict';
  var T = THREE;
  try { if (T.ColorManagement) T.ColorManagement.legacyMode = false; } catch (e) {}

  /* ------------------------------------------------------------------ caches */
  var GEO = {}, MAT = {}, BP = {};
  function low() { return !!(window.G && window.G.lowSpec); }
  function hexOf(c) { return (typeof c === 'number') ? (c & 0xffffff) : new T.Color(c == null ? '#888888' : c).getHex(); }
  function lam(c) { var h = hexOf(c), k = 'l' + h; return MAT[k] || (MAT[k] = new T.MeshLambertMaterial({ color: new T.Color().setHex(h), vertexColors: true })); }
  function paint(c) { return lam(c); }
  function basic(c) { var h = hexOf(c), k = 'b' + h; return MAT[k] || (MAT[k] = new T.MeshBasicMaterial({ color: new T.Color().setHex(h) })); }
  function vcMat() { return MAT.vc || (MAT.vc = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true })); }
  function vcGlow() { return MAT.vcg || (MAT.vcg = new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true })); }
  function geo(key, make) { return GEO[key] || (GEO[key] = make()); }
  function mixc(a, b, t) {
    var r = (a >> 16 & 255) + ((b >> 16 & 255) - (a >> 16 & 255)) * t, g = (a >> 8 & 255) + ((b >> 8 & 255) - (a >> 8 & 255)) * t, bl = (a & 255) + ((b & 255) - (a & 255)) * t;
    return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* --------------------------------------------------------- geometry builder
   * Collects coloured triangles and bakes them into ONE non-indexed BufferGeometry.
   * Normals are averaged across faces that meet at less than the crease angle, so
   * lofted surfaces shade smooth while boxes keep their edges. */
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _v = new T.Vector3(), _c = new T.Color();
  function B() { this.p = []; this.c = []; this.f = []; this.gl = 0; this.em = 0; }
  B.prototype.m = function (gl, em) { this.gl = gl || 0; this.em = em || 0; return this; };
  B.prototype.tri = function (c, a, b, d) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-10) return;            // drop degenerate triangles
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2]);
    if (typeof c === 'number') this.c.push(c, c, c); else this.c.push(c[0], c[1], c[2]);
    this.f.push(this.gl, this.em, this.gl, this.em, this.gl, this.em);
  };
  B.prototype.quad = function (c, a, b, d, e) {
    if (typeof c === 'number') { this.tri(c, a, b, d); this.tri(c, a, d, e); }
    else { this.tri([c[0], c[1], c[2]], a, b, d); this.tri([c[0], c[2], c[3]], a, d, e); }
  };
  B.prototype.hex = function (c, xb0, xb1, xt0, xt1, y0, y1, zb0, zb1, zt0, zt1, skip) {
    skip = skip || '';
    var b00 = [xb0, y0, zb0], b10 = [xb1, y0, zb0], b11 = [xb1, y0, zb1], b01 = [xb0, y0, zb1];
    var t00 = [xt0, y1, zt0], t10 = [xt1, y1, zt0], t11 = [xt1, y1, zt1], t01 = [xt0, y1, zt1];
    if (skip.indexOf('u') < 0) this.quad(c, t00, t01, t11, t10);
    if (skip.indexOf('d') < 0) this.quad(c, b00, b10, b11, b01);
    if (skip.indexOf('f') < 0) this.quad(c, b10, t10, t11, b11);
    if (skip.indexOf('b') < 0) this.quad(c, b00, b01, t01, t00);
    if (skip.indexOf('r') < 0) this.quad(c, b01, b11, t11, t01);
    if (skip.indexOf('l') < 0) this.quad(c, b00, t00, t10, b10);
    return this;
  };
  B.prototype.box = function (c, x0, x1, y0, y1, z0, z1, skip) { return this.hex(c, x0, x1, x0, x1, y0, y1, z0, z1, z0, z1, skip); };
  B.prototype.bz = function (c, x0, x1, y0, y1, hw, skip) { return this.hex(c, x0, x1, x0, x1, y0, y1, -hw, hw, -hw, hw, skip); };
  B.prototype.hz = function (c, xb0, xb1, xt0, xt1, y0, y1, hwb, hwt, skip) { return this.hex(c, xb0, xb1, xt0, xt1, y0, y1, -hwb, hwb, -hwt, hwt, skip); };
  B.prototype.pair = function (c, xb0, xb1, xt0, xt1, y0, y1, zb0, zb1, zt0, zt1, skip) {
    this.hex(c, xb0, xb1, xt0, xt1, y0, y1, zb0, zb1, zt0, zt1, skip);
    return this.hex(c, xb0, xb1, xt0, xt1, y0, y1, -zb1, -zb0, -zt1, -zt0, skip);
  };
  /* flat rectangles: plane x = const facing dir, plane z = const facing dir, plane y = const facing up */
  B.prototype.rx = function (c, x, y0, y1, z0, z1, dir) {
    if (dir > 0) this.quad(c, [x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]); else this.quad(c, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]);
    return this;
  };
  B.prototype.rz = function (c, z, x0, x1, y0, y1, dir) {
    if (dir > 0) this.quad(c, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); else this.quad(c, [x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]);
    return this;
  };
  B.prototype.rzz = function (c, z, x0, x1, y0, y1) { this.rz(c, z, x0, x1, y0, y1, 1); return this.rz(c, -z, x0, x1, y0, y1, -1); };
  B.prototype.ry = function (c, y, x0, x1, z0, z1) { this.quad(c, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]); return this; };
  /* add any THREE geometry, transformed (position, euler rotation, scale) */
  B.prototype.add = function (c, g, px, py, pz, rx, ry, rz, sx, sy, sz) {
    _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); _p.set(px || 0, py || 0, pz || 0);
    _s.set(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz);
    _m.compose(_p, _q, _s);
    var ng = g.index ? g.toNonIndexed() : g, a = ng.attributes.position, pts = [], i;
    for (i = 0; i < a.count; i++) { _v.fromBufferAttribute(a, i).applyMatrix4(_m); pts.push([_v.x, _v.y, _v.z]); }
    for (i = 0; i < pts.length; i += 3) this.tri(c, pts[i], pts[i + 1], pts[i + 2]);
    if (ng !== g) ng.dispose();
    g.dispose();
    return this;
  };
  /* skin: quads between consecutive rings of points. cols: int | fn(ring, point) | per-ring array.
   * Faces are oriented away from the centroid of all points (flip reverses). skip(i, j) drops a quad. */
  B.prototype.skin = function (rings, cols, closed, flip, skip) {
    var n = rings[0].length, i, j, j2, cx = 0, cy = 0, cz = 0, cnt = 0, a, b, d, e, s = 0, self = this;
    for (i = 0; i < rings.length; i++) for (j = 0; j < n; j++) { cx += rings[i][j][0]; cy += rings[i][j][1]; cz += rings[i][j][2]; cnt++; }
    cx /= cnt; cy /= cnt; cz /= cnt;
    var col = typeof cols === 'function' ? cols : (typeof cols === 'number' ? function () { return cols; } : function (i, j) { var r = cols[i]; return typeof r === 'number' ? r : r[j]; });
    var m = closed ? n : n - 1;
    for (i = 0; i < rings.length - 1; i++) for (j = 0; j < m; j++) {
      j2 = (j + 1) % n; a = rings[i][j]; b = rings[i][j2]; d = rings[i + 1][j2];
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      s += (uy * vz - uz * vy) * ((a[0] + d[0]) / 2 - cx) + (uz * vx - ux * vz) * ((a[1] + d[1]) / 2 - cy) + (ux * vy - uy * vx) * ((a[2] + d[2]) / 2 - cz);
    }
    var f = (s < 0) !== !!flip;
    for (i = 0; i < rings.length - 1; i++) for (j = 0; j < m; j++) {
      if (skip && skip(i, j)) continue;
      j2 = (j + 1) % n; a = rings[i][j]; b = rings[i][j2]; d = rings[i + 1][j2]; e = rings[i + 1][j];
      var ca = col(i, j), cb = col(i, j2), cd = col(i + 1, j2), ce = col(i + 1, j);
      if (f) self.quad([ca, ce, cd, cb], a, e, d, b); else self.quad([ca, cb, cd, ce], a, b, d, e);
    }
    return this;
  };
  /* fan: polygon cap facing roughly along `out` */
  B.prototype.fan = function (c, pts, ctr, out, closed) {
    var n = pts.length, m = closed === false ? n - 1 : n, i, a, b;
    for (i = 0; i < m; i++) {
      a = pts[i]; b = pts[(i + 1) % n];
      var ux = a[0] - ctr[0], uy = a[1] - ctr[1], uz = a[2] - ctr[2], vx = b[0] - ctr[0], vy = b[1] - ctr[1], vz = b[2] - ctr[2];
      var d = (uy * vz - uz * vy) * out[0] + (uz * vx - ux * vz) * out[1] + (ux * vy - uy * vx) * out[2];
      if (d >= 0) this.tri(c, ctr, a, b); else this.tri(c, ctr, b, a);
    }
    return this;
  };
  /* tube: rings of `seg` points around the axis p0->p1. prof = [[t, r], ...] (t may leave 0..1, r may be 0 for a rounded cap).
   * ex / ez scale the section along the two perpendicular axes (for a vertical axis: ex = front-back, ez = left-right). */
  B.prototype.tube = function (c, p0, p1, prof, seg, ex, ez, a0, a1) {
    var dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, ax = dx / l, ay = dy / l, az = dz / l;
    var ux, uy, uz; if (Math.abs(ay) > .85) { ux = 1; uy = 0; uz = 0; } else { ux = 0; uy = 1; uz = 0; }
    var d = ux * ax + uy * ay + uz * az; ux -= ax * d; uy -= ay * d; uz -= az * d; d = Math.sqrt(ux * ux + uy * uy + uz * uz); ux /= d; uy /= d; uz /= d;
    var vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux; if (vz < 0 && Math.abs(ay) > .85) { vx = -vx; vy = -vy; vz = -vz; }
    ex = ex == null ? 1 : ex; ez = ez == null ? 1 : ez;
    var part = a0 != null, rings = [], i, j, n = part ? seg + 1 : seg;
    for (i = 0; i < prof.length; i++) {
      var t = prof[i][0], r = prof[i][1], ring = [], ox = p0[0] + dx * t, oy = p0[1] + dy * t, oz = p0[2] + dz * t;
      for (j = 0; j < n; j++) { var th = part ? a0 + (a1 - a0) * j / seg : j * 6.2831853 / seg, cs = Math.cos(th) * r * ex, sn = Math.sin(th) * r * ez; ring.push([ox + ux * cs + vx * sn, oy + uy * cs + vy * sn, oz + uz * cs + vz * sn]); }
      rings.push(ring);
    }
    var cols = c; if (typeof c !== 'number' && typeof c !== 'function') cols = function (i) { return c[i]; };
    return this.skin(rings, cols, !part);
  };
  /* ball: lat-long ellipsoid. c: int | fn(ring, point, y(-1..1), theta). shape(pt, sy, theta) may bend the point. */
  B.prototype.ball = function (c, cx, cy, cz, rx, ry, rz, seg, nr, shape, lat0, lat1) {
    var rings = [], i, j, ys = [], ths = []; lat0 = lat0 == null ? HP : lat0; lat1 = lat1 == null ? -HP : lat1;
    for (i = 0; i <= nr; i++) {
      var la = lat0 + (lat1 - lat0) * i / nr, cl = Math.cos(la), sl = Math.sin(la), ring = [];
      for (j = 0; j < seg; j++) { var th = j * 6.2831853 / seg, p = [cx + rx * cl * Math.cos(th), cy + ry * sl, cz + rz * cl * Math.sin(th)]; if (shape) shape(p, sl, th); ring.push(p); }
      rings.push(ring); ys.push(sl);
    }
    var col = typeof c === 'function' ? function (i, j) { return c(i, j, ys[i], j * 6.2831853 / seg); } : c;
    return this.skin(rings, col, true);
  };
  function charCol(c) {        // charred version of a colour
    var r = (c >> 16 & 255) / 255, g = (c >> 8 & 255) / 255, b = (c & 255) / 255, l = .3 * r + .59 * g + .11 * b;
    var v = .012 + l * .05; return [v * 1.06, v, v * .93];
  }
  B.prototype.build = function (wreck, crease) {
    var P = this.p, n = this.c.length, col = new Float32Array(n * 3), fx = new Float32Array(n * 2), nor = new Float32Array(n * 3), i, c, cc;
    for (i = 0; i < n; i++) {
      c = this.c[i];
      if (wreck) { cc = charCol(c); col[i * 3] = cc[0]; col[i * 3 + 1] = cc[1]; col[i * 3 + 2] = cc[2]; }
      else { _c.setHex(c); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; fx[i * 2] = this.f[i * 2]; fx[i * 2 + 1] = this.f[i * 2 + 1]; }
    }
    // face normals (unit) and areas, then crease-limited averaging
    var nt = n / 3, fn = new Float32Array(nt * 3), fa = new Float32Array(nt), t, k;
    for (t = 0; t < nt; t++) {
      k = t * 9; var ux = P[k + 3] - P[k], uy = P[k + 4] - P[k + 1], uz = P[k + 5] - P[k + 2], vx = P[k + 6] - P[k], vy = P[k + 7] - P[k + 1], vz = P[k + 8] - P[k + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      fn[t * 3] = nx / l; fn[t * 3 + 1] = ny / l; fn[t * 3 + 2] = nz / l; fa[t] = l;
    }
    var cosC = Math.cos((crease == null ? 44 : crease) * Math.PI / 180), map = new Map(), key, lst;
    for (i = 0; i < n; i++) { key = Math.round(P[i * 3] * 40) + '_' + Math.round(P[i * 3 + 1] * 40) + '_' + Math.round(P[i * 3 + 2] * 40); lst = map.get(key); if (!lst) map.set(key, lst = []); lst.push(i); }
    map.forEach(function (lst) {
      for (var a = 0; a < lst.length; a++) {
        var vi = lst[a], ti = (vi / 3) | 0, ax = fn[ti * 3], ay = fn[ti * 3 + 1], az = fn[ti * 3 + 2], sx = 0, sy = 0, sz = 0;
        for (var b = 0; b < lst.length; b++) { var tj = (lst[b] / 3) | 0, bx = fn[tj * 3], by = fn[tj * 3 + 1], bz = fn[tj * 3 + 2]; if (ax * bx + ay * by + az * bz >= cosC) { sx += bx * fa[tj]; sy += by * fa[tj]; sz += bz * fa[tj]; } }
        var l = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1; nor[vi * 3] = sx / l; nor[vi * 3 + 1] = sy / l; nor[vi * 3 + 2] = sz / l;
      }
    });
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3));
    g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setAttribute('fx', new T.BufferAttribute(fx, 2));
    g.computeBoundingSphere();
    return g;
  };
  /* square beam between two points in the X-Y plane at depth z (4 side faces, no end caps) */
  B.prototype.beam = function (c, x0, y0, x1, y1, z, th) {
    var dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l * th / 2, ny = dx / l * th / 2, h = th / 2;
    var a = [x0 + nx, y0 + ny, z - h], b = [x0 - nx, y0 - ny, z - h], d = [x0 - nx, y0 - ny, z + h], e = [x0 + nx, y0 + ny, z + h];
    var a2 = [x1 + nx, y1 + ny, z - h], b2 = [x1 - nx, y1 - ny, z - h], d2 = [x1 - nx, y1 - ny, z + h], e2 = [x1 + nx, y1 + ny, z + h];
    this.quad(c, e, d, d2, e2); this.quad(c, b, a, a2, b2); this.quad(c, a, e, e2, a2); this.quad(c, d, b, b2, d2);
    return this;
  };
  /* double-sided leaf blade: from point p, heading yaw a, pitched by t, returns its end point */
  B.prototype.blade = function (c, c2, p, a, t, len, w0, w1) {
    var ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(t), st = Math.sin(t);
    var q = [p[0] + ca * ct * len, p[1] + st * len, p[2] - sa * ct * len], sx = sa / 2, sz = ca / 2;
    var A = [p[0] - sx * w0, p[1], p[2] - sz * w0], Bq = [p[0] + sx * w0, p[1], p[2] + sz * w0];
    var C = [q[0] + sx * w1, q[1], q[2] + sz * w1], D = [q[0] - sx * w1, q[1], q[2] - sz * w1];
    this.quad(c, A, Bq, C, D); this.quad(c2, A, D, C, Bq);
    return q;
  };
  function cyl(rt, rb, h, seg, open) { return new T.CylinderGeometry(rt, rb, h, seg, 1, !!open); }
  var HP = Math.PI / 2;

  /* ----------------------------------------------------------------- palette */
  var GLASS = 0x17212b, GL_LO = 0x0c151a, GL_HI = 0x2a4450, CHROME = 0xd6dade, BLACK = 0x18181a, DARK = 0x2b2c30, WHITE = 0xf2efe6, CREAM = 0xe8dcae,
    RED = 0xb8262a, GOLD = 0xe6b532, PURPLE = 0x6b2d96, GREEN = 0x1f8f4e, OLIVE = 0x45592a, TYRE = 0x121213, HUB = 0xd5d6d8,
    HEADC = 0xfff3c4, TAILC = 0xe3221c, AMBER = 0xff9a1c, CHAR = 0x2e2b28, W = 0xffffff, SH = 0xcfcfcf;
  var G_PAINT = .5, G_GLASS = .75, G_CHROME = 2.4, G_TRIM = .25;

  /* ------------------------------------------------------------------ wheels */
  function wheelGeo(R, w, side, wreck, style) {
    var seg = low() ? 10 : 14, lite = low();
    return geo('wh' + R + '_' + w + '_' + side + (wreck ? 'w' : '') + seg + (style || ''), function () {
      var b = new B(), h = w / 2, wall = style === 'white' ? 0xdedbd0 : 0x1d1e20, sport = style === 'sport', face = sport ? 0x8f9398 : 0xb4b8bc, i, j;
      // lathe profile: [radius, z, colour, gloss]
      var pr = [[R * .93, -h, TYRE, 0], [R, -h + .5, TYRE, 0], [R, h - .6, TYRE, 0], [R * .92, h - .05, 0x1d1e20, 0], [R * .7, h + .08, wall, 0],
        [R * .66, h - .12, HUB, G_CHROME], [R * .56, h - .5, face, 1], [R * .24, h - .3, face, 1], [R * .2, h, HUB, G_CHROME], [0, h + .12, HUB, G_CHROME]];
      for (i = 0; i < pr.length - 1; i++) {
        var A = pr[i], C = pr[i + 1], r0 = [], r1 = [];
        for (j = 0; j < seg; j++) { var a = j * 6.2831853 / seg, cs = Math.cos(a), sn = Math.sin(a); r0.push([cs * A[0], sn * A[0], side * A[1]]); r1.push([cs * C[0], sn * C[0], side * C[1]]); }
        b.m(Math.min(A[3], C[3]) > 0 ? A[3] : 0, 0); b.skin([r0, r1], [A[2], C[2]], true);
      }
      if (!low()) { b.m(0, 0); var ns = sport ? 8 : 5, zz = side * (h - .36);
        for (i = 0; i < ns; i++) { var a0 = i * 6.2831853 / ns + .2, a1 = a0 + (sport ? .42 : .5), q = [[Math.cos(a0) * R * .3, Math.sin(a0) * R * .3, zz], [Math.cos(a1) * R * .3, Math.sin(a1) * R * .3, zz], [Math.cos(a1 + .05) * R * .52, Math.sin(a1 + .05) * R * .52, zz - side * .1], [Math.cos(a0 - .05) * R * .52, Math.sin(a0 - .05) * R * .52, zz - side * .1]];
          b.fan(0x0c0c0d, q, [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2, zz - side * .05], [0, 0, side]); } }
      return b.build(wreck, 50);
    });
  }
  function unitBox(skip) { return geo('ub' + skip, function () { return new B().box(W, -.5, .5, -.5, .5, -.5, .5, skip).build(); }); }

  /* ------------------------------------------------------------- car designs
   * Each design fills P (paint: tint colours multiplied by the body colour) and X (trim: absolute colours)
   * and returns the wheel layout. Bodies are lofted from cross-sections along the length:
   * tapered nose and tail in plan, rounded shoulders, tucked sills. */
  var TINT = [0x4a4a4a, 0xb0b0b0, 0xd8d8d8, 0xf4f4f4, W, W, W, W];
  function bodyProf(o, x) {
    var xr = o.xr, xf = o.xf, yt, tf = clamp((x - (xf - o.tlF)) / o.tlF, 0, 1), tr = clamp((xr + o.tlR - x) / o.tlR, 0, 1), t;
    if (x <= o.h0) { t = clamp((x - xr) / Math.max(.01, o.h0 - xr), 0, 1); yt = lerp(o.tail, o.belt, o.deckExp ? Math.pow(t, o.deckExp) : t * t * (3 - 2 * t)); }
    else if (x >= o.h1) { t = clamp((x - o.h1) / Math.max(.01, xf - o.h1), 0, 1); yt = lerp(o.belt, o.nose, Math.pow(t, o.hoodExp || 1.25)); }
    else yt = o.belt;
    yt -= o.ndF * tf * tf * tf + o.ndR * tr * tr * tr;
    return { hw: o.hw - o.tpF * tf * tf - o.tpR * tr * tr, yb: o.yb + o.liftF * tf * tf + o.liftR * tr * tr, yt: yt, crown: (o.crown == null ? .32 : o.crown) * (1 - .6 * Math.max(tf, tr)) };
  }
  function bodyRing(o, x, off) {
    var s = bodyProf(o, x), hw = s.hw, yb = s.yb, yt = s.yt, d = off || 0, sh = Math.min(o.sh || 1.25, (yt - yb) * .3);
    var q = [[hw - 1.7, yb - d], [hw - .5 + d * .7, yb + .9 - d * .7], [hw - .08 + d, yb + 2.3], [hw + d, yt - sh - .15], [hw - .3 + d * .8, yt - sh * .42 + d * .5], [hw - sh + d * .3, yt + d], [hw * .5, yt + s.crown * .72 + d], [0, yt + s.crown + d]];
    var r = [], i, A = o.arch;
    if (A) for (i = 0; i < A.wx.length; i++) { var dx = x - A.wx[i]; if (Math.abs(dx) < A.Ra) { var ya = Math.min(A.R + Math.sqrt(A.Ra * A.Ra - dx * dx), q[3][1] - .12); if (ya > q[2][1] - 1.4) { ya = Math.max(ya, yb - d);
      q[0] = [hw - 3.2, Math.max(q[0][1], ya)]; q[1] = [hw - .25 + d, Math.max(q[1][1], ya)]; q[2] = [hw - .02 + d, Math.max(q[2][1], ya + .12)]; } } }
    if (o.sweep84 && A) {
      var swell84 = 0;
      for (var k84 = 0; k84 < A.wx.length; k84++) {
        var u84 = (x - A.wx[k84]) / A.Ra;
        swell84 = Math.max(swell84, 1 - u84*u84);
      }
      q[3][1] += 0.30 * swell84;
      q[4][1] += 0.12 * swell84;
    }
    for (i = 0; i < 7; i++) r.push([x, q[i][1], -q[i][0]]);
    r.push([x, q[7][1], 0]);
    for (i = 6; i >= 0; i--) r.push([x, q[i][1], q[i][0]]);
    return r;
  }
  /* body shell. o: xr, xf, hw, yb, belt, nose, tail, h0, h1 (flat belt span), bed:[xa, xb] (open pickup bed) */
  function shell(P, X, o) {
    var d = { tlF: 4.5, tlR: 4, tpF: 1.5, tpR: 1.3, ndF: .5, ndR: .45, liftF: .8, liftR: .9, yb: 3.3 }, k;
    for (k in d) if (o[k] == null) o[k] = d[k];
    var xr = o.xr, xf = o.xf, xs = [xr, xr + .1 * o.tlR, xr + .4 * o.tlR, xr + o.tlR, o.h0, o.h1, xf - o.tlF, xf - .4 * o.tlF, xf - .1 * o.tlF, xf], i, rings = [];
    if (o.h1 < xf - o.tlF - 6) xs.push((o.h1 + xf - o.tlF) / 2);
    if (o.h0 > xr + o.tlR + 6) xs.push((o.h0 + xr + o.tlR) / 2);
    if (o.bed) xs.push(o.bed[0], o.bed[1]);
    if (o.arch) { var na = low() ? 4 : 6, ai, ak; for (ak = 0; ak < o.arch.wx.length; ak++) for (ai = 0; ai <= na; ai++) xs.push(o.arch.wx[ak] - Math.cos(Math.PI * ai / na) * o.arch.Ra * .999); }
    if (o.xs) xs = xs.concat(o.xs);
    xs.sort(function (a, b) { return a - b; });
    var ux = []; for (i = 0; i < xs.length; i++) if (xs[i] >= xr && xs[i] <= xf && (!ux.length || xs[i] - ux[ux.length - 1] > .35)) ux.push(xs[i]);
    ux[ux.length - 1] = xf;
    for (i = 0; i < ux.length; i++) rings.push(bodyRing(o, ux[i]));
    P.m(G_PAINT, 0);
    P.skin(rings, function (i, j) { return TINT[j <= 7 ? j : 14 - j]; }, false, false, o.bed ? function (i, j) { return j >= 5 && j <= 8 && ux[i] >= o.bed[0] - .01 && ux[i + 1] <= o.bed[1] + .01; } : null);
    var rf = rings[rings.length - 1], rr = rings[0], sf = bodyProf(o, xf), sr = bodyProf(o, xr);
    P.fan(0xe6e6e6, rf, [xf, (sf.yb + sf.yt) / 2, 0], [1, 0, 0]);
    P.fan(0xdcdcdc, rr, [xr, (sr.yb + sr.yt) / 2, 0], [-1, 0, 0]);
    X.m(0, 0); X.quad(0x0c0c0d, [xr + 1, o.yb + .25, -o.hw + 1.4], [xf - 1, o.yb + .25, -o.hw + 1.4], [xf - 1, o.yb + .25, o.hw - 1.4], [xr + 1, o.yb + .25, o.hw - 1.4]);
    if (o.bed) {                                             // open bed: rails, inner walls, floor
      var a = o.bed[0], b = o.bed[1], s = bodyProf(o, (a + b) / 2), zi = s.hw - (o.sh || 1.25) - .9, yt = s.yt, fl = o.yb + 3.4, sg;
      for (sg = -1; sg <= 1; sg += 2) {
        P.quad(W, [a, yt, sg * (s.hw - (o.sh || 1.25))], [b, yt, sg * (s.hw - (o.sh || 1.25))], [b, yt, sg * zi], [a, yt, sg * zi]);
        P.quad(W, [a, yt, sg * zi], [b, yt, sg * zi], [b, yt, sg * (s.hw - (o.sh || 1.25))], [a, yt, sg * (s.hw - (o.sh || 1.25))]);
        if (sg > 0) P.rz(0xa8a8a8, zi, a, b, fl, yt, -1); else P.rz(0xa8a8a8, -zi, a, b, fl, yt, 1);
      }
      P.rx(0xb0b0b0, a, fl, yt, -zi, zi, 1); P.rx(0xb0b0b0, b, fl, yt, -zi, zi, -1);
      P.ry(W, yt, a - 1.1, a, -zi, zi);
      X.m(.1, 0); X.ry(0x303136, fl, a, b, -zi, zi);
      for (i = 1; i < 6; i++) X.ry(0x26272b, fl + .04, a, b, -zi + i * zi / 3 - .12, -zi + i * zi / 3 + .12);
    }
    o._ux = ux;
    return o;
  }
  /* decal patch that hugs the body side between profile points ia..ib (0 = sill .. 7 = centreline), both sides */
  function patch(Bd, o, col, xa, xb, ia, ib, off, oneSide) {
    var n = Math.max(1, Math.round(Math.abs(xb - xa) / 9)), rings, i, s, j;
    for (s = 0; s < 2; s++) {
      if (oneSide != null && oneSide !== s) continue;
      rings = [];
      for (i = 0; i <= n; i++) { var r = bodyRing(o, lerp(xa, xb, i / n), off == null ? .07 : off), row = []; for (j = ia; j <= ib; j++) row.push(s ? r[14 - j] : r[j]); rings.push(row); }
      Bd.skin(rings, col, false, s === 1 ? false : false);
    }
  }
  /* wheel arch: the body ring is cut out (see bodyRing); this adds the dark well behind it and a thin lip */
  function arches(P, X, o, wx, R) {
    var Ra = o.arch.Ra, n = low() ? 4 : 6, s, i, k, x, a, pts, z;
    for (k = 0; k < wx.length; k++) for (s = -1; s <= 1; s += 2) {
      x = wx[k]; var hw = bodyProf(o, x).hw, yb = bodyProf(o, x).yb; z = (hw - 3.1) * s; pts = [];
      for (i = 0; i <= n; i++) { a = Math.PI * i / n; pts.push([x + Math.cos(a) * Ra, Math.max(yb, R + Math.sin(a) * Ra), z]); }
      X.m(0, 0); X.fan(0x070708, pts, [x, yb, z], [0, 0, s], false);
      var r0 = [], r1 = [];
      for (i = 0; i <= n; i++) { a = Math.PI * i / n; var cs = Math.cos(a), sn = Math.sin(a), xx = x + cs * Ra, yy = Math.max(yb + .1, R + sn * Ra), h2 = bodyProf(o, xx).hw; r0.push([xx, yy, s * (h2 + .02)]); r1.push([x + cs * (Ra + .5), Math.max(yb + .1, R + sn * (Ra + .5)), s * (h2 + .16)]); }
      P.m(G_PAINT, 0); P.skin([r0, r1], [0xd2d2d2, 0xf2f2f2], false, false);
      if (o.sweep84) {
        var lip84 = r1.map(function(p) {
          return [p[0], p[1], s * (bodyProf(o,p[0]).hw - 1.8)];
        });
        for (var j84 = 0; j84 < n; j84++) {
          var a84 = s > 0 ? j84 + 1 : j84;
          var b84 = s > 0 ? j84 : j84 + 1;
          P.quad(0xe6e6e6, r1[a84], r1[b84], lip84[b84], lip84[a84]);
        }
      }
    }
  }
  /* greenhouse: body-colour (or vinyl) shell with glass panels set proud of it.
   * c: g [rearBase, frontBase, rearRoof, frontRoof], y0, y1, hwb, hwr, win [[xa, xb], ...], RB/rc roof builder+colour */
  function cabin(P, X, c) {
    var g = c.g, y0 = c.y0 - .2, y1 = c.y1, yr = y1 - .85, hb = c.hwb, hr = c.hwr, RB = c.RB || P, rc = c.rc == null ? W : c.rc, s, i;
    var A = [[g[0], y0, -hb], [g[1], y0, -hb], [g[1], y0, hb], [g[0], y0, hb]], Bq = [[g[2], yr, -hr], [g[3], yr, -hr], [g[3], yr, hr], [g[2], yr, hr]];
    var C = [[g[2] + .9, y1, -hr + .95], [g[3] - .9, y1, -hr + .95], [g[3] - .9, y1, hr - .95], [g[2] + .9, y1, hr - .95]];
    RB.m(RB === P ? G_PAINT : .15, 0);
    RB.skin([A, Bq], rc, true);
    if (c.sweep84 && !low()) {
      var rim84 = function(ix, iz, y, cut) {
        var l = g[2]+ix, r = g[3]-ix, w = hr-iz, a = 1.55;
        return [
          [l,y,-w+a], [l+cut,y,-w+cut], [l+a,y,-w],
          [r-a,y,-w], [r-cut,y,-w+cut], [r,y,-w+a],
          [r,y,w-a], [r-cut,y,w-cut], [r-a,y,w],
          [l+a,y,w], [l+cut,y,w-cut], [l,y,w-a]
        ];
      };
      var rim0 = rim84(0,0,yr,0);
      var rim1 = rim84(.26,.28,yr+.54,.29);
      var rim2 = rim84(.90,.95,y1,.45);
      RB.skin([rim0,rim1,rim2],rc,true);
      RB.fan(rc,rim2,[(g[2]+g[3])/2,y1+.22,0],[0,1,0]);
    } else {
      RB.skin([Bq,C],rc,true);
      RB.fan(rc,C,[(g[2]+g[3])/2,y1+.22,0],[0,1,0]);
    }
    X.m(G_GLASS, 0);
    var gq = function (a, b, d, e, n) { var k, cc = [0, 0, 0]; for (k = 0; k < 3; k++) cc[k] = (a[k] + b[k] + d[k] + e[k]) / 4; var ex = function (p) { return [cc[0] + (p[0] - cc[0]) * 1.06 + n[0] * .5, cc[1] + (p[1] - cc[1]) * 1.09 + n[1] * .5, cc[2] + (p[2] - cc[2]) * 1.05 + n[2] * .5]; }; X.m(.1, 0); X.quad(0x0b0b0c, ex(a), ex(b), ex(d), ex(e)); X.m(G_GLASS, 0); X.quad([GL_LO, GL_LO, GL_HI, GL_HI], [a[0] + n[0], a[1] + n[1], a[2] + n[2]], [b[0] + n[0], b[1] + n[1], b[2] + n[2]], [d[0] + n[0], d[1] + n[1], d[2] + n[2]], [e[0] + n[0], e[1] + n[1], e[2] + n[2]]); };
    var bil = function (pa, pb, pc, pd, u, v) { var o = []; for (var k = 0; k < 3; k++) o.push(lerp(lerp(pa[k], pb[k], u), lerp(pd[k], pc[k], u), v)); return o; };
    var nrm = function (a, b, d) { var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1; return [n[0] / l * .1, n[1] / l * .1, n[2] / l * .1]; };
    var mu = .75 / (2 * hb), n;
    if (c.front !== false) { n = nrm(A[2], A[1], Bq[1]); if (n[0] < 0) n = [-n[0], -n[1], -n[2]]; gq(bil(A[2], A[1], Bq[1], Bq[2], mu, .07), bil(A[2], A[1], Bq[1], Bq[2], 1 - mu, .07), bil(A[2], A[1], Bq[1], Bq[2], 1 - mu, .94), bil(A[2], A[1], Bq[1], Bq[2], mu, .94), n); }
    if (c.rear !== false) { n = nrm(A[0], A[3], Bq[3]); if (n[0] > 0) n = [-n[0], -n[1], -n[2]]; var rv0 = c.rearV0 == null ? .1 : c.rearV0; gq(bil(A[0], A[3], Bq[3], Bq[0], mu, rv0), bil(A[0], A[3], Bq[3], Bq[0], 1 - mu, rv0), bil(A[0], A[3], Bq[3], Bq[0], 1 - mu, .93), bil(A[0], A[3], Bq[3], Bq[0], mu, .93), n); }
    var win = c.win || [], v0 = c.v0 == null ? .1 : c.v0, v1 = c.v1 == null ? .9 : c.v1, mg = c.mg == null ? .8 : c.mg;
    var ya = lerp(y0, yr, v0), yb = lerp(y0, yr, v1), za = lerp(hb, hr, v0) + .1, zb = lerp(hb, hr, v1) + .1;
    var fa = lerp(g[1], g[3], v0) - mg, fb = lerp(g[1], g[3], v1) - mg, ra = lerp(g[0], g[2], v0) + mg, rb = lerp(g[0], g[2], v1) + mg;
    for (i = 0; i < win.length; i++) {
      var bl = Math.max(win[i][0], ra), br = Math.min(win[i][1], fa), tl = Math.max(win[i][0], rb), tr = Math.min(win[i][1], fb);
      if (br - bl < .3) continue; if (tr < tl) tr = tl = (tr + tl) / 2;
      for (s = -1; s <= 1; s += 2) {
        X.m(.1, 0);
        var pitch84 = c.sweep84 ? .22*(hb-hr)/(yr-y0) : 0;
        var lowZ84 = za-.05+pitch84;
        var highZ84 = zb-.05-pitch84;
        if (s > 0) {
          X.quad(0x0b0b0c,
            [bl-.22,ya-.22,lowZ84], [br+.22,ya-.22,lowZ84],
            [tr+.22,yb+.22,highZ84], [tl-.22,yb+.22,highZ84]);
        } else {
          X.quad(0x0b0b0c,
            [br+.22,ya-.22,-lowZ84], [bl-.22,ya-.22,-lowZ84],
            [tl-.22,yb+.22,-highZ84], [tr+.22,yb+.22,-highZ84]);
        }
        X.m(G_GLASS, 0);
        if (s > 0) X.quad([GL_LO, GL_LO, GL_HI, GL_HI], [bl, ya, za], [br, ya, za], [tr, yb, zb], [tl, yb, zb]);
        else X.quad([GL_LO, GL_LO, GL_HI, GL_HI], [br, ya, -za], [bl, ya, -za], [tl, yb, -zb], [tr, yb, -zb]);
      }
    }
    if (c.belt !== false) { X.m(G_CHROME, 0); var yc = lerp(y0, yr, v0 - .045), zc = lerp(hb, hr, v0 - .045) + .12; X.rzz(c.beltC || CHROME, zc, Math.max(ra - .3, g[0]), fa + .3, yc - .16, yc + .16); }
    if (c.mirror !== false) { P.m(G_PAINT, 0); P.pair(W, g[1] - 1.5, g[1] - .5, g[1] - 1.4, g[1] - .6, c.y0 + .5, c.y0 + 1.5, hb + .2, hb + 1.5, hb + .3, hb + 1.4); X.m(G_GLASS, 0); X.rx(GL_HI, g[1] - 1.52, c.y0 + .65, c.y0 + 1.4, hb + .35, hb + 1.4, -1); X.rx(GL_HI, g[1] - 1.52, c.y0 + .65, c.y0 + 1.4, -hb - 1.4, -hb - .35, -1); }
  }
  /* curved bumper bar across the car */
  function bumper(Bd, col, x, dir, y0, y1, hw, depth, wrap, gloss) {
    var zs = [-hw - .3, -hw - .3, -hw + 1.6, 0, hw - 1.6, hw + .3, hw + .3], xo = [-(wrap || 2.6), -.55, -.12, 0, -.12, -.55, -(wrap || 2.6)], rings = [], i, d = depth || 1;
    for (i = 0; i < zs.length; i++) { var xb = x + dir * (xo[i] - (i === 0 || i === 6 ? 0 : 0)), xo2 = x + dir * (xo[i] + d); if (i === 0 || i === 6) { xb = x + dir * xo[i]; xo2 = xb; }
      var zi = (i === 0 || i === 6) ? zs[i] : zs[i], zo = zs[i];
      rings.push([[i === 0 || i === 6 ? xb : x + dir * (xo[i] - .3), y0, zi], [xo2, y0 + .35, zo], [xo2, y1 - .35, zo], [i === 0 || i === 6 ? xb : x + dir * (xo[i] - .3), y1, zi]]); }
    Bd.m(gloss == null ? G_CHROME : gloss, 0); Bd.skin(rings, col, false);
    Bd.fan(col, rings[0], [rings[0][0][0], (y0 + y1) / 2, rings[0][0][2]], [0, 0, -1]);
  }
  /* lamps on a face x = const: list of [zCentre, yCentre, width, height]; mirrored. em = emissive level */
  function lamps(X, x, dir, list, col, em, bezel) {
    for (var i = 0; i < list.length; i++) { var l = list[i], z0 = l[0] - l[2] / 2, z1 = l[0] + l[2] / 2, y0 = l[1] - l[3] / 2, y1 = l[1] + l[3] / 2, s;
      for (s = -1; s <= 1; s += 2) { var a = s > 0 ? z0 : -z1, b = s > 0 ? z1 : -z0;
        if (bezel !== false) { X.m(bezel === 'dark' ? .2 : G_CHROME, 0); X.rx(bezel === 'dark' ? 0x111113 : CHROME, x + dir * .05, y0 - .22, y1 + .22, a - .22, b + .22, dir); }
        X.m(.8, em); X.rx(col, x + dir * .1, y0, y1, a, b, dir); if (l[0] === 0) break; } }
    X.m(0, 0);
  }
  function grille(X, x, y0, y1, hwg, bars, col, frame) {
    X.m(.2, 0); X.rx(col == null ? 0x0e0e10 : col, x + .06, y0, y1, -hwg, hwg, 1);
    X.m(G_CHROME, 0); var i;
    if (frame !== false) { X.rx(CHROME, x + .09, y1 - .18, y1 + .08, -hwg - .1, hwg + .1, 1); X.rx(CHROME, x + .09, y0 - .08, y0 + .18, -hwg - .1, hwg + .1, 1); }
    for (i = 1; i <= (bars || 0); i++) { var y = lerp(y0, y1, i / (bars + 1)); X.rx(frame === false ? 0x2c2d31 : 0xa9adb2, x + .09, y - .09, y + .09, -hwg, hwg, 1); }
    X.m(0, 0);
  }
  function plate(X, x, dir, y) { X.m(.3, 0); X.rx(0xe9e6d8, x + dir * .12, y - .75, y + .75, -1.7, 1.7, dir); X.rx(0x2a4a7a, x + dir * .14, y - .3, y + .3, -1.2, 1.2, dir); X.m(0, 0); }
  /* door shut-lines and handles on the body side */
  function doors(X, o, xs, handles) {
    var i; X.m(0, 0);
    for (i = 0; i < xs.length; i++) patch(X, o, 0x101012, xs[i] - .09, xs[i] + .09, 1, 4, .06);
    X.m(G_CHROME, 0);
    for (i = 0; i < (handles || []).length; i++) { var s = bodyProf(o, handles[i]); X.rzz(CHROME, s.hw + .1, handles[i] - .9, handles[i] + .9, s.yt - 2.2, s.yt - 1.75); }
    X.m(0, 0);
  }
  function sideStrip(X, o, col, x0, x1, gloss) { X.m(gloss == null ? G_TRIM : gloss, 0); patch(X, o, col, x0, x1, 2, 3, .1); X.m(0, 0); }
  function rubStrip(X, o, col, x0, x1, y, h, gloss) { var s = bodyProf(o, (x0 + x1) / 2); X.m(gloss == null ? G_TRIM : gloss, 0); X.rzz(col, s.hw + .12, x0, x1, y, y + (h || .5)); X.m(0, 0); }
  function wz(o, x, ww) { return bodyProf(o, x).hw - .12 - ww / 2; }
  function finish(o, R, ww, wx, extra) {
    var r = { R: R, ww: ww, wx: wx, wzs: [wz(o, wx[0], ww), wz(o, wx[1], ww)] }, k;
    if (extra) for (k in extra) r[k] = extra[k];
    return r;
  }
  /* a generic passenger car from a spec */
  function auto(P, X, s) {
    var L = s.L, o = { xr: -L / 2 + 1, xf: L / 2 - 1, hw: s.hw, belt: s.belt, nose: s.nose, tail: s.tail, h0: s.g[0] - (s.deckGap == null ? .5 : s.deckGap), h1: s.g[1] + (s.cowl == null ? .6 : s.cowl) }, k;
    for (k in s.o || {}) o[k] = s.o[k];
    if (s.yb != null) o.yb = s.yb;
    var R = s.R || 4.1, ww = s.ww || 3.6;
    o.arch = { wx: s.wx, R: R, Ra: R + .75 };
    shell(P, X, o);
    arches(P, X, o, s.wx, R);
    cabin(P, X, { sweep84: o.sweep84, g: s.g, y0: s.belt, y1: s.top, hwb: s.hw - (s.inset == null ? 1.35 : s.inset), hwr: s.hw - (s.inset == null ? 1.35 : s.inset) - (s.tumble == null ? 1.5 : s.tumble), win: s.win, RB: s.vinyl ? X : P, rc: s.vinyl ? s.vinyl : W, rearV0: s.rearV0, front: s.front, rear: s.rear, v1: s.v1, mg: s.mg, beltC: s.beltC });
    return o;
  }
  var CARS = {};
  function sedanBase(P, X, opt) {
    opt = opt || {};
    var sweep84 = !!opt.sweep84;
    var o = auto(P, X, {
      L: 46, hw: 10, belt: 9.9, nose: 9.3, tail: 9.6, top: 15.3,
      g: sweep84 ? [-13, 9.3, -8.55, 3.8] : [-13, 9.3, -9.2, 4.4],
      tumble: sweep84 ? 2.05 : 1.5,
      win: [[-12, -2.2], [-.9, 9]],
      wx: [14, -14],
      o: sweep84
        ? { hoodExp: 1.6, tlF: 7.25, tlR: 6.75, sweep84: true }
        : { hoodExp: 1.6 }
    });
    var xf = o.xf, xr = o.xr;
    bumper(X, opt.bump || CHROME, xf, 1, 3.7, 5.7, 9.6, 1, 2.8, opt.bump ? .3 : null); bumper(X, opt.bump || CHROME, xr, -1, 3.7, 5.7, 9.6, 1, 2.8, opt.bump ? .3 : null);
    grille(X, xf, 6.3, 8.5, 4.6, 3);
    lamps(X, xf, 1, [[7, 7.4, 3.6, 2]], HEADC, 1); lamps(X, xf + .05, 1, [[9.3 - .6, 4.7, 1.4, .8]], AMBER, .5, false);
    lamps(X, xr, -1, [[6.6, 7.6, 4.6, 1.9]], TAILC, .55, 'dark'); lamps(X, xr - .03, -1, [[3.6, 7.6, 1.2, 1.5]], 0xf4f0e0, .15, false);
    plate(X, xr, -1, 5.9); plate(X, xf + 1, 1, 4.7);
    doors(X, o, [-12.2, -1.6, 9.2], [-3.6, 7]);
    rubStrip(X, o, opt.strip || BLACK, xr + 3, xf - 3, 6.5, .5, opt.strip ? G_CHROME : .2);
    return finish(o, 4.1, 3.6, [14, -14]);
  }
  CARS.sedan = function (P, X) {
    return sedanBase(P, X, { sweep84: true });
  };
  CARS.taxi = function (P, X) {
    var r = sedanBase(P, X, { sweep84: true }), i, row;
    X.m(.4, .55); X.bz(0xfff0a0, -3.4, -.8, 16.1, 18, 3, 'd'); X.m(.2, 0); X.bz(BLACK, -3.6, -.6, 16, 16.45, 3.3, 'ud');
    X.m(.2, 0); X.rzz(WHITE, 10.14, -9, 9, 7.1, 9.1);
    for (row = 0; row < 2; row++) for (i = 0; i < 9; i++) if ((i + row) % 2 === 0) X.rzz(BLACK, 10.2, -9 + i * 2, -7 + i * 2, 7.1 + row, 8.1 + row);
    X.m(0, 0);
    return r;
  };
  CARS.cop = function (P, X) {
    var r = sedanBase(P, X, { bump: 0x2a2b2e, sweep84: true });
    var o = { xr: -22, xf: 22, hw: 10, belt: 9.9, nose: 9.3, tail: 9.6, h0: -13.5, h1: 9.9, hoodExp: 1.6, tlF: 7.25, tlR: 6.75, sweep84: true, arch: { wx: [14, -14], R: 4.1, Ra: 4.85 } }; shell(new B(), new B(), o);
    X.m(G_PAINT, 0); patch(X, o, WHITE, -12.1, 9.1, 1, 4, .05);
    X.m(.3, 0); X.rzz(0x2a4fa8, 10.16, -11, 8, 6.9, 7.5); X.rzz(0xd9a520, 10.16, -4.2, -1.4, 7.9, 8.9);
    X.m(.3, 0); X.bz(0x1b1c1f, -3.3, -.7, 15.9, 16.5, 7, 'd'); X.m(1.2, 0); X.bz(0xe8e8ea, -2.9, -1.1, 16.5, 17.6, 1.3, 'd');
    X.m(0, 0);
    r.siren = [[-2, 17.25, -4.1, 2.2, 1.5, 5.2], [-2, 17.25, 4.1, 2.2, 1.5, 5.2]]; r.top = 18;
    return r;
  };
  CARS.fed = function (P, X) {
    var o = auto(P, X, { L: 48, hw: 10, belt: 9.9, nose: 9.4, tail: 9.7, top: 15.2, g: [-14, 9.5, -10, 4.4], win: [[-13, -2.6], [-1.3, 9.2]], wx: [15, -15], o: { hoodExp: 1.8, tpF: 1.1, tpR: 1 } }), xf = o.xf, xr = o.xr;
    bumper(X, CHROME, xf, 1, 3.7, 5.8, 9.7, 1.1, 3); bumper(X, CHROME, xr, -1, 3.7, 5.8, 9.7, 1.1, 3);
    grille(X, xf, 6.2, 8.7, 4.2, 5); lamps(X, xf, 1, [[6.1, 7.5, 2, 1.9], [8.2, 7.5, 1.9, 1.9]], HEADC, 1);
    lamps(X, xr, -1, [[6.4, 7.7, 5.4, 1.6]], TAILC, .55, 'dark'); plate(X, xr, -1, 6); plate(X, xf + 1.1, 1, 4.8);
    doors(X, o, [-13.2, -2, 9.4], [-4, 7]); rubStrip(X, o, CHROME, xr + 3, xf - 3, 6.5, .45, G_CHROME);
    X.m(.2, 0); X.box(BLACK, -19.3, -19.05, 9.6, 15, 8, 8.25, 'd');
    var r = finish(o, 4.1, 3.6, [15, -15]);
    r.siren = [[9.2, 10.6, -4.6, 1.3, 1.3, 1.5], [9.2, 10.6, -3.0, 1.3, 1.3, 1.5]];
    return r;
  };
  CARS.caddy = function (P, X) {
    var o = auto(P, X, { L: 56, hw: 11, belt: 9.9, nose: 9.7, tail: 9.8, top: 15, g: [-15.5, 7, -12, 2.4], win: [[-13.6, -10.4], [-8, 6.6]], wx: [18.5, -17.5], vinyl: 0xefece2, tumble: 1.6,
      o: { hoodExp: 2.2, tpF: .9, tpR: .8, tlF: 3.5, tlR: 3, ndF: .25, ndR: .2, sh: 1 } }), xf = o.xf, xr = o.xr, s;
    for (s = -1; s <= 1; s += 2) { P.m(G_PAINT, 0); P.skin([[[xr - .4, 9.7, s * 10.1], [xr - .4, 9.7, s * 8.9]], [[xr - .7, 12.1, s * 10], [xr - .7, 12.1, s * 9.5]], [[-15, 10.1, s * 10.2], [-15, 10.1, s * 8.9]]], W, false); P.tri(W, [xr - .4, 9.7, s * 10.1], [xr - .7, 12.1, s * 10], [-15, 10.1, s * 10.2]); P.tri(W, [-15, 10.1, s * 10.2], [xr - .7, 12.1, s * 10], [xr - .4, 9.7, s * 10.1]); }
    bumper(X, CHROME, xf, 1, 3.6, 6, 10.7, 1.2, 3.2); bumper(X, CHROME, xr, -1, 3.6, 6, 10.7, 1.2, 3.2);
    grille(X, xf, 6.2, 9.3, 5.4, 6, 0x55585c); X.m(G_CHROME, 0); X.bz(CHROME, xf - 1.6, xf - 1, 10, 11.1, .28, 'd');
    lamps(X, xf, 1, [[7.2, 8.2, 2.3, 1.7], [9.3, 8.2, 1.7, 1.7]], HEADC, 1); lamps(X, xf + .05, 1, [[8.3, 6.7, 3.6, .8]], AMBER, .45, false);
    lamps(X, xr - .45, -1, [[9.5, 9.6, .9, 4.2]], TAILC, .6, 'dark'); lamps(X, xr, -1, [[5.5, 7.4, 5, 1.2]], 0x8c1512, .2, 'dark'); plate(X, xr, -1, 5.6);
    doors(X, o, [-9.2, 6.9], [-6.6]); rubStrip(X, o, CHROME, xr + 2.5, xf - 2.5, 5.4, .5, G_CHROME);
    return finish(o, 4.3, 3.8, [18.5, -17.5], { style: 'white' });
  };
  CARS.coupe = function (P, X) {
    var o = auto(P, X, { L: 44, hw: 9.5, belt: 9.2, nose: 7.6, tail: 9.4, top: 13.4, g: [-16.5, 8.6, -7.5, 2], win: [[-13.5, -5], [-3.8, 8.4]], wx: [13.5, -13.5], rearV0: .16, tumble: 1.7,
      o: { hoodExp: 1.15, tpF: 1.9, tlF: 6, ndF: .7, deckGap: 0 } }), xf = o.xf, xr = o.xr;
    P.m(G_PAINT, 0); P.hz(0xd0d0d0, xr - .5, xr + 2.6, xr - .9, xr + 2.2, 9.2, 10.5, 8.6, 8.4, 'd');
    bumper(X, 0x232427, xf, 1, 3.5, 5.6, 9.1, .9, 3, .3); bumper(X, 0x232427, xr, -1, 3.6, 5.7, 9.1, .9, 3, .3);
    grille(X, xf, 5.9, 6.9, 3.6, 1, 0x0c0c0d, false); lamps(X, xf, 1, [[6.6, 6.5, 3.4, 1.3]], HEADC, 1); lamps(X, xf + .9, 1, [[7.4, 4.5, 1.6, .7]], AMBER, .5, false);
    lamps(X, xr, -1, [[4.6, 7.8, 7.6, 1.5]], TAILC, .55, 'dark'); plate(X, xr - 1, -1, 4.7);
    X.m(.2, 0); X.hz(0x151517, 3.5, 12, 4.2, 11.4, 8.9, 9.55, 2.3, 1.9, 'd');
    doors(X, o, [-4.5, 8.9], [-2.4]); rubStrip(X, o, BLACK, xr + 3, xf - 4, 5.9, .45, .2);
    return finish(o, 4.1, 3.8, [13.5, -13.5], { style: 'sport' });
  };
  CARS.pony = function (P, X) {
    var o = auto(P, X, { L: 45, hw: 9.5, belt: 9.2, nose: 8.3, tail: 9.3, top: 13.5, g: [-16, 6.4, -8.6, .8], win: [[-12.6, -4.4], [-3.2, 6.2]], wx: [14, -13.5], rearV0: .12, tumble: 1.6,
      o: { hoodExp: 1.4, tpF: 1.3, tpR: 1.1, tlF: 4, ndF: .9, sh: 1.05 } }), xf = o.xf, xr = o.xr, k;
    X.m(.2, 0);
    for (k = 0; k < 5; k++) { var t = .2 + k * .16, x = lerp(-16, -8.6, t), y = lerp(9.2, 13.15, t); X.hz(0x121214, x - .1, x + 1.25, x + .15, x + 1.3, y + .12, y + .5, 6.3 - t * 1.1, 6.2 - t * 1.1, 'd'); }
    P.m(G_PAINT, 0); P.hz(0xcfcfcf, xr - .4, xr + 2.3, xr - .7, xr + 2, 9.3, 10.35, 8.7, 8.5, 'd');
    X.m(.2, 0); X.hz(0x151517, 8.6, 14.6, 9.4, 14.2, 8.6, 9.3, 1.9, 1.5, 'd');
    bumper(P, 0x9a9a9a, xf, 1, 3.5, 5.8, 9.1, .9, 3, .35); bumper(P, 0x9a9a9a, xr, -1, 3.6, 5.8, 9.1, .9, 3, .35);
    grille(X, xf, 6.3, 7.9, 2.6, 2, 0x0c0c0d, false);
    lamps(X, xf, 1, [[4.7, 7.1, 1.9, 1.5], [6.9, 7.1, 1.9, 1.5]], HEADC, 1, 'dark'); lamps(X, xf + .9, 1, [[6.4, 4.6, 2.2, .7]], AMBER, .5, false);
    lamps(X, xr, -1, [[5.4, 7.6, 6.2, 1.7]], TAILC, .55, 'dark'); X.m(.2, 0); for (k = 0; k < 3; k++) X.rx(0x101012, xr - .13, 6.75, 8.45, 2.6 + k * 2 - .08, 2.6 + k * 2 + .08, -1), X.rx(0x101012, xr - .13, 6.75, 8.45, -2.6 - k * 2 - .08, -2.6 - k * 2 + .08, -1);
    plate(X, xr - 1, -1, 4.7);
    doors(X, o, [-4, 6.8], [-2]); rubStrip(X, o, BLACK, xr + 3, xf - 3, 6, .5, .2);
    return finish(o, 4.15, 3.8, [14, -13.5], { style: 'sport' });
  };
  CARS.gt = function (P, X) {
    var o = auto(P, X, { L: 45, hw: 9.5, belt: 8.7, nose: 6, tail: 8.9, top: 12.6, g: [-18.6, 7.4, -6.4, .5], win: [[-12.5, -4.6], [-3.4, 7.2]], wx: [14, -13.5], rearV0: .2, tumble: 1.8, v1: .88,
      o: { hoodExp: 1.05, tpF: 2.2, tlF: 7, ndF: .5, liftF: .5, deckGap: 0, yb: 3.1, sh: 1 } }), xf = o.xf, xr = o.xr, s;
    for (s = -1; s <= 1; s += 2) { var z0 = s > 0 ? 4.4 : -7.6, z1 = z0 + 3.2; P.m(G_PAINT, 0); P.quad(0xdcdcdc, [14.2, 7.12, z0], [14.2, 7.12, z1], [18.2, 6.42, z1], [18.2, 6.42, z0]); X.m(0, 0); X.quad(0x101012, [14.05, 7.1, z0 - .12], [14.05, 7.1, z1 + .12], [18.35, 6.36, z1 + .12], [18.35, 6.36, z0 - .12]); }
    P.m(G_PAINT, 0); P.hz(0xcccccc, xr - .5, xr + 2, xr - .9, xr + 1.5, 8.9, 10.2, 9.2, 9.1, 'd'); P.pair(0xcccccc, xr + 1.5, xr + 6, xr + 1.5, xr + 4, 8.7, 9.6, 7.9, 9.2, 8.2, 9.1, 'd');
    bumper(P, 0x8f8f8f, xf, 1, 3.3, 5, 9, .8, 3.4, .35); bumper(P, 0x8f8f8f, xr, -1, 3.5, 5.8, 9.1, .9, 3, .35);
    grille(X, xf + .8, 3.6, 4.5, 3, 0, 0x0a0a0b, false); lamps(X, xf + .8, 1, [[6.4, 4.2, 2.6, .8]], AMBER, .55, false);
    lamps(X, xr, -1, [[0, 7.3, 15.4, 1.5]], 0x7a1512, .25, 'dark'); lamps(X, xr - .03, -1, [[5.6, 7.3, 4.4, 1.3]], TAILC, .6, false); plate(X, xr - 1, -1, 4.7);
    doors(X, o, [-4.2, 7.6], [-2.2]); rubStrip(X, o, BLACK, xr + 3, xf - 6, 5.6, .45, .2);
    return finish(o, 4.1, 3.9, [14, -13.5], { style: 'sport', dim: 1 });
  };
  CARS.compact = function (P, X) {
    var o = auto(P, X, { L: 44, hw: 9.5, belt: 9.4, nose: 8.5, tail: 9.3, top: 14.7, g: [-15.4, 9.6, -10.4, 4], win: [[-14.3, -10], [-8.9, -2.6], [-1.4, 9.2]], wx: [13.5, -13], tumble: 1.35,
      o: { hoodExp: 1.3, tpF: 1.6, tpR: 1.5, sh: 1.5, ndF: .8, ndR: .7 } }), xf = o.xf, xr = o.xr;
    bumper(X, 0x2a2b2e, xf, 1, 3.6, 5.9, 9.1, .9, 3, .25); bumper(X, 0x2a2b2e, xr, -1, 3.6, 5.9, 9.1, .9, 3, .25);
    grille(X, xf, 6.5, 7.6, 3.2, 1, 0x0c0c0d, false); lamps(X, xf, 1, [[6.2, 7.1, 3.6, 1.5]], HEADC, 1); lamps(X, xf + .05, 1, [[8.6, 7.1, .9, 1.5]], AMBER, .5, false);
    lamps(X, xr, -1, [[6, 7.4, 4.8, 1.7]], TAILC, .55, 'dark'); plate(X, xr, -1, 7.2); plate(X, xf + .95, 1, 4.7);
    doors(X, o, [-9.6, -2, 9.5], [-3.8, 7.2]); rubStrip(X, o, BLACK, xr + 3, xf - 3, 6, .5, .2);
    return finish(o, 3.9, 3.5, [13.5, -13]);
  };
  CARS.wagon = function (P, X) {
    var o = auto(P, X, { L: 52, hw: 10, belt: 9.9, nose: 9.3, tail: 9.8, top: 15.5, g: [-24.6, 9.3, -22.8, 4.6], win: [[-23.4, -13.6], [-12.4, -3.2], [-2, 9]], wx: [17, -16], o: { hoodExp: 1.6, tpR: .8, tlR: 2.5, ndR: .15 } }), xf = o.xf, xr = o.xr;
    X.m(.35, 0); patch(X, o, 0x74461f, xr + 2.2, xf - 4.5, 2, 3, .07); X.m(.5, 0);
    X.rzz(0xcfa76a, 10.14, xr + 2.2, xf - 4.5, 8.15, 8.5); X.rzz(0xcfa76a, 10.14, xr + 2.2, xf - 4.5, 5.45, 5.8);
    X.m(G_CHROME, 0); X.pair(CHROME, -21, -1, -21, -1, 16.75, 17.2, 6, 6.5, 6, 6.5, ''); X.bz(CHROME, -20, -19.5, 16.2, 16.9, 6.5, 'ud'); X.bz(CHROME, -2.5, -2, 16.2, 16.9, 6.5, 'ud');
    bumper(X, CHROME, xf, 1, 3.7, 5.7, 9.6, 1, 2.8); bumper(X, CHROME, xr, -1, 3.7, 5.7, 9.6, 1, 2.8);
    grille(X, xf, 6.3, 8.5, 4.6, 3); lamps(X, xf, 1, [[7, 7.4, 3.6, 2]], HEADC, 1);
    lamps(X, xr, -1, [[8.6, 8, 1.6, 3.6]], TAILC, .55, 'dark'); plate(X, xr, -1, 6.2);
    doors(X, o, [-12.8, -2.6, 9.2], [-4.4, 7]);
    return finish(o, 4.1, 3.6, [17, -16]);
  };
  CARS.hatch = function (P, X) {
    var o = auto(P, X, { L: 38, hw: 8.5, belt: 9.5, nose: 8.9, tail: 9.4, top: 14.6, g: [-17.4, 7, -15.4, 2.6], win: [[-16, -5.2], [-4, 6.8]], wx: [12, -12], tumble: 1.3, inset: 1.25,
      o: { hoodExp: 1.4, tpR: .9, tlR: 2.5, ndR: .2, tpF: 1.3, sh: 1.1 } }), xf = o.xf, xr = o.xr;
    X.m(.2, 0); X.hz(0x151517, -17, -15.2, -17.2, -15.4, 14.9, 15.45, 6, 5.8, 'd');
    bumper(X, 0x1b1b1d, xf, 1, 3.5, 5.8, 8.1, .9, 2.8, .25); bumper(X, 0x1b1b1d, xr, -1, 3.5, 5.8, 8.1, .9, 2.8, .25);
    grille(X, xf, 6.6, 8.3, 3.2, 2, 0x0c0c0d, false); X.m(.4, 0); X.rx(0xd8221c, xf + .1, 8.3, 8.48, -5.6, 5.6, 1); X.rx(0xd8221c, xf + .1, 6.42, 6.6, -5.6, 5.6, 1);
    lamps(X, xf, 1, [[5.2, 7.45, 2.2, 1.7]], HEADC, 1); lamps(X, xr, -1, [[5.6, 7.7, 3.4, 1.8]], TAILC, .55, 'dark'); plate(X, xr, -1, 5.9);
    doors(X, o, [-4.6, 7.2], [-2.6]); rubStrip(X, o, BLACK, xr + 2, xf - 2, 6, .5, .2); rubStrip(X, o, 0xd8221c, xr + 2, xf - 2, 6.5, .18, .3);
    return finish(o, 3.8, 3.4, [12, -12], { style: 'sport' });
  };
  CARS.exotic = function (P, X) {
    var o = auto(P, X, { L: 44, hw: 10, belt: 8, nose: 4.7, tail: 8.3, top: 11.3, g: [-9.5, 8.4, -4.6, .2], win: [[-3.2, 7.4]], wx: [13.5, -13.5], tumble: 2.2, inset: 2, yb: 2.6, rearV0: .2, cowl: 0,
      o: { hoodExp: .95, tpF: 2.6, tlF: 9, ndF: .3, liftF: .3, liftR: .5, tpR: .6, tlR: 3, ndR: .2, sh: .9, deckGap: 0 } }), xf = o.xf, xr = o.xr, k;
    X.m(.2, 0); for (k = 0; k < 4; k++) X.ry(0x0e0e10, 8.42, -18.4 + k * 2.1, -17.2 + k * 2.1, -5.2, 5.2);
    for (k = 0; k < 3; k++) rubStrip(X, o, 0x0e0e10, -8, 4.4, 3.6 + k * .95, .42, .2);
    X.pair(0x0a0a0b, -11.4, -8.2, -11.4, -9, 5.2, 7.5, 9.6, 10.2, 9.7, 9.75, 'ud');
    P.m(G_PAINT, 0); P.pair(0xbcbcbc, -20.4, -18.6, -20.7, -19.4, 8.2, 11.4, 7.3, 8, 7.3, 8, 'ud'); P.hz(W, -22, -18.2, -21.8, -18.4, 11.4, 12, 10.2, 10.1);
    bumper(P, 0x8a8a8a, xf, 1, 2.6, 3.7, 9.2, .7, 4, .35); bumper(X, 0x141416, xr, -1, 2.9, 4.6, 9.7, .6, 2, .2);
    lamps(X, xf + .7, 1, [[6.6, 3.2, 3, .7]], HEADC, 1, false); lamps(X, xr, -1, [[5, 6.7, 8, 1.3]], TAILC, .6, 'dark');
    X.m(.2, 0); X.rx(0x0a0a0b, xr - .12, 5.1, 5.9, -9, 9, -1);
    doors(X, o, [-4, 7.9], []);
    return finish(o, 4.1, 4.2, [13.5, -13.5], { top: 12, style: 'sport' });
  };
  function truckBase(P, X, s) {                         // pickups: cab on a long body with an open bed
    var L = s.L, xr = -L / 2 + 1, xf = L / 2 - 1, o = { xr: xr, xf: xf, hw: s.hw, yb: 4.4, belt: s.belt, nose: s.belt - .5, tail: s.belt, h0: xr + 1, h1: s.g[1] + .5, bed: [xr + 1.4, s.g[0] - .5], tpR: .5, tlR: 2, ndR: 0, liftR: .3, tpF: 1.1, tlF: 3.5, ndF: .5, hoodExp: 1.8, sh: .9, crown: .2 };
    o.arch = { wx: s.wx, R: s.R, Ra: s.R + .85 }; shell(P, X, o); arches(P, X, o, s.wx, s.R);
    cabin(P, X, { g: s.g, y0: s.belt, y1: s.top, hwb: s.hw - 1.1, hwr: s.hw - 2.2, win: s.win, rearV0: .3 });
    bumper(X, CHROME, xf, 1, 4.6, 7, s.hw - .3, 1.1, 2.6); bumper(X, CHROME, xr, -1, 4.6, 6.8, s.hw - .3, 1, 2.2);
    grille(X, xf, 7.6, s.belt - .9, s.hw - 4.2, 3); lamps(X, xf, 1, [[s.hw - 2.5, s.belt - 2.2, 2.6, 2.1]], HEADC, 1); lamps(X, xf + .05, 1, [[s.hw - 2.5, s.belt - 3.9, 2.6, .7]], AMBER, .5, false);
    lamps(X, xr, -1, [[s.hw - 1.4, s.belt - 2, 1.5, 3]], TAILC, .55, 'dark'); plate(X, xr - 1, -1, 5.7);
    X.m(0, 0); X.rx(0x101012, xr - .06, 7.2, s.belt - .5, -s.hw + 2.6, s.hw - 2.6, -1); P.m(G_PAINT, 0); P.rx(0xe2e2e2, xr - .1, 7.4, s.belt - .7, -s.hw + 2.8, s.hw - 2.8, -1);
    return o;
  }
  CARS.pickup = function (P, X) {
    var o = truckBase(P, X, { L: 48, hw: 10, belt: 11.4, top: 17.6, g: [-3.4, 10.4, -2.8, 6.6], win: [[-2, 9.6]], wx: [14.5, -14], R: 4.9 });
    doors(X, o, [-2.6, 9.9], [-.6]); rubStrip(X, o, BLACK, o.xr + 2, o.xf - 2, 7.6, .5, .2);
    return finish(o, 4.9, 4, [14.5, -14]);
  };
  CARS.xcab = function (P, X) {
    var o = truckBase(P, X, { L: 50, hw: 9.5, belt: 11.2, top: 17, g: [-5, 15, -4.4, 11], win: [[-3.6, 1.6], [2.9, 14.2]], wx: [15.5, -14.5], R: 4.8 });
    doors(X, o, [2.2, 14.4], [4.2]);
    rubStrip(X, o, 0xe9e2c8, o.xr + 1, 14, 8.3, .55, .3); rubStrip(X, o, 0xd98a2a, o.xr + 1, 14, 7.5, .55, .3); rubStrip(X, o, 0xb9482a, o.xr + 1, 14, 6.7, .55, .3);
    X.m(G_CHROME, 0); X.box(CHROME, -5.6, -5.1, 11.2, 17.6, -8.2, -7.7, 'd'); X.box(CHROME, -5.6, -5.1, 11.2, 17.6, 7.7, 8.2, 'd'); X.box(CHROME, -5.6, -5.1, 17.1, 17.6, -8.2, 8.2); X.m(.6, .35); X.box(0xfff3c4, -5.4, -4.9, 17.6, 18.5, -3.4, -2.2, 'd'); X.box(0xfff3c4, -5.4, -4.9, 17.6, 18.5, 2.2, 3.4, 'd'); X.m(0, 0);
    return finish(o, 4.8, 4, [15.5, -14.5], { style: 'white' });
  };
  CARS.van = function (P, X) {
    var xr = -24, xf = 24, o = { xr: xr, xf: xf, hw: 11, yb: 3.8, belt: 12.6, nose: 10.6, tail: 12.6, h0: xr + 1, h1: 20.4, tpR: .5, tlR: 2, ndR: 0, liftR: .3, tpF: 1.2, tlF: 3, ndF: .6, hoodExp: 1.1, sh: 1, crown: .15 };
    o.arch = { wx: [15, -15], R: 4.6, Ra: 5.4 }; shell(P, X, o); arches(P, X, o, [15, -15], 4.6);
    cabin(P, X, { g: [xr + .5, 20.6, xr + 1.1, 15.2], y0: 12.6, y1: 24, hwb: 10.2, hwr: 9.4, win: [[11.6, 19.2], [-17, -9]], v0: .2, v1: .82, rearV0: .3 });
    X.m(0, 0); X.rx(0x101012, xr + .58, 6, 22, -.1, .1, -1); X.rzz(0x101012, 10.35, 10.2, 10.4, 13, 22.6); X.rzz(0x101012, 10.05, -8.2, -8, 5.5, 22.4); X.rzz(0x101012, 10.05, 3, 3.2, 5.5, 22.4);
    P.m(G_PAINT, 0); rubStrip(P, o, 0x9a9a9a, xr + 1, 19, 9.6, 1.4, G_PAINT); rubStrip(P, o, 0xc4c4c4, xr + 1, 19, 11.1, .7, G_PAINT);
    bumper(X, CHROME, xf, 1, 4.2, 6.5, 10.7, 1.1, 2.6); bumper(X, CHROME, xr, -1, 4.2, 6.5, 10.7, 1, 2.4);
    grille(X, xf, 7.2, 9.6, 5.8, 3); lamps(X, xf, 1, [[8.3, 8.4, 2.8, 2.3]], HEADC, 1);
    lamps(X, xr, -1, [[9.6, 9.2, 1.5, 3.8]], TAILC, .55, 'dark'); plate(X, xr - 1, -1, 5.3);
    doors(X, o, [10.4, 20.2], [12]);
    return finish(o, 4.6, 4, [15, -15], { top: 24.3 });
  };
  CARS.truck = function (P, X) {
    var xr = -32, xf = 32, o = { xr: 12.5, xf: xf, hw: 12, yb: 5, belt: 14.4, nose: 13.2, tail: 14.4, h0: 13, h1: 28.4, tpR: 0, tlR: 1, ndR: 0, liftR: 0, tpF: 1.2, tlF: 3, ndF: .7, hoodExp: 1, sh: 1.1, crown: .15 };
    o.arch = { wx: [22], R: 5.6, Ra: 6.5 }; shell(P, X, o); arches(P, X, o, [22], 5.6);
    cabin(P, X, { g: [13, 28.6, 13.4, 24.6], y0: 14.4, y1: 22.6, hwb: 11.2, hwr: 10.4, win: [[15.2, 27.4]], rear: false, v0: .12 });
    X.m(.1, 0); X.bz(0x1b1c1f, xr, 14, 5, 8.6, 9, 'u');
    X.m(.25, 0);
    var rg = function (y, hw2) { return [[0, y, -hw2], [0, y, hw2]]; }, pr = [[8.6, 12.4], [9.2, 13], [29.2, 13], [30, 12.3], [30.1, 0]], rings = [], i, j;
    for (j = 0; j < 2; j++) { var x = j ? 12 : xr, ring = []; for (i = 0; i < pr.length; i++) ring.push([x, pr[i][0], -pr[i][1]]); for (i = pr.length - 2; i >= 0; i--) ring.push([x, pr[i][0], pr[i][1]]); rings.push(ring); }
    X.skin(rings, 0xf1eee4, false); X.fan(0xe4e1d6, rings[1], [12, 19, 0], [1, 0, 0]); X.fan(0xdedbd0, rings[0], [xr, 19, 0], [-1, 0, 0]);
    X.rx(0xb9b8b1, xr - .08, 10, 28.6, -11, 11, -1); for (i = 0; i < 9; i++) X.rx(0x9c9b94, xr - .12, 11 + i * 2, 11.25 + i * 2, -11, 11, -1);
    P.m(G_PAINT, 0); P.rzz(W, 13.08, xr + 3, 9, 16.5, 20.5);
    X.m(.2, 0); X.rzz(0x2c2d31, 13.05, xr + .3, xr + .9, 8.8, 30); X.rzz(0x2c2d31, 13.05, 11, 11.6, 8.8, 30);
    bumper(X, CHROME, xf, 1, 5.4, 8.2, 11.8, 1.1, 2.6); X.m(.2, 0); X.bz(0x1b1c1f, xr - 1, xr, 5.5, 8, 12, 'f');
    grille(X, xf, 9, 12.6, 6.4, 4); lamps(X, xf, 1, [[9.2, 10.8, 2.8, 2.6]], HEADC, 1); lamps(X, xr, -1, [[11.4, 9.5, 2, 1.6]], TAILC, .55, 'dark');
    doors(X, o, [14.4, 27.6], [16.4]);
    for (i = 0; i < 3; i++) { X.m(.5, .5); X.box(AMBER, 16 + i * 4, 17 + i * 4, 22.75, 23.3, -.5, .5, 'd'); } X.m(0, 0);
    return finish(o, 5.6, 4.8, [22, -20], { top: 30, wzs: [10.3, 10.3] });
  };
  CARS.armored = function (P, X) {
    var xr = -28, xf = 28, i;
    P.m(.3, 0);
    var pr = [[5, 11.4], [5.8, 12], [24.4, 12], [27.4, 10.9], [28, 9.8], [28.1, 0]], rings = [], j;
    for (j = 0; j < 2; j++) { var x = j ? 10 : xr, ring = []; for (i = 0; i < pr.length; i++) ring.push([x, pr[i][0], -pr[i][1]]); for (i = pr.length - 2; i >= 0; i--) ring.push([x, pr[i][0], pr[i][1]]); rings.push(ring); }
    P.skin(rings, function (i, j) { return j < 1 || j > 9 ? 0xb0b0b0 : W; }, false); P.fan(0xe6e6e6, rings[1], [10, 15, 0], [1, 0, 0]); P.fan(0xdcdcdc, rings[0], [xr, 15, 0], [-1, 0, 0]);
    var o = { xr: 9.5, xf: xf, hw: 12, yb: 5, belt: 15.6, nose: 14, tail: 15.6, h0: 10, h1: 23.6, tpR: 0, tlR: 1, ndR: 0, liftR: 0, tpF: 1, tlF: 2.6, ndF: .6, hoodExp: 1, sh: 1, crown: .1 };
    o.arch = { wx: [19], R: 5.6, Ra: 6.5 }; shell(P, X, o); arches(P, X, o, [19], 5.6);
    P.m(.3, 0); cabin(P, X, { g: [10, 24, 10, 21.4], y0: 15.6, y1: 24.6, hwb: 11.4, hwr: 10.6, win: [[14.5, 20.5]], rear: false, v0: .3, v1: .78, mg: 1.6, belt: false });
    X.m(.2, 0); X.rzz(0x2a4fa8, 12.1, xr + .3, 9.9, 11.5, 15); X.rzz(0x2a4fa8, 12.12, 10, xf - 3.5, 11.5, 14.6);
    X.m(G_GLASS, 0); X.rzz([GL_LO, GL_LO, GL_HI, GL_HI], 12.1, -13, -8, 19, 22); X.rx([GL_LO, GL_LO, GL_HI, GL_HI], xr - .1, 18.5, 22, -3.4, 3.4, -1);
    X.m(.1, 0); X.rx(0x1b1c1f, xr - .12, 6, 26, -.3, .3, -1);
    for (i = 0; i < 5; i++) X.rzz(0x55585c, 12.12, xr + 4 + i * 8, xr + 4.5 + i * 8, 6, 27);
    bumper(X, 0x232427, xf, 1, 5, 9.2, 12, 1.3, 2.4, .2); X.bz(0x232427, xr - 1, xr, 5, 8, 12.3, 'f');
    X.bz(0x2b2c30, -14, -6, 28, 29.2, 3.2, 'd');
    grille(X, xf, 9.6, 12.6, 5.6, 4, 0x151517, false); lamps(X, xf, 1, [[9, 11.4, 2.6, 2.2]], HEADC, 1, 'dark'); lamps(X, xr, -1, [[10.4, 10, 2, 1.8]], TAILC, .55, 'dark');
    return finish(o, 5.6, 4.8, [19, -17], { top: 29.2, wzs: [10.3, 10.3] });
  };
  CARS.float = function (P, X) {
    var i, cols = [GOLD, GREEN, WHITE], c2 = [GOLD, PURPLE], x;
    X.m(.2, 0);
    X.bz(PURPLE, -42, 42, 2, 9, 15);                                    // skirt
    X.bz(GOLD, -42.15, 42.15, 8.3, 9.4, 15.15, 'ud');
    X.bz(GREEN, -38, 20, 9, 17, 12, 'd');                               // tier 2
    X.bz(GOLD, -32, 4, 17, 24, 9, 'd');                                 // tier 3
    for (i = 0; i < 10; i++) {                                          // bunting on the skirt
      x = -40 + i * 8;
      X.hex(cols[i % 3], x + 4, x + 4, x, x + 8, 3.4, 8.3, 15.22, 15.22, 15.22, 15.22, 'udfbl');
      X.hex(cols[i % 3], x + 4, x + 4, x, x + 8, 3.4, 8.3, -15.22, -15.22, -15.22, -15.22, 'udfbr');
    }
    for (i = 0; i < 7; i++) {                                           // bead garlands on tier 2
      x = -37 + i * 8;
      X.hex(c2[i % 2], x + 4, x + 4, x, x + 8, 11.5, 16.4, 12.15, 12.15, 12.15, 12.15, 'udfbl');
      X.hex(c2[i % 2], x + 4, x + 4, x, x + 8, 11.5, 16.4, -12.15, -12.15, -12.15, -12.15, 'udfbr');
    }
    X.tube(PURPLE, [31, 9, 0], [31, 16, 0], [[0, 8], [1, 3]], 10);      // jester prop: collar
    X.m(.8, 0); X.ball(GOLD, 31, 22.2, 0, 7.2, 7.2, 7.2, 12, 7);
    X.m(.2, 0); X.tube(PURPLE, [30.8, 27, 0], [29.6, 36, 0], [[0, 5.2], [.6, 2.4], [1, 0]], 10);
    X.m(.8, 0); X.ball(GOLD, 29.6, 36.2, 0, 1.6, 1.6, 1.6, 8, 4);
    X.m(0, 0); X.ball(0x1a1410, 37.2, 24.2, 2.6, 1.1, 1.5, 1.1, 6, 3); X.ball(0x1a1410, 37.2, 24.2, -2.6, 1.1, 1.5, 1.1, 6, 3);
    X.tube(0xb8262a, [37.6, 19.6, -2.6], [37.6, 19.6, 2.6], [[0, 0], [.1, .7], [.9, .7], [1, 0]], 6);
    var fig = [[12, 17, -6], [12, 17, 6], [-14, 24, 0]];                // white costumed riders
    for (i = 0; i < fig.length; i++) {
      X.tube(WHITE, [fig[i][0], fig[i][1], fig[i][2]], [fig[i][0], fig[i][1] + 7, fig[i][2]], [[0, 2.6], [.6, 2], [1, 1.2]], 8);
      X.ball(0xffe9d2, fig[i][0], fig[i][1] + 8.6, fig[i][2], 1.6, 1.8, 1.5, 8, 5);
      X.tube(i % 2 ? PURPLE : GREEN, [fig[i][0], fig[i][1] + 9.6, fig[i][2]], [fig[i][0], fig[i][1] + 12.6, fig[i][2]], [[0, 1.5], [1, 0]], 8);
    }
    lamps(X, 42.2, 1, [[11, 5.6, 3, 2.2]], HEADC, 1); lamps(X, -42.2, -1, [[11, 5.6, 3, 2]], TAILC, .55, 'dark');
    return { R: 4, ww: 4, wx: [26, -26], wzs: [13.6, 13.6], top: 37 };
  };
  CARS.streetcar = function (P, X) {
    var xr = -38, xf = 38, hw = 11, i, x, ROOF = 0x3b3f35, j;
    X.m(.3, 0);
    X.bz(OLIVE, xr, xf, 3, 13.5, hw);
    X.bz(CREAM, xr + .3, xf - .3, 13.5, 21, hw - .3, 'ud');             // cream window band
    X.m(G_GLASS, 0);
    for (i = 0; i < 10; i++) { x = -30.5 + i * 6.1; X.rzz([GL_LO, GL_LO, GL_HI, GL_HI], hw - .18, x + .55, x + 5.55, 14.8, 19.7); }
    X.rx([GL_LO, GL_LO, GL_HI, GL_HI], xf - .18, 14.8, 19.7, -8.2, 8.2, 1); X.rx([GL_LO, GL_LO, GL_HI, GL_HI], xr + .18, 14.8, 19.7, -8.2, 8.2, -1);
    X.m(.3, 0);
    X.bz(OLIVE, xr, xf, 21, 23, hw, 'd');                               // letterboard
    var pr = [[23, hw + .5], [24.6, hw - .6], [25.8, hw - 3.4], [26.2, 0]], rings = [], xs = [xr - .3, xr + 2.5, xf - 2.5, xf + .3], sc = [.9, 1, 1, .9];
    for (j = 0; j < 4; j++) { var ring = []; for (i = 0; i < pr.length; i++) ring.push([xs[j], 23 + (pr[i][0] - 23) * sc[j], -pr[i][1] * (j % 3 ? 1 : .88)]); for (i = pr.length - 2; i >= 0; i--) ring.push([xs[j], 23 + (pr[i][0] - 23) * sc[j], pr[i][1] * (j % 3 ? 1 : .88)]); rings.push(ring); }
    X.skin(rings, ROOF, false); X.fan(ROOF, rings[3], [xf + .3, 23, 0], [1, 0, 0]); X.fan(ROOF, rings[0], [xr - .3, 23, 0], [-1, 0, 0]);
    X.hz(0x4c5045, -29, 29, -28.4, 28.4, 26, 27.7, 4.6, 4, 'd');        // clerestory
    X.m(.35, 0);
    X.bz(RED, xf, xf + .9, 3, 7.2, hw - 1, 'b'); X.bz(RED, xr - .9, xr, 3, 7.2, hw - 1, 'f');
    X.rzz(RED, hw + .12, xf - 6.4, xf - 2.4, 4.6, 20.4); X.rzz(RED, hw + .12, xr + 2.4, xr + 6.4, 4.6, 20.4);
    X.bz(RED, xr, xf, 13.1, 13.9, hw + .1, 'ud');                       // belt rail
    X.m(.2, 0);
    X.bz(DARK, -5, -3, 27.7, 28.8, 1, 'd');                             // trolley pole
    X.add(BLACK, new T.BoxGeometry(24, .55, .55), -15.4, 31.4, 0, 0, 0, -.22);
    X.bz(0x1b1c1f, xr + 6, xr + 20, 1, 3, hw - 1.2, 'u'); X.bz(0x1b1c1f, xf - 20, xf - 6, 1, 3, hw - 1.2, 'u');
    lamps(X, xf + .25, 1, [[0, 10.4, 2.8, 2.8]], HEADC, 1); lamps(X, xr - .25, -1, [[8.4, 9, 1.8, 1.6]], TAILC, .55, 'dark');
    return { R: 3.6, ww: 3.2, wx: [25, -25], wzs: [9.4, 9.4], top: 34 };
  };
  var CAR_DIM = {
    sedan: [46, 22, 16], taxi: [46, 22, 16], coupe: [44, 21, 14], caddy: [56, 24, 16], pickup: [48, 22, 17], van: [50, 24, 24],
    truck: [66, 26, 30], cop: [46, 22, 16], fed: [48, 22, 16], armored: [58, 26, 28], float: [84, 30, 34], streetcar: [76, 22, 30],
    pony: [45, 21, 14], gt: [45, 21, 13], xcab: [50, 21, 17], compact: [44, 21, 15], wagon: [52, 22, 16], exotic: [44, 22, 11], hatch: [38, 19, 15]
  };
  var CAR_DEF = { sedan: 0x8a3a2a, taxi: 0xf2c21a, coupe: 0xc8281e, caddy: 0xe58fb0, pickup: 0x3a6ea8, van: 0x8a6a3a, truck: 0x2a6a4a,
    cop: 0x2c4a8c, fed: 0x1c1d22, armored: 0x8a8e94, float: 0x6b2d96, streetcar: 0x45592a,
    pony: 0xf1f0ea, gt: 0xf1f0ea, xcab: 0x3a6fc4, compact: 0xcdb991, wagon: 0x5f7f96, exotic: 0xd0201c, hatch: 0xc9ccd0 };

  function blueprint(type) {
    if (BP[type]) return BP[type];
    var P = new B(), X = new B(), r = CARS[type](P, X);
    r.paintGeo = P.p.length ? P.build(false, 46) : null;
    r.paintGeoW = P.p.length ? P.build(true, 46) : null;
    r.trimGeo = X.build(false, 46);
    r.trimGeoW = X.build(true, 46);
    return (BP[type] = r);
  }

  function car(type, colorHex, wreck) {
    if (!CARS[type]) type = 'sedan';
    var bp = blueprint(type), g = new T.Group(), ud = g.userData, d = CAR_DIM[type], i, m, s;
    var col = colorHex == null ? CAR_DEF[type] : colorHex;
    if (bp.paintGeo) g.add(new T.Mesh(wreck ? bp.paintGeoW : bp.paintGeo, wreck ? vcMat() : paint(col)));
    g.add(new T.Mesh(wreck ? bp.trimGeoW : bp.trimGeo, vcMat()));
    ud.wheels = [];
    for (i = 0; i < 4; i++) {
      m = new T.Mesh(wheelGeo(bp.R, bp.ww, (i & 1) ? -1 : 1, !!wreck, bp.style), vcMat());
      m.position.set(bp.wx[i >> 1], bp.R, (i & 1) ? -bp.wzs[i >> 1] : bp.wzs[i >> 1]); g.add(m); ud.wheels.push(m);
    }
    ud.head = []; ud.tail = [];
    ud.sirenR = ud.sirenB = null; ud.siren = wreck ? null : (bp.siren || null);
    if (bp.siren) {
      for (i = 0; i < 2; i++) {
        s = bp.siren[i];
        m = new T.Mesh(unitBox('d'), new T.MeshBasicMaterial({ color: wreck ? 0x1b1a19 : (i ? 0x2a55ff : 0xff2a2a) }));   // own instance: renderer flashes .color
        m.position.set(s[0], s[1], s[2]); m.scale.set(s[3], s[4], s[5]); m.userData.noBake = !wreck; g.add(m);
        if (i) ud.sirenB = m; else ud.sirenR = m;
      }
    }
    ud.type = type; ud.L = d[0]; ud.Wd = d[1]; ud.H = d[2]; ud.top = bp.top || d[2];
    if (wreck) g.scale.y = .85;
    return g;
  }

  /* -------------------------------------------------------------- pedestrians
   * 26 units tall, about seven heads. Right side is +Z. Limbs are tapered tubes with knees and elbows;
   * pivots sit at the hip / knee / shoulder / elbow. q: 0 = light, 1 = normal, 2 = hero (the player). */
  var HIP = 13.0, KNEE = 6.0, SHO = 20.55, ELB = 4.7, SEGS = [6, 8, 12, 5];
  function pg(name, q) {
    return geo('ped_' + name + '_' + q, function () {
      var b = new B(), sg = SEGS[q], i, s;
      switch (name) {
        case 'thigh': b.tube([0xe0e0e0, W, W, W, 0xe0e0e0, 0xb0b0b0], [0, 0, 0], [0, -KNEE, 0], [[-.14, 0], [-.06, 1.25], [.1, 1.62], [.5, 1.45], [1, 1.14], [1.07, .85]], sg, 1.1, 1); break;
        case 'calf': b.tube([0xdcdcdc, W, W, 0xe0e0e0, 0xa8a8a8], [0, 0, 0], [0, -5.6, 0], [[-.1, .85], [0, 1.12], [.3, 1.24], [.75, .92], [1.02, .8]], sg, 1.06, 1); break;
        case 'shoe':
          var st = [[-1.4, .5, .95], [-1.05, .92, 1.55], [.2, 1.0, 1.8], [1.6, 1.05, 1.2], [2.9, .92, .8], [3.4, .55, .42]], rings = [], y0 = -7.0;
          for (i = 0; i < st.length; i++) { var x = st[i][0], w = st[i][1], h = st[i][2]; rings.push([[x, y0, -w], [x, y0 + h * .55, -w * 1.06], [x, y0 + h, -w * .55], [x, y0 + h, w * .55], [x, y0 + h * .55, w * 1.06], [x, y0, w]]); }
          b.m(.5, 0); b.skin(rings, W, true); b.fan(W, rings[0], [-1.4, y0 + .4, 0], [-1, 0, 0]); b.fan(W, rings[5], [3.4, y0 + .2, 0], [1, 0, 0]);
          break;
        case 'pelvis': b.tube([0xc8c8c8, 0xd8d8d8, W, W, W], [0, 11.9, 0], [0, 15.5, 0], [[-.04, 0], [0, 1.9], [.35, 2.72], [.75, 2.5], [1, 2.1]], sg + 2, .62, 1); break;
        case 'belt': b.m(.4, 0); b.tube(W, [0, 15.15, 0], [0, 15.85, 0], [[0, 2.14], [1, 2.16]], sg + 2, .64, 1); b.m(1.5, 0); b.rx(0xd8c9a0, 1.66, 15.2, 15.8, -.45, .45, 1); break;
        case 'torso': b.tube([0xc8c8c8, 0xe6e6e6, W, W, 0xe8e8e8, 0xf0f0f0], [0, 15.5, 0], [0, 21.65, 0], [[0, 2.08], [.25, 2.3], [.6, 3.12], [.84, 3.3], [.94, 2.3], [1, .9]], sg + 2, .64, 1); break;
        case 'jacket':
          b.tube([0xd0d0d0, 0xe6e6e6, W, W, W, 0xf0f0f0], [0, 14.2, 0], [0, 21.7, 0], [[0, 2.4], [.2, 2.62], [.62, 3.42], [.86, 3.6], [.95, 2.6], [1, 1.3]], sg + 2, .68, 1, .3, 6.2832 - .3);
          for (s = -1; s <= 1; s += 2) b.tube(0xc8c8c8, [1.95, 21.2, s * .95], [2.25, 17.2, s * .5], [[0, .5], [1, .28]], 4, .3, 1);   // lapel rolls
          break;
        case 'neck': b.tube(0xe4e4e4, [0, 21.2, 0], [0, 22.75, 0], [[0, .86], [1, .8]], sg, .95, 1); break;
        case 'collar': b.tube(W, [0, 21.35, 0], [0, 22.0, 0], [[0, 1.25], [1, 1.02]], sg, .98, 1, .45, 6.2832 - .45); break;
        case 'head':
          b.ball(function (i, j, y) { return y < -.55 ? 0xdcdcdc : W; }, .12, 1.85, 0, 1.79, 2.18, 1.62, sg + 2, Math.max(5, sg - 2), function (p, sy) { if (sy < 0) { p[2] *= 1 - .24 * sy * sy; if (p[0] < 0) p[0] *= 1 - .2 * sy * sy; else p[0] += .12 * sy * sy; } });
          if (q > 0) { b.tube(0xececec, [1.68, 2.18, 0], [2.22, 1.68, 0], [[0, .26], [1, .3], [1.25, 0]], 4, 1, 1); for (s = -1; s <= 1; s += 2) b.ball(0xe8e8e8, .1, 1.9, s * 1.59, .36, .56, .22, 5, 3); }
          break;
        case 'eyes': for (s = -1; s <= 1; s += 2) { b.rx(W, 1.78, 2.11, 2.40, s * .65 - .22, s * .65 + .22, 1); b.rx(W, 1.69, 2.58, 2.71, s * .67 - .34, s * .67 + .34, 1); } break;
        case 'hair': b.ball(function (i, j, y) { return y > .5 ? W : 0xd8d8d8; }, -.20, 2.35, 0, 1.93, 2.07, 1.77, sg + 2, Math.max(4, sg - 3), null, HP, -.5); break;
        case 'pomp': b.ball(W, .86, 3.70, 0, 1.29, .87, 1.37, sg, 4); break;
        case 'brim': b.tube([0xb8b8b8, W, W], [0, 3.31, 0], [0, 3.70, 0], [[0, 1.68], [.02, 3.42], [1, 1.79]], sg + 2, 1.06, 1); break;
        case 'crown': b.tube([W, W, W, W], [0, 3.59, 0], [0, 5.66, 0], [[0, 1.86], [.7, 1.79], [.94, 1.46], [1, 0]], sg + 2, 1.1, .95); b.tube(0x555555, [0, 3.64, 0], [0, 4.20, 0], [[0, 1.90], [1, 1.89]], sg + 2, 1.1, .95); break;
        case 'uarm': b.tube([0xe0e0e0, 0xf0f0f0, W, W, 0xe8e8e8], [0, .1, 0], [0, -ELB, 0], [[-.2, 0], [-.12, .86], [0, 1.28], [.22, 1.32], [1.03, .88]], sg, 1, 1); break;
        case 'farm': b.tube([0xe4e4e4, W, W, 0xe4e4e4], [0, 0, 0], [0, -4.4, 0], [[-.06, .82], [.05, 1.04], [.32, 1.06], [1, .62]], sg, 1, 1); break;
        case 'hand': b.ball(W, .15, -5.25, 0, .8, 1.05, .55, 6, 3); break;
        case 'beads': b.m(1, 0); b.tube(W, [0, 19.9, 0], [0, 19.2, 0], [[0, 3.06], [1, 3.14]], sg + 2, .7, 1); b.tube(0xcccccc, [0, 20.9, 0], [0, 20.3, 0], [[0, 2.5], [1, 3.0]], sg + 2, .7, 1); break;
        case 'gun': b.m(.8, 0); b.box(W, .45, 1.25, -8.7, -4.9, -.36, .36); b.box(0xb0b0b0, -.55, .5, -5.9, -4.9, -.34, .34); break;
      }
      return b.build(false, 62);
    });
  }
  function part(parent, name, color, q) { var m = new T.Mesh(pg(name, q), lam(color)); parent.add(m); return m; }

  function ped(look, q) {
    look = look || {};
    q = q == null ? (low() ? 0 : 1) : q;
    var g = new T.Group(), rig = new T.Object3D(), p = {}, sleeve = look.jacket || look.shirt || '#c8c8c8', skin = look.skin || '#e0ac80', pants = look.pants || '#444a66';
    g.add(rig);
    var legL = new T.Object3D(), legR = new T.Object3D(), armL = new T.Object3D(), armR = new T.Object3D(), head = new T.Object3D();
    var kneeL = new T.Object3D(), kneeR = new T.Object3D(), elbL = new T.Object3D(), elbR = new T.Object3D();
    legL.position.set(0, HIP, -1.3); legR.position.set(0, HIP, 1.3);
    armL.position.set(0, SHO, -3.85); armR.position.set(0, SHO, 3.85);
    kneeL.position.set(0, -KNEE, 0); kneeR.position.set(0, -KNEE, 0); elbL.position.set(0, -ELB, 0); elbR.position.set(0, -ELB, 0);
    head.position.set(0, 22.3, 0);
    rig.add(legL, legR, armL, armR, head); legL.add(kneeL); legR.add(kneeR); armL.add(elbL); armR.add(elbR);
    part(legL, 'thigh', pants, q); part(legR, 'thigh', pants, q); part(kneeL, 'calf', pants, q); part(kneeR, 'calf', pants, q);
    part(kneeL, 'shoe', look.shoes || '#221d1a', q); part(kneeR, 'shoe', look.shoes || '#221d1a', q);
    part(rig, 'pelvis', pants, q); part(rig, 'belt', '#2a2019', q);
    p.torso = part(rig, 'torso', look.shirt || '#c8c8c8', q);
    part(rig, 'neck', skin, q);
    part(armL, 'uarm', sleeve, q); part(armR, 'uarm', sleeve, q);
    part(elbL, 'farm', look.jacket ? sleeve : skin, q); part(elbR, 'farm', look.jacket ? sleeve : skin, q);
    part(elbL, 'hand', skin, q); part(elbR, 'hand', skin, q);
    part(head, 'head', skin, q);
    if (q > 0) part(head, 'eyes', '#1c1512', q);
    part(head, 'hair', look.hair || '#2a1c12', q);
    if (look.hat) { part(head, 'brim', look.hat, q); part(head, 'crown', look.hat, q); }
    else if (look.pomp) part(head, 'pomp', look.hair || '#2a1c12', q);
    if (look.jacket) { part(rig, 'jacket', look.jacket, q); part(rig, 'collar', look.shirt || '#c8c8c8', q); }
    if (look.beads) part(rig, 'beads', '#f0c030', q);
    p.gun = part(elbR, 'gun', '#1a1a1d', q); p.gun.visible = false;
    p.legL = legL; p.legR = legR; p.armL = armL; p.armR = armR; p.head = head; p.kneeL = kneeL; p.kneeR = kneeR; p.elbL = elbL; p.elbR = elbR;
    g.userData.parts = p; g.userData.rig = rig; g.userData.busk = null;
    return g;
  }

  /* poses (Astra): keyed walk/run cycles, wind-up and lunge punch, four gait styles */
function posePed(g, s) {
  var ud = g.userData, p = ud.parts, rig = ud.rig, bk = ud.busk;
  if (!p) return;

  var L = p.legL, R = p.legR, KL = p.kneeL, KR = p.kneeR;
  var A = p.armL, B = p.armR, E = p.elbL, F = p.elbR;
  var H = p.head, phase = s.phase || 0;
  var run = !!s.run, moving = !!s.moving || run;
  var style = (s.style | 0) & 3;
  var sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min;
  var sw = sin(phase), cw = cos(phase);
  var hit = min(1, max(0, s.punch || 0));
  var wind = min(1, max(0, s.wind || 0)) * (1 - hit);
  var free = 1 - wind - hit;

  // Every pose starts from a clean bind pose.
  rig.position.set(0, 0, 0);
  rig.rotation.set(0, 0, 0, 'XYZ');
  L.rotation.set(0, 0, 0, 'YXZ');
  R.rotation.set(0, 0, 0, 'YXZ');
  KL.rotation.set(0, 0, 0, 'XYZ');
  KR.rotation.set(0, 0, 0, 'XYZ');
  A.rotation.set(0, 0, 0, 'XYZ');
  B.rotation.set(0, 0, 0, 'XYZ');
  E.rotation.set(0, 0, 0, 'XYZ');
  F.rotation.set(0, 0, 0, 'XYZ');
  H.rotation.set(0, 0, 0, 'YXZ');
  p.gun.visible = false;

  if (s.down || s.dead) {
    rig.rotation.z = HP;
    rig.position.x = 12;
    rig.position.y = s.dead ? 1.5 : 2.1;
    L.rotation.z = .16;
    R.rotation.z = -.1;
    KL.rotation.z = -.3;
    KR.rotation.z = -.05;
    A.rotation.z = .1;
    B.rotation.z = -.05;
    A.rotation.x = .95;
    B.rotation.x = -.7;
    E.rotation.z = .5;
    F.rotation.z = .2;
    return;
  }

  // Preserve the existing instrument poses and their timing.
  if (bk) {
    var bs = s.moving ? sw : 0, bc = s.moving ? cw : 0;
    var a = sw * .09;
    rig.rotation.z = s.moving ? -.07 : 0;
    rig.position.y = s.moving ? Math.abs(bs) * -.45 + .1 : 0;
    L.rotation.z = bs * .62 + max(0, bc) * .3;
    R.rotation.z = -bs * .62 + max(0, -bc) * .3;
    KL.rotation.z = s.moving ? -(.1 + max(0, bc) * .95 + max(0, -bs) * .25) : 0;
    KR.rotation.z = s.moving ? -(.1 + max(0, -bc) * .95 + max(0, bs) * .25) : 0;
    A.rotation.x = .09;
    B.rotation.x = -.09;
    A.rotation.z = bk[0] + a;
    B.rotation.z = bk[1] - a;
    E.rotation.z = bk[2];
    F.rotation.z = bk[3];
    H.rotation.z = a * .6;
    return;
  }

  var lh, rh, lk, rk, la, ra, le, re;
  var lx, rx, ly = 0, ry = 0, lex = 0, rex = 0;
  var pitch, yaw, roll, sway, glance, nod, spread;
  var shift = 0, air = 0;

  if (moving) {
    // Each row is hip, knee flexion, same-side shoulder, elbow.
    // Hip and shoulder angles are relative to world vertical.
    // Contact, down, passing, up, opposite contact, recovery.
    var keys = run ? [
      [.594, .435, -1.253, 1.410],
      [.713, 1.272, -.886, 1.484],
      [-.119, .541, -.173, 1.632],
      [-.562, .339, .605, 1.707],
      [-.432, .996, 1.048, 1.664],
      [.162, 1.972, .778, 1.611],
      [1.156, 1.908, -.151, 1.537],
      [1.220, 1.177, -.961, 1.431]
    ] : [
      [.45, .121, -.70, .138],
      [.60, .816, -.49, .184],
      [.143, .305, -.10, .334],
      [-.134, .163, .30, .529],
      [-.388, .276, .55, .702],
      [-.313, .874, .39, .598],
      [.638, 1.288, -.025, .368],
      [.763, .598, -.49, .196]
    ];

    var u = phase * (4 / Math.PI);
    u -= Math.floor(u / 8) * 8;
    var i = Math.floor(u), t = u - i;
    var te = t * t * (3 - 2 * t);   // smoothstep: eases each keyframe-to-keyframe blend so limbs don't move at a constant rate

    function key(col, offset) {
      var j = (i + offset) & 7;
      var v = keys[j][col];
      return v + (keys[(j + 1) & 7][col] - v) * te;
    }

    lh = key(0, 0); lk = key(1, 0);
    rh = key(0, 4); rk = key(1, 4);
    la = key(2, 0); le = key(3, 0);
    ra = key(2, 4); re = key(3, 4);

    var twice = sin(phase * 2);
    var beat = cos(phase * 2);

    pitch = run ? -.205 - .018 * twice : -.048 - .009 * twice;
    yaw = (run ? .13 : .075) * cw;
    roll = -(run ? .035 : .022) * sw;
    sway = -(run ? .025 : .032) * sw;
    glance = 0;
    nod = run ? -.018 * twice : -.009 * twice;
    spread = .013;

    // The arm opens slightly as it swings behind the body.
    lx = (run ? .17 : .105) + .055 * max(0, cw);
    rx = -(run ? .17 : .105) - .055 * max(0, -cw);

    if (run) {
      air = max(0, 1 - Math.abs((u % 4) - 3));
      ly = -.09;
      ry = .09;
    } else if (style === 1) {
      // Heavy. Broad stance, rolling shoulders, loose elbows.
      lh *= .86; rh *= .86;
      lk = lk * .86 + .075;
      rk = rk * .86 + .075;
      la = la * .72 - .08;
      ra = ra * .72 - .08;
      le = le * .7 + .17;
      re = re * .7 + .17;
      lx = .29 + .045 * cw;
      rx = -.29 + .045 * cw;
      spread = .075;
      pitch = -.105 - .018 * twice;
      yaw = .105 * cw;
      roll = -.085 * sw;
      sway = -.061 * sw;
      nod = -.032 + .023 * beat;
      glance = .045;
    } else if (style === 2) {
      // Brisk. Compact steps and a high, close arm carriage.
      lh *= .88; rh *= .88;
      lk *= .91; rk *= .91;
      la = la * .62 - .08;
      ra = ra * .62 - .08;
      le = .72 + .15 * (1 - cw);
      re = .72 + .15 * (1 + cw);
      lx = .075; rx = -.075;
      pitch = -.012;
      yaw = .044 * cw;
      roll = -.012 * sw;
      sway = -.016 * sw;
      nod = .035 - .009 * twice;
      spread = .005;
    } else if (style === 3) {
      // Strut. Left arm swings freely, right thumb hooks the pocket.
      lh *= 1.04; rh *= 1.04;
      la = la * 1.13 - .06;
      le = .13 + le * .75;
      ra = -.52 + .045 * cw;
      re = 1.17 - .055 * cw;
      lx = .16 + .045 * cw;
      rx = -.115;
      rex = .285;
      pitch = -.025 + .014 * twice;
      yaw = .115 * cw + .035;
      roll = -.058 * sw + .018;
      sway = -.048 * sw;
      glance = -.105;
      nod = .025 + .062 * beat;
      spread = .022;
    }
  } else {
    // Idle rows: hips, knees, shoulders, elbows, arm spread,
    // pitch, yaw, roll, lateral weight, head turn, chin, leg spread.
    var idle = [
      [.025,.24,.09,.30, -.16,.045,.27,.19, .11,-.14,
       -.025,.075,-.027,-.035,-.13,.015,.035],
      [.08,.14,.27,.27, -.25,-.14,.42,.31, .29,-.27,
       -.105,-.095,.043,.043,.17,-.055,.105],
      [.18,-.035,.22,.06, -.12,-.19,.57,.45, .075,-.09,
       .005,.055,.021,.029,-.085,.045,.015],
      [.29,-.045,.36,.085, .035,-.52,.22,1.17, .17,-.115,
       -.022,-.135,.06,.062,.21,.025,.055]
    ][style];

    lh = idle[0]; rh = idle[1];
    lk = idle[2]; rk = idle[3];
    la = idle[4]; ra = idle[5];
    le = idle[6]; re = idle[7];
    lx = idle[8]; rx = idle[9];
    pitch = idle[10]; yaw = idle[11]; roll = idle[12];
    sway = idle[13]; glance = idle[14]; nod = idle[15];
    spread = idle[16];
    if (style === 3) rex = .285;
  }

  // Convert the gait's world-relative arm angles to shoulder angles.
  la -= pitch;
  ra -= pitch;

  if (wind || hit) {
    function blend(base, cock, strike) {
      return base * free + cock * wind + strike * hit;
    }

    // Rear-foot load followed by a long step through the left knee.
    pitch = blend(pitch, .09, -.29);
    yaw = blend(yaw, -.42, .52);
    roll = blend(roll, .02, -.035);
    shift = blend(0, -.105, .155);
    sway = blend(sway, .036, -.042);
    spread = blend(spread, .09, .09);

    lh = blend(lh, .52, .76);
    lk = blend(lk, .115, .98);
    rh = blend(rh, .16, -.61);
    rk = blend(rk, 1.03, .05);

    // Left guard folds back to the waistband.
    la = blend(la, .97, -.56);
    le = blend(le, 2.04, 1.48);
    lx = blend(lx, .14, .105);
    ly = blend(ly, -.22, -.08);
    lex = blend(lex, -.12, -.18);

    // Right fist beside the ear, then drive through the centreline.
    ra = blend(ra, 1.66, 1.89);
    re = blend(re, 2.38, .09);
    rx = blend(rx, -.22, -.06);
    ry = blend(ry, -.20, -.32);
    rex = blend(rex, 0, 0);

    glance = blend(glance, .055, -.035);
    nod = blend(nod, -.11, -.045);
    air *= free;
  }

  if (s.gun) {
    ra = 1.50 - pitch;
    re = .06;
    rx = -.055;
    ry = -yaw;
    rex = 0;
    la = .05;
    le = .28;
    lx = .105;
    ly = lex = 0;
    p.gun.visible = true;
  }

  rig.rotation.set(roll, yaw, pitch, 'YXZ');

  // Counter the trunk at the hips so the feet track forward.
  L.rotation.set(spread, -yaw, lh - pitch, 'YXZ');
  R.rotation.set(-spread, -yaw, rh - pitch, 'YXZ');
  KL.rotation.z = -lk;
  KR.rotation.z = -rk;

  A.rotation.set(lx, ly, la, 'XYZ');
  B.rotation.set(rx, ry, ra, 'XYZ');
  E.rotation.set(lex, 0, le, 'XYZ');
  F.rotation.set(rex, 0, re, 'XYZ');

  H.rotation.set(
    -.72 * roll,
    -.88 * yaw + glance,
    -.73 * pitch + nod,
    'YXZ'
  );

  // Pivot the lean around the pelvis instead of the ground.
  var v = rig.position.clone().set(0, .88, 0).applyEuler(rig.rotation);
  rig.position.x = (shift - v.x) * 14.4;
  rig.position.z = (sway - v.z) * 14.4;

  // Estimate the lower sole edge after all rotations.
  // This runs at bake time and needs no world-matrix updates.
  function sole(hip, knee, x) {
    return v.set(x, -.46, 0)
      .applyEuler(knee.rotation)
      .add(knee.position)
      .applyEuler(hip.rotation)
      .add(hip.position)
      .applyEuler(rig.rotation).y;
  }

  var floor = min(
    sole(L, KL, -.07), sole(L, KL, .135),
    sole(R, KR, -.07), sole(R, KR, .135)
  );

  var lift = -floor;
  if (run && air > 0) {
    lift += free * max(0, .138 * air - .07 - lift);
  }
  rig.position.y = lift * 14.4;
}

  function buskGeo(kind) {
    return geo('busk_' + kind, function () {
      var b = new B(), BR = 0xe8bd3a, i, r;
      if (kind === 'horn') {                      // gold trumpet at the lips
        b.m(2, 0);
        b.tube(BR, [2, 23.6, 0], [8.6, 23.4, 0], [[0, .3], [.7, .42], [1, .5]], 6);
        b.tube([BR, BR, 0xf4d66a], [8.6, 23.4, 0], [11.4, 23.3, 0], [[0, .5], [.6, 1.1], [1, 2.3]], 10);
        b.box(0xc79a22, 4.4, 6.8, 22.4, 23.4, -.8, .8);
      } else if (kind === 'gtr') {                // guitar slung across the front
        b.m(.8, 0);
        b.tube(0x9a5f24, [2.3, 15.2, 1.6], [3.7, 15.2, 1.6], [[0, 3.2], [1, 3.2]], 12, 1, .82);
        r = []; for (i = 0; i < 12; i++) r.push([3.7, 15.2 + Math.cos(i * .5236) * 3.2, 1.6 + Math.sin(i * .5236) * 2.62]); b.fan(0xc9853a, r, [3.72, 15.2, 1.6], [1, 0, 0]);
        r = []; for (i = 0; i < 8; i++) r.push([3.78, 15.2 + Math.cos(i * .785) * 1.1, 1.6 + Math.sin(i * .785) * 1.1]); b.fan(0x2a1c12, r, [3.78, 15.2, 1.6], [1, 0, 0]);
        b.add(0x5a3a1e, new T.BoxGeometry(.8, 1, 9.5), 3.2, 17.4, -5, .42, 0, 0);
        b.add(0x2a1c12, new T.BoxGeometry(1, 1.7, 1.9), 3.2, 19.6, -9.9, .42, 0, 0);
      } else {                                    // red squeezebox
        b.m(.6, 0);
        b.box(0xc22a26, 2.6, 5.8, 14.6, 19.4, -4.6, -2, 'b');
        b.box(0xc22a26, 2.6, 5.8, 14.6, 19.4, 2, 4.6, 'b');
        b.m(0, 0);
        for (i = 0; i < 5; i++) b.box(i % 2 ? 0x2a2a2e : 0x4a4a50, 2.9 + (i % 2) * .25, 5.5 - (i % 2) * .25, 14.9, 19.1, -2 + i * .8, -1.2 + i * .8, 'brl');
        b.box(0xf2efe6, 5.8, 6, 15.2, 18.8, 2.4, 4.2, 'udbrl');
      }
      return b.build(false, 50);
    });
  }
  function busker(look, kind) {
    if (kind !== 'horn' && kind !== 'gtr') kind = 'box';
    var g = ped(look), ud = g.userData, p = ud.parts;
    ud.rig.add(new T.Mesh(buskGeo(kind), vcMat()));
    if (kind === 'horn') { ud.busk = [1.02, 1.02, 1.62, 1.62]; p.armL.rotation.y = -.5; p.armR.rotation.y = .5; }
    else if (kind === 'gtr') { ud.busk = [.55, .25, 1.15, 1.45]; p.armL.rotation.y = -.35; p.armR.rotation.y = .6; }
    else { ud.busk = [.42, .42, 1.25, 1.25]; p.armL.rotation.y = -.18; p.armR.rotation.y = .18; }
    ud.kind = kind;
    p.armL.rotation.z = ud.busk[0]; p.armR.rotation.z = ud.busk[1];
    return g;
  }

  /* Gumbo the dog: phase drives the trot, lying = flopped on the porch */
  function dog(ph, lying, q) {
    var b = new B(), FUR = 0x8a5a2a, DK = 0x5a3a1a, LT = 0xd9b98a, by = lying ? 2.9 : 7.6, sg = q === 0 ? 6 : 9, i;
    b.tube(FUR, [-5.6, by, 0], [5, by + .5, 0], [[-.1, 0], [0, 1.9], [.25, 2.5], [.72, 2.9], [.96, 2.3], [1.06, 0]], sg, 1, .88);
    b.ball(LT, 3.6, by - .6, 0, 2.2, 2.0, 2.1, sg, 4);
    b.tube(FUR, [4.2, by + 1, 0], [7.4, by + (lying ? 1.6 : 3.8), 0], [[0, 1.9], [1, 1.45]], sg, 1, .9);
    var hx = 8.2, hy = by + (lying ? 1.9 : 4.4);
    b.ball(FUR, hx, hy, 0, 2.2, 1.95, 1.85, sg, 5);
    b.tube(LT, [hx + 1.2, hy - .5, 0], [hx + 4.2, hy - .95, 0], [[0, 1.2], [.8, .92], [1.08, 0]], sg, 1, .95);
    b.m(1, 0); b.ball(0x1a1412, hx + 4.3, hy - .7, 0, .55, .5, .6, 6, 3); b.m(0, 0);
    for (i = -1; i <= 1; i += 2) {
      b.ball(DK, hx - .6, hy + .2, i * 1.85, 1.0, 1.9, .5, 6, 4);
      b.m(1, 0); b.ball(0x1a1412, hx + 1.55, hy + .55, i * 1.0, .32, .34, .3, 5, 3); b.m(0, 0);
    }
    b.m(.3, 0); b.tube(0xc8242b, [5.6, by + 1.7, 0], [6.3, by + 2.6, 0], [[0, 1.82], [1, 1.74]], sg, 1, .9); b.m(1.5, 0); b.ball(0xe6b532, 6.7, by + 1.2, 0, .45, .45, .45, 5, 3); b.m(0, 0);
    var wag = Math.sin(ph * 2) * 1.6;
    b.tube([FUR, FUR, LT], [-5.4, by + 1.2, 0], [-8.6, by + (lying ? .6 : 5), wag], [[0, .75], [.6, .55], [1.05, .12]], 5);
    if (!lying) {
      var legs = [[3.6, 1.9, 1], [3.6, -1.9, -1], [-4.2, 1.9, -1], [-4.2, -1.9, 1]];
      for (i = 0; i < 4; i++) { var sw = Math.sin(ph) * 2.4 * legs[i][2], lx = legs[i][0], lz = legs[i][1];
        b.tube(FUR, [lx, by - .2, lz], [lx + sw * .35, 3.6, lz], [[0, 1.25], [1, .8]], 6);
        b.tube([FUR, LT], [lx + sw * .35, 3.6, lz], [lx + sw, .7, lz], [[0, .8], [1, .62]], 6);
        b.ball(LT, lx + sw + .35, .55, lz, 1.0, .55, .78, 6, 3); }
    } else {
      for (i = 0; i < 4; i++) { var fx = i < 2 ? 5.2 : -4.6, fz = (i % 2 ? -1 : 1) * 2.5;
        b.tube([FUR, LT], [fx - 1.5, 1.1, fz], [fx + 2.6, .8, fz], [[0, .95], [1, .7]], 6); b.ball(LT, fx + 2.9, .7, fz, .9, .55, .75, 6, 3); }
    }
    var g = new T.Group(), geoD = b.build(false, 62); g.add(new T.Mesh(geoD, vcMat())); g.userData.own = geoD;
    return g;
  }

  /* -------------------------------------------------------------------- props */
  function rnd(seed) { var s = seed; return function () { s = (s * 16807 + 11) % 2147483647; return (s & 0xffff) / 0xffff; }; }
  function one(g, key, make, mat) { var m = new T.Mesh(geo(key, make), mat || vcMat()); g.add(m); return m; }
  function wob(k) { return function (p) { var h = Math.sin(p[0] * 12.9898 + p[1] * 78.233 + p[2] * 37.719) * 43758.5453; h -= Math.floor(h); var h2 = Math.sin(h * 91.7) * 4375.85; h2 -= Math.floor(h2); p[0] += (h - .5) * k; p[1] += (h2 - .5) * k * .7; p[2] += (.5 - h) * k * .8 + (h2 - .5) * k * .5; }; }

  function oakGeo(v) {
    var sg = low() ? 6 : 8, nr = low() ? 4 : 5;
    return geo('oak' + v + sg, function () {
      var b = new B(), r = rnd(71 + v * 977), DG = [0x28522a, 0x244a27, 0x2c582b, 0x26502d], LG = [0x3f7434, 0x386c32, 0x487c38, 0x3c7038], i, a, d, sx, sy, BK = 0x4b3b2b, BK2 = 0x33271c;
      b.tube([BK2, BK, BK, BK], [0, 0, 0], [(r() - .5) * 2, 18.5, (r() - .5) * 2], [[0, 5.6], [.07, 4.3], [.3, 3.3], [1, 2.9]], sg);
      var a0 = r() * 6.28, n = 4;
      var blob = function (x, y, z, rx, ry, rz, k) {
        var dk = DG[(v + k) % 4], lt = LG[(v + k) % 4];
        b.ball(function (i, j, yy) { return mixc(dk, lt, clamp(yy * .62 + .46, 0, 1)); }, x, y, z, rx, ry, rz, sg, nr, wob(1.5));
      };
      for (i = 0; i < 3; i++) { a = a0 + i * 2.094 + .5; b.tube([BK, BK2], [0, 15.5, 0], [Math.cos(a) * 12, 23.5, Math.sin(a) * 12], [[0, 2], [1, .9]], 5); }
      blob((r() - .5) * 4, 27, (r() - .5) * 4, 17.5, 8.6, 16.5, 0);
      for (i = 0; i < n; i++) {
        a = a0 + i * 6.283 / n + (r() - .5) * .5; d = 13.5 + r() * 3.5; sx = 12.5 + r() * 3; sy = 6 + r() * 1.6;
        blob(Math.cos(a) * d, 21.5 + r() * 3.5, Math.sin(a) * d, sx, sy, sx * (.85 + r() * .25), i + 1);
      }
      a = a0 + .8; blob(Math.cos(a) * 5, 32 + r() * 1.5, Math.sin(a) * 5, 11, 5.6, 10.5, 2);
      for (i = 0; i < 5; i++) {                    // Spanish moss
        a = a0 + i * 1.257 + r() * .9; d = 14 + r() * 10; sx = Math.cos(a) * d; sy = Math.sin(a) * d;
        var top = 19.5 + r() * 1.5, len = 5 + r() * 4.5, w = 1.5 + r() * 1.2, mc = i & 1 ? 0x8d9c7e : 0x7c8c70, mc2 = 0x9aa88c;
        b.quad([mc, mc, mc2, mc2], [sx - w, top, sy], [sx + w, top, sy], [sx + w * .4, top - len, sy + .5], [sx - w * .4, top - len, sy + .5]);
        b.quad([mc, mc2, mc2, mc], [sx - w, top, sy], [sx - w * .4, top - len, sy + .5], [sx + w * .4, top - len, sy + .5], [sx + w, top, sy]);
      }
      return b.build(false, 70);
    });
  }
  var oakN = 0;
  function oak(r) {
    r = r || 30;
    var g = new T.Group(), m = new T.Mesh(oakGeo(oakN++ % 3), vcMat()), k = r / 30;
    m.scale.set(k, .72 + .28 * k, k); m.rotation.y = (oakN * 2.4) % 6.283; g.add(m);
    return g;
  }
  function cypress(r) {
    r = r || 14;
    var g = new T.Group(), m = one(g, 'cypress', function () {
      var b = new B(), sg = low() ? 6 : 8, F = [[1.2, .68, .34, 0x1e3f28, 0x3f7044], [1.72, .54, .32, 0x22452b, 0x467a48], [2.18, .4, .3, 0x264a2e, 0x4f844c], [2.62, .24, .36, 0x2a5032, 0x5a8e52]], i;
      b.tube([0x4a382a, 0x5a4636, 0x5a4636, 0x4e3d30], [0, 0, 0], [0, 2.3, 0], [[0, .38], [.1, .2], [.4, .12], [1, .04]], sg);
      for (i = 0; i < 4; i++) (function (f) { b.ball(function (a, c, y) { return mixc(f[3], f[4], clamp(y * .6 + .45, 0, 1)); }, 0, f[0], 0, f[1], f[2], f[1], sg, 4, wob(.07)); })(F[i]);
      return b.build(false, 70);
    });
    m.scale.setScalar(r);
    return g;
  }
  function palm(r) {
    r = r || 14;
    var g = new T.Group();
    one(g, 'palmT', function () {
      var b = new B(), rings = [], cols = [], i, j, n = 7;
      for (i = 0; i <= n; i++) { var t = i / n, cx = Math.sin(t * 1.5) * 2.2, y = t * 40, rr = lerp(2.0, 1.05, t) + (i === 0 ? .7 : 0) + (i % 2 ? .12 : 0), ring = []; for (j = 0; j < 7; j++) ring.push([cx + Math.cos(j * .8976) * rr, y, Math.sin(j * .8976) * rr]); rings.push(ring); cols.push(i % 2 ? 0x8a7354 : 0x75603f); }
      b.skin(rings, cols, true);
      b.ball(0x5a4a30, 2.2, 40.2, 0, 2.3, 2, 2.3, 7, 4);
      return b.build(false, 60);
    });
    var f = one(g, 'palmF', function () {
      var b = new B(), i, k, a, q, gr = [0x3f8a3a, 0x357a33, 0x4a963f], un = 0x2c6a2e, N = 9;
      for (i = 0; i < N; i++) {
        a = i * 6.283 / N + (i % 2) * .15; q = [0, 0, 0]; var pit = .55 - (i % 3) * .14, w = .15;
        for (k = 0; k < 4; k++) { var w2 = k === 3 ? .02 : k === 0 ? .34 : .3 - k * .06; q = b.blade(mixc(gr[i % 3], 0x9ac05a, k * .08), un, q, a, pit, .33, w, w2); pit -= .42 + (i % 2) * .08; w = w2; }
      }
      for (i = 0; i < 5; i++) { a = i * 6.283 / 5 + .4; q = b.blade(gr[2], un, [0, .02, 0], a, 1.0, .34, .1, .22); q = b.blade(gr[0], un, q, a, .3, .3, .22, .14); b.blade(gr[0], un, q, a, -.5, .26, .14, .02); }
      return b.build(false, 50);
    });
    f.position.set(2.2, 40.6, 0); f.scale.setScalar(r);
    return g;
  }
  function lamp() {
    var g = new T.Group(), IRON = 0x1e2422, IR2 = 0x2c3431;
    one(g, 'lamp', function () {
      var b = new B(), i;
      b.m(.5, 0);
      b.tube([IRON, IR2, IR2, IRON, IR2], [0, 0, 0], [0, 4.2, 0], [[0, 2.3], [.25, 2.1], [.55, 1.2], [.8, 1.25], [1, .85]], 8);
      b.tube([IR2, IRON, IRON, IR2, IR2], [0, 4.2, 0], [0, 30, 0], [[0, .85], [.04, .68], [.88, .5], [.93, .95], [1, 1.15]], 7);
      b.box(IRON, -.3, .3, 26.6, 27.2, -3.4, 3.4);
      for (i = 0; i < 4; i++) { var a = i * HP + .785, c = Math.cos(a), s = Math.sin(a); b.tube(IRON, [c * 1.55, 30, s * 1.55], [c * 2.75, 36.3, s * 2.75], [[0, .2], [1, .2]], 3); }
      b.tube([IRON, IR2, IRON, IRON], [0, 36.2, 0], [0, 39.4, 0], [[0, 3.6], [.3, 2.2], [.8, .7], [1, .25]], 8);
      b.ball(IR2, 0, 39.9, 0, .6, .7, .6, 6, 3);
      return b.build(false, 55);
    });
    var bulb = new T.Mesh(geo('lampBulb', function () { return new B().tube(W, [0, 30.1, 0], [0, 36.2, 0], [[0, 1.5], [1, 2.7]], 4, 1, 1).build(false, 20); }), basic(0xffd088));
    bulb.rotation.y = .785; g.add(bulb); g.userData.bulb = bulb;
    return g;
  }
  function tomb() {
    var g = new T.Group();
    one(g, 'tomb', function () {
      var b = new B(), S1 = 0xe9e7df, S2 = 0xd3d1c8, S3 = 0xbdbbb2;
      b.bz(S3, -10, 10, 0, 2, 11, 'd');
      b.bz(S1, -9, 9, 2, 16, 10, 'd');
      b.hex(S2, -9.8, 9.8, -9.8, 9.8, 16, 21.5, -10.8, 10.8, 0, 0, '');    // pitched top (gable toward +X)
      b.bz(0x9c9a92, 9, 9.25, 4, 13.5, 5.5, 'b');                          // closure tablet
      b.bz(0x8f8d86, 9.25, 9.5, 2, 3.2, 6.5, 'b');
      b.box(S1, 8.6, 9.6, 21.2, 26.2, -.5, .5, 'd');                       // cross
      b.box(S1, 8.6, 9.6, 23.6, 24.6, -1.9, 1.9);
      return b.build();
    });
    return g;
  }
  function cart() {
    var g = new T.Group();
    one(g, 'cart', function () {
      var b = new B(), R2 = 0xc9241f, i;
      b.bz(R2, -11, 11, 5, 13, 7);
      b.bz(0xf3d23a, -9, 9, 7.5, 10.5, 7.15, 'udfb');                      // yellow sign panel
      b.bz(0xbfc3c6, -10.2, 10.2, 13, 13.7, 6.2, 'd');                     // steel top
      b.bz(0x8f9396, 2, 8, 13.7, 15.2, 3.5, 'd');                          // steam pan
      b.box(DARK, 9, 10, 0, 5, -.6, .6, 'ud');                             // front leg
      b.box(DARK, -15, -11, 11, 11.8, -6, -5.2); b.box(DARK, -15, -11, 11, 11.8, 5.2, 6); // push handles
      for (i = -1; i <= 1; i += 2) {
        b.add(TYRE, cyl(4.6, 4.6, 1.4, 8, true), -5, 4.6, i * 7.8, HP, 0, 0);
        b.add(TYRE, new T.CircleGeometry(4.6, 8), -5, 4.6, i * 8.5, 0, i > 0 ? 0 : Math.PI, 0);
        b.add(HUB, new T.CircleGeometry(2.4, 5), -5, 4.6, i * 8.65, 0, i > 0 ? 0 : Math.PI, 0);
      }
      b.add(0x9a9da0, cyl(.4, .4, 15, 4, true), -1, 20.5, 0);              // umbrella pole
      var um = new T.ConeGeometry(14, 5.5, 8, 1, true).toNonIndexed(), a = um.attributes.position, k, tri;
      for (k = 0; k < a.count; k += 3) {                                   // red-and-white gores
        tri = [];
        for (i = 0; i < 3; i++) tri.push([a.getX(k + i) - 1, a.getY(k + i) + 29.2, a.getZ(k + i)]);
        var mz = (tri[0][2] + tri[1][2] + tri[2][2]) / 3, mx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3 + 1;
        var seg = Math.floor((Math.atan2(mz, mx) + Math.PI) / (Math.PI / 4) + .001) % 8, cc = seg % 2 ? 0xf4f1ea : 0xd42a24;
        b.tri(cc, tri[0], tri[1], tri[2]); b.tri(seg % 2 ? 0xd2cfc8 : 0xa81f1b, tri[0], tri[2], tri[1]);
      }
      um.dispose();
      return b.build();
    });
    return g;
  }
  function ferry() {
    var g = new T.Group();
    one(g, 'ferry', function () {
      var b = new B(), WH = 0xf0eee6, WH2 = 0xdcdad2, RD = 0xb3241f, i;
      b.hz(0x2a2d33, -34, 34, -38, 38, 0, 3, 19, 22, 'u');                 // hull
      b.hz(RD, -38, 38, -38, 38, 3, 5, 22, 22, 'd');                       // red sheer strake
      b.bz(0x5e6368, -38, 38, 5, 5.2, 22, 'dfbrl');                        // open car deck
      b.pair(WH, -26, 26, -26, 26, 5, 14, 14.5, 22, 14.5, 22, 'd');        // side houses
      b.pair(GLASS, -22, 22, -22, 22, 8.5, 11.5, 22, 22.1, 22, 22.1, 'ud');
      b.bz(WH2, -28, 28, 14, 15.6, 22.6);                                  // upper deck bridging the car lane
      b.bz(RD, -28.2, 28.2, 15.6, 16.4, 22.8, 'ud');
      b.bz(WH, -7, 9, 15.6, 22.5, 8, 'd');                                 // pilot house
      b.bz(GLASS, -7.15, 9.15, 18.6, 21.2, 8.15, 'ud');
      b.bz(RD, -8, 10, 22.5, 23.5, 9, 'd');
      b.add(0x23252a, cyl(2.6, 2.9, 9, 6), -15, 20.1, 0);                  // stack
      b.add(RD, cyl(2.9, 2.9, 2, 6, true), -15, 22.5, 0);
      for (i = -1; i <= 1; i += 2) b.box(0xe6c84a, i * 37 - .5, i * 37 + .5, 5, 9, -1, 1, 'd');  // ramp bollards
      return b.build();
    });
    return g;
  }
  function steamboat() {
    var g = new T.Group();
    one(g, 'steamboat', function () {
      var b = new B(), WH = 0xf2efe6, WH2 = 0xe2ddcf, DK = 0x2a2d33, RD = 0xb3241f, GLD = 0xd4af5a, i;
      b.hz(DK, -58, 58, -58, 58, 0, 4.4, 13, 15.5, 'u');                    // hull, flaring out from keel to deck
      b.bz(RD, -58, 58, 4.4, 6, 15.5);                                      // red sheer strake
      b.bz(WH, -54, 54, 6, 13.6, 13.6, 'd');                                // main deck cabins
      for (i = -50; i <= 50; i += 8) b.box(GLASS, i - 1.6, i + 1.6, 8, 11.6, 13.62, 13.72, 'd');  // cabin window strip, both sides
      b.bz(0x3a3d44, -54, 54, 13.6, 14.2, 13.7, 'ud');                      // deck trim band
      b.bz(WH2, -46, 44, 14.2, 20.6, 10.6, 'd');                            // boiler/texas deck
      for (i = -42; i <= 42; i += 9) b.box(GLASS, i - 1.4, i + 1.4, 15.4, 18.6, 10.62, 10.72, 'd');  // texas deck windows, both sides
      for (i = -1; i <= 1; i += 2) b.bz(0x1f2226, i * 20 - 2.4, i * 20 + 2.4, 20.6, 33, 2.4, 'd'); // twin stacks
      for (i = -1; i <= 1; i += 2) b.add(GLD, cyl(2.8, 2.8, 1.2, 8, true), i * 20, 33.6, 0, HP, 0, 0); // stack crowns
      b.bz(WH2, -9, 9, 20.6, 26.4, 7.2, 'd');                               // pilot house
      b.bz(GLASS, -8.6, 8.6, 23, 25.8, 7.3, 'udfb');
      b.bz(RD, -10, 10, 26.4, 27.3, 8, 'd');                                // pilot house roof
      b.box(GLD, -.4, .4, 27.3, 36, -.4, .4, 'd');                          // jackstaff
      for (i = -1; i <= 1; i += 2) b.beam(DK, -52, 2, -42, 2, i * 14.2, 1.1); // paddlebox stay
      return b.build();
    });
    var paddleMesh = one(g, 'steamboatPaddle', function () {
      // built centered on the hub (local 0,0) so it can spin about its own axle (rotation.z) instead of the boat's origin
      var b = new B(), DK = 0x3a2a1f, RD = 0xb3241f, N = 12, R = 10.6, a, ca, sa, i;
      for (i = -1; i <= 1; i += 2) {
        b.add(RD, cyl(10.8, 10.8, 1.6, 10, true), 0, 0, i * 16.2, HP, 0, 0); // paddlebox housing face
        for (a = 0; a < N; a++) { ca = Math.cos(a * 6.2832 / N); sa = Math.sin(a * 6.2832 / N); b.beam(DK, ca * (R - 3), sa * (R - 3), ca * (R + 2), sa * (R + 2), i * 16.2, 1.8); } // paddle blades around the rim
        for (a = 0; a < N; a++) { ca = Math.cos(a * 6.2832 / N); sa = Math.sin(a * 6.2832 / N); b.beam(DK, ca * (R - 3), sa * (R - 3), ca * (R - 3) * .55, sa * (R - 3) * .55, i * 16.2, 1.3); } // hub spokes tying the blades to the axle
      }
      return b.build();
    });
    paddleMesh.position.set(-46, 9.4, 0);
    return g;
  }
  function boat(colorHex) {
    var g = new T.Group();
    one(g, 'boatH', function () {
      return new B().add(W, cyl(1, .55, 4, 6), 0, 1.6, 0, 0, HP / 3 * 0, 0, 14, 1, 4.6).build();
    }, lam(colorHex == null ? 0x2a5a8c : colorHex));
    one(g, 'boatT', function () {
      var b = new B();
      b.add(0xe9e2cc, new T.CircleGeometry(1, 6), 0, 3.66, 0, -HP, 0, 0, 13.2, 4.2, 1);   // deck
      b.hz(0xf2efe6, -5, 3, -4.2, 2, 3.6, 5.8, 2.6, 2.1, 'd');             // cuddy
      b.bz(GLASS, -3.6, 1.6, 4.3, 5.2, 2.55, 'udfb');
      b.bz(0xd9d6cc, 2.7, 3.3, 3.6, 33, .3, 'd');                          // bare mast
      b.bz(0xd9d6cc, -8.5, 2.7, 8.2, 8.8, .28);                            // boom
      b.bz(0x8a5a2a, -12.6, -11.8, 3.6, 5.4, .3, 'd');                     // tiller post
      return b.build();
    });
    return g;
  }
  function barge() {
    var g = new T.Group();
    one(g, 'barge', function () {
      var b = new B(), HL = 0x3c3f45, DK = 0x5a5d63, RUST = 0x8a5a3a, i;
      b.bz(HL, -64, 64, 0, 3.2, 17, 'u');                                  // low flat hull
      b.bz(RUST, -64, 64, 3.2, 4.4, 17, 'd');                              // rust waterline band
      b.bz(DK, -62, 62, 4.4, 5.4, 16.4, 'ud');                             // deck plating
      for (i = -3; i <= 3; i++) b.box(RUST, i * 17 - 7.6, i * 17 + 7.6, 5.4, 12.4, -13, 13, 'd'); // stacked cargo containers
      for (i = -1; i <= 1; i += 2) b.box(0x23252a, -64, -58, 5.4, 9.4, i * 14.4, i * 14.4 + .4, 'd'); // bollards fore/aft
      return b.build();
    });
    return g;
  }
  function ferris() {
    var g = new T.Group(), R = 34, AX = 41, wheel = new T.Group();
    one(g, 'ferrisBase', function () {
      var b = new B(), ST = 0xd9dde2, z, s;
      for (z = -1; z <= 1; z += 2) for (s = -1; s <= 1; s += 2)
        b.add(ST, new T.BoxGeometry(1.8, 45, 1.8), s * 10.5, AX / 2, z * 6.5, 0, 0, s * .49);
      b.box(0x8a8e94, -24, 24, 0, 1.6, -9, 9, 'd');
      b.add(0x8a8e94, cyl(1.3, 1.3, 16, 6), 0, AX, 0, HP, 0, 0);
      return b.build();
    });
    wheel.position.set(0, AX, 0); g.add(wheel);
    one(wheel, 'ferrisWheel', function () {
      var b = new B(), i, a, z, N = 12, seg = 2 * R * Math.sin(Math.PI / N) + .6, GC = [0xff5fa8, 0x22c4c0, 0x9a4bd8];
      for (z = -1; z <= 1; z += 2) for (i = 0; i < N; i++) {
        a = i * 6.2832 / N; var a2 = (i + 1) * 6.2832 / N;
        b.beam(GOLD, Math.cos(a) * R, Math.sin(a) * R, Math.cos(a2) * R, Math.sin(a2) * R, z * 3.6, 1.4);
        if (i < N / 2) b.beam(i % 2 ? 0xf2efe6 : 0xf0cf6a, -Math.cos(a) * R, -Math.sin(a) * R, Math.cos(a) * R, Math.sin(a) * R, z * 3.6, .75);
      }
      for (i = 0; i < N; i++) {
        a = i * 6.2832 / N;
        b.add(GC[i % 3], new T.OctahedronGeometry(1, 0), Math.cos(a) * R, Math.sin(a) * R, 0, 0, 0, a, 3.6, 3.6, 3.0);
      }
      b.add(0xd42a6a, cyl(3.4, 3.4, 9, 8), 0, 0, 0, HP, 0, 0);
      return b.build();
    });
    g.userData.wheel = wheel;
    return g;
  }
  function statue() {
    var g = new T.Group();
    one(g, 'statue', function () {
      var b = new B(), ST = 0xc9c5b8, ST2 = 0xaeaa9e, BZ = 0x4f8f78, BZ2 = 0x437c68, BZ3 = 0x5a9c84, s;
      b.bz(ST2, -8, 8, 0, 2, 5.5, 'd');
      b.hz(ST, -6.4, 6.4, -5.8, 5.8, 2, 11, 4, 3.5, 'd');
      b.bz(ST2, -6.8, 6.8, 11, 12.2, 4.3);
      b.bz(BZ, -5, 4.6, 17, 21, 1.9);                                      // horse barrel
      for (s = -1; s <= 1; s += 2) {
        b.box(BZ2, -4.8, -3.6, 12.2, 17.4, s * 1.2 - .6, s * 1.2 + .6, 'ud');
        b.box(BZ2, 2.6, 3.8, 12.2, 17.4, s * 1.2 - .6, s * 1.2 + .6, 'ud');
      }
      b.add(BZ, new T.BoxGeometry(2.4, 6, 2.2), 5.4, 22.2, 0, 0, 0, -.55);  // neck
      b.add(BZ3, new T.BoxGeometry(4.2, 2, 1.9), 8.2, 24.2, 0, 0, 0, -.35); // head
      b.add(BZ2, new T.BoxGeometry(1, 5, 1), -5.6, 18.6, 0, 0, 0, -.3);     // tail
      b.bz(BZ3, -1.8, 1.2, 21, 26, 1.5, 'd');                              // rider
      b.bz(BZ3, -1.4, .9, 26, 28.4, 1.2, 'd');
      b.bz(BZ2, -2.2, 1.6, 28.3, 28.9, 2, '');                             // hat
      b.pair(BZ2, -.8, .8, -.8, .8, 17.2, 21.4, 1.9, 2.8, 1.9, 2.8, 'u');  // rider legs
      b.add(BZ3, new T.BoxGeometry(3.6, .9, .9), 1.6, 26.6, 1.9, 0, 0, .9); // raised arm
      return b.build();
    });
    return g;
  }
  function chair() {
    var g = new T.Group();
    one(g, 'chair', function () {
      var b = new B(), O = 0xf07a18, O2 = 0xd96510, O3 = 0xff9434;
      b.bz(O2, -5, 5.5, 1.5, 6, 6.5);
      b.bz(O3, -3, 5.9, 6, 7.6, 4.2, 'd');                                 // seat cushion
      b.hz(O, -5.6, -2.6, -6.6, -3.6, 6, 14, 6.5, 6.2, 'd');               // raked back
      b.pair(O, -4, 5.5, -4, 5.5, 6, 10, 4.3, 6.6, 4.3, 6.6, 'd');         // arms
      b.pair(0x3a2a1a, -4.6, 5, -4.6, 5, 0, 1.5, 4.4, 5.8, 4.4, 5.8, 'ud'); // plinth feet
      return b.build();
    });
    return g;
  }
  function pickup(kind) {
    var g = new T.Group(), m, k = String(kind || 'cash'), DC = [[0xe9b92e, 0xffe58a], [0x7a3fac, 0xb98be0], [0x1f9a52, 0x7ad69a]];
    if (k.indexOf('dbl') === 0) {
      var n = (+k.charAt(3) || 0) % 3;
      m = one(g, 'pk_dbl' + n, function () {
        var b = new B();
        b.add(DC[n][0], cyl(5, 5, 1.5, 12), 0, 0, 0, HP, 0, 0);
        b.add(DC[n][1], new T.CircleGeometry(3.3, 6), 0, 0, .8, 0, 0, 0);
        b.add(DC[n][1], new T.CircleGeometry(3.3, 6), 0, 0, -.8, 0, Math.PI, 0);
        return b.build();
      });
    } else if (k === 'health') {
      m = one(g, 'pk_health', function () {
        var b = new B(), BUN = 0xd9a85c, BUN2 = 0xe8be78;
        b.hz(BUN, -5, 5, -5.6, 5.6, -2.6, -.8, 2.2, 2.7);
        b.bz(0x3f9a3a, -5.9, 5.9, -.8, -.1, 3.1, 'd');                     // lettuce
        b.bz(0xc8322a, -5.3, 5.3, -.1, .6, 2.9, 'd');                      // tomato
        b.bz(0x8a5a34, -5.5, 5.5, .6, 1.3, 2.6, 'd');                      // roast beef
        b.hz(BUN2, -5.6, 5.6, -4.6, 4.6, 1.3, 3.2, 2.7, 1.9, 'd');
        return b.build();
      });
      m.rotation.z = .25;
    } else if (k === 'item') {
      m = one(g, 'pk_item', function () {
        var b = new B();
        var purple = 0x61278d, green = 0x008657, gold = 0xffc440, brass = 0xa76422, plum = 0x381849;
        // Reinforced base.
        b.bz(plum, -3.80, 3.80, -4.00, -3.50, 2.38);
        // Purple satchel body.
        b.bz(purple, -4.00, 4.00, -3.50, 0.75, 2.50);
        // Gold piping.
        b.bz(gold, -4.00, 4.00, 0.75, 1.10, 2.58);
        // Green folded top.
        b.bz(green, -4.00, 4.00, 1.10, 2.20, 2.50);
        // Dark upper seam.
        b.bz(plum, -3.75, 3.75, 2.20, 2.45, 2.18);
        // Raised brass handle.
        for (var hs = -1; hs <= 1; hs += 2) {
          var hx = 1.58 * hs;
          b.bz(brass, hx - .30, hx + .30, 2.45, 3.48, .40);
        }
        b.bz(gold, -1.88, 1.88, 3.48, 4.00, .42);
        // Gold fleur-de-lis on both broad faces.
        b.bz(gold, -.22, .22, -2.56, .40, 2.63);
        b.bz(gold, -.44, .44, -1.05, .01, 2.66);
        b.bz(gold, -.92, .92, -2.06, -1.71, 2.69);
        b.bz(gold, -.53, .53, -2.88, -2.53, 2.66);
        for (var fs = -1; fs <= 1; fs += 2) {
          var fx = fs * 1.2;
          b.bz(gold, fx - .50, fx + .50, -1.13, -.58, 2.63);
          b.bz(gold, fx * .62 - .23, fx * .62 + .23, -1.71, -1.12, 2.66);
          b.bz(gold, fx * 1.24 - .21, fx * 1.24 + .21, -1.48, -1.13, 2.63);
        }
        return b.build();
      }, vcGlow());
    } else if (k === 'gun') {
      m = one(g, 'pk_gun', function () {
        var b = new B(), GM = 0x26272c, GM2 = 0x3a3c44;
        b.bz(GM2, -3.5, 5.5, 1, 3.4, .9);                                  // slide
        b.add(GM, new T.BoxGeometry(2.6, 5.4, 1.6), -2.9, -1.2, 0, 0, 0, .22);  // grip
        b.bz(GM, -1.2, 1.6, -.6, 1, .5, 'u');                              // trigger guard
        b.bz(0x6a4a2a, -3.9, -1.9, -3.4, -.2, .95, 'udfb');
        return b.build();
      });
      m.rotation.z = .2;
    } else {
      m = one(g, 'pk_cash', function () {
        var b = new B();
        b.bz(0x2f9a4a, -5, 5, -1.7, 1.7, 2.8);
        b.bz(0x4cc06a, -4.3, 4.3, 1.7, 1.9, 2.1, 'dfbrl');
        b.bz(0xefe9d2, -1.3, 1.3, -1.85, 1.9, 2.95);                       // paper band
        return b.build();
      });
      m.rotation.set(.2, 0, .3);
    }
    m.position.y = 10;
    g.userData.kind = k;
    return g;
  }
  function marker(colorHex, radius) {
    var h = hexOf(colorHex == null ? 0xffd23a : colorHex), r = radius || 20, g = new T.Group();
    var rm = MAT['mr' + h] || (MAT['mr' + h] = new T.MeshBasicMaterial({ color: h, transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide }));
    var bm = MAT['mb' + h] || (MAT['mb' + h] = new T.MeshBasicMaterial({ color: h, transparent: true, opacity: .22, depthWrite: false, side: T.DoubleSide }));
    var ring = new T.Mesh(geo('mkRing', function () { var q = new T.RingGeometry(.8, 1, 24, 1); q.rotateX(-HP); return q; }), rm);
    var beam = new T.Mesh(geo('mkBeam', function () { var q = new T.CylinderGeometry(.62, .8, 1, 12, 1, true); q.translate(0, .5, 0); return q; }), bm);
    ring.position.y = .4; ring.scale.set(r, 1, r); ring.renderOrder = 2;
    beam.scale.set(r, 160, r); beam.renderOrder = 3;
    g.add(ring, beam);
    g.userData.ring = ring; g.userData.beam = beam;
    return g;
  }

  /* ---------------------------------------------------------------- materials
   * Shared lit materials for baked geometry. The fx attribute carries (gloss, emissive):
   * gloss scales specular + sky reflection per vertex, emissive makes lamps glow by themselves. */
  var UEMI = { value: 1 }, UNIGHT = { value: 0 };
  function patchMat(m, phong) {
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uEmi = UEMI; sh.uniforms.uWin = UNIGHT;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fx;\nvarying vec2 vFx;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx = fx;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFx;\nuniform float uEmi;\nuniform float uWin;').replace('#include <color_fragment>', '#include <color_fragment>\nif (vFx.y > 1.0) diffuseColor.rgb = mix(mix(vec3(0.035, 0.115, 0.16), diffuseColor.rgb, 0.16), diffuseColor.rgb, clamp(uWin * (vFx.y - 1.0), 0.0, 1.0));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (vFx.y > 1.0 ? (vFx.y - 1.0) * uWin * 1.5 : vFx.y * uEmi);');
      if (phong) sh.fragmentShader = sh.fragmentShader.replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nspecularStrength *= vFx.x;');
    };
    return m;
  }
  function envTexture() {
    if (MAT.env) return MAT.env;
    var c = document.createElement('canvas'); c.width = 256; c.height = 128; var x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128), i, r = rnd(977);
    g.addColorStop(0, '#3f78c4'); g.addColorStop(.3, '#86b4e2'); g.addColorStop(.47, '#f3ead6'); g.addColorStop(.5, '#d9c9aa'); g.addColorStop(.52, '#4a4238'); g.addColorStop(.7, '#2a2622'); g.addColorStop(1, '#141210');
    x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    for (i = 0; i < 26; i++) { var w = 6 + r() * 16, h = 4 + r() * 16; x.fillStyle = ['#6b5a4c', '#8a6f5a', '#4f5660', '#7d7468', '#5a4a44'][i % 5]; x.fillRect(r() * 256, 64 - h, w, h + 2); }
    var s = x.createRadialGradient(70, 26, 1, 70, 26, 30); s.addColorStop(0, 'rgba(255,250,235,1)'); s.addColorStop(.25, 'rgba(255,244,214,.55)'); s.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = s; x.fillRect(30, 0, 90, 70);
    var t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; t.encoding = T.sRGBEncoding; MAT.env = t; return t;
  }
  function matLit() { return MAT.lit || (MAT.lit = patchMat(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), false)); }
  function matCar() { return MAT.car || (MAT.car = patchMat(new T.MeshPhongMaterial({ vertexColors: true, specular: 0x8a8a8a, shininess: 70, envMap: envTexture(), reflectivity: .3, combine: T.MixOperation }), true)); }

  window.G3M = {
    matLit: matLit, matCar: matCar, uEmi: UEMI, uNight: UNIGHT,
    car: car, ped: ped, posePed: posePed, busker: busker, dog: dog,
    oak: oak, cypress: cypress, palm: palm, lamp: lamp, tomb: tomb, cart: cart, ferry: ferry, boat: boat, steamboat: steamboat, barge: barge, ferris: ferris,
    statue: statue, chair: chair, pickup: pickup, marker: marker,
    CAR_TYPES: Object.keys(CARS),
    _stats: function () { return { geometries: Object.keys(GEO).length + Object.keys(BP).length * 4, materials: Object.keys(MAT).length }; }
  };
})();

/* Part 4: adapter */
/* ---------------------------------------------------------------- Astra's models behind the G3M exports
 * GPTS is in metres; the game is 14.44 units to the metre for people, and its lots are toy-sized, so plants,
 * the streetcar and the houses are fitted to the footprints here. 'glow' parts get fx.y = 2 (lit at night). */
(function () {
  'use strict';
  var T = window.THREE, S = window.GPTS, S2 = window.GPTS2 || {}, S3 = window.GPTS3 || {}, M = window.G3M, K = 26 / 1.8, OLD = {}, CACHE = {}, k;
  if (!S || !M) return;
  for (k in M) OLD[k] = M[k];
  function low() { return !!(window.G && window.G.lowSpec); }
  function memo(key, make) { return CACHE[key] || (CACHE[key] = make()); }
  function white() { return CACHE.white || (CACHE.white = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: T.DoubleSide })); }
  function each(o, f) { o.traverse(function (m) { if (m.isMesh) f(m); }); return o; }
  function setFx(g, gl, em) { var n = g.attributes.position.count, a = new Float32Array(n * 2), i; for (i = 0; i < n; i++) { a[i * 2] = gl; a[i * 2 + 1] = em; } g.setAttribute('fx', new T.BufferAttribute(a, 2)); }
  function prep(o, glow, gl) { return each(o, function (m) { m.material = white(); setFx(m.geometry, m.name === 'glow' ? 0 : (gl || 0), m.name === 'glow' ? glow : 0); }); }
  function share(key, make) { var src = memo(key, make), g = new T.Group(); g.add(src.clone()); return g; }     // geometry is shared, never disposed

  /* plants: r keeps the caller's radius; low canopies are lifted so the camera drives under them */
  M.OAK_R = function (r) { return Math.min(96, r * 2.3); };
  M.OAK_Y = function (r) { return 44 + 24 * Math.min(1, r / 37); };                    // underside of the leaves
  M.oak = function (r, v, far) {
    v = (v || 0) % 5; var lo = far ? 2 : low() ? 1 : 0, R = M.OAK_R(r), yb = M.OAK_Y(r);
    var g = share('oak' + v + lo, function () { return prep(lo === 2 && S3.oakFar ? S3.oakFar(v + 1) : lo && S3.oakNear ? S3.oakNear(v + 1) : S.oak(v + 1, !!lo), 0); });
    g.userData.warp = function (p) { p.x *= R / 10; p.z *= R / 10; p.y = p.y < 4.7 ? p.y * yb / 4.7 : yb + (p.y - 4.7) * R / 11; };
    return g;
  };
  M.palm = function (r, v) { v = (v || 0) % 4; var lo = low(), g = share('palm' + v + lo, function () { return prep(S.palm(v + 1, lo), 0); }); g.children[0].scale.setScalar(r * .72); return g; };
  M.cypress = function (r, v) { v = (v || 0) % 4; var lo = low(), g = share('cyp' + v + lo, function () { return prep(S.cypress(v + 1, lo), 0); }); g.children[0].scale.set(r * .62, r * .72, r * .62); return g; };
  M.azalea = function (s, v) { v = (v || 0) % 3; var g = share('aza' + v, function () { return prep(S.azalea(v + 1, true), 0); }); g.children[0].scale.setScalar(s); return g; };
  M.banana = function (s, v) { v = (v || 0) % 3; var g = share('ban' + v, function () { return prep(S.banana(v + 1, true), 0); }); g.children[0].scale.setScalar(s); return g; };
  M.lamp = function (far) { var lo = far ? 2 : low() ? 1 : 0, g = share('lamp' + lo, function () { return prep(lo === 2 && S3.lampFar ? S3.lampFar() : lo && S3.lampNear ? S3.lampNear() : S.lamp(!!lo), 2.6, .3); }); g.children[0].scale.set(7.6, 9.6, 6.6); return g; };

  M.carOld = OLD.car;
  M.car = function (type, col, wreck, lod) {
    var GC = window.GPTCARS, g, ud, n = {};
    if (GC && GC.TYPES.indexOf(type) >= 0) {                                              // Astra's cars, same outline in the 2D world
      var o = OLD.car(type, col, wreck), u = o.userData; g = GC.car(type, col, { wreck: !!wreck, low: !!lod }); ud = g.userData;
      each(g, function (m) { n[m.name] = m; var gl = m.name === 'paint' ? (wreck ? .1 : .8) : m.name === 'trim' ? .45 : .2; if (!m.geometry.attributes.fx) setFx(m.geometry, gl, m.name === 'glow' && !wreck ? .62 : 0); });
      ud.wheels = [n.wheel1, n.wheel0, n.wheel3, n.wheel2]; ud.head = []; ud.tail = []; ud.sirenR = n.sirenR || null; ud.sirenB = n.sirenB || null; ud.siren = wreck ? null : (u.siren || null);
      if (n.sirenR) { var bs = []; [n.sirenR, n.sirenB].forEach(function (m) { m.userData.noBake = !wreck; m.geometry.computeBoundingBox(); var b = m.geometry.boundingBox, c = b.getCenter(new T.Vector3()), z = b.getSize(new T.Vector3()); bs.push([c.x, c.y, c.z, z.x, z.y, z.z]); }); if (!wreck) ud.siren = bs; }
      ud.type = type; ud.L = u.L; ud.Wd = u.Wd; ud.H = u.H; ud.top = u.top; if (wreck) g.scale.y = .9;
      return g;
    }
    g = OLD.car(type, col, wreck); if (type !== 'streetcar' || wreck) return g;
    while (g.children.length) g.remove(g.children[0]);
    g.userData.wheels = [];
    var lo = low(), s = share('tram' + lo, function () { return prep(S.streetcar(lo), 2, .3); });
    s.children[0].scale.set(76 / 13.9, 8.6, 22 / 2.75); g.add(s); return g;
  };

  /* people: Astra's figure hung on the joints that posePed drives */
  function lum(c) { c = new T.Color(c); return c.r * .3 + c.g * .6 + c.b * .1; }
  function outfitOf(L) {
    var o = { skin: L.skin, hair: L.hair, top: L.jacket || L.shirt, bottom: L.pants, shoes: L.shoes }, h = 0, i, s = '' + L.shirt + L.pants + L.hair + L.skin;
    for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    o.outfit = L.jacket ? 'jacket' : 'shirt'; o.build = [.92, 1, 1.08, 1.2][h % 4];
    if (L.kind === 'cop' || L.castKey === 'COP' || (L.shirt === '#3a5fa8' && L.hat === '#1f2f5a')) { o.outfit = 'police'; o.hat = 'cap'; o.hatColor = L.hat; return o; }
    if (L.hat) { o.hat = lum(L.hat) > .4 ? 'straw' : (h >> 3) % 2 ? 'cap' : 'fedora'; o.hatColor = L.hat; }
    if (L.beads) { o.outfit = (h >> 2) % 3 ? 'shirt' : 'band'; return o; }
    if (!L.jacket && L.pants !== '#2b2b33' && L.pants !== '#2a1a0e') {                    // street crowd only: the cast keeps its own clothes
      i = (h >> 5) % 10;
      if (i < 3) { o.outfit = 'dress'; o.bottom = o.top; o.build = .88; } else if (i === 3) { o.outfit = 'coverall'; o.bottom = o.top; } else if (i === 4) { o.outfit = 'tracksuit'; o.bottom = o.top; } else if (i === 5) { o.outfit = 'suit'; o.bottom = o.top; }
    }
    return o;
  }
  M._outfitOf = outfitOf;
  /* the hero's jacket yoke, collar, knit waistband and cuffs, heel flashes (Astra) */
/*DH0*/
function dressHero(T, body, J, look) {
  const cream = '#f3e6c4', gold = '#e0a83a', red = '#cd422e';
  const hide = look.jacket || '#3a2a22', fold = '#684332';
  const hair = look.hair || '#1a1410', shine = '#634339';
  const batches = new Map();

  // Flat faces, batched by parent and colour.
  function tri(p, c, a, b, d) {
    if (!batches.has(p)) batches.set(p, new Map());
    const m = batches.get(p);
    if (!m.has(c)) m.set(c, []);
    m.get(c).push(...a, ...b, ...d);
  }

  function quad(p, c, a, b, d, e) {
    tri(p,c,a,b,d);
    tri(p,c,a,d,e);
  }

  function cap(p, c, r) {
    for (let i=2; i<r.length; i++)
      tri(p,c,r[0],r[i-1],r[i]);
  }

  function join(p, c, a, b) {
    for (let i=0; i<a.length; i++) {
      const j = (i+1)%a.length;
      quad(p,c,a[i],a[j],b[j],b[i]);
    }
  }

  // Horizontal sections, starting at the back.
  function ring(y, x, f, w, k=0) {
    return k ? [[x,y,k-w],[x,y,w-k],[x+k,y,w],[f-k,y,w],
                [f,y,w-k],[f,y,k-w],[f-k,y,-w],[x+k,y,-w]]
             : [[x,y,-w],[x,y,w],[f,y,w],[f,y,-w]];
  }

  // Blouson jacket with broad shoulders and a cinched waist.
  const belt = ring(.91,-.136,.127,.188,.034);
  const waist = ring(.975,-.136,.127,.188,.034);
  const puff = ring(1.026,-.146,.143,.214,.048);
  const back = ring(1.366,-.146,.135,.254,.055);
  const top = ring(1.429,-.107,.105,.23,.042);

  join(body,gold,belt,waist);
  join(body,hide,waist,puff);
  join(body,hide,puff,back);
  join(body,hide,back,top);
  cap(body,hide,top);

  // Rear panels use screen coordinates (right, up).
  const patch = (z,y) => [-.156,y,z];

  // Continuous cream V-shaped piping.
  for (const s of [-1,1]) {
    const a = s<0 ? -.197 : 0, b = s<0 ? 0 : .197;
    const line = z => 1.327 + .175*Math.abs(z);
    quad(body,cream,patch(a,line(a)),patch(b,line(b)),
         patch(b,line(b)+.023),patch(a,line(a)+.023));
  }

  // New Crescent emblem. The opening is real negative space.
  const moon = (z,y) => patch(z,1.196+y);
  const outer = [
    [.057,.1],[-.007,.116],[-.071,.094],[-.109,.05],
    [-.117,-.012],[-.093,-.072],[-.043,-.108],[.02,-.115],
    [.071,-.09],[.096,-.056]
  ];
  const inner = [
    outer[0],[.014,.088],[-.017,.067],[-.037,.034],
    [-.04,-.004],[-.025,-.041],[.004,-.064],[.036,-.073],
    [.067,-.07],outer[9]
  ];

  const o = outer.map(v=>moon(...v));
  const n = inner.map(v=>moon(...v));

  tri(body,cream,o[0],o[1],n[1]);
  for (let i=1; i<8; i++)
    quad(body,cream,o[i],o[i+1],n[i+1],n[i]);
  tri(body,cream,o[8],o[9],n[8]);

  const star = [];
  for (let i=0; i<10; i++) {
    const t = i*Math.PI/5, r = i%2 ? .029 : .064;
    star.push(moon(.058-r*Math.sin(t),.014+r*Math.cos(t)));
  }
  for (let i=0; i<10; i++)
    tri(body,gold,moon(.058,.014),star[i],star[(i+1)%10]);

  // Low stand collar with an exposed rolled edge.
  const lip = [
    [.079,1.421,-.132],
    [-.098,1.48,-.17],
    [-.173,1.488,-.054],
    [-.173,1.447,0],
    [-.173,1.488,.054],
    [-.098,1.48,.17],
    [.079,1.421,.132]
  ];

  const base = lip.map(([x,y,z])=>[x*.77,1.397,z*.79]);
  const lining = lip.map(([x,y,z])=>[x*.59,y+.002,z*.64]);

  for (let i=0; i<6; i++) {
    quad(body,fold,base[i],base[i+1],lip[i+1],lip[i]);
    quad(body,'#996345',lip[i],lip[i+1],lining[i+1],lining[i]);
  }

  const head = J.head, skin = look.skin || '#e0ac80';

  // The exposed back of the neck extends down inside the collar.
  const neck = [
    [-.028,-.09],[-.105,-.052],[-.105,.052],[-.028,.09]
  ];
  const lower = neck.map(([x,z])=>[x,-.046,z]);
  const upper = neck.map(([x,z])=>[x*1.12,.137,z*1.12]);

  for (let i=0; i<3; i++)
    quad(head,skin,lower[i],lower[i+1],upper[i+1],upper[i]);

  // Broad rolled forelock. The underside spans the full width.
  const spine = [
    [-.077,.286,0],
    null,
    null,
    [.241,.364,0],
    [.197,.41,0],
    [.121,.43,0],
    [.032,.374,0],
    [-.031,.326,0]
  ];

  const roll = s => [
    [-.067,.25,s*.102],
    [.082,.235,s*.126],
    [.194,.293,s*.109],
    [.224,.346,s*.099],
    [.187,.379,s*.103],
    [.12,.391,s*.11],
    [.035,.338,s*.119],
    [-.026,.286,s*.13]
  ];

  const left = roll(1), right = roll(-1);

  tri(head,hair,right[0],right[1],spine[0]);
  tri(head,hair,right[1],left[1],spine[0]);
  tri(head,hair,left[1],left[0],spine[0]);
  quad(head,hair,right[1],right[2],left[2],left[1]);
  tri(head,hair,right[2],right[3],spine[3]);
  tri(head,hair,right[2],spine[3],left[2]);
  tri(head,hair,spine[3],left[3],left[2]);

  for (const s of [-1,1]) {
    const face = (c,u,v,w) =>
      s>0 ? tri(head,c,u,v,w) : tri(head,c,w,v,u);

    const panel = (c,u,v,w,q) => {
      face(c,u,v,w);
      face(c,u,w,q);
    };

    // Low swept cap, cut up around the ears.
    const hem = [
      [-.139,.117,0],
      [-.129,.133,s*.081],
      [-.065,.173,s*.127],
      [.022,.186,s*.134],
      [.084,.215,s*.104],
      [.122,.237,0]
    ];

    const crown = [
      [-.136,.269,0],
      [-.113,.27,s*.084],
      [-.058,.276,s*.119],
      [.023,.278,s*.128],
      [.086,.278,s*.103],
      [.136,.278,0]
    ];

    for (let i=0; i<5; i++) {
      panel(hair,hem[i],hem[i+1],crown[i+1],crown[i]);
      face(hair,crown[i],crown[i+1],[0,.332,0]);
    }

    // Short tapered sideburn.
    face(hair,hem[3],[.046,.119,s*.127],hem[4]);

    // Short folded centre ridge, lit by the two opposing normals.
    face(hair,[-.152,.155,0],[-.115,.073,0],[-.136,.137,s*.037]);

    // Exposed ear wedge.
    const ear = [
      [-.094,.182,s*.119],
      [-.043,.109,s*.112],
      [.022,.174,s*.115],
      [-.044,.192,s*.127]
    ];

    for (let i=0; i<4; i++)
      face(skin,ear[i],ear[(i+1)%4],[-.041,.169,s*.157]);

    // Five-point transverse arc and swept comb streaks.
    const edge = s>0 ? left : right;
    const high = [.121,.421,s*.076];
    const rollLow = [.032,.369,s*.05];

    panel(hair,spine[3],spine[4],edge[4],edge[3]);

    face(hair,spine[4],spine[5],high);
    face(hair,spine[4],high,edge[4]);
    face(hair,edge[4],high,edge[5]);

    panel(hair,spine[5],spine[6],rollLow,high);
    face(shine,high,rollLow,edge[5]);
    face(hair,rollLow,edge[6],edge[5]);

    face(hair,spine[6],spine[7],rollLow);
    face(hair,spine[7],edge[7],rollLow);
    face(hair,rollLow,edge[7],edge[6]);

    panel(hair,spine[7],spine[0],edge[0],edge[7]);

    for (let i=1; i<7; i++)
      face(hair,edge[7],edge[i-1],edge[i]);

    // Squared, padded shoulders with wraparound sleeve stripes.
    const arm = s>0 ? J.shoulderL : J.shoulderR;
    const elbow = s>0 ? J.elbowL : J.elbowR;

    const low = ring(-.15,-.087,.087,.084);
    const stripe = ring(-.109,-.094,.094,.092);
    const pad = ring(.017,-.119,.112,.109);
    const lid = ring(.074,-.095,.094,.086);

    cap(arm,hide,low.slice().reverse());
    join(arm,cream,low,stripe);
    join(arm,hide,stripe,pad);
    join(arm,hide,pad,lid);
    cap(arm,fold,lid);
    join(elbow,gold,
         ring(-.268,-.057,.057,.058),
         ring(-.206,-.06,.06,.061));

    // Oversized high-tops with clipped toes and raised ankles.
    const knee = s>0 ? J.kneeL : J.kneeR;
    const white = '#fffaf0', denim = '#6387ac';

    function shoe(y,x,f,w) {
      return [
        [x,y,-w],[x,y,w],[f-.04,y,w],
        [f,y,w-.032],[f,y,.032-w],[f-.04,y,-w]
      ];
    }

    const sole = shoe(-.46,-.097,.205,.085);
    const welt = shoe(-.421,-.097,.205,.085);
    const toe = shoe(-.366,-.092,.194,.081);
    const boot = shoe(-.293,-.083,.082,.074);

    toe[0][1] = toe[1][1] = -.328;

    cap(knee,cream,sole.slice().reverse());
    join(knee,cream,sole,welt);
    join(knee,white,welt,toe);
    join(knee,white,toe,boot);
    cap(knee,white,boot);

    // Turned-up denim.
    const cuff = ring(-.247,-.084,.084,.08);
    join(knee,denim,ring(-.308,-.088,.088,.082),cuff);
    cap(knee,denim,cuff);

    // Brick-red heel tab continuing into both side flashes.
    quad(knee,red,
         [-.1,-.399,-.085],[-.1,-.399,.085],
         [-.1,-.359,.085],[-.1,-.359,-.085]);

    for (const side of [-1,1]) {
      const z = side*.085;
      const flash = [
        [-.1,-.399,z],[.122,-.356,z],
        [-.01,-.353,z],[-.1,-.359,z]
      ];
      cap(knee,red,side>0 ? flash : flash.reverse());
    }
  }

  // Folded red bandana tucked into the left back pocket.
  const a = [-.126,.055,-.043];
  const b = [-.126,.055,.068];
  const c = [-.152,-.072,.126];
  const d = [-.148,-.191,.063];
  const e = [-.157,-.117,-.018];
  const f = [-.18,-.059,.04];

  tri(J.hipL,red,a,f,b);
  tri(J.hipL,red,b,f,c);
  tri(J.hipL,red,c,f,d);
  tri(J.hipL,'#f26949',d,f,e);
  tri(J.hipL,red,e,f,a);
  cap(J.hipL,red,[a,b,c,d,e]);

  batches.forEach((group,p) => group.forEach((xyz,color) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.computeVertexNormals();
    p.add(new T.Mesh(g,new T.MeshLambertMaterial({color})));
  }));
}
/*DH1*/
  function isTiboy(L) { return S2.tiboy && L.skin === '#d99a70' && L.hair === '#583721'; }      // CAST.TIBOY in ui.js
  M.ped = function (look, q) {
    look = look || {};
    var old = OLD.ped(look, 0), gun = old.userData.parts.gun, tb = isTiboy(look), g = new T.Group(), rig = new T.Group(), body, J, p;
    body = prep(tb ? S2.tiboy(q === 0) : S.person(outfitOf(look)), 0); J = body.userData.joints; body.scale.setScalar(K);
    if (!tb) {
      J.head.scale.setScalar(1.2);
      if (!(look.hat) && q !== 2) { var nape = new T.Mesh(new T.SphereGeometry(1, 8, 6), new T.MeshLambertMaterial({ color: new T.Color(look.hair || '#2a1c12') })); nape.scale.set(.1, .135, .143); nape.position.set(-.062, .165, 0); J.head.add(nape); }   // hair down to the nape: the camera lives behind him
      if (look.pomp && q !== 2) { var pm = new T.Mesh(new T.SphereGeometry(1, 8, 5), new T.MeshLambertMaterial({ color: new T.Color(look.hair) })); pm.scale.set(.105, .07, .115); pm.position.set(.075, .305, 0); J.head.add(pm); }
      if (look.beads) for (var i = 0; i < 2; i++) { var bd = new T.Mesh(new T.TorusGeometry(.15 + i * .025, .017, 4, 12), new T.MeshLambertMaterial({ color: i ? 0x2fa05a : 0xf0c030 })); bd.scale.y = 1.35; bd.rotation.y = Math.PI / 2; bd.rotation.z = 0; bd.position.set(.15, 1.27 - i * .03, 0); bd.scale.x = .95; body.add(bd); }
    }
    if (!tb && q === 2) { try { dressHero(T, body, J, look); } catch (e) {} }
    gun.removeFromParent(); gun.scale.setScalar(1 / K); gun.position.set(.03, .02, 0); J.elbowR.add(gun);
    rig.add(body); g.add(rig);
    p = { legL: J.hipL, legR: J.hipR, armL: J.shoulderL, armR: J.shoulderR, head: J.head, kneeL: J.kneeL, kneeR: J.kneeR, elbL: J.elbowL, elbR: J.elbowR, gun: gun, torso: body };
    g.userData.parts = p; g.userData.rig = rig; g.userData.busk = null;
    return g;
  };
  M.busker = function (look, kind) {                                                       // instrument from the old busker, player from Astra
    var g = M.ped(look, 1), src = OLD.busker(look, kind), rig = src.userData.rig, inst = rig.children[rig.children.length - 1], a = g.userData.parts, b = src.userData.parts;
    g.userData.rig.add(inst); g.userData.busk = src.userData.busk; g.userData.kind = src.userData.kind;
    a.armL.rotation.copy(b.armL.rotation); a.armR.rotation.copy(b.armR.rotation); return g;
  };

  /* Gumbo: big, bouncy; ph drives the bound, lying = flopped on the porch */
  M.dog = function (ph, lying, q) {
    var make = S2.gumbo || S.dog, d = prep(make(q === 0), 0), J = d.userData.joints, g = new T.Group(), sw = Math.sin(ph), cw = Math.cos(ph), run = ph !== 0;
    d.scale.setScalar(K); g.add(d);
    if (lying) {
      J.legFL.rotation.z = 1.35; J.legFR.rotation.z = 1.2; J.legBL.rotation.z = 1.25; J.legBR.rotation.z = 1.4; J.head.rotation.z = -.12; J.tail.rotation.z = .7;
      each(d, function () {}); d.updateMatrixWorld(true); var bb = new T.Box3().setFromObject(d); d.position.y -= bb.min.y;
    } else if (run) {                                                                      // a bound: front pair and back pair, slightly out of step
      J.legFL.rotation.z = sw * .75; J.legFR.rotation.z = sw * .55 + cw * .2; J.legBL.rotation.z = -sw * .7; J.legBR.rotation.z = -sw * .5 - cw * .2;
      d.position.y = Math.abs(cw) * 2.6; d.rotation.z = sw * .09; J.head.rotation.z = -sw * .14; J.tail.rotation.x = cw * .5; J.tail.rotation.z = -.15 + sw * .2;
    }
    return g;
  };

  /* houses: S.<kind> in metres, squeezed onto the lot. Returns {geos, xb, xf, hw, top}: back wall, front wall, half width */
  M.house = function (kind, v, floors, wm) {
    var lo = low() || (window.G && window.G.coarse) ? 1 : 0;
    return memo('h' + [kind, v, floors, wm, lo], function () {
      var o = kind === 'townhouse' ? S.townhouse('t' + v, floors, wm, !!lo) : kind === 'corner' ? S.corner('c' + v, !!lo) : S[kind](kind + v, !!lo), bb = new T.Box3().setFromObject(o), r = { geos: [], top: bb.max.y }, over = kind === 'townhouse' ? .195 : kind === 'shotgun' ? .31 : .49;
      if (kind === 'corner') { r.xb = -5.15; r.xf = 5.15; r.hw = 5.15; }
      else { r.xb = bb.min.x + over; r.xf = -r.xb; r.hw = kind === 'townhouse' ? wm / 2 : bb.max.z - (kind === 'shotgun' ? .33 : .52); }
      each(o, function (m) { r.geos.push({ p: m.geometry.attributes.position.array, n: m.geometry.attributes.normal.array, c: m.geometry.attributes.color.array, glow: m.name === 'glow' }); });
      return r;
    });
  };
})();

/* far level-of-detail cars (<=90 tris) and pedestrians (<=110 tris) (Astra) */
/*FAR0*/
(function(){
'use strict';

const PI = Math.PI;
const GLASS = 0x17323a, TIRE = 0x191c22, TRIM = 0xcfc9b8;

function hex(s) {
  const h=s.slice(1);
  return parseInt(h.length===3?h[0]+h[0]+h[1]+h[1]+h[2]+h[2]:h,16);
}

function mesh() {
  const D={p:[],n:[],c:[],f:[]};

  function tri(a,b,c,col,g=0,e=0) {
    const u=b[0]-a[0], v=b[1]-a[1], w=b[2]-a[2];
    const i=c[0]-a[0], j=c[1]-a[1], k=c[2]-a[2];
    const x=v*k-w*j, y=w*i-u*k, z=u*j-v*i;
    const m=1/Math.sqrt(x*x+y*y+z*z);
    const r=((col>>16)&255)/255;
    const h=((col>>8)&255)/255;
    const l=(col&255)/255;
    D.p.push(...a,...b,...c);
    for(let t=0;t<3;t++) {
      D.n.push(x*m,y*m,z*m);
      D.c.push(r,h,l);
      D.f.push(g,e);
    }
  }

  function quad(a,b,c,d,col,g,e) {
    tri(a,b,c,col,g,e);
    tri(a,c,d,col,g,e);
  }

  // Transverse rows run from -Z to +Z.
  function strip(a,b,col,g,e) {
    quad(a[0],a[1],b[1],b[0],col,g,e);
  }

  function side(s,a,b,c,d,col,g,e) {
    if(s) quad(a,b,c,d,col,g,e);
    else quad(d,c,b,a,col,g,e);
  }

  // Five-sided tapered box, open underneath.
  function shell(a,b,c,d,col,g) {
    strip(a,d,col,g);
    strip(d,c,col,g);
    strip(c,b,col,g);
    for(let s=0;s<2;s++)
      side(s,a[s],b[s],c[s],d[s],col,g);
  }

  return {D,tri,quad,strip,side,shell};
}

function row(x,y,w,z=0) {
  return [[x,y,z-w],[x,y,z+w]];
}

function mix(a,b,t) {
  return [
    a[0]+t*(b[0]-a[0]),
    a[1]+t*(b[1]-a[1]),
    a[2]+t*(b[2]-a[2])
  ];
}

// Length, half width, roof height, roof rear/front/half width,
// greenhouse base rear/front, belt height.
const specs={
  sedan:   [46,11.3,14.8, -9.4, 6.7, 8.2,-14,  12,  9.5],
  caddy:   [56,12.3,15.1,-12.9, 6.5, 9.1,-17.8,12.6,9.6],
  gt:      [45,10.8,13.4, -7.6, 4.4, 7.6,-19.6,11,  8.7],
  pony:    [45,10.8,13.5,-11.9, 4.2, 7.2,-16,  10.8,8.9],
  hatch:   [38, 9.8,14.8,-14.6, 5.1, 6.7,-17.8,10.3,9.2],
  coupe:   [44,10.8,13.7, -9.5, 3.4, 7.6,-14.6,10,  9.1],
  compact: [44,10.8,14.5, -9.6, 6.9, 7.7,-14,  12.1,9.3],
  wagon:   [52,11.3,15.6,-21.4, 7,   8.2,-24.6,12.3,9.6],
  pickup:  [48,11.3,17.3, -3.3, 8.2, 8.5, -4.2,13, 10.5],
  xcab:    [50,10.8,17,   -6.6, 7.7, 8.1, -7.6,12.8,10.4],
  van:     [50,12.3,21.4,-21.2,13,  10,  -24,  19.2,11.8],
  fed:     [48,11.3,14.8, -9.4, 6.7, 8.2,-14,  12,  9.5],
  truck:   [66,13.3,21,   10,  24,  11,    9,  29, 12],
  armored: [58,13.3,24,  -27,  16,  11.8,-28,  21, 14]
};

function car(type,colorHex) {
  const {D,tri,quad,strip,side,shell}=mesh();
  const taxi=type==='taxi', cop=type==='cop';
  const truck=type==='truck', slab=type==='armored';
  const bed=type==='pickup'||type==='xcab';
  const paint=hex(colorHex);   // the game's own livery colour, so far and near match

  const [L,W,H,R,F,U,B,A,Y]=
    Object.prototype.hasOwnProperty.call(specs,type)
      ? specs[type] : specs.sedan;

  const X=L/2, w=W-.14, P=.8, cream=0xf3e6c4;
  const xs=[-X+.14,B,A,X-.14];

  // Lower body. Narrow the ends and drop the bonnet and boot.
  const low=xs.map((x,i)=>
    row(x,3.2,i===0||i===3?w-.48:w));

  const high=xs.map((x,i)=>
    row(x,Y-(i===0?(bed||truck?0:.65):i===3?1.15:0),
        i===0||i===3?w-.48:w));

  strip(low[0],high[0],paint,P);
  strip(high[3],low[3],paint,P);

  for(let s=0;s<2;s++) {
    for(let i=0;i<3;i++) {
      side(s,low[i][s],low[i+1][s],
           high[i+1][s],high[i][s],paint,P);
    }
  }

  strip(high[2],high[3],paint,P);

  if(bed) {
    // Recessed pickup bed, with painted rails and dark inner walls.
    const back=row(-X+1.25,Y,w-1.6);
    const front=row(B-1,Y,w-1.6);
    const floor0=row(-X+1.6,Y-3.6,w-2);
    const floor1=row(B-1.35,Y-3.6,w-2);

    strip(high[0],back,paint,P);
    strip(front,high[1],paint,P);
    strip(back,floor0,0x343439,.2);
    strip(floor0,floor1,0x20242a,.2);
    strip(floor1,front,0x343439,.2);

    for(let s=0;s<2;s++) {
      side(s,high[0][s],high[1][s],
           front[s],back[s],paint,P);
      side(s,back[s],front[s],
           floor1[s],floor0[s],0x343439,.2);
    }
  } else if(truck) {
    shell(high[0],high[1],
          row(B,28.1,w),row(-X+.14,28.1,w-.48),paint,P);
  } else {
    strip(high[0],high[1],paint,P);
  }

  // Raked greenhouse and painted roof.
  const rear=row(R,H,U), front=row(F,H,U);
  strip(rear,front,paint,P);

  function screen(a,b,posts) {
    if(!posts) return strip(a,b,GLASS,.2);

    const u=[mix(a[0],a[1],.09),mix(a[0],a[1],.91)];
    const v=[mix(b[0],b[1],.09),mix(b[0],b[1],.91)];

    strip(u,v,GLASS,.2);
    strip([a[0],u[0]],[b[0],v[0]],paint,P);
    strip([u[1],a[1]],[v[1],b[1]],paint,P);
  }

  if(slab||truck) strip(high[1],rear,paint,P);
  else screen(high[1],rear,!taxi&&!bed);

  screen(front,high[2],!taxi&&!cop&&!bed);

  for(let s=0;s<2;s++) {
    const a=high[1][s], b=high[2][s];
    const c=front[s], d=rear[s];

    const t=slab ? .75 :
            type==='van' ? .66 :
            type==='gt' ? .36 : .13;

    const u=mix(a,b,t);
    const v=mix(d,c,slab||type==='van'?t:.09);
    const j=mix(a,b,.93), k=mix(d,c,.92);

    side(s,a,u,v,d,paint,P);
    side(s,u,j,k,v,GLASS,.2);
    side(s,j,b,c,k,paint,P);

    const z=(s?1:-1)*(w+.10);

    function panel(x0,x1,y0,y1,col,g) {
      side(s,[x0,y0,z],[x1,y0,z],
           [x1,y1,z],[x0,y1,z],col,g);
    }

    if(cop) panel(-3.8,9.5,3.9,Y-.12,cream,P);

    if(taxi) {
      for(let i=0;i<3;i++) {
        panel(-9+6*i,-3+6*i,Y-1.6,Y-.18,
              i===1?cream:0x181c21,.45);
      }
    }
  }

  if(taxi) {
    shell(row(-3,H,3.25),row(1,H,3.25),
          row(.4,17,2.9),row(-2.4,17,2.9),cream,.45);
  }

  if(cop) {
    // Left is -Z when facing +X.
    for(const s of [-1,1]) {
      const a=row(-2.4,H,3.3,3.3*s);
      const b=row(.7,H,3.3,3.3*s);
      const c=row(.7,16.8,3.3,3.3*s);
      const d=row(-2.4,16.8,3.3,3.3*s);
      const col=s<0?0xe53936:0x3288ec;
      const i=s<0?0:1;

      strip(a,d,col,.45);
      strip(d,c,col,.45);
      strip(c,b,col,.45);
      side(i,a[i],b[i],c[i],d[i],col,.45);
    }
  }

  // Lamps, bumpers and six-sided wheel silhouettes.
  for(const dir of [-1,1]) {
    function lamp(z,h,y0,y1,col,g,e) {
      const x=dir*X;
      const a=row(x,y0,h,z), b=row(x,y1,h,z);
      strip(dir<0?a:b,dir<0?b:a,col,g,e);
    }

    lamp(0,w-.52,3.45,4.72,TRIM,.45,0);

    for(const s of [-1,1]) {
      lamp(s*w*.68,w*.225,5.52,7.48,
           dir<0?0xf44230:0xffefb0,.2,.62);

      const x=dir*L*.3, r=3.7;
      const wheel=[
        [-.58,0],[.58,0],[1,1],
        [.58,2],[-.58,2],[-1,1]
      ].map(([u,v])=>[x+r*u,r*v,s*W]);

      if(s<0) wheel.reverse();

      for(let i=1;i<5;i++)
        tri(wheel[0],wheel[i],wheel[i+1],TIRE,.2);

      // A single exposed tread face per wheel.
      if(!taxi&&!cop) {
        const a=row(x+dir*r,r,1.24,s*(W-1.24));
        const b=row(x+dir*.58*r,0,1.24,s*(W-1.24));
        strip(dir<0?b:a,dir<0?a:b,TIRE,.2);
      }
    }
  }

  return D;
}

function ped(look) {
  const skin=hex(look.skin), hair=hex(look.hair);
  const shirt=hex(look.shirt), pants=hex(look.pants);
  const coat=look.jacket?hex(look.jacket):shirt;
  const shoes=hex(look.shoes||'#221d1a');
  const hat=look.hat&&hex(look.hat);
  const police=shirt===0x3a5fa8&&hat===0x1f2f5a;

  return Array.from({length:8},(_,frame)=>{
    const {D,tri,quad,strip,side,shell}=mesh();
    const walk=frame>=1&&frame<=4;
    const down=frame===7, aim=frame===6;
    const phase=(frame-1)*PI/2;
    const step=walk?Math.cos(phase):0;
    const pass=walk?Math.sin(phase):0;
    const fight=frame===5||aim;

    // Tapered torso.
    const waist=row(-1.55,11.85,2.03);
    const belt=row(1.75,11.85,2.03);

    shell(waist,belt,
          row(1.75,20.85,2.62),
          row(-1.85,20.85,2.62),coat);

    if(look.jacket) {
      strip(row(1.8,20.6,1.25),
            row(1.8,15.1,.53),shirt);
    }

    if(look.beads) {
      const col=typeof look.beads==='string'?hex(look.beads):0xf0c030;
      for(const s of [-1,1]) {
        tri([1.87,17.2,0],
            [1.87,20.65,1.42*s-.38],
            [1.87,20.65,1.42*s+.38],col);
      }
    }

    // Head and hair silhouette.
    const back=row(-2.05,20.8,1.87);
    const chin=row(2,20.8,1.87);

    if(look.hat) {
      const a=row(-2.05,25.5,2.1);
      const b=row(2,25.5,2.1);

      strip(back,a,hair);
      strip(b,chin,skin);

      for(let s=0;s<2;s++) {
        const u=back[s], v=chin[s];
        const j=b[s], k=a[s];

        if(s) {
          tri(u,v,j,skin);
          tri(u,j,k,hair);
        } else {
          tri(u,j,v,skin);
          tri(u,k,j,hair);
        }
      }

      // Police cap has a projecting peak and raised front.
      strip(row(police?-2.12:-2.58,25.5,police?2.15:2.85),
            row(police?3.48:2.93,25.5,police?2.16:2.85),hat);

      shell(row(-2.12,25.5,2.12),
            row(2.08,25.5,2.12),
            row(police?2.46:1.72,27.5,police?2.35:1.86),
            row(-1.92,police?26.84:27.5,police?2.29:1.86),
            hat);
    } else {
      const a=row(-2.05,22.24,2.1);
      const b=row(2,24.68,2.1);

      strip(back,a,skin);
      strip(b,chin,skin);

      for(let s=0;s<2;s++)
        side(s,back[s],chin[s],b[s],a[s],skin);

      shell(a,b,row(1.86,26,1.95),
            row(-1.95,26,1.95),hair);
    }

    // Triangular limb sections. Joints share their middle ring.
    function ring(x,y,z,a,r,w) {
      const dx=r*Math.cos(a), dy=r*Math.sin(a);
      return [
        [x-.78*dx,y-.78*dy,z-w],
        [x+dx,y+dy,z],
        [x-.78*dx,y-.78*dy,z+w]
      ];
    }

    function join(a,b,col) {
      for(let i=0;i<3;i++) {
        const j=(i+1)%3;
        quad(a[i],a[j],b[j],b[i],col);
      }
    }

    for(const s of [-1,1]) {
      // Legs. Foot lift occurs on the passing phases.
      const drive=s*step;
      const lift=Math.max(0,s*pass);
      const z=s*1.11;
      const foot=4.05*drive-(fight?s*1.9:0);
      const y=lift*1.65, ankle=y+.55;
      const spread=down?s*.74:0;

      const kneeX=foot*.5+
        (down?0:.48+2.4*lift+.33*Math.abs(drive));

      const kneeY=(12.4+ankle)*.5+
        (kneeX-foot*.5)*foot/(12.4-ankle);

      const a=Math.atan2(kneeX,12.4-kneeY);
      const b=Math.atan2(foot-kneeX,kneeY-ankle);

      const hip=ring(0,12.4,z,a,1.64,1.04);
      const knee=ring(kneeX,kneeY,z+spread*.5,
                      (a+b)*.5,1.32,.94);
      const end=ring(foot,ankle,z+spread,0,1.02,.8);

      join(hip,knee,pants);
      join(knee,end,pants);

      // Shoe wedge with an extended toe.
      const heel=row(foot-1.18,y,1,z+spread);
      const toe=row(foot+2.5,y,1,z+spread);
      const top=row(foot-1.18,y+2.15,1,z+spread);

      strip(heel,top,shoes);
      strip(top,toe,shoes);
      tri(heel[1],toe[1],top[1],shoes);
      tri(heel[0],top[0],toe[0],shoes);

      if(down) strip(toe,heel,shoes);

      // Arms swing opposite the corresponding leg.
      // Anatomical right is +Z.
      const strike=fight&&s===1;

      const upper=down?0:
        strike?(aim?1.44:1.55):
        fight?-.36:-.58*drive-.12;

      const lower=down?0:
        strike?(aim?1.64:1.55):
        fight?1.08:-.58*drive+.30;

      const sz=s*2.68;
      const ez=sz+s*(down?1.93:.13);
      const wz=ez+s*(down?1.38:0);

      const ex=4.03*Math.sin(upper);
      const ey=20.3-4.03*Math.cos(upper);
      const wx=ex+3.52*Math.sin(lower);
      const wy=ey-3.52*Math.cos(lower);

      const sh=ring(0,20.3,sz,upper,1.23,.91);
      const elbow=ring(ex,ey,ez,
                       (upper+lower)*.5,1.06,.84);
      const wrist=ring(wx,wy,wz,lower,1.02,.79);

      tri(sh[0],sh[2],sh[1],coat);
      join(sh,elbow,coat);
      join(elbow,wrist,look.jacket?coat:skin);

      const fist=[
        wx+1.44*Math.sin(lower),
        wy-1.44*Math.cos(lower),
        wz
      ];

      for(let i=0;i<3;i++)
        tri(wrist[i],wrist[(i+1)%3],fist,skin);

      if(aim&&s===1) {
        const c=0x191921;
        const r=row(wx+.32,wy+.21,.49,wz);
        const t=row(wx+3.58,wy+.21,.49,wz);
        const u=row(wx+3.58,wy+1.41,.49,wz);
        const v=row(wx+.32,wy+1.41,.49,wz);

        strip(v,u,c);
        strip(u,t,c);

        for(let i=0;i<2;i++)
          side(i,r[i],t[i],u[i],v[i],c);
      }
    }

    if(down) {
      // Close surfaces exposed by rotating onto the back.
      strip(belt,waist,coat);
      strip(chin,back,skin);

      const offset=look.hat?(police?2.12:2.58):2.05;

      // +90 degrees about Z. Head toward -X, face upward.
      for(let i=0;i<D.p.length;i+=3) {
        const x=D.p[i], nx=D.n[i];
        D.p[i]=-D.p[i+1];
        D.p[i+1]=x+offset;
        D.n[i]=-D.n[i+1];
        D.n[i+1]=nx;
      }
    }

    return D;
  });
}

window.GPTFAR={car,ped};

})();
/*FAR1*/

/*PEO0*/
(function (T) {
  'use strict';

  const PI=Math.PI, sin=Math.sin, cos=Math.cos, sqrt=Math.sqrt;

  const mat=new T.MeshLambertMaterial({
    color:0xffffff,
    vertexColors:true,
    side:T.DoubleSide
  });

  const clip=x=>Math.max(0,Math.min(1,x));
  const mix=(a,b,t)=>a+(b-a)*t;

  function rgb(s) {
    let h=s.replace('#','');
    if(h.length===3) h=h.replace(/./g,'$&$&');
    const n=parseInt(h,16);
    return [n>>16&255,n>>8&255,n&255].map(v=>v/255);
  }

  const tint=(c,k)=>c.map(x=>Math.min(1,x*k));
  const ink=rgb('151922');
  const gold=rgb('e0a83a');
  const cream=rgb('f2efe6');

  // Geometry is authored in millimetres and emitted in metres.
  // Each batch becomes one mesh attached to its joint.

  function batch(parent) {
    const p=[], c=[], n=[];

    function unit(x,y,z) {
      const r=1/(Math.hypot(x,y,z)||1);
      return [x*r,y*r,z*r];
    }

    function tri(C,a,b,d,A,B,D) {
      if(!A) {
        const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
        const u=d[0]-a[0],v=d[1]-a[1],w=d[2]-a[2];
        A=B=D=unit(y*w-z*v,z*u-x*w,x*v-y*u);
      }
      p.push(...a,...b,...d);
      c.push(...C,...C,...C);
      n.push(...A,...B,...D);
    }

    function quad(C,a,b,d,e) {
      tri(C,a,b,d);
      tri(C,a,d,e);
    }

    // Sections from bottom to top.
    // [height, depth radius, width radius, x offset, band colour]
    // A height function can shape the shoulder, hem or hairline.
    // Cap bits: 1 bottom, 2 top.

    function loft(C,N,R,flat=false,caps=3) {
      const X=[],Z=[],rows=[],normals=[];

      for(let i=0;i<N;i++) {
        const a=(2*i+1)*PI/N;
        X.push(N===3 ? (i===1?-1:1) : cos(a)/cos(PI/N));
        Z.push(N===3 ? 1-i : sin(a)/(N%4===0?cos(PI/N):1));
      }

      R.forEach(([y,x,z,o=0])=>{
        const pts=[],ns=[];
        for(let i=0;i<N;i++) {
          pts.push([
            o+x*X[i],
            typeof y==='function'?y(X[i],Z[i]):y,
            z*Z[i]
          ]);
        }
        rows.push(pts);
        normals.push(ns);
      });

      const last=rows.length-1;

      rows.forEach((r,k)=>r.forEach((v,i)=>{
        const a=rows[Math.max(0,k-1)][i];
        const b=rows[Math.min(last,k+1)][i];
        const x=X[i]/R[k][1],z=Z[i]/R[k][2];

        normals[k].push(unit(
          x,
          -(x*(b[0]-a[0])+z*(b[2]-a[2]))/
            Math.max(1,b[1]-a[1]),
          z
        ));
      }));

      for(let k=1;k<=last;k++) {
        const a=rows[k-1],b=rows[k];
        const u=normals[k-1],v=normals[k];
        const col=R[k][4]||C;

        for(let i=0;i<N;i++) {
          const j=(i+1)%N;

          if(flat) {
            quad(col,a[i],b[i],b[j],a[j]);
          } else {
            tri(col,a[i],b[i],b[j],u[i],v[i],v[j]);
            tri(col,a[i],b[j],a[j],u[i],v[j],u[j]);
          }
        }
      }

      for(let i=1;i<N-1;i++) {
        if(caps&1) {
          tri(R[0][4]||C,
            rows[0][0],rows[0][i],rows[0][i+1]);
        }

        if(caps&2) {
          tri(R[last][4]||C,
            rows[last][0],rows[last][i+1],rows[last][i]);
        }
      }
    }

    function panel(C,x,y,w,X,Y,W,z=0) {
      quad(C,
        [x,y,z-w],[X,Y,z-W],
        [X,Y,z+W],[x,y,z+w]
      );
    }

    function finish() {
      const g=new T.BufferGeometry();

      for(const [key,a] of [
        ['position',p],['normal',n],['color',c]
      ]) {
        g.setAttribute(key,new T.Float32BufferAttribute(a,3));
      }

      g.scale(.001,.001,.001);

      const mesh=new T.Mesh(g,mat);
      parent.add(mesh);
      return mesh;
    }

    return {tri,quad,loft,panel,finish};
  }

  function plantDaltonFoot(q, tag, F, t, end) {
    let f = q[tag];
    if (t > end) {
      if (!f) return;
      const u = clip((q.rev ? 1 - t : t - end) / (.32 * (1 - end)));
      const w = 1 - u * u * (3 - 2 * u);
      F.x += f.dx * w;
      F.z += f.dz * w;
      F.yaw = f.yaw * w;
      f.swing = true;
      if (u >= 1) q[tag] = null;
      return;
    }
    const c = cos(q.a);
    const s = sin(q.a);
    const pivot = F.r > 0 ? -75 : 185;
    const roll = pivot * (1 - cos(F.r)) - 78 * sin(F.r);
    if (!f || f.swing || (q.rev ? t > f.t : t < f.t)) {
      const x = F.x - roll;
      q[tag] = {
        x: q.x + q.unit * (c * x - s * F.z),
        z: q.z + q.unit * (s * x + c * F.z),
        a: q.a, t: t, grip: 1, dx: 0, dz: 0, yaw: 0
      };
      return;
    }
    f.t = t;
    const x = (f.x - q.x) / q.unit;
    const z = (f.z - q.z) / q.unit;
    const a = q.a - f.a;
    const yaw = Math.atan2(sin(a), cos(a));
    const dx = c * x + s * z + roll * cos(yaw) - F.x;
    const dz = c * z - s * x - roll * sin(yaw) - F.z;
    const u = clip(Math.max(
      Math.hypot(dx, dz) / 85,
      Math.abs(yaw) / .52,
      -2 * dz / F.z
    ) - 1);
    f.grip = Math.min(f.grip, 1 - u * u * (3 - 2 * u));
    f.dx = dx * f.grip;
    f.dz = dz * f.grip;
    f.yaw = yaw * f.grip;
    F.x += f.dx;
    F.z += f.dz;
    F.yaw = f.yaw;
  }

  function daltonHair(a, hair, hi) {
    // Wavy/curly volume with a lower, flatter crown rather than a tall
    // round puff: moderate radii, a shorter rise off the scalp, and a
    // tighter, higher-frequency ripple so it reads as defined waves.
    a.loft(hair, 12, [
      [(x,z) => 118 + 58*x - 14*Math.abs(z) + 7*z + 8*Math.sin(z*2.0), 112, 101, 2],
      [(x,z) => 141 + 38*x + 7*z + 9*Math.sin(z*2.6+1), 136, 117, -10, tint(hair,.82)],
      [(x,z) => 176 + 18*x + 7*z + 8*Math.sin(z*2.3+2), 134, 115, -13],
      [(x,z) => 202 + 14*x + 5*z + 5*Math.sin(z*2.8), 113, 99, -15, tint(hair,1.1)],
      [215, 88, 79, -16, tint(hair,1.13)],
      [227, 50, 46, -16, tint(hair,1.16)]
    ], false, 3);

    if (!hi) return;

    const profile = (z, lift) => {
      const k = z*z / 4096;
      return [
        [101-50*k, 176-23*k, z],
        [130-46*k*k+.5*lift, 203-23*k, .99*z-13*(1-k)],
        [108-44*k, 231-27*k+lift, .97*z+8*(1-k)],
        [46-22*k, 244-32*k+lift, .80*z+24*(1-k)],
        [-34, 217-24*k, .72*z+19*(1-k)]
      ];
    };

    const crest = [
      [-64,0],[-54,5],[-44,0],[-34,7],[-24,1],[-14,8],[-4,2],
      [6,9],[16,2],[26,8],[36,0],[46,6],[56,0],[64,0]
    ];

    let left = profile(-64,0);
    for (let i = 1; i < crest.length; i++) {
      const right = profile(...crest[i]);
      const col = tint(hair, i % 2 ? 1.27 : 1.07);
      for (let j = 0; j < 4; j++) {
        a.quad(col, left[j], left[j+1], right[j+1], right[j]);
      }
      left = right;
    }
  }

  function daltonStubble(a) {
    // Full beard and moustache rather than a thin stubble ring: darker
    // and with more coverage up the jaw and across the upper lip, so
    // it reads as a beard at a glance instead of five-o'clock shadow.
    const brown = rgb('4a2f1f');
    const rows = [
      [[88,-2,0],[88,-2,25],[52,-2,58],[26,-2,58]],
      [[94,12,0],[94,12,30],[50,12,68],[15,12,68]],
      [[98,27,0],[98,27,32],[48,27,74],[9,27,74]],
      [[99,33,0],[99.5,40,33],[46,58,77],[6,58,77]]
    ];

    for (const side of [-1,1]) {
      const patch = (k, ...points) => {
        if (side < 0) points.reverse();
        a.quad(tint(brown,k), ...points.map(([x,y,z]) => [x,y,z*side]));
      };

      for (let i = 0; i < 3; i++) {
        const lo = rows[i];
        const top = rows[i+1];
        for (let j = 0; j < 3; j++) {
          patch(.92 + .08*i - .02*j, lo[j], top[j], top[j+1], lo[j+1]);
        }
      }

      patch(.95, [46,58,77], [33,94,82], [4,94,84], [6,58,77]);
      patch(1.05, [99.2,51,1], [100,58,2], [99.6,57,16], [99.2,52,17]);
      patch(1.15, [99.2,52,17], [99.6,57,16], [99.4,55,25], [99.2,54,26]);

      // Moustache sitting just above the lip line, bridging to the
      // beard at the corner of the mouth so it reads as one beard.
      patch(1.08, [104,44,0],[103.6,47,3],[101,45,13],[101.5,42,11]);
      patch(1.0, [101,45,13],[101.5,42,11],[98,38,24],[97.5,40,26]);
      patch(.96, [98,38,24],[97.5,40,26],[94,33,32],[93.5,35,34]);
    }
  }

  function person(o={}) {
    const hero=!!o.hero;
    const far=o.lod===2;
    const low=o.lod===1;
    const hi=hero&&!low&&!far;

    const outfit=hero?(o.outfit||'jacket'):o.outfit||'shirt';
    const dress=outfit==='dress';
    const female=!hero&&(dress||o.female);
    const cop=outfit==='police';
    const suit=outfit==='suit';
    const open=suit||outfit==='jacket';
    const track=outfit==='tracksuit';
    const short=dress||outfit==='shirt'||cop;
    const band=outfit==='band';

    // The authored dimensions are relative to the standard adult, including the
    // player's already-broad shoulders. Apply them once, before constructing joints.
    const cut=o.castCut;
    const pal=cut && cut.palette;
    const h=cut?cut.height:hero?1.8:
      Math.max(1.55,Math.min(1.95,o.height||1.76));

    const b=hero?1:
      Math.max(.85,Math.min(1.4,o.build||1));

    // Build affects bone spacing, muscle, clothing volume and
    // abdominal projection by different amounts.
    // Head, hand and foot length remain independent of build.

    const heavy=Math.max(0,b-1);
    const f=1+.46*(b-1);
    const mass=1+1.04*(b-1);
    const limbSize=1.22*(1+.86*(b-1));
    const belly=hero?0:heavy*102;
    const neckSize=1.19*(1+.95*(b-1));

    const bodySkin = rgb(o.skin || (hero ? 'bb8459' : 'b97b58'));
    let skin = bodySkin;
    const hair=rgb(o.hair || (hero ? '362219' : '342521'));

    const top=rgb(o.top||(cop?'203961':hero?'3a2a22':'1f5a45'));
    const shoulder=o.shoulder || pal?.shoulder;
    const yoke=shoulder ? rgb(shoulder) : null;
    const badge=pal?.badge ? rgb(pal.badge) : cop ? rgb('d3ac57') : gold;

    const pants=(suit&&!o.suitPants)||dress||(track&&!o.bottom)||
      outfit==='coverall'?top:
      rgb(o.bottom || (cop ? '16253e' : hero ? '303137' : '2f3a4f'));

    const shoe=rgb(o.shoes || (hero ? '2b201b' : '28232a'));
    const dark=pal ? rgb(pal.jacketLo||pal.suitLo||pal.shirtLo) : tint(top,.65);
    const light=pal ? rgb(pal.jacketHi||pal.suitHi||pal.shirtHi) : tint(top,1.19);

    let hash=0;

    for(const x of skin.concat(hair,top,pants)) {
      hash=(hash*31+Math.round(x*255))>>>0;
    }

    const hp=o.hairProfile||null;
    const style=hero?(o.hairStyle||'slick'):o.hairStyle||
      (hp?(hp.bald?'bald':hp.long?'long':hp.curl?'curls':hp.crop?'crop':hp.slick?'slick':'short'):
      (female?
        ['long','curls','long','short']:
        ['short','crop','slick','curls','bald']
      )[hash%(female?4:5)]);

    const specs=o.glasses&&o.glasses!=='none';
    const hat=hero?(o.hat||'none'):cop?'police':o.hat||'none';   // COOLER-DALTON: hero can wear a hat (direction B)

    // Tier 3 (Astra): generic-civilian-only clothing colour-blocking + cuts.
    // Never applied to hero/named-cast/police (o.accent/shirtCut/trouserCut
    // are only ever set on the civilian path in models.js M.ped).
    const accent=!hero&&o.accent?o.accent:null;
    const accentCol=accent&&accent.color?rgb(accent.color):null;
    function accentBand(treatment,fallback) {
      return (accent&&accentCol&&accent.treatment===treatment)?accentCol:fallback;
    }
    const sc=!hero&&o.shirtCut?o.shirtCut:null;
    const tc=!hero&&o.trouserCut?o.trouserCut:null;
    const shoulderCut=sc?sc.shoulder:1, waistCut=sc?sc.waist:1, hemCut=sc?sc.hem:1;
    const thighCut=tc?tc.thigh:1, kneeCut=tc?tc.knee:1, cuffCut=tc?tc.cuff:1;

    const N=low?4:hi?8:6;
    const M=low?4:6;

    const W=cut?184*cut.shoulders:(hero?207:female?164:184)*(1+.74*(b-1));
    const H=(female?103:94)*(1+.59*(b-1));

    const waist=cut?150*cut.waist:(hero?148:female?135:150)*mass;
    const depth=(hero?117:115)*mass;
    const hipWidth=(female?198:183)*mass;

    const dx=depth+(open?14:4);
    const wx=waist+(open?15:5)+heavy*36;

    const D=dx+(hero?19:6);
    const U=W+(hero?16:10);

    const bald=style==='bald';
    const fed=hat==='fedora'||hat==='straw';

    const hatCol=cop?(o.hatColor?rgb(o.hatColor):top):
      rgb(o.hatColor||(hat==='straw'?'dfbd76':'433a37'));

    const bib=!!o.apron;
    const white=rgb('fffaf1');

    const g=new T.Group();
    const j={};
    const data=g.userData;

    function joint(name,parent,y,z=0,x=0) {
      const q=j[name]=new T.Group();
      q.name=name;
      parent.add(q);
      q.position.set(x*.001,y*.001,z*.001);
      return q;
    }

    // The same skeleton is used at every detail level.

    const root=joint('root',g,0);
    const pelvis=joint('pelvis',root,935);
    const spine=joint('spine',pelvis,95);
    const chest=joint('chest',spine,175);
    const neck=joint('neck',chest,245,0,5);
    const head=joint('head',neck,95,0,10);

    root.scale.setScalar(h/1.78);

    Object.assign(data,{
      height:h,
      joints:j,
      hero,
      H,
      b,
      hands:[]
    });

    const sides=[-1,1];

    for(const s of sides) {
      const tag=s<0?'L':'R';

      const shoulder=joint('shoulder'+tag,chest,211,s*W);
      const elbow=joint('elbow'+tag,shoulder,-313);
      const hip=joint('hip'+tag,pelvis,0,s*H);
      const knee=joint('knee'+tag,hip,-435);

      joint('wrist'+tag,elbow,-256);
      joint('ankle'+tag,knee,-433);
    }

    // ============================================================
    // LOD 2
    // Triangular limb sections, separate joints and full foot IK.
    // ============================================================

    if(far) {
      function shell(q,C,n,r,caps=0) {
        const a=batch(q);
        a.loft(C,n,r,false,caps);
        return a.finish();
      }

      function point(q,C,x,y,z,o,Y,X) {
        const a=batch(q);
        const tip=[X,Y,0];
        const ring=[[o+x,y,z],[o-x,y,0],[o+x,y,-z]];

        for(let i=0;i<3;i++) {
          a.tri(C,ring[i],ring[(i+1)%3],tip);
        }

        return a.finish();
      }

      const k=limbSize;
      const arm=cut?1.22*cut.upperArms:k;

      const seat=shell(pelvis,pants,3,[
        [
          dress?-398:-82,
          dress?165*mass:depth,
          dress?hipWidth+42:hipWidth
        ],
        [112,depth+12,waist+12]
      ]);

      if(dress) {
        data.skirt=seat;
        data.rest=seat.geometry.attributes.position.array.slice();
      }

      shell(spine,top,3,[
        [0,dx+8,wx+6,belly],
        [204,D,wx+20,belly*.5]
      ]);

      const body=batch(chest);

      body.loft(top,4,[
        [-25,D,wx+20,belly*.5],
        [255,D-14,U]
      ],false,2);

      if(bib||open||band||cop||track) {
        body.panel(
          bib?white:band||cop?badge:o.shirt?rgb(o.shirt):cream,
          D+belly*.5+6,-17,bib?115:open?39:18,
          D+belly*.13,199,bib?76:open?45:32
        );
      }

      body.finish();

      shell(neck,skin,3,[
        [-22,59*neckSize,57*neckSize],
        [112,54*f,54*f]
      ]);

      const cap=hat!=='none';
      const C=cap?hatCol:bald?skin:hair;
      const skull=batch(head);

      skull.loft(skin,3,[
        [0,73,67,10],
        [x=>125+39*x,101,82,-5],
        [cap?(fed?295:257):235,cap?107:76,cap?98:67,-8,C]
      ],false,2);

      if(cap) {
        skull.tri(hatCol,
          [fed?-173:36,176,-146],
          [fed?-173:36,176,146],
          [205,175,0]
        );
      }

      const scalp=skull.finish().geometry.attributes.color;

      if(cap&&!bald) {
        for(let i=18;i<30;i+=6) {
          for(const k of [0,3,5]) {
            scalp.setXYZ(i+k,...hair);
          }
        }
      }

      for(const s of sides) {
        const t=s<0?'L':'R';
        const wrist=j['wrist'+t];

        shell(j['shoulder'+t],top,3,[
          [-348,51*arm,47*arm],
          [26,65*arm,58*arm]
        ],2);

        shell(j['elbow'+t],short?skin:top,3,[
          [-266,33*k,29*k],
          [39,48*k,44*k]
        ]);

        data.hands.push(
          point(wrist,skin,43,14,27,0,-176,13)
        );

        shell(j['hip'+t],dress?skin:pants,3,[
          [-465,56*k,52*k],
          dress?[-265,56*k,52*k]:[43,89*k,76*k,-9]
        ]);

        shell(j['knee'+t],dress?skin:pants,3,[
          [-455,(dress?34:50)*k,(dress?30:45)*k],
          [46,60*k,57*k,-6]
        ]);

        const a=batch(j['ankle'+t]);
        const tip=[4,27,0];

        const sole=[
          [-75,-78,-49],
          [-75,-78,49],
          [185,-78,53],
          [185,-78,-53]
        ];

        for(let i=0;i<4;i++) {
          a.tri(shoe,sole[i],sole[(i+1)%4],tip);
        }

        a.finish();
      }

      const gun=batch(j.wristR);

      gun.quad(ink,
        [-27,-25,-12],
        [155,-25,-12],
        [155,13,12],
        [-27,13,12]
      );

      data.gun=gun.finish();

      return pose(g,{hero});
    }

    // ============================================================
    // LOD 0 AND LOD 1
    // ============================================================

    // PELVIS, SEAT, BELT AND SKIRT

    let a=batch(pelvis);

    if(dress) {
      a.loft(top,N,[
        [(x,z)=>-397+9*x*z,169*mass,hipWidth+33,0,accentBand('hem',null)],
        [-243,161*mass,hipWidth+8,-4],
        [-65,169*mass,hipWidth+16,-9],
        [38,150*mass,hipWidth+6,-6],
        [111,depth+5,waist+6,0,dark]
      ],false,0);
    } else {
      const pantsRows=[
        [-83,105*mass,hipWidth*.89,-14],
        [12,135*mass,hipWidth,-13],
        [78,depth+9,waist+8,belly*.27],
        [108,depth+9,waist+8,belly*.30,track?dark:cop?rgb(pal?.belt||'232329'):ink]
      ];

      a.loft(pants,N,pantsRows,false,1);

      // Cosmetic inseam groove: the pelvis loft above is a single
      // radial revolve with no break between the legs, which reads as
      // a one-piece "dress" silhouette. Overlay thin dark strips at
      // the front- and back-center of that same surface — purely
      // additive geometry, the loft's own vertices are untouched.
      const seamCol=tint(pants,.55);
      const seamW=7,seamPush=2;

      for(const dir of [1,-1]) {
        for(let k=1;k<pantsRows.length;k++) {
          const [y0,x0,,o0=0]=pantsRows[k-1];
          const [y1,x1,,o1=0]=pantsRows[k];
          const X0=o0+dir*(x0+seamPush), X1=o1+dir*(x1+seamPush);

          a.quad(seamCol,
            [X0,y0,-seamW],[X1,y1,-seamW],
            [X1,y1,seamW],[X0,y0,seamW]
          );
        }
      }

      if(cop) {
        for(const s of sides) {
          const z=s*waist*.67;
          const x=depth+23+belly*.33;

          a.panel(ink,x,30,26,x,106,26,z);

          a.quad(ink,
            [x,30,z+s*26],
            [x,106,z+s*26],
            [12,106,z+s*35],
            [12,30,z+s*35]
          );
        }
      }
    }

    if(bib) {
      a.panel(white,
        depth+65,-230,waist,
        depth+belly*.43+25,112,waist*.93
      );
    }

    const seat=a.finish();

    if(dress) {
      data.skirt=seat;
      data.rest=seat.geometry.attributes.position.array.slice();
    }

    // LOWER TORSO

    const daltonShirt = o.shirt ? rgb(o.shirt) : cream;
    a=batch(spine);

    if(hero) {
      // Dalton wears an untucked shirt. Theo has a dark waistband.
      a.loft(o.theo?dark:daltonShirt,N,[
        [-4,depth+19,waist+18],
        [31,depth+14,waist+15]
      ],false,0);

      // Leather gathers above the waistband and fills out
      // towards the ribs and shoulder blades.
      a.loft(top,N,[
        [23,dx+5,wx+5],
        [60,dx+6,wx+7,0,dark],
        [101,dx+27,wx+23,-5],
        [202,D,wx+22]
      ],false,1);

      a.panel(daltonShirt,dx+8,60,29,dx+24,101,32);
      a.panel(daltonShirt,dx+24,101,32,D+3,202,37);

      a.panel(dark,-dx-34,101,2,-D-2,202,2);
    } else {
      const r=[
        [suit?-86:2,(dx+6)*hemCut,(wx+(suit?25:0))*hemCut,belly*.43,accentBand('waistband',null)],
        [196,D*waistCut,(wx+11)*waistCut,belly*.58]
      ];

      if(belly>0) {
        r.splice(1,0,[
          88,D+belly*.45,wx+heavy*32,belly*.81
        ]);
      }

      // Keep the contrasting trousers inside the new suit hems as the hips turn.
      if(suit && (pal?.shoulder || o.tailored)) r[0]=[-86,154*mass,hipWidth+22,-7];
      a.loft(top,N,r,false,suit?1:0);

      if((open&&!suit)||bib) {
        const C=bib?white:daltonShirt;
        const w=bib?waist*.93:32;

        a.panel(C,
          dx+belly*.43+12,3,w,
          D+belly*1.32+8,95,w
        );

        a.panel(C,
          D+belly*1.32+8,95,w,
          D+belly*.58+7,196,bib?w*.77:36
        );
      }
    }

    if(hero&&bib) {
      a.panel(white,dx+40,4,130,D+15,202,112);
    }

    a.finish();

    // UPPER TORSO

    a=batch(chest);

    const B=D+belly*.58;

    a.loft(top,N,[
      [-18,D,wx+(hero?21:11),belly*.58],
      [126,(D+16)*shoulderCut,U*shoulderCut,3,accentBand('shoulder-yoke',null)],
      [211,D-10,U+2,-4,yoke||(hero?light:top)],
      [269,76*neckSize,84*neckSize,-5,accentBand('collar',hero?light:top)]
    ],false,2);

    if(open) {
      // Shirt opening and lapels.

      a.panel(daltonShirt,B+3,-18,suit?6:34,D+22,126,42);
      a.panel(daltonShirt,D+22,126,42,D-13,221,34);

      for(const s of sides) {
        a.tri(light,
          [D-12,225,s*32],
          [D-7,205,s*77*f],
          hero ? [D+22,110,s*39] : [D+25,119,s*40]
        );

        a.tri(dark,
          [D-11,223,s*31],
          [D-4,197,s*73*f],
          [66,260,s*56]
        );
      }

      if(suit && !o.bowtie) {
        const tie=rgb(o.tie||'b5432e');

        a.panel(tie,B+14,24,10,D+25,126,14);
        a.panel(tie,D+25,126,14,D-7,217,9);

        a.tri(ink,
          [D-7,220,-17],
          [D+1,194,0],
          [D-7,220,17]
        );
      }

      if(hero) {
        // Understated centre-back seam, yoke and folded collar.

        const throat = tint(bodySkin,.92);
        a.tri(throat,[D+3,184,0],[D-10,221,-23],[D-10,221,23]);
        a.quad(throat,[D-10,221,-23],[D-28,236,-25],[D-28,236,25],[D-10,221,23]);
        a.panel(dark,-D-2,-18,2,-D-15,126,2);
        a.panel(dark,-D-15,126,2,-D+6,219,2);
        a.panel(dark,-D-15,124,U*.416,-D-15,130,U*.416);

        for(const s of sides) {
          a.quad(dark,
            [-D-15,124,s*U*.41],
            [-D-15,130,s*U*.41],
            [-(D+16)*.416+1,142,s*U],
            [-(D+16)*.416+1,136,s*U]
          );
        }

        a.loft(dark,N,[
          [232,126,139,-8],
          [280,89,103,-9,top]
        ],true,2);
      }
    } else if(band) {
      // Gold marching-band frogging.

      for(let i=0;i<4;i++) {
        const y=20+i*44;
        const x=D+25+Math.max(0,125-y)*belly/290-
          Math.max((y-125)*.32,(125-y)*.1);

        a.panel(gold,x,y,68*f,x,y+12,68*f);

        if(!low) {
          for(const s of sides) {
            a.tri(gold,
              [x,y,s*66*f],
              [x,y+12,s*66*f],
              [x-4,y+23,s*82*f]
            );
          }
        }
      }

      a.loft(gold,4,[
        [230,68,76],
        [264,64,72]
      ],true,2);
    } else if(cop||outfit==='coverall') {
      for(const s of sides) {
        a.panel(dark,
          D+20+belly*.22,69,30*f,
          D+22,134,30*f,
          s*56*f
        );
      }

      if(cop) {
        if(pal) for(const s of sides) {
          a.tri(rgb(pal.shirt), [D-10,222,s*4], [D-10,222,s*57], [D+11,175,s*35]);
        }
        a.tri(badge,
          [D+23,173,-78],
          [D+23,173,-34],
          [D+25,129,-56]
        );
      }
    } else if(track) {
      a.panel(cream,B+4,-18,6,D+23,126,6);
    }

    // Shield on the breast of a named officer's suit, in the existing chest batch.
    if(suit && pal?.badge) {
      a.panel(badge,D+22,132,21,D+9,170,21,-79);
      a.tri(badge,[D+22,132,-100],[D+22,132,-58],[D+23,115,-79]);
    }

    // Small, portrait-matched colour cues in the existing chest batch.
    if (o.chain) {
      const chain=rgb(o.chain);
      for(const s of sides) {
        a.quad(chain, [D+23,116,0], [D+23,128,0],
          [D-5,230,s*54], [D-3,222,s*62]);
      }
    }
    if (o.bowtie) {
      const knot=rgb(o.bowtie);
      for(const s of sides) a.tri(knot,[D+16,204,0],[D+14,204+s*23,s*57],[D+14,204-s*23,s*57]);
      a.panel(tint(knot,1.24),D+19,191,12,D+19,216,12);
      a.panel(tint(daltonShirt,.66),D+15,44,6,D+26,126,6);
      a.panel(tint(daltonShirt,.66),D+26,126,6,D+3,192,6);
    } else if (o.pocketSquare) {
      a.tri(cream,[D+19,134,-125],[D+12,161,-99],[D+19,134,-77]);
    }

    // White apron bib and neck straps.

    if(bib) {
      a.panel(white,B+11,-18,waist*.76,D+31,126,84*f);
      a.panel(white,D+31,126,84*f,D+7,189,74*f);

      for(const s of sides) {
        a.panel(white,
          D+8,187,10,
          91*neckSize,260,10,
          s*69*f
        );
      }
    }

    a.finish();

    // NECK

    a=batch(neck);

    a.loft(tint(skin,.91),M,[
      [-17,57*neckSize,60*neckSize],
      [119,53*f,56*f]
    ],false,0);

    a.finish();

    // HEAD
    // The chin-to-crown dimension remains 235 mm.

    a = batch(head);

    const long=style==='long';
    const curl=style==='curls';
    const crop=style==='crop';
    const slick=style==='slick';
    const shadow=tint(skin,.68);

    const face=[
      [0,53,49,31],
      [66,90,74,9],
      [148,104,79,-7],
      [bald?235:206,57,50,-11]
    ];

    if(low) face.splice(1,2,[94,97,76,2]);
    if(hi) face.splice(1,0,[26,74,62,18]);

    if(bald&&!low) {
      face.splice(-1,0,[201,91,74,-11]);
    }

    if(low&&!bald) {
      a.loft(skin,6,[
        [0,55,52,30],
        [x=>121+55*x,102,80,-4]
      ],false,1);
    } else {
      if(hero) {
        const keep=face.findIndex(row=>row[0]>=66);
        if(keep>=0) {
          face.splice(0,keep,
            [0,58,55,29],
            [10,69,64,23],
            [24,79,70,17],
            [54,87,73,11]
          );
        }
      }
      a.loft(skin,N,face,false,bald?3:1);
    }

    for(const s of sides) {
      const z=s*30;

      if(!specs) {
        a.panel(shadow,101,111,18,101,125,21,z);

        if(hero) {
          // Eye: white sclera, a distinct iris/pupil, and a browline
          // separate from the under-brow socket shadow above, so the
          // eye reads as an organ instead of a flat ink slit. Kept
          // narrower than a first pass so the face doesn't read as
          // wide-eyed/startled.
          const sclera=rgb('ded2bf');
          const iris=rgb('3c2a18');
          const pupil=rgb('0c0906');

          a.panel(sclera,102,107.5,9,102,112.5,10,z);
          a.panel(iris,103,108.3,5.5,103,111.7,6,z);
          a.tri(pupil,
            [104,109.2,z+s*1.6],
            [104,110.8,z+s*1.6],
            [104,110,z+s*3.2]
          );

          // Upper eyelid line sits right above the sclera, separating
          // it crisply from the socket shadow instead of blending in.
          a.panel(tint(skin,.6),102,112.5,10,101.6,114.5,11.5,z);
        } else {
          a.panel(ink,102,106,11,102,113,12,z);
        }
      }

      if(hero) {
        // Eyebrow sits above the glasses' top rim, so it's drawn
        // regardless of `specs` instead of being hidden along with
        // the rest of the eye. A second, slightly narrower strip
        // behind it adds texture/thickness rather than one flat slab.
        a.panel(hair,103.2,123,13,102.4,127.5,7,z-s*1);
        a.panel(tint(hair,.82),103.6,124,10,102.8,126.8,5.5,z-s*1);
      }

      const e=[6,100,s*89];
      const l=[17,60,s*72];
      const r=[23,117,s*73];

      a.tri(skin,l,e,r);

      if(!low) {
        a.tri(shadow,l,[-13,94,s*75],e);
      }

      // Short sideburns to mid-ear.

      if(!bald&&!low) {
        a.quad(hair,
          [5,90,s*81],
          [0,166,s*84],
          [49,158,s*77],
          [35,89,s*79]
        );
      }

      if(hero&&!low) {
        // Earlobe and inner-ear shading, so the ear reads as a
        // modelled form rather than the flat cheek/jaw triangle
        // above. Kept small and tucked under the sideburn/hair line
        // so it doesn't alter the accepted jaw silhouette.
        a.tri(tint(skin,.93),
          [-13,94,s*75],[-20,80,s*71],e
        );
        a.tri(shadow,
          [-13,94,s*75],[-20,80,s*71],[-16,87,s*73]
        );
      }
    }

    a.tri(tint(skin,1.1),
      [99,118,0],[119,69,0],[98,66,14]
    );

    a.tri(shadow,
      [99,118,0],[98,66,-14],[119,69,0]
    );

    if(hero) {
      // Nostril shading at the base of the nose, either side of the
      // septum, so the nose reads as a 3D form instead of a flat wedge.
      for(const s of sides) {
        a.tri(shadow,
          [111,72,s*5],
          [103,69,s*13],
          [109,66,s*9]
        );
      }
    }

    if(!hero) {
      a.panel(tint(skin,.49),98,36,19,99,41,18);
    } else {
      // Closed, neutral mouth for the idle pose: a soft lip-line crease
      // with a subtle upper/lower lip, not an open grin with teeth,
      // since this is the look seen through almost all of gameplay. A
      // visible smile can be a separate expression state later, but
      // the default must read as relaxed rather than performing.
      const lip=tint(bodySkin,.74);
      const seam=rgb('3c1f16');

      const row=[
        [-26,40.2,38.3,36.6],
        [-16,41.6,39.3,37.6],
        [-7,42.6,40.1,38.3],
        [0,43,40.5,38.7],
        [7,42.6,40.1,38.3],
        [16,41.6,39.3,37.6],
        [26,40.2,38.3,36.6]
      ];
      const point=(r,i)=>[
        109+(r[i]-24)/15,
        r[i],
        r[0]
      ];
      const seamPt=(r)=>[
        109+(r[2]-24)/15,
        r[2]+.3,
        r[0]
      ];

      for(let i=1;i<row.length;i++) {
        const l=row[i-1], r=row[i];

        a.quad(lip,
          point(l,1),seamPt(l),seamPt(r),point(r,1)
        );

        a.quad(seam,
          point(l,2),seamPt(l),seamPt(r),point(r,2)
        );

        a.quad(tint(lip,.86),
          point(l,2),point(l,3),point(r,3),point(r,2)
        );
      }
    }

    // HAIR
    // The rear contour expands at the occiput and then rounds
    // into the crown. Dalton gets a shallow forward lift.

    if (hero && !o.theo) {
      daltonHair(a, hair, hi);
    } else if(o.sideTufts) {
      for(const s of sides) {
        a.quad(hair,[72,112,s*57],[62,164,s*60],[0,165,s*86],[0,97,s*84]);
        a.quad(hair,[0,97,s*84],[0,165,s*86],[-108,162,s*35],[-99,84,s*31]);
        a.tri(hair,[22,126,s*78],[28,151,s*80],[-35,168,s*95]);
      }
    } else if(!bald) {
      // Tier 2: when a weighted hair profile (o.hairProfile) picked crown/side/rear
      // multipliers, they drive the same loft the old curl/crop/slick ternaries did,
      // so generic civilians get per-profile hair volume without a new mesh path.
      const v=hp?hp.crown:curl?12:crop?-2:0;
      const sideV=hp?hp.side:0;
      const rearV=hp?hp.rear:0;

      const R=[
        [
          (x,z)=>118+55*x-8*Math.abs(z)+(curl?9*x*z:0),
          104+v,83+v,-7+sideV*.3
        ],
        [
          x=>193+(slick?13:5)*x,
          105+v,85+v,-10+sideV*.3
        ],
        [235,54+rearV*.2,47+rearV*.2,-8+rearV*.2]
      ];

      if(hi||(!low&&hat==='none')) {
        R.splice(2,0,[
          x=>218+10*x,87,70,-9,tint(hair,1.13)
        ]);
      }

      if(hi) {
        R.splice(1,0,[
          x=>146+33*x,111,87,-11
        ]);
      }

      a.loft(hair,low?6:8,R,false,low?2:3);

      if(long||(female&&curl)) {
        // Termination position (bob/shoulder/long, from the hair profile) scales
        // how far this drop loft reaches down the back.
        const termK=hp&&hp.term==='bob'?.55:hp&&hp.term==='long'?1.35:1;
        a.loft(hair,M,[
          [-74,54,96,-85*termK],
          [123,62,94,-63*termK]
        ],false,1);
      }
    }

    // BEARD AND MOUSTACHE

    if (hero && !o.theo) {
      daltonStubble(a);
    } else if(o.moustache) {
      a.panel(rgb(o.moustache),104,43,31,105,58,25);
    } else if(o.beard) {
      const beard=rgb(o.beard);

      a.panel(beard,83,-13,45,104,34,56);
      a.panel(beard,103,43,42,104,57,35);

      for(const s of sides) {
        a.quad(beard,
          [83,-13,s*44],
          [104,34,s*55],
          [25,92,s*80],
          [-8,23,s*64]
        );
      }
    }

    // GLASSES

    if(specs) {
      const round=o.glasses==='round';
      const clear=o.glasses==='clear';

      // 'clear' is Dalton's everyday frames: classic aviators — a
      // thin light-metal frame and a pale, see-through lens tint,
      // distinct from the darker 'tint' sunglasses he can switch to
      // on demand (one replaces the other, they never render
      // together).

      const C=round?rgb('8c887a'):
        o.glasses==='tint'?rgb('79533c'):
        clear?rgb('c2bfa8'):ink;

      const rim=C;

      const lensTint=round?rgb('aee3ef'):
        o.glasses==='tint'?rgb('2b1f17'):
        clear?rgb('e8f0f1'):rgb('3a3a3a');

      if(clear) {
        // Aviator double bridge: two thin bars over the nose instead
        // of one solid slab, as on a real aviator frame.
        a.panel(C,109,115.5,3.2,109,118.5,3.2);
        a.panel(C,109,109.5,3.2,109,112.5,3.2);
      } else {
        // Bridge in the frame's own colour, not a fixed ink slab,
        // so sunglasses and round specs don't share one silhouette.
        a.panel(C,109,113,7,109,117,7);
      }

      for(const s of sides) {
        const z=s*34;

        if(clear) {
          // Aviator teardrop: narrow brow bar at the top tapering
          // down into a wider bulge, then rounding back in at the
          // bottom tip, built as three chained trapezoid panels
          // (bottom->mid->top) instead of one straight-sided shape.
          const rimPts=[[82,23],[91,35],[111,34],[128,19]];
          const lensPts=[[84,19],[92,31],[109,30],[125,16]];

          for(let i=0;i<rimPts.length-1;i++) {
            a.panel(rim,
              112,rimPts[i][0],rimPts[i][1],
              112,rimPts[i+1][0],rimPts[i+1][1],
              z
            );
            a.panel(lensTint,
              111,lensPts[i][0],lensPts[i][1],
              111,lensPts[i+1][0],lensPts[i+1][1],
              z
            );
          }

          // Bright sliver along the upper-outer edge reads as a
          // specular highlight on the lens.

          a.tri(tint(lensTint,1.8),
            [111,106,z+s*22],
            [111,117,z+s*15],
            [111,112,z+s*25]
          );

          a.quad(C,
            [110,112,s*65],
            [110,120,s*65],
            [-6,122,s*84],
            [-6,114,s*84]
          );
        } else {
          // Outer rim sits proud of the lens to read as a frame
          // edge instead of one undifferentiated flat plane.

          a.panel(rim,
            112,round?94:88,round?19:28,
            112,126,round?23:33,
            z
          );

          a.panel(lensTint,
            111,round?97:91,round?16:25,
            111,122,round?20:30,
            z
          );

          // A bright sliver along the upper-outer edge reads as a
          // specular highlight, separating lens from frame at a glance.

          a.tri(tint(lensTint,1.8),
            [111,round?100:93,z+s*(round?9:15)],
            [111,round?108:101,z+s*(round?5:10)],
            [111,round?104:97,z+s*(round?13:19)]
          );

          a.quad(C,
            [110,110,s*65],
            [110,119,s*65],
            [-6,122,s*84],
            [-6,114,s*84]
          );
        }
      }
    }

    // HATS

    if(hat!=='none') {
      const col=hatCol;

      a.loft(col,M,[
        [172,115,98],
        [fed?295:257,fed?90:101,fed?77:81]
      ],true,2);

      if(fed) {
        if(o.hatBand) a.loft(rgb(o.hatBand),M,[[179,116,99],[204,111,95]],true,0);
        const r=[
          [164,178,73],
          [0,178,147],
          [-164,178,73],
          [-164,178,-73],
          [0,178,-147],
          [164,178,-73]
        ];

        for(let i=1;i<5;i++) {
          a.tri(col,r[0],r[i],r[i+1]);
        }
      } else {
        a.panel(cop?rgb(pal?.brim||'141e2d'):col,82,183,84,179,166,63);
      }

      if(cop) {
        a.tri(badge,
          [136,218,-17],
          [136,218,17],
          [129,240,0]
        );
      }
    }

    a.finish();

    function armProfile(rows, peak, span, gain) {
      if (!hero) return rows;
      for (const r of rows) {
        if (!Number.isFinite(r[0])) continue;
        const u = (r[0] - peak) / span;
        const k = 1 + gain * Math.max(0, 1 - u * u);
        r[1] *= k;
        r[2] *= k;
      }
      return rows;
    }

    // PAIRED LIMBS

    for(const s of sides) {
      const t=s<0?'L':'R';

      const shoulder=j['shoulder'+t];
      const elbow=j['elbow'+t];
      const wrist=j['wrist'+t];

      const hip=j['hip'+t];
      const knee=j['knee'+t];
      const ankle=j['ankle'+t];

      function limb(C,R,caps=3) {
        for(const r of R) {
          r[1]*=limbSize;
          r[2]*=limbSize;
        }

        a.loft(C,N,R,false,caps);

        if(track) {
          for(let i=1;i<R.length;i++) {
            const u=R[i-1],v=R[i];
            const z=s*(u[2]+2);
            const Z=s*(v[2]+2);

            const topY=typeof v[0]==='function'?
              v[0](0,s):v[0];

            a.quad(cream,
              [-13,u[0],z],
              [13,u[0],z],
              [13,topY,Z],
              [-13,topY,Z]
            );
          }
        }
      }

      // UPPER ARM
      // The section immediately below the shoulder joint forms
      // a deltoid cap. Dress sleeves finish higher on the arm.

      a=batch(shoulder);

      const sleeve=[
        [-344,41,40,0,accentBand('shoulder-yoke',short?skin:top)],
        [dress?-112:-181,57,50,0,short?skin:top],
        [-16,67,60],
        [35,41,37,0,accentBand('rolled-sleeves',null)]
      ];

      if(low) {
        sleeve.splice(2,1);
        sleeve[2]=[(x,z)=>25-25*s*z,60,54];
      }

      if(hi) {
        sleeve.splice(1,0,[-276,50,46,-5]);
        sleeve.splice(-1,0,[17,60,52]);
      }

      if(yoke) sleeve[sleeve.length-1][4]=yoke;
      if(cut && !hero) {
        // Scale the sleeve independently of the forearm, hand, and leg thickness.
        const fit=1.22*cut.upperArms/limbSize;
        for(const r of sleeve) { r[1]*=fit; r[2]*=fit; }
      }
      limb(top, armProfile(sleeve, -150, 185, cut?cut.upperArms-1:.14));
      a.finish();

      // FOREARM

      a=batch(elbow);

      const fore=[
        [-267,31,26],
        [-94,48,44],
        [34,42,39,0,accentBand('sleeve-trim',null)]
      ];

      if(hi) fore.splice(1,0,[-226,39,34,0,dark]);
      if(low) fore.splice(1,1);

      if (hi && s < 0) {
        // Split off the cuff. The band and case move with the forearm.
        const gold = rgb('b99758');
        fore.splice(0,1,
          [-267,31,26,0,bodySkin],[-264,31,26,0,bodySkin],
          [-263,33,28,0,gold],[-247,33,28,0,gold],
          [-246,31,26,0,bodySkin],[-243,31,26,0,bodySkin],
          [-242,34,29,0,dark]);
        const back=[[-12,-268,-27],[-12,-242,-27],[12,-242,-27],[12,-268,-27]];
        const rim=back.map(([x,y])=>[x,y,-36]);
        for (let k=0;k<4;k++) {
          const n=(k+1)%4;
          a.quad(tint(gold,.82),back[k],back[n],rim[n],rim[k]);
        }
        a.quad(gold,...rim);
        a.quad(rgb('302721'),[-9,-265,-36.7],[-9,-245,-36.7],[9,-245,-36.7],[9,-265,-36.7]);
        a.tri(gold,[-.9,-256,-37.1],[-4,-249,-37.1],[.9,-255,-37.1]);
        a.tri(gold,[0,-254,-37.1],[6,-258,-37.1],[0,-256,-37.1]);
      }
      limb(short ? skin : top, armProfile(fore, -94, 128, .09), 2);
      a.finish();

      // HAND
      // Retains the original small palm and finger dimensions.

      a=batch(wrist);

      const hand=[
        [-176,27,15,15],
        [-83,42,23,4],
        [14,31,22]
      ];

      if(low) hand.splice(1,1);
      if(hi) hand.splice(1,0,[-140,38,19,9]);

      a.loft(skin,hi?6:4,hand,false,1);

      if(!low) {
        const thumb=[54,-98,-s*19];

        a.tri(skin,
          [29,-22,0],
          [37,-94,14*s],
          thumb
        );

        a.tri(shadow,
          [29,-22,0],
          thumb,
          [16,-80,-22*s]
        );
      }

      data.hands.push(a.finish());

      // PISTOL

      if(s>0) {
        a=batch(wrist);

        a.loft(ink,4,[
          [-22,93,15,63],
          [11,93,15,63]
        ],true);

        if(hi) {
          a.loft(rgb('382b24'),4,[
            [-113,20,14,-9],
            [-21,23,14,8]
          ],true,1);
        }

        data.gun=a.finish();
        data.gun.visible=false;
      }

      // THIGH

      a=batch(hip);

      const thigh=[
        [-473,49,49],
        [-375,60,57],
        [-119,88,76,-5],
        [34,77,70,-7]
      ];

      if(!hi) thigh.splice(1,1);

      // Only the exposed portion under a dress requires geometry.
      if(dress) thigh.splice(1,2,[-295,57,53]);

      if(hi) {
        thigh.splice(2,0,[
          -190,77,68,0,tint(pants,1.1)
        ]);
      }

      if(!dress&&tc) { for(const r of thigh) { r[1]*=thighCut; r[2]*=thighCut; } }

      limb(dress?skin:pants,thigh,1);
      a.finish();

      // CALF AND LOWER TROUSER LEG

      a=batch(knee);

      const shin=[
        [-448,dress?29:hero?44:47,dress?26:hero?41:43],
        [-287,dress?43:62,dress?36:56,-7],
        [-137,66,58,-12],
        [38,51,49]
      ];

      if(low||track) shin.splice(1,1);

      if(!dress&&tc) {
        const last=shin.length-1;
        shin.forEach((r,i)=>{ const k=i===last?cuffCut:kneeCut; r[1]*=k; r[2]*=k; });
      }

      limb(dress?skin:pants,shin,2);
      a.finish();

      // BOOTS AND SHOES
      // Sole retains the original -75 to +185 mm contact span.

      a=batch(ankle);

      const boot=[
        [-78,130,53*f,55],
        [-52,130,54*f,55,ink],
        [-24,119,51*f,49],
        [dress?-6:29,64,46*f,1]
      ];

      if(!hi) boot.splice(1,1);

      a.loft(shoe,N,boot,true);
      a.finish();
    }

    return pose(g,{hero});
  }

  // ============================================================
  // FOOT TRAJECTORIES
  // Cycle time, ankle x, ankle y, pitch, then their derivatives.
  // ============================================================

  const walkKeys=[
    [.68,-211,213,-.85,2400,-330,3],
    [.80,76,156,-.29,2230,-390,5],
    [.937,337,122,.20,470,-130,2]
  ];

  const runKeys=[
    [.49,-535,475,-1.36,900,40,1],
    [.74,18,331,-.78,2880,-826,4],
    [.91,402,166,.13,180,-860,2]
  ];

  function foot(t,run,k) {
    const gain=.88;
    const reach=k*gain;
    const speed=(run?2500:1440)*reach;
    const end=run? .31:.57;
    const push=run? .13:.23;
    const heel=(run? .13:.24)*gain;
    const toe=-(run?1.03:.94)*gain;

    // Renderer advances phase by dist * K / .88.
    // Preserve original stance timing for both gaits.
    function roll(u,boundary=false) {
      const back=u<.06;
      const pivot=back?-75:185;
      const v=back?1-u/.06:clip(1-(end-u)/push);
      const r=(back?heel:toe)*v*v*(2-v);
      const C=cos(r),S=sin(r);

      const x=315*reach-speed*u+
        pivot*(1-C)-78*S;

      const y=78*C-pivot*S;

      if(!boundary) return {x,y,r};

      // Match ankle velocity through toe-off and heel strike.
      const dr=back?-heel/.06:toe/push;

      return [
        back?1:end,
        x,y,r,
        -speed-y*dr,
        -(78*S+pivot*C)*dr,
        dr
      ];
    }

    if(t<=end) return roll(t);

    const keys=run?runKeys:walkKeys;

    function knot(i) {
      if(i<0) return roll(end,true);
      if(i===keys.length) return roll(0,true);

      const [u,x,y,r,dx,dy,dr]=keys[i];

      return [
        u,
        x*reach,
        78+(y-78)*gain,
        r*gain,
        dx*reach,
        dy*gain,
        dr*gain
      ];
    }

    function swing(at) {
      let i=0;

      while(i<keys.length && at>=keys[i][0]) i++;

      const a=knot(i-1);
      const b=knot(i);
      const dt=b[0]-a[0];
      const u=(at-a[0])/dt;
      const h=u*u*(3-2*u);
      const v=dt*u*(1-u);

      function curve(n) {
        return mix(a[n],b[n],h)+
          v*((1-u)*a[n+3]-u*b[n+3]);
      }

      return {
        x:curve(1),
        y:curve(2),
        r:curve(3)
      };
    }

    // Symmetric phase smoothing without lag or frame history.
    // Collapse the sampling radius at contact boundaries.
    const F=swing(t);
    const edge=clip(Math.min(t-end,1-t)/.065);
    const radius=.026*edge*(2-edge);

    const a=swing(t-radius);
    const b=swing(t+radius);

    F.x=.5*F.x+.25*(a.x+b.x);
    F.y=.5*F.y+.25*(a.y+b.y);
    F.r=.5*F.r+.25*(a.r+b.r);

    // Preserve sole clearance after smoothing.
    F.y=Math.max(
      F.y,
      78*cos(F.r)-(F.r>0?-75:185)*sin(F.r)
    );

    return F;
  }

  // ============================================================
  // POSE
  // Every call reconstructs the complete pose from its arguments.
  // ============================================================

  function pose(g,s={}) {
    const d=g.userData, j=d.joints, R=j.root, P=j.pelvis;
    const hero=s.hero===undefined?d.hero:s.hero;
    const style=(s.style|0)&3;
    const moving=!!s.moving, run=moving&&!!s.run;
    const p=s.phase||0, w=sin(p);
    const punch=clip(s.punch||0);
    const wind=clip(s.wind||0) * (1-punch);
    const aim=!!s.gun&&!s.down;
    const fight=aim?1:clip(wind+punch);
    const side=hero?1:[1,-1,1,-1][style];
    const bridge=!!s.bridge&&moving&&!run&&!fight&&!s.down;
    let rest,handY;
    if(bridge) {
      pose(g,{hero,style});
      rest={};
      for(const key of ['shoulderL','elbowL','wristL','shoulderR','elbowR','wristR'])
        rest[key]=j[key].quaternion.clone();
      handY=d.hands.map(h=>h.scale.y);
    }
    for(const key in j) j[key].rotation.set(0,0,0,'XYZ');
    R.position.set(0,0,0);

    const motion = hero && !bridge && !fight && !s.down ? d.liveMotion : null;

    if (motion && !d.restUpperY) {
      d.restUpperY = [
        j.chest.position.y,
        j.neck.position.y,
        j.head.position.y
      ];
    }

    if (d.restUpperY) {
      j.chest.position.y = d.restUpperY[0];
      j.neck.position.y = d.restUpperY[1];
      j.head.position.y = d.restUpperY[2];
    }

    d.gun.visible=aim;
    for(const hand of d.hands) hand.scale.y=s.down?1:1-Math.max(.42 * fight,run? .30:0);
    if(d.skirt) {
      const attr=d.skirt.geometry.attributes.position;
      attr.array.set(d.rest);
      attr.needsUpdate=true;
    }
    if(s.down) {
      R.rotation.z=PI/2;
      R.position.y=(d.hero? .162:.147) * R.scale.x * d.b;
      j.spine.rotation.z=.025;
      j.neck.rotation.z=.035;
      j.head.rotation.y=.51;
      j.shoulderL.rotation.x=.72;
      j.shoulderR.rotation.x=-.34;
      j.elbowL.rotation.z=.22;
      j.elbowR.rotation.z=.08;
      j.wristL.rotation.y=-1.2;
      j.wristR.rotation.x=-.31;
      j.hipL.rotation.set(.21,0,.062);
      j.hipR.rotation.set(-.14,0,.196);
      j.kneeL.rotation.z=-.16;
      j.kneeR.rotation.z=-.43;
      j.ankleL.rotation.set(.2,.23,-.84);
      j.ankleR.rotation.set(-.1,-.4,-.53);
      return g;
    }
    const stride=[1,1.035,.855,.94][style];
    const roll=[1,1.24,.63,1.5][style];
    const amp=[1,1.16,.78,.84][style];
    const gain=.88;
    // Fixed character preference and asymmetric body timing.
    const bias=hero?1:side * (.78+.19 * sin(17 * d.height+5 * d.b+style));
    const q=p-.065 * bias * w;
    const lag=run? .18:.23;
    const chest=q-lag;
    let y=935,z=side * 43,x=0;
    let yaw=-side * .055,tilt=-side * .057;
    let lean=hero?-.04:-.018,bank=side * .045,turn=side * .09;
    if(moving) {
      // Transfer weight onto the loaded leg.
      const load=sin(p+(run? .53:.10));
      const sway=load * (1+.085 * bias * load);
      y=(run?897-51 * gain * sin(2 * p):917-10 * gain * cos(2 * p))
        -gain * bias * (run?3.8:2.4) * load;
      x=gain * (run?6:3) * sin(2 * p-.42);
      z=-(run?16:29) * roll * gain * sway;
      yaw=-(run? .205:.158) * stride * gain * cos(q);
      tilt=(run? .045:.061) * roll * gain * sin(q+(run? .32:.02)) * (1+.065 * bias * w);
      // Chest continues turning after the pelvis reverses.
      lean=gain * ((run?-.178:-.045)-(run? .022:.012) * cos(2 * chest-.45)
        -.006 * bias * sin(chest));
      turn=(run? .24:.14) * amp * gain * (cos(chest)+.056 * bias * cos(2 * chest-.62));
      bank=-(run? .039:.050) * roll * gain * sin(chest+(run? .32:.02)) * (1+.06 * bias * w);
      if(bridge) {
        y=mix(935,y,.55);
        x *= .55;
        z=mix(side * 43 * roll,z,.55);
        yaw=mix(-side * .055,yaw,.55);
        tilt=mix(-side * .057 * roll,tilt,.55);
        lean=mix(hero?-.04:-.018,lean,.5);
        bank=mix(side * .045,bank,.5);
        turn=mix(side * .09,turn,.5);
      }
    } else {
      z *= roll;
      tilt *= roll;
      if(fight) {
        y-=fight * 40;
        x=aim?16:-66 * wind+74 * punch;
        z=mix(z,aim?0:41 * wind-43 * punch,fight);
      }
    }
    if(fight) {
      yaw=mix(yaw,aim?-.22:-.44 * wind+.46 * punch,fight);
      turn=mix(turn,aim?-.34:-.76 * wind+.73 * punch,fight);
      lean=mix(lean,aim?-.09:.07 * wind-.24 * punch,fight);
      bank *= 1-fight;
      tilt *= 1-fight;
      if (aim && hero && !moving && d.liveMotion) {
        const idle84 = d.liveMotion.time;
        y += 3.5 * sin(1.54 * idle84 + .18 * sin(.47 * idle84));
        z += 8 * sin(.69 * idle84 + .35 * sin(.41 * idle84));
      }
    }

    function settle(key, gait, rest) {
      const last = motion.lastPose || (motion.lastPose = {});

      if (moving) last[key] = gait;

      return mix(
        rest,
        last[key] === undefined ? rest : last[key],
        motion.moveMix
      );
    }

    let breath = 0, shift = 0;

    if (motion) {
      const t = motion.time;
      const b = motion.bodyBank;

      // Slightly irregular breathing rhythm.
      breath = sin(1.54*t + .18*sin(.47*t));

      // Slow changes of supporting leg with a natural pause.
      shift = Math.tanh(1.65*cos(.69*t + .35*sin(.41*t)));

      // Pelvis translation and weight transfer.
      x = settle('x', x, 2.5*breath);
      y = settle('y', y, 930 + 4*shift*shift + .7*breath);
      z = settle('z', z, 8 + 34*shift) + 48*b;

      // Pelvis follows the turn with reduced amplitude.
      tilt = settle('tilt', tilt, -.012 - .045*shift) + .32*b;
      yaw = settle('yaw', yaw, -.045 - .018*shift) + .12*motion.lookYaw;

      // Chest carries most of the cornering lean.
      bank = settle('bank', bank, .010 + .032*shift) + b;
      turn = settle('turn', turn, .066 + .023*shift) + .42*motion.lookYaw;

      // Breathing opens the chest during inhalation.
      lean = settle('lean', lean, -.042 + .017*breath) - .07*Math.abs(b);

      j.chest.position.y += .0035*breath*(1 - motion.moveMix);
    }

    const Q=(rx,ry,rz)=>new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
    P.quaternion.copy(Q(tilt,yaw,0));
    // Dalton faces +X. Fade out the posture offsets with the existing run blend.
    const daltonEase = motion && !s.gun ? 1 - motion.runMix : 0;
    const daltonLift = daltonEase * (Math.PI / 180);
    const chestLean = daltonLift ? lean + 1.5*daltonLift : lean;
    const upper=Q(bank,turn,chestLean);
    const mid=Q(mix(tilt,bank,.68),mix(yaw,turn,.57),chestLean * .55);
    j.spine.quaternion.copy(P.quaternion).invert().multiply(mid);
    j.chest.quaternion.copy(mid).invert().multiply(upper);
    j.neck.quaternion.copy(upper).invert().multiply(Q(0,turn * .31,lean * .36));
    const headTY=-turn * .26, headTZ=-lean * .31;
    if (motion) {
      const dt=Math.min(Math.max(motion.poseDt||0,0),.15);
      if (dt<=0 || motion.headY===undefined) {
        motion.headY=headTY; motion.headVY=0;
        motion.headZ=headTZ; motion.headVZ=0;
      } else {
        // Critically damped spring: head lags/settles behind the chest turn instead of snapping.
        const STIFF=180, DAMP=2 * Math.sqrt(STIFF), STEP=1/60;
        let rem=dt;
        while (rem>1e-5) {
          const h=Math.min(rem,STEP);
          let a=STIFF * (headTY-motion.headY)-DAMP * motion.headVY;
          motion.headVY+=a * h; motion.headY+=motion.headVY * h;
          a=STIFF * (headTZ-motion.headZ)-DAMP * motion.headVZ;
          motion.headVZ+=a * h; motion.headZ+=motion.headVZ * h;
          rem-=h;
        }
      }
      j.head.rotation.set(0,motion.headY,motion.headZ);
    } else {
      j.head.rotation.set(0,headTY,headTZ);
    }
    const legs=[];
    for(const sign of [-1,1]) {
      const tag=sign < 0?'L':'R';
      const hip=j['hip'+tag];
      const off=hip.position.clone().multiplyScalar(1000).applyQuaternion(P.quaternion);
      let F;
      if(moving) {
        let t=(p/(2 * PI)+(sign>0? .5:0))%1;
        if(t < 0) t++;
        // Vary recovery timing only while airborne.
        const end=run? .31:.57;
        if(t>end) {
          const u=(t-end)/(1-end);
          const h=sin(PI * u);
          t+=sign * bias * (run? .009:.007) * h * h;
        }
        F=foot(t,run,stride);
        F.z=sign * (d.H-(run?39:19));
        if (hero && !bridge && !fight && d.liveFeet) {
          plantDaltonFoot(d.liveFeet, tag, F, t, end);
        }
        if(bridge) {
          // Reconstruct the ankle around the ground contact pivot.
          const pivot=F.r>0?-75:185;
          const anchor=F.x+pivot * cos(F.r)+78 * sin(F.r);
          const start=(sign===side?-38:90)+pivot;
          F.r *= .48;
          F.x=mix(start,anchor,.48)-pivot * cos(F.r)-78 * sin(F.r);
          F.y=78 * cos(F.r)-pivot * sin(F.r);
          F.z=mix(sign * (d.H+15),F.z,.48);
        }
      } else {
        F={x:mix(sign===side?-38:90,-sign * 173,fight),y:78,r:0,z:sign * (d.H+15+fight * 49)};
      }
      const X=F.x-x-off.x, Z=F.z-z-off.z;
      if(moving) {
        const reach=865;
        const cap=F.y-off.y+sqrt(Math.max(0,reach * reach-X * X-Z * Z));
        const band=run?20:12;
        const h=Math.max(0,band-Math.abs(y-cap));
        y=Math.min(y,cap)-h * h/(4 * band);
      } else {
        y=Math.min(y,F.y-off.y+sqrt(Math.max(0,867.9 * 867.9-X * X-Z * Z)));
      }
      legs.push({tag,hip,X,Z,F,off});
    }
    R.position.set(x,y-935,z).multiplyScalar(d.height/1780);

    if (motion) {
      const idle = 1 - motion.moveMix;

      // Anticipate turns and retain a small amount of idle movement.
      const gaze = motion.lookYaw + .025*idle*shift;

      const neckQ = Q(
        .36*bank,
        .24*turn + .48*gaze,
        .38*lean + 1.2*daltonLift
      );

      const headQ = Q(
        .105*bank,
        .06*turn + gaze,
        .09*lean - .007*idle*breath + daltonLift
      );

      j.neck.quaternion.copy(upper).invert().multiply(neckQ);
      j.head.quaternion.copy(neckQ).invert().multiply(headQ);

      // Measure the actual head height after pelvis correction.
      const v = motion.tmp || (motion.tmp = new T.Vector3());

      const rise = (bone, q) => {
        return v.copy(bone.position).applyQuaternion(q).y;
      };

      const h = y*.001
        + rise(j.spine, P.quaternion)
        + rise(j.chest, mid)
        + rise(j.neck, upper)
        + rise(j.head, neckQ);

      if (motion.meanY === undefined) {
        motion.meanY = h;
      }

      motion.meanY += (h - motion.meanY) *
        (1 - Math.exp(-motion.poseDt / .13));

      // Absorb vertical movement within anatomical limits.
      const limit = .007 + .010*motion.runMix;

      const lift = motion.moveMix * limit *
        Math.tanh(.72*(motion.meanY - h)/limit);

      j.neck.position.y += .6*lift;
      j.head.position.y += .4*lift;
    }

    for(const {tag,hip,X,Z,F,off} of legs) {
      const Y=y+off.y-F.y;
      const dist=Math.hypot(X,Y,Z);
      const alpha=Math.acos(clip((dist * dist+435 * 435-433 * 433)/(870 * dist)));
      const bend=-Math.acos(Math.max(-1,Math.min(1,(dist * dist-435 * 435-433 * 433)/(870 * 433))));
      const thigh=Q(-Math.atan2(Z,Y),0,Math.atan2(X,Math.hypot(Y,Z))+alpha);
      hip.quaternion.copy(P.quaternion).invert().multiply(thigh);
      const knee=j['knee'+tag];
      knee.rotation.z=bend;
      j['ankle'+tag].quaternion.copy(thigh)
        .multiply(knee.quaternion)
        .invert()
        .multiply(Q(0, F.yaw || 0, F.r));
    }
    if(d.skirt) {
      const attr=d.skirt.geometry.attributes.position;
      const knees=[j.hipL,j.hipR].map(h=>new T.Vector3(0,-.398,0).applyQuaternion(h.quaternion).add(h.position));
      for(let i=0;i < attr.count;i++) {
        const y=attr.getY(i),z=attr.getZ(i),k=knees[z>0?1:0];
        if(y < 0) {
          const v=clip(-y/.398),m=(knees[0].x+knees[1].x) * .5;
          attr.setX(i,attr.getX(i)+mix(m,k.x,clip(Math.abs(z)/(.15 * d.b))) * v);
          attr.setY(i,y+(k.y+.398) * v);
        }
      }
      d.skirt.geometry.computeBoundingSphere();
    }
    for(const sign of [-1,1]) {
      const tag=sign < 0?'L':'R',right=sign>0;
      const shoulder=j['shoulder'+tag],elbow=j['elbow'+tag],wrist=j['wrist'+tag];
      if(!moving&&!fight&&!hero&&style&&(style!==1||right)) {
        let u,v;
        const extra=d.b-1;
        if(style===1) {
          u=[-.32,-.72,.62];
          v=[.64,-.49,-.72];
        } else if(style===2) {
          u=[(right? .67:.79)+.46 * extra,right?-.74:-.61,-sign * .09];
          v=[.04,right? .09:-.03,-sign];
        } else {
          u=[-.32,-.95,sign * (.12+.34 * extra)];
          v=[.79,-.60,-sign * .18];
        }
        const down=new T.Vector3(...u).normalize();
        const fore=new T.Vector3(...v).normalize();
        const axis=new T.Vector3().crossVectors(down,fore).normalize();
        const forward=new T.Vector3().crossVectors(axis,down);
        shoulder.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(forward,down.clone().negate(),axis));
        elbow.rotation.z=down.angleTo(fore);
        wrist.rotation.z=style===2? .18:style===1?-.38:-.36;
        d.hands[right?1:0].scale.y=style===2? .86:.74;
        continue;
      }
      let swing=-.115,flex=.235,spread=.063+(d.b-1) * .27,twist=sign * .10,hand=-.08;
      if(moving) {
        // Shoulder follows chest. Elbow and wrist finish later.
        const a=chest-(hero?(run? .24:.31):.13)-sign * bias * .047;
        const drive=sign * cos(a);
        const follow=sign * sin(a-.24);
        swing=(run?-.285:.044)+amp * gain * (run? .695:.393)
          * ((1+.055 * sign * bias) * drive+.055 * cos(2 * a-.58));
        flex=run?1.54+gain * (.165 * follow+.042 * drive+.025 * sign * bias)
          :.30+gain * (.105 * sign * cos(a-.25)+.032 * follow+.022 * sign * bias);
        spread+=gain * ((run? .067:.024)+.016 * follow+.009 * sign * bias);
        twist=sign * ((run? .21:.12)+gain * .045 * drive);
        hand=(run?-.12:-.17)+gain * (run? .058:.088) * sign * sin(a-.49);
      } else if(hero&&!right) {
        swing=-.47;
        flex=1.37;
        twist=-.12;
        spread=.034;
        hand=-.44;
      } else {
        swing+=sign * side * .057;
        flex+=style * .028;
      }
      if(fight) {
        let A,B,C,D,E;
        if(aim) {
          A=right?1.44:-.10;
          B=right? .16:.61;
          C=right? .18:-.11;
          D=right? .01:.08;
          E=right?0:-.18;
        } else if(right) {
          A=mix(.29,1.48,punch);
          B=mix(2.22,.155,punch);
          C=mix(-.17,.16,punch);
          D=mix(.09,.02,punch);
          E=-.05;
        } else {
          A=.78;
          B=1.98;
          C=-.25;
          D=.08;
          E=-.22;
        }
        swing=mix(swing,A,fight);
        flex=mix(flex,B,fight);
        twist=mix(twist,C,fight);
        spread=mix(spread,D,fight);
        hand=mix(hand,E,fight);
      }
      if (motion) {

        if (moving && !run && daltonEase) swing -= .08*daltonEase*(swing - .044);
        swing = settle(
          's'+tag,
          swing,
          right ? -.058 + .018*breath : -.47 + .04*daltonEase + .012*breath
        );

        flex = settle(
          'f'+tag,
          flex,
          right ? .235 : 1.37 - .09*daltonEase
        );

        spread = settle(
          'p'+tag,
          spread,
          right ? .063 : .034
        );

        twist = settle(
          't'+tag,
          twist,
          right ? .10 : -.12
        );

        hand = settle(
          'h'+tag,
          hand,
          right ? -.08 : -.44
        );
      }

      const arm = Q(-sign*spread, twist, swing);

      if (motion) {
        arm.premultiply(
          Q(.78*motion.bodyBank, .30*motion.lookYaw, 0)
        );
      }
      shoulder.quaternion.copy(upper).invert().multiply(arm);
      elbow.rotation.z=flex;
      if(aim&&right) wrist.quaternion.copy(arm).multiply(elbow.quaternion).invert();
      else wrist.rotation.z=hand;
      if(bridge) {
        for(const name of ['shoulder','elbow','wrist'])
          j[name+tag].quaternion.slerp(rest[name+tag],.52);
        const i=right?1:0;
        d.hands[i].scale.y=mix(handY[i],d.hands[i].scale.y,.48);
      }
    }
    return g;
  }

  window.GPTPEOPLE={person,pose};

})(THREE);
/*PEO1*/
/*DOG0*/
(function () {
  'use strict';

  const T = THREE;
  const PI = Math.PI, sin = Math.sin, cos = Math.cos;

  const mat = new T.MeshLambertMaterial({
    color: 0xffffff,
    vertexColors: true,
    side: T.DoubleSide
  });

  const ink   = 0x17191c;
  const mask  = 0x312524;
  const sable = 0x593325;
  const rust  = 0x98502b;
  const tan   = 0xc27b41;
  const buff  = 0xe5ae6b;

  function dog(lod) {
    const low = lod === 1;
    const g = new T.Group();
    const j = g.userData.joints = {};

    function joint(name, parent) {
      const a = j[name] = new T.Group();
      a.name = name;
      parent.add(a);
      return a;
    }

    const root = joint('root', g);
    const chest = joint('chest', root);
    const rump = joint('pelvis', root);
    const neck = joint('neck', chest);
    const head = joint('head', neck);
    const tail = joint('tail1', rump);

    // Indexed geometry with shared vertices for smooth normals.
    // Colours are deliberately stored as unconverted sRGB values.
    function mesh(parent, rows, faces) {
      const p = [], c = [];
      const b = new T.BufferGeometry();

      for (const [x,y,z,h] of rows) {
        p.push(x,y,z);
        c.push(
          (h >> 16) / 255,
          ((h >> 8) & 255) / 255,
          (h & 255) / 255
        );
      }

      b.setAttribute('position', new T.Float32BufferAttribute(p,3));
      b.setAttribute('color', new T.Float32BufferAttribute(c,3));
      b.setIndex(faces);
      b.computeVertexNormals();

      const m = new T.Mesh(b,mat);
      parent.add(m);
      return m;
    }

    // Loft cross sections along local +X.
    // Each section is [x, centreY, radiusY, radiusZ, colour].
    // A zero-radius section is a single pointed vertex.
    // Cap flags are 1 for start, 2 for end, 3 for both.
    function loft(parent,n,sections,caps=3,shape='') {
      const v = [], f = [];
      let prev, count;

      for (const [x,y,h,w,col] of sections) {
        const a = v.length;
        const k = h ? n : 1;

        for (let i=0; i<k; i++) {
          const t = 2*PI*i/n;
          let u = cos(t), z = sin(t);

          if (shape === 'pad' && n === 4) {
            u = i===0 || i===3 ? 1 : -1;
            z = i<2 ? 1 : -1;
            if (u>0) z *= .65;
          } else if (n === 3) {
            if (i) u = -1;
            z *= 1.155;
          } else if (n === 6) {
            z *= 1.155;
          }

          const color = typeof col === 'function' ? col(u,z) : col;
          v.push([x,y+h*u,w*z,color]);

          if (a) {
            const b = (i+1)%n;

            if (k === 1) {
              for (let r=0; r<n; r++) {
                f.push(prev+r,prev+(r+1)%n,a);
              }
            } else if (count === 1) {
              f.push(prev,a+b,a+i);
            } else {
              f.push(
                prev+i,prev+b,a+i,
                a+i,prev+b,a+b
              );
            }
          }
        }

        prev = a;
        count = k;
      }

      for (let i=1; i<n-1; i++) {
        if ((caps&1) && sections[0][2]) {
          f.push(0,i+1,i);
        }
        if ((caps&2) && count>1) {
          f.push(prev,prev+i,prev+i+1);
        }
      }

      mesh(parent,v,f);
    }

    // Dark dorsal overlay, mahogany flanks and pale underside.
    const coat = u =>
      u > .86 ? 0x462a22 :
      u > .4  ? 0x84432a :
      u < -.72 ? buff : tan;

    const bib = u =>
      u < -.3 ? buff :
      u > .8 ? rust : tan;

    const N = low ? 6 : 8;

    // Deep rib cage narrowing sharply behind the last ribs.
    // The two body sections overlap at the lumbar pivot.
    loft(chest,N,[
      [-.018, .005,.088,.068,coat],
      [ .143,-.022,.145,.101,coat],
      [ .29, -.02, .155,.104,coat],
      [ .382,-.037,.112,.079,bib],
      [ .444,-.044,0,0,buff]
    ],low ? 0 : 1);

    loft(rump,N,[
      [-.336,-.021,0,0,rust],
      [-.275,-.007,.099,.088,coat],
      [-.184, .002,.121,.104,coat],
      [ .026, .005,.089,.069,coat]
    ]);

    // Neck and throat.
    loft(neck,low ? 4 : 6,[
      [-.03, 0,.119,.094,bib],
      [ .122,0,.09, .075,bib],
      [ .248,0,.064,.058,coat]
    ],0);

    // Narrow dark leather collar.
    loft(neck,low ? 4 : 6,[
      [.14, 0,.094,.08, 0x311f1a],
      [.174,0,.087,.076,ink]
    ],0);

    // Small brass identification tag.
    mesh(neck,[
      [.161,-.075, 0,   0xbd8033],
      [.164,-.103, .016,0xffcf69],
      [.168,-.122, 0,   0xac6924],
      [.164,-.103,-.016,0xe5ad49]
    ],[0,1,2,0,2,3]);

    // Long wedge-shaped head. The muzzle is part of the skull
    // silhouette so the mask remains legible at phone distance.
    const brow = u => u>.8 ? rust : u>0 ? sable : mask;

    const skull = [
      [-.071, 0,   .06, .054,coat],
      [ .004, .001,.078,.072,brow],
      [ .065,-.012,.051,.054,mask],
      [ .153,-.032,.033,.035,mask],
      [ .18, -.028,.026,.029,ink]
    ];

    if (low) skull.splice(3,1);
    loft(head,6,skull);

    loft(joint('jaw',head),low ? 3 : 4,[
      [0,0,.025,.044,mask],
      [.126,-.01,.012,.025,ink]
    ],3,'pad');

    // Erect triangular ears with dark tips and recessed-looking
    // inner planes. Small angular eyes sit under the brow.
    for (const d of [-1,1]) {
      const side = d<0 ? 'L' : 'R';
      const ear = joint('ear'+side,head);

      mesh(ear,[
        [ .023,0,-.034,mask],
        [ .023,0, .034,mask],
        [-.027,-.01,0,sable],
        [ .002,.111,0,ink],
        [ .021,.017,-.021,ink],
        [ .021,.017, .021,ink],
        [ .008,.087,0,ink]
      ],low
        ? [0,3,1, 1,3,2, 2,3,0, 0,1,2]
        : [0,3,1, 1,3,2, 2,3,0, 0,1,2, 4,6,5]
      );

      const eye = [
        [.013,.019,.068*d,ink],
        [.034,.024,.065*d,0xdaa047],
        [.053,.009,.056*d,ink],
        [.033,.005,.065*d,ink],
        [.034,.016,.068*d,ink]
      ];

      mesh(head,eye,low
        ? [0,1,2,0,2,3]
        : [0,1,4,1,2,4,2,3,4,3,0,4]
      );
    }

    // Tapered tail with a curved black terminal section.
    loft(tail,low ? 3 : 5,[
      [0,0,.036,.036,rust],
      [.215,0,.03,.03,tan]
    ],2);

    const plume = [
      [-.012,0,.032,.032,tan],
      [ .098,0,.026,.026,rust],
      [ .172,-.024,.02,.02,ink],
      [ .222,-.074,0,0,ink]
    ];

    if (low) plume.splice(1,1);
    loft(joint('tail2',tail),low ? 3 : 5,plume);

    // Limb meshes use normalized longitudinal coordinates.
    // Only their meshes scale along X. Child joint transforms
    // therefore remain free of inherited nonuniform scaling.
    for (const id of ['FL','FR','BL','BR']) {
      const fore = id[0] === 'F';
      const d = id[1] === 'L' ? -1 : 1;

      const a = joint(
        (fore ? 'shoulder' : 'hip')+id,
        fore ? chest : rump
      );

      const b = joint((fore ? 'elbow' : 'knee')+id,a);
      const c = joint((fore ? 'paw' : 'hock')+id,b);

      const foot = fore ? c : new T.Group();

      if (!fore) {
        foot.name = 'foot'+id;
        c.add(foot);
      }

      const fur = (u,z) =>
        z*d < -.4 ? buff :
        u < -.55 ? rust : tan;

      const m = low ? 3 : 5;

      // Shoulder musculature or upper thigh.
      loft(a,m,[
        [-.38,0,fore ? .039 : .059,fore ? .024 : .036,rust],
        [ .25,0,fore ? .064 : .095,fore ? .043 : .058,fur],
        [1.08,0,fore ? .032 : .045,.03,fur]
      ]);

      // Forearm or lower thigh.
      loft(b,m,[
        [-.08,0,fore ? .034 : .044,.03,fur],
        [1.038,0,.021,.019,tan]
      ]);

      // Hind metatarsus, below the backward-projecting hock.
      if (!fore) {
        loft(c,low ? 3 : 4,[
          [-.09,0,.023,.021,tan],
          [1.07,0,.019,.018,buff]
        ]);
      }

      // Compact paws with flat soles and tapered toes.
      const pad = [
        [-.032,-.002,.024,.023,tan],
        [ .022, .001,.027,.032,buff],
        [ .064,-.014,.012,.026,tan]
      ];

      if (low) pad.splice(1,1);
      loft(foot,low ? 3 : 4,pad,3,'pad');
    }

    pose(g,{mode:'stand',phase:0});
    return g;
  }

  function pose(g,s) {
    const j = g.userData.joints;
    const mode = s.mode;
    const p = s.phase || 0;

    const sit = mode === 'sit';
    const lie = mode === 'lie';
    const run = mode === 'run';
    const trot = mode === 'trot';

    const C = cos(p), S = sin(p);

    // Four principal gallop frames with cyclic interpolation.
    const frame = ((p*2/PI)%4+4)%4;
    const i = Math.floor(frame);
    const t = frame-i;

    function cycle(a,b,c,d) {
      const v = [a,b,c,d];
      return v[i]+(v[(i+1)%4]-v[i])*t;
    }

    // Lumbar height, thoracic pitch, pelvic pitch,
    // absolute neck angle and absolute head angle.
    const H = lie ? .19 :
              sit ? .282 :
              run ? cycle(.49,.45,.318,.419) : .485;

    const A = lie ? -.01 :
              sit ? .69 :
              run ? cycle(-.235,.15,.17,-.13) : 0;

    const B = lie ? .06 :
              sit ? .66 :
              run ? cycle(.265,.075,-.14,-.15) : 0;

    const N = lie ? .94 :
              sit ? 1.08 :
              run ? .36-.085*C :
              trot ? .63 : .765;

    const D = sit ? .105 :
              run ? -.15 :
              trot ? -.066 : 0;

    function set(a,x,y,z,r) {
      a.position.set(x,y,z);
      a.rotation.set(0,0,r);
      a.scale.set(1,1,1);
    }

    set(j.root,-.054,H,0,0);
    set(j.chest,0,0,0,A);
    set(j.pelvis,0,0,0,B);

    set(j.neck,.294,.01,0,N-A);
    set(j.head,.24,0,0,D-N);
    set(j.jaw,.023,-.052,0,run ? -.19 : trot ? -.068 : 0);

    for (const d of [-1,1]) {
      const a = d<0 ? j.earL : j.earR;

      set(a,-.027,.048,.04*d,
        run ? .66 : trot ? .1 : -.085
      );

      a.rotation.x = .135*d;
    }

    // Low carriage at rest, streaming behind at speed.
    const tail = lie ? -2.39 :
                 sit ? -2.82 :
                 run ? -2.92+.18*C :
                 trot ? -2.37 : -2.02;

    const tip = sit || lie ? -3.04 :
                run ? -3.02+.11*S :
                trot ? -2.52 : -2.39;

    set(j.tail1,-.278,.044,0,tail-B);
    set(j.tail2,.205,0,0,tip-tail);

    for (const id of ['FL','FR','BL','BR']) {
      const f = id[0] === 'F';
      const d = id[1] === 'L' ? -1 : 1;

      const a = j[(f ? 'shoulder' : 'hip')+id];
      const b = j[(f ? 'elbow' : 'knee')+id];
      const c = j[(f ? 'paw' : 'hock')+id];

      const R = f ? A : B;

      // Shoulder or hip attachment in its body section.
      const x = f ? .318 : -.205;
      const y = f ? .01 : -.011;
      const z = d*(f ? .071 : .076);

      // Attachment expressed in dog-local ground coordinates.
      const X = -.054+x*cos(R)-y*sin(R);
      const Y = H+x*sin(R)+y*cos(R);

      // Paw target and hind hock offset.
      let px = f ? .254 : -.318;
      let py = .026;
      let pz = z;
      let hx = -.03, hy = .149;
      let pitch = 0;

      if (sit) {
        px = f ? .225 : -.117;

        if (!f) {
          hx = -.157;
          hy = .011;
          pz *= 1.28;
        }

      } else if (lie) {
        px = f ? .453 : -.119;

        if (!f) {
          hx = -.157;
          hy = .014;
          pz += .085;
        }

      } else if (trot) {
        // FL+BR and FR+BL move as diagonal pairs.
        const k = f ? -d : d;
        const lift = Math.max(0,-k*S);

        px += k*.164*C;
        py += lift*.094;

        if (!f) hx -= .041*k*C;
        pitch = -.48*lift;

      } else if (run) {
        // Gather, rear drive, extension, foreleg recovery.
        if (f) {
          px = d<0
            ? cycle(.014,.37,.58,.189)
            : cycle(.106,.51,.654,.31);

          py += d<0
            ? cycle(.075,.135,0,.049)
            : cycle(.144,.101,.055,0);

          pitch = d<0
            ? cycle(-.97,-.75,0,-.56)
            : cycle(-1.04,-.36,.13,0);

        } else {
          px = d<0
            ? cycle(.055,-.35,-.761,-.244)
            : cycle(-.063,-.48,-.691,-.42);

          py += d<0
            ? cycle(.04,0,.079,.159)
            : cycle(0,.058,.116,.13);

          pitch = d<0
            ? cycle(-.41,0,-2.54,-1.04)
            : cycle(0,-.96,-2.25,-1.79);

          hx = cycle(-.123,.013,.124,-.081);
          hy = cycle(.076,.139,.054,.105);

          pz *= 1.33;
        }

        // Stagger contacts BR, BL, FL, FR.
        // Hold a supporting sole level through each handoff.
        const beat = f
          ? (d<0 ? 2 : 3)
          : (d<0 ? 1 : 0);

        const distance = Math.abs(frame-beat);
        const lift = Math.min(
          1,Math.max(0,2*Math.min(distance,4-distance)-1)
        );

        py = .026+(py-.026)*lift;
        pitch *= lift;
      }

      // Two-link inverse kinematics toward the wrist or hock.
      // Opposite bend signs place elbows behind the shoulders
      // and stifles forward of the hips.
      const tx = px+(f ? 0 : hx);
      const ty = py+(f ? 0 : hy);

      const dx = tx-X, dy = ty-Y;
      const L = Math.hypot(dx,dy);

      const upper = f ? .208 : .214;
      const lower = f ? .272 : .218;

      const along =
        (L*L+upper*upper-lower*lower)/(2*L);

      const flex = run && !f
        ? cycle(1,1,.42,1)
        : 1;

      const bend = (f ? -1 : 1)*flex*
        Math.sqrt(Math.max(0,upper*upper-along*along));

      let kx = X+(dx*along-dy*bend)/L;
      let ky = Y+(dy*along+dx*bend)/L;
      let kz = (z+pz)*.5;

      // Explicit folded-leg landmarks for resting poses.
      if (lie || sit) {
        if (!f) {
          kx = sit ? -.089 : -.102;
          ky = sit ? .105 : .078;
          kz = z*1.52+(lie ? .06 : 0);

        } else if (lie) {
          kx = .18;
          ky = .039;

        } else {
          kx = X+.44*dx-.012;
          ky = Y+.44*dy;
        }
      }

      // Convert absolute segment directions into local joint
      // rotations while retaining the articulated hierarchy.
      let q = new T.Quaternion().setFromEuler(
        new T.Euler(0,0,R)
      );

      function link(a,x,y,z,dx,dy,dz) {
        const len = Math.hypot(dx,dy,dz);
        const angle = Math.atan2(dy,dx);
        const tilt = -Math.atan2(dz,Math.hypot(dx,dy));

        const w = new T.Quaternion().setFromEuler(
          new T.Euler(0,tilt,angle,'ZYX')
        );

        set(a,x,y,z,0);
        a.quaternion.copy(q).invert().multiply(w);
        a.children.find(o => o.isMesh).scale.x = len;

        q = w;
        return len;
      }

      const l1 = link(a,x,y,z,kx-X,ky-Y,kz-z);

      let l2 = link(
        b,l1,0,0,
        tx-kx,ty-ky,pz-kz
      );

      if (!f) {
        l2 = link(c,l2,0,0,-hx,-hy,0);
      }

      const foot = f ? c : c.getObjectByName('foot'+id);

      set(foot,l2,0,0,0);

      foot.quaternion.copy(q).invert().multiply(
        new T.Quaternion().setFromEuler(
          new T.Euler(0,0,pitch)
        )
      );
    }

    // Exact ground correction using every rendered vertex.
    // Propagate only the height row of each accumulated matrix.
    // The game's own placement, rotation and scale are excluded.
    let min = Infinity;

    function floor(a,x,y,z,h) {
      a.updateMatrix();
      const e = a.matrix.elements;

      const u = x*e[0]+y*e[1]+z*e[2];
      const v = x*e[4]+y*e[5]+z*e[6];
      const w = x*e[8]+y*e[9]+z*e[10];
      const b = h+x*e[12]+y*e[13]+z*e[14];

      if (a.isMesh) {
        const p = a.geometry.attributes.position.array;

        for (let i=0; i<p.length; i+=3) {
          min = Math.min(
            min,
            b+u*p[i]+v*p[i+1]+w*p[i+2]
          );
        }
      }

      for (const child of a.children) {
        floor(child,u,v,w,b);
      }
    }

    floor(j.root,0,1,0,0);
    j.root.position.y += 1e-9-min;
    j.root.updateMatrix();

    return g;
  }

  window.GPTDOG = { dog, pose };
})();
/*DOG1*/
/* adapter: true-proportion people (GPTPEOPLE) and Gumbo the Malinois (GPTDOG) behind the G3M exports.
 * Ti-Boy and the buskers keep their own figures. Models are in metres; K matches the old 26-unit adult, the renderer scales people to the cars. */
(function () {
  'use strict';
  var T = window.THREE, M = window.G3M; if (!T || !M) return;
  var K = 26 / 1.8, OLD = { ped: M.ped, posePed: M.posePed, dog: M.dog, busker: M.busker }, inBusk = false;
  function lin(o) { o.traverse(function (m) { var g = m.isMesh && m.geometry, c = g && g.attributes.color, a, i, v; if (!c || g.userData.lin) return; g.userData.lin = 1; a = c.array; for (i = 0; i < a.length; i++) { v = a[i]; a[i] = v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); } c.needsUpdate = true; }); return o; }   // Astra's colours are sRGB; the engine's vertex colours are linear
  var HAIRMAP = { pomp: 'short', slick: 'slick', sides: 'crop', shag: 'long', curls: 'curls', bald: 'bald', crop: 'crop', big: 'curls', wrap: 'curls', hat: 'short' }, FEM = { MAWMAW: 1, CLO: 1, ODESSA: 1, CELESTE: 1, JOLENE: 1 };
  // Authored supporting cast. Values are height in metres and the existing build parameter.
  const castSizes = {
    SIL:[1.75,1.14], DEACON:[1.84,.87], BOUCH:[1.78,1.28], PROF:[1.73,.94],
    CLO:[1.63,1.03], MAWMAW:[1.58,1.05], ODESSA:[1.64,1.01], CELESTE:[1.69,.93],
    TOOKIE:[1.72,1.02], JOLENE:[1.66,.95], EARL:[1.79,1.09], ROYCE:[1.81,1.09],
    VACHON:[1.76,1.13], PICOU:[1.79,1.10], LANDRY:[1.84,1.04], REYES:[1.82,1.16],
    YVETTE:[1.67,.97], AUCOIN:[1.77,1.02], SUGGS:[1.75,1.01], DOUCETTE:[1.86,1.06], MAUREPAS:[1.78,1.12]
  };
  const patrolSizes = { Rookie:[1.75,.97], Standard:[1.79,1.05], Veteran:[1.77,1.14], Broad:[1.84,1.23] };
  function styleHero(o, look, G) {
    // S.mi can advance during the last dialogue of m28. Keep Dalton through the final card.
    const cur = G.M && G.M.cur;
    o.theo = !!(G.era93 && G.era93() && !(cur && cur.def && cur.def.id === 'm28'));
    o.castCut = G.NAMED_CAST_ART && G.NAMED_CAST_ART[o.theo ? 'THEO' : 'DALTON'];
    if (!o.castCut) return;
    const pal = o.castCut.palette, base = G.OUTFIT_PRESETS && G.OUTFIT_PRESETS[0];
    if (o.theo) {
      // The narrator portrait is authoritative for Theo's face and cropped dark hair.
      const face = G.CAST && G.CAST.VO93;
      o.skin = face && face.skin || '#8a5a3a';
      o.hair = face && face.hair || '#1a1410';
      o.hairStyle = 'crop';
      o.glasses = look.glasses || 'none';
      o.top = pal.jacket;
    }
    // A purchased outfit stays visible in either era.
    if (base && look.shirt === base.shirt && look.pants === base.pants && look.shoes === base.shoes) {
      o.shirt = pal.shirt; o.bottom = pal.pants; o.shoes = pal.shoes;
    }
  }
  function styleCast(o, look, G, key) {
    const c = G.CAST[key], size = castSizes[key];
    // M41/M42 supply only the cast key when the opponent starts as a goon.
    const cut = o.castCut = G.NAMED_CAST_ART?.[look.artKey || key];
    const pal = cut && cut.palette;
    o.beard = c.beard;
    o.glasses = c.glasses || 'none';
    o.apron = !!c.apron;
    o.hairStyle = HAIRMAP[c.style] || o.hairStyle;
    o.female = !!FEM[key] || key === 'YVETTE';
    o.outfit = FEM[key] ? 'dress' : c.tie ? 'suit' : c.collar || look.jacket ? 'jacket' : 'shirt';
    o.top = pal?.jacket || look.jacket || look.shirt || c.top;
    o.shirt = pal?.shirt || (look.jacket ? look.shirt : c.collar);
    o.bottom = o.outfit === 'dress' ? c.top : pal?.pants || look.pants;
    o.chain = c.chain && pal && pal.chain;
    o.bowtie = c.bowtie;
    o.suitPants = !!(pal && pal.pants);
    o.tie = pal && pal.tie || c.tie;
    o.moustache = pal && pal.moustache || c.stache;
    if (key === 'PROF' || key === 'DEACON') {
      o.outfit = 'suit'; o.suitPants = o.tailored = true; o.shirt = '#f3e6c4';
      if (key === 'PROF') { o.hairStyle = 'bald'; o.sideTufts = true; o.bowtie = '#643675'; }
      else { o.top = '#582944'; o.tie = '#702748'; o.pocketSquare = true; o.hatBand = '#1d1727'; }
    }
    o.shoes = pal?.shoes || c.shoes || o.shoes;
    if (c.style === 'hat') { o.hat = 'fedora'; o.hatColor = c.hatC; } else o.hat = 'none';
    o.build = size ? size[1] : key === 'TIBOY' ? 1.30 : key === 'DIZZY' ? .96 : 1.04;
    o.height = size ? size[0] : 1.77;
  }
  function hashOf(L) { var s = '' + L.shirt + L.pants + L.hair + L.skin + (L.hat || ''), h = 7, i; for (i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h; }
  M.ped = function (look, q) {
    var GP = window.GPTPEOPLE; look = look || {};
    if (!GP || inBusk || !M._outfitOf) return OLD.ped(look, q);
    const G = window.G || {};
    // Two standoffs spawn a plain goon. Match only that actor's exact look object
    // during mesh construction, leaving the mission and other goons untouched.
    const m = G.M && G.M.cur;
    if (q !== 2 && !look.castKey && m && m.def && m.p) {
      const key = m.def.id === 'm41' && m.p.landry2 && m.p.landry2.look === look ? 'LANDRY' :
        m.def.id === 'm42' && m.p.picou5 && m.p.picou5.look === look ? 'PICOU' : null;
      const c = key && G.CAST && G.CAST[key];
      if (c) look = { castKey: key, skin: c.skin, hair: c.hair, shirt: c.top, pants: '#2b2b33' };
    }
    var o = M._outfitOf(look), h = hashOf(look), hero = q === 2, g = new T.Group(), body;
    o.hero = hero; if (hero) { o.shirt = look.shirt; o.glasses = look.glasses || 'clear'; if (look.hat) { o.hat = look.hat; o.hatColor = look.hatColor; } if (look.outfit) o.outfit = look.outfit; if (look.hairStyle) o.hairStyle = look.hairStyle; } o.lod = q === 0 ? 1 : q === 3 ? 2 : 0; o.female = o.outfit === 'dress' || (!hero && !look.hat && !look.jacket && (h >>> 9) % 5 === 0 && o.outfit === 'shirt');   // COOLER-DALTON: pass sunglasses (direction A) / hat (direction B) through to the hero look
    o.height = hero ? 1.8 : o.female ? 1.57 + ((h >>> 4) % 17) / 100 : 1.68 + ((h >>> 4) % 23) / 100;
    // Keep the existing goon and generic civilian build distributions.
    var buildTable = look.kind === 'goon' ? [1.0, 1.08, 1.14, 1.2, 1.3] : [.9, 1, 1, 1.08, 1.2];
    o.build = hero ? 1 : buildTable[(h >>> 13) % 5];
    if (look.pomp || hero) o.hairStyle = 'short';
    if (hero) styleHero(o, look, G);
    else if (o.outfit === 'police') {
      const size = patrolSizes[look.copProfile] || patrolSizes.Standard;
      o.height = size[0] + (((h >>> 4) % 7) - 3) * .01;
      o.build = size[1];
      o.female = false;
      o.hairStyle = 'crop';
      o.shoulder = look.shoulder;
      o.shoes = look.shoes || '#1C2027';
      // Generated patrols bypass A.look. Retain their four fits and rolled colours.
      const uniform = G.NAMED_CAST_ART?.COP;
      if (uniform) {
        const pal = uniform.palette, delta = o.build - patrolSizes.Standard[1];
        o.castCut = { height: look.copProfile ? o.height : uniform.height, palette: pal,
          shoulders: uniform.shoulders + .74 * delta, waist: uniform.waist + 1.04 * delta,
          upperArms: uniform.upperArms + .86 * delta };
        o.top = look.copProfile ? look.shirt : pal.jacket;
        o.shoulder = look.shoulder || pal.jacketHi;
        o.hatColor = pal.hat; o.bottom = pal.pants; o.shoes = pal.shoes;
      }
      o.glasses = look.glasses;
      if (look.moustache) o.moustache = look.hair;
    } else if (look.castKey && G.CAST && G.CAST[look.castKey]) {
      styleCast(o, look, G, look.castKey);
    } else {
      if (look.female != null) o.female = !!look.female;
      if (look.beard) o.beard = look.beard;
      if (look.glasses) o.glasses = look.glasses;
      if (look.hairProfile) o.hairProfile = look.hairProfile;
      if (look.accent) o.accent = look.accent;
      if (look.shirtCut) o.shirtCut = look.shirtCut;
      if (look.trouserCut) o.trouserCut = look.trouserCut;
    }
    body = lin(GP.person(o)); body.scale.setScalar(K); g.add(body); g.userData.gp = body; g.userData.hero = hero;
    return g;
  };
  M.posePed = function (g, s) {
    var GP = window.GPTPEOPLE;
    if (g && g.userData && g.userData.gp && GP) { var st = {}, k; for (k in s) st[k] = s[k]; st.hero = g.userData.hero; GP.pose(g.userData.gp, st); return; }
    return OLD.posePed(g, s);
  };
  M.busker = function (look, kind) { inBusk = true; try { return OLD.busker(look, kind); } finally { inBusk = false; } };
  M.dog = function (ph, lying, q) {
    var GD = window.GPTDOG; if (!GD) return OLD.dog(ph, lying, q);
    var d = lin(GD.dog(q === 0 ? 1 : 0)), g = new T.Group(); GD.pose(d, { mode: lying ? 'lie' : ph !== 0 ? 'run' : 'stand', phase: ph || 0 }); d.scale.setScalar(K); g.add(d); return g;
  };
  M.TRUE_DOG = function () { return !!window.GPTDOG; };
})();
