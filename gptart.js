/* Poster art by GPT-6.3 Astra (Canvas 2D only). 14 posters: 8 original + pool, pelican, dawn, smoker, kingcake, trombone; walkingMan has a face. Integration fixes: readable POLICE on the mirrored cruiser, MIDWAY sign clear of the lamp, Gumbo's pointed ears. */
(function (global) {
"use strict";
const PAL = Object.freeze({
teal: "#0f3b3a",
green: "#1f5a45",
midnight: "#12254a",
cerulean: "#2f7fb8",
cream: "#f3e6c4",
ochre: "#e0a83a",
brick: "#b5432e",
salmon: "#f29a8e",
lavender: "#5a4b8a",
deepTeal: "#0f3b3a",
bottleGreen: "#1f5a45",
midnightBlue: "#12254a",
lavenderShadow: "#5a4b8a"
});
const T = PAL.teal;
const G = PAL.green;
const N = PAL.midnight;
const B = PAL.cerulean;
const C = PAL.cream;
const Y = PAL.ochre;
const R = PAL.brick;
const S = PAL.salmon;
const V = PAL.lavender;
const K = "#091e30";
const INK = "#081f23";
const GOLD = "#f4c65b";
const LIGHT = "#fff1c9";
const OLIVE = "#627339";
const MINT = "#85b49a";
const RUST = "#853e36";
const TAU = Math.PI * 2;
const PI = Math.PI;
const sin = Math.sin;
const cos = Math.cos;
const abs = Math.abs;
const min = Math.min;
const max = Math.max;
const floor = Math.floor;
const NEW_NIGHT = ["pelican", "trombone"];
const NEW_RAIN = ["pelican"];
const DEFAULTS = {
pool: ["MOUTH FIRST", "CUE & BREW • 1984"],
pelican: ["THE PELICAN ROOM", "NEW CRESCENT • 1984"],
dawn: ["THE SUNDAY PAPER", "LAKE BEAUVENT • 1984"],
smoker: ["SMOKER ON LOCK STREET", "NEW CRESCENT • 1984"],
kingcake: ["KING CAKE", "CARNIVAL • 1984"],
trombone: ["THE TROMBONE CASE", "NEW CRESCENT • 1984"],
title: ["RAP SHEET", "NEUTRAL GROUND"],
quarter: ["THE QUARTER", "NEW CRESCENT • LOUISIANA"],
river: ["THE RIVER", "NEW CRESCENT • LOUISIANA"],
bayou: ["THE BAYOU", "LOUISIANA • 1984"],
fair: ["WORLD'S FAIR", "NEW CRESCENT • 1984"],
parade: ["THE PARADE", "NEW CRESCENT • LOUISIANA"],
heat: ["THE HEAT", "NEW CRESCENT • 1984"],
wake: ["THE WAKE", "NEW CRESCENT • LOUISIANA"]
};
function hash(value) {
const str = String(value);
let h = 2166136261;
for (let i = 0; i < str.length; i++) {
h ^= str.charCodeAt(i);
h = Math.imul(h, 16777619);
}
return h >>> 0;
}
function randomGenerator(seed) {
let a = seed >>> 0;
return function () {
a = (a + 0x6d2b79f5) >>> 0;
let t = a;
t = Math.imul(t ^ (t >>> 15), t | 1);
t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
}
function surface(w, h) {
if (typeof OffscreenCanvas !== "undefined") {
return new OffscreenCanvas(w, h);
}
const el = document.createElement("canvas");
el.width = w;
el.height = h;
return el;
}
let grainTile = null;
function grain(ctx, w, h, amount) {
amount = amount == null ? 0.16 : max(0, min(1, amount));
if (!amount || !w || !h) return;
if (!grainTile) {
const size = 257;
grainTile = surface(size, size);
const gc = grainTile.getContext("2d");
const data = gc.createImageData(size, size);
const d = data.data;
const rand = randomGenerator(19840713);
for (let i = 0; i < d.length; i += 4) {
const n = rand();
const light = rand() > 0.49;
d[i] = light ? 255 : 7;
d[i + 1] = light ? 244 : 22;
d[i + 2] = light ? 211 : 34;
d[i + 3] = n < 0.58 ? 0 : floor(22 + 156 * rand() * rand());
}
gc.putImageData(data, 0, 0);
gc.fillStyle = "rgba(255,238,194,.27)";
for (let i = 0; i < 145; i++) {
gc.fillRect(rand() * size, rand() * size, 0.7 + rand(), 0.8);
}
}
ctx.save();
ctx.globalAlpha *= amount;
ctx.fillStyle = ctx.createPattern(grainTile, "repeat");
ctx.fillRect(0, 0, w, h);
ctx.restore();
}
const GLYPHS = {
A: "M0 10L1.6 0H4.4L6 10H4L3.78 8H2.22L2 10ZM2.45 6H3.55L3 1.8Z",
B: "M0 0H4.5L6 1.3V4L5 5L6 6V8.7L4.5 10H0ZM2 1.7V4.2H3.6L4 3.8V2.1L3.6 1.7ZM2 5.8V8.3H3.6L4 7.9V6.2L3.6 5.8Z",
C: "M1.4 0H4.6L6 1.4V3.6H4V2L3.7 1.7H2.3L2 2V8L2.3 8.3H3.7L4 8V6.4H6V8.6L4.6 10H1.4L0 8.6V1.4Z",
D: "M0 0H4.3L6 1.7V8.3L4.3 10H0ZM2 1.8V8.2H3.5L4 7.7V2.3L3.5 1.8Z",
E: "M0 0H6V1.8H2V4.1H5.2V5.9H2V8.2H6V10H0Z",
F: "M0 0H6V1.8H2V4.2H5.2V6H2V10H0Z",
G: "M1.4 0H4.6L6 1.4V3.2H4V2L3.7 1.7H2.3L2 2V8L2.3 8.3H4V6.2H3V4.6H6V10H1.4L0 8.6V1.4Z",
H: "M0 0H2V4H4V0H6V10H4V5.9H2V10H0Z",
I: "M0 0H4V1.7H3V8.3H4V10H0V8.3H1V1.7H0Z",
J: "M0 0H6V8.6L4.6 10H1.4L0 8.6V6.3H2V8L2.3 8.3H3.7L4 8V1.8H0Z",
K: "M0 0H2V4.2L4 0H6.2L3.7 4.8L6.3 10H4L2 5.7V10H0Z",
L: "M0 0H2V8.2H6V10H0Z",
M: "M0 10V0H2.3L3.6 5L4.9 0H7.2V10H5.4V4L4.25 8H2.95L1.8 4V10Z",
N: "M0 10V0H2L4.2 5.9V0H6V10H4L1.8 4.1V10Z",
O: "M1.4 0H4.6L6 1.4V8.6L4.6 10H1.4L0 8.6V1.4ZM2.3 1.7L2 2V8L2.3 8.3H3.7L4 8V2L3.7 1.7Z",
P: "M0 0H4.6L6 1.4V5L4.6 6.4H2V10H0ZM2 1.8V4.6H3.6L4 4.2V2.2L3.6 1.8Z",
Q: "M1.4 0H4.6L6 1.4V8.3L6.6 9.2L5.3 10.5L4.6 10H1.4L0 8.6V1.4ZM2.3 1.7L2 2V8L2.3 8.3H3.1L2.7 7.5L4 6.4V2L3.7 1.7Z",
R: "M0 0H4.6L6 1.4V4.8L4.7 6L6.3 10H4.1L2.7 6.2H2V10H0ZM2 1.8V4.5H3.6L4 4.1V2.2L3.6 1.8Z",
S: "M1.4 0H4.6L6 1.4V3.2H4V2L3.7 1.7H2.3L2 2V3.6L2.4 4H4.6L6 5.4V8.6L4.6 10H1.4L0 8.6V6.8H2V8L2.3 8.3H3.7L4 8V6.2L3.6 5.8H1.4L0 4.4V1.4Z",
T: "M0 0H6V1.9H4V10H2V1.9H0Z",
U: "M0 0H2V8L2.3 8.3H3.7L4 8V0H6V8.6L4.6 10H1.4L0 8.6Z",
V: "M0 0H2L3 7.7L4 0H6L4.4 10H1.6Z",
W: "M0 0H1.9L2.5 6.3L3.3 2H4.7L5.5 6.3L6.1 0H8L6.6 10H4.7L4 6.1L3.3 10H1.4Z",
X: "M0 0H2.2L3 3.2L3.8 0H6L4.2 5L6.2 10H4L3 6.6L2 10H-.2L1.8 5Z",
Y: "M0 0H2.2L3 3.7L3.8 0H6L4 6V10H2V6Z",
Z: "M0 0H6V1.8L2.2 8.2H6V10H0V8.2L3.8 1.8H0Z",
0: "M1.4 0H4.6L6 1.4V8.6L4.6 10H1.4L0 8.6V1.4ZM2.3 1.7L2 2V8L2.3 8.3H3.7L4 8V2L3.7 1.7Z",
1: "M.3 1.5L2 0H3.7V8.3H5V10H0V8.3H1.7V2.6L.3 3.5Z",
2: "M1.4 0H4.6L6 1.4V4.4L2 8.2H6V10H0V7.6L4 3.7V2L3.7 1.7H2.3L2 2V3.4H0V1.4Z",
3: "M0 0H4.6L6 1.4V4L5 5L6 6V8.6L4.6 10H0V8.2H3.6L4 7.8V6.3L3.6 5.9H1.5V4.1H3.6L4 3.7V2.2L3.6 1.8H0Z",
4: "M3.3 0H5.3V6H6.2V7.8H5.3V10H3.3V7.8H0V6ZM1.8 6H3.3V3Z",
5: "M0 0H6V1.8H2V4H4.6L6 5.4V8.6L4.6 10H0V8.2H3.6L4 7.8V6.2L3.6 5.8H0Z",
6: "M1.4 0H5.8V1.8H2.4L2 2.2V4H4.6L6 5.4V8.6L4.6 10H1.4L0 8.6V1.4ZM2 5.8V7.9L2.3 8.3H3.7L4 7.9V6.2L3.6 5.8Z",
7: "M0 0H6V1.8L3 10H.8L3.9 1.8H0Z",
8: "M1.4 0H4.6L6 1.4V4L5 5L6 6V8.6L4.6 10H1.4L0 8.6V6L1 5L0 4V1.4ZM2.3 1.7L2 2V3.8L2.3 4.1H3.7L4 3.8V2L3.7 1.7ZM2.3 5.9L2 6.2V8L2.3 8.3H3.7L4 8V6.2L3.7 5.9Z",
9: "M1.4 0H4.6L6 1.4V8.6L4.6 10H.2V8.2H3.6L4 7.8V6H1.4L0 4.6V1.4ZM2.3 1.7L2 2V3.9L2.3 4.2H4V2L3.7 1.7Z",
"'": "M0 0H2V2.1L.8 3.5H0L.5 2H0Z",
".": "M0 8H2V10H0Z",
",": "M0 8H2V10L.6 11.5H0L.5 10H0Z",
":": "M0 2H2V4H0ZM0 7H2V9H0Z",
"!": "M0 0H2L1.7 7H.3ZM0 8H2V10H0Z",
"?": "M1.4 0H4.6L6 1.4V4L4 6V7H2V5L4 3.2V2L3.7 1.7H2.3L2 2V3H0V1.4ZM2 8H4V10H2Z",
"-": "M0 4.2H4.5V5.8H0Z",
"/": "M4 0H5.8L1.8 10H0Z",
"&": "M1.2 0H4.1L5.3 1.2V3.2L3.6 4.9L4.6 6.4L5.4 4.9H7L5.7 7.8L7.2 10H5.1L4.5 9.2L3.6 10H1.4L0 8.6V6.2L1.5 4.8L0 3V1.2ZM1.9 1.6V2.7L2.6 3.6L3.5 2.7V1.6ZM1.8 6.7V8.3H3L3.5 7.8L2.4 6.1Z",
"•": "M1 3.5H2.5L3.5 4.5V6L2.5 7H1L0 6V4.5Z",
"+": "M2 2H4V4H6V6H4V8H2V6H0V4H2Z"
};
const glyphPaths = Object.create(null);
function glyphWidth(ch) {
if (ch === " ") return 3.1;
if (ch === "I") return 4;
if (ch === "M" || ch === "&") return 7.2;
if (ch === "W") return 8;
if (ch === "1") return 5;
if (ch === "-") return 4.5;
if (ch === "•") return 3.5;
if ("'.:,!".indexOf(ch) !== -1) return 2;
return 6;
}
function glyphPath(ch) {
if (!GLYPHS[ch]) return null;
if (!glyphPaths[ch]) glyphPaths[ch] = new Path2D(GLYPHS[ch]);
return glyphPaths[ch];
}
function normalizeText(value) {
return String(value == null ? "" : value)
.normalize("NFD")
.replace(/[\u0300-\u036f]/g, "")
.replace(/[’‘]/g, "'")
.replace(/[–—]/g, "-")
.toUpperCase();
}
const cache = new WeakMap();
function createPoster(canvas, id, title, subtitle, seed) {
const width = canvas.width;
const height = canvas.height;
const unit = min(height / 1000, width / 700);
const W = width / unit;
const H = height / unit;
const L = -W / 2;
const X = W / 2;
const extra = H - 1000;
const TOP = -extra * 0.57;
const BOT = 1000 + extra * 0.43;
const rand = randomGenerator(hash(id + "|" + seed));
const scene = surface(width, height);
const finish = surface(width, height);
const motion = [];
const stars = [];
const clouds = [];
let c = scene.getContext("2d");
function setup() {
c.setTransform(unit, 0, 0, unit, width / 2, -TOP * unit);
c.lineJoin = "round";
c.lineCap = "round";
c.imageSmoothingEnabled = true;
}
setup();
function rnd(a, b) {
return a + (b - a) * rand();
}
function pick(a) {
return a[floor(rand() * a.length)];
}
function at(x, y, z, fn, angle, sy) {
c.save();
c.translate(x, y);
if (angle) c.rotate(angle);
c.scale(z, sy == null ? z : sy);
fn();
c.restore();
}
function alpha(a, fn) {
c.save();
c.globalAlpha *= max(0, min(1, a));
fn();
c.restore();
}
function rect(f, x, y, w, h) {
c.fillStyle = f;
c.fillRect(x, y, w, h);
}
function poly(f, ...v) {
c.beginPath();
c.moveTo(v[0], v[1]);
for (let i = 2; i < v.length; i += 2) c.lineTo(v[i], v[i + 1]);
c.closePath();
c.fillStyle = f;
c.fill();
}
function line(s, w, ...v) {
c.beginPath();
c.moveTo(v[0], v[1]);
for (let i = 2; i < v.length; i += 2) c.lineTo(v[i], v[i + 1]);
c.strokeStyle = s;
c.lineWidth = w;
c.stroke();
}
function path(f, d, stroke, w) {
const p = typeof d === "string" ? new Path2D(d) : d;
if (f) {
c.fillStyle = f;
c.fill(p, "evenodd");
}
if (stroke) {
c.strokeStyle = stroke;
c.lineWidth = w || 1;
c.stroke(p);
}
}
function ellipse(f, x, y, rx, ry, a) {
c.beginPath();
c.ellipse(x, y, rx, ry == null ? rx : ry, a || 0, 0, TAU);
c.fillStyle = f;
c.fill();
}
function ring(s, w, x, y, rx, ry) {
c.beginPath();
c.ellipse(x, y, rx, ry == null ? rx : ry, 0, 0, TAU);
c.strokeStyle = s;
c.lineWidth = w;
c.stroke();
}
function grad(y1, y2, stops) {
const g = c.createLinearGradient(0, y1, 0, y2);
for (let i = 0; i < stops.length; i++) {
g.addColorStop(stops[i][0], stops[i][1]);
}
return g;
}
function glow(x, y, r, color, a) {
const g = c.createRadialGradient(x, y, 0, x, y, r);
g.addColorStop(0, color);
g.addColorStop(1, color + "00");
alpha(a, () => rect(g, x - r, y - r, r * 2, r * 2));
}
function star(x, y, r, color, n, inner, angle) {
const pts = [];
n = n || 5;
inner = inner || 0.43;
for (let i = 0; i < n * 2; i++) {
const a = i * PI / n - PI / 2 + (angle || 0);
const z = i % 2 ? r * inner : r;
pts.push(x + cos(a) * z, y + sin(a) * z);
}
poly(color, ...pts);
}
function crescent(x, y, z, color, angle) {
at(x, y, z, () => {
path(color,
"M12 -23C-20 -34 -36 5 -13 22C1 32 22 23 25 6C12 23 -11 15 -12 -2C-13 -13 -3 -23 12 -23Z");
}, angle || 0);
}
function fleur(x, y, z, color) {
at(x, y, z, () => {
path(color,
"M0 -27C-6 -18 -12 -11 -7 -3C-4 1 -3 4 -3 7C-8 -10 -24 -12 -24 1C-24 8 -16 11 -13 7C-19 6 -18 -1 -13 0C-9 1 -7 5 -6 8H-10V12H-4C-4 17 -7 20 -12 20C-7 24 -2 21 0 17C2 21 7 24 12 20C7 20 4 17 4 12H10V8H6C7 5 9 1 13 0C18 -1 19 6 13 7C16 11 24 8 24 1C24 -12 8 -10 3 7C3 4 4 1 7 -3C12 -11 6 -18 0 -27Z");
});
}
function letters(value, x, y, w, h, color, tracking, arch, mode) {
const chars = Array.from(normalizeText(value));
if (!chars.length || h <= 0 || w <= 0) return;
tracking = tracking == null ? 1 : tracking;
arch = arch || 0;
let total = -tracking;
for (const ch of chars) total += glyphWidth(ch) + tracking;
total = max(1, total);
const sx = w / total;
const sy = h / 10;
function pass(dx, dy, fill, stroke, sw) {
let xx = -w / 2;
for (const ch of chars) {
const gw = glyphWidth(ch);
const center = xx + gw * sx * 0.5;
const t = center / (w / 2);
if (ch !== " ") {
c.save();
c.translate(x + center + dx, y + arch * t * t + dy);
c.transform(1, 4 * arch * t / w, 0, 1, 0, 0);
c.scale(sx, sy);
c.translate(-gw * 0.5, 0);
const gp = glyphPath(ch);
if (gp) {
if (stroke) {
c.lineWidth = sw;
c.strokeStyle = stroke;
c.stroke(gp);
}
if (fill) {
c.fillStyle = fill;
c.fill(gp, "evenodd");
}
} else {
c.font = "900 10px sans-serif";
c.textBaseline = "top";
c.textAlign = "center";
if (stroke) {
c.lineWidth = sw;
c.strokeStyle = stroke;
c.strokeText(ch, gw * 0.5, 0, gw);
}
if (fill) {
c.fillStyle = fill;
c.fillText(ch, gw * 0.5, 0, gw);
}
}
c.restore();
}
xx += (gw + tracking) * sx;
}
}
if (mode === "display") {
const d = h * 0.055;
pass(d * 0.9, d * 1.6, K, K, 0.87);
pass(d * 0.55, d * 0.95, R, R, 0.38);
pass(0, 0, color, N, 0.37);
pass(0, 0, null, GOLD, 0.105);
} else {
pass(0, 0, color, null, 0);
}
}
function stipple(x, y, w, h, count, color, size, edge) {
c.save();
c.fillStyle = color;
for (let i = 0; i < count; i++) {
const u = rand();
const v = rand();
const s = rnd(0.35, size);
c.globalAlpha = rnd(0.08, 0.49) * (edge ? 1 - v : 1);
c.fillRect(x + u * w, y + v * h, s, s);
}
c.restore();
}
const skies = {
pool: [[0, K], [0.55, T], [1, G]],
pelican: [[0, K], [0.48, N], [1, V]],
dawn: [[0, N], [0.36, B], [0.72, S], [1, GOLD]],
smoker: [[0, K], [0.56, N], [1, "#37546b"]],
kingcake: [[0, B], [0.58, MINT], [1, C]],
trombone: [[0, K], [0.52, N], [1, "#27606a"]],
title: [[0, K], [0.31, N], [0.60, B], [0.83, "#85acb0"], [1, S]],
quarter: [[0, "#07172e"], [0.42, N], [0.8, "#294977"], [1, V]],
river: [[0, N], [0.31, V], [0.59, "#ca747a"], [0.82, S], [1, GOLD]],
bayou: [[0, "#152e3a"], [0.32, "#32676b"], [0.65, "#b58b73"], [1, Y]],
fair: [[0, "#081933"], [0.48, N], [0.79, V], [1, "#cd777a"]],
parade: [[0, N], [0.47, V], [0.77, "#d17875"], [1, Y]],
heat: [[0, "#071426"], [0.48, N], [0.79, "#33547b"], [1, V]],
wake: [[0, "#102a3b"], [0.36, "#36566b"], [0.71, "#739698"], [1, "#bdba9d"]]
};
const horizon = {
pool: 640,
pelican: 684,
dawn: 536,
smoker: 690,
kingcake: 590,
trombone: 700,
title: 655, quarter: 625, river: 614, bayou: 636,
fair: 698, parade: 665, heat: 607, wake: 666
}[id];
for (let i = 0; i < W * (horizon - TOP) / 3500; i++) {
stars.push([
rnd(L, X), rnd(TOP, horizon - 100), rnd(0.5, 2.1),
rnd(0, TAU), floor(rnd(1, 4))
]);
}
for (let i = 0; i < 12 + W / 110; i++) {
clouds.push([
rnd(L - 150, X + 150), rnd(TOP + H * 0.17, horizon - 35),
rnd(0.5, 1.9), rnd(0, TAU), rnd(0.06, 0.21)
]);
}
function sky(t) {
rect(grad(TOP, horizon, skies[id]), L, TOP, W, H);
const night = id === "quarter" || id === "fair" || id === "heat" || NEW_NIGHT.indexOf(id) !== -1;
const rain = id === "wake" || id === "heat" || NEW_RAIN.indexOf(id) !== -1;
if (!rain && id !== "bayou") {
for (const q of stars) {
const a = (night ? 0.65 : 0.29) *
(0.66 + 0.34 * sin(t * q[4] + q[3])) *
min(1, (horizon - q[1]) / 240);
alpha(a, () => {
if (q[2] > 1.83) star(q[0], q[1], q[2] * 2.2, C, 4, 0.22);
else ellipse(C, q[0], q[1], q[2]);
});
}
}
if (id === "title" || id === "quarter") {
const mx = id === "title" ? 62 : -21;
const my = id === "title" ? 331 + TOP * 0.25 : 334 + TOP * 0.24;
glow(mx, my, 119, C, 0.16);
crescent(mx, my, id === "title" ? 1.56 : 1.13, C, -0.25);
star(mx + 49, my - 31, 5, GOLD, 4, 0.23);
}
if (id === "river" || id === "bayou") {
const x = id === "river" ? 101 : -63;
const y = id === "river" ? 457 : 529;
const z = id === "river" ? 91 : 76;
glow(x, y, z * 2.7, GOLD, 0.37);
ellipse(id === "river" ? "#ffdb89" : "#d34b32", x, y, z);
c.save();
c.beginPath();
c.arc(x, y, z, 0, TAU);
c.clip();
for (let i = 0; i < 6; i++) {
alpha(0.32, () =>
rect(id === "river" ? S : Y, x - z, y + i * 11 + 15, z * 2, 2 + i * 0.5)
);
}
c.restore();
}
for (const q of clouds) {
const drift = sin(t + q[3]) * 16;
alpha(q[4] * (rain ? 1.6 : 1), () => {
at(q[0] + drift, q[1], q[2], () => {
path(rain ? N : id === "river" ? R : C,
"M-127 2Q-103 -4 -76 -4Q-67 -12 -40 -10Q-24 -29 7 -20Q23 -14 28 -10Q57 -15 74 -6Q98 -4 128 0L85 3L-70 5Z");
rect(rain ? N : C, -83, 9, 100, 1.1);
rect(rain ? N : C, 26, 7, 48, 1.3);
});
});
}
}
function birds(x, y, n, scale) {
for (let i = 0; i < n; i++) {
at(x + rnd(-90, 90) * scale, y + rnd(-38, 38) * scale,
rnd(0.45, 1.15) * scale, () => {
path(null, "M-12 -3Q-3 -5 0 2Q5 -5 13 -4", N, 2.4);
}, rnd(-0.3, 0.3));
}
}
function skyline(base, color, scale, lights, start, end) {
let x = start == null ? L - 40 : start;
const stop = end == null ? X + 40 : end;
while (x < stop) {
const w = rnd(17, 65) * scale;
const h = rnd(23, 124) * scale;
const y = base - h;
const roof = floor(rnd(0, 5));
rect(color, x, y, w + 1, h + 9);
if (roof === 0) {
rect(color, x + 4 * scale, y - 12 * scale, w - 8 * scale, 13 * scale);
rect(color, x + w * 0.35, y - 21 * scale, w * 0.3, 12 * scale);
line(color, 1.4 * scale, x + w / 2, y - 35 * scale, x + w / 2, y);
} else if (roof === 1) {
poly(color, x, y, x + w * 0.45, y - 16 * scale, x + w, y);
} else {
if (rand() < 0.5) {
rect(color, x + 5, y - 5 * scale, w * 0.27, 6 * scale);
}
line(color, 2 * scale, x - 1, y, x + w + 1, y);
}
if (lights) {
for (let j = x + 4 * scale; j < x + w - 3 * scale; j += 7 * scale) {
for (let k = y + 7 * scale; k < base - 3 * scale; k += 10 * scale) {
if (rand() < 0.27) {
alpha(rnd(0.29, 0.87), () =>
rect(pick([Y, C, S]), j, k, 2.6 * scale, 4.4 * scale)
);
}
}
}
}
x += w - 0.2;
}
}
function ripples(y, bottom, colors, count, lightX, spread) {
for (let i = 0; i < count; i++) {
const f = rand();
const yy = y + (bottom - y) * f;
const x = lightX == null
? rnd(L, X)
: lightX + rnd(-1, 1) * spread * (0.24 + f);
const w = rnd(3, 45) * (0.25 + f);
const h = rnd(0.5, 2.7) * (0.45 + f);
alpha(rnd(0.15, 0.7), () =>
poly(pick(colors), x - w, yy, x + w, yy - h * 0.2,
x + w * 0.48, yy + h, x - w * 0.66, yy + h)
);
}
}
function lamp(x, y, scale, lit, color) {
const lampColor = color || GOLD;
at(x, y, scale, () => {
if (lit) {
glow(0, -177, 70, lampColor, 0.32);
glow(0, -177, 34, lampColor, 0.47);
}
rect(K, -10, -7, 20, 7);
poly(K, -8, -7, -5, -28, 5, -28, 8, -7);
rect(K, -3, -153, 6, 128);
rect(T, -1, -151, 1.2, 121);
rect(K, -6, -38, 12, 5);
rect(K, -6, -144, 12, 6);
path(K, "M-12 -150L-16 -187H16L12 -150Z");
poly(lit ? LIGHT : MINT, -11, -183, 11, -183, 8, -155, -8, -155);
poly(lit ? Y : T, 3, -183, 11, -183, 8, -155, 2, -155);
line(K, 2.2, 0, -185, 0, -152);
poly(K, -20, -185, -6, -198, 6, -198, 20, -185);
rect(K, -19, -189, 38, 4);
ellipse(K, 0, -201, 4);
line(K, 2, 0, -200, 0, -209);
path(null, "M-4 -147Q-16 -138 -14 -153M4 -147Q16 -138 14 -153", K, 3);
if (lit) ellipse(LIGHT, -4, -171, 3.3, 7);
});
if (lit) {
const phase = rnd(0, TAU);
motion.push(t => {
const a = 0.11 + 0.06 * sin(t * 5 + phase);
glow(x, y - 173 * scale, 42 * scale, lampColor, a);
});
}
}
function moss(x, y, z, color, length) {
const phase = rnd(0, TAU);
const len = length || rnd(29, 74);
const strands = [];
for (let i = 0; i < 7; i++) {
strands.push([rnd(-9, 9), len * rnd(0.46, 1.17), rnd(-3, 3)]);
}
at(x, y, z, () => {
for (const q of strands) {
const xx = q[0];
const h = q[1] * 0.7;
path(null,
`M${xx} 0Q${xx + q[2]} ${h * 0.31} ${xx - 1} ${h * 0.62}Q${xx - 3} ${h * 0.8} ${xx} ${h}`,
color, 1.8);
}
});
motion.push(t => {
at(x, y, z, () => {
const drift = sin(t + phase) * 3.5;
for (const q of strands) {
const xx = q[0];
const h = q[1];
path(null,
`M${xx} ${h * 0.69}Q${xx + drift + q[2]} ${h * 0.86} ${xx + drift * 1.5} ${h}`,
color, 1.25);
}
});
});
}
function foliage(x, y, rx, ry, color, highlight, count) {
ellipse(color, x, y, rx * 0.87, ry * 0.83);
for (let i = 0; i < count; i++) {
const a = rnd(0, TAU);
const f = Math.sqrt(rand());
const xx = x + cos(a) * rx * f;
const yy = y + sin(a) * ry * f;
const s = rnd(0.11, 0.31);
ellipse(rand() < 0.16 && yy < y ? highlight : color,
xx, yy, rx * s, ry * s * rnd(0.7, 1.3), rnd(-0.5, 0.5));
}
}
function azaleas(x, y, z) {
at(x, y, z, () => {
foliage(0, 0, 76, 34, G, "#507445", 46);
for (let i = 0; i < 75; i++) {
const a = rnd(0, TAU);
const s = Math.sqrt(rand());
const xx = cos(a) * 67 * s;
const yy = -5 + sin(a) * 26 * s;
const color = pick([S, S, "#d86b6b", R, "#f5c0a3"]);
const r = rnd(1.8, 4.2);
if (i % 4 === 0) {
for (let j = 0; j < 5; j++) {
ellipse(color, xx + cos(j * TAU / 5) * r,
yy + sin(j * TAU / 5) * r, r * 0.84);
}
ellipse(Y, xx, yy, r * 0.45);
} else ellipse(color, xx, yy, r, r * 0.77);
}
});
}
function house(x, y, z, flip) {
at(x, y, flip ? -z : z, () => {
rect(V, -106, -157, 217, 157);
rect("#d9d3af", -99, -153, 200, 149);
rect(T, -94, -131, 188, 57);
rect(T, -94, -65, 188, 56);
for (let row = 0; row < 2; row++) {
for (let i = 0; i < 5; i++) {
const xx = -81 + i * 35;
const yy = -126 + row * 67;
rect("#637d70", xx - 4, yy, 27, 43);
rect(rand() < 0.72 ? GOLD : B, xx, yy + 2, 19, 37);
line(C, 1.6, xx + 9.5, yy, xx + 9.5, yy + 40);
line(C, 1.6, xx, yy + 19, xx + 19, yy + 19);
}
}
poly(N, -125, -149, 0, -213, 128, -149);
poly(C, -112, -151, 0, -202, 112, -151);
poly("#94a99b", -87, -157, 0, -193, 87, -157);
ellipse(C, 0, -175, 13);
ellipse(T, 0, -175, 9);
line(C, 1.5, -9, -175, 9, -175);
line(C, 1.5, 0, -184, 0, -166);
for (let i = 0; i < 6; i++) {
const xx = -98 + i * 39;
rect(C, xx, -148, 8, 144);
rect("#9baea0", xx + 6, -144, 2.3, 139);
rect(C, xx - 3, -148, 14, 6);
rect(C, xx - 3, -11, 14, 8);
}
rect(C, -112, -153, 224, 8);
rect(C, -109, -78, 218, 7);
rect(C, -108, -6, 216, 8);
rect("#b8bca3", -115, 2, 230, 6);
for (let i = -95; i < 98; i += 7) rect(C, i, -95, 2.5, 18);
rect(C, -101, -96, 202, 3);
rect(N, 62, -199, 15, 29);
rect(RUST, 60, -202, 20, 6);
}, 0, z);
}
function oak(side, x, y, z, near) {
const tree = near ? INK : T;
const leaf = near ? "#103e33" : G;
at(x, y, side * z, () => {
path(tree,
"M-73 10Q-34 -24 -39 -78Q-48 -167 -34 -238Q-29 -276 -63 -318Q-91 -354 -103 -425L-89 -423Q-62 -366 -39 -349Q-19 -336 -11 -309Q-16 -370 22 -406Q42 -426 58 -486L77 -478Q74 -424 45 -392Q11 -353 22 -324Q47 -377 113 -389Q167 -399 224 -442Q261 -469 299 -465L317 -452Q273 -451 247 -423Q207 -383 144 -371Q86 -361 65 -314Q33 -247 25 -189Q16 -121 29 -70Q33 -28 71 7L38 1L12 -14L-4 7L-25 -8Z");
path(near ? "#254d38" : "#34704e",
"M-24 -17Q-12 -81 -19 -127Q-28 -193 -8 -257Q-6 -268 -8 -288Q12 -261 6 -226Q-8 -164 -3 -123Q5 -60 0 -34L20 -6L-2 -19Z");
path(null,
"M-27 -41Q-32 -101 -26 -175T-14 -257M8 -71Q5 -136 16 -190Q25 -236 40 -283M18 -305Q29 -349 66 -367",
near ? G : MINT, 2.2);
path(null,
"M34 -360Q73 -424 139 -430Q196 -436 229 -478M81 -378Q125 -363 161 -387Q192 -403 221 -397M-36 -316Q-112 -361 -163 -345",
tree, 11);
path(null,
"M111 -388Q136 -413 141 -447M191 -415Q233 -430 259 -412M46 -383Q82 -433 77 -472",
tree, 5.2);
for (let i = 0; i < 15; i++) {
const xx = -121 + i * 31;
const yy = -437 - 27 * sin(i * 0.61) - rnd(0, 30);
foliage(xx, yy, rnd(53, 91), rnd(42, 74), leaf, near ? G : "#45794e", 20);
}
for (let i = 0; i < 120; i++) {
const xx = rnd(-130, 310);
const yy = -401 - rnd(0, 80) + 19 * sin(xx / 48);
ellipse(pick([G, "#376343", T]), xx, yy, rnd(2, 6), rnd(1, 3), rnd(-1, 1));
}
}, 0, z);
for (let i = 0; i < (near ? 12 : 6); i++) {
const dx = rnd(35, 259);
const dy = -363 - dx * 0.22 + rnd(-15, 13);
moss(x + side * z * dx, y + z * dy, z,
near ? "#3c6953" : "#669277", rnd(22, 69));
}
}
function streetcar() {
at(0, 430, 1, () => {
ellipse("#0b2a28", 7, 389, 178, 21);
line(K, 5, -37, 6, 100, -116);
line(Y, 1.3, -34, 5, 101, -114);
ellipse(K, 100, -116, 7, 3, -0.3);
poly(K, 113, 35, 174, 79, 168, 330, 111, 370);
poly("#394f32", 122, 65, 168, 87, 165, 315, 122, 343);
for (let i = 0; i < 4; i++) {
const xx = 125 + i * 10;
poly(i % 2 ? Y : "#aab59a",
xx, 89 + i * 4, xx + 7, 92 + i * 4,
xx + 7, 190 - i * 2, xx, 192 - i * 2);
line(K, 2, xx, 110, xx, 188);
}
line(Y, 3, 119, 218, 165, 207);
line(Y, 2, 119, 303, 165, 286);
rect(K, -109, 317, 224, 53);
ellipse(K, -87, 364, 20, 28);
ellipse(K, 87, 364, 20, 28);
rect("#445254", -122, 350, 244, 12);
rect(K, -116, 359, 232, 8);
path(K,
"M-144 57Q-142 -5 -81 -17Q0 -35 81 -17Q142 -5 144 57L137 319Q134 343 111 349H-111Q-134 343 -137 319Z");
path(OLIVE,
"M-133 57Q-129 5 -75 -8Q0 -22 75 -8Q129 5 133 57L128 316Q125 333 107 337H-107Q-125 333 -128 316Z");
path("#8b8a48",
"M-132 60Q-125 7 -66 -3Q0 -13 66 -3Q123 7 132 60H107Q95 20 51 13Q-2 3 -62 13Q-108 22 -120 61Z");
path(null, "M-137 48Q-126 -13 0 -14Q126 -13 137 48", Y, 3);
path(K, "M-116 47Q-107 13 -62 10H62Q107 13 116 47L114 62H-114Z");
path("#2b4436", "M-105 45Q-95 21 -61 19H61Q95 21 105 45V55H-105Z");
letters("NEW CRESCENT", 0, 27, 168, 20, C, 1.6);
rect(Y, -143, 61, 286, 5);
rect(K, -141, 66, 282, 5);
for (let i = 0; i < 3; i++) {
const xx = -120 + i * 82;
rect("#243e33", xx, 76, 76, 124);
rect("#c2ad64", xx + 3, 79, 70, 115);
rect(grad(83, 193, [[0, "#5a8b90"], [0.47, "#91afa2"], [1, "#d0ac61"]]),
xx + 7, 83, 62, 105);
poly("#6c9c9d", xx + 7, 84, xx + 36, 84, xx + 7, 148);
alpha(0.48, () => poly(C, xx + 10, 83, xx + 20, 83,
xx + 55, 188, xx + 44, 188));
rect("#334e3e", xx + 6, 107, 64, 4);
rect(K, xx + 5, 189, 66, 5);
rect("#4f5c35", xx + 35, 79, 3, 31);
line(Y, 1.5, xx + 6, 82, xx + 69, 82);
}
path(N, "M-20 188Q-19 161 -9 157L-7 150Q-20 133 -7 121Q7 113 17 128Q22 137 13 150L15 156Q28 161 28 188Z");
ellipse("#b06b4d", 3, 137, 11, 13);
path(K, "M-12 134Q-10 116 4 119Q17 117 18 130L24 134Z");
line(Y, 2.2, -9, 130, 15, 129);
line(K, 4, -24, 186, -12, 173, 19, 173, 30, 185);
ring(K, 3, 2, 177, 20, 7);
for (const dx of [-83, 84]) {
ellipse(T, dx, 160, 10, 13);
path(T, `M${dx - 18} 187Q${dx - 15} 163 ${dx} 165Q${dx + 15} 163 ${dx + 18} 187Z`);
}
rect(K, -131, 198, 262, 7);
rect(Y, -130, 205, 260, 4);
rect("#869148", -127, 210, 254, 93);
for (const dx of [-118, -67, 67, 118]) {
line("#4a633a", 3, dx, 212, dx, 301);
line("#b3aa58", 1.4, dx + 3, 213, dx + 3, 299);
}
rect("#556d3a", -127, 303, 254, 29);
rect(Y, -129, 302, 258, 4);
rect(K, -130, 333, 260, 5);
for (const dx of [-104, 104]) {
ellipse(K, dx, 232, 10);
ellipse(R, dx, 232, 7);
ellipse(S, dx - 1, 230, 3);
}
letters("832", 0, 216, 52, 18, C, 1.5);
ellipse(K, 0, 267, 33);
ellipse("#c19c46", 0, 265, 28);
ellipse("#69684a", 0, 265, 23);
ellipse(LIGHT, 0, 265, 19);
ellipse("#fff9db", -4, 260, 10);
glow(0, 265, 78, GOLD, 0.37);
for (const dx of [-128, 128]) {
line(K, 7, dx, 89, dx, 273);
line("#c6b66b", 3, dx - 1.5, 89, dx - 1.5, 273);
rect(K, dx - 7, 83, 14, 7);
rect(K, dx - 6, 270, 12, 8);
}
line(K, 4, -106, 342, -130, 375, -87, 389, 87, 389, 130, 375, 106, 342);
for (let i = -5; i <= 5; i++) {
line("#596258", 2.7, i * 18, 353, i * 21, 383);
}
line(K, 5, -126, 373, 126, 373);
line("#a5955e", 1.6, -125, 371, 125, 371);
rect(K, -20, 353, 40, 17);
rect("#485451", -14, 357, 28, 8);
ellipse(K, 0, 336, 7);
});
motion.push(t => {
const power = 0.25 + 0.07 * sin(t * 2);
glow(0, 695, 110, GOLD, power);
const x = -60 + 115 * sin(t);
alpha(0.06 + 0.035 * cos(t), () => {
poly(LIGHT, -12, 704, 12, 704, x + 174, BOT, x - 156, BOT);
});
});
}
function drawTitle() {
skyline(642, "#537877", 0.48, false);
birds(-87, 379, 5, 0.48);
rect(G, L, 632, W, BOT - 632);
for (const side of [-1, 1]) {
poly("#8c8c65", side * 74, 634, side * 140, 634,
side * (490 + extra * 0.45), BOT, side * (304 + extra * 0.41), BOT);
poly("#94a280", side * 98, 634, side * 124, 634,
side * (442 + extra * 0.42), BOT, side * (402 + extra * 0.42), BOT);
for (let i = 0; i < 6; i++) {
const scale = 0.35 + i * 0.19;
const x = side * (117 + 39 * i + i * i * 5.5);
house(x, 637 + 16 * i, scale, side === 1);
}
if (X > 535) {
for (let x = 530; x < X + 230; x += 260) {
house(side * x, 744, 1.24, side === 1);
}
}
}
poly("#567346", -63, 627, 63, 627, 321 + extra * 0.38, BOT,
-321 - extra * 0.38, BOT);
poly("#284f38", -20, 626, 20, 626, 100, BOT, -100, BOT);
for (let i = 0; i < 1400 * W / 1000; i++) {
const yy = rnd(646, BOT);
const z = (yy - 625) / 370;
const x = rnd(-1, 1) * (70 + z * 295);
line(pick(["#709051", "#3b623c", "#91a05c", T]), rnd(0.6, 1.8) * z,
x, yy, x + rnd(-3, 4) * z, yy - rnd(1, 8) * z);
}
for (let i = 0; i < 24; i++) {
const t = i / 23;
const yy = 637 + Math.pow(t, 2.15) * (BOT - 637);
const xx = (yy - 620) * 0.39 + 9;
line("#344d37", 1.2 + t * 6, -xx, yy, xx, yy);
}
for (const side of [-1, 1]) {
const end = (BOT - 620) * 0.34 + 15;
line(INK, 11, side * 18, 620, side * end, BOT);
line("#a8aa82", 4.5, side * 19, 620, side * (end - 2), BOT);
line(C, 1.5, side * 20, 620, side * (end - 4), BOT);
for (let i = 0; i < 4; i++) {
azaleas(side * (171 + i * 58), 666 + i * 42, 0.56 + i * 0.27);
}
}
for (let i = 0; i < 3; i++) {
const z = 0.51 + 0.17 * i;
for (const side of [-1, 1]) {
oak(-side, side * (139 + i * 68), 665 + i * 36, z, false);
}
}
for (const side of [-1, 1]) {
oak(-side, side * 348, 811, 1.23, true);
if (X > 480) {
oak(-side, side * 603, 895, 1.48, true);
}
if (X > 800) {
for (let x = 868; x < X + 180; x += 310) {
oak(-side, side * x, 958, 1.65, true);
}
}
}
for (const side of [-1, 1]) {
line(K, 1.8, side * 300, 171 + TOP, side * 50, 449);
line(K, 2.2, side * 344, 337, side * 138, 310, 0, 308);
line(K, 1.3, side * 280, 182 + TOP, side * 45, 456);
lamp(side * 204, 689, 0.66, true);
}
streetcar();
for (const side of [-1, 1]) {
azaleas(side * 311, 844, 1.03);
azaleas(side * 392, 882, 1.38);
for (let x = 460; x < X + 100; x += 121) {
azaleas(side * x, 878 + rnd(-16, 35), 1.5);
}
poly(INK, side * 225, BOT, side * 341, 859,
side * 515, 796, side * (X + 10), 800, side * (X + 10), BOT);
for (let i = 0; i < 70; i++) {
const x = rnd(274, max(350, X + 30));
const yy = 907 + rnd(-37, 71);
line(pick([G, INK, "#365d39"]), rnd(1, 4),
side * x, yy + 35, side * (x + rnd(-14, 21)), yy);
}
}
}
function ironPanel(x, y, w, h, color) {
line(color, 2.6, x, y, x + w, y);
line(color, 2.6, x, y + h, x + w, y + h);
const n = max(1, floor(w / 22));
const step = w / n;
for (let i = 0; i < n; i++) {
at(x + step * (i + 0.5), y + h / 2, step / 22, () => {
line(color, 1.6, -11, -14, -11, 14);
line(color, 1.6, 0, -14, 0, 14);
path(null,
"M0 -11C-14 -15 -12 -1 -6 -4C-2 -7 -8 -10 -8 -6M0 -11C14 -15 12 -1 6 -4C2 -7 8 -10 8 -6M0 11C-14 15 -12 1 -6 4C-2 7 -8 10 -8 6M0 11C14 15 12 1 6 4C2 7 8 10 8 6",
color, 1.5);
ellipse(color, 0, 0, 2.4);
}, 0, h / 28);
}
line(color, 2, x + w, y, x + w, y + h);
}
function gallery(side, near, far, facade, accent) {
const left = min(near, far);
const right = max(near, far);
const span = right - left;
const projection = d => 0.18 + d / 410;
function pt(d, level) {
return [side * d, 613 + (level - 613) * projection(d)];
}
function panel(a, b, top, bottom, f) {
poly(f, ...pt(a, top), ...pt(b, top), ...pt(b, bottom), ...pt(a, bottom));
}
panel(left, right, 213, 755, facade);
panel(left, right, 219, 243, accent);
panel(left, right, 245, 257, K);
panel(left, right, 488, 508, K);
panel(left, right, 507, 527, accent);
panel(left, right, 718, 755, K);
const n = max(2, floor(span / 74));
for (let i = 0; i < n; i++) {
const a = left + span * (i + 0.12) / n;
const b = left + span * (i + 0.83) / n;
const d = (a + b) / 2;
const z = projection(d);
const ww = b - a;
for (let j = 0; j < 2; j++) {
const top = j ? 548 : 293;
const bot = j ? 718 : 464;
panel(a - 4, b + 4, top - 9, bot + 3, K);
panel(a, b, top, bot, rand() > 0.31 ? "#c58646" : "#36596d");
panel(a + 3, b - 3, top + 5, top + 45, rand() > 0.4 ? GOLD : MINT);
panel(a, b, top + 48, top + 53, K);
panel(d - 1.5, d + 1.5, top, bot, K);
panel(a, b, bot - 7, bot, accent);
if (!j) {
panel(a - 12, a - 5, top, bot, T);
panel(b + 5, b + 12, top, bot, T);
}
}
const roof = pt(d, 259)[1];
const base = pt(d, 744)[1];
const xx = side * d;
rect(K, xx - 3.2 * z, roof, 6.4 * z, base - roof);
rect(accent, xx - 1.3 * z, roof, 1.3 * z, base - roof);
rect(K, xx - 7 * z, base - 12 * z, 14 * z, 12 * z);
const railY = pt(d, 424)[1];
at(xx, railY, 1, () => {
c.transform(1, side * (-189 / 410), 0, 1, 0, 0);
ironPanel(-ww * 0.7, 0, ww * 1.4, 57 * z, K);
});
const bracketY = pt(d, 526)[1];
at(xx, bracketY, z, () => {
path(null,
"M0 54Q4 15 35 3M0 40Q22 36 19 17Q15 8 10 15Q7 23 15 22M0 54Q-4 15 -35 3M0 40Q-22 36 -19 17Q-15 8 -10 15Q-7 23 -15 22",
K, 3);
});
if (rand() > 0.31 && d > 115) {
const bx = xx + side * ww * 0.26;
const by = railY + 25 * z;
at(bx, by, z * 0.8, () => {
poly(RUST, -18, 0, 18, 0, 12, 19, -12, 19);
for (let j = 0; j < 18; j++) {
const dx = rnd(-34, 34);
path(null,
`M0 0Q${dx * 0.7} ${rnd(-32, -8)} ${dx} ${rnd(-4, 33)}`,
pick([G, "#56834f", MINT]), rnd(1.8, 3.9));
}
for (let j = 0; j < 9; j++) ellipse(S, rnd(-19, 19), rnd(-11, 8), 3);
});
}
}
panel(left, right, 481, 487, accent);
panel(left, right, 252, 257, C);
}
function neonSign(x, y, text, color, z) {
const chars = Array.from(text);
const h = 34 + chars.length * 39;
at(x, y, z, () => {
line(K, 6, -7, 16, -62, 16, -62, 33);
line(K, 6, -7, h - 20, -62, h - 20);
glow(0, h / 2, h * 0.74, color, 0.2);
path(K, `M-27 10L-17 0H17L27 10V${h - 10}L17 ${h}H-17L-27 ${h - 10}Z`);
path(null, `M-22 12L-14 5H14L22 12V${h - 12}L14 ${h - 5}H-14L-22 ${h - 12}Z`,
color, 2.5);
for (let i = 0; i < chars.length; i++) {
const yy = 20 + i * 39;
glow(0, yy + 13, 33, color, 0.31);
letters(chars[i], 0, yy, 23, 29, color, 0);
}
});
motion.push(t => {
const flicker = sin(t * 11 + 0.3) * sin(t * 17);
const a = flicker > 0.74 ? 0.04 : 0.13 + 0.04 * sin(t * 3);
glow(x, y + h * z / 2, 95 * z, color, a);
});
}
function walkingMan(x, y, z, jacket, hat) {
at(x, y, z, () => {
ellipse("rgba(5,20,29,.5)", 3, 2, 44, 8);

path(K, "M-15 -83L5 -82L1 -39L-15 -4L-27 -4L-18 -43Z");
path(N, "M-1 -84L17 -81L18 -42L31 -8L19 -4L4 -35L-5 -56Z");
path(INK, "M-28 -10L-14 -9L-11 -2L-34 1Q-38 -7 -28 -10ZM18 -9L29 -11L40 -5L40 0H18Z");
path("#37546b", "M6 -75L12 -75L12 -42L23 -15L17 -20L6 -40Z");

path("#975f43", "M-11 -135L10 -135L11 -115L-10 -113Z");
path(RUST, "M-10 -133L9 -131L6 -121L-3 -117L-10 -122Z");

path(jacket, "M-9 -124L-26 -117L-33 -80L-25 -63L-17 -68L-18 -78L-20 -62L-21 -55Q0 -47 23 -57L18 -82L25 -70L34 -72L28 -110L12 -123Z");
path(T, "M-23 -112L-16 -114L-12 -71L-18 -60L-22 -79Z");
path(V, "M-10 -122L0 -112L12 -122L7 -104L1 -94Z");
path(C, "M-11 -125L-1 -116L-6 -107L-15 -119ZM10 -124L1 -116L7 -108L15 -119Z");
path("#526477", "M-16 -118L-9 -111L-12 -107L-3 -96L-7 -108ZM16 -117L11 -109L14 -106L5 -96L10 -111Z");
line("#526477", 2.5, -3, -100, 0, -81, -2, -59);
line("#526477", 2.5, 5, -90, 15, -87);
ellipse("#b87955", -28, -64, 5, 8);
ellipse("#b87955", 31, -69, 5, 8);

// Head, ears and the shadow side of the jaw.
ellipse("#975f43", -14, -142, 4, 6);
ellipse("#b87955", 14, -142, 4, 6);
path("#b87955", "M-14 -151Q-11 -161 1 -161Q14 -160 15 -149L13 -136L8 -129L2 -126L-5 -127L-12 -134Z");
path("#975f43", "M-14 -151L-8 -149L-7 -138L-2 -133L7 -132L12 -137L9 -130L3 -126L-5 -127L-13 -135Z");
path(RUST, "M-13 -145L-10 -141L-9 -135L-5 -131L-8 -131L-13 -136Z");
path("#b77d56", "M4 -150L12 -149L12 -143L8 -141L4 -144Z");

// Hairline, sideburns and a little period-correct wave.
path(K, "M-16 -141Q-20 -155 -12 -160Q-7 -166 0 -164Q11 -167 16 -157Q20 -151 15 -142L11 -140L10 -151Q4 -149 -1 -154Q-6 -150 -11 -151L-11 -142Z");
path("#37546b", "M-13 -157Q-7 -164 1 -161L8 -158L0 -159L-6 -156Z");

// Two bold brow/eye shapes survive the phone reduction.
path(INK, "M-10 -147L-5 -149L-1 -148L-2 -145L-9 -144ZM3 -148L9 -149L12 -147L11 -144L4 -145Z");
path(RUST, "M1 -147L5 -139L1 -137L-2 -139Z");
path(K, "M-8 -136L-3 -139L1 -138L5 -139L10 -135L6 -133L1 -135L-5 -133Z");
path("#853e36", "M-4 -132L6 -132L3 -129L-2 -130Z");
path(S, "M-2 -132L5 -132L2 -131L-1 -131Z");

if (hat) {
path(K, "M-18 -155L-15 -169Q-14 -175 -8 -174L6 -173Q13 -175 15 -167L18 -155Z");
path(N, "M-12 -169L-4 -171L6 -169L12 -170L14 -160L-14 -160Z");
path(Y, "M-16 -161L16 -161L17 -157L-17 -157Z");
path(INK, "M-26 -156Q-8 -160 5 -158L25 -155L23 -152Q6 -150 -11 -152L-26 -153Z");
path("#526477", "M-23 -156L-7 -157L11 -156L19 -154L-7 -154Z");
}
});
}
function dog(x, y, z) {
at(x, y, z, () => {
ellipse("rgba(5,20,29,.5)", -3, 1, 46, 6);
path("#75422e",
"M-32 -34Q-47 -42 -49 -62Q-37 -54 -30 -48Q-16 -55 7 -48L24 -56L33 -43L25 -25L20 -2H12L11 -24L-13 -22L-24 -3H-33L-28 -25Z");
path("#ad6741", "M-27 -43Q-9 -52 13 -43L20 -29Q5 -22 -15 -27Z");
path("#9c5c36", "M15 -44L19 -65L32 -72L47 -64L49 -55L61 -51L59 -44L41 -41L26 -32Z");
path("#2a1c18", "M19 -62L17 -86L27 -69L33 -87L37 -68Z");
path("#4d332b", "M44 -56L61 -51L59 -44L43 -43Z");
ellipse(K, 58, -51, 4, 3);
ellipse(C, 40, -59, 2);
ellipse(K, 41, -59, 1);
line(R, 4, 18, -44, 31, -36);
ellipse(Y, 26, -36, 3);
line("#563426", 7, -8, -24, -1, -3);
line("#563426", 7, 21, -25, 30, -4);
line(K, 3, -34, -2, -23, -2);
line(K, 3, 10, -2, 21, -2);
});
}
function drawQuarter() {
skyline(624, N, 0.66, true);
rect(grad(610, BOT, [[0, "#37546b"], [0.48, "#27606a"], [1, K]]),
L, 610, W, BOT - 610);
for (const side of [-1, 1]) {
poly("#536e73", side * 57, 612, side * 87, 612,
side * 468, BOT, side * 219, BOT);
line(C, 2.5, side * 68, 623, side * 260, BOT);
for (let j = 0; j < 10; j++) {
const yy = 628 + j * j * 4;
line(N, 1.6, side * (70 + j * j * 1.5), yy,
side * (114 + j * j * 3.8), yy - 5);
}
}
for (let i = 0; i < 32; i++) {
const u = i / 31;
const yy = 615 + u * u * (BOT - 615);
const spread = 30 + (yy - 615) * 0.81;
const size = 5 + u * 51;
for (let x = -spread + (i % 2) * size / 2; x < spread; x += size) {
alpha(rnd(0.14, 0.47), () => {
line(pick([MINT, B, N, V]), 0.7 + u * 1.7, x, yy, x + size * 0.9, yy);
line(N, 0.6 + u, x, yy, x + u * 4, yy + u * 12);
});
}
}
for (let i = 0; i < 8; i++) {
const x = rnd(-175, 175);
ripples(659, BOT, [Y, S, V, C], 28, x, 25);
}
for (const side of [-1, 1]) {
let d = 58;
while (d < X + 100) {
const next = d * 1.78 + 34;
gallery(side, next, d,
pick([RUST, "#7f7267", "#405e67", "#605170", "#9f6653"]),
pick([MINT, "#c3b28d", "#b77d56"]));
d = next;
}
}
for (const side of [-1, 1]) {
lamp(side * 104, 659, 0.47, true);
lamp(side * 185, 746, 0.89, true);
lamp(side * 304, 880, 1.32, true);
}
line(K, 2.3, L, 277, -89, 400, 78, 389, X, 244);
path(null, `M${L} 248Q0 500 ${X} 222`, K, 2.5);
path(null, "M-242 280Q-18 423 224 300", K, 1.4);
neonSign(-226, 322, "JAZZ", S, 1.17);
neonSign(191, 405, "BAR", "#75d6c2", 0.81);
glow(77, 640, 43, S, 0.3);
ellipse(S, 72, 641, 3);
ellipse(S, 85, 641, 3);
path(null, "M-21 797Q27 827 67 821", "#987b60", 2.2);
walkingMan(-52, 872, 1.19, "#102338", false);
dog(62, 873, 0.88);
for (let i = 0; i < 28; i++) {
const xx = rnd(L, X);
const yy = rnd(859, BOT);
alpha(0.27, () => line(pick([S, Y, MINT]), rnd(0.8, 2),
xx - 13, yy, xx + rnd(5, 42), yy - 1));
}
motion.push(t => {
glow(-208, 765 + 19 * sin(t), 87, S, 0.09);
glow(151, 757, 62, "#75d6c2", 0.08 + 0.04 * sin(t * 2));
});
}
function bridge() {
const deck = 542;
const a = -218;
const b = 249;
for (const x of [a, b]) {
poly("#564951", x - 18, deck, x + 18, deck,
x + 27, 643, x - 29, 643);
poly("#8a6757", x - 17, deck + 11, x - 2, deck + 11,
x - 9, 638, x - 24, 638);
rect(N, x - 32, deck + 4, 64, 17);
rect("#6c5860", x - 36, 632, 72, 10);
}
const nodes = [
[L - 80, 524], [a - 185, 506], [a - 88, 443],
[a, 348], [a + 87, 439], [a + 162, 492],
[b - 162, 492], [b - 87, 439], [b, 348],
[b + 88, 443], [b + 185, 506], [X + 80, 524]
];
function truss(dx, dy, color, thick) {
for (let i = 0; i < nodes.length - 1; i++) {
const q = nodes[i];
const v = nodes[i + 1];
if (v[0] <= q[0]) continue;
const n = max(2, Math.round((v[0] - q[0]) / 27));
line(color, thick + 2, q[0] + dx, q[1] + dy, v[0] + dx, v[1] + dy);
for (let j = 0; j < n; j++) {
const u = j / n;
const f = (j + 1) / n;
const x1 = q[0] + (v[0] - q[0]) * u + dx;
const x2 = q[0] + (v[0] - q[0]) * f + dx;
const y1 = q[1] + (v[1] - q[1]) * u + dy;
const y2 = q[1] + (v[1] - q[1]) * f + dy;
line(color, thick * 0.59, x1, y1, x1, deck + dy);
line(color, thick * 0.64, x1, j % 2 ? deck + dy : y1,
x2, j % 2 ? y2 : deck + dy);
if (y1 < 480) {
line(color, thick * 0.36, x1, j % 2 ? y1 : deck + dy,
x2, j % 2 ? deck + dy : y2);
}
}
}
line(color, thick + 3, L - 30, deck + dy, X + 30, deck + dy);
}
truss(13, -9, "#675264", 3.4);
truss(0, 0, N, 5.4);
for (const x of [a, b]) {
line(K, 7, x - 5, deck, x, 348, x + 6, deck);
line(R, 2, x, 345, x, 336);
ellipse(S, x, 334, 3);
}
rect(K, L, deck + 3, W, 9);
rect("#775354", L, deck + 12, W, 3);
for (let x = L; x < X; x += 33) {
line(N, 1.6, x, 540, x, 528);
ellipse(C, x, 527, 1.6);
}
}
function ferry(x, y, z) {
at(x, y, z, () => {
ellipse("#603f3d", -3, 13, 196, 13);
path(K, "M-190 -26H169L206 -44L192 -10L158 10H-145Q-179 3 -190 -26Z");
path(R, "M-180 -10L189 -11L159 6H-145Q-166 2 -180 -10Z");
rect(C, -178, -36, 348, 11);
rect(T, -170, -71, 328, 35);
for (let i = 0; i < 15; i++) {
const xx = -164 + i * 21.2;
rect(i % 4 === 0 ? Y : "#789f9b", xx, -65, 16, 21);
rect(C, xx - 2, -69, 3, 31);
}
rect(C, -180, -77, 350, 8);
rect(N, -177, -79, 349, 3);
for (let i = 0; i < 20; i++) {
line(C, 1.8, -171 + i * 17.3, -77, -171 + i * 17.3, -93);
}
line(C, 2.5, -173, -93, 162, -93);
rect(C, -115, -120, 195, 42);
for (let i = 0; i < 8; i++) {
rect(i % 3 ? N : B, -107 + 22 * i, -114, 17, 24);
}
rect(T, -124, -125, 213, 6);
rect(C, -43, -157, 93, 32);
for (let i = 0; i < 4; i++) {
rect(i === 3 ? Y : T, -37 + i * 21, -151, 16, 20);
}
rect(N, -49, -162, 105, 6);
rect(RUST, -95, -162, 22, 36);
rect(K, -97, -165, 26, 8);
rect(C, -95, -151, 22, 5);
line(K, 2.5, 12, -162, 12, -198);
line(K, 1.5, -24, -163, 12, -191, 39, -162);
poly(R, 12, -197, 50, -192, 39, -183, 12, -187);
for (const xx of [-143, 115]) {
ring(R, 4, xx, -56, 8);
line(C, 2, xx - 6, -62, xx - 3, -59);
line(C, 2, xx + 6, -50, xx + 3, -53);
}
letters("CRESCENT", -28, -34, 83, 7.2, N, 1.6);
line(C, 3, -185, -20, 178, -20);
for (let i = 0; i < 33; i++) {
const xx = rnd(-240, 204);
line(pick([C, Y, S]), rnd(0.8, 2.6), xx, rnd(7, 22), xx + rnd(4, 31), rnd(8, 19));
}
});
}
function drawRiver() {
skyline(615, "#9a5d5f", 1.08, false);
skyline(622, "#544767", 0.79, true);
at(-88, 618, 1, () => {
rect(N, -27, -191, 54, 191);
rect("#694e63", -22, -185, 11, 183);
rect(N, -17, -203, 34, 13);
rect(N, -6, -217, 12, 19);
line(N, 2, 0, -217, 0, -234);
for (let y = -178; y < -18; y += 13) {
for (let x = -20; x < 22; x += 9) {
if (rand() > 0.59) rect(Y, x, y, 3, 6);
}
}
});
rect(grad(614, BOT, [[0, "#b87a50"], [0.38, "#925647"], [1, "#3f3548"]]),
L, 614, W, BOT - 614);
ripples(615, BOT, [RUST, N, "#c78556", S], 1000 * W / 1000);
ripples(615, BOT, [C, GOLD, Y, S], 230, 101, 117);
bridge();
for (const xx of [-218, 249]) {
ripples(645, 817, [N, V, RUST], 49, xx, 31);
}
birds(-50, 342 + TOP * 0.11, 9, 0.86);
ferry(-26, 790, 1.03);
for (let j = 0; j < 4; j++) {
const xx = 320 + j * 96;
at(xx, 690 + j * 5, 0.48, () => {
poly(N, -78, -14, 91, -14, 71, 0, -70, 0);
rect(RUST, -63, -41, 109, 27);
rect(C, 46, -49, 24, 35);
rect(N, 49, -43, 18, 9);
});
}
poly(K, L, BOT, L, 846, -250, 890, -67, BOT);
poly("#3f4c49", L, 843, -246, 884, -230, 899, L, 863);
for (const xx of [-312, -191, X - 58]) {
const yy = xx > 0 ? 926 : 902 + (xx + 312) * 0.27;
at(xx, yy, 1, () => {
rect(K, -22, -56, 44, BOT - yy + 61);
ellipse("#665448", 0, -56, 22, 8);
ellipse(K, 0, -56, 15, 4.5);
line("#79644e", 3, -16, -49, -14, 19);
line("#79644e", 2, -8, -29, -7, 37);
});
}
path(null, "M-314 865Q-266 944 -191 903", "#b59868", 9);
path(null, "M-314 863Q-266 942 -191 901", C, 1.3);
motion.push(t => {
for (let i = 0; i < 14; i++) {
const yy = 665 + i * 17;
const xx = 119 + 46 * sin(t + i * 4.6);
alpha(0.22 + 0.12 * sin(t * 2 + i), () =>
line(GOLD, 1.5, xx, yy, xx + 25, yy));
}
});
}
function cypress(x, y, z, color, near) {
at(x, y, z, () => {
path(color,
"M-38 5Q-21 -20 -17 -63L-12 -181Q-14 -228 -26 -263L-11 -251Q-10 -298 -3 -355L6 -362Q10 -308 6 -272Q21 -307 40 -315L42 -305Q11 -277 14 -232Q26 -245 45 -245L44 -239Q21 -230 14 -205L18 -103Q15 -41 39 5L16 -2L6 6L-4 -5L-19 5Z");
path(null,
"M-8 -198Q-39 -248 -86 -255M3 -170Q31 -224 81 -225M0 -292Q-26 -321 -64 -323M11 -264Q51 -269 73 -290",
color, 6);
if (near) {
path(null,
"M-20 -17Q-10 -45 -8 -113T-5 -221M7 -139Q5 -79 17 -28M-13 -240Q-23 -270 -44 -282",
"#39604e", 2.8);
}
for (let i = 0; i < 9; i++) {
const xx = rnd(-40, 40);
const yy = -222 - i * 19;
foliage(xx, yy, rnd(43, 83), rnd(17, 34), color,
near ? G : "#46745b", 15);
}
});
if (near) {
for (let i = 0; i < 6; i++) {
moss(x + rnd(-71, 75) * z, y - rnd(223, 295) * z, z,
"#507861", rnd(30, 86));
}
}
}
function camp(x, y, z) {
at(x, y, z, () => {
for (const dx of [-102, -67, -21, 38, 89, 112]) {
line("#3d3630", 8, dx, -94, dx + rnd(-4, 4), 32);
line("#90714e", 2, dx - 2, -91, dx - 2, 28);
}
line("#493d34", 5, -100, -79, -21, 16);
line("#493d34", 5, -21, -79, -100, 16);
line("#493d34", 5, 38, -78, 91, 16);
rect("#7f4b35", -86, -186, 171, 100);
poly("#5c3f33", 85, -186, 117, -165, 117, -86, 85, -86);
for (let yy = -180; yy < -91; yy += 9) {
line("#a36d47", 1.8, -85, yy, 84, yy);
line("#493b34", 1.3, 86, yy, 115, yy + 5);
}
poly(K, -110, -180, -65, -224, 76, -224, 135, -177);
poly("#69726a", -106, -187, -66, -220, 74, -220, 110, -187);
for (let dx = -73; dx < 81; dx += 13) {
line("#899184", 2, dx, -219, dx - 25, -187);
}
line(C, 2, -105, -185, 116, -185);
for (const dx of [-69, 38]) {
rect(K, dx, -164, 35, 45);
rect(Y, dx + 4, -160, 27, 37);
rect(LIGHT, dx + 5, -159, 11, 15);
line("#654332", 2.5, dx + 17.5, -163, dx + 17.5, -120);
line("#654332", 2.5, dx, -143, dx + 35, -143);
glow(dx + 17, -143, 42, GOLD, 0.15);
}
rect(T, -18, -169, 40, 82);
rect("#b68c50", -13, -162, 30, 32);
rect(K, -13, -123, 30, 31);
ellipse(Y, 13, -120, 2);
rect(K, -116, -91, 253, 10);
rect("#b79564", -116, -92, 253, 3);
for (let dx = -108; dx <= 130; dx += 24) {
line("#4f4233", 3.6, dx, -89, dx, -114);
}
line("#cfab71", 3, -110, -114, 133, -114);
line(K, 5, -104, -185, -104, -89);
line(K, 5, 108, -185, 108, -89);
rect(K, 49, -247, 12, 28);
rect(K, 46, -249, 18, 5);
for (let i = 0; i < 8; i++) {
line("#ad8957", 4, 95 + i * 6, -83 + i * 10, 129 + i * 6, -83 + i * 10);
}
line(K, 4, 94, -86, 143, 0);
line(K, 4, 129, -86, 178, 0);
line(K, 2, -48, -220, -48, -264);
line(K, 2, -63, -252, -32, -260);
line(K, 2, -60, -263, -35, -251);
});
}
function pickup(x, y, z) {
at(x, y, z, () => {
ellipse(INK, 0, 0, 110, 11);
path(RUST,
"M-111 -58H-25L-13 -99H40L63 -60L99 -54L111 -40V-14H-108Z");
poly("#bb5940", -108, -55, -21, -55, -10, -94,
37, -94, 60, -56, 100, -50, 105, -23, -108, -23);
rect("#4c3930", -110, -61, 86, 7);
poly(T, -13, -61, -5, -87, 13, -87, 13, -61);
poly("#719395", 18, -87, 34, -87, 52, -61, 18, -61);
poly(C, 20, -87, 24, -87, 40, -61, 35, -61);
line("#f19a69", 2, -106, -49, 99, -45);
line(RUST, 2, -19, -56, -19, -25, 54, -25, 54, -56);
rect(C, 27, -51, 12, 3);
rect(N, 93, -42, 14, 18);
for (let i = 0; i < 4; i++) rect("#9aa399", 95, -40 + i * 4, 11, 1.4);
rect(LIGHT, 80, -44, 11, 9);
rect("#a5a68c", 85, -23, 29, 6);
rect("#7f8a80", -112, -22, 19, 6);
for (const dx of [-68, 68]) {
ellipse(INK, dx, -17, 23);
ellipse("#58625a", dx, -17, 12);
ellipse("#bebba1", dx, -17, 7);
ellipse(T, dx, -17, 3);
path(null, `M${dx - 25} -21Q${dx} -62 ${dx + 25} -21`, RUST, 5);
}
});
}
function heron(x, y, z) {
at(x, y, z, () => {
line("#aa7d45", 3, -5, -43, -9, -16, -3, 0, 9, 1);
line("#aa7d45", 3, 9, -43, 12, -20, 16, -4, 28, -2);
path(C,
"M-47 -61Q-15 -83 14 -69Q23 -66 25 -75Q27 -85 11 -98Q-5 -113 8 -131Q17 -142 31 -132L37 -124Q16 -130 14 -114Q15 -106 32 -92Q49 -72 29 -53Q8 -36 -13 -43Z");
path("#9bb3a6", "M-45 -60Q-12 -79 12 -65Q19 -53 1 -48L-27 -47Z");
path(null, "M-32 -59Q-8 -70 10 -60M-27 -54Q-8 -64 7 -55", T, 1.4);
poly(Y, 29, -132, 70, -128, 30, -124);
line(RUST, 1, 34, -128, 67, -128);
ellipse(K, 26, -132, 2.7);
path(null, "M19 -136Q9 -148 -4 -144M19 -137Q7 -143 -13 -136", K, 2.1);
});
}
function reeds(x, y, z, color) {
at(x, y, z, () => {
for (let i = 0; i < 16; i++) {
const dx = rnd(-37, 37);
const h = rnd(26, 102);
const bend = rnd(-27, 27);
path(color, `M${dx} 4Q${dx - 2} ${-h * 0.6} ${dx + bend} ${-h}Q${dx + 7} ${-h * 0.5} ${dx + 5} 4Z`);
if (i % 5 === 0) {
line(color, 1.7, dx, 0, dx + bend, -h);
ellipse("#684933", dx + bend, -h, 3, 12, bend / 70);
}
}
});
}
function drawBayou() {
for (let i = 0; i < 64; i++) {
cypress(rnd(L - 50, X + 50), 640 + rnd(-8, 15),
rnd(0.18, 0.43), pick(["#375e51", "#4d6a55", "#61785b"]), false);
}
rect(grad(625, BOT, [[0, "#b48957"], [0.39, "#62775c"], [1, T]]),
L, 625, W, BOT - 625);
ripples(626, BOT, [G, "#9e8c5c", Y, T], 740 * W / 1000);
ripples(629, BOT, [R, S, Y, "#de7545"], 186, -63, 81);
birds(-122, 413, 7, 0.7);
cypress(-217, 681, 0.9, T, false);
cypress(288, 706, 1.04, T, true);
cypress(345, 689, 0.87, G, false);
for (let x = 450; x < X + 90; x += 113) {
cypress(x, 729, rnd(0.78, 1.36), T, true);
cypress(-x, 716, rnd(0.8, 1.28), T, true);
}
camp(124, 729, 0.94);
ripples(736, 853, [K, RUST, GOLD], 113, 135, 109);
poly("#354c33", L, 710, -308, 677, -106, 699, -49, 733,
-161, 755, L, 778);
pickup(-196, 717, 0.84);
cypress(-334, 818, 1.42, INK, true);
cypress(380, 839, 1.4, INK, true);
at(27, 792, 1, () => {
path(K, "M-102 -9Q-4 14 106 -13L85 8Q3 24 -78 10Z");
path("#92573d", "M-98 -10Q0 7 101 -13Q0 15 -98 -10Z");
line("#8f8055", 3, -46, -19, 57, 7);
ellipse("#a48a59", 55, 7, 16, 4, 0.2);
});
for (let i = 0; i < 68; i++) {
const xx = rnd(L, X);
const yy = rnd(782, BOT);
const z = rnd(0.25, 1.18);
ellipse(pick([G, T, "#567b49"]), xx, yy, 14 * z, 4.5 * z, rnd(-0.18, 0.18));
if (i % 8 === 0) {
ellipse(S, xx, yy - 3, 4 * z, 3 * z);
ellipse(C, xx - 2, yy - 5, 2.5 * z);
}
}
poly(INK, L, BOT, L, 858, -270, 885, -162, 936, -55, BOT);
poly(INK, X, BOT, X, 826, 234, 875, 121, 916, 48, BOT);
heron(183, 885, 1.01);
for (const side of [-1, 1]) {
for (let xx = 232; xx < X + 50; xx += 47) {
reeds(side * xx, rnd(902, 976), rnd(0.73, 1.53), pick([INK, T, "#243f2d"]));
}
}
}
function crowd(y, z, color, start, end) {
const a = start == null ? L - 15 : start;
const b = end == null ? X + 15 : end;
let x = a;
while (x < b) {
const s = rnd(0.65, 1.28) * z;
const yy = y + rnd(-9, 15) * z;
const col = Array.isArray(color) ? pick(color) : color;
at(x, yy, s, () => {
ellipse(col, 0, -52, 8.5, 10);
path(col, "M-14 4L-13 -34Q-12 -43 -4 -44H5Q13 -44 15 -32L16 4Z");
if (rand() < 0.25) {
ellipse(col, 0, -57, 14, 3);
rect(col, -8, -65, 16, 9);
}
if (rand() < 0.12) {
line(col, 5, 7, -39, 20, -56, 18, -72);
ellipse(col, 18, -73, 3);
}
});
x += rnd(12, 23) * s;
}
}
function firework(x, y, radius, color, phase) {
const rays = [];
for (let i = 0; i < 29; i++) {
const a = i * TAU / 29 + rnd(-0.035, 0.035);
const r = radius * rnd(0.68, 1.09);
rays.push([a, r]);
for (let j = 0; j < 8; j++) {
const q = (j + 1) / 9;
const xx = x + cos(a) * r * q;
const yy = y + sin(a) * r * q + q * q * radius * 0.19;
alpha(0.34 + q * 0.58, () =>
line(j % 3 === 0 ? C : color, 0.8 + q * 1.5,
xx, yy, xx + cos(a) * 3.6, yy + sin(a) * 3.6 + q * 1.2));
}
}
glow(x, y, radius * 1.35, color, 0.1);
motion.push(t => {
const power = (0.5 + 0.5 * sin(t * 2 + phase));
alpha(power * 0.88, () => {
for (let i = 0; i < rays.length; i += 2) {
const q = rays[i];
const u = 0.81 + power * 0.17;
const xx = x + cos(q[0]) * q[1] * u;
const yy = y + sin(q[0]) * q[1] * u + radius * 0.19 * u * u;
star(xx, yy, 2.3 + power * 2.8, color, 4, 0.25);
}
});
});
}
function wheel(x, y, r) {
const count = 24;
at(x, y, 1, () => {
for (const side of [-1, 1]) {
line(K, 19, 0, 0, side * r * 0.52, r * 1.27);
line("#b88150", 8, 0, 0, side * r * 0.52, r * 1.27);
line(C, 2, side * 3, 0, side * r * 0.52 + 3, r * 1.27);
}
for (const f of [0.27, 0.65, 0.86, 0.95, 1]) {
ring(N, 6, 0, 0, r * f);
ring(f === 1 ? GOLD : "#b58682", 2.2, 0, 0, r * f);
}
for (let i = 0; i < count; i++) {
const a = i * TAU / count;
const b = a + TAU / count;
const ax = cos(a) * r;
const ay = sin(a) * r;
line("#769aa4", 2, 0, 0, ax, ay);
line(K, 1.5, ax * 0.65, ay * 0.65, cos(b) * r * 0.95, sin(b) * r * 0.95);
line(Y, 1.4, ax * 0.95, ay * 0.95, cos(b) * r * 0.65, sin(b) * r * 0.65);
line(S, 1.5, ax * 0.86, ay * 0.86, cos(b) * r, sin(b) * r);
for (let j = 1; j <= 5; j++) {
const u = j / 6;
ellipse(j % 2 ? Y : C, ax * u, ay * u, 1.6);
}
ellipse(C, ax, ay, 3.7);
line(K, 2.7, ax, ay, ax, ay + 13);
at(ax, ay + 14, 1, () => {
poly(K, -15, -1, 15, -1, 11, 16, -11, 16);
poly([R, B, Y, G][i % 4], -13, 0, 13, 0, 9, 13, -9, 13);
rect(C, -14, 0, 28, 2.3);
line(K, 1.5, -11, -2, -7, -10, 7, -10, 11, -2);
if (i % 3) {
ellipse(K, -4, -4, 3.4);
ellipse(K, 4, -4, 3.4);
}
});
}
for (let i = 0; i < 120; i++) {
const a = i * TAU / 120;
ellipse(i % 3 === 0 ? C : GOLD, cos(a) * r * 0.95, sin(a) * r * 0.95, 1.8);
}
ellipse(N, 0, 0, 33);
ring(Y, 4, 0, 0, 31);
star(0, 0, 26, S, 8, 0.54);
ellipse(GOLD, 0, 0, 12);
fleur(0, 0, 0.34, N);
});
motion.push(t => {
for (let i = 0; i < 24; i++) {
const a = i * TAU / 24;
const power = 0.5 + 0.5 * sin(t * 3 - i * 0.78);
const xx = x + cos(a) * r * 0.95;
const yy = y + sin(a) * r * 0.95;
glow(xx, yy, 13, GOLD, power * 0.6);
alpha(power, () => ellipse(LIGHT, xx, yy, 2.6));
}
});
}
function tent(x, y, z, color) {
at(x, y, z, () => {
rect(K, -91, -9, 182, 84);
rect("#ae7544", -84, -5, 168, 67);
for (let i = -3; i <= 3; i++) {
rect(i % 2 ? Y : S, i * 23 - 9, 2, 18, 46);
rect(N, i * 23 - 5, 11, 10, 21);
}
for (let i = 0; i < 10; i++) {
const a = -111 + i * 22.2;
const b = a + 22.2;
const f = i % 2 ? C : color;
poly(f, 0, -112, a, -13, b, -13);
path(f, `M${a} -14H${b}V-5Q${a + 11} 12 ${a} -5Z`);
}
line(K, 2, 0, -112, 0, -153);
poly(color, 0, -153, 40, -143, 0, -134);
for (let i = 0; i <= 15; i++) {
ellipse(GOLD, -105 + i * 14, -12, 2.5);
}
rect(N, -95, 49, 190, 10);
rect(Y, -95, 49, 190, 2);
});
}
function gondola(x, y, z, color) {
at(x, y, z, () => {
line(K, 3, -7, 0, 7, 0, 2, 9, 2, 23);
ellipse(K, -6, 0, 4);
ellipse(K, 6, 0, 4);
path(K, "M-26 26L-16 18H16L26 26L30 55L20 69H-20L-30 55Z");
path(color, "M-23 28L-15 22H15L23 28L26 53L18 65H-18L-26 53Z");
poly("#a6c2b0", -19, 30, -2, 30, -2, 49, -22, 49);
poly(Y, 2, 30, 19, 30, 22, 49, 2, 49);
rect(C, -25, 52, 50, 3);
ellipse(K, -10, 41, 4);
ellipse(K, 11, 42, 4);
rect(K, -15, 45, 10, 4);
rect(K, 6, 46, 10, 3);
});
}
function drawFair() {
firework(174, 344 + TOP * 0.17, 110, GOLD, 0);
firework(-269, 313 + TOP * 0.2, 76, S, 2);
firework(305, 481, 77, "#84c9be", 3.6);
if (X > 535) {
firework(-552, 415, 116, GOLD, 1.6);
firework(605, 340, 133, S, 4);
}
skyline(702, "#3d4263", 0.91, true);
rect(grad(696, BOT, [[0, "#925b5a"], [0.47, "#654459"], [1, N]]),
L, 696, W, BOT - 696);
wheel(-75, 526, 209);
for (let x = L - 30; x < X + 120; x += 155) {
tent(x, 727 + rnd(-18, 18), rnd(0.69, 0.94), pick([R, B, G, V]));
}
tent(212, 719, 1.08, R);
tent(-302, 746, 1.09, B);
at(150, 726, 1, () => {
rect(N, -101, -83, 202, 47);
rect(Y, -98, -80, 196, 41);
rect(R, -94, -76, 188, 33);
letters("MIDWAY", 0, -71, 157, 22, C, 1.4);
for (let x = -90; x <= 91; x += 12) {
ellipse(LIGHT, x, -80, 2);
ellipse(LIGHT, x, -39, 2);
}
});
const cable = x => 313 + TOP * 0.15 + x * 0.19 + 58 * (1 - (x / max(500, X)) ** 2);
c.beginPath();
for (let xx = L - 10; xx <= X + 15; xx += 10) {
if (xx === L - 10) c.moveTo(xx, cable(xx));
else c.lineTo(xx, cable(xx));
}
c.strokeStyle = K;
c.lineWidth = 3.3;
c.stroke();
for (let xx = -Math.ceil(X / 190) * 190 + 64; xx < X + 60; xx += 190) {
gondola(xx, cable(xx), 0.77 + (xx - L) / W * 0.28, pick([R, Y, B, G]));
}
crowd(822, 0.94, [T, N, "#382d48"]);
poly("#96585c", -62, 785, 62, 785, 255, BOT, -255, BOT);
for (let i = 0; i < 120; i++) {
const yy = rnd(810, BOT);
const xx = rnd(-1, 1) * (yy - 740) * 0.8;
line(pick([Y, S, V, N]), 1.6, xx, yy, xx + rnd(2, 10), yy - 2);
}
for (const side of [-1, 1]) {
lamp(side * 275, 843, 1.07, true);
crowd(903, 1.66, [K, N, T], side < 0 ? L : 115, side < 0 ? -115 : X);
crowd(BOT + 2, 2.5, K, side < 0 ? L : 199, side < 0 ? -193 : X);
}
walkingMan(-59, 939, 0.87, N, true);
at(42, 922, 0.91, () => {
ellipse(K, 0, -130, 13, 16);
path(K, "M-14 -114L12 -114L24 -55H-24Z");
line(K, 8, -9, -60, -8, -5);
line(K, 8, 9, -60, 17, -6);
line(K, 6, 9, -106, 27, -86, 35, -104);
line(K, 1.4, 35, -104, 49, -179);
ellipse(R, 49, -196, 17, 21);
ellipse(S, 43, -204, 4, 7);
poly(R, 49, -176, 45, -170, 53, -170);
});
}
function musician(x, y, z, kind, color, facing) {
const f = facing || 1;
at(x, y, f * z, () => {
path(color, "M-18 -87L4 -88L-4 -42L-28 -5H-42L-23 -48Z");
path(color, "M-1 -84L17 -84L20 -43L42 -13L30 -4L4 -34L-9 -54Z");
path(color, "M-41 -10H-22L-17 -3L-45 1ZM27 -9L40 -16L56 -4L53 0H31Z");
path(color, "M-13 -146L12 -144L27 -116L21 -76L-23 -76L-30 -117Z");
ellipse(color, 1, -159, 17, 20);
poly(color, 12, -164, 25, -153, 13, -151);
rect(color, -15, -182, 33, 17);
ellipse(color, 1, -167, 29, 5);
line(kind === "funeral" ? C : Y, 2.1, -14, -170, 17, -170);
path(color, "M-6 -182Q-23 -205 -6 -218Q7 -211 1 -181Q11 -205 20 -199Q23 -189 8 -180Z");
line(kind === "funeral" ? MINT : Y, 2.5, -14, -137, 13, -91);
rect(kind === "funeral" ? MINT : Y, -17, -90, 35, 3);
if (kind === "tuba") {
path(null,
"M18 -151Q7 -151 9 -131L11 -102Q10 -76 -12 -82Q-50 -88 -46 -126L-41 -159Q-39 -171 -26 -180",
GOLD, 12);
path(null,
"M-26 -176Q-44 -139 -29 -106Q-14 -86 4 -106L4 -130",
"#a77532", 5);
path(GOLD, "M-30 -171Q-39 -200 -55 -219L-5 -238Q-13 -212 -16 -179Z");
ellipse("#a2682b", -31, -229, 32, 12, -0.33);
ring(C, 3, -31, -229, 32, 12);
ellipse("#70452d", -31, -229, 19, 7, -0.33);
for (let j = 0; j < 3; j++) {
line(Y, 3, -17 + j * 7, -143, -17 + j * 7, -115);
ellipse(C, -17 + j * 7, -145, 2.8);
}
line(color, 12, -20, -129, -32, -111, -8, -124);
ellipse(color, -6, -123, 7);
} else if (kind === "drum") {
line(color, 12, -18, -125, -34, -94, -20, -84);
line(color, 12, 19, -125, 31, -99, 17, -88);
path(R, "M-39 -101H39V-61Q0 -49 -39 -61Z");
ellipse(C, 0, -101, 39, 9);
ellipse("#98573b", 0, -102, 32, 6);
for (let j = -36; j < 34; j += 13) {
line(Y, 2, j, -96, j + 7, -61, j + 13, -96);
}
line(K, 4, -39, -60, 39, -60);
line(Y, 3, -18, -91, 16, -120);
line(Y, 3, 18, -91, -17, -118);
} else {
const brass = kind === "funeral" ? "#aba476" : GOLD;
line(color, 12, -15, -129, 4, -113, 38, -145);
line(color, 12, 15, -128, 32, -116, 57, -142);
line(brass, 5, 15, -151, 80, -156);
line(brass, 3, 24, -145, 76, -150);
path(brass, "M68 -153Q85 -157 96 -174L100 -139Q86 -151 68 -148Z");
ellipse("#7d4b30", 98, -157, 6, 19, -0.1);
line(C, 1.4, 17, -153, 81, -158);
for (let j = 0; j < 3; j++) {
line(brass, 3, 36 + j * 7, -161, 36 + j * 7, -142);
}
if (kind === "trombone" || kind === "funeral") {
path(null, "M30 -143L111 -149Q125 -149 123 -140Q122 -133 112 -133L40 -130", brass, 3.4);
}
}
}, 0, z);
}
function carnivalFloat(x, y, z) {
at(x, y, z, () => {
for (let i = 0; i < 17; i++) {
const a = (i / 16) * PI - PI;
const xx = 139 * cos(a);
const yy = -195 + 139 * sin(a);
at(xx, yy, 1, () => {
path(i % 2 ? G : V,
"M0 18Q-22 -21 0 -56Q22 -21 0 18Z");
line(Y, 2, 0, 10, 0, -46);
ellipse(i % 2 ? S : Y, 0, -32, 7, 12);
}, a + PI / 2);
}
star(0, -202, 144, Y, 18, 0.74);
ellipse(R, 0, -202, 107);
ellipse("#d98a38", 0, -202, 98);
ellipse(GOLD, -5, -207, 91);
path(V, "M-82 -243Q-48 -266 -7 -236L0 -217L9 -236Q51 -266 82 -243L66 -202L18 -202L0 -214L-17 -202L-67 -202Z");
path(C, "M-64 -232Q-42 -246 -17 -224Q-45 -212 -64 -232ZM19 -224Q44 -246 65 -232Q45 -211 19 -224Z");
ellipse(K, -39, -229, 7, 10);
ellipse(K, 40, -229, 7, 10);
path(RUST, "M-3 -221L-17 -187L5 -182L18 -189L3 -193Z");
ellipse(R, -62, -190, 13, 9);
ellipse(R, 62, -190, 13, 9);
path(R, "M-57 -177Q0 -151 58 -177Q4 -102 -57 -177Z");
path(C, "M-48 -171Q0 -154 48 -171Q2 -139 -48 -171Z");
path(G, "M-67 -279L-100 -354L-35 -321L0 -386L35 -321L100 -354L67 -279Z");
path(null, "M-67 -279L-100 -354L-35 -321L0 -386L35 -321L100 -354L67 -279Z", Y, 7);
for (const q of [[-100, -354], [0, -386], [100, -354]]) {
ellipse(Y, q[0], q[1], 11);
ellipse(C, q[0] - 3, q[1] - 3, 3);
}
rect(V, -173, -112, 346, 97);
rect(Y, -179, -122, 358, 17);
rect(G, -184, -42, 368, 29);
for (let i = -3; i <= 3; i++) {
const xx = i * 49;
path(i % 2 ? R : G, `M${xx - 24} -104H${xx + 24}Q${xx} -32 ${xx - 24} -104Z`);
fleur(xx, -75, 0.52, GOLD);
}
for (let xx = -172; xx <= 172; xx += 13) {
ellipse(C, xx, -115, 3);
ellipse(Y, xx, -27, 3);
}
rect(K, -172, -15, 344, 18);
ellipse(K, -111, 4, 24);
ellipse(K, 111, 4, 24);
});
}
function confetti(count) {
const colors = [C, Y, S, G, B, V, R];
for (let i = 0; i < count; i++) {
const x = rnd(L, X);
const y = rnd(230 + TOP * 0.34, 862);
at(x, y, rnd(0.3, 1.08), () => {
const col = pick(colors);
if (i % 12 === 0) {
path(null, "M-3 -11Q8 -5 0 0Q-7 6 3 11", col, 2.3);
} else rect(col, -2, -5, 4.2, 10);
}, rnd(0, PI));
}
const flying = [];
for (let i = 0; i < 43; i++) {
flying.push([rnd(L, X), rnd(285, 795), rnd(0, TAU), pick(colors)]);
}
motion.push(t => {
for (const q of flying) {
const a = q[2] + t;
at(q[0] + sin(a) * 15, q[1] + cos(a) * 19, 1,
() => rect(q[3], -1.8, -4, 3.6, 8), a * 2);
}
});
}
function drawParade() {
skyline(696, "#67506a", 1.15, true);
rect(grad(680, BOT, [[0, "#ab664e"], [1, "#38304d"]]),
L, 680, W, BOT - 680);
for (let xx = L - 50; xx < X + 90; xx += 163) {
lamp(xx, 716, rnd(0.8, 1.16), true);
}
for (let j = 0; j < 2; j++) {
const y1 = 316 + TOP * 0.22 + j * 69;
const span = W * 0.53;
const sag = 115 - j * 38;
const points = [];
for (let x = L - 10; x <= X + 20; x += 23) {
const yy = y1 + sag * (1 - (x / span) ** 2);
points.push(x, yy);
poly(pick([Y, R, G, V]), x - 8, yy, x + 8, yy, x + 1, yy + 22);
ellipse(C, x, yy, 2.4);
}
line(N, 1.8, ...points);
}
crowd(746, 1.05, [N, T, "#473c5a"]);
carnivalFloat(133, 726, 1.01);
confetti(360 * W / 1000);
for (let i = 0; i < 145; i++) {
const xx = rnd(L, X);
const yy = rnd(762, BOT);
at(xx, yy, 1, () => rect(pick([Y, G, S, R, C]), -3, -1.5, 8, 3), rnd(-1, 1));
}
musician(-236, 844, 1.23, "tuba", K);
musician(-80, 862, 1.13, "trumpet", INK);
musician(57, 887, 1.23, "drum", K);
musician(202, 850, 1.08, "trombone", INK);
if (X > 480) {
musician(-423, 867, 1.17, "drum", K);
musician(395, 848, 1.08, "tuba", K);
}
crowd(BOT + 20, 1.52, K);
for (const side of [-1, 1]) {
lamp(side * 310, 893, 1.41, true);
}
}
function rainLayer(count, color, length, opacity) {
const drops = [];
for (let i = 0; i < count * W / 1000; i++) {
drops.push([rnd(L - 50, X + 50), rnd(0, 1), rnd(0.45, 1.38), rnd(0, 1)]);
}
motion.push(t => {
alpha(opacity, () => {
c.beginPath();
for (const q of drops) {
const f = (q[1] + t / TAU) % 1;
const yy = TOP - 50 + f * (H + 100);
const xx = q[0] - f * 65;
const h = length * q[2];
c.moveTo(xx, yy);
c.lineTo(xx - h * 0.23, yy + h);
}
c.strokeStyle = color;
c.lineWidth = 1.15;
c.stroke();
});
});
}
function wetStreet() {
rect(grad(600, BOT, [[0, "#345772"], [0.46, "#183e58"], [1, "#081f36"]]),
L, 600, W, BOT - 600);
for (const side of [-1, 1]) {
poly("#243b4a", side * 58, 603, side * 105, 603,
side * 538, BOT, side * 383, BOT);
line("#779398", 2.4, side * 71, 604, side * 446, BOT);
line(B, 1.7, side * 74, 604, side * 453, BOT);
for (let i = 0; i < 7; i++) {
const xx = side * (88 + i * 62);
const z = 0.26 + i * 0.14;
lamp(xx, 615 + i * 37, z, true);
}
}
for (let i = 0; i < 9; i++) {
const yy = 619 + i * i * 6;
const f = (yy - 590) / 360;
for (const side of [-1, 1]) {
const x = side * (10 + (yy - 600) * 0.19);
poly("#b6a76a", x - 2 * f, yy, x + 2 * f, yy,
x + side * 8 * f + 4 * f, yy + 42 * f,
x + side * 8 * f - 4 * f, yy + 42 * f);
}
}
ripples(611, BOT, [B, "#547b88", N, V], 1050 * W / 1000);
for (const side of [-1, 1]) {
ripples(632, BOT, side < 0 ? [R, S, V] : [B, "#80c7dc", V],
176, side * 155, 70);
ripples(637, BOT, [Y, C], 83, side * 275, 60);
}
}
function cityWalls() {
for (const side of [-1, 1]) {
let d = 66;
while (d < X + 80) {
const w = rnd(46, 112);
const h = rnd(157, 355) * (0.43 + d / 290);
const base = 601 + d * 0.39;
const x = side < 0 ? -d - w : d;
const col = pick([K, "#122d45", "#21354b", "#172b3e"]);
rect(col, x, base - h, w, h);
rect(T, x, base - h, w, 7);
rect(N, x + 7, base - h - 14, w * 0.41, 15);
for (let xx = x + 10; xx < x + w - 9; xx += 19) {
for (let yy = base - h + 19; yy < base - 19; yy += 33) {
rect("#091c31", xx, yy, 11, 21);
if (rand() < 0.35) {
alpha(rnd(0.42, 0.91), () =>
rect(pick([Y, B, MINT, S]), xx + 1, yy + 1, 9, 17));
}
line(N, 1.2, xx, yy + 10, xx + 10, yy + 10);
}
}
line(K, 9, side * d, base - h, side * d, base);
d += w;
}
}
}
function coupe(x, y, z) {
at(x, y, z, () => {
ellipse("#061926", 1, 2, 163, 18);
for (let i = 0; i < 50; i++) {
const xx = rnd(-175, 157);
const yy = rnd(-3, 24);
alpha(rnd(0.15, 0.5), () =>
line(pick([MINT, C, B]), rnd(0.6, 2.4), xx, yy,
xx + rnd(6, 37), yy - rnd(0, 8)));
}
ellipse(K, -101, -11, 25, 30);
ellipse(K, 108, -14, 27, 32);
ellipse("#526174", 111, -13, 14, 21);
ellipse("#8d9a9b", 113, -13, 8, 14);
path("#94a4a0",
"M-148 -58L-119 -85L-71 -94L-29 -141L62 -140L129 -89L155 -64L153 -26L128 -13Q122 -54 102 -50Q82 -51 79 -13L-124 -9L-149 -25Z");
path(C,
"M-147 -61L-117 -82L-69 -92L-26 -138L62 -136L121 -87L141 -64L112 -58L-130 -45Z");
poly(N, -59, -92, -23, -131, 51, -129, 87, -91);
poly("#496e80", -48, -95, -17, -126, 41, -125, 74, -94);
poly("#89a9aa", -14, -125, 3, -125, 22, -94, 9, -94);
poly(T, 62, -127, 115, -86, 96, -89);
line(C, 3.5, 52, -132, 91, -90);
line(N, 2, -64, -90, 95, -86);
line(N, 2, -123, -77, 87, -74, 120, -84);
poly("#e3dfc4", -148, -59, 79, -63, 113, -51, 91, -18, -133, -15);
poly("#6e9197", 79, -63, 150, -67, 154, -32, 128, -19, 124, -43, 103, -52);
rect(K, -140, -57, 211, 28);
for (const xx of [-133, 21]) {
rect("#9e2927", xx, -53, 42, 19);
rect("#ef5543", xx + 2, -51, 38, 14);
rect(S, xx + 3, -50, 36, 3.5);
for (let i = 1; i < 4; i++) rect(RUST, xx + 10 * i, -53, 2, 19);
glow(xx + 21, -44, 39, "#f34336", 0.48);
}
rect(N, -75, -54, 82, 23);
rect("#d2ccaa", -57, -50, 49, 17);
letters("84", -33, -47, 20, 10, N, 1);
rect("#546978", -143, -27, 217, 9);
rect(C, -145, -27, 220, 3);
line(C, 3, 76, -25, 94, -29);
line("#8d9999", 4, -87, -13, -68, -12);
ellipse(K, -77, -10, 10, 5);
rect(K, 122, -91, 19, 8);
line("#d9dfc7", 2, 129, -80, 148, -65);
}, -0.105);
}
function cruiser(x, y, z, side) {
at(x, y, side * z, () => {
path(K, "M-147 6V-91L-110 -113L-69 -171H67L108 -117L149 -94V8Z");
path("#37495b", "M-132 -94L-101 -111L-65 -165H62L101 -111L133 -94Z");
poly("#203c55", -91, -115, -60, -158, 55, -158, 90, -115);
poly("#527683", -51, -157, -29, -157, -53, -115, -77, -115);
rect("#0d2637", -135, -99, 270, 88);
rect("#61737a", -130, -99, 260, 8);
rect(K, -135, -81, 270, 47);
for (const dx of [-111, 74]) {
rect("#d43d36", dx, -72, 40, 20);
rect(S, dx + 3, -70, 34, 5);
line(RUST, 2, dx + 20, -72, dx + 20, -52);
}
rect("#a5aaa0", -135, -34, 270, 10);
rect(N, -130, -26, 260, 20);
rect(K, -79, -179, 158, 11);
rect("#9fa9a7", -68, -198, 136, 21);
rect("#ef4039", -65, -197, 57, 18);
rect("#238ae1", 8, -197, 57, 18);
rect(C, -5, -197, 10, 18);
for (let i = -61; i < 62; i += 8) {
rect("rgba(255,255,255,.22)", i, -196, 2, 16);
}
c.save(); c.scale(side, 1);
letters("POLICE", 0, -82, 111, 21, C, 1.9);
c.restore();
line(K, 2.5, 113, -105, 147, -249);
}, 0, z);
motion.push(t => {
const pulse = 0.5 + 0.5 * sin(t * 4 + side);
const yy = y - 188 * z;
for (const f of [-1, 1]) {
const xx = x + side * f * 36 * z;
const color = f < 0 ? "#ff433e" : "#399dff";
const strength = f < 0 ? pulse : 1 - pulse;
glow(xx, yy, 142 * z, color, 0.17 + strength * 0.5);
glow(xx, yy, 49 * z, color, 0.3 + strength * 0.5);
alpha(0.16 + strength * 0.53, () =>
rect(LIGHT, xx - 23 * z, yy - 4 * z, 46 * z, 5 * z));
}
});
}
function drawHeat() {
skyline(613, "#293f59", 1.1, true);
const cones = [
[-163, 590, 155, 231 + TOP * 0.6, 115],
[146, 581, -212, 220 + TOP * 0.7, 89],
[71, 596, 76, 224 + TOP * 0.6, 65]
];
for (const q of cones) {
const g = grad(q[3], q[1], [[0, "#b9dac000"], [1, "#dfe9c5a6"]]);
poly(g, q[0] - 5, q[1], q[2] - q[4], q[3],
q[2] + q[4], q[3], q[0] + 5, q[1]);
}
cityWalls();
wetStreet();
for (const side of [-1, 1]) {
line(K, 5, side * 262, 685, side * 262, 337);
line(K, 3, side * 221, 350, side * 309, 350);
path(null, `M${side * 263} 352Q${side * 130} 414 0 390`, K, 1.8);
}
neonSign(-231, 373, "OPEN", "#f06758", 0.82);
neonSign(225, 400, "INN", "#79c6db", 0.84);
at(0, 581, 1, () => {
line(K, 3, -109, -73, 105, -73);
for (const xx of [-51, 36]) {
rect(K, xx, -76, 22, 53);
for (let i = 0; i < 3; i++) {
ellipse(i === 0 ? "#ed493a" : "#303e40", xx + 11, -65 + i * 16, 6);
}
glow(xx + 11, -65, 26, R, 0.55);
}
});
for (const side of [-1, 1]) {
for (let i = 0; i < 19; i++) {
const xx = 50 * side + rnd(-20, 24);
const yy = 643 + i * 12;
alpha(0.37, () =>
line(pick([R, S, Y]), rnd(0.6, 2.3), xx - 7, yy, xx + 14, yy));
}
}
path(null, "M-125 715Q-215 781 -126 866Q-92 904 -149 990", "#0a2333", 13);
path(null, "M50 711Q-40 810 53 853Q91 889 32 987", "#0a2333", 11);
path(null, "M-119 719Q-203 780 -120 861", "#548493", 1.9);
coupe(0, 768, 0.99);
cruiser(-283, 1055, 1.19, 1);
cruiser(284, 1058, 1.17, -1);
if (X > 545) {
cruiser(-575, 1070, 1.32, 1);
cruiser(574, 1070, 1.32, -1);
}
rainLayer(530, "#b9d3d5", 22, 0.22);
motion.push(t => {
glow(-65, 735, 95, "#f1463d", 0.11 + 0.04 * sin(t * 2));
glow(33, 738, 80, "#f1463d", 0.11 + 0.04 * sin(t * 2));
});
}
function tomb(x, y, z, style, color) {
at(x, y, z, () => {
const stone = color || "#a8b5a4";
rect("#3b5558", -57, -6, 114, 9);
rect(stone, -51, -15, 102, 10);
rect("#536968", -48, -122, 96, 107);
rect(stone, -45, -119, 90, 100);
rect("#627c79", -32, -110, 64, 88);
rect("#b3bdab", -27, -104, 54, 76);
rect("#708987", -23, -100, 46, 68);
rect("#a6b4a2", -20, -97, 40, 62);
if (style === 0) {
poly(stone, -57, -121, 0, -169, 57, -121);
poly("#54706f", -40, -127, 0, -158, 40, -127);
ellipse("#b7beaa", 0, -139, 7);
} else if (style === 1) {
path(stone, "M-51 -121Q-46 -165 0 -166Q46 -165 51 -121Z");
path("#587171", "M-39 -127Q-33 -156 0 -156Q33 -156 39 -127Z");
} else {
rect(stone, -37, -145, 74, 25);
rect("#7e9490", -32, -141, 64, 13);
rect(stone, -43, -150, 86, 7);
}
rect("#bcc4af", -55, -125, 110, 6);
rect(stone, -46, -117, 9, 96);
rect(stone, 37, -117, 9, 96);
rect("#536966", -48, -22, 96, 5);
const crossY = style === 2 ? -149 : -164;
rect(stone, -4, crossY - 39, 8, 43);
rect(stone, -15, crossY - 28, 30, 7);
rect("#54716e", 3, crossY - 38, 2, 37);
rect("#617975", -2, -86, 4, 21);
rect("#617975", -8, -81, 16, 4);
for (let i = 0; i < 4; i++) {
rect("#778d83", -12 + i % 2 * 3, -56 + i * 4, 24 - i % 2 * 6, 1.2);
}
for (let i = 0; i < 17; i++) {
alpha(0.16, () => ellipse(G, rnd(-44, 44), rnd(-119, -23), rnd(0.4, 2), rnd(1, 4)));
}
});
}
function umbrella(x, y, z, color, trim, angle) {
at(x, y, z, () => {
line(K, 3.4, 0, -10, 0, 95);
path(null, "M0 92Q0 108 -9 107Q-16 107 -15 99", K, 3.6);
path(color,
"M-84 9Q-70 -44 -5 -48L0 -56L5 -48Q70 -44 84 9Q65 -2 49 11Q33 0 16 12Q0 1 -16 12Q-33 0 -49 11Q-65 -2 -84 9Z");
path(null, "M-84 9Q-70 -44 -5 -48L0 -56L5 -48Q70 -44 84 9", trim, 2.6);
path(null, "M-49 10Q-46 -30 0 -48Q46 -30 49 10M-16 10Q-14 -32 0 -48Q14 -32 16 10", trim, 1.25);
path(null, "M-84 9Q-65 -2 -49 11Q-33 0 -16 12Q0 1 16 12Q33 0 49 11Q65 -2 84 9",
trim, 1.7);
ellipse(trim, 0, -54, 2.6);
}, angle || 0);
}
function mourner(x, y, z, parasol, coat) {
at(x, y, z, () => {
const col = coat || K;
line(col, 12, -9, -55, -18, -4);
line(col, 12, 9, -55, 15, -4);
line(col, 7, -20, -4, -7, -4);
line(col, 7, 14, -4, 25, -4);
path(col,
"M-11 -139Q-23 -131 -22 -113L-32 -47Q0 -37 30 -47L19 -112Q20 -132 11 -139Z");
ellipse(col, 0, -152, 15, 18);
ellipse(col, 0, -161, 25, 5);
rect(col, -14, -177, 27, 16);
line("#75918c", 2, -12, -164, 13, -164);
line(col, 11, 13, -124, 28, -102, 34, -122);
if (parasol) umbrella(36, -201, 0.93, col, "#648780", -0.11);
});
}
function drawWake() {
for (let i = 0; i < 25; i++) {
cypress(rnd(L, X), 676, rnd(0.37, 0.84),
pick(["#385e5c", "#4b6c68", "#597671"]), false);
}
rect(grad(646, BOT, [[0, "#87968a"], [0.4, "#476663"], [1, "#142e35"]]),
L, 646, W, BOT - 646);
for (let x = L - 60; x < X + 60; x += rnd(50, 80)) {
tomb(x, 663 + rnd(-16, 11), rnd(0.49, 0.76), floor(rnd(0, 3)), "#8fa59b");
}
for (const side of [-1, 1]) {
for (let i = 0; i < 5; i++) {
const z = 0.72 + i * 0.19;
tomb(side * (156 + i * 112), 699 + i * 29, z, i % 3,
i % 2 ? "#a6b4a2" : "#9aaea4");
}
}
poly("#617e77", -69, 647, 69, 647, 365, BOT, -365, BOT);
ripples(670, BOT, ["#aab4a0", T, "#476b6d", MINT], 735 * W / 1000);
for (let i = 0; i < 68; i++) {
const x = rnd(L, X);
const y = rnd(697, BOT);
alpha(rnd(0.17, 0.45), () => ring("#b0bda9", 1, x, y, rnd(3, 13), rnd(1, 3)));
}
for (const side of [-1, 1]) {
cypress(side * 335, 758, 1.38, "#183c38", true);
if (X > 530) cypress(side * 580, 811, 1.56, INK, true);
}
for (let i = 0; i < 10; i++) {
const xx = -225 + i * 51;
mourner(xx, 743 + rnd(-10, 20), rnd(0.61, 0.8), false, "#1c3c43");
}
for (let i = 0; i < 7; i++) {
umbrella(-260 + i * 88, 573 + rnd(-24, 24), rnd(0.59, 0.87),
pick([N, T, "#233f4a"]), "#78918c", rnd(-0.22, 0.22));
}
at(-12, 734, 1, () => {
poly("#473b31", -123, -62, -93, -88, 85, -88, 127, -59,
108, -27, -106, -27);
poly("#77543b", -123, -62, -93, -82, 85, -82, 126, -59);
rect("#604330", -110, -57, 220, 27);
line("#b49a63", 3.4, -112, -59, 113, -59);
line("#b49a63", 2.6, -103, -31, 105, -31);
for (const x of [-73, 0, 73]) {
rect("#c0a167", x - 12, -49, 24, 6);
rect("#493a2d", x - 8, -47, 16, 2);
}
for (let i = 0; i < 33; i++) {
const xx = rnd(-53, 61);
const yy = -87 + rnd(-11, 5);
ellipse(pick([C, "#c4bda6", MINT, G]), xx, yy, rnd(3, 8), rnd(2, 5));
}
});
mourner(-147, 819, 1.04, false, K);
mourner(134, 824, 1.05, false, K);
musician(-225, 898, 1.07, "funeral", INK);
musician(-67, 908, 1.04, "tuba", K);
musician(97, 921, 0.99, "drum", K);
mourner(218, 925, 1.18, true, INK);
umbrella(-236, 575, 1.05, N, "#8aa09a", -0.18);
if (X > 460) {
mourner(-425, 926, 1.22, true, INK);
mourner(420, 935, 1.29, true, K);
}
for (const side of [-1, 1]) {
for (let x = 297; x < X + 38; x += 43) {
reeds(side * x, BOT + 12, rnd(0.91, 1.52), INK);
}
}
rainLayer(710, "#d3decc", 19, 0.28);
}
// Shared printed-light, smoke and architectural details.
function ngLamp(x, y, z, wireTop, shade) {
line(INK, 5 * z, x, wireTop, x, y - 21 * z);
at(x, y, z, () => {
rect(K, -10, -30, 20, 23);
rect(Y, -7, -24, 14, 5);
path(INK, "M-15 -13Q-41 -10 -54 17L-65 24L-64 31H64L65 24L54 17Q41 -10 15 -13Z");
path(shade, "M-13 -9Q-40 -5 -51 20H51Q39 -5 13 -9Z");
path(MINT, "M-13 -8Q-34 -2 -42 15L-30 15Q-27 -1 -13 -8Z");
ellipse(Y, 0, 26, 60, 9);
ellipse(LIGHT, 0, 25, 48, 6);
ellipse(LIGHT, 0, 31, 10, 8);
line(INK, 4, -62, 21, 62, 21);
});
}
function ngSmoke(x, y, z, color, flip) {
at(x, y, z, () => {
c.scale(flip, 1);
alpha(0.17, () => {
path(color, "M0 0Q-31 -19 -12 -41Q7 -59 -4 -76Q-27 -102 -3 -126Q-21 -100 5 -80Q23 -62 1 -40Q-19 -22 0 0Z");
path(color, "M6 -28Q38 -46 25 -69Q16 -84 30 -100Q22 -83 34 -68Q47 -43 6 -28Z");
});
alpha(0.09, () => {
path(color, "M-9 -65Q-55 -91 -28 -123Q-8 -143 -32 -162Q0 -146 -15 -124Q-36 -99 -9 -65Z");
});
});
}
function ngWindow(x, y, w, h, frame, glass, lit) {
rect(INK, x - 5, y - 5, w + 10, h + 12);
rect(frame, x - 2, y - 2, w + 4, h + 4);
rect(glass, x + 3, y + 3, w - 6, h - 6);
if (lit) {
poly(GOLD, x + 3, y + 3, x + w * 0.7, y + 3,
x + w * 0.32, y + h - 3, x + 3, y + h - 3);
poly(Y, x + w * 0.7, y + 3, x + w - 3, y + 3,
x + w - 3, y + h - 3, x + w * 0.83, y + h - 3);
} else {
alpha(0.28, () => {
poly(B, x + 3, y + 3, x + w - 3, y + 3,
x + 3, y + h * 0.72);
});
}
rect(frame, x + w / 2 - 2.5, y, 5, h);
rect(frame, x, y + h * 0.49, w, 5);
rect(INK, x - 7, y + h, w + 14, 7);
}
function ngTubeSign(x, y, w, h, text, tube, face) {
at(x, y, 1, () => {
glow(0, 0, w * 0.72, tube, 0.18);
rect(INK, -w / 2 - 5, -h / 2 - 5, w + 10, h + 10);
rect(face, -w / 2, -h / 2, w, h);
line(tube, 3.5, -w / 2 + 6, -h / 2 + 6, w / 2 - 6, -h / 2 + 6,
w / 2 - 6, h / 2 - 6, -w / 2 + 6, h / 2 - 6, -w / 2 + 6, -h / 2 + 6);
letters(text, 0, -h * 0.23, w - 25, h * 0.46, tube, 1.7, 0);
});
}
function ngWheel(x, y, r, whitewall) {
ellipse(INK, x, y, r, r);
ellipse(whitewall ? C : "#37546b", x, y, r * 0.78, r * 0.78);
ellipse(K, x, y, r * 0.61, r * 0.61);
ellipse("#526477", x, y, r * 0.46, r * 0.46);
ellipse(C, x - r * 0.08, y - r * 0.09, r * 0.31, r * 0.31);
ellipse(MINT, x + r * 0.04, y + r * 0.03, r * 0.19, r * 0.19);
}
function ngPoolMan(x, y, z, facing, jacket, hat) {
at(x, y, z, () => {
c.scale(facing, 1);
path(INK, "M-54 18L-52 -91Q-49 -111 -25 -120L-16 -122L-15 -143L12 -145L16 -121Q37 -114 44 -91L52 16Z");
path(jacket, "M-47 14L-45 -88Q-42 -108 -22 -113L-3 -94L12 -114L30 -105L36 -54L39 14Z");
path(INK, "M-19 -117L-10 -96L1 -78L-12 -85L-25 -108ZM14 -115L25 -104L10 -78L2 -94Z");
path("#37546b", "M-40 -91L-33 -97L-30 -43L-38 -5L-45 -6Z");

// Inward-facing profile with a hard rim of light.
path(K, "M-21 -146Q-27 -173 -8 -182Q15 -188 26 -169L22 -160L30 -150L24 -147L23 -137L13 -130L-4 -132L-14 -139Z");
path("#975f43", "M17 -170L23 -166L20 -159L29 -150L22 -149L21 -141L14 -136L9 -138L17 -148L13 -154Z");
path(INK, "M10 -161L22 -163L21 -158L13 -157Z");
line(Y, 2.8, 21, -146, 16, -145);
ellipse("#975f43", -8, -150, 5, 7);
if (hat) {
path(INK, "M-29 -173L-20 -193L12 -196L21 -178L36 -173L31 -168L-36 -169Z");
path("#526477", "M-21 -181L18 -184L20 -178L-24 -176Z");
} else {
path(INK, "M-23 -157Q-31 -180 -10 -187Q12 -193 24 -173L9 -176L2 -164Z");
}
path(INK, "M-45 -100L-55 -61L-41 -28L0 -18L6 -34L-27 -47L-27 -88Z");
path("#975f43", "M-4 -34L10 -33L20 -24L16 -17L-2 -19Z");
line(Y, 3.5, 23, -133, 30, -116, 39, -90);
});
}
function ngPoolBall(x, y, r, color, stripe, eight) {
ellipse(INK, x + 2, y + r * 0.7, r * 1.15, r * 0.61);
ellipse(INK, x, y, r + 1.5, r + 1.5);
ellipse(stripe ? C : color, x, y, r, r);
if (stripe) {
at(x, y, r / 10, () => {
path(color, "M-9 -4Q0 -8 9 -4L10 3Q0 7 -10 3Z");
});
}
alpha(0.25, () => {
ellipse(K, x + r * 0.24, y + r * 0.43, r * 0.67, r * 0.31);
});
if (eight) {
ellipse(C, x + 1, y, r * 0.49, r * 0.49);
ellipse(K, x + 1, y - 2, 2.3, 2.5);
ellipse(K, x + 1, y + 2.5, 2.8, 2.7);
}
ellipse(LIGHT, x - r * 0.34, y - r * 0.4, r * 0.24, r * 0.17);
}

function ngPelicanEmblem(x, y, z) {
at(x, y, z, () => {
glow(0, 0, 183, S, 0.23);
ellipse(INK, 0, 0, 110, 110);
ellipse(N, 0, 0, 103, 103);
ring(S, 6, 0, 0, 103, 103);
ring(RUST, 3, 0, 0, 94, 94);
for (let i = 0; i < 24; i++) {
const a = i * TAU / 24;
ellipse(i % 3 ? GOLD : LIGHT, 98 * cos(a), 98 * sin(a), 2.6, 2.6);
}
// Crescent, water and reeds behind the bird.
crescent(-48, -47, 0.62, GOLD, -0.45);
line(B, 5, -73, 51, -47, 51, -36, 47, -11, 51, 17, 51, 31, 47, 70, 51);
line(MINT, 4, -51, 62, -23, 62, -8, 58, 15, 62, 47, 62);
line(B, 4, -27, 72, 25, 72);

// Folded legs and the floating body.
path(null, "M-15 29L-8 45L10 45M18 26L25 40L38 40", Y, 5);
path(T, "M-77 9Q-53 16 -42 -5Q-18 -31 11 -17Q29 -10 32 10Q29 36 -1 36Q-47 41 -77 9Z", MINT, 5);
path(B, "M-65 8Q-33 -17 -8 -9Q11 -4 9 13Q-13 33 -44 19Z");
path(null, "M-61 9Q-36 -5 -14 -2Q-3 1 -7 9Q-26 20 -48 14M-46 20Q-28 26 -13 17", C, 4);

// S neck, pill-shaped bill and oversized pelican pouch.
path(C, "M-4 17Q19 8 8 -11Q-6 -31 1 -53Q7 -75 30 -74Q51 -72 50 -53L44 -43Q25 -43 24 -34Q22 -26 34 -7Q45 14 25 27Q7 35 -4 17Z", INK, 4);
path(MINT, "M8 17Q29 8 18 -9Q5 -29 12 -47Q15 -55 25 -59Q12 -36 28 -12Q43 13 22 22Z");
path(GOLD, "M35 -55L83 -48Q92 -46 85 -40L43 -35L32 -44Z", INK, 3.5);
path(S, "M35 -41Q44 -14 67 -13Q81 -15 87 -40L55 -38Z", RUST, 3.5);
path(null, "M39 -42Q54 -38 85 -42", LIGHT, 3.5);
ellipse(INK, 31, -59, 5, 5);
ellipse(LIGHT, 30, -60, 1.8, 1.8);
path(null, "M6 -61L13 -73L25 -78", C, 4);
});
}
function ngFinnedCar(x, y, z) {
at(x, y, z, () => {
ellipse(INK, -3, 3, 233, 17);
ngWheel(-139, -17, 29, true);
ngWheel(137, -17, 29, true);

// Long, low hardtop with a rear fin and a deep chrome sill.
path(INK, "M-218 -61L-225 -107L-181 -81L-106 -82L-62 -122Q-50 -129 -28 -129L53 -129Q72 -129 87 -113L119 -82L197 -73L221 -54L223 -22L174 -13Q173 -51 138 -51Q102 -51 101 -13L-102 -13Q-103 -52 -139 -52Q-174 -52 -175 -14L-217 -22Z");
path("#526477", "M-212 -63L-217 -95L-181 -76L-103 -77L-58 -118L62 -119L114 -77L193 -68L215 -52L216 -31L178 -23Q169 -56 138 -56Q106 -56 97 -22L-98 -22Q-104 -56 -139 -56Q-172 -56 -181 -22L-211 -28Z");
path(C, "M-109 -77L-65 -121Q-55 -127 -30 -127H52Q72 -126 84 -113L122 -77L109 -76L65 -108L-55 -108L-95 -76Z");
path(K, "M-91 -80L-54 -113H-11L-10 -80ZM-3 -113H56L94 -80H-3Z");
path("#27606a", "M-83 -82L-50 -108H-16V-82ZM4 -108H51L82 -82H4Z");
path(B, "M-42 -108L-21 -108L-43 -82L-64 -82ZM17 -108L35 -108L14 -82H5Z");
path(T, "M-210 -64L-177 -71L-97 -71L110 -70L190 -63L212 -49L-210 -47Z");
path(N, "M-208 -44L-177 -46Q-162 -61 -137 -58Q-109 -58 -97 -42L96 -42Q110 -59 138 -58Q161 -59 178 -43L211 -43L211 -31L179 -25Q166 -55 138 -54Q107 -54 99 -23L-99 -23Q-110 -54 -139 -54Q-167 -54 -180 -25L-208 -30Z");
line(C, 4.5, -214, -82, -181, -69, -82, -65, 102, -65, 192, -60);
line(MINT, 3.5, -97, -29, 96, -29);
line(INK, 3, -8, -75, -8, -31, 86, -31, 93, -68);
rect(C, 4, -62, 21, 4);
rect(C, -80, -62, 19, 4);
path(R, "M-217 -94L-203 -83L-201 -54L-215 -48Z");
path(S, "M-214 -84L-208 -79L-207 -58L-213 -56Z");
rect(C, -224, -40, 37, 10);
rect(C, 191, -38, 35, 10);
rect(INK, 195, -56, 24, 12);
ellipse(LIGHT, 201, -51, 6, 6);
ellipse(GOLD, 214, -51, 5, 5);
path(C, "M84 -83L92 -91L107 -89L112 -83L104 -79Z");
line(S, 3, -190, -73, -122, -73);
});
}
function ngSuitcase(x, y, z, angle) {
at(x, y, z, () => {
ellipse(INK, 5, 2, 69, 10);
path(null, "M-19 -66V-78Q-19 -86 -10 -86H11Q20 -86 20 -78V-66", INK, 10);
path(null, "M-17 -67V-78Q-17 -83 -9 -83H10Q17 -83 17 -78V-67", Y, 4);
path(INK, "M-59 -65Q-59 -72 -51 -72H51L65 -63V-7L54 0H-51Q-59 0 -59 -8Z");
path(RUST, "M-54 -64H49V-6H-54Z");
path("#975f43", "M-50 -60H45V-25H-50Z");
path("#b77d56", "M-52 -66L-42 -70H50L60 -64H49Z");
path("#853e36", "M51 -62L60 -59V-11L51 -7Z");
rect(INK, -54, -45, 104, 5);
for (const a of [-33, 28]) {
rect(K, a, -65, 10, 60);
rect(Y, a - 2, -48, 14, 14);
rect(INK, a + 2, -45, 6, 7);
rect(GOLD, a, -47, 10, 3);
}
rect(GOLD, -11, -47, 20, 12);
ellipse(INK, -1, -42, 2.5, 3);
line(Y, 3, -49, -59, -49, -52);
path(Y, "M-53 -17L-42 -6H-53ZM39 -6L49 -16V-6Z");
}, angle);
}

function ngGull(x, y, z, color, angle) {
at(x, y, z, () => {
path(color, "M-30 -8Q-14 -14 0 -2Q15 -19 33 -15Q12 -10 3 5L-2 6Q-12 -5 -30 -8Z");
}, angle);
}
function ngRacingCoupe(x, y, z) {
at(x, y, z, () => {
// Ground contact and long cast shadow.
poly(INK, -182, 3, -92, -28, 161, -83, 204, -53,
123, -5, -96, 45, -315, 79, -331, 57);
ellipse(K, -20, 0, 177, 23, -0.13);

// Far tyre and the two visible wheels.
ellipse(INK, -150, -8, 22, 33, -0.12);
ellipse(INK, 147, -48, 21, 31, -0.08);
ellipse("#526477", 148, -47, 13, 20, -0.08);
ellipse(C, 149, -48, 8, 13, -0.08);
ellipse(INK, 40, -8, 27, 38, -0.06);
ellipse("#526477", 43, -8, 17, 27, -0.06);
ellipse(C, 45, -9, 12, 19, -0.06);
ellipse(N, 45, -9, 6, 11, -0.06);

// Squared rear deck and strongly foreshortened passenger side.
path(INK, "M-176 -80L-130 -106L-85 -153L4 -172L72 -163L126 -119L175 -107L190 -91L189 -57L170 -43Q167 -80 147 -80Q126 -80 122 -38L70 -12Q64 -53 40 -52Q11 -51 8 -4L-13 8L-156 4L-182 -11Z");
path(C, "M-169 -78L-126 -101L-81 -148L6 -166L69 -158L122 -114L172 -102L184 -88L182 -62L173 -55Q170 -86 147 -86Q122 -86 117 -43L75 -24Q68 -58 40 -58Q9 -58 2 -10L-15 1L-152 -3L-175 -15Z");

// Roof, rear screen and louvres.
path(LIGHT, "M-83 -150L3 -169L70 -161L29 -149L-44 -140Z");
path(INK, "M-122 -103L-80 -148L25 -145L6 -99Z");
path("#27606a", "M-111 -106L-77 -142L16 -140L0 -105Z");
path(B, "M-81 -140L-55 -140L-88 -107L-108 -107Z");
line(MINT, 3, -95, -124, 5, -123);
line(MINT, 3, -102, -115, 2, -114);
path(N, "M35 -147L68 -155L116 -114L23 -93Z");
path("#37546b", "M42 -143L66 -149L104 -117L29 -100Z");
path(B, "M54 -145L64 -147L43 -104L31 -102Z");
line(INK, 5, 71, -147, 68, -108);

// Bright upper planes and cool shadow planes.
path(LIGHT, "M-164 -79L-123 -99L8 -96L22 -89L-17 -72Z");
path("#a8a69c", "M-17 -71L22 -89L122 -111L177 -99L180 -86L117 -71L72 -49L63 -58L11 -43L2 -15L-14 -7Z");
path(C, "M-9 -68L22 -83L125 -105L168 -98L112 -84L65 -65L25 -58Z");
path(V, "M75 -46L117 -64L113 -45L77 -30ZM-12 -40L8 -45L1 -12L-12 -5Z");
line(INK, 3.5, 74, -99, 82, -72, 79, -51);
line(INK, 3.5, 19, -87, 12, -57);
line(N, 4, 29, -76, 46, -80);
path(K, "M94 -113L102 -127L117 -122L119 -115Z");
path(C, "M100 -123L113 -120L111 -116L99 -117Z");

// Rear fascia, taillights and bumper.
path(K, "M-171 -74L-18 -68L-17 -26L-172 -31Z");
path(R, "M-165 -68L-110 -66L-109 -42L-164 -45ZM-75 -65L-23 -63L-23 -39L-75 -41Z");
path(S, "M-161 -65L-115 -63L-115 -57L-161 -59ZM-70 -61L-28 -59L-28 -53L-70 -55Z");
for (const a of [-148, -131, -57, -41]) line(INK, 3, a, -65, a, -42);
path(C, "M-104 -59L-80 -58L-80 -45L-104 -46Z");
path("#526477", "M-174 -29L-16 -23L-17 -12L-167 -17Z");
line(C, 4, -169, -28, -19, -22);
line(INK, 6, -156, -9, -115, -7);
ellipse(K, -143, -3, 12, 5);
ellipse("#526477", -144, -3, 7, 3);
line(GOLD, 4, 127, -110, 171, -101);
rect(Y, 171, -95, 12, 6);

// Trailing spray of flat printed speed marks.
line(C, 5, -247, -49, -187, -47);
line(S, 3, -226, -37, -201, -36);
line(Y, 4, -276, -20, -186, -19);
}, -0.035);
}
function ngPaper(x, y, z, angle) {
at(x, y, z, () => {
path(INK, "M-62 -35L35 -43L62 22L-27 43L-55 33Z");
path("#a8a69c", "M-58 -30L33 -38L57 20L-28 38L-52 30Z");
path(C, "M-61 -36Q-25 -27 21 -45L42 16Q7 26 -34 23Z");
path(LIGHT, "M-61 -36L-34 23L-47 31Q-50 2 -61 -36Z");
path(C, "M-34 23Q5 28 42 16Q38 30 55 22L-25 39Q-36 36 -34 23Z");
line(N, 4, -48, -25, -15, -27, 17, -35);
line(N, 6, -42, -17, 19, -27);
path(B, "M-36 -9L-9 -13L-4 7L-29 10Z");
path(N, "M-30 5L-24 -6L-18 -1L-13 -8L-6 5Z");
ellipse(GOLD, -26, -6, 4, 4);
for (let i = 0; i < 4; i++) {
line("#526477", 2.7, -2 + i * 1.4, -13 + i * 6, 23 + i * 1.5, -18 + i * 6);
}
line("#526477", 2.5, -24, 15, 9, 10);
line("#526477", 2.5, -19, 31, 22, 23);
}, angle);
}

function ngSpectators(y, z, start, end, backlit, foreground) {
let x = start;
while (x < end + 40) {
const s = z * rnd(0.79, 1.22);
const base = y + rnd(-12, 12);
const hat = rnd(0, 1);
const cloth = pick([K, INK, N, T]);
at(x, base, s, () => {
// These spectators are viewed from behind.
if (backlit) {
ellipse("#526477", 0, -62, 18, 23);
path("#526477", "M-38 17V-20Q-37 -43 -14 -45H15Q35 -43 38 -20V17Z");
}
ellipse(INK, 0, -60, 16, 21);
rect(INK, -12, -48, 24, 20);
path(cloth, "M-38 18L-36 -20Q-33 -40 -11 -42L0 -34L12 -42Q35 -39 37 -18L40 18Z");
path(INK, "M-17 -39L-8 -43L1 -35L10 -43L20 -39L9 -26L-6 -27Z");
if (hat < 0.43) {
path(INK, "M-19 -69L-15 -88L11 -90L18 -72L29 -69L28 -64L-27 -64L-29 -68Z");
rect(backlit ? "#526477" : N, -16, -76, 32, 5);
} else if (hat < 0.65) {
path(INK, "M-18 -63Q-21 -83 0 -86Q19 -85 20 -67L27 -63Z");
} else if (hat < 0.82) {
ellipse(K, -12, -71, 10, 12);
ellipse(K, 10, -74, 12, 12);
}
if (backlit) {
line(MINT, 2.7, -28, -35, -17, -40);
line(Y, 2.5, 13, -72, 16, -65);
}
if (foreground) {
path(INK, "M-38 10H40V125H-38Z");
}
});
x += s * rnd(34, 49);
}
}
function ngFighter(x, y, z, facing, skin, shadow, trunks, trim, darkHair) {
at(x, y, z, () => {
c.scale(facing, 1);
ellipse(INK, 0, 1, 89, 12);

// Rear leg, knee, shin and bare foot.
path(INK, "M-34 -132L0 -115L-28 -68L-52 -17L-45 -5L-46 1L-89 1Q-96 -5 -83 -12L-74 -20L-63 -77Z");
path(shadow, "M-31 -125L-5 -112L-35 -66L-56 -19L-52 -7L-82 -6L-69 -17L-57 -76Z");
path(skin, "M-33 -117L-17 -111L-46 -69L-58 -61L-54 -77Z");
path(skin, "M-46 -65L-36 -66L-58 -23L-65 -17Z");

// Front leg.
path(INK, "M-2 -118L31 -126L61 -78L65 -24L83 -11Q91 -5 87 0L45 1L39 -9L41 -27L31 -65L-6 -91Z");
path(skin, "M5 -111L28 -119L55 -75L59 -20L79 -6L49 -5L46 -12L47 -30L36 -68L2 -91Z");
path(shadow, "M9 -109L21 -111L34 -79L47 -69L52 -26L47 -17L42 -34L32 -65L4 -89Z");
path(skin, "M40 -76L54 -78L55 -66L43 -65Z");
line(C, 5, 45, -21, 60, -24);
line(C, 5, -70, -22, -55, -17);

// Far shoulder and extended guard.
path(INK, "M9 -220Q23 -240 42 -222L58 -203L69 -225L64 -239L73 -252L89 -249L96 -236L89 -219L73 -176Q64 -163 50 -171L23 -190Z");
path(shadow, "M16 -218Q25 -230 38 -217L58 -194L74 -224L70 -237L76 -246L86 -244L90 -236L84 -220L68 -181Q63 -173 54 -178L28 -195Z");
path(skin, "M64 -193L75 -222L84 -221L69 -183Z");
path(C, "M68 -228L85 -222L81 -211L65 -217Z");
line(V, 2.5, 69, -221, 82, -216);
path(skin, "M73 -241L78 -246L87 -242L89 -235L81 -234Z");
line(INK, 3, 78, -236, 87, -233);

// Neck, torso and ribs.
path(INK, "M-32 -222L-12 -235L-8 -254L18 -249L23 -230Q42 -220 37 -195L25 -156L29 -125L-30 -120L-32 -157Q-54 -202 -32 -222Z");
path(skin, "M-27 -218L-7 -232L-4 -247L14 -245L18 -226Q34 -217 30 -196L19 -157L23 -130L-25 -127L-26 -161Q-46 -199 -27 -218Z");
path(shadow, "M-26 -217L-13 -225L-9 -206L8 -196L-3 -187L-5 -171L4 -151L-5 -130L-24 -129L-27 -168L-35 -197Z");
path(shadow, "M11 -194L30 -202L25 -185L14 -177L8 -163L4 -178Z");
path(shadow, "M-5 -226L9 -234L18 -225L12 -217Z");
line(shadow, 4, 1, -160, 18, -163);
line(shadow, 4, 2, -150, 19, -153);
line(GOLD, 3, 21, -221, 28, -214, 30, -205);

// Head in three-quarter profile, nose, ear, brow and mouth.
path(INK, "M-9 -245L-13 -266Q-10 -288 9 -291Q32 -292 38 -274L35 -262L43 -254L37 -250L35 -241L25 -234L7 -236Z");
path(skin, "M-5 -248L-7 -266L3 -282L25 -282L33 -273L30 -261L38 -254L32 -252L31 -244L24 -239L9 -241Z");
path(shadow, "M-5 -266L7 -273L12 -258L21 -248L31 -248L26 -240L10 -242L-5 -249Z");
ellipse(skin, 1, -255, 6, 8);
path(darkHair, "M-11 -255Q-20 -281 0 -290Q16 -300 32 -285L40 -275L29 -273L24 -278L10 -275L5 -263L-3 -265L-5 -253Z");
path(INK, "M16 -267L31 -269L32 -264L20 -262Z");
path(shadow, "M27 -261L34 -254L27 -253Z");
line(INK, 3.5, 21, -247, 31, -247);
line(GOLD, 2.8, 30, -272, 34, -269);

// Near shoulder, elbow and high fist.
path(INK, "M-29 -225Q-53 -222 -53 -201L-39 -163Q-32 -149 -19 -153L22 -190L36 -207L44 -211L49 -228L39 -239L23 -237L14 -225L16 -213L-19 -185L-16 -207Z");
path(skin, "M-30 -219Q-47 -216 -47 -201L-34 -166Q-28 -155 -20 -160L19 -195L31 -209L40 -215L43 -227L36 -233L25 -232L19 -224L22 -212L-22 -177L-21 -205Z");
path(shadow, "M-42 -209Q-31 -219 -22 -205L-23 -180L-13 -184L-23 -166L-30 -168Z");
path(shadow, "M-17 -169L13 -201L22 -201L7 -183Z");
path(C, "M12 -207L23 -217L35 -206L24 -194Z");
line(V, 2.8, 17, -208, 28, -200);
path(shadow, "M22 -226L29 -231L40 -228L39 -222L29 -222L29 -216L22 -218Z");
line(INK, 3, 30, -222, 40, -220);
line(GOLD, 3, -44, -208, -37, -216, -30, -217);

// High-waisted satin trunks.
path(INK, "M-32 -145L26 -150L36 -122L46 -97L11 -86L0 -105L-14 -91L-50 -102Z");
path(trunks, "M-27 -140L22 -145L29 -121L39 -101L14 -93L0 -114L-17 -98L-43 -106Z");
path(trim, "M-29 -144L25 -149L27 -137L-31 -132Z");
path(trim, "M-42 -113L-15 -105L-10 -110L-16 -97L-45 -105ZM13 -102L37 -109L40 -101L14 -93Z");
path(INK, "M-19 -131L-12 -130L-23 -111L-31 -113Z");
path(INK, "M2 -132L9 -123L6 -113L0 -117Z");
});
}
function ngIceBlock(x, y, z) {
at(x, y, z, () => {
path(INK, "M-42 -43L-19 -58L44 -52L46 -9L22 4L-41 -1Z");
path(B, "M-37 -40L21 -36L21 -2L-37 -6Z");
path(MINT, "M-37 -41L-18 -53L39 -49L21 -36Z");
path("#27606a", "M25 -34L40 -45L41 -12L25 -4Z");
path(C, "M-33 -38L-13 -37L-27 -14L-35 -13ZM-6 -34L0 -34L-12 -12L-17 -13Z");
line(C, 3, -18, -51, 28, -47);
line(MINT, 3, 9, -30, 2, -20, 11, -16, 8, -7);
});
}

function ngBunting(y, sag, spacing, offset) {
const colors = [V, GOLD, G, S, C, R];
const span = spacing * 7;
for (let base = floor((L - offset) / span) * span + offset;
base < X + span; base += span) {
const yy = u => y + sag * 4 * u * (1 - u);
for (let i = 0; i < 7; i++) {
const a = i / 7, b = (i + 1) / 7;
const x1 = base + i * spacing;
const x2 = x1 + spacing;
const y1 = yy(a), y2 = yy(b);
line(INK, 3.2, x1, y1, x2, y2);
poly(INK, x1 + 2, y1, x2 - 2, y2,
x1 + spacing * 0.52, (y1 + y2) / 2 + spacing * 0.91);
poly(colors[(i + 1) % colors.length], x1 + 5, y1 + 2, x2 - 5, y2 + 2,
x1 + spacing * 0.52, (y1 + y2) / 2 + spacing * 0.75);
}
}
}
function ngBakeryVan(x, y, z) {
at(x, y, z, () => {
ellipse(INK, 0, 1, 176, 15);
ngWheel(-105, -15, 27, true);
ngWheel(108, -15, 27, true);
path(INK, "M-165 -24L-165 -131Q-165 -149 -145 -149H59Q83 -149 92 -135L133 -92L159 -81Q171 -75 171 -57V-21L141 -14Q140 -48 108 -48Q75 -48 75 -14H-72Q-72 -49 -105 -49Q-138 -49 -138 -14Z");
path(S, "M-159 -28V-130Q-159 -143 -144 -143H60Q77 -143 86 -131L127 -86L157 -76Q165 -72 165 -57V-26L146 -22Q141 -53 108 -53Q73 -53 70 -21H-67Q-71 -54 -105 -54Q-138 -54 -143 -21Z");
path(C, "M-159 -127Q-161 -144 -142 -144H59Q77 -144 86 -131L95 -120H-159Z");
rect(RUST, -157, -117, 212, 5);
path(K, "M62 -120H80L119 -86H62Z");
path("#27606a", "M68 -115H79L108 -91H68Z");
path(B, "M76 -114L85 -109L78 -91H70Z");
path(C, "M124 -86L155 -75L159 -68H124Z");
line(RUST, 3, 56, -116, 56, -29);
line(RUST, 3, 121, -83, 121, -60);
rect(INK, 65, -77, 16, 4);
path(R, "M-158 -50L-138 -50L-144 -37H-158ZM-70 -42H70V-32H-68Z");
rect(C, -166, -33, 24, 10);
rect(C, 146, -36, 27, 10);
rect(GOLD, 155, -64, 9, 14);
rect(R, -160, -81, 11, 21);
ellipse(C, -51, -83, 89, 28);
ring(RUST, 3, -51, -83, 85, 24);
letters("BAKERY", -51, -94, 129, 23, R, 2, 0);
star(-130, -83, 6, Y, 5, 0.48, 0);
star(28, -83, 6, Y, 5, 0.48, 0);
rect(C, -55, -38, 112, 4);
});
}
function ngKingCake(x, y, z) {
at(x, y, z, () => {
// Platter and scalloped paper doily.
ellipse(INK, 4, 49, 244, 106);
ellipse("#a8a69c", 0, 42, 241, 103);
ellipse(C, 0, 34, 238, 102);
ring(Y, 5, 0, 34, 227, 92);
ring(RUST, 3, 0, 34, 218, 87);
for (let i = 0; i < 42; i++) {
const a = i * TAU / 42;
ellipse(LIGHT, 211 * cos(a), 29 + 82 * sin(a), 14, 8);
ellipse("#a8a69c", 217 * cos(a), 32 + 86 * sin(a), 3.1, 2.6);
}
ellipse(RUST, 1, 28, 211, 91);

// Braided bread, side crust and dark toasted underside.
ellipse(INK, 0, 19, 210, 94);
for (let i = 0; i < 24; i++) {
const a = i * TAU / 24;
ellipse(RUST, 178 * cos(a), 21 + 68 * sin(a), 31, 32, a * 0.2);
}
ellipse(Y, 0, 9, 207, 91);
for (let i = 0; i < 17; i++) {
const a = PI * i / 16;
const xx = 181 * cos(a), yy = 15 + 67 * sin(a);
ellipse("#b77d56", xx, yy, 26, 25, -0.38 * cos(a));
ellipse(Y, xx - 3, yy - 7, 23, 20, -0.38 * cos(a));
line(RUST, 3.5, xx - 8, yy + 12, xx + 3, yy + 18, xx + 10, yy + 13);
}
ellipse(GOLD, 0, -7, 208, 90);

// Recessed hole. Its upper wall is toasted and its floor is the plate.
ellipse(INK, 0, -7, 91, 40);
ellipse(RUST, 0, -4, 86, 36);
ellipse("#b77d56", 0, 1, 81, 32);
ellipse(C, 0, 12, 76, 24);
ellipse(LIGHT, 0, 15, 68, 18);
path(Y, "M-70 6Q-13 -22 70 6Q38 -16 0 -17Q-48 -16 -70 6Z");

// White glaze runs down the near crust.
for (let i = 0; i < 23; i++) {
const a = 0.08 + i * (PI - 0.16) / 22;
const xx = 196 * cos(a), yy = -9 + 83 * sin(a);
const d = rnd(8, 25);
at(xx, yy, 1, () => {
path(C, "M-10 -6H10L8 6Q7 " + d + " 1 " + d +
"Q-6 " + d + " -6 5Z");
});
}

// Build irregular annular sectors so the sugar follows the oval.
function cakePoint(a, r, extra) {
const wave = 1 + 0.019 * sin(18 * a) + 0.012 * sin(31 * a + 0.6);
return [
(86 + 120 * r) * cos(a) * wave,
-10 + (36 + 53 * r) * sin(a) * wave + extra
];
}
function cakeBand(a, b, r0, r1, fill, extra) {
const p = [];
for (let j = 0; j <= 12; j++) {
const u = a + (b - a) * j / 12;
const q = cakePoint(u + 0.027 * sin(u * 9) * r1, r1, extra);
p.push(q[0], q[1]);
}
for (let j = 12; j >= 0; j--) {
const u = a + (b - a) * j / 12;
const q = cakePoint(u + 0.027 * sin(u * 9) * r0, r0, extra);
p.push(q[0], q[1]);
}
poly(fill, ...p);
}

for (let i = 0; i < 12; i++) {
const a = -PI / 12 + i * TAU / 12;
const b = a + TAU / 12;
cakeBand(a - 0.004, b + 0.004, 0, 1, C, 0);
}
const sugar = [V, G, GOLD];
const glaze = ["#526477", MINT, LIGHT];
for (let i = 0; i < 12; i++) {
const a = -PI / 12 + i * TAU / 12;
const b = a + TAU / 12;
const color = sugar[i % 3];
cakeBand(a + 0.022, b - 0.022, 0.045, 0.955, color, -2);
cakeBand(a + 0.05, b - 0.045, 0.21, 0.31, glaze[i % 3], -3);
for (let j = 0; j < 37; j++) {
const u = rnd(a + 0.035, b - 0.035);
const r = rnd(0.09, 0.91);
const p = cakePoint(u, r, -3);
const col = pick([glaze[i % 3], color, color, C]);
ellipse(col, p[0], p[1], rnd(1.1, 2.8), rnd(1, 2));
}
}

// A few white icing zigzags and loose sugar crystals.
for (let i = 0; i < 12; i++) {
const a = -PI / 12 + i * TAU / 12;
const pts = [];
for (let j = 0; j < 5; j++) {
const p = cakePoint(a + 0.032 * sin(j * PI * 0.7), 0.08 + j * 0.22, -4);
pts.push(p[0], p[1]);
}
line(LIGHT, 4, ...pts);
}
for (let i = 0; i < 65; i++) {
const a = rnd(0.1, PI - 0.1);
const r = rnd(207, 229);
ellipse(pick([V, G, Y, C]), r * cos(a), 33 + r * 0.39 * sin(a), rnd(1.3, 3), 1.8);
}
star(-92, -32, 10, LIGHT, 4, 0.26, 0);
star(117, 24, 8, LIGHT, 4, 0.25, 0);
});
}

function ngCase(x, y, z, angle) {
at(x, y, z, () => {
ellipse(INK, 6, 3, 68, 12);

// A fitted hard shell. Narrow slide compartment, flared bell end.
path(INK, "M-35 -311Q-34 -328 -19 -331H8Q24 -330 26 -315L28 -142Q28 -124 43 -109L57 -94Q67 -83 67 -63V-22Q66 -2 47 1H-35Q-53 0 -56 -18L-57 -62Q-56 -83 -45 -99L-35 -120Z");
path("#37546b", "M-31 -312Q-30 -324 -18 -325H9Q19 -324 20 -312L22 -140Q23 -122 38 -104L52 -90Q61 -80 61 -61V-23Q60 -9 45 -6H-34Q-46 -8 -49 -20L-50 -61Q-50 -81 -39 -96L-29 -119Z");
path(K, "M-27 -310Q-27 -319 -17 -320H5Q16 -320 16 -309L18 -137Q20 -117 34 -101L48 -86Q55 -76 55 -61V-24Q54 -13 43 -12H-32Q-42 -13 -43 -24L-44 -62Q-43 -78 -34 -93L-24 -116Z");

// Raised moulded ribs, leather grain and edge piping.
path(N, "M-21 -305Q-20 -313 -13 -313H-4L-3 -134Q-4 -113 -16 -94L-29 -76Q-36 -66 -36 -49V-23L-41 -30L-40 -64L-26 -101L-20 -122Z");
path(INK, "M6 -306L12 -307L14 -137Q15 -116 28 -101L42 -85Q51 -74 50 -55V-29Q49 -17 38 -17H23Q38 -27 37 -42L35 -67Q32 -85 19 -95Q5 -110 5 -137Z");
path(null, "M-22 -308Q-22 -316 -12 -316H3Q12 -316 12 -306L14 -137Q17 -115 30 -101L44 -85Q51 -75 51 -59V-27Q51 -17 40 -17H-29", "#526477", 2.7);
line(T, 3, -13, -294, -12, -142, -17, -118);
line("#37546b", 3, -31, -69, -33, -37, -27, -26);

// Handle, brackets and brass catches.
path(null, "M24 -221H36Q46 -220 46 -208V-168Q46 -158 36 -158H25", INK, 14);
path(null, "M27 -220H36Q42 -219 42 -209V-169Q42 -161 34 -161H26", "#526477", 5);
rect(INK, 37, -208, 11, 38);
line("#37546b", 3, 40, -204, 40, -176);
for (const h of [-277, -221, -159, -109]) {
rect(INK, 15, h - 7, 15, 17);
rect(Y, 17, h - 5, 11, 12);
rect(GOLD, 18, h - 5, 8, 4);
rect(RUST, 20, h + 1, 6, 4);
}
for (const h of [-291, -191, -129]) {
rect("#526477", -35, h, 9, 13);
rect(INK, -34, h + 4, 7, 3);
}
rect(Y, -55, -59, 12, 17);
rect(GOLD, -54, -57, 10, 5);
rect(Y, 53, -59, 12, 17);
rect(GOLD, 54, -57, 10, 5);
rect(INK, -38, -6, 16, 10);
rect(INK, 30, -6, 16, 10);
line(Y, 3, -25, -323, -13, -326, 4, -326);
}, angle);
}
function ngCat(x, y, z) {
at(x, y, z, () => {
ellipse(INK, 4, 2, 47, 9);
path(null, "M9 -12Q45 8 57 -13Q67 -34 48 -38Q37 -39 39 -27", INK, 11);
path(null, "M20 -9Q48 2 54 -17", "#37546b", 3);
path(INK, "M-23 -5Q-24 -26 -13 -47L-19 -67L-8 -62L2 -65L15 -74L16 -51Q30 -38 27 -17Q25 -1 13 1H-25Z");
path(K, "M-9 -43Q10 -50 18 -35Q27 -19 15 -6L0 -6Q8 -24 -9 -43Z");
path("#37546b", "M-19 -63L-9 -58L3 -61L12 -68L10 -57L-1 -54L-15 -55Z");
path(INK, "M-14 -57L-27 -50L-17 -42L-5 -44Z");
ellipse(GOLD, -14, -52, 3.4, 2.4);
line(Y, 2.7, -12, -42, -17, -31, -20, -12);
path(INK, "M-12 -26L-7 -25L-8 -4L-17 -3Z");
});
}

function ngBackdrop(id) {
if(id!=="pool"&&id!=="smoker")return;
const pool=id==="pool",end=pool?310:317;
rect(grad(TOP,end,[[0,K],[.65,N],[1,pool?T:"#37546b"]]),L,TOP,W,end-TOP+2);
const van=384;
alpha(.42,()=>{
for(let i=-12;i<=12;i++){
const x=i*156;
line(INK,7,x*(van-TOP)/160,TOP,x*(van-end)/160,end);
}
for(let y=end-9;y>TOP-180;y-=(van-y)*.43){
rect(INK,L,y,W,8);
rect("#526477",L,y+8,W,2);
}
});
for(let x=-Math.ceil(X/370)*370;x<X+370;x+=370){
alpha(.32,()=>{
line(K,12,x-185,TOP,x-80,310);
line(K,12,x+185,TOP,x+80,310);
});
}
for(const side of [-1,1]){
const x=side*Math.min(248,X*.7),y=side<0?112:201;
alpha(.64,()=>{
line(INK,5,x,TOP,x,y);
if(pool){
at(x,y,1,()=>{
for(let i=0;i<4;i++){
at(0,0,1,()=>{
path(K,"M6 -5L87 -13Q104 -9 101 2L12 7Z");
line("#37546b",2,22,-4,92,-9);
},i*PI/2+.19);
}
ellipse(INK,0,0,19,12);
ellipse(T,0,5,12,6);
line(K,2,6,8,6,37);
},0,.55);
}else{
rect(INK,x-8,y-12,16,18);
ellipse(Y,x,y+9,7,10);
glow(x,y+9,67,GOLD,.12);
}
});
}
for(let i=0;i<8;i++){
const x=rnd(L,X),y=rnd(TOP,290);
alpha(.045,()=>ellipse(MINT,x,y,rnd(80,220),rnd(12,31),-.12));
}
alpha(.09,()=>stipple(L,TOP,W,end-TOP,Math.floor(W*.7),MINT,2,.4));

// Protect the ceiling from the existing opaque full-canvas wall fill.
c.save();
c.beginPath();
c.rect(L-2,end,W+4,BOT-end+4);
c.clip();
c.beginPath();
}

function ngForeground(id) {
if(id==="pool"||id==="smoker")c.restore();

const z=(BOT-920)/236,l=L/z,r=X/z;
if(id==="trombone"){
alpha(.68,()=>{
poly(INK,84,852,113,849,181,908,215,935,143,937);
poly(INK,143,933,215,932,302,BOT,233,BOT);
});
}
c.save();
c.translate(0,920);
c.scale(z,z);

if(id==="pool"){
rect(grad(10,236,[[0,K],[.48,"#37546b"],[1,INK]]),l,10,r-l,230);
for(let x=Math.floor(l/78)*78;x<r+78;x+=78){
line(INK,5,x*.48,12,x,240);
line(T,2.8,x*.48+5,15,x+6,240);
}
alpha(.23,()=>{
poly(Y,-88,16,88,16,160,140,-175,140);
for(let i=0;i<25;i++){
const x=rnd(-130,130);
rect(GOLD,x,rnd(28,147),rnd(9,49),3);
}
});
for(const side of [-1,1]){
at(side*209,0,1,()=>{
path(INK,"M-68 250L-54 79H-39L-44 250ZM42 250L35 78H51L70 250Z");
path(INK,"M-73 121L-78 32Q-77 5 0 4Q77 5 78 32L73 121H56L58 46Q0 29 -58 46L-56 121Z");
path(RUST,"M-70 33Q-68 12 0 11Q68 12 70 33L67 43Q0 23 -67 43Z");
path(null,"M-68 27Q0 1 68 27",Y,4);
line("#975f43",6,-62,69,62,69);
ellipse(INK,0,139,87,34);
ellipse(RUST,0,130,83,27);
ellipse(R,0,123,78,22);
path(null,"M-73 119Q0 89 73 119",S,4);
line(T,8,-50,200,53,200);
},side*.07);
}
for(let i=0;i<3;i++){
const x=287+i*17;
line(INK,13,x,245,x-47+i*14,-13);
line(i===1?C:Y,5,x,245,x-47+i*14,-13);
}
poly(INK,-109,26,-82,18,-58,27,-59,54,-87,62,-109,51);
poly(B,-105,29,-84,34,-84,56,-105,48);
poly(MINT,-105,27,-82,21,-62,28,-83,34);
ellipse(N,-83,27,7,3);
}

if(id==="pelican"){
rect(grad(0,236,[[0,"#27606a"],[.55,N],[1,K]]),l,0,r-l,240);
for(let x=Math.floor(l/186)*186;x<r+186;x+=186){
for(let i=0;i<14;i++){
const a=x+rnd(-40,40),y=rnd(4,126);
rect(pick([S,RUST,Y,B,MINT]),a,y,rnd(10,68),rnd(2,5));
}
}
poly(INK,l,112,r,139,r,245,l,245);
poly("#526477",l,114,r,141,r,164,l,137);
line(MINT,4,l,114,r,141);
poly(T,l,143,r,170,r,246,l,246);
for(let x=Math.floor(l/116)*116;x<r;x+=116){
line(K,4,x,153+x/(r-l)*27,x+35,245);
}
at(-128,95,1,()=>{
poly(INK,-82,-20,65,-20,83,20,-63,20);
line("#526477",5,-79,-20,65,-20,82,20);
for(let x=-67;x<65;x+=16)line("#37546b",7,x,-15,x+14,15);
},.035);
at(246,0,1,()=>{
rect(INK,-16,-18,32,151);
rect("#526477",-12,-18,5,136);
path(INK,"M-18 82H18L27 131L42 154V178H-42V154L-27 131Z");
path(T,"M-15 94H-7L-15 148L-34 158L-22 130Z");
ellipse(INK,0,180,59,19);
ellipse(K,0,166,49,15);
line(Y,4,-15,89,-22,129,-36,151);
line(S,4,-44,166,-19,173);
});
glow(-73,37,86,S,.13);
}

if(id==="dawn"){
rect("#37546b",l,0,r-l,240);
for(let x=Math.floor(l/210)*210;x<r+210;x+=210){
poly(N,x,80,x+16,80,x-134,238,x-197,238);
}
rect(INK,l,126,r-l,120);
rect("#526477",l,132,r-l,44);
rect(C,l,132,r-l,12);
rect(T,l,181,r-l,62);
for(let x=Math.floor(l/143)*143;x<r+143;x+=143){
line(N,4,x,132,x+14,176);
rect(K,x-7,47,14,96);
rect(Y,x-5,52,4,83);
ellipse(INK,x,47,11,7);
}
line(INK,14,l,56,r,56);
line(Y,4,l,51,r,51);
line(INK,7,l,91,r,91);
at(143,49,1,()=>{
rect(INK,-15,-6,30,99);
ellipse(K,0,-5,21,8);
line(RUST,4,-6,-7,-5,-23,9,-28);
line(RUST,4,6,-7,7,-24);
path(C,"M-41 -40Q-20 -31 2 -47Q15 -65 27 -52L28 -38Q15 -16 -10 -20Q-26 -22 -41 -40Z",INK,3);
path("#526477","M-49 -43L-13 -41Q5 -46 11 -34Q-9 -24 -26 -32Z");
poly(Y,26,-51,44,-46,27,-42);
ellipse(INK,20,-49,3,3);
line(LIGHT,3,-21,-39,0,-41);
});
}

if(id==="smoker"){
rect(INK,l,166,r-l,80);
for(const side of [-1,1]){
at(side*201,116,1,()=>{
c.scale(side,1);
path(INK,"M-26 141L-35 36L-18 -36L-31 -60L-28 -86L-17 -94L-8 -88L2 -96L15 -91L26 -77L29 -54L17 -32L22 41L55 141Z");
path(RUST,"M-25 -83L-17 -89L-10 -82L0 -90L12 -85L20 -73L-11 -69Z");
line(Y,4,-24,-62,-12,-44,-24,22);
path(C,"M-20 -36L17 -42L18 -25L-23 -19Z");
line(V,3,-20,-27,17,-33);
path(N,"M-27 30L18 18L46 143H-39Z");
},side*.21);
}
at(-94,99,1,()=>{
poly(INK,-34,151,-27,13,13,-12,26,11,13,151);
for(let i=0;i<3;i++){
at(0,0,1,()=>{
rect(INK,-22,-78,44,76);
rect(MINT,-18,-74,36,68);
rect(G,-13,-68,26,55);
ellipse(MINT,0,-43,9,13);
},(i-1)*.32);
}
path("#975f43","M-29 19L-30 -21L-19 -39L-10 -29L-15 -16L16 -26L26 -6L13 15Z",INK,4);
line(Y,3,-23,-22,-15,-31);
},-.21);
}

if(id==="kingcake"){
rect(INK,l,5,r-l,240);
rect("#27606a",l,19,r-l,134);
for(let x=Math.floor(l/174)*174;x<r+174;x+=174){
rect(K,x+3,27,166,111);
rect(T,x+9,33,154,96);
for(let row=0;row<2;row++){
const y=68+row*49;
rect("#a8a69c",x+10,y,152,8);
rect(C,x+10,y,152,3);
for(let j=0;j<4;j++){
const a=x+31+j*36;
ellipse(RUST,a,y-7,17,8);
if(row){
ellipse(Y,a,y-13,16,10);
ellipse(C,a,y-17,12,6);
ellipse(R,a,y-22,5,5);
}else{
path(Y,`M${a-15} ${y-5}q-3 -23 15 -22q18 0 15 22Z`);
ellipse(GOLD,a,y-20,11,6);
line(RUST,3,a-6,y-23,a-10,y-10);
}
}
}
rect(C,x+110,84,43,22);
line(RUST,3,x+117,91,x+145,91);
line(RUST,3,x+122,99,x+138,99);
alpha(.17,()=>poly(MINT,x+65,23,x+96,23,x+40,137,x+12,137));
rect(INK,x-5,14,12,145);
rect(Y,x-3,18,4,130);
}
rect(Y,l,10,r-l,9);
rect(LIGHT,l,10,r-l,3);
rect(RUST,l,147,r-l,96);
rect(INK,l,158,r-l,87);
rect(Y,l,143,r-l,10);
rect(GOLD,l,143,r-l,3);
for(const side of [-1,1]){
for(let i=0;i<24;i++){
const a=i/23,x=side*(139+180*a),y=142+78*sin(PI*a);
ellipse(INK,x,y,8,8);
ellipse([V,G,GOLD][i%3],x,y,6,6);
ellipse(C,x-2,y-2,1.8,1.8);
}
}
}

if(id==="trombone"){
rect("#37546b",l,8,r-l,236);
for(let row=0;row<3;row++){
const y=10+row*53;
line(K,5,l,y,r,y);
for(let x=Math.floor(l/142)*142-142;x<r+142;x+=142){
const a=x+row%2*71;
line(K,4,a,y,a+14,y+53);
line("#526477",3,a+5,y+4,a+17,y+44);
if(rnd(0,1)>.45)line(K,3,a+8,y+24,a+31,y+16,a+46,y+32,a+67,y+27);
}
}
poly(N,143,8,215,8,330,238,235,238);
rect(INK,l,169,r-l,75);
rect("#526477",l,166,r-l,14);
rect(MINT,l,166,r-l,3);
at(-214,150,1,()=>{
ellipse(INK,14,10,76,14);
path(INK,"M-38 0V-14L-28 -23V-89L-40 -99Q-35 -132 0 -136Q35 -132 40 -99L28 -89V-23L38 -14V0Z");
path(RUST,"M-24 -91H21V-18H-24Z");
path(R,"M-32 -102Q-23 -129 0 -129Q22 -128 31 -102Z");
rect(INK,-46,-75,92,26);
ellipse(R,-42,-62,10,15);
ellipse(RUST,39,-62,10,15);
ellipse(INK,0,-58,22,22);
ellipse(R,0,-58,16,16);
rect(K,-6,-64,12,12);
rect(INK,-9,-141,18,12);
line(Y,4,-28,-104,-13,-123,1,-126);
line(S,4,-20,-44,-20,-23);
});
for(let i=0;i<31;i++){
const x=rnd(l,r),y=rnd(21,163);
ellipse(pick([Y,RUST,OLIVE]),x,y,rnd(6,13),4,rnd(-1,1));
}
at(239,239,1,()=>{
path(INK,"M-74 7Q-73 -31 -45 -40L-49 -96Q-35 -109 -21 -76L-7 -52L14 -51L31 -91Q49 -104 49 -79L42 -35Q65 -16 77 7Z");
path("#975f43","M-43 -89L-32 -79L-17 -51L-35 -44ZM23 -49L36 -84L43 -86L36 -43Z");
line(Y,3,-49,-83,-43,-94,-35,-87);
});
}
c.restore();

// Quiet ink behind the bottom ornament.
alpha(.38,()=>{
rect(grad(BOT-85,BOT,[[0,"rgba(9,30,48,0)"],[1,K]]),L,BOT-85,W,85);
});
}

function drawPool() {
ngBackdrop("pool");
// The entire wall and floor are opaque.
rect(grad(TOP, BOT, [[0, K], [0.34, N], [0.62, T], [1, INK]]), L, TOP, W, H);
rect("#27606a", L, 328, W, 296);
rect(T, L, 343, W, 265);
rect(K, L, 324, W, 12);
rect(Y, L, 337, W, 3);

// Repeating dark wood bays, backlit bottle racks and ceiling joists.
for (let a = floor(L / 158) * 158; a < X + 158; a += 158) {
rect(INK, a - 6, 337, 13, 310);
rect("#37546b", a - 3, 343, 4, 256);
rect(K, a + 12, 442, 133, 140);
rect("#27606a", a + 17, 447, 123, 125);
for (let k = 0; k < 3; k++) {
const shelf = 481 + k * 42;
rect(INK, a + 13, shelf, 130, 8);
rect("#b77d56", a + 13, shelf, 130, 3);
for (let j = 0; j < 8; j++) {
const bx = a + 24 + j * 15;
const bh = rnd(18, 31);
const col = pick([K, G, RUST, INK, T]);
rect(col, bx, shelf - bh + 8, 10, bh - 8);
rect(col, bx + 3, shelf - bh, 4, 12);
if (rnd(0, 1) > 0.4) rect(pick([Y, C, S]), bx + 2, shelf - 13, 6, 6);
}
}
poly(K, a - 7, 327, a + 7, 327, a + 53, 272, a + 33, 272);
}
rect(INK, L, 579, W, 73);
rect(RUST, L, 583, W, 12);
rect(Y, L, 583, W, 3);
for (let a = floor(L / 47) * 47; a < X; a += 47) {
rect(T, a + 4, 600, 38, 45);
}
rect(K, L, 650, W, BOT - 650);
for (let a = floor(L / 84) * 84; a < X + 84; a += 84) {
line(T, 3, a, 651, a * 1.8, BOT);
}
alpha(0.13, () => stipple(L, 346, W, 291, floor(W * 0.8), C, 1.7, 0.4));

ngTubeSign(-151, 393, 174, 52, "CUE & BREW", S, N);
ngTubeSign(166, 399, 106, 49, "POOL", MINT, K);
ngSmoke(-111, 575, 1.1, C, -1);
ngSmoke(178, 559, 1.18, MINT, 1);
ngPoolMan(-183, 674, 1.05, 1, N, true);
ngPoolMan(181, 665, 1.08, -1, T, false);

// A cue held upright by the man on the right.
line(INK, 8, 142, 669, 209, 435);
line(Y, 4.5, 142, 669, 209, 435);
line(C, 3, 193, 492, 209, 435);
ellipse("#975f43", 153, 628, 8, 11);

// Soft wedge of light, with a deliberately hard printed edge.
alpha(0.115, () => {
poly(GOLD, -49, 450, 56, 450, 245, 823, -234, 823);
});
alpha(0.09, () => {
poly(LIGHT, -36, 450, 42, 450, 158, 761, -150, 761);
});
glow(2, 506, 209, GOLD, 0.17);
ngLamp(3, 418, 1.16, 310, G);
ngSmoke(-55, 620, 0.95, C, 1);

// Oak-sided pool table, built toward a low vanishing point.
poly(INK, -158, 631, 158, 631, 315, 882, 315, 934, -315, 934, -315, 882);
poly(RUST, -154, 636, 154, 636, 306, 881, 306, 920, -306, 920, -306, 881);
poly("#975f43", -150, 635, 150, 635, 304, 877, -304, 877);
poly(INK, -138, 647, 138, 647, 276, 862, -276, 862);
poly(G, -131, 652, 131, 652, 264, 854, -264, 854);
poly("#27606a", -131, 652, 131, 652, 136, 662, -136, 662);
poly(T, -131, 652, -136, 662, -248, 850, -264, 854);
poly(T, 131, 652, 136, 662, 248, 850, 264, 854);
glow(-2, 733, 180, MINT, 0.23);
alpha(0.17, () => stipple(-122, 667, 244, 177, 320, MINT, 1.6, 0.45));
line(Y, 4, -151, 637, 151, 637, 300, 877, -300, 877, -151, 637);
line("#b77d56", 7, -302, 886, 302, 886);
line(INK, 5, -298, 903, 298, 903);
for (const side of [-1, 1]) {
ellipse(INK, side * 132, 653, 15, 8);
ellipse(INK, side * 194, 746, 15, 11);
ellipse(INK, side * 262, 854, 20, 12);
for (let j = 0; j < 5; j++) {
const xx = side * (149 + j * 25), yy = 667 + j * 40;
poly(C, xx, yy - 4, xx + 4, yy, xx, yy + 4, xx - 4, yy);
}
}
for (let j = -2; j <= 2; j++) {
const xx = j * 68;
poly(C, xx, 862, xx + 6, 866, xx, 871, xx - 6, 866);
}

// Triangle, balls and the white cue ball.
line(INK, 11, -85, 673, 85, 673, 0, 805, -85, 673);
line(Y, 6, -85, 673, 85, 673, 0, 805, -85, 673);
const ballColors = [Y, R, B, V, G, RUST, S, N, R, GOLD, B, V, G, R, Y];
let index = 0;
for (let row = 0; row < 5; row++) {
const n = 5 - row;
for (let j = 0; j < n; j++) {
const eight = row === 2 && j === 1;
ngPoolBall((j - (n - 1) / 2) * 28.8, 691 + row * 22.2,
13.2, eight ? INK : ballColors[index], index % 2 === 1 && !eight, eight);
index++;
}
}
ngPoolBall(-67, 822, 16, C, false, false);
line(INK, 10, 194, 888, 74, 718);
line("#b77d56", 6, 194, 888, 74, 718);
line(C, 4, 131, 799, 74, 718);
line(B, 5, 76, 721, 72, 715);
rect(B, -158, 862, 16, 13);
rect(MINT, -156, 862, 12, 4);

ngForeground("pool");
motion.push(t => {
glow(3, 452, 115, GOLD, 0.13 + 0.025 * sin(t * 2));
glow(-150, 394, 100, S, 0.065 + 0.035 * sin(t * 3));
});
}

function drawPelican() {
ngBackdrop("pelican");
skyline(674, N, 0.65, true);
rect(grad(680, BOT, [[0, "#37546b"], [0.34, "#27606a"], [1, K]]),
L, 680, W, BOT - 680);

// Neighbouring nightclubs and shuttered upper rooms.
for (const side of [-1, 1]) {
let d = 167;
while (d < X + 135) {
const w = rnd(116, 177);
const left = side < 0 ? -d - w : d;
const top = rnd(354, 443);
const wall = pick([T, "#37546b", N, "#27606a"]);
rect(INK, left - 4, top - 8, w + 8, 703 - top);
rect(wall, left, top, w, 685 - top);
rect(INK, left - 7, top, w + 14, 13);
rect("#526477", left - 7, top + 3, w + 14, 4);
for (let k = 0; k < 2; k++) {
const xx = left + 18 + k * (w * 0.47);
const lit = rnd(0, 1) > 0.36;
ngWindow(xx, top + 34, w * 0.29, 66, K, lit ? Y : N, lit);
}
rect(INK, left - 3, 546, w + 6, 13);
poly(RUST, left, 547, left + w, 547, left + w + 12, 575, left - 12, 575);
for (let k = 0; k < 5; k++) {
const xx = left + w * k / 5;
line(K, 4, xx, 551, xx - 3, 575);
}
ngWindow(left + 20, 590, w - 40, 78, K, RUST, true);
d += w + 3;
}
}

// Stepped deco frontage.
rect(INK, -178, 419, 356, 286);
rect(T, -169, 425, 338, 268);
rect(INK, -143, 381, 286, 308);
rect("#27606a", -136, 388, 272, 300);
rect(INK, -105, 351, 210, 64);
rect(T, -99, 357, 198, 71);
for (const side of [-1, 1]) {
const xx = side * 151;
rect(K, xx - 12, 450, 24, 240);
rect("#526477", xx - 6, 451, 6, 237);
rect(Y, xx - 3, 457, 3, 217);
line(S, 4, side * 126, 422, side * 126, 547);
for (let j = 0; j < 3; j++) {
rect(INK, side * 111 - 9, 612 + j * 21, 18, 14);
rect(GOLD, side * 111 - 6, 614 + j * 21, 12, 9);
}
}
rect(INK, -98, 551, 196, 148);
rect(RUST, -90, 564, 180, 128);
rect(K, -81, 571, 162, 121);
for (const side of [-1, 1]) {
const xx = side < 0 ? -74 : 4;
rect(Y, xx, 578, 70, 110);
rect(RUST, xx + 6, 585, 58, 95);
rect(GOLD, xx + 10, 588, 50, 63);
poly(S, xx + 10, 588, xx + 54, 588, xx + 10, 644);
line(INK, 4, xx + 35, 587, xx + 35, 652);
line(INK, 4, xx + 10, 619, xx + 59, 619);
rect(INK, xx + 10, 657, 50, 19);
}
rect(INK, -4, 574, 8, 120);
ellipse(LIGHT, -12, 649, 4, 5);
ellipse(LIGHT, 12, 649, 4, 5);

// Signature bird and low, glowing marquee.
ngPelicanEmblem(0, 437, 0.98);
path(INK, "M-184 546L-144 530H144L184 546L171 594H-171Z");
path(RUST, "M-177 549L-140 536H140L177 549L166 589H-166Z");
rect(N, -160, 544, 320, 41);
line(S, 4, -160, 545, 160, 545);
line(S, 4, -160, 585, 160, 585);
letters("THE PELICAN ROOM", 0, 553, 292, 24, C, 2, 0);
for (let i = -8; i <= 8; i++) ellipse(GOLD, i * 19, 594, 3.4, 3.4);
glow(0, 596, 141, GOLD, 0.13);

// Wet kerb and long reflections on either side of the motorcar.
rect(K, L, 692, W, 12);
rect("#526477", L, 693, W, 5);
rect(T, L, 705, W, 20);
rect(INK, L, 724, W, 10);
line(MINT, 3, L, 725, X, 725);
for (let xx = floor(L / 75) * 75; xx < X; xx += 75) {
line(K, 3, xx, 703, xx + 8, 723);
}
for (let i = 0; i < 9; i++) {
ripples(736, BOT, [S, Y, B, MINT, V], 22, rnd(L, X), rnd(18, 52));
}
ripples(730, 947, [S, R, GOLD, C], 72, -116, 31);
ripples(730, 958, [GOLD, S, MINT], 61, 124, 33);
for (const side of [-1, 1]) {
for (let d = 260; d < X + 80; d += 237) {
lamp(side * d, 709, 0.73, true, K);
}
}
ngFinnedCar(-5, 806, 0.99);
glow(-214, 742, 42, S, 0.23);
glow(194, 755, 67, GOLD, 0.18);
poly(INK, 18, 877, 143, 864, 221, 895, 91, 910);
ngSuitcase(79, 887, 1.08, -0.08);
alpha(0.17, () => {
line(Y, 4, 38, 902, 117, 895);
line(S, 3, 54, 911, 106, 906);
});
rainLayer(80, C, 16, 0.1);

ngForeground("pelican");
motion.push(t => {
const pulse = 0.5 + 0.5 * sin(t * 3);
glow(45, 408, 101, S, 0.085 + 0.075 * pulse);
glow(-120, 818 + sin(t) * 6, 102, S, 0.04 + pulse * 0.06);
glow(194, 755, 58, GOLD, 0.08 + 0.03 * sin(t * 2));
});
}

function drawDawn() {
ngBackdrop("dawn");
// Low sun and hand-printed horizontal bands of morning haze.
glow(72, 493, 290, GOLD, 0.35);
ellipse(GOLD, 72, 493, 143, 143);
ellipse(LIGHT, 72, 492, 129, 129);
alpha(0.48, () => {
rect(GOLD, -54, 454, 252, 5);
rect(S, -57, 475, 258, 6);
rect(GOLD, -57, 493, 258, 8);
rect(S, -56, 512, 256, 10);
});
for (let i = 0; i < 20; i++) {
const xx = rnd(L - 80, X), yy = rnd(401, 532);
alpha(0.13, () => rect(C, xx, yy, rnd(24, 121), rnd(2, 5)));
}

// A thin distant shore leaves breathing room around the sun.
for (const side of [-1, 1]) {
let d = side < 0 ? 96 : 205;
while (d < X + 70) {
const w = rnd(12, 43);
const h = rnd(5, 32);
rect(V, side < 0 ? -d - w : d, 537 - h, w + 2, h + 3);
if (rnd(0, 1) > 0.7) {
line(N, 3, side * d, 537 - h, side * d, 523 - h);
}
d += w;
}
}
rect(V, L, 533, W, 5);
rect(grad(536, 689, [[0, B], [0.42, "#27606a"], [1, T]]), L, 536, W, 185);
rect(GOLD, L, 536, W, 4);
poly("#a8a69c", 47, 540, 101, 540, 164, 669, -45, 669);
ripples(540, 670, [B, MINT, V, C], 125, 0, W * 0.55);
ripples(540, 661, [GOLD, Y, LIGHT, S], 97, 72, 61);
for (let i = 0; i < 22; i++) {
const a = rnd(543, 630);
const width = rnd(9, 58) * (1 + (a - 540) / 100);
rect(pick([LIGHT, GOLD, S]), 70 + rnd(-35, 35) - width / 2, a, width, rnd(2, 4));
}

// Receding line of breakwater posts.
for (let d = 0; d < X + 220; d += 76) {
for (const side of [-1, 1]) {
const xx = side * (d + 177);
const yy = 574 + min(30, d * 0.04);
rect(N, xx - 5, yy - 28, 10, 36);
rect(C, xx - 5, yy - 28, 10, 5);
line(T, 4, xx - 4, yy + 10, xx + 18, yy + 12);
}
}
ngGull(-123, 385, 1.03, N, 0.1);
ngGull(-47, 429, 0.68, N, -0.19);
ngGull(146, 388, 0.56, RUST, -0.25);
ngGull(-178, 456, 0.53, V, 0.26);
ngGull(28, 373, 0.48, N, 0.18);

// Sloping seawall steps and roadway.
const slope = min(0.109, 51 / max(1, X));
const edge = (x, y) => y - x * slope;
function strip(y1, y2, color) {
poly(color, L, edge(L, y1), X, edge(X, y1),
X, edge(X, y2), L, edge(L, y2));
}
strip(604, 616, C);
strip(616, 631, V);
strip(631, 643, "#a8a69c");
strip(643, 661, N);
strip(661, 677, C);
strip(677, 698, "#526477");
strip(698, 710, Y);
strip(710, BOT + 90, "#37546b");
for (let xx = floor(L / 96) * 96; xx < X; xx += 96) {
line(N, 3, xx, edge(xx, 604), xx + 8, edge(xx + 8, 616));
line(N, 3, xx + 8, edge(xx + 8, 631), xx + 21, edge(xx + 21, 643));
line(N, 3, xx + 22, edge(xx + 22, 661), xx + 39, edge(xx + 39, 677));
}
line(LIGHT, 4, L, edge(L, 605), X, edge(X, 605));
line(INK, 5, L, edge(L, 709), X, edge(X, 709));

// Extra-long raking shadows across the asphalt.
for (let xx = floor(L / 233) * 233; xx < X + 240; xx += 233) {
const yy = edge(xx, 719);
poly(N, xx, yy, xx + 16, yy, xx - 163, yy + 156, xx - 204, yy + 163);
rect(K, xx - 4, yy - 39, 10, 40);
rect(C, xx - 4, yy - 35, 10, 9);
}
for (let xx = floor(L / 235) * 235; xx < X + 240; xx += 235) {
poly(C, xx, edge(xx, 888), xx + 142, edge(xx + 142, 888),
xx + 127, edge(xx + 127, 899), xx - 18, edge(xx - 18, 899));
}
for (let i = 0; i < 70; i++) {
const xx = rnd(L, X), yy = rnd(735, BOT);
const len = rnd(7, 49);
line(pick([T, N, "#526477"]), rnd(1.5, 3.8), xx, yy, xx + len, yy - len * slope);
}

ngRacingCoupe(-4, 824, 1.04);
glow(-147, 757, 50, S, 0.15);
line(C, 3.4, -220, 843, -192, 841);
line(GOLD, 3, -214, 855, -175, 851);
ngPaper(-124, 874, 1.04, -0.32);
alpha(0.65, () => {
path(null, "M-207 870Q-233 856 -218 840M-193 887Q-216 887 -224 877", C, 3);
});

ngForeground("dawn");
motion.push(t => {
for (let i = 0; i < 7; i++) {
const xx = 72 + 48 * sin(t + i * 2.2);
const yy = 547 + i * 7;
const a = 0.32 + 0.25 * sin(t * 2 + i);
alpha(a, () => {
ellipse(LIGHT, xx, yy, 9 + 6 * cos(t + i), 1.8);
});
}
glow(65, 659, 110, GOLD, 0.045 + 0.025 * sin(t));
});
}

function drawSmoker() {
ngBackdrop("smoker");
// Blue-black corrugated icehouse.
rect(grad(TOP, BOT, [[0, K], [0.34, N], [0.68, "#37546b"], [1, INK]]),
L, TOP, W, H);
rect("#37546b", L, 337, W, 393);
for (let xx = floor(L / 19) * 19; xx < X + 19; xx += 19) {
rect(N, xx, 337, 6, 392);
rect("#526477", xx + 7, 337, 2, 392);
}
for (let xx = floor(L / 178) * 178; xx < X + 178; xx += 178) {
rect(K, xx - 7, 317, 15, 422);
rect(T, xx - 4, 330, 5, 371);
line(INK, 10, xx, 333, xx + 89, 408, xx + 178, 333);
ngWindow(xx + 24, 427, 128, 77, K, "#27606a", false);
for (let j = 0; j < 3; j++) {
rect(N, xx + 54 + j * 31, 428, 4, 75);
}
alpha(0.24, () => {
poly(MINT, xx + 27, 431, xx + 67, 431, xx + 146, 559, xx + 107, 559);
});
}
rect(INK, L, 327, W, 14);
rect(INK, L, 512, W, 11);
rect(T, L, 525, W, 10);
rect(K, L, 650, W, BOT - 650);
ngTubeSign(-163, 411, 112, 63, "ICE", MINT, N);
line(K, 8, 117, 329, 117, 381, 181, 381, 181, 454);
line("#526477", 3, 121, 333, 121, 377, 187, 377);
ngSmoke(-128, 642, 1.4, MINT, 1);
ngSmoke(103, 621, 1.5, C, -1);
ngSmoke(24, 572, 0.95, MINT, 1);
ngIceBlock(174, 637, 0.98);
ngIceBlock(205, 593, 0.85);
ngIceBlock(225, 647, 0.89);
ngIceBlock(-209, 651, 0.82);

// Crowd at the back of the ring.
ngSpectators(693, 1.16, L - 65, X + 55, true, false);
ngSpectators(737, 1.35, L - 80, X + 70, false, false);

// Ring canvas and corner hardware.
poly(INK, -174, 679, 174, 679, 319, 861, 298, 929, -298, 929, -319, 861);
poly(V, -167, 686, 167, 686, 307, 856, -307, 856);
poly("#a8a69c", -158, 692, 158, 692, 287, 846, -287, 846);
poly("#526477", -158, 692, -110, 692, -196, 846, -287, 846);
poly("#526477", 158, 692, 110, 692, 196, 846, 287, 846);
line(C, 4, -153, 696, 153, 696, 281, 843, -281, 843, -153, 696);
rect(RUST, -302, 858, 604, 62);
rect(Y, -302, 861, 604, 6);
rect(INK, -302, 907, 604, 12);
for (const side of [-1, 1]) {
rect(INK, side * 168 - 9, 553, 18, 151);
rect(R, side * 168 - 6, 558, 12, 127);
ellipse(C, side * 168, 556, 9, 5);
for (let j = 0; j < 3; j++) {
const yy = 578 + j * 45;
rect(INK, side * 168 - 13, yy - 8, 26, 17);
rect(Y, side * 168 - 9, yy - 5, 18, 10);
line(INK, 8, side * 168, yy, side * 296, yy + 157);
line(j === 1 ? C : R, 4.5, side * 168, yy, side * 296, yy + 157);
}
}
for (let j = 0; j < 3; j++) {
const yy = 578 + j * 45;
line(INK, 8, -168, yy, 0, yy + 5, 168, yy);
line(j === 1 ? C : R, 4, -168, yy, 0, yy + 5, 168, yy);
}

// Single bell shade throwing a cone down through the smoke.
alpha(0.15, () => {
poly(GOLD, -55, 402, 55, 402, 224, 791, -224, 791);
});
alpha(0.12, () => {
poly(C, -36, 402, 36, 402, 154, 756, -154, 756);
});
glow(0, 576, 255, GOLD, 0.17);
ellipse("#b77d56", 0, 788, 155, 47);
ellipse(Y, 0, 781, 137, 41);
alpha(0.24, () => stipple(-121, 754, 242, 57, 114, C, 1.8, 0.5));
ngLamp(0, 374, 1.04, 282, "#37546b");

// Offset stances and contrasting trunks keep the fighters readable.
ngFighter(-87, 810, 1.02, 1, "#b87955", RUST, R, C, K);
ngFighter(89, 818, 1.07, -1, "#975f43", "#853e36", N, GOLD, INK);

// Near ropes sit below the hands.
line(INK, 10, -309, 759, 0, 767, 309, 759);
line(R, 5.5, -309, 759, 0, 767, 309, 759);
line(INK, 10, -309, 817, 0, 825, 309, 817);
line(C, 5, -309, 817, 0, 825, 309, 817);
for (const side of [-1, 1]) {
rect(INK, side * 244 - 12, 699, 24, 175);
rect(RUST, side * 244 - 7, 706, 14, 147);
ellipse(C, side * 244, 703, 12, 6);
}
ngSpectators(933, 1.17, L - 70, X + 70, true, true);
ngSpectators(1003, 1.49, L - 80, X + 80, false, true);

ngForeground("smoker");
motion.push(t => {
glow(0, 406, 105, GOLD, 0.12 + 0.03 * sin(t * 2));
for (let i = 0; i < 8; i++) {
const xx = 68 * sin(i * 4.1 + t);
const yy = 449 + i * 15 + 5 * sin(t * 2 + i);
alpha(0.15 + 0.12 * cos(t + i), () => ellipse(C, xx, yy, 1.8, 2.4));
}
});
}

function drawKingCake() {
ngBackdrop("kingcake");
// Seen from inside the bakery, looking past the display to the street.
skyline(561, "#37546b", 0.44, false);
rect("#a8a69c", L, 567, W, BOT - 567);
rect("#526477", L, 587, W, 95);
rect(C, L, 578, W, 9);
rect(Y, L, 652, W, 5);

// A row of colourful narrow houses, each with gable and porch.
for (let a = floor(L / 139) * 139 - 139; a < X + 139; a += 139) {
const wall = pick([S, MINT, "#b77d56", C, "#526477"]);
const trim = pick([G, T, RUST, N]);
const yy = rnd(420, 456);
rect(INK, a + 2, yy, 135, 578 - yy);
rect(wall, a + 7, yy + 5, 125, 565 - yy);
poly(INK, a - 3, yy + 9, a + 69, yy - 51, a + 142, yy + 9);
poly(wall, a + 10, yy + 4, a + 69, yy - 39, a + 129, yy + 4);
line(C, 5, a + 6, yy + 5, a + 69, yy - 43, a + 133, yy + 5);
ellipse(trim, a + 69, yy - 13, 12, 12);
ellipse(GOLD, a + 69, yy - 13, 7, 7);
rect(trim, a + 7, yy + 10, 125, 7);
ngWindow(a + 15, yy + 25, 33, 57, trim, Y, true);
ngWindow(a + 91, yy + 25, 33, 57, trim, N, false);
rect(trim, a + 52, yy + 22, 34, 544 - yy);
rect(C, a + 58, yy + 27, 22, 38);
rect(trim, a + 67, yy + 27, 3, 38);
rect(trim, a + 58, yy + 45, 22, 3);
rect(INK, a + 2, 550, 136, 9);
rect(C, a + 8, 559, 122, 7);
rect(INK, a + 17, 566, 104, 6);
for (const xx of [a + 10, a + 126]) {
rect(C, xx, yy + 12, 6, 539 - yy);
}
}
ngBunting(323, 39, 42, -147);
ngBunting(360, 36, 35, -40);

// Parked delivery van and festival streamers.
ngBakeryVan(-5, 643, 1.02);
for (const side of [-1, 1]) {
for (let d = 239; d < X + 68; d += 264) {
lamp(side * d, 603, 0.57, false, T);
}
}

// Timber shopfront frames the view.
for (const side of [-1, 1]) {
for (let d = 234; d < X + 55; d += 268) {
const xx = side * d;
rect(INK, xx - 16, 313, 32, 386);
rect(G, xx - 10, 320, 20, 371);
rect(MINT, xx - 7, 324, 4, 350);
rect(Y, xx + 6, 324, 3, 350);
}
}
rect(INK, L, 307, W, 17);
rect(G, L, 312, W, 9);
rect(Y, L, 321, W, 4);
alpha(0.085, () => {
for (let xx = floor(L / 260) * 260; xx < X + 260; xx += 260) {
poly(LIGHT, xx, 327, xx + 47, 327, xx - 81, 647, xx - 110, 647);
}
});

// Deep counter with painted tiles and a brass display rail.
rect(INK, L, 645, W, BOT - 645);
rect(T, L, 653, W, BOT - 653);
rect(Y, L, 652, W, 8);
rect(C, L, 665, W, 8);
for (let xx = floor(L / 57) * 57; xx < X + 57; xx += 57) {
for (let j = 0; j < 6; j++) {
const yy = 676 + j * 53;
rect(j % 2 ? "#27606a" : G, xx + 2, yy + 2, 53, 49);
poly(T, xx + 28, yy + 6, xx + 49, yy + 26, xx + 28, yy + 46, xx + 7, yy + 26);
if ((floor(xx / 57) + j) % 3 === 0) {
star(xx + 28, yy + 26, 9, Y, 4, 0.36, 0);
}
}
}
rect(K, L, 920, W, BOT - 920);
rect("#b77d56", L, 919, W, 11);
rect(Y, L, 919, W, 4);

// A handful of Carnival beads behind the platter.
for (const side of [-1, 1]) {
for (let i = 0; i < 24; i++) {
const a = i * 0.18;
const xx = side * (198 + 42 * cos(a));
const yy = 800 + 70 * sin(a);
ellipse(INK, xx, yy, 7, 7);
ellipse(i % 3 === 0 ? V : i % 3 === 1 ? G : GOLD, xx - 1, yy - 1, 5.5, 5.5);
ellipse(C, xx - 2, yy - 3, 1.5, 1.5);
}
}

ngKingCake(0, 765, 1);
// Small display card, kept below the hero icing.
at(2, 902, 1, () => {
path(INK, "M-96 -24H96L107 13H-104Z");
path(C, "M-91 -20H91L99 9H-98Z");
letters("KING CAKES", 0, -15, 162, 20, R, 2, 0);
});

ngForeground("kingcake");
motion.push(t => {
const a = 0.5 + 0.5 * sin(t * 2);
alpha(0.18 + a * 0.68, () => {
star(-92, 733, 7 + a * 6, LIGHT, 4, 0.25, 0);
});
alpha(0.87 - 0.65 * a, () => {
star(117, 789, 12 - a * 5, LIGHT, 4, 0.25, 0);
});
});
}

function drawTrombone() {
ngBackdrop("trombone");
skyline(677, N, 0.58, true);
rect(grad(664, BOT, [[0, T], [0.5, N], [1, K]]), L, 664, W, BOT - 664);

// Adjacent apartment fronts disappear into the dark.
for (const side of [-1, 1]) {
let d = 175;
while (d < X + 164) {
const w = rnd(122, 177);
const xx = side < 0 ? -d - w : d;
const yy = rnd(327, 394);
rect(INK, xx - 5, yy - 5, w + 10, 797 - yy);
rect(pick([T, N, "#27606a"]), xx, yy, w, 778 - yy);
for (let v = yy + 18; v < 774; v += 18) {
rect(K, xx, v, w, 3);
}
rect(K, xx - 7, yy, w + 14, 14);
rect("#526477", xx, yy + 4, w, 3);
for (let j = 0; j < 2; j++) {
const wy = yy + 54 + j * 157;
const lit = rnd(0, 1) > 0.46;
ngWindow(xx + 31, wy, w - 62, 94, K, lit ? Y : N, lit);
for (const s of [-1, 1]) {
const sx = s < 0 ? xx + 11 : xx + w - 27;
rect(INK, sx, wy - 2, 16, 99);
for (let m = 0; m < 9; m++) rect(T, sx + 2, wy + 5 + 10 * m, 12, 3);
}
}
d += w;
}
}

// Central clapboard porch.
rect(INK, -189, 318, 378, 490);
rect("#27606a", -179, 326, 358, 472);
for (let yy = 345; yy < 798; yy += 17) {
rect(T, -179, yy, 358, 4);
rect("#37546b", -179, yy + 4, 358, 2);
}
rect(INK, -213, 302, 426, 26);
rect("#526477", -204, 306, 408, 6);
rect(T, -199, 319, 398, 7);
rect(INK, -192, 331, 384, 15);
for (let xx = -175; xx <= 175; xx += 25) {
rect(INK, xx, 341, 10, 14);
}
for (const side of [-1, 1]) {
const xx = side * 160;
rect(INK, xx - 15, 342, 30, 453);
rect("#37546b", xx - 10, 352, 20, 437);
rect(MINT, xx - 7, 357, 4, 419);
rect(K, xx + 4, 357, 6, 419);
rect(INK, xx - 23, 348, 46, 15);
rect("#526477", xx - 20, 355, 40, 7);
rect(INK, xx - 22, 763, 44, 30);
rect("#526477", xx - 18, 765, 36, 5);
}

// Recessed door, high fanlight and amber glass sidelights.
rect(INK, -131, 410, 262, 392);
rect("#526477", -124, 415, 248, 379);
rect(T, -117, 422, 234, 365);
rect(INK, -84, 461, 168, 336);
rect(RUST, -76, 472, 152, 313);
rect("#975f43", -69, 479, 138, 301);

path(INK, "M-82 470V450Q-78 402 0 402Q78 402 82 450V470Z");
path(Y, "M-74 462V450Q-68 413 0 413Q68 413 74 450V462Z");
path(GOLD, "M-64 455Q-57 420 0 420Q57 420 64 455Z");
for (const xx of [-59, -33, 0, 33, 59]) {
const yy = 420 + 31 * (xx / 63) * (xx / 63);
line(K, 4, 0, 462, xx, yy);
}
rect(INK, -84, 460, 168, 10);

for (const side of [-1, 1]) {
const xx = side < 0 ? -111 : 87;
rect(INK, xx - 3, 473, 30, 226);
rect(Y, xx + 1, 478, 22, 211);
rect(GOLD, xx + 5, 482, 10, 198);
for (let j = 0; j < 5; j++) {
const yy = 484 + j * 40;
line(RUST, 3.5, xx + 2, yy, xx + 22, yy + 35);
line(RUST, 3.5, xx + 22, yy, xx + 2, yy + 35);
rect(K, xx, yy + 35, 24, 4);
}
rect(K, xx - 2, 704, 28, 67);
rect(T, xx + 2, 709, 20, 57);
}
for (const a of [-58, 5]) {
rect(INK, a, 489, 53, 120);
rect(RUST, a + 4, 493, 45, 112);
rect("#975f43", a + 9, 499, 35, 98);
rect(INK, a, 627, 53, 135);
rect(RUST, a + 4, 631, 45, 127);
rect("#975f43", a + 9, 637, 35, 113);
line("#b77d56", 3, a + 6, 600, a + 6, 496, a + 46, 496);
}
rect(INK, 48, 595, 14, 43);
rect(Y, 51, 598, 8, 35);
ellipse(INK, 56, 609, 10, 10);
ellipse(GOLD, 55, 607, 7, 7);
ellipse(LIGHT, 53, 605, 2.5, 2.5);
ellipse(K, 55, 626, 2.5, 4);
alpha(0.1, () => stipple(-66, 482, 132, 287, 148, Y, 1.8, 0.45));

// Porch light and its narrow triangular pool.
alpha(0.135, () => {
poly(GOLD, -19, 399, 19, 399, 134, 786, -144, 786);
});
glow(0, 421, 173, GOLD, 0.21);
line(INK, 6, 0, 343, 0, 367);
path(INK, "M-12 358H12L25 372L20 397L11 409H-11L-20 397L-25 372Z");
path(Y, "M-18 375H18L14 395L8 402H-8L-14 395Z");
path(LIGHT, "M-10 376H10L8 395L3 399H-3L-8 395Z");
line(INK, 4, -20, 373, 20, 373);
line(K, 3, -10, 375, -6, 400);
line(K, 3, 10, 375, 6, 400);
ellipse(GOLD, 0, 404, 9, 3);
glow(0, 388, 75, GOLD, 0.22);

// Threshold, boards and worn steps.
rect(K, -181, 779, 362, 29);
rect("#b77d56", -127, 778, 254, 10);
poly("#526477", -172, 788, 172, 788, 204, 812, -204, 812);
poly("#a8a69c", -99, 789, 95, 789, 122, 809, -118, 809);
for (let j = 0; j < 4; j++) {
const yy = 811 + j * 29, half = 203 + j * 17;
poly(INK, -half, yy, half, yy, half + 17, yy + 29, -half - 17, yy + 29);
poly("#526477", -half, yy, half, yy, half + 14, yy + 11, -half - 14, yy + 11);
poly(T, -half - 14, yy + 12, half + 14, yy + 12,
half + 14, yy + 27, -half - 14, yy + 27);
line(MINT, 3, -half, yy, half, yy);
line(INK, 3, -half - 10, yy + 11, half + 10, yy + 11);
}
rect(INK, L, 928, W, BOT - 928);
for (let xx = floor(L / 87) * 87; xx < X + 80; xx += 87) {
line(T, 3, xx, 931, xx - 27, BOT);
}

// Iron rails, cast shadows and a few fallen leaves.
for (const side of [-1, 1]) {
for (let j = 0; j < 4; j++) {
const xx = side * (168 + j * 23);
const yy = 791 + j * 33;
line(INK, 7, xx, yy - 92, xx, yy + 15);
line("#526477", 2.8, xx - 2, yy - 89, xx - 2, yy + 9);
ellipse(INK, xx, yy - 94, 8, 8);
ellipse("#526477", xx - 2, yy - 97, 3, 3);
}
line(INK, 12, side * 165, 695, side * 249, 814);
line("#526477", 3, side * 163, 692, side * 247, 811);
poly(K, side * 166, 808, side * 188, 808, side * 290, 927, side * 234, 927);
}
for (let i = 0; i < 21; i++) {
const xx = rnd(L, X), yy = rnd(824, 926);
if (abs(xx) > 120) ellipse(pick([Y, RUST, OLIVE]), xx, yy, rnd(4, 9), 2.8, rnd(-1, 1));
}

// The unattended case is the only object on the landing.
poly(INK, -78, 794, 11, 797, -74, 859, -175, 871, -139, 842);
ngCase(-38, 797, 1.015, -0.065);
ngCat(101, 854, 1.16);
alpha(0.14, () => {
ellipse(GOLD, -23, 808, 71, 6);
});
ngForeground("trombone");
motion.push(t => {
const flicker = 0.15 + 0.018 * sin(t * 3) + 0.012 * sin(t * 7);
glow(0, 388, 105, GOLD, flicker);
glow(-29, 501, 80, GOLD, 0.027 + 0.014 * sin(t * 2));
});
}
const drawers = {
pool: drawPool,
pelican: drawPelican,
dawn: drawDawn,
smoker: drawSmoker,
kingcake: drawKingCake,
trombone: drawTrombone,
title: drawTitle,
quarter: drawQuarter,
river: drawRiver,
bayou: drawBayou,
fair: drawFair,
parade: drawParade,
heat: drawHeat,
wake: drawWake
};
drawers[id]();
function frameAndType() {
const border = min(W, H) * 0.027;
const bx = L + border;
const by = TOP + border;
const bw = W - border * 2;
const bh = H - border * 2;
const maxWidth = min(W * 0.84, 1160);
const normalized = normalizeText(title);
const lines = normalized.split(/\r?\n/).filter(s => s.trim().length);
let titleHeight = min(135 + extra * 0.085, W * 0.19);
const gap = 13;
const arch = min(20, W * 0.025);
const titleTop = TOP + max(border + 28, H * 0.061);
let currentY = titleTop;
if (lines.length) {
titleHeight = min(titleHeight, (H * 0.225 - (lines.length - 1) * gap) / lines.length);
titleHeight = max(8, titleHeight);
for (const str of lines) {
let length = -0.92;
for (const ch of Array.from(str)) length += glyphWidth(ch) + 0.92;
const w = min(maxWidth, length * titleHeight * 0.119);
const h = min(titleHeight, w / max(1, length) * 16.5);
const a = min(arch, h * 0.16);
letters(str, 0, currentY, w, h, C, 0.92, a, "display");
currentY += h + gap + a * 0.67;
}
}
if (subtitle) {
const str = normalizeText(subtitle).replace(/\s+/g, " ").trim();
if (str) {
const len = Array.from(str).reduce((sum, ch) => sum + glyphWidth(ch) + 3.45, -3.45);
const h = min(23 + extra * 0.018, W * 0.031, W * 0.73 / max(1, len) * 12.6);
const w = min(W * 0.73, len * h * 0.106);
const y = currentY + (lines.length ? 13 : 6);
const pad = min(29, W * 0.027);
const half = w / 2 + pad;
const hh = h + 17;
path(N,
`M${-half - 13} ${y - 8}H${half + 13}L${half + 3} ${y - 8 + hh / 2}L${half + 13} ${y - 8 + hh}H${-half - 13}L${-half - 3} ${y - 8 + hh / 2}Z`);
line(Y, 1.6, -half, y - 5, half, y - 5);
line(Y, 1.6, -half, y + h + 6, half, y + h + 6);
letters(str, 0, y, w, h, C, 3.45);
for (const side of [-1, 1]) {
star(side * (w / 2 + pad * 0.56), y + h / 2, 4, GOLD, 4, 0.35);
}
}
}
const fade = grad(BOT - 132, BOT, [[0, "#081f2300"], [1, "#081f239c"]]);
rect(fade, L, BOT - 132, W, 132);
c.save();
c.lineJoin = "miter";
c.strokeStyle = C;
c.lineWidth = 2.5;
c.strokeRect(bx, by, bw, bh);
c.lineWidth = 1.1;
c.strokeStyle = Y;
c.strokeRect(bx + 7, by + 7, bw - 14, bh - 14);
for (const sx of [-1, 1]) {
for (const sy of [-1, 1]) {
const x = sx < 0 ? bx + 7 : bx + bw - 7;
const y = sy < 0 ? by + 7 : by + bh - 7;
const dx = -sx;
const dy = -sy;
line(C, 1.8, x + dx * 34, y, x + dx * 15, y,
x + dx * 15, y + dy * 15, x, y + dy * 15, x, y + dy * 34);
star(x + dx * 8, y + dy * 8, 4.8, Y, 4, 0.42);
}
}
c.restore();
const oy = BOT - border - 38;
const ow = min(151, W * 0.185);
at(0, oy, 1, () => {
for (const side of [-1, 1]) {
line(Y, 1.8, side * 46, -2, side * ow, -2);
line(C, 0.9, side * 48, 3, side * (ow - 12), 3);
star(side * (ow + 8), -2, 4.1, C, 4, 0.37);
ellipse(Y, side * 40, -2, 2.4);
}
crescent(-16, -1, 0.52, C, -0.32);
fleur(13, 0, 0.66, GOLD);
star(0, -14, 3, C, 4, 0.28);
});
}
c = finish.getContext("2d");
setup();
const edge = c.createLinearGradient(L, 0, X, 0);
edge.addColorStop(0, "#07182455");
edge.addColorStop(0.16, "#07182400");
edge.addColorStop(0.84, "#07182400");
edge.addColorStop(1, "#07182455");
rect(edge, L, TOP, W, H);
const upper = grad(TOP, TOP + H * 0.34, [
[0, "#071a3099"], [0.55, "#071a3033"], [1, "#071a3000"]
]);
rect(upper, L, TOP, W, H * 0.34);
stipple(L, TOP, W, H * 0.49, floor(W * 2.8), C, 1.7, true);
stipple(L, BOT - H * 0.32, W, H * 0.32, floor(W * 1.5), K, 2.1, false);
frameAndType();
c.save();
c.setTransform(1, 0, 0, 1, 0, 0);
grain(c, width, height, 0.21);
c.restore();
return function render(ctx, time) {
c = ctx;
const t = ((time % 1) + 1) % 1 * TAU;
c.save();
c.setTransform(1, 0, 0, 1, 0, 0);
c.globalAlpha = 1;
c.globalCompositeOperation = "source-over";
c.shadowBlur = 0;
c.shadowColor = "transparent";
if ("filter" in c) c.filter = "none";
c.clearRect(0, 0, width, height);
setup();
sky(t);
c.setTransform(1, 0, 0, 1, 0, 0);
c.drawImage(scene, 0, 0);
setup();
for (let i = 0; i < motion.length; i++) motion[i](t);
c.setTransform(1, 0, 0, 1, 0, 0);
c.drawImage(finish, 0, 0);
c.restore();
};
}
function poster(canvas, id, opts) {
if (!canvas || typeof canvas.getContext !== "function") {
throw new TypeError("GPTART.poster requires a Canvas 2D canvas.");
}
if (!canvas.width || !canvas.height) return;
opts = opts || {};
id = Object.prototype.hasOwnProperty.call(DEFAULTS, id) ? id : "title";
const title = opts.title == null ? DEFAULTS[id][0] : String(opts.title);
const subtitle = opts.subtitle == null ? DEFAULTS[id][1] : String(opts.subtitle);
const seed = opts.seed == null ? 1984 : opts.seed;
const time = Number.isFinite(opts.time) ? opts.time : 0;
const ctx = canvas.getContext("2d");
if (!ctx) throw new Error("Canvas 2D context unavailable.");
const key = JSON.stringify([
canvas.width, canvas.height, id, title, subtitle, String(seed)
]);
let entry = cache.get(canvas);
if (!entry || entry.key !== key) {
entry = {
key: key,
render: createPoster(canvas, id, title, subtitle, seed)
};
cache.set(canvas, entry);
}
entry.render(ctx, time);
return canvas;
}
global.GPTART = Object.freeze({
poster: poster,
grain: grain,
PAL: PAL
});
})(window);
