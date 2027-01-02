/* LAGNIAPPE — core.js : input, vehicles, pedestrians, combat, the heat. */
(function () {
'use strict';
const G = window.G, W = G.W, T = W.T, TT = W.TT;
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const angd = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const dist2 = (a, b) => { const dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; };
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
function sfx(n, o) { try { window.AudioSys && window.AudioSys.sfx(n, o); } catch (e) {} }
function sfxAt(n, x, y, vol) { const p = G.player, d = Math.hypot(x - p.x, y - p.y); if (d > 700) return; sfx(n, { vol: (vol || 1) * clamp(1 - d / 700, 0, 1), pan: clamp((x - p.x) / 400, -1, 1) }); }
// Shared across every blocked-traffic vehicle (trafficTick below): a plain wall-clock cooldown
// (not dt-decremented, since many vehicles call into this in the same frame) so only one
// "stopped in traffic" horn can sound at a time city-wide, instead of every blocked car within
// earshot honking independently over the top of DJ/mission dialogue.
let lastTrafficHonk = -1e9;
function trafficHorn(v) {
  const t = performance.now(), talking = window.AudioSys?.speechActive();
  if (G.downing || t-lastTrafficHonk < (talking ? 6000 : 3000)) return;
  lastTrafficHonk = t;
  sfxAt('horn',v.x,v.y,talking ? .15 : .5);
}
// Stings (fail/unlock/pass/etc.) live in AudioSys's STING table, a separate playback path from SFX —
// sfx('fail')/sfx('unlock') silently no-op since those names aren't in the SFX table. Callers that want
// a sting (the UI "insufficient funds" buzz, the body-shop/payphone "unlock" chime) use this instead.
function sting(n) { try { window.AudioSys && window.AudioSys.sting(n); } catch (e) {} }
G.util = { clamp, angd, dist2, rand, pick, sfx, sfxAt, sting };

/* ---------------- state ---------------- */
const S = G.S = { money: 40, heat: 0, heatT: 0, mi: 0, flags: {}, dbl: [], time: 9, timeLock: null, parade: false, wpn: { fist: 1, pistol: 0, shotgun: 0, smg: 0 }, cur: 'fist', stats: { cars: 0, dist: 0 } };
// Stage Two is set in 1993, years after the World's Fair closed and its grounds became the
// Ernest N. Morial Convention Center; this flips map-facing labels/decor without touching the
// shared geometry, and only on Stage Two's map (the 1984-85 Act One/Two map is unaffected).
G._m29i = -1;
G.era93 = function () { if (G._m29i < 0 && G.MISSIONS) G._m29i = G.MISSIONS.findIndex(d => d.id === 'm29'); return G._m29i >= 0 && S.mi >= G._m29i; };
const P = G.player = { x: 0, y: 0, a: 0, r: 7, hp: 100, car: null, cd: 0, anim: 0, punchT: 0, moving: false, inv: 0, dead: false };

function resetExertion84(p) {
  p.stamina = 100;
  p.sprinting = false;
  p.exhausted = false;
  p.sprintRamp = 0;
  p.fatigue84 = 0;
  p.rest84 = 0;
  p.pant84 = 0;
  p.footPhase84 = 0;
  p.stepT = 0;
  p.anim = 0;
}

function pace84(p) {
  const r = p.sprintRamp || 0;
  return 64 + 64 * r * r * (3 - 2 * r) - 12 * (p.fatigue84 || 0);
}

function exertion84(p, dt, want, dist, reverse = false) {
  if (!(dt > 0) || p.dead) return;
  const moving = dist > 0.0001 && !p.car;
  const active = moving && want && !reverse && !p.exhausted;
  p.sprinting = active;

  p.sprintRamp = !moving || reverse ? 0 : active
    ? Math.min(1, p.sprintRamp + dt / 1.35)
    : Math.max(0, p.sprintRamp - dt / 0.38);

  if (active) {
    p.rest84 = 0.75;
    p.stamina = Math.max(0, p.stamina - 12.5 * dt);

    if (p.stamina < 0.00001) {
      p.stamina = 0;
      p.exhausted = true;
      p.sprinting = false;
      p.pant84 = 0;
    }
  } else {
    const recover = Math.max(0, dt - p.rest84);
    p.rest84 = Math.max(0, p.rest84 - dt);
    p.stamina = Math.min(100, p.stamina + recover * (moving ? 10 : 16));
    if (p.stamina >= 35 - 1e-6) p.exhausted = false;
  }

  const strain = p.exhausted ? 1 : 0;
  p.fatigue84 += (strain - p.fatigue84) * (1 - Math.exp(-dt * 5));

  if (p.exhausted && !p.car) {
    p.pant84 -= dt;
    if (p.pant84 <= 0) {
      sfx('pant84', { vol: 0.38 - 0.004 * p.stamina });
      p.pant84 = 0.76 + 0.008 * p.stamina;
    }
  }

  p.stepT = Math.max(0, p.stepT - dt);
  if (!moving) return;

  const speed = dist / dt;
  const step = (10 + 0.18 * speed) * (1 - 0.11 * p.fatigue84);
  const advance = dist / step;
  const last = p.footPhase84;
  p.footPhase84 = (last + (reverse ? -advance : advance) + 2) % 2;
  p.anim += advance * Math.PI * 0.88;

  if (Math.floor(last) !== Math.floor(p.footPhase84) && !p.stepT) {
    p.stepT = 0.13;
    sfx('step', { vol: speed > 96 ? 0.34 : 0.25 });
  }
}

G.resetExertion84 = resetExertion84;
resetExertion84(P);

G.vehicles = []; G.peds = []; G.pickups = []; G.parts = []; G.tracers = []; G.bubbles = []; G.vendors = []; G.toasts = [];
G.riverCraft = [];
G.resetProps84 = resetProps84;
resetProps84();
G.tire84 = { now: 0, tick: 0, first: 0, next: 0, cap: 2048,
  data: new Float32Array(2048 * 10), cars: new WeakMap() };
G.cam = { x: 0, y: 0, zoom: 0, shake: 0, vw: 800, vh: 800 };
const WEAPON = {
  fist: { name: 'Fists', melee: true, rate: .38, dmg: 14, range: 24 },
  pistol: { name: '.38 Special', rate: .36, dmg: 30, range: 330, spread: .035, n: 1, snd: 'shot' },
  shotgun: { name: 'Pump 12-Gauge', rate: .85, dmg: 17, range: 210, spread: .16, n: 6, snd: 'shotgun' },
  smg: { name: 'Machine Pistol', rate: .095, dmg: 15, range: 300, spread: .075, n: 1, snd: 'smg' },
  sicem: { name: "Sic 'Em", sic: true }
};
G.WEAPON = WEAPON;

/* ---------------- input ---------------- */
const I = G.input = { mx: 0, my: 0, fire: false, brake: false, act: false, swap: false, radio: false, lights: false, src: 'kb', keys: {}, joy: null, up: false, down: false, left: false, right: false };

// Remappable core action keys (movement/attack/interact). Arrow keys and the
// other secondary binds below stay hardcoded as permanent alternates so
// default behavior is unaffected by a custom keymap.
const KEYMAP_DEFAULT = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', fire: 'KeyJ', act: 'KeyF' };
const KEYMAP_LS_KEY = 'lagniappe84.keymap';
function loadKeymap() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEYMAP_LS_KEY)); } catch (e) {}
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) saved = null;
  return Object.assign({}, KEYMAP_DEFAULT, saved || {});
}
G.KEYMAP_DEFAULT = KEYMAP_DEFAULT;
G.KEYMAP = loadKeymap();
G.keymapCodeToAction = function (code) {
  for (const action in G.KEYMAP) if (G.KEYMAP[action] === code) return action;
  return null;
};
G.setKeymapBind = function (action, code) {
  if (!(action in KEYMAP_DEFAULT)) return false;
  G.KEYMAP[action] = code;
  try { localStorage.setItem(KEYMAP_LS_KEY, JSON.stringify(G.KEYMAP)); } catch (e) {}
  return true;
};
G.keyLabel = function (action) {
  const code = G.KEYMAP[action];
  return code ? code.replace(/^Key/, '').replace(/^Arrow/, '') : '—';
};

function bindInput(canvas) {
  const arrowMap = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  addEventListener('keydown', e => {
    const action = arrowMap[e.code] || G.keymapCodeToAction(e.code);
    if (e.repeat) { if (action || e.code === 'Space') e.preventDefault(); return; }
    if (G.UI && G.UI.keydown) { const used = G.UI.keydown(e); if (used) { if (used !== 'native') e.preventDefault(); return; } } // A11Y: 'native' = a menu is open, leave Tab / Enter / Space to the browser
    I.src = 'kb'; I.keys[e.code] = true;
    if (action === 'up' || action === 'down' || action === 'left' || action === 'right') { I[action] = true; e.preventDefault(); }
    if (action === 'act' || e.code === 'Enter') I.act = true;
    if (action === 'fire' || e.code === 'ControlLeft' || e.code === 'KeyK') I.fire = true;
    if (e.code === 'Space') { I.brake = true; e.preventDefault(); }
    if (e.code === 'KeyQ' || e.code === 'KeyE') I.swap = true;
    if (e.code === 'KeyR') I.radio = true;
    if (e.code === 'KeyL') I.lights = true;
    if (e.code === 'KeyG') I.sic = true;
  });
  addEventListener('keyup', e => {
    I.keys[e.code] = false;
    const action = arrowMap[e.code] || G.keymapCodeToAction(e.code);
    if (action === 'up' || action === 'down' || action === 'left' || action === 'right') I[action] = false;
    if (action === 'fire' || e.code === 'ControlLeft' || e.code === 'KeyK') I.fire = false;
    if (e.code === 'Space') I.brake = false;
  });
  addEventListener('blur', () => {
    I.up = I.down = I.left = I.right = false;
    I.fire = I.brake = false;
    I.keys.ShiftLeft = false;
    I.keys.ShiftRight = false;
    I.sprint84 = false;
    I.joy = null;
  });
  // floating joystick: any touch on the play field
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') { if (G.state === 'play') { I.fire = true; I.src = 'kb'; } return; }
    if (!I.joy) { I.joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY }; I.src = 'touch'; try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => { if (I.joy && e.pointerId === I.joy.id) { I.joy.x = e.clientX; I.joy.y = e.clientY; const dx = I.joy.x - I.joy.ox, dy = I.joy.y - I.joy.oy, d = Math.hypot(dx, dy); if (d > 56) { I.joy.ox = I.joy.x - dx / d * 56; I.joy.oy = I.joy.y - dy / d * 56; } } });
  const end = e => { if (e.pointerType === 'mouse') { I.fire = false; return; } if (I.joy && e.pointerId === I.joy.id) I.joy = null; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
}
function readMove() {
  if (I.joy) { const dx = I.joy.x - I.joy.ox, dy = I.joy.y - I.joy.oy, d = Math.hypot(dx, dy); if (d < 7) { I.mx = I.my = 0; } else { const m = Math.min(1, d / 48); I.mx = dx / d * m; I.my = dy / d * m; } I.src = 'touch'; }
  else if (I.src === 'touch') { I.mx = I.my = 0; }
  else if (I.src === 'pad') { I.mx = I.padX || 0; I.my = I.padY || 0; } /* GAMEPAD: left stick, polled and dead-zoned in ui.js */
  else { I.mx = (I.right ? 1 : 0) - (I.left ? 1 : 0); I.my = (I.down ? 1 : 0) - (I.up ? 1 : 0); }
  /* TOUCH: in a car the left-thumb steering zone owns steering (I.steerV, -1..1, already dead-zoned and curved in ui.js); the right-side drag gives throttle only */
  const inCar = !!(G.player && G.player.car); /* TOUCH */

  if (I.joy) {
    const j = I.joy;
    const reach = Math.hypot(j.x - j.ox, j.y - j.oy);
    j.fast84 = !inCar && reach >= (j.fast84 ? 46 : 53);
  }

  I.sprint84 = !inCar && !!(I.joy ? I.joy.fast84 :
    I.src === 'pad' ? !!I.padRun : I.src === 'kb' && (I.keys.ShiftLeft || I.keys.ShiftRight));

  document.body.classList.toggle('car', inCar); /* TOUCH: CSS shows the steering zone and HANDBRAKE only in a car */
  if (!inCar) { I.gas = false; I.touchHB = false; if (I.src === 'touch') I.brake = false; }
  if (inCar && I.src === 'touch') { I.mx = I.steerV || 0; I.steerDirect = true; } else I.steerDirect = false; /* TOUCH */
}
G.bindInput = bindInput;

/* ---------------- vehicles ---------------- */
const SPEC = {
  sedan: { L: 46, Wd: 22, max: 245, acc: 190, turn: 2.5, grip: 7, hp: 150, mass: 1 },
  taxi: { L: 46, Wd: 22, max: 250, acc: 195, turn: 2.5, grip: 7, hp: 160, mass: 1 },
  coupe: { L: 44, Wd: 21, max: 315, acc: 255, turn: 2.8, grip: 6.2, hp: 140, mass: .9 },
  caddy: { L: 56, Wd: 24, max: 240, acc: 165, turn: 2.15, grip: 6.5, hp: 175, mass: 1.35 },
  pickup: { L: 48, Wd: 22, max: 230, acc: 175, turn: 2.4, grip: 6.5, hp: 165, mass: 1.15 },
  van: { L: 50, Wd: 24, max: 220, acc: 155, turn: 2.25, grip: 6.5, hp: 135, mass: 1.45 },
  truck: { L: 66, Wd: 26, max: 195, acc: 125, turn: 1.9, grip: 6, hp: 190, mass: 2.3 },
  cop: { L: 46, Wd: 22, max: 295, acc: 240, turn: 2.75, grip: 7, hp: 130, mass: 1.1 },
  fed: { L: 48, Wd: 22, max: 320, acc: 260, turn: 2.8, grip: 7, hp: 150, mass: 1.2 },
  armored: { L: 58, Wd: 26, max: 205, acc: 135, turn: 2, grip: 6.5, hp: 420, mass: 3 },
  float: { L: 84, Wd: 30, max: 34, acc: 30, turn: 1, grip: 8, hp: 9999, mass: 6 },
  streetcar: { L: 76, Wd: 22, max: 70, acc: 40, turn: 0, grip: 9, hp: 9999, mass: 20 },
  pony: { L: 45, Wd: 21, max: 300, acc: 245, turn: 2.75, grip: 6, hp: 145, mass: .95 },
  gt: { L: 45, Wd: 21, max: 325, acc: 262, turn: 2.9, grip: 6.6, hp: 140, mass: .9 },
  xcab: { L: 50, Wd: 21, max: 235, acc: 185, turn: 2.5, grip: 6.5, hp: 165, mass: 1.1 },
  compact: { L: 44, Wd: 21, max: 240, acc: 185, turn: 2.6, grip: 7, hp: 145, mass: .9 },
  wagon: { L: 52, Wd: 22, max: 225, acc: 160, turn: 2.2, grip: 6.5, hp: 170, mass: 1.3 },
  exotic: { L: 44, Wd: 22, max: 360, acc: 300, turn: 3, grip: 7, hp: 125, mass: .9 },
  hatch: { L: 38, Wd: 19, max: 265, acc: 230, turn: 3, grip: 7, hp: 125, mass: .75 }
};
/* period paint and invented nameplates (no real makes) */
const LIVERY = { pony: ['#f2efe6', '#f2efe6', '#f2efe6', '#b3262e', '#1f2a33'], gt: ['#f4f4f0', '#f4f4f0', '#f4f4f0', '#b3262e'], xcab: ['#3f6fb5', '#3f6fb5', '#3f6fb5', '#8a5a3c'], compact: ['#c9b48a', '#18181c', '#c9b48a', '#18181c', '#7a2f2f'], wagon: ['#6f7f6a', '#c9b48a', '#7a2f2f'], exotic: ['#c8242b', '#f2efe6', '#18181c'], hatch: ['#c8242b', '#e9e4d6', '#2f5a44'] };
const CARNAME = G.CARNAME = { sedan: 'Marquette Sedan', taxi: 'Crescent Cab', coupe: 'Regent Coupe', caddy: 'Vellemont Brougham', pickup: 'Workhorse Half-Ton', van: 'Hauler Van', truck: 'Box Truck', cop: 'N.O.P.D. Cruiser', fed: 'Unmarked Sedan', armored: 'Armored Truck', pony: 'Palomino GT', gt: 'Kitsune Turbo', xcab: 'Hoshi Extended Cab', compact: 'Cormorant LT', wagon: 'Parish Wagon', exotic: 'Stiletto', hatch: 'Firefly' };
const TRAFFIC = [['sedan', 20], ['compact', 14], ['caddy', 7], ['pickup', 7], ['xcab', 8], ['coupe', 5], ['pony', 8], ['gt', 5], ['wagon', 8], ['hatch', 6], ['taxi', 8], ['van', 5], ['truck', 3], ['exotic', 1]];
const TRAFFIC93 = [['sedan', 20], ['compact', 16], ['caddy', 3], ['pickup', 6], ['xcab', 11], ['coupe', 5], ['pony', 4], ['gt', 9], ['wagon', 3], ['hatch', 10], ['taxi', 8], ['van', 5], ['truck', 3], ['exotic', 1]];
G.randomCarType = function () { const tbl = (G.era93 && G.era93()) ? TRAFFIC93 : TRAFFIC; let t = 0; for (const e of tbl) t += e[1]; let r = Math.random() * t; for (const e of tbl) { r -= e[1]; if (r <= 0) return e[0]; } return 'sedan'; };
const CARCOL = ['#8a5a3c','#c9b48a','#7a2f2f','#8fb6cf','#e9e4d6','#2f5a44','#b9783a','#565b66','#d9c36a','#3d4f7a','#a84a3a','#6f7f6a','#c2c7cc','#5a3d52'];
G.SPEC = SPEC;
const sprites = new Map();
function carSprite(type, color, wreck) {
  const k = type + color + (wreck ? 'x' : ''); let cv = sprites.get(k); if (cv) return cv;
  const sp = SPEC[type], L = sp.L, Wd = sp.Wd, s = 2; cv = document.createElement('canvas'); cv.width = (L + 8) * s; cv.height = (Wd + 8) * s; const c = cv.getContext('2d');
  c.scale(s, s); c.translate(4 + L / 2, 4 + Wd / 2);
  const body = wreck ? '#2a2826' : color, rr = W.rr, sh = W.shade;
  if (type === 'float') {
    c.fillStyle = '#5a3d7a'; rr(c, -L / 2, -Wd / 2, L, Wd, 6); c.fill();
    for (let i = 0; i < 7; i++) { c.fillStyle = ['#7a3fb0','#2fa05a','#f2c230'][i % 3]; c.fillRect(-L / 2 + 4 + i * 11, -Wd / 2 + 3, 9, Wd - 6); }
    c.fillStyle = '#f2c230'; c.beginPath(); c.arc(L / 2 - 14, 0, 9, 0, 7); c.fill(); c.fillStyle = '#7a3fb0'; c.beginPath(); c.arc(L / 2 - 14, 0, 5, 0, 7); c.fill();
    c.fillStyle = '#f7f1e3'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-L / 2 + 12 + i * 12, (i % 2 ? 6 : -6), 3, 0, 7); c.fill(); }
    sprites.set(k, cv); return cv;
  }
  if (type === 'streetcar') {
    c.fillStyle = '#2f5a3f'; rr(c, -L / 2, -Wd / 2, L, Wd, 5); c.fill(); c.fillStyle = '#c9b88a'; rr(c, -L / 2 + 3, -Wd / 2 + 3, L - 6, Wd - 6, 3); c.fill();
    c.fillStyle = '#3d6b4c'; c.fillRect(-L / 2 + 8, -2, L - 16, 4); c.fillStyle = '#7a2f2a'; c.fillRect(-L / 2 + 1, -Wd / 2, 2, Wd); c.fillRect(L / 2 - 3, -Wd / 2, 2, Wd);
    c.fillStyle = '#222'; c.fillRect(-2, -Wd / 2 - 2, 4, 3);
    sprites.set(k, cv); return cv;
  }
  // body
  c.fillStyle = sh(body, -.35); rr(c, -L / 2, -Wd / 2, L, Wd, 4); c.fill();
  c.fillStyle = body; rr(c, -L / 2 + 1, -Wd / 2 + 1, L - 2, Wd - 2, 3.5); c.fill();
  c.fillStyle = sh(body, .16); c.fillRect(-L / 2 + 4, -Wd / 2 + 2, L - 8, 2);
  if (type === 'truck' || type === 'van' || type === 'armored') {
    const cab = type === 'truck' ? 14 : 12;
    c.fillStyle = type === 'armored' ? '#9aa3a8' : (wreck ? '#333' : '#e6e0d0'); rr(c, -L / 2 + 1, -Wd / 2 + 1, L - cab - 4, Wd - 2, 2); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.strokeRect(-L / 2 + 4, -Wd / 2 + 4, L - cab - 10, Wd - 8);
    c.fillStyle = '#1f2a33'; c.fillRect(L / 2 - cab + 4, -Wd / 2 + 3, 5, Wd - 6);
    if (type === 'armored') { c.fillStyle = '#2a4a8a'; c.fillRect(-L / 2 + 8, -3, L - cab - 18, 6); }
  } else if (type === 'pickup') {
    c.fillStyle = sh(body, -.3); c.fillRect(-L / 2 + 3, -Wd / 2 + 3, L * .42, Wd - 6);
    c.fillStyle = '#1f2a33'; c.fillRect(L * .04, -Wd / 2 + 3, 5, Wd - 6); c.fillRect(L * .22, -Wd / 2 + 3, 4, Wd - 6);
    c.fillStyle = sh(body, .1); c.fillRect(L * .04 + 5, -Wd / 2 + 3, L * .18 - 5, Wd - 6);
  } else {
    const rf = type === 'caddy' ? .18 : .2, rb = type === 'coupe' ? -.12 : -.2;
    c.fillStyle = '#1b262e'; rr(c, L * rb - 5, -Wd / 2 + 3, L * (rf - rb) + 10, Wd - 6, 2); c.fill();        // glass
    c.fillStyle = type === 'caddy' && !wreck ? '#f1ece0' : sh(body, .1); rr(c, L * rb, -Wd / 2 + 3.5, L * (rf - rb), Wd - 7, 2); c.fill();   // roof (vinyl top on the caddy)
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(L * rf + 6, -Wd / 2 + 4, 1, Wd - 8);
  }
  if (!wreck) {
    c.fillStyle = '#fff3c4'; c.fillRect(L / 2 - 2.5, -Wd / 2 + 2.5, 2, 4); c.fillRect(L / 2 - 2.5, Wd / 2 - 6.5, 2, 4);
    c.fillStyle = '#c2332f'; c.fillRect(-L / 2 + .5, -Wd / 2 + 2.5, 2, 4.5); c.fillRect(-L / 2 + .5, Wd / 2 - 7, 2, 4.5);
    c.fillStyle = '#c9ccd0'; c.fillRect(L / 2 - 1, -Wd / 2 + 7, 1.2, Wd - 14); c.fillRect(-L / 2 - .2, -Wd / 2 + 7, 1.2, Wd - 14);
    if (type === 'taxi') { c.fillStyle = '#1a1a1a'; for (let i = -L / 2 + 6; i < L / 2 - 6; i += 6) { c.fillRect(i, -Wd / 2 + 1, 3, 2); c.fillRect(i + 3, Wd / 2 - 3, 3, 2); } c.fillStyle = '#fff'; c.fillRect(-3, -4, 6, 8); c.fillStyle = '#111'; c.fillRect(-2, -3, 4, 6); }
    if (type === 'cop') { c.fillStyle = '#f4f4f0'; c.fillRect(-L * .2, -Wd / 2 + 1, L * .4, 3); c.fillRect(-L * .2, Wd / 2 - 4, L * .4, 3); c.fillStyle = '#c33'; c.fillRect(-2.5, -7, 5, 6); c.fillStyle = '#36c'; c.fillRect(-2.5, 1, 5, 6); }
  } else { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(-L / 2 + 6, -Wd / 2 + 4, L - 12, Wd - 8); }
  sprites.set(k, cv); return cv;
}
G.carSprite = carSprite;
let vid = 1;
function makeVehicle(type, x, y, a, o) {
  const sp = SPEC[type]; o = o || {};
  const col = o.color || (type === 'taxi' ? '#e3b62f' : type === 'cop' ? '#2d4e8f' : type === 'fed' ? '#1a1a1e' : type === 'armored' ? '#6f7a80' : type === 'truck' || type === 'van' ? pick(['#7a2f2f','#3d4f7a','#6f7f6a','#b9783a','#565b66']) : LIVERY[type] ? pick(LIVERY[type]) : pick(CARCOL));
  const v = { id: vid++, type: type === 'fed' ? 'fed' : type, spec: sp, x, y, a, vx: 0, vy: 0, hp: sp.hp, color: col, ai: o.ai || 'parked', driver: !!o.driver, dir: o.dir || 0, nextDir: null, lastX: -1, laneC: null, stuckT: 0, rev: 0, cruise: o.cruise || rand(95, 135), siren: false, mission: !!o.mission, name: o.name || null, smokeT: 0, fireT: 0, dead: false, flash: 0, copsOut: 0, panic: 0, honk: 0, route: o.route || null, ri: 0, life: 0 };
  if (type === 'fed') v.type = 'fed';
  G.vehicles.push(v); return v;
}
G.makeVehicle = makeVehicle;
function surface(x, y) { const t = W.tileAt(Math.floor(x / T), Math.floor(y / T)); if (t === TT.SWAMP || t === TT.POND) return .5; if (t === TT.GRASS || t === TT.LEVEE || t === TT.SAND || t === TT.TRACK) return .8; if (t === TT.DIRT) return .88; return 1; }
function bridgeGridFor84(o, r, noPosts, fromX, fromY) {
  const b = W.BRIDGE84;
  if (!b || o.y < b.z0 - 10 * T || o.y > b.z1 + 10 * T ||
      o.x < b.sides[0] - 2 * T || o.x > b.sides[1] + 2 * T)
    return noPosts ? null : G.colGrid;
  const w = b.walk, car = Number.isFinite(fromX);
  function rail(x, lo, hi, half) {
    if (o.y < lo || o.y > hi) return;
    const side = (car ? fromX : o.x) < x ? -1 : 1;
    if (side * (o.x - x) < r + half) o.x = x + side * (r + half);
  }
  for (const x of b.sides) rail(x, b.z0, b.z1, 3.5);
  if (w) {
    const lo = w.lo + T / 2, hi = w.hi - T / 2;
    rail(w.outer, lo, hi, 1.75);
    const span = (o.x - w.inner) * w.s;
    if (span >= 0 && span <= (w.outer - w.inner) * w.s + T) {
      for (const z of [w.lo - T / 2 + 4, w.hi + T / 2 - 4]) {
        const side = (Number.isFinite(fromY) ? fromY : o.y) < z ? -1 : 1;
        if (side * (o.y - z) < r + 2.5) o.y = z + side * (r + 2.5);
      }
    }
    if (car && Math.abs(o.x - w.cx) <= 12) {
      if (o.y > lo - r - 2 && o.y < lo + T / 2) o.y = lo - r - 2;
      if (o.y < hi + r + 2 && o.y > hi - T / 2) o.y = hi + r + 2;
    }
  }
  return noPosts ? G.bridgeGrid84 : G.colGrid;
}
function pushOut(o, r, noPosts, fromX84, fromY84) {
  let hit = null; const tx0 = Math.floor((o.x - r) / T), tx1 = Math.floor((o.x + r) / T), ty0 = Math.floor((o.y - r) / T), ty1 = Math.floor((o.y + r) / T);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    if (!W.solidAt(tx, ty)) continue;
    const nx = clamp(o.x, tx * T, tx * T + T), ny = clamp(o.y, ty * T, ty * T + T); let dx = o.x - nx, dy = o.y - ny; const d2 = dx * dx + dy * dy;
    if (d2 >= r * r) continue;
    if (d2 > 1e-4) { const d = Math.sqrt(d2); dx /= d; dy /= d; o.x += dx * (r - d); o.y += dy * (r - d); hit = { nx: dx, ny: dy }; }
    else { const l = o.x - tx * T, rt = tx * T + T - o.x, u = o.y - ty * T, dn = ty * T + T - o.y, m = Math.min(l, rt, u, dn);
      if (m === l && !W.solidAt(tx - 1, ty)) { o.x = tx * T - r; hit = { nx: -1, ny: 0 }; } else if (m === rt && !W.solidAt(tx + 1, ty)) { o.x = tx * T + T + r; hit = { nx: 1, ny: 0 }; } else if (m === u && !W.solidAt(tx, ty - 1)) { o.y = ty * T - r; hit = { nx: 0, ny: -1 }; } else if (!W.solidAt(tx, ty + 1)) { o.y = ty * T + T + r; hit = { nx: 0, ny: 1 }; }
      else if (!W.solidAt(tx - 1, ty)) { o.x = tx * T - r; hit = { nx: -1, ny: 0 }; } else if (!W.solidAt(tx + 1, ty)) { o.x = tx * T + T + r; hit = { nx: 1, ny: 0 }; } else if (!W.solidAt(tx, ty - 1)) { o.y = ty * T - r; hit = { nx: 0, ny: -1 }; } }
  }
  // posts and trunks
  const bx84 = o.x, by84 = o.y;
  const cg = bridgeGridFor84(o, r, noPosts, fromX84, fromY84);
  if (o.x !== bx84 || o.y !== by84) {
    const dx84 = o.x - bx84, dy84 = o.y - by84;
    const d84 = Math.hypot(dx84, dy84);
    hit = {nx: dx84 / d84, ny: dy84 / d84};
  }
  if (cg) { const l = cg.get(((o.x / 96) | 0) + ',' + ((o.y / 96) | 0)); if (l) for (const q of l) { const dx = o.x - q.x, dy = o.y - q.y, R = r + q.r, d2 = dx * dx + dy * dy; if (d2 < R * R && d2 > 1e-4) { const d = Math.sqrt(d2); o.x += dx / d * (R - d); o.y += dy / d * (R - d); hit = { nx: dx / d, ny: dy / d, post: true, lone: q.lone }; } } }
  return hit;
}
G.pushOut = pushOut;
function makeWonderwallColliders(W) {
  const f = W.FAIR84;
  if (!f || !f.ok || !f.wall) return [];

  const wall = f.wall;
  const t = f.T || W.T || 32;
  const y = (wall.bounds.y + .5) * t;

  const out = [];
  const ordinary = [];

  function row(x, halfDepth, r, n) {
    for (let k = 0; k < n; k++) {
      const dy = (halfDepth - r) * (2 * k / (n - 1) - 1);
      out.push({ x, y: y + dy, r });
    }
  }

  for (const part of wall.parts) {
    for (let i = part.x; i < part.x + part.w;) {
      const gate = wall.gates.some(p =>
        Math.abs(p.x - (i + 1) * t) < .01
      );

      const span = gate ? 2 : 1;
      const x = (i + span / 2) * t;

      const w = span * t / 2 - .16;
      const a = gate ? 3 : 2.5;
      const offset = w - a;
      const depth = gate ? 11.1 : 8.1;
      const n = gate ? 5 : 4;

      row(x - offset, depth, a + .12, n);
      row(x + offset, depth, a + .12, n);

      if (!gate) ordinary.push(x);

      i += span;
    }
  }

  const last = ordinary.length - 1;

  const towers = [
    0,
    Math.round(last / 3),
    Math.round(2 * last / 3),
    last
  ];

  for (let j = 0; j <= last; j++) {
    const k = towers.indexOf(j);
    const fountain = k === 1 || k === 2;
    const kiosk = k < 0 && (j === 1 || j === last - 1);
    if (!fountain && !kiosk) continue;

    const x = ordinary[j];
    const dx = fountain ? 5 : 5.5;
    const depth = fountain ? 13 : 10;

    for (const u of [x - dx, x, x + dx]) {
      row(u, depth, 5, 3);
    }
  }

  return out;
}

G.buildColliders = function () {
  const g = G.colGrid = new Map();
  const only84 = G.bridgeGrid84 = new Map();
  const add = (x, y, r, grid = g) => {
    const point = {x, y, r};
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const k = (((x / 96) | 0) + a) + ',' + (((y / 96) | 0) + b);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(point);
    }
    return point;
  };
  const trunks84 = [];
  for (const t of W.trees)
    if (!W.roadLike(W.tileAt(Math.floor(t.x / T), Math.floor(t.y / T))))
      trunks84.push(add(t.x, t.y, t.k === 2 ? 2.5 : 4));
  W.wonderwallColliders = makeWonderwallColliders(W);
  for (const q of W.wonderwallColliders) add(q.x, q.y, q.r);
  if (W.parkSites84) {
    for (const q of W.parkSites84.posts) add(q.x, q.y, q.r);
  }

  const mono84 = W.FAIR84 && W.FAIR84.ok && W.FAIR84.monorail;
  const points84 = W.monorailColliders = [];

  if (mono84) {
    for (const p of mono84.piers) {
      for (const dx of [-3, 3]) for (const dz of [-3, 3]) {
        points84.push({ x: p.x + dx, y: p.z + dz, r: 3 });
      }
    }

    const rise = (mono84.height + 4) / 28;
    const end = Math.min(-10, -49 + 3 * 24 / rise);
    const first = -52 + 3, last = end - 3;
    const n = Math.max(1, Math.ceil((last - first) / 6));

    for (const s of mono84.stations) {
      for (let i = 0; i <= n; i++) {
        const u = first + (last - first) * i / n;
        for (const dz of [-3, 3]) {
          points84.push({ x: s.x + s.dir * u, y: s.z + dz, r: 3 });
        }
      }
      points84.push({ x: s.x - 55 * s.dir, y: s.z, r: 4 });
    }

    for (const q of points84) add(q.x, q.y, q.r);
  }

  if (W.ELEV) { // I-10 bent columns were visual-only (baked static geometry in render3d.js with no
    // matching collider), so cars could drive straight through them. Mirror render3d.js's exact bent
    // placement math here so the collider lines up with what's actually drawn.
    const E = W.ELEV, ex0 = E.x0 * T, ex1 = (E.x1 + 1) * T, ez0 = E.y0 * T, ez1 = (E.y1 + 1) * T, zc = (ez0 + ez1) / 2;
    const mid = W.WPX / 2, pad = 96 * T;
    const first = ex0 + 48, row = zc / T, bld = W.TT ? W.TT.BLD : 3;
    const i10Clear = x => { if (x < 0 || x >= W.WPX) return true; const u = Math.floor(x / T); for (let v = row - 1; v <= row; v++) if (W.isRoad(u, v) || W.tileAt(u, v) === bld) return false; return true; };
    for (let x = first - Math.floor((first + pad) / 160) * 160; x < W.WPX + pad; x += 160) {
      if (x >= ex0 && x < ex1) continue;
      const bx = [x, x - T, x + T].find(i10Clear);
      if (bx === undefined) continue;
      add(bx, zc, 5);
    }
    for (let x = ex0 + 48; x < ex1; x += 160) {
      const tx = Math.floor(x / T);
      if (W.isRoad(tx, E.y0) || W.isRoad(tx - 1, E.y0) || W.isRoad(tx + 1, E.y0)) continue;
      add(x, ez0 + 22, 4); add(x, ez1 - 22, 4);
    }
  }

  // a lone street tree (nothing else solid close by) is one the player car may slip past; see slipPost84
  for (const q of trunks84) { const l = g.get(((q.x / 96) | 0) + ',' + ((q.y / 96) | 0)); q.lone = !l.some(o => o !== q && Math.hypot(o.x - q.x, o.y - q.y) < 30); }

  if (!W.BRIDGE84) return;
  for (const p of W.BRIDGE84.bars) {
    if (!p.solid) continue;
    const r = p.d / 2;
    const f = p.Y > 24 ? (24 - p.y) / (p.Y - p.y) : 1;
    const dx = (p.X - p.x) * f, dz = (p.Z - p.z) * f;
    const n = Math.ceil(Math.hypot(dx, dz) / (1.75 * r));
    for (let i = 0; i <= n; i++) {
      const t = i / (n || 1);
      const x = p.x + dx * t, z = p.z + dz * t;
      add(x, z, r);
      add(x, z, r, only84);
    }
  }
};
G.damageVehicle = damageVehicle;
function explode(v) {
  v.fireT = 0; v.dead = true; v.ai = 'parked'; v.driver = false; v.siren = false; v.vx = v.vy = 0;
  sfxAt('explode', v.x, v.y, 1); G.cam.shake = 14; for (let i = 0; i < 26; i++) part(v.x + rand(-14, 14), v.y + rand(-14, 14), i % 3 ? 'fire' : 'smoke', rand(-80, 80), rand(-80, 80));
  if (P.car === v) { P.car = null; try { AudioSys.engine(false); AudioSys.radio(false); AudioSys.siren(false, 0); } catch (e) {} hurtPlayer(200, 'fire'); }
  else if (Math.hypot(P.x - v.x, P.y - v.y) < 85) {
    if (v.mission && v.mustEscape) v.blastHit = true;
    if (!P.car || v.blastHit) hurtPlayer(70, 'fire');
  }
  for (const p of G.peds) if (p.st !== 'dead' && Math.hypot(p.x - v.x, p.y - v.y) < 85) hurtPed(p, 200, v._byPlayer, v.x, v.y);
  for (const o of G.vehicles) if (o !== v && !o.dead && Math.hypot(o.x - v.x, o.y - v.y) < 95) { damageVehicle(o, 60); const d = Math.hypot(o.x - v.x, o.y - v.y) || 1; o.vx += (o.x - v.x) / d * 120; o.vy += (o.y - v.y) / d * 120; }
  if (G.onVehicleDead) G.onVehicleDead(v);
}
function vehCircles(v) { const c = Math.cos(v.a), s = Math.sin(v.a), r = v.spec.Wd / 2 + 1, off = v.spec.L / 2 - r + 1; return v.spec.L > 60 ? [[v.x - c * off, v.y - s * off], [v.x, v.y], [v.x + c * off, v.y + s * off], r] : [[v.x - c * off, v.y - s * off], [v.x + c * off, v.y + s * off], r]; }
function collideVehicles(list) {
  for (let i = 0; i < list.length; i++) { const a = list[i]; for (let j = i + 1; j < list.length; j++) { const b = list[j];
    const dx = a.x - b.x, dy = a.y - b.y, lim = (a.spec.L + b.spec.L) / 2 + 6; if (dx * dx + dy * dy > lim * lim) continue;
    const ca = vehCircles(a), cb = vehCircles(b), ra = ca[ca.length - 1], rb = cb[cb.length - 1];
    for (let m = 0; m < ca.length - 1; m++) for (let n = 0; n < cb.length - 1; n++) {
      let ex = ca[m][0] - cb[n][0], ey = ca[m][1] - cb[n][1]; const d = Math.hypot(ex, ey), R = ra + rb; if (d >= R || d < .01) continue;
      ex /= d; ey /= d; const ma = a.ai === 'rail' ? 1e6 : a.spec.mass * (a.dead ? 2 : 1), mb = b.ai === 'rail' ? 1e6 : b.spec.mass * (b.dead ? 2 : 1), ov = R - d, ta = mb / (ma + mb), tb = ma / (ma + mb);
      a.x += ex * ov * ta; a.y += ey * ov * ta; b.x -= ex * ov * tb; b.y -= ey * ov * tb;
      const vr = (a.vx - b.vx) * ex + (a.vy - b.vy) * ey; if (vr < 0) { const va = -(a.vx * ex + a.vy * ey), vb = b.vx * ex + b.vy * ey, jn = -1.3 * vr / (1 / ma + 1 / mb); a.vx += jn / ma * ex; a.vy += jn / ma * ey; b.vx -= jn / mb * ex; b.vy -= jn / mb * ey;
        const imp = -vr; if (imp > 55 && !(a.hitCd > 0 && b.hitCd > 0)) { a.hitCd = b.hitCd = .4; vehicleHit(a, b, imp, ex, ey, ma, mb, va, vb); sfxAt('crash', a.x, a.y, clamp(imp / 240, .2, 1)); spark((ca[m][0] + cb[n][0]) / 2, (ca[m][1] + cb[n][1]) / 2, 5);
          const pc = P.car; if (pc === a || pc === b) { G.cam.shake = Math.min(9, imp / 35); const o = pc === a ? b : a; if (!isUnit(o) && o.driver && o.ai === 'traffic') { o.panic = 4; o.fright = true; if (imp > 120 && copNear(o.x, o.y, 380)) addHeat(.5, 'Reckless driving'); } if (G.onPlayerCrash) G.onPlayerCrash(o, imp); } } }
    } } }
}
function nearestVehicle(x, y, maxd) { let best = null, bd = maxd * maxd; for (const v of G.vehicles) { if (v.dead || v.type === 'float' || v.type === 'streetcar') continue; const d = (v.x - x) * (v.x - x) + (v.y - y) * (v.y - y); if (d < bd) { bd = d; best = v; } } return best; }
G.nearestVehicle = nearestVehicle;

/* ---- traffic AI (lane following on the street grid) ---- */
const DV = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function obstacleAhead(v, reach) {
  const c = Math.cos(v.a), s = Math.sin(v.a), half = v.spec.L / 2;
  const test = (ox, oy, rad) => { const dx = ox - v.x, dy = oy - v.y, f = dx * c + dy * s, l = -dx * s + dy * c; return f > half - 4 && f < half + reach + rad && Math.abs(l) < v.spec.Wd / 2 + rad; };
  if (!P.car && test(P.x, P.y, 8)) return 2;
  for (const o of G.vehicles) { if (o === v) continue; if (Math.abs(o.x - v.x) > 140 || Math.abs(o.y - v.y) > 140) continue; const cc = vehCircles(o), cr = cc[cc.length - 1] - 1; for (let q = 0; q < cc.length - 1; q++) if (test(cc[q][0], cc[q][1], cr)) return o === P.car ? 2 : 1; }
  for (const p of G.peds) { if (p.st === 'dead' || p.inCar) continue; if (Math.abs(p.x - v.x) > 90 || Math.abs(p.y - v.y) > 90) continue; if (test(p.x, p.y, 6)) return 1; }
  return 0;
}
// worldlife: intersection occupancy, keyed by grid crossing. occ[axis] is
// the time until which that axis (0 = east/west, 1 = north/south) holds the
// box; a crossing axis waits. A car waiting long gets priority so a steady
// stream can't starve it.
const wlOcc=new Map();
let wlSweep=0;
function wlBox(u,w) {
  const i=W.vIdx[u], j=W.hIdx[w];
  return i>=0 && j>=0 ? i*65536+j : -1;
}
function wlBoxWait(v,dx,dy,sp,dt) {
  if (ambTime>wlSweep) {
    wlSweep=ambTime+5;
    for (const [k,o] of wlOcc) if (o[0]<ambTime && o[1]<ambTime && o[2]<ambTime) wlOcc.delete(k);
  }
  const axis=v.dir&1;
  const u=Math.floor(v.x/T), w=Math.floor(v.y/T);
  if (ambBox(u,w,dx,dy)) {
    const id=wlBox(u,w);
    if (id>=0) {
      let o=wlOcc.get(id);
      if (!o) wlOcc.set(id,o=[0,0,0,0]);
      o[axis]=ambTime+.45;
    }
    v.wlWait=0;
    return false;
  }
  const entry=ambEntry(v,dx,dy);
  if (!Number.isFinite(entry)) { v.wlWait=0; return false; }
  const gap=entry-v.x*dx-v.y*dy-v.spec.L*.5;
  const fwd=Math.max(0,v.vx*dx+v.vy*dy);
  // Too close to stop smoothly: commit.
  if (gap<4+fwd*dt*1.5 || gap>22+fwd*fwd/520+fwd*.25) { if (gap<60) wlMark(v,dx,dy,entry,axis); v.wlWait=0; return false; }
  const id=wlEntryId(u,w,dx,dy,entry);
  if (id<0) return false;
  let o=wlOcc.get(id);
  if (!o) wlOcc.set(id,o=[0,0,0,0]);
  // o[2]: priority request time; o[3]: axis that requested it
  const other=o[1-axis]>ambTime;
  const yieldReq=o[2]>ambTime && o[3]!==axis;
  if (other || yieldReq) {
    v.wlWait=(v.wlWait||0)+dt;
    if (v.wlWait>2.5 && !(o[2]>ambTime && o[3]!==axis)) { o[2]=ambTime+.6; o[3]=axis; }
    return true;
  }
  if (gap<40) o[axis]=ambTime+.45;
  v.wlWait=0;
  return false;
}
function wlEntryId(u,w,dx,dy,entry) {
  const sg=dx||dy, pos=entry*sg, t=Math.floor((pos+sg*T*.5)/T);
  return wlBox(dx?t:u,dy?t:w);
}
function wlMark(v,dx,dy,entry,axis) {
  const id=wlEntryId(Math.floor(v.x/T),Math.floor(v.y/T),dx,dy,entry);
  if (id<0) return;
  let o=wlOcc.get(id);
  if (!o) wlOcc.set(id,o=[0,0,0,0]);
  o[axis]=ambTime+.45;
}
// Is the stopped vehicle ahead in this lane itself queued/waiting?
function wlQueued(v) {
  const a=DV[v.dir]; if (!a) return false;
  for (let i=0;i<G.vehicles.length;i++) {
    const q=G.vehicles[i];
    if (q===v || q.dead || !q.driver || q.ai!=='traffic') continue;
    const x=q.x-v.x, y=q.y-v.y;
    if (Math.abs(x)>170 || Math.abs(y)>170) continue;
    const f=x*a[0]+y*a[1], l=Math.abs(y*a[0]-x*a[1]);
    if (f>0 && f<170 && l<14 && q.dir===v.dir &&
        (q.wlWait>0 || q.ambHold || (q.blockT||0)>0)) return true;
  }
  return false;
}
function trafficAI(v,dt) {
  const c=P.car;
  const dist=ambD(P.x,P.y,v.x,v.y);
  const normal=!ambHeat && !v.mission && !v.used &&
    v.type!=='cop' && v.type!=='float';
  const near=normal && dist<336400;
  const guard=normal && c && dist<810000 &&
    Math.abs((v.x-c.x)*ambV-(v.y-c.y)*ambU)<75;
  ambTrafficRoute(v,near||guard);
  const a=DV[v.dir], dx=a[0], dy=a[1];
  const angle=v.dir*PI/2;
  const sp=Math.hypot(v.vx,v.vy);
  const f=v.vx*dx+v.vy*dy;
  const along=c?c.vx*dx+c.vy*dy:0;
  const straight=normal && Number.isFinite(v.laneC) &&
    Math.abs(angd(angle,v.a))<.35 && f>=-1;
  const bias=straight && near && c && Math.abs(along)>60 ?
    ambRoadBias(v,a):0;
  const err=Number.isFinite(v.laneC) ?
    (v.laneC-(dx?v.y:v.x))*(dx||-dy)+bias:0;
  const df=angd(angle+Math.atan2(err,straight?31:46),v.a);
  let steer=clamp(df*(straight?4:3),-1,1);
  if (near) {
    v.rev=0;
    v.panic=0;
    v.fright=false;
  }
  const panic=v.panic>0;
  const cruise=(panic?v.cruise*(v.fright?1.9:.6):v.cruise)*(v.wlRush>ambTime?1.45:1);
  let thr=sp<cruise*(Math.abs(df)>.6?.5:1)?.8:0;
  // worldlife: AI right-of-way at intersections (cross traffic takes turns)
  const held=normal && !panic && wlBoxWait(v,dx,dy,sp,dt);
  let wlStop=false;
  if (held) {
    thr=sp>14?-1:0;
    wlStop=thr===0;
    v.blockT=0;
  } else if (panic) {
    v.panic-=dt;
    if (v.panic<=0) v.fright=false;
  } else {
    const reach=normal ?
      Math.max(20+sp*.36,12+sp*sp/480):26+sp*.45;
    const ob=normal?ambHazard(v,reach):obstacleAhead(v,reach);
    if (ob) {
      thr=sp>(normal?14:6)?-1:0;
      // worldlife: below 14 the brake can't engage (it would reverse), so
      // bleed the last of the speed off instead of coasting into the car ahead
      if (normal && thr===0) wlStop=true;
      if (ob===2 && (v.honk-=dt)<=0 && sp<10) {
        v.honk = window.AudioSys?.speechActive() ? rand(9,14) : rand(5,9);
        trafficHorn(v);
      }
      v.blockT=(v.blockT||0)+dt;
      // worldlife: queued behind a car that is itself waiting? wait too,
      // instead of shoving through it.
      if (ob===1 && v.blockT>1.5 && wlQueued(v)) v.blockT=1.5;
      if (!near &&
          v.blockT>(v.patience||(v.patience=rand(2.5,6)))) {
        v.panic=ob===2?.5:1.1;
        v.blockT=0;
        v.patience=rand(2.5,6);
      }
    } else {
      v.blockT=Math.max(0,(v.blockT||0)-dt*2);
    }
  }
  if (sp<5 && thr>0) {
    v.stuckT=(v.stuckT||0)+dt;
    if (v.stuckT>(near?1.5:2.5)) {
      v.rev=.9;
      v.stuckT=0;
    }
  } else {
    v.stuckT=0;
  }
  if (v.rev>0) {
    v.rev-=dt;
    thr=-.8;
    steer=-steer;
  }
  v._thr=thr;
  v._steer=steer;
  v.wlStill=sp<3?(v.wlStill||0)+dt:0;
  stepVehicle(v,dt,thr,steer,false);
  if (wlStop && !(v.rev>0)) {
    const k=Math.max(0,1-dt*7);
    v.vx*=k;
    v.vy*=k;
  }

  // Dampen lateral velocity on settled straight runs only.
  // Never reposition a vehicle or correct an active turn.
  if (!straight || v.rev>0 || Math.abs(err)>13 ||
      Math.abs(angd(angle,v.a))>.4) return;
  const speed=v.vx*dx+v.vy*dy;
  if (speed<0 || speed>sp+18) return;
  const max=Math.min(22,speed*.17);
  const lat=clamp(err*6,-max,max);
  const delta=(lat-(v.vy*dx-v.vx*dy))*Math.min(1,dt*20);
  v.vx-=dy*delta;
  v.vy+=dx*delta;
  v.a+=angd(angle+Math.atan2(lat,Math.max(60,speed)),v.a)*
    Math.min(1,dt*15);
}
/* ---- pursuit field (BFS outward from the player) ---- */
const FS = 96, field = new Int16Array(FS * FS); let fox = 0, foy = 0, fieldT = 0;
const fq = new Int32Array(FS * FS);
function computeField() {
  const ptx = Math.floor(P.x / T), pty = Math.floor(P.y / T); fox = ptx - FS / 2; foy = pty - FS / 2; field.fill(-1);
  let h = 0, t = 0; const s = (FS / 2) * FS + FS / 2; field[s] = 0; fq[t++] = s;
  while (h < t) { const k = fq[h++], x = k % FS, y = (k / FS) | 0, d = field[k] + 1; if (d > 90) continue;
    if (x > 0 && field[k - 1] < 0 && !W.solidAt(fox + x - 1, foy + y)) { field[k - 1] = d; fq[t++] = k - 1; }
    if (x < FS - 1 && field[k + 1] < 0 && !W.solidAt(fox + x + 1, foy + y)) { field[k + 1] = d; fq[t++] = k + 1; }
    if (y > 0 && field[k - FS] < 0 && !W.solidAt(fox + x, foy + y - 1)) { field[k - FS] = d; fq[t++] = k - FS; }
    if (y < FS - 1 && field[k + FS] < 0 && !W.solidAt(fox + x, foy + y + 1)) { field[k + FS] = d; fq[t++] = k + FS; } }
}
function fieldAt(tx, ty) { const x = tx - fox, y = ty - foy; return (x < 0 || y < 0 || x >= FS || y >= FS) ? -1 : field[y * FS + x]; }
function fieldTarget(px, py, steps) { // follow the gradient a few tiles toward the player
  let tx = Math.floor(px / T), ty = Math.floor(py / T), cur = fieldAt(tx, ty); if (cur < 0) return null;
  for (let s = 0; s < steps && cur > 0; s++) { let bx = tx, by = ty, bv = cur;
    for (let d = 0; d < 4; d++) { const v = fieldAt(tx + DV[d][0], ty + DV[d][1]); if (v >= 0 && v < bv) { bv = v; bx = tx + DV[d][0]; by = ty + DV[d][1]; } }
    if (bv === cur) break; tx = bx; ty = by; cur = bv; }
  return cur === 0 ? { x: P.x, y: P.y } : { x: (tx + .5) * T, y: (ty + .5) * T };
}
function los(x0, y0, x1, y1) { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 12); for (let i = 1; i < n; i++) { const f = i / n; if (W.solidPx(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f)) return false; } return true; }
G.los = los;
function routeAI(v, dt) {
  const R = v.route; if (!R || v.ri >= R.pts.length) { stepVehicle(v, dt, -1, 0, false); v.routeDone = true; return; }
  const g = R.pts[v.ri], d = Math.hypot(g.x - v.x, g.y - v.y); if (d < (R.near || 46)) { v.ri++; return routeAI(v, dt); }
  const df = angd(Math.atan2(g.y - v.y, g.x - v.x), v.a), spd = Math.hypot(v.vx, v.vy);
  let steer = clamp(df * 2.8, -1, 1), thr = spd < (R.speed || 150) * (Math.abs(df) > .7 ? .55 : 1) ? 1 : 0;
  if (R.polite) { const ob = obstacleAhead(v, 28 + spd * .4); if (ob) { if (ob === 2) v._rpT = 0; v.politeT = ob === 2 ? 0 : (v.politeT || 0) + dt; if (v.politeT < 3.5) thr = spd > 6 ? -1 : 0; else if (v.politeT > 6) v.politeT = 0; } else v.politeT = 0; }   // a polite driver waits 3.5 s, then noses round whatever is parked in his lane (a tail job used to sit behind a parked car for ever)
  if (spd < 8 && thr > 0) { v.stuckT += dt; if (v.stuckT > 1.4) { v.rev = .8; v.stuckT = 0; } } else if (spd > 25) v.stuckT = 0;
  const backing = v.rev > 0;
  if (backing) { v.rev -= dt; thr = -1; steer = -steer; }
  /* a scripted driver wedged in ambient traffic (play-test harness, job 24's linen truck at a corner) used to sit there for ever and take the tail job with it:
     7 s without covering 30 units clears the ambient cars touching him and backs him off once */
  if (!v._rpA || Math.hypot(v.x - v._rpA.x, v.y - v._rpA.y) > 30) { v._rpA = { x: v.x, y: v.y }; v._rpT = 0; }
  else if ((v._rpT = (v._rpT || 0) + dt) > 7) { v._rpT = 0; v.rev = .6; for (let i = G.vehicles.length - 1; i >= 0; i--) { const o = G.vehicles[i]; if (o !== v && o !== P.car && o.ai === 'traffic' && !o.mission && Math.hypot(o.x - v.x, o.y - v.y) < 110) G.vehicles.splice(i, 1); } }
  // M24: negative throttle engages reverse at low speed. Brake in traffic,
  // and only allow a deliberate unstick maneuver with room behind the truck.
  const m = G.M && G.M.cur;
  if (thr < 0 && m && m.def.id === 'm24' && m.v.linen === v && m.step && m.step.t === 'tail') {
    const gap = Math.hypot(P.x - v.x, P.y - v.y);
    if (!backing || gap < m.step.near + 40) return stepVehicle(v, dt, 0, 0, true);
  }
  stepVehicle(v, dt, thr, steer, false);
}
/* route from grid intersections [[i,j],...] -> lane-correct waypoints */
G.gridRoute = function (nodes, o) { const pts = []; for (let n = 0; n < nodes.length; n++) { const c = { x: (W.VX[nodes[n][0]] + 1) * T, y: (W.HY[nodes[n][1]] + 1) * T }; const nx = nodes[Math.min(nodes.length - 1, n + 1)], pv = nodes[Math.max(0, n - 1)]; const a = n < nodes.length - 1 ? [nx[0] - nodes[n][0], nx[1] - nodes[n][1]] : [nodes[n][0] - pv[0], nodes[n][1] - pv[1]]; const l = Math.hypot(a[0], a[1]) || 1; const dx = a[0] / l, dy = a[1] / l; pts.push({ x: c.x - dy * T / 2, y: c.y + dx * T / 2 }); } return Object.assign({ pts }, o || {}); };

/* ---------------- pedestrians ---------------- */
const SKIN = ['#f0c9a0','#e0ac80','#c68b5e','#9c6a43','#7a4f30','#5c3a22','#f2d3b4'];
const HAIR = ['#1a1410','#3a2a1c','#6b4a2a','#b08a4a','#8a8a8a','#d9d2c2','#7a2f1a'];
// Tier 2: 11-colour weighted hair palette (shadow/base/highlight). Generic civilians
// only; the renderer still derives shading from the single base hex via tint(), so
// shadow/highlight are carried for reference/future use but not yet separately wired.
const HAIR_PALETTE = [
  { name: 'Soft black',    shadow: '#151418', base: '#221F22', highlight: '#393339', freq: 20 },
  { name: 'Espresso',      shadow: '#211917', base: '#33251E', highlight: '#503A2D', freq: 20 },
  { name: 'Dark brown',    shadow: '#302019', base: '#503323', highlight: '#724C34', freq: 17 },
  { name: 'Chestnut',      shadow: '#492B20', base: '#71452D', highlight: '#996746', freq: 10 },
  { name: 'Auburn',        shadow: '#512B23', base: '#824632', highlight: '#A96748', freq: 5 },
  { name: 'Light brown',   shadow: '#63442D', base: '#91633E', highlight: '#B88B5B', freq: 8 },
  { name: 'Dirty blonde',  shadow: '#82603B', base: '#AE8753', highlight: '#D1AC74', freq: 6 },
  { name: 'Golden blonde', shadow: '#96713E', base: '#C59C5C', highlight: '#E1C38A', freq: 4 },
  { name: 'Salt and pepper', shadow: '#413E3D', base: '#686461', highlight: '#918B83', freq: 5 },
  { name: 'Silver',        shadow: '#777570', base: '#A5A19A', highlight: '#C9C5B9', freq: 3 },
  { name: 'White',         shadow: '#A5A196', base: '#D4CFC1', highlight: '#EBE6D8', freq: 2 }
];
// Male/female hair "profiles" -- weighted tables of crown/side/rear multipliers fed
// into the existing hair loft in models.js (see o.hairProfile). bald/long/curl/crop/
// slick flags map onto the style booleans the loft already branches on.
const MALE_HAIR_PROFILES = [
  { name: 'M1-crop',   freq: 22, crop: true,                 crown: -2, side: -3, rear: -2 },
  { name: 'M2-short',  freq: 24,                             crown: 0,  side: 0,  rear: 0 },
  { name: 'M3-slick',  freq: 16, slick: true,                crown: 1,  side: -1, rear: 2 },
  { name: 'M4-curls',  freq: 12, curl: true,                 crown: 9,  side: 6,  rear: 4 },
  { name: 'M5-shag',   freq: 10, long: true,                 crown: 4,  side: 3,  rear: 6 },
  { name: 'M6-bald',   freq: 16, bald: true,                 crown: 0,  side: 0,  rear: 0 }
];
const FEMALE_HAIR_PROFILES = [
  { name: 'F1-short',   freq: 14,                            crown: 0,  side: 0,  rear: 0,  term: 'short' },
  { name: 'F2-crop',    freq: 10, crop: true,                 crown: -2, side: -3, rear: -2, term: 'short' },
  { name: 'F3-bob',     freq: 18,                             crown: 1,  side: 2,  rear: -4, term: 'bob' },
  { name: 'F4-long',    freq: 22, long: true,                 crown: 2,  side: 4,  rear: 6,  term: 'shoulder' },
  { name: 'F5-curls',   freq: 16, curl: true, long: true,     crown: 10, side: 7,  rear: 5,  term: 'shoulder' },
  { name: 'F6-slick',   freq: 10, slick: true,                crown: -1, side: -2, rear: 3,  term: 'bob' },
  { name: 'F7-long2',   freq: 10, long: true,                 crown: 3,  side: 5,  rear: 8,  term: 'long' }
];
// Facial hair distribution (men only). Only a presence/colour toggle is wired
// through to the existing single beard mesh in models.js -- there's no separate
// stubble/moustache/short/full beard geometry to distinguish styles with, so the
// style label below is data-only (kept for reporting) while `none` (48%) governs
// whether o.beard gets set at all.
const FACIAL_HAIR = [
  { style: 'none',          freq: 48 },
  { style: 'light-stubble', freq: 17, blend: .22 },
  { style: 'heavy-stubble', freq: 10, blend: .38 },
  { style: 'moustache',     freq: 15, blend: .85 },
  { style: 'short-beard',   freq: 7,  blend: 1 },
  { style: 'full-beard',    freq: 3,  blend: 1 }
];
const FACIAL_HAIR_COLORS = [
  { name: 'Black',      base: '#252123', shadow: '#201D1E', freq: 30 },
  { name: 'Dark brown',  base: '#39271F', shadow: '#302019', freq: 25 },
  { name: 'Brown',       base: '#513525', shadow: '#482D20', freq: 20 },
  { name: 'Auburn',      base: '#693828', shadow: '#573024', freq: 10 },
  { name: 'Blonde',      base: '#88633D', shadow: '#765333', freq: 8 },
  { name: 'Grey',        base: '#77736D', shadow: '#696660', freq: 5 },
  { name: 'White',       base: '#BAB5AB', shadow: '#ACA79E', freq: 2 }
];
function weightedPick(table) {
  let total = 0; for (const t of table) total += t.freq;
  let r = Math.random() * total;
  for (const t of table) { if ((r -= t.freq) < 0) return t; }
  return table[table.length - 1];
}
// Accessory frequencies by gender (male first). Sunglasses/prescription glasses
// are mutually exclusive, reusing the existing `glasses` field (tint=sunglasses,
// round/clear=prescription). Belt/watch/gold-neckline have no rendering hook on
// generic civilians yet, so they're intentionally not wired (see report).
function pickAccessory(female) {
  const r = Math.random();
  const sun = female ? .15 : .13, pre = female ? .12 : .10;
  if (r < sun) return 'tint';
  if (r < sun + pre) return (Math.random() < .5 ? 'round' : 'clear');
  return 'none';
}
// Coordinated shirt/pants/shoes combos (muted, period-appropriate) so a civilian's
// outfit reads as one deliberate choice instead of three independently-rolled colours.
const OUTFITS = [
  { shirt: '#d94f4f', pants: '#2f3a4f', shoes: '#2a1f18' },
  { shirt: '#4f8fd9', pants: '#6b6b5a', shoes: '#3a2a1c' },
  { shirt: '#e8c24a', pants: '#4a4038', shoes: '#2a1f18' },
  { shirt: '#5fb36b', pants: '#2f3a4f', shoes: '#3a2a1c' },
  { shirt: '#e8e2d0', pants: '#6b6b5a', shoes: '#453f3a' },
  { shirt: '#a05fc9', pants: '#453f3a', shoes: '#2a1f18' },
  { shirt: '#e88a3a', pants: '#2f3a4f', shoes: '#3a2a1c' },
  { shirt: '#3f9c9c', pants: '#4a4038', shoes: '#2a1f18' },
  { shirt: '#8a8f96', pants: '#2f3a4f', shoes: '#3a2a1c' },
  { shirt: '#c9b07a', pants: '#6b6b5a', shoes: '#453f3a' }
];
const OUTFITS93 = [
  { shirt: '#6b7fa0', pants: '#2f3a4f', shoes: '#3a2a1c' },
  { shirt: '#8a9c8f', pants: '#4a4038', shoes: '#2a1f18' },
  { shirt: '#b0a08a', pants: '#6b6b5a', shoes: '#453f3a' },
  { shirt: '#5a6b6b', pants: '#2f3a4f', shoes: '#2a1f18' },
  { shirt: '#9c8aa0', pants: '#453f3a', shoes: '#3a2a1c' },
  { shirt: '#7a8a6b', pants: '#4a4038', shoes: '#2a1f18' },
  { shirt: '#c9b8a0', pants: '#6b6b5a', shoes: '#453f3a' },
  { shirt: '#4f5f6b', pants: '#2f3a4f', shoes: '#3a2a1c' }
];
// Tier 3: Astra's clothing colour-blocking brief. Originally keyed by
// archetype-brief shirt hexes that didn't match any OUTFITS/OUTFITS93 entry
// (see prior report -- every civilian fell back to 'solid'). Re-keyed below to
// the actual shirt hexes used in OUTFITS/OUTFITS93, matched by nearest
// shirt colour to the archetype each entry was designed against. Accent
// colours and treatments are unchanged from Astra's brief -- only the key
// (the shirt hex it triggers on) moved. A few of Astra's archetypes had no
// reasonably close real shirt colour and were left unmapped rather than
// forcing a bad match or inventing a new accent colour.
const CLOTHING_ACCENTS = {
  // -- OUTFITS (era: modern) --
  '#d94f4f': { accent: '#e1a181', treatment: 'hem' },             // red -> was Red dress
  '#4f8fd9': { accent: '#a6c5cb', treatment: 'collar' },          // blue -> was Blue dress
  '#e8c24a': { accent: '#f3dca4', treatment: 'shoulder-yoke' },   // gold -> was Tourist (female)
  '#5fb36b': { accent: '#344d47', treatment: 'shoulder-yoke' },   // green -> was Mechanic
  '#e8e2d0': { accent: '#f5efe1', treatment: 'collar' },          // cream -> was Office (female)
  '#a05fc9': { accent: '#392f47', treatment: 'collar' },          // purple -> was Nightlife (male)
  '#e88a3a': { accent: '#f0d7ac', treatment: 'collar' },          // orange -> was Tourist (male)
  '#3f9c9c': { accent: '#7daaa0', treatment: 'shoulder-yoke' },   // teal -> was Riverfront local
  '#8a8f96': { accent: '#f0ebdd', treatment: 'collar' },          // gray -> was Office worker (male)
  '#c9b07a': { accent: '#85794f', treatment: 'collar' },          // tan/khaki -> was Retired local
  // -- OUTFITS93 (era: 1993) --
  '#6b7fa0': { accent: '#91a7aa', treatment: 'rolled-sleeves' },  // slate blue -> was Dockworker
  '#8a9c8f': { accent: '#69734b', treatment: 'collar' },          // sage green -> was Shopkeeper
  '#b0a08a': { accent: '#d1ad7b', treatment: 'rolled-sleeves' },  // tan -> was Contractor
  '#5a6b6b': { accent: '#30655f', treatment: 'waistband' },       // dark teal -> was Quarter local (female)
  '#9c8aa0': { accent: '#d0bdd5', treatment: 'sleeve-trim' },     // mauve purple -> was College (female)
  '#7a8a6b': { accent: '#f0dfad', treatment: 'sleeve-trim' },     // olive -> was College kid (male)
  '#4f5f6b': { accent: '#a689ad', treatment: 'collar' }           // dark slate blue -> was Evening (neckline)
};
// Overall treatment-frequency target the archetype table above was designed
// to approximate; kept as weighted fallback data (unused by pickClothingAccent,
// which just falls back to 'solid') for any outfit.shirt with no CLOTHING_ACCENTS key.
const TREATMENT_DIST = [
  { treatment: 'solid', freq: 40 },
  { treatment: 'collar', freq: 15 },
  { treatment: 'sleeve-trim', freq: 15 },
  { treatment: 'rolled-sleeves', freq: 10 },
  { treatment: 'shoulder-yoke', freq: 8 },
  { treatment: 'waistband', freq: 7 },
  { treatment: 'hem', freq: 5 }
];
const SHIRT_CUTS = [
  { name: 'fitted',  freq: 20, shoulder: 1.02, waist: 0.95, hem: 0.96 },
  { name: 'standard', freq: 35, shoulder: 1.00, waist: 1.00, hem: 1.00 },
  { name: 'loose',   freq: 25, shoulder: 1.04, waist: 1.08, hem: 1.10 },
  { name: 'tucked',  freq: 20, shoulder: 1.03, waist: 0.96, hem: 0.94 }
];
const TROUSER_CUTS = [
  { name: 'straight', freq: 40, thigh: 1.00, knee: 1.00, cuff: 1.00 },
  { name: 'tapered',  freq: 30, thigh: 1.05, knee: 1.00, cuff: 0.88 },
  { name: 'relaxed',  freq: 20, thigh: 1.08, knee: 1.06, cuff: 1.06 },
  { name: 'slight-flare', freq: 10, thigh: 1.00, knee: 0.98, cuff: 1.12 }
];
function pickClothingAccent(shirtHex) {
  const match = CLOTHING_ACCENTS[(shirtHex || '').toLowerCase()];
  if (match) return { color: match.accent, treatment: match.treatment };
  return { color: null, treatment: 'solid' };
}
// Tier 3: Astra's named-cast + police brief. Police proportions/palettes are
// wired below (four coordinated uniform profiles replacing the old flat cop
// shirt colour). Named-cast proportions/palettes are kept as reference data
// for whichever spawn code places Dalton/Theo/Luke/Dizzy/Ti-Boy/Steve in the
// world (story.js/missions files) -- not wired here to avoid touching the
// shared ped/model helpers other agents are editing (band/accentBand in
// models.js, gumboReady/gumboEnemy here). Ti-Boy keeps his bespoke tiboy()
// model in models.js and isn't affected by this table.
const POLICE_PROFILES = [
  { name: 'Rookie',   freq: 25, shirt: '#567FA7', shoulder: '#7496B5', hair: '#513723', moustache: .10, sunglasses: .10 },
  { name: 'Standard', freq: 35, shirt: '#527BA6', shoulder: '#6D91B4', hair: '#292221', moustache: .35, sunglasses: .20 },
  { name: 'Veteran',  freq: 25, shirt: '#577895', shoulder: '#7693AB', hair: '#77736D', moustache: .65, sunglasses: .15 },
  { name: 'Broad',    freq: 15, shirt: '#496F97', shoulder: '#6587A6', hair: '#342722', moustache: .30, sunglasses: .30 }
];
const POLICE_SHARED = { pants: '#202F49', hat: '#1D2B43', brim: '#141E2D', belt: '#232329', shoes: '#1C2027', badge: '#D3AC57' };
// Named-cast proportions (relative to the standard adult male mesh) and
// palettes from the Tier 3 brief. Reference data only -- see note above.
const NAMED_CAST_ART = {
  DALTON: { height: 1.80, shoulders: 1.12, waist: .98, upperArms: 1.14,
    palette: { skin: '#B37646', hair: '#362219', hairHi: '#65412B', stubble: '#62402E', jacket: '#3A2A22', jacketHi: '#5A4031', jacketLo: '#251C19', shirt: '#F2EFE6', pants: '#303137', shoes: '#2B201B', watch: '#B99758' } },
  THEO: { height: 1.77, shoulders: 1.09, waist: 1.13, upperArms: 1.05,
    palette: { jacket: '#303438', jacketHi: '#4B5155', jacketLo: '#202328', shirt: '#EADDC4', pants: '#363A3D', shoes: '#39291F', hair: '#BAB8B0', hairHi: '#DDD8CA', hairLo: '#85837D', glasses: '#59493B', gold: '#BF9958' } },
  LUKE: { height: 1.85, shoulders: 1.09, waist: .98, upperArms: 1.06,
    palette: { suit: '#B4946D', suitHi: '#CFB18A', suitLo: '#826747', shirt: '#E9DFCB', tie: '#293F5D', pants: '#A98964', shoes: '#493124', hair: '#211D1C', hairHi: '#413936', moustache: '#302524', belt: '#503526' } },
  DIZZY: { height: 1.74, shoulders: .96, waist: .90, upperArms: .93,
    palette: { shirt: '#AE382D', shirtHi: '#CE5842', shirtLo: '#792820', pants: '#303039', shoes: '#422B21', hair: '#201A19', hairHi: '#49342A', chain: '#D6AA52', chainHi: '#EED18B', belt: '#30231E' } },
  TIBOY: { height: 1.93, shoulders: 1.30, waist: 1.12, upperArms: 1.32,
    palette: { shirt: '#252831', shirtHi: '#383C47', shirtLo: '#171B25', denim: '#385A7B', denimLo: '#29425F', shoes: '#65442F', hair: '#583721', hairHi: '#AD7440', beard: '#39261E', glasses: '#14202D', lens: '#526879' } },
  STEVE: { height: 1.88, shoulders: 1.15, waist: 1.04, upperArms: 1.14,
    palette: { jacket: '#202632', jacketHi: '#3A4351', jacketLo: '#141A23', shirt: '#47515E', pants: '#282D38', shoes: '#191D22', hair: '#92989B', hairHi: '#BCC1C0', hairLo: '#585F64', glasses: '#101923', lens: '#405368', belt: '#1D2128' } },
  LANDRY: { height: 1.84, shoulders: 1.08, waist: .98, upperArms: 1.03,
    palette: { jacket: '#303F59', jacketHi: '#637A99', jacketLo: '#1B243A', shoulder: '#425675', shirt: '#F0EBDC', pants: '#252F44', shoes: '#211C1D', tie: '#9BA4AD', badge: '#CFAB63' } },
  PICOU: { height: 1.79, shoulders: 1.12, waist: 1.11, upperArms: 1.12,
    palette: { jacket: '#385FA0', jacketHi: '#799CD0', jacketLo: '#203A68', shoulder: '#517CBA', shirt: '#D7E4F2', pants: '#223453', shoes: '#191D27', tie: '#1A2030', moustache: '#646064', badge: '#E1BC61' } },
  REYES: { height: 1.82, shoulders: 1.19, waist: 1.13, upperArms: 1.17,
    palette: { jacket: '#1E3043', jacketHi: '#536E82', jacketLo: '#111E2D', shoulder: '#2B465B', shirt: '#F4E9D0', pants: '#192634', shoes: '#181C23', tie: '#507594', badge: '#F1CA74' } },
  AUCOIN: { height: 1.77, shoulders: 1.01, waist: 1.05, upperArms: .99,
    palette: { jacket: '#C4A676', jacketHi: '#E8CF9F', jacketLo: '#816445', shoulder: '#D5B886', shirt: '#FFF2D7', pants: '#977A56', shoes: '#532E23', tie: '#812E39' } },
  YVETTE: { height: 1.67, shoulders: .87, waist: .86, upperArms: .95,
    palette: { jacket: '#935B88', jacketHi: '#D59AB9', jacketLo: '#562F52', shoulder: '#B2749E', shirt: '#EDD6DE', pants: '#392D43', shoes: '#322131' } },
  SUGGS: { height: 1.75, shoulders: .99, waist: .97, upperArms: .98,
    palette: { jacket: '#27384F', jacketHi: '#537395', jacketLo: '#172137', shoulder: '#395777', shirt: '#C4D8E7', pants: '#202B40', shoes: '#191C22', tie: '#263040', badge: '#C6CFD4' } },
  DOUCETTE: { height: 1.86, shoulders: 1.09, waist: 1.00, upperArms: 1.06,
    palette: { jacket: '#34353B', jacketHi: '#71757B', jacketLo: '#1C1E25', shoulder: '#4C4F57', shirt: '#F3F0E7', pants: '#272830', shoes: '#19191D', tie: '#62515A' } },
  MAUREPAS: { height: 1.78, shoulders: 1.11, waist: 1.15, upperArms: 1.10,
    palette: { jacket: '#384535', jacketHi: '#7B8962', jacketLo: '#20291F', shoulder: '#4F6047', shirt: '#EFDEB8', pants: '#38342C', shoes: '#432B20' } },
  COP: { height: 1.79, shoulders: 1.04, waist: 1.05, upperArms: 1.04,
    palette: { ...POLICE_SHARED, jacket: '#527BA6', jacketHi: '#6D91B4', jacketLo: '#2B4765', shirt: '#D3E0EA' } }
};
G.NAMED_CAST_ART = NAMED_CAST_ART;
function makeLook(kind) {
  if (kind === 'cop') {
    const prof = weightedPick(POLICE_PROFILES);
    return { skin: pick(SKIN), shirt: prof.shirt, shoulder: prof.shoulder, hair: prof.hair,
      hat: POLICE_SHARED.hat, pants: POLICE_SHARED.pants,
      moustache: Math.random() < prof.moustache, glasses: Math.random() < prof.sunglasses ? 'tint' : null,
      copProfile: prof.name, kind };
  }
  if (S.parade && Math.random() < .7) return { skin: pick(SKIN), shirt: pick(['#7a3fb0','#2fa05a','#f2c230']), hair: pick(HAIR), hat: Math.random() < .5 ? pick(['#7a3fb0','#2fa05a','#f2c230']) : null, pants: '#333', beads: true };
  const outfit = pick((G.era93 && G.era93()) ? OUTFITS93 : OUTFITS);
  const female = Math.random() < .5;
  const hairC = weightedPick(HAIR_PALETTE);
  const hairProfile = weightedPick(female ? FEMALE_HAIR_PROFILES : MALE_HAIR_PROFILES);
  const facial = female ? null : weightedPick(FACIAL_HAIR);
  const facialColor = facial && facial.style !== 'none' ? weightedPick(FACIAL_HAIR_COLORS) : null;
  const accent = pickClothingAccent(outfit.shirt);
  const shirtCut = weightedPick(SHIRT_CUTS);
  const trouserCut = weightedPick(TROUSER_CUTS);
  return {
    skin: pick(SKIN), shirt: outfit.shirt,
    hair: hairC.base, hairProfile: { crown: hairProfile.crown, side: hairProfile.side, rear: hairProfile.rear, bald: !!hairProfile.bald, long: !!hairProfile.long, curl: !!hairProfile.curl, crop: !!hairProfile.crop, slick: !!hairProfile.slick, term: hairProfile.term || null },
    beard: facialColor ? facialColor.base : null,
    glasses: pickAccessory(female),
    hat: Math.random() < (female ? .06 : .12) ? pick(['#e8e2d0','#3a2a1c','#c9b07a','#b33']) : null,
    pants: outfit.pants, shoes: outfit.shoes, female,
    accent: accent.treatment === 'solid' ? null : accent,
    shirtCut: { shoulder: shirtCut.shoulder, waist: shirtCut.waist, hem: shirtCut.hem },
    trouserCut: { thigh: trouserCut.thigh, knee: trouserCut.knee, cuff: trouserCut.cuff },
    kind: kind === 'goon' ? 'goon' : 'civ'
  };
}
let pid = 1;
function makePed(kind, x, y, o) {
  o = o || {}; let hp = o.hp || (kind === 'civ' ? 40 : kind === 'cop' ? 85 : 70);
  if ((kind === 'cop' || kind === 'goon') && !o.boss) hp *= (1 + (S.mi || 0) / 90);
  const p = { id: pid++, kind, x, y, a: rand(0, TAU), vx: 0, vy: 0, st: o.st || 'walk', hp, look: o.look || makeLook(kind), tx: x, ty: y, dir: (Math.random() * 4) | 0, t: 0, wpn: o.wpn || (kind === 'cop' ? 'pistol' : null), cd: rand(.4, 1.2), anim: rand(0, 6), mission: !!o.mission, name: o.name || null, losT: 0, see: false, speed: o.speed || rand(34, 52), inCar: false, group: o.group || null, hostile: !!o.hostile, busk: o.busk || null, bustT: 0, guard: o.guard || null, label: o.label || null };
  G.peds.push(p); return p;
}
G.makePed = makePed;
const goodWalk = t => t === TT.WALK || t === TT.PLAZA || t === TT.WHARF || t === TT.SAND;
function pedPick(p) {
  const x=Math.floor(p.x/T), y=Math.floor(p.y/T);
  const t=W.tileAt(x,y);
  const dir=p.dir|0, back=(dir+2)&3, a=DV[dir];
  const office=p.office=ambOffice(p);
  const walk84 = W.BRIDGE84 && W.BRIDGE84.walk;
  if (walk84 && t === TT.WALK) {
    const lane84 = x === walk84.x && y >= walk84.a.y && y <= walk84.b.y;
    const turn84 = x === walk84.x + walk84.s && (y === walk84.a.y || y === walk84.b.y);
    if (lane84 || turn84) {
      const out84 = walk84.s < 0 ? 2 : 0;
      const in84 = (out84 + 2) & 3;
      let next84;
      if (turn84) {
        next84 = dir === in84 ? in84 : out84;
      } else if ((y === walk84.a.y && dir === 3) || (y === walk84.b.y && dir === 1)) {
        next84 = out84;
      } else {
        next84 = dir === 1 || dir === 3 ? dir : (p.y < (walk84.lo + walk84.hi) / 2 ? 1 : 3);
      }
      const nx84 = x + DV[next84][0], ny84 = y + DV[next84][1];
      const gx84 = nx84 === walk84.x ? walk84.cx : (nx84 + .5) * T;
      const gy84 = (ny84 + .5) * T;
      p.ambPairEnd = 0;
      p.dir = next84;
      p.tx = gx84;
      p.ty = gy84;
      const head84 = ambPad(gx84, gy84);
      if (head84) ambClipWalk(p, true, head84);
      if (Math.floor(p.tx / T) !== nx84 || Math.floor(p.ty / T) !== ny84 ||
          W.tileAt(nx84, ny84) !== TT.WALK || W.solidPx(p.tx, p.ty)) {
        p.tx = p.x;
        p.ty = p.y;
        p.dir = back;
      }
      return;
    }
  }
  let nd=back, weight=0;
  if (W.roadLike(t) && !W.solidAt(x+a[0],y+a[1])) {
    nd=dir;
  } else {
    for (let d=0;d<4;d++) {
      if (d===back) continue;
      const u=DV[d][0], w=DV[d][1];
      const q=W.tileAt(x+u,y+w);
      let n=0;
      if (goodWalk(q)) {
        n=d===dir?(office?14:3):1;
      } else if (!goodWalk(t) && !W.solidT(q)) {
        n=1;
      } else if (d===dir && W.roadLike(q) &&
          goodWalk(W.tileAt(x+3*u,y+3*w)) &&
          !(office && P.car &&
            ambD(p.x,p.y,P.x,P.y)<360000) &&
          Math.random()<(office?.25:.45)) {
        n=1;
      }
      if (n && Math.random()*(weight+=n)<n) nd=d;
    }
  }
  const u=DV[nd][0], w=DV[nd][1];
  const j=office?2:9;
  p.dir=nd;
  p.tx=(x+u+.5)*T+rand(-j,j);
  p.ty=(y+w+.5)*T+rand(-j,j);
  if (office && p.ambPairEnd>ambTime &&
      nd===dir && t===TT.WALK &&
      W.tileAt(x+u,y+w)===TT.WALK) {
    p.tx=(x+u+.5)*T-w*p.ambStride;
    p.ty=(y+w+.5)*T+u*p.ambStride;
  } else {
    p.ambPairEnd=0;
  }
  if (W.solidPx(p.tx,p.ty)) {
    p.tx=(x+.5)*T;
    p.ty=(y+.5)*T;
    p.dir=(nd+2)&3;
  }
  const head=ambPad(p.tx,p.ty);
  if (head) ambClipWalk(p,true,head);
  if (office && t===TT.WALK &&
      ambCorner(p.x,p.y) &&
      !(p.ambRest>ambTime) &&
      Math.random()<.36) {
    p.ambPause=ambTime+rand(1.8,4);
    p.ambRest=ambTime+12;
    p.a=dir*PI/2;
  }
}
function movePed(p,dx,dy,sp,dt) {
  const d=Math.hypot(dx,dy);
  if (d>=.5) {
    p.vx=dx/d*sp;
    p.vy=dy/d*sp;
    p.x+=p.vx*dt;
    p.y+=p.vy*dt;
    p.a+=angd(Math.atan2(dy,dx),p.a)*Math.min(1,10*dt);
    p.anim+=dt*sp*Math.PI*0.88/(10+0.18*sp); // match hero's pace84 stride-length scaling (exertion84) so ped gait cadence vs. speed lines up with the player's
    pushOut(p,6);
  }
  ambCheckFeet(p);
}
function scare(x, y, rad) { for (const p of G.peds) { if (p.kind !== 'civ' || p.st === 'dead' || p.st === 'down' || p.mission || p.pet) continue; if (Math.hypot(p.x - x, p.y - y) < rad) { if (p.st !== 'flee' && Math.random() < .18) bark(p, 'scared'); p.st = 'flee'; p.t = rand(4, 7); p.fx = x; p.fy = y; } } }
G.scare = scare;
function bark(p, kind, force) {
  const F = window.FLAVOR && window.FLAVOR.barks; if (!F) return; if (!force && G.bubbles.length > 2) return;
  const P93 = window.FLAVOR.pick93;
  let a = P93('barks', kind, F[kind]); if (kind === 'idle') { const z = W.districtAt(p.x, p.y); const X = G.X2 && G.X2.street; if (X && !S.parade && Math.random() < .28) { for (const b of G.bubbles) if (b.e === p) return; const c = S.mi < 3 ? X.ch1 : S.mi < 7 ? X.ch2 : S.mi < 10 ? X.ch3 : S.mi < 12 ? X.ch4 : S.mi < 14 ? X.ch5 : (S.mi < 18 ? X.ch6 : S.mi < 23 ? X.ch7 : S.mi < 24 ? X.ch8 : /* idx 24-27: no STREET.ch10 exists yet, so idx 26-27 (m27-28) intentionally reuse ch9 pending a future ch10 array */ X.ch9) || X.ch5; G.bubbles.push({ e: p, text: pick(c), t: 3.4 }); return; } if (S.parade && Math.random() < .7) a = P93('barks', 'parade', F.parade); else if (z === 1 && Math.random() < .6) a = P93('barks', 'quarter', F.quarter); else if ((z === 3 || z === 11) && Math.random() < .5) a = P93('barks', 'uptown', F.uptown); else if ((z === 15 || z === 16) && Math.random() < .6) a = P93('barks', 'bayou', F.bayou); }
  if (!a || !a.length) return; for (const b of G.bubbles) if (b.e === p) return; G.bubbles.push({ e: p, text: pick(a), t: 3.2 });
}
G.bark = bark; G.say = (p, text, t) => { for (let i = G.bubbles.length - 1; i >= 0; i--) if (G.bubbles[i].e === p) G.bubbles.splice(i, 1); G.bubbles.push({ e: p, text, t: t || 3.5 }); };
function hurtPed(p, dmg, byPlayer, fx, fy) {
  if (p.st === 'dead' || p.invuln) return; p.hp = Math.max(0, p.hp - dmg); p.flash = .12;
  if (p.kind === 'civ' && !p.mission && p.st !== 'down') {
    const allies = byPlayer && !p.hostile && p.hp > 0 ? G.peds.filter(q => q !== p && q.kind === 'civ' && !q.mission && !q.hostile && q.st !== 'dead' && q.st !== 'down' && Math.hypot(q.x - p.x, q.y - p.y) < 140).length : 0;
    if (allies > 0 && Math.random() < .12) {
      p.hostile = true; p.alert = true; p.st = 'walk'; bark(p, 'hit', true);
      for (const q of G.peds) { if (q !== p && q.kind === 'civ' && !q.mission && !q.hostile && q.st !== 'dead' && q.st !== 'down' && Math.hypot(q.x - p.x, q.y - p.y) < 70 && Math.random() < .35) { q.hostile = true; q.alert = true; q.st = 'walk'; } }
    } else { p.st = 'flee'; p.t = 6; p.fx = fx; p.fy = fy; }
  }
  if (p.kind === 'goon' || p.hostile) p.alert = true;
  if (p.hp <= 0) { p.st = 'dead'; p.t = 0; p.vx = p.vy = 0; puff(p.x, p.y, '#a33', 8);
    if (byPlayer) { if (p.kind === 'cop') addHeat(1.6, 'Officer down'); else if (p.kind === 'civ') { addHeat(1, 'Assault on a citizen'); if (!p.mission) S.stats.hurt = (S.stats.hurt || 0) + 1; } }
    if (!p.mission && Math.random() < .7) G.pickups.push({ x: p.x + rand(-8, 8), y: p.y + rand(-8, 8), k: 'cash', v: (rand(4, 38) | 0), t: 0 });
    if (p.kind === 'cop' && Math.random() < .5) G.pickups.push({ x: p.x, y: p.y, k: 'pistol', v: 12, t: 0 });
    if (p.drop) G.pickups.push(Object.assign({ x: p.x, y: p.y, t: 0 }, p.drop));
    if (G.onPedDead) G.onPedDead(p, byPlayer); }
  else if (byPlayer) { if (p.kind === 'cop') addHeat(S.heat < 2 ? 1.2 : .4, 'Assaulting an officer'); else if (p.kind === 'civ' && copNear(p.x, p.y, 420)) addHeat(.6, 'Assault'); }
}
G.hurtPed = hurtPed;
G.armor84 = function () {
  const f = S.flags || {};
  const t = f.armorTier84, a = f.armorLeft84;
  const tier = Number.isInteger(t) && t >= 1 && t <= 3 ? t : 0;
  const cap = 25 * tier;
  return { tier, cap, left: Number.isFinite(a) ? Math.max(0, Math.min(cap, a)) : 0 };
};

function hurtPlayer(d, src) {
  if (P.dead || P.inv > 0 || G.state !== 'play') return;
  if (src === 'gun' && d > 0) {
    const { left } = G.armor84();
    const absorbed = Math.min(left, d / 2);
    if (absorbed > 0) {
      S.flags.armorLeft84 = left - absorbed;
      d -= absorbed;
    }
    sfxAt(absorbed > 0 ? 'armorHit' : 'playerHurt', P.x, P.y, .45);
  }
  P.hp -= d; P.flash = .15; G.cam.shake = Math.max(G.cam.shake, 4); if (P.hp <= 0) { P.hp = 0; P.dead = true; if (P.car) { P.car.driver = false; P.car = null; } G.onWasted && G.onWasted(src); } }
G.hurtPlayer = hurtPlayer;
function civAI(p,dt) {
  if (p.busk && p.st!=='flee') {
    p.anim+=dt*3;
    p.t-=dt;
    if (p.t<=0) {
      p.t=rand(.5,1.1);
      if (Math.hypot(p.x-P.x,p.y-P.y)<420) {
        part(p.x+rand(-6,6),p.y-8,'note');
      }
    }
    return;
  }
  if (p.st==='idle') {
    p.anim=0;
    return;
  }
  if (p.st==='flee') {
    p.t-=dt;
    const dx=p.x-(p.fx||P.x), dy=p.y-(p.fy||P.y);
    const fleeSpeed = p.kind === 'civ' && Number.isFinite(p.speed) ? Math.max(135, Math.min(165, 150 + (p.speed - 43) * (5 / 3))) : 150;
    // worldlife: slide along walls instead of grinding into them
    let fx=dx+rand(-20,20), fy=dy+rand(-20,20);
    if (p.wlSlide>0) {
      p.wlSlide-=dt;
      const r=Math.hypot(fx,fy)||1, sg=p.wlSide||1;
      fx=(-dy/r*sg*2+dx/r*.35); fy=(dx/r*sg*2+dy/r*.35);
    }
    const ox=p.x, oy=p.y;
    movePed(p,fx,fy,fleeSpeed,dt);
    if (!(p.wlSlide>0) && Math.abs(p.x-ox)+Math.abs(p.y-oy)<fleeSpeed*dt*.35) {
      p.wlSlide=rand(.5,.9);
      p.wlSide=Math.random()<.5?-1:1;
    }
    if (p.t<=0) {
      p.t=0;
      if (p.busk) {
        p.st='idle';
        p.vx=p.vy=0;
        p.anim=0;
      } else {
        p.st='walk';
        pedPick(p);
      }
    }
    return;
  }
  if (p.st==='follow') {
    if (p === G.gumbo && p.sicTarget && gumboPursue(p, dt)) return;
    const d=Math.hypot(P.x-p.x,P.y-p.y);
    if (P.car && d<62 && Math.hypot(P.car.vx,P.car.vy)<45) {
      p.inCar=true;
      sfx('door');
      return;
    }
    if (d>30) {
      let gx=P.x, gy=P.y;
      if (d>90 || !los(p.x,p.y,P.x,P.y)) {
        const g=fieldTarget(p.x,p.y,2);
        if (g) {
          gx=g.x;
          gy=g.y;
        }
      }
      if ((p === G.gumbo || p.mission) && !P.car) {   // mission escorts get Gumbo's unstick too: 3.5 s without closing on the player and they step up beside him
        if (p._gfD == null || d < p._gfD - 4) { p._gfD = d; p._gfStuckT = 0; }
        else { p._gfStuckT = (p._gfStuckT || 0) + dt; }
        if (p._gfStuckT > 3.5) {
          let qx = P.x, qy = P.y;
          for (let r = 1; r < 7 && W.solidPx(qx, qy); r++) for (let a = 0; a < 8; a++) { const tx = P.x + Math.cos(a * Math.PI / 4) * r * 22, ty = P.y + Math.sin(a * Math.PI / 4) * r * 22; if (!W.solidPx(tx, ty)) { qx = tx; qy = ty; break; } }
          p.x = qx; p.y = qy; p._gfStuckT = 0; p._gfD = null;
        }
      }
      if (p === G.gumbo && p.sicCD > 0 && !P.car && gx === P.x && gy === P.y) {
        if (!gumboSteer(p, P, dt, false)) p.sicNav = null;
      } else {
        if (p === G.gumbo) p.sicNav = null;
        movePed(p,gx-p.x,gy-p.y,d>120?150:110,dt);
      }
    } else {
      p.vx=p.vy=0;
    }
    return;
  }
  if (p.office && p.ambPause>ambTime && !ambHeat) {
    p.vx=p.vy=p.anim=0;
    return;
  }
  // worldlife: a near miss with a speeding car makes a walker bolt briefly
  if (p.wlStartle && fightTime>=p.wlStartle && p.kind==='civ' && !p.mission) {
    p.wlStartle=0;
    if (p.st==='walk') {
      if (Math.random()<.5) bark(p,'scared');
      p.st='flee'; p.t=rand(1.4,2.4); p.fx=p.wlFX; p.fy=p.wlFY;
      return;
    }
  }
  const speed=p.office && !ambHeat ?
    (p.ambPace||(p.ambPace=rand(39,48))) : p.speed;
  const dx=p.tx-p.x, dy=p.ty-p.y;
  if (dx*dx+dy*dy<36) {
    p.t=0;
    pedPick(p);
  } else {
    const ox=p.x, oy=p.y;
    movePed(p,dx,dy,speed,dt);
    if (Math.abs(p.x-ox)+Math.abs(p.y-oy)<speed*dt*.3) {
      p.t+=dt;
      if (p.t>.6) {
        p.t=0;
        p.dir=(p.dir+2)&3;
        pedPick(p);
      }
    } else {
      p.t=0;
    }
  }
}
// Gumbo companion combat — keyboard V1.
function gumboReady(g) {
  return !!(g && g.st === 'follow' && !g.gone && !g.inCar && P && !P.car);
}

function gumboEnemy(p) {
  return !!(p && p !== P && p !== G.gumbo &&
    !p.pet && !p.invuln && !p.inCar && !p.gone && p.hp > 0 &&
    p.st !== 'dead' && p.st !== 'down' && p.st !== 'flee' &&
    (p.kind === 'goon' || p.kind === 'cop'));
}

function gumboSight(g, p, d) {
  // The shared los() takes no interior samples at distances <= 12.
  if (d <= 12) {
    return !W.solidPx((g.x + p.x) / 2, (g.y + p.y) / 2);
  }
  return los(g.x, g.y, p.x, p.y);
}

G.cancelGumboSic = function () {
  const g = G.gumbo; if (g) g.sicNav = null;
  if (!g || !g.sicTarget) return;
  g.sicTarget = null; g.sicTime = 0; g.biteCD = 0; g.sicCD = 5;
};

function stepGumboOrder(dt) {
  const g = G.gumbo;
  const pressed = !!I.sic;
  I.sic = false;
  if (!g) return;
  if (g.sicCD > 0) { g.sicCD = Math.max(0, g.sicCD - dt); }
  // An active command always permits immediate recall.
  if (g.sicTarget) {
    g.sicTime -= dt; g.biteCD = Math.max(0, g.biteCD - dt);
    if (pressed || !gumboReady(g) || g.sicTime <= 1e-8) { G.cancelGumboSic(); }
    return;
  }
  if (!pressed) return;
  // Explain a silent no-op: without this, Sic 'Em looks "broken" any time Gumbo
  // isn't underfoot, is left at home, or there's simply nothing to point her at.
  if (!gumboReady(g)) {
    if (!g || g.gone) G.toast("Gumbo's not with you.", 2);
    else if (g.st !== 'follow') G.toast("Gumbo's not following right now.", 2);
    else if (g.inCar || (P && P.car)) G.toast("Can't Sic 'Em from inside a car.", 2);
    return;
  }
  if (g.sicCD > 1e-8) { G.toast('Gumbo needs a moment to catch her breath.', 1.5); return; }
  // Acquire exactly one visible hostile, measured from Gumbo.
  let best = null, nearest = Infinity;
  for (const p of G.peds) {
    if (!gumboEnemy(p)) continue;
    const d = Math.hypot(p.x - g.x, p.y - g.y);
    if (d > 220 || d >= nearest || !gumboSight(g, p, d)) {
      continue;
    }
    best = p;
    nearest = d;
  }
  // An unsuccessful command costs no cooldown.
  if (!best) { G.toast('No one for Gumbo to go after.', 1.5); return; }
  g.sicNav = null;
  g.sicTarget = best;
  g.sicTime = 6;
  g.biteCD = 0;
  G.say(g, 'Woof!', 1);
}

/* Check a proposed movement segment against real collisions */
function gumboLegClear(ax, ay, bx, by) {
  const count = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 2));
  const o = {x:0, y:0};
  for (let i = 1; i <= count; i++) {
    const f = i / count;
    const x = ax + (bx - ax) * f;
    const y = ay + (by - ay) * f;
    o.x = x;
    o.y = y;
    if (pushOut(o, 6) && Math.hypot(o.x - x, o.y - y) > 0.001) return false;
  }
  return true;
}

/* Find a collision-free lateral detour */
function gumboBypass(g, p, d, side) {
  const ux = (p.x - g.x) / d, uy = (p.y - g.y) / d;
  const ahead = Math.min(36, d);
  const fx = g.x + ux * ahead, fy = g.y + uy * ahead;

  for (const width of [16, 26, 40]) {
    const x = g.x - uy * width * side;
    const y = g.y + ux * width * side;

    if (!gumboLegClear(g.x, g.y, x, y)) continue;
    if (!gumboLegClear(x, y, fx, fy)) continue;
    if (!los(x, y, p.x, p.y)) continue;

    return {x, y, fx, fy, width, returning:false};
  }
  return null;
}

/* Move in small collision-resolved increments */
function gumboAdvance(g, x, y, gap, speed, dt) {
  const len = Math.hypot(x - g.x, y - g.y) - gap;
  const steps = Math.ceil(Math.min(len, speed * dt) / 5);
  if (steps < 1) return;

  const h = dt / steps;

  for (let i = 0; i < steps; i++) {
    const dx = x - g.x, dy = y - g.y;
    const left = Math.hypot(dx, dy) - gap;
    if (left < 0.01) break;
    movePed(g, dx, dy, Math.min(speed, left / h), h);
  }
}

/* Shared pursuit and return steering */
function gumboSteer(g, p, dt, attack) {
  const n = g.sicNav || (g.sicNav = {x:g.x, y:g.y, still:0, route:null});
  const r = n.route;
  const speed = attack ? 185 : (Math.hypot(p.x - g.x, p.y - g.y) > 120 ? 150 : 110);

  if (r) {
    n.left -= dt;
    if (n.left <= 0) return false;
    gumboAdvance(g, r.x, r.y, 0, speed, dt);
  } else {
    gumboAdvance(g, p.x, p.y, attack ? 12 : 28, speed, dt);
  }

  const d = Math.hypot(p.x - g.x, p.y - g.y);

  if (d <= (attack ? 16 : 30)) {
    g.sicNav = null;
    return true;
  }

  if (Math.hypot(g.x - n.x, g.y - n.y) >= 2) {
    n.x = g.x;
    n.y = g.y;
    n.still = 0;
  } else {
    n.still += dt;
  }

  if (r && Math.hypot(r.x - g.x, r.y - g.y) < 0.5) {
    if (r.returning) {
      g.sicNav = null;
    } else {
      r.x = r.fx;
      r.y = r.fy;
      r.returning = true;
      n.still = 0;
    }
  } else if (r && n.still >= 0.2) {

    const alt = n.other;
    if (!alt || !gumboLegClear(g.x, g.y, alt.x, alt.y)) return false;

    n.route = alt;
    n.other = null;
    n.still = 0;

  } else if (!r && n.still >= 0.5) {

    const a = gumboBypass(g, p, d, 1);
    const b = gumboBypass(g, p, d, -1);

    if (!a && !b) return false;

    n.route = a && (!b || a.width <= b.width) ? a : b;
    n.other = n.route === a ? b : a;
    n.left = 1;
    n.still = 0;
  }

  return true;
}

// True means Gumbo used this tick.
// False lets normal companion following resume immediately.
function gumboPursue(g, dt) {
  const p = g.sicTarget;

  if (!gumboReady(g) || !gumboEnemy(p) || !G.peds.includes(p)) {
    G.cancelGumboSic();
    return false;
  }

  let d = Math.hypot(p.x - g.x, p.y - g.y);

  if (!gumboSight(g, p, d)) {
    G.cancelGumboSic();
    return false;
  }

  if (d > 16) {

    if (!gumboSteer(g, p, dt, true)) {
      G.cancelGumboSic();
      return true;
    }

    d = Math.hypot(p.x - g.x, p.y - g.y);

    if (d > 16) return true;

    if (!gumboSight(g, p, d)) {
      G.cancelGumboSic();
      return true;
    }

  } else {
    g.vx = g.vy = 0;
  }

  g.sicNav = null;

  if (d > 0.01) g.a = Math.atan2(p.y - g.y, p.x - g.x);

  if (g.biteCD <= 1e-8) {
    g.biteCD = 0.75;
    hurtPed(p, 24, p.kind === 'cop', g.x, g.y);
    if (!gumboEnemy(p)) G.cancelGumboSic();
  }

  return true;
}

function stepPeds(dt) {
  stepGumboOrder(dt);
  for (let i = G.peds.length - 1; i >= 0; i--) { const p = G.peds[i]; if (!p) continue;
    if (p.flash > 0) p.flash -= dt; if (p.punchT > 0) p.punchT -= dt;
    if (p.inCar) { const c = P.car; if (c) { p.x = c.x; p.y = c.y; } continue; }
    if (p.st === 'dead') { p.t += dt; if (p.t > 22 && !p.keep) G.peds.splice(i, 1); continue; }
    if (p.st === 'down') { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .9; p.vy *= .9; pushOut(p, 6); if (p.t <= 0) { p.st = (p.kind === 'civ' && !p.mission) ? 'flee' : (p.prev || 'walk'); p.t = 5; p.fx = P.x; p.fy = P.y; } continue; }
    if (p.kind === 'goon' || p.hostile || (p.kind === 'cop')) enemyAI(p, dt); else civAI(p, dt);
  }
  wlSeparate();
}
// worldlife: walkers that end up on top of each other ease apart (every third step).
let wlSepTick = 0; const wlSepList = [];
function wlSeparate() {
  if (++wlSepTick % 3) return;
  wlSepList.length = 0;
  for (const p of G.peds) if (p.kind === 'civ' && !p.mission && !p.inCar && !p.pet && !p.busk && p.st === 'walk' && Math.abs(p.x - P.x) < 700 && Math.abs(p.y - P.y) < 700) wlSepList.push(p);
  const n = wlSepList.length;
  for (let i = 0; i < n; i++) { const a = wlSepList[i];
    for (let j = i + 1; j < n; j++) { const b = wlSepList[j], dx = b.x - a.x, dy = b.y - a.y;
      if (dx > 7 || dx < -7 || dy > 7 || dy < -7) continue; const d2 = dx * dx + dy * dy; if (d2 >= 49) continue;
      const d = Math.sqrt(d2) || .01, k = Math.min(1.5, (7 - d) * .5), ux = d > .02 ? dx / d : 1, uy = d > .02 ? dy / d : 0;
      a.x -= ux * k; a.y -= uy * k; b.x += ux * k; b.y += uy * k; pushOut(a, 6); pushOut(b, 6); } }
}

/* ---------------- combat ---------------- */
function raycast(x, y, a, range, ignore, vsPlayer) {
  const c = Math.cos(a), s = Math.sin(a); let best = range, hit = null;
  for (let d = 6; d < range; d += 6) { if (W.solidPx(x + c * d, y + s * d)) { best = d; break; } }
  const test = (o, rad, ref) => { const dx = o.x - x, dy = o.y - y, f = dx * c + dy * s; if (f < 0 || f > best + rad) return; const l = Math.abs(-dx * s + dy * c); if (l < rad) { const dd = Math.max(0, f - Math.sqrt(rad * rad - l * l)); if (dd < best) { best = dd; hit = ref; } } };
  for (const p of G.peds) { if (p === ignore || p.st === 'dead' || p.inCar) continue; if (Math.abs(p.x - x) > range || Math.abs(p.y - y) > range) continue; test(p, 9, p); }
  for (const v of G.vehicles) { if (v === ignore || Math.abs(v.x - x) > range + 40 || Math.abs(v.y - y) > range + 40) continue; const cc = vehCircles(v), r = cc[cc.length - 1]; for (let k = 0; k < cc.length - 1; k++) test({ x: cc[k][0], y: cc[k][1] }, r, v); }
  if (vsPlayer && !P.dead) { if (P.car) { /* car already tested */ } else test(P, 9, P); }
  return { x: x + c * best, y: y + s * best, hit, d: best };
}
function wallNormalAt(x, y, fbx, fby) { // snap a bullet-hit point to the wall's true (axis-aligned) outward face normal
  const d = 8, dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let best = null, bestDot = -Infinity;
  for (const [dx, dy] of dirs) { if (W.solidPx(x + dx * d, y + dy * d)) continue; const dot = dx * fbx + dy * fby; if (dot > bestDot) { bestDot = dot; best = [dx, dy]; } }
  return best || [fbx, fby];
}
function fire(sh, ang, wpn, byPlayer) {
  const w = WEAPON[wpn]; const ox = sh.x + Math.cos(ang) * 12, oy = sh.y + Math.sin(ang) * 12;
  sfxAt(w.snd, ox, oy, byPlayer ? .9 : .7); part(ox, oy, 'flash');
  for (let n = 0; n < w.n; n++) { const a = ang + rand(-w.spread, w.spread), r = raycast(sh.x, sh.y, a, w.range, byPlayer ? P.car : sh, !byPlayer);
    G.tracers.push({ x0: ox, y0: oy, x1: r.x, y1: r.y, t: .07 });
    const h = r.hit; if (!h) { spark(r.x, r.y, 3); if (r.d < w.range - .5 && G.wallBulletHit84) { const bn = wallNormalAt(r.x, r.y, -Math.cos(a), -Math.sin(a)); G.wallBulletHit84(r.x, r.y, bn[0], bn[1]); sfxAt('hitMetal', r.x, r.y, .3); } continue; }
    if (h === P) hurtPlayer((wpn === 'shotgun' ? 6 : wpn === 'smg' ? 5 : 9) * (1 + (S.mi || 0) / 150), 'gun');
    else if (h.spec) { damageVehicle(h, w.dmg * (byPlayer ? .28 : .16), byPlayer); spark(r.x, r.y, 3); sfxAt('hitMetal', r.x, r.y, .35); if (G.carBulletHit84) G.carBulletHit84(h, r.x, r.y); if (h === P.car && !byPlayer && Math.random() < .18) hurtPlayer(3, 'gun'); if (byPlayer && (h.type === 'cop' || h.type === 'fed')) addHeat(.3, 'Firing on police'); if (byPlayer && h.driver && h.ai === 'traffic') { h.panic = 5; h.fright = true; } }
    else { const hp = h.hp, wasHostile = h.kind === 'cop' || h.kind === 'goon' || h.hostile; hurtPed(h, w.dmg, byPlayer, sh.x, sh.y); if (h.onGunHit && !h.invuln) h.onGunHit(); if (h.hp >= hp) continue; puff(r.x, r.y, '#b44', 4); if (h.st === 'dead' && wasHostile) sfxAt('enemyDown', r.x, r.y, .4); else sfxAt('hitFlesh', r.x, r.y, .35); } }
  scare(sh.x, sh.y, 330);
  if (byPlayer) { cityGunfire(sh.x, sh.y); reportGunfire(sh.x, sh.y); }
}
// An officer has to actually see the shot for it to raise heat on the spot — a cop on the far
// side of a wall at 460 units no longer reacts to gunfire he never witnessed. Failing that, a
// burst of shots near bystanders gets reported by them, with a realistic delay for the radio call.
let gunBurst = [], gunCall = null;
function clearGunfire() { gunBurst.length = 0; gunCall = null; }
function reportGunfire(x, y) {
  if (S.noHeat || P.dead || G.downing) return;
  const sees = (o, r) => !o.gone && Math.hypot(o.x - x, o.y - y) < r && los(x, y, o.x, o.y);
  const awake = p => !p.inCar && p.st !== 'dead' && p.st !== 'down';
  if (G.peds.some(p => p.kind === 'cop' && awake(p) && sees(p, 460)) ||
  G.vehicles.some(v => v !== P.car && isUnit(v) && v.driver && !v.dead && sees(v, 460))) {
  gunBurst.length = 0; addHeat(.5, 'Discharging a firearm'); return;
  }
  if (gunCall || heatLevel()) return;
  // A witness can flee before the fifth shot. Count shots in the same area only.
  gunBurst = gunBurst.filter(s => fightTime - s.t <= 6 + 1e-7 && Math.hypot(s.x - x, s.y - y) < 260);
  const seen = G.peds.some(p => ambCiv(p) && !p.hostile && awake(p) && sees(p, 260));
  gunBurst.push({ t: fightTime, x, y, seen });
  if (gunBurst.length > 5) gunBurst.shift();
  const sight = gunBurst.length === 5 && gunBurst.find(s => s.seen);
  if (sight) { gunCall = { x: sight.x, y: sight.y, at: fightTime + 4 }; gunBurst.length = 0; }
}
G.fire = fire;
function autoAim(range) { let best = null, bd = range * range; const fa = P.a;
  for (const p of G.peds) { if (p.st === 'dead' || p.inCar) continue; const hostile = p.kind === 'goon' || p.hostile || (p.kind === 'cop' && heatLevel() > 0); if (!hostile) continue; const d = dist2(p, P); if (d > bd) continue; if (!P.car && Math.abs(angd(Math.atan2(p.y - P.y, p.x - P.x), fa)) > (I.src !== 'kb' ? 2.3 : 1.25) && d > 60 * 60) continue; /* a thumbstick can run sideways and still shoot */ if (!los(P.x, P.y, p.x, p.y)) continue; bd = d; best = p; }
  return best; }
function swapWeapon() {
  const order = ['fist', 'pistol', 'shotgun', 'smg', 'sicem'];
  const avail = k => k === 'fist' ? true : k === 'sicem' ? gumboReady(G.gumbo) : S.wpn[k] > 0;
  const was = S.cur; let i = order.indexOf(S.cur);
  for (let n = 0; n < order.length; n++) { i = (i + 1) % order.length; if (avail(order[i])) break; }
  S.cur = order[i];
  P.cd = 0; P._chainUntil = 0; P._nextPistol = 0;
  if (was === 'sicem' && S.cur !== 'sicem') G.cancelGumboSic();
  sfx('select');
  G.toast(WEAPON[S.cur].name + (S.cur === 'fist' || S.cur === 'sicem' ? '' : ' \u00b7 ' + S.wpn[S.cur]));
  if (G.refreshStreet84) G.refreshStreet84();
}

/* ---------------- the heat ---------------- */
function heatLevel() { return Math.min(5, Math.floor(S.heat)); }
G.heatLevel = heatLevel;
G.addHeat = addHeat; G.setHeat = n => { clearGunfire(); if (n < 1) badge = 0; S.heat = n; S.heatT = n ? 9 + n * 4 : 0; };
function copNear(x, y, rad) { for (const p of G.peds) if (p.kind === 'cop' && p.st !== 'dead' && Math.hypot(p.x - x, p.y - y) < rad) return true; for (const v of G.vehicles) if (v !== P.car && (v.type === 'cop' || v.type === 'fed') && v.driver && Math.hypot(v.x - x, v.y - y) < rad) return true; return false; }
G.copNear = copNear;
function randomRoadNear(minT, maxT, needHidden, good) {
  for (let n = 0; n < 30; n++) { const a = rand(0, TAU), d = rand(minT, maxT) * 32 / T, tx = Math.floor(P.x / T + Math.cos(a) * d), ty = Math.floor(P.y / T + Math.sin(a) * d); const dirs = W.laneDir(tx, ty); if (!dirs.length) continue; if (W.tileAt(tx, ty) === TT.BRIDGE) continue; if (good && !W.goodEdge(tx, ty)) continue; const x = (tx + .5) * T, y = (ty + .5) * T; if (needHidden && G.onScreen(x, y, 60)) continue; let clear = true; for (const v of G.vehicles) if (Math.abs(v.x - x) < 70 && Math.abs(v.y - y) < 70) { clear = false; break; } if (!clear) continue; return { x, y, dir: pick(dirs) }; }
  return null;
}
G.randomRoadNear = randomRoadNear;
let copT = 0, seenT = 0;

/* ---- driving, pursuit and combat feel (GPT-6.3 Astra) ---- */
const roadProbe = { x: 0, y: 0 };
const padDrive = { thr: 0, steer: 0, hb: false };
const searchReport = { x: 0, y: 0 };
const evadeSecs = [0, 13, 20, 26, 30, 39];
const sightPx = [0, 260, 305, 405, 425, 510];
const defaultCops = [0, 1, 2, 2, 3, 4];
const radioDist = new Int16Array(69 * 69), radioQ = new Int16Array(69 * 69), radioStep = [1, 69, -1, -69];
const attackers = [null, null];
let radioX = -100000, radioY = -100000, reportX = 0, reportY = 0, badge = 0;
let rammer = null, ramWait = 0, shotWait = 0, fightTime = 0, nextSwing = 0, streetDt = 1 / 60, officerStrike = false, pursuitAge = 0, combatDead = false, underFire = false;
G.resetPursuitCombat = function () { // nothing from a lost fight or chase leaks into the next try
  clearGunfire();
  if (rammer) stopRam(rammer); rammer = null; ramWait = shotWait = nextSwing = 0;
  for (let i = 0; i < 2; i++) { const p = attackers[i]; if (p) { p.tell = 0; p._shots = 0; } attackers[i] = null; }
  for (const p of G.peds) { p.tell = p._shots = p._end = p._stun = p._stunEnd = p._openUntil = p._kick = p._yieldEnd = p._acquire = p._scan = p.bustT = p.punchT = 0; p._noticed = p._gunTell = p._visual = false; p._yieldCar = null; p._yieldTick = p._eyeTick = -1; if (p.kind === 'cop' || p.hostile || p.guard) p.cd = 0; }
  for (const v of G.vehicles) { v._noseT = 0; if (!isUnit(v)) continue; v.tell = v._charge = v._acquire = v._scan = v._chasing = v._door = v.backOff = 0; v._visual = v._eyes = false; v._eyeTick = -1; }
  P._chain = P._chainUntil = P._nextPistol = P.punchT = P.cd = 0; G.ramCd = G.heatUpT = 0; badge = copT = seenT = pursuitAge = 0; officerStrike = false; radioX = radioY = -100000;
};
function isUnit(v) { return v.type === 'cop' || v.type === 'fed'; }
function decay(t, h) { return Math.max(0, (t || 0) - h); }
function easeK(k, h) { return 1 - Math.exp(-k * h); }
function axisDrive(x, dead, full) { return Math.sign(x) * clamp((Math.abs(x) - dead) / (full - dead), 0, 1); }
/* GAMEPAD: standard-mapping poll, additive alongside touch/keyboard (Astra) */
function readDrivePad() {
  if (typeof navigator === 'undefined' || (typeof document !== 'undefined' && document.hidden)) return null;
  let slots;
  try {
    if (typeof navigator.getGamepads !== 'function') return null;
    slots = navigator.getGamepads();
  } catch (err) { return null; }
  if (!slots) return null;
  for (let i = 0; i < slots.length; i++) {
    const p = slots[i];
    if (!p || p.connected === false) continue;
    if (p.mapping && p.mapping !== 'standard') continue;
    const buttons = p.buttons || [];
    const button = n => { const b = buttons[n]; if (!b) return 0; const x = typeof b === 'number' ? b : b.value || (b.pressed ? 1 : 0); return Math.max(0, Math.min(1, x)); };
    const trigger = n => Math.max(0, (button(n) - .06) / .94);
    const x = Math.max(-1, Math.min(1, (p.axes && p.axes[0]) || 0));
    const left = button(14) > .5, right = button(15) > .5;
    const steer = left || right ? Number(right) - Number(left) : Math.sign(x) * Math.max(0, (Math.abs(x) - .16) / .84);
    const gas = Math.max(trigger(7), button(0));
    const brake = Math.max(trigger(6), button(1));
    const hb = button(2) > .5;
    if (steer || gas || brake || hb) return { steer, gas, brake, hb };
  }
  return null;
}
function driveInput(v, dt) {
  const touchCar = I.src === 'touch' && !!(G.player && G.player.car);
  const kb = I.src === 'kb';
  const gp = kb ? null : readDrivePad();
  const hb = (touchCar ? !!I.touchHB : !!I.brake) || !!(gp && gp.hb), c = Math.cos(v.a), s = Math.sin(v.a), f = v.vx * c + v.vy * s, fast = clamp(Math.abs(f) / 220, 0, 1);
  let u = kb ? (+!!I.right) - (+!!I.left) : (I.steerDirect ? I.mx : axisDrive(I.mx, .09, .86)); /* TOUCH */
  let t = kb ? (I.up ? 1 : I.down ? -1 : 0) : -axisDrive(I.my, .13, .92);
  if (gp && !u) u = gp.steer;
  if (!kb) {
    // progressive steering; full lock remains available
    u *= 1 - (.24 + .27 * fast) * (1 - Math.abs(u));
    // keep a little power through a sideways thumbstick turn
    if (!gp && I.joy && !(I.gas || I.brake || I.touchHB) && f > 28 && Math.abs(u) > .24 && t >= 0 && I.my < .1) t = Math.max(t, .29 * Math.abs(u));
    // small straightening help on the street grid, never against the stick
    if (!hb && !u && f > 72 && W.isRoad(Math.floor(v.x / T), Math.floor(v.y / T))) {
      const err = angd(Math.round(v.a / (PI / 2)) * PI / 2, v.a), lateral = -v.vx * s + v.vy * c;
      if (Math.abs(err) < .14) u = clamp(err * 2.1 - lateral * .003, -.20, .20);
    }
  }
  const old = v._wheel || 0, steeringRate = !u || u * old < 0 ? 23 : kb ? 10 : 16;
  v._wheel = old + (u - old) * easeK(steeringRate, dt);
  if (touchCar && (I.brake || I.gas)) {
    t = (I.gas ? 1 : 0) - (I.brake ? 1 : 0);
    v._gas = 0;
  } else if (gp && (gp.gas || gp.brake)) {
    t = gp.gas - gp.brake;
    v._gas = 0;
  } else {
    const gas = v._gas || 0;
    v._gas = gas + (t - gas) * easeK(t * gas < 0 || t <= 0 ? 27 : 14, dt);
    t = Math.abs(v._gas) < .007 ? 0 : v._gas;
  }
  padDrive.thr = t; padDrive.steer = Math.abs(v._wheel) < .004 ? 0 : v._wheel; padDrive.hb = hb;
  return padDrive;
}
function damageVehicle(v, d, byPlayer) {
  if (v.dead || v.spec.hp > 5000 || d <= 0) return;
  v.hp = Math.max(0, v.hp - d * (v === P.car ? .5 : 1)); v.flash = .1;
  if (!v.hp && !v.fireT) { v.fireT = v === P.car ? 5.5 : 3.2; v._byPlayer = byPlayer; if (v === P.car) G.toast('The car is burning. Get out!'); }
}
function roadStrip84(ax, ay, bx, by) {
  const x0 = Math.floor((Math.min(ax,bx) - 1.1) / T);
  const y0 = Math.floor((Math.min(ay,by) - 1.1) / T);
  const x1 = Math.floor((Math.max(ax,bx) + 1.1) / T);
  const y1 = Math.floor((Math.max(ay,by) + 1.1) / T);
  if (x0 < 0 || y0 < 0 || x1 * T >= W.WPX || y1 * T >= W.HPX) return false;
  for (let y=y0; y<=y1; y++) for (let x=x0; x<=x1; x++)
    if (W.tileAt(x,y) !== TT.ROAD) return false;
  return true;
}

function tireStep84(v, x, y, c0, s0, c, s, ink) {
  const q = G.tire84;
  if (!q) return;
  let p = q.cars.get(v);
  if (!ink) {
    if (p) p.live = false;
    return;
  }
  if (!p) {
    p = { wheels: [{},{}] };
    q.cars.set(v,p);
  }
  const mine = v === P.car;
  const join = p.live && p.mine === mine && p.tick >= q.tick-1 &&
    p.x === x && p.y === y && p.c === c0 && p.s === s0;
  p.live = true;
  p.x = v.x; p.y = v.y; p.c = c; p.s = s; p.tick = q.tick; p.mine = mine;
  const rear = v.spec.L * .30, offset = v.spec.Wd * .39;
  for (let j=0; j < 2; j++) {
    const w = p.wheels[j], side = j ? offset : -offset;
    if (!join) {
      w.x = x - c0 * rear - s0 * side;
      w.y = y - s0 * rear + c0 * side;
      w.nx = w.ny = 0;
    }
    const X = v.x - c * rear - s * side;
    const Y = v.y - s * rear + c * side;
    const dx = X - w.x, dy = Y - w.y;
    const d = Math.hypot(dx,dy);
    if (d < 4) continue;
    if (d <= 14 && roadStrip84(w.x,w.y,X,Y)) {
      const nx = -dy * 1.1 / d, ny = dx * 1.1 / d;
      if (w.nx * nx + w.ny * ny < .6) { w.nx = nx; w.ny = ny; }
      const i = (q.next % q.cap) * 10, a = q.data;
      a[i] = w.x + w.nx; a[i+1] = w.y + w.ny;
      a[i+2] = w.x - w.nx; a[i+3] = w.y - w.ny;
      a[i+4] = X + nx; a[i+5] = Y + ny;
      a[i+6] = X - nx; a[i+7] = Y - ny;
      a[i+8] = q.now; a[i+9] = ink;
      q.next++;
      q.first = Math.max(q.first,q.next-q.cap);
      w.nx = nx; w.ny = ny;
    } else w.nx = w.ny = 0;
    w.x = X; w.y = Y;
  }
}
function indexProp84(p, add) {
  const g = G.destructGrid84;
  const k = Math.floor(p.x / 96) + 4096 * Math.floor(p.y / 96);
  let cell = g.get(k);
  if (add) {
    if (!cell) g.set(k, cell = new Set());
    cell.add(p);
  } else if (cell) {
    cell.delete(p);
    if (!cell.size) g.delete(k);
  }
}

function resetProps84() {
  const old = W.destructibles || [];
  W.destructibles = [];
  G.propMap84 = new Map();
  G.destructGrid84 = new Map();
  G.debris84 = [];
  G.propTried84 = new Set();
  G.propRev84 = (G.propRev84 || 0) + 1;
  for (const p of old) if (p.refs) {
    p.broken = false;
    G.propTried84.add(p.id);
    W.destructibles.push(p);
    G.propMap84.set(p.id,p);
    indexProp84(p,true);
  }
}

G.bindProp84 = function (id,kind,x,y) {
  if (!G.propMap84) resetProps84();
  G.propTried84.add(id);
  let p = G.propMap84.get(id);
  if (!p) {
    p = {id,kind,x,y,refs:0,broken:false};
    W.destructibles.push(p);
    G.propMap84.set(id,p);
  }
  p.refs++;
  if (p.refs === 1) {
    p.x = x;
    p.y = y;
    if (!p.broken) indexProp84(p,true);
  }
  return p;
};

G.unbindProp84 = function (p) {
  if (p.refs > 0) p.refs--;
  if (!p.refs) indexProp84(p,false);
};

const breakSpec84 = {
  bin:[3.5,15], sign:[1.4,28], lamp:[2.6,35], hydrant:[3,35],
  mailbox:[3.5,25], cone:[3,8], crate:[5,22],
  bench:[5,28], news:[4.5,22], shelter:[5,40], cart:[4.5,20]
};

function strikeProps84(v,x,y,c0,s0,c,s,speed) {
  const grid = G.destructGrid84;
  if (!grid || !grid.size || speed < 8) return;
  const dx = v.x-x, dy = v.y-y, d2 = dx * dx + dy * dy;
  if (d2 < 1e-8 || d2 > 144) return;
  const l = v.spec.L / 2, w = v.spec.Wd / 2, r = l+w+5;
  const x1 = Math.floor((Math.max(x,v.x)+r)/96);
  const y1 = Math.floor((Math.max(y,v.y)+r)/96);
  for (let j=Math.floor((Math.min(y,v.y)-r)/96); j<=y1; j++) {
    for (let i=Math.floor((Math.min(x,v.x)-r)/96); i<=x1; i++) {
      const cell = grid.get(i + 4096 * j);
      if (!cell) continue;
      for (const p of cell) {
        const spec = breakSpec84[p.kind];
        if (!spec || speed < spec[1] || p.broken) continue;
        const a = l + spec[0], b = w + spec[0];
        const u = p.x-x, t = p.y-y;
        const f = u * c0 + t * s0, h = t * c0 - u * s0;
        const F = (u-dx) * c + (t-dy) * s, H = (t-dy) * c - (u-dx) * s;
        if (Math.min(f,F)>a || Math.max(f,F)<-a ||
            Math.min(h,H)>b || Math.max(h,H)<-b ||
            Math.abs(f * H-h * F) > a * Math.abs(H-h)+b * Math.abs(F-f)) continue;
        p.broken = true;
        indexProp84(p,false);
        G.propRev84++;
        if (G.debris84.length >= 16) G.debris84.shift();
        G.debris84.push({kind:p.kind,x:p.x,y:p.y,a:Math.atan2(dy,dx),speed,t:0});
      }
    }
  }
}

// Stunt jumps: a minimal, additive height/airborne layer bolted on top of the ground-based
// vx/vy/slip/grip model above — never reads or writes v.vx/v.vy/v.a/skid, only v.z/v.vz.
function rampZones84() {
  if (G._rampZones84) return G._rampZones84;
  const L = W.LOC, zones = [];
  // real landmark coordinates (already used by the ferry/marina/wharf/fairgrounds systems),
  // offset a short distance onto open levee/lot ground beside each so the trigger isn't inside a building
  if (L.marina) zones.push({ x: L.marina.x + 60, y: L.marina.y + 20, r: 46 });
  if (L.wharf) zones.push({ x: L.wharf.x - 70, y: L.wharf.y - 10, r: 46 });
  if (L.fair) zones.push({ x: L.fair.x + 40, y: L.fair.y + 60, r: 46 });
  return G._rampZones84 = zones;
}
function stepStunt84(v, dt, mine) {
  if (v._stuntCD84 > 0) v._stuntCD84 -= dt;
  if (v.z > 0 || v.vz) {
    v.vz -= 360 * dt;
    v.z += v.vz * dt;
    if (v.z <= 0) {
      v.z = 0; v.vz = 0; v._airborne84 = false; v._stuntCD84 = .5;
      if (mine) { G.cam.shake = Math.max(G.cam.shake || 0, 2.2); }
      spark(v.x, v.y, 2);
    }
    return;
  }
  if (v._airborne84 || v._stuntCD84 > 0 || v.type === 'streetcar' || v.type === 'float' || v.ai === 'rail' || v.dead) return;
  const speed = Math.hypot(v.vx, v.vy);
  if (speed < 110 || !(mine || v.driver)) return;
  for (const rz of rampZones84()) {
    const dx = v.x - rz.x, dy = v.y - rz.y;
    if (dx * dx + dy * dy <= rz.r * rz.r) {
      v._airborne84 = true;
      v.vz = Math.min(230, 70 + speed * .55);
      v.z = .1;
      if (mine) G.cam.shake = Math.max(G.cam.shake || 0, 1.4);
      break;
    }
  }
}
// player car vs a lone street-tree trunk ahead: rather than a dead stop, the car sheds speed once and
// slips sideways past the post (the same impact still counts for damage, sound and shake)
function slipPost84(v, nx, ny, dx, dy, c, s, steer) {
  const f = v.vx * c + v.vy * s, imp = -(v.vx * nx + v.vy * ny);
  if (f < 40 || imp <= 0 || nx * c + ny * s > -.2) return 0;
  const lat = ny * c - nx * s, side = Math.abs(lat) > .04 ? Math.sign(lat) : steer ? Math.sign(steer) : v.id & 1 ? 1 : -1;
  const lx = -s * side, ly = c * side, shift = Math.min(3, Math.hypot(dx, dy) / Math.max(.35, Math.abs(nx * lx + ny * ly)));
  v.x += lx * shift; v.y += ly * shift;
  if (v._postT84 > 0) return -1;
  const keep = .5 + .25 * Math.min(1, Math.abs(lat) * 1.6); v.vx *= keep; v.vy *= keep; v.a += side * .06; v._postT84 = .35;
  return imp;
}
function stepVehicle(v, dt, thr, steer, hb) {
  const startX84 = v.x, startY84 = v.y;
  const startCos84 = Math.cos(v.a), startSin84 = Math.sin(v.a);
  const sp = v.spec, r = sp.Wd * .5, arm = sp.L * .5 - r, mine = v === P.car, npc = v.ai === 'traffic' || v.ai === 'route' || v.ai === 'rail';
  const limit = sp.max * surface(v.x, v.y) * (v.hp < sp.hp * .30 ? .78 : 1);
  if (v.fireT || v.dead) thr = 0;
  thr = clamp(thr, -1, 1); steer = clamp(steer, -1, 1);
  // wedged between trees, posts or yards: after a moment on the gas the car shoulders past posts and can turn on the spot
  if (mine) {
    if (Math.abs(thr) > .25 && !v.fireT) { if (v._wx == null || Math.abs(v.x - v._wx) + Math.abs(v.y - v._wy) > 14) { v._wx = v.x; v._wy = v.y; v._wt = 0; } else if ((v._wt = (v._wt || 0) + dt) > .6) { v._wt = 0; v._free = 1; } }
    v._free = decay(v._free, dt);
  }
  const loose = npc || mine && v._free > 0;
  // bounded substeps keep grip, rotation and wall contacts stable
  const n = Math.max(1, Math.ceil(dt * (npc ? 60 : 100) - 1e-8)), h = dt / n;
  let c = Math.cos(v.a), s = Math.sin(v.a), impact = 0, ix = 0, iy = 0, postImp = 0;
  for (let i = 0; i < n; i++) {
    let f = c * v.vx + s * v.vy, l = c * v.vy - s * v.vx;
    const speed = Math.sqrt(f * f + l * l), q = clamp(speed / sp.max, 0, 1);
    // BRAKE straight ahead is a service brake; BRAKE plus steering releases the rear
    const u = Math.abs(steer), drift = hb && f > 36 && (u > .20 || Math.abs(l) > 26), brake = hb && !drift;
    const tx84 = v.x, ty84 = v.y, tc84 = c, ts84 = s;
    const hard84 = (brake && Math.abs(f) > 60) ||
      (!hb && thr * f < 0 && Math.abs(thr) >= .8 && Math.abs(f) > 90);
    v._noseT = decay(v._noseT, h);
    // nose against a wall with the throttle down: pivot toward the stick and slide along it
    const pivot = mine && v._noseT > 0 && !hb && thr > .07 && u > .12 && speed < 93 && c * v._nx + s * v._ny < -.09;
    if (pivot) {
      const sign = Math.sign(steer), tx = v._ny * sign, ty = -v._nx * sign, along = v.vx * tx + v.vy * ty, targetSlide = (32 + 42 * thr) * (.65 + .35 * u) * (G.DRIVE && G.DRIVE.slide === 'on' ? .6 : 1), slide = along + (targetSlide - along) * easeK(8, h);
      v.a += sign * (1.35 + 1.45 * u) * h; c = Math.cos(v.a); s = Math.sin(v.a); v.vx = tx * slide; v.vy = ty * slide; v.skid = false;
    } else {
    let df = 0;
    if (brake) df = -Math.sign(f) * Math.min(Math.abs(f), 460 * h);
    else if (thr * f < 0 && Math.abs(f) > 14) df = -Math.sign(f) * Math.min(Math.abs(f), Math.abs(thr) * 424 * h);
    else if (thr) { const top = limit * (thr < 0 ? .42 : 1), gas = Math.abs(thr), acc = sp.acc * (thr < 0 ? .72 : 1) * (1 - .31 * q * q); df = Math.sign(thr) * Math.min(acc * gas * h, Math.max(0, top - speed)); }
    v.vx += c * df; v.vy += s * df;   // engine force in the old body direction
    const turn = sp.turn * Math.min(1, Math.abs(f) / (mine ? 48 : 58)) * (1 - .37 * q) * (drift ? 1.98 : 1);
    v.a += h * steer * turn * (f < 0 ? -1 : 1); c = Math.cos(v.a); s = Math.sin(v.a);
    if (mine && v._free > 0 && speed < 40) { v.a += h * steer * 1.7; c = Math.cos(v.a); s = Math.sin(v.a); }
    // the body rotated, world momentum has not: resolve it against the new tire direction
    f = c * v.vx + s * v.vy; l = c * v.vy - s * v.vx; const m = Math.sqrt(f * f + l * l);
    if (m > .001) {
      const corner = mine && thr >= 0 && !hb ? clamp(u * 1.65, 0, 1) : 0;
      const slideAssist = mine && drift && G.DRIVE && G.DRIVE.slide === 'on';
      const slip = Math.atan2(l, Math.abs(f)), grip = (drift ? 4.15 : Math.max(12, sp.grip * 2.35)) * (1 - corner * .4 * clamp(speed / 160, 0, 1)) * (slideAssist ? 1.35 : 1), a = slip * Math.exp(-grip * h);
      const coast = .78 - corner * (.66 - .27 * clamp(thr / .29, 0, 1));
      const roll = brake ? .08 : drift ? .23 : coast * (1 - Math.abs(thr)), scrub = drift ? .21 : .92 - .51 * corner, drag = roll + scrub * slip * slip;
      let z = m * Math.exp(-drag * h); const cap = limit * (f < 0 ? .42 : 1);
      if (z > cap) z -= (z - cap) * easeK(5, h);
      if (!thr && !drift) z = Math.max(0, z - h * 12);
      f = (Math.abs(f) < 14 && thr && !brake ? Math.sign(thr) : f < 0 ? -1 : 1) * Math.cos(a) * z; l = Math.sin(a) * z; v.vx = c * f - s * l; v.vy = s * f + c * l;
    } else v.vx = v.vy = 0;
    v.skid = (drift && speed > 62) || Math.abs(l) > 65;
    }
    v.x += v.vx * h; v.y += v.vy * h;
    // walls: keep the tangential velocity through a glancing scrape
    for (let k = -1; k <= 1; k += sp.L > 60 ? 1 : 2) {
      const x = v.x + c * arm * k, y = v.y + s * arm * k; roadProbe.x = x; roadProbe.y = y;
      const hit = pushOut(
        roadProbe, r, loose,
        startX84 + startCos84 * arm * k,
        startY84 + startSin84 * arm * k
      ); if (!hit) continue;
      const nx = hit.nx, ny = hit.ny, dx = roadProbe.x - x, dy = roadProbe.y - y;
      const slip84 = mine && hit.lone ? slipPost84(v, nx, ny, dx, dy, c, s, steer) : 0;
      if (slip84) { if (slip84 > impact) { impact = slip84; ix = roadProbe.x - nx * r; iy = roadProbe.y - ny * r; } if (slip84 > postImp) postImp = slip84; c = Math.cos(v.a); s = Math.sin(v.a); continue; }
      v.x += dx; v.y += dy; if (mine && k === 1 && thr > 0 && c * nx + s * ny < -.09) { v._nx = nx; v._ny = ny; v._noseT = .32; }
      if (!pivot) { v.a += clamp(k * (c * dy - s * dx) * .58 / Math.max(8, arm), -.105, .105); c = Math.cos(v.a); s = Math.sin(v.a); }
      const imp = -(v.vx * nx + v.vy * ny);
      if (imp > 0) { const kick = imp * (imp > 105 ? 1.09 : 1); v.vx += kick * nx; v.vy += kick * ny; if (imp > impact) { impact = imp; ix = roadProbe.x - nx * r; iy = roadProbe.y - ny * r; } if (hit.post && imp > postImp) postImp = imp; }
    }
    // the front/rear probes above are a centerline capsule and round off the body's sharp
    // corners; at a glancing angle a corner can clear the capsule while still inside a wall
    // tile, so also probe the four actual corners with a small radius to catch that case
    const cr = 3, clx = arm + r - cr, cly = r - cr;
    for (let cxk = -1; cxk <= 1; cxk += 2) for (let cyk = -1; cyk <= 1; cyk += 2) {
      const ox = clx * cxk, oy = cly * cyk;
      const x = v.x + c * ox - s * oy, y = v.y + s * ox + c * oy; roadProbe.x = x; roadProbe.y = y;
      const hit = pushOut(
        roadProbe, cr, loose,
        startX84 + startCos84 * ox - startSin84 * oy,
        startY84 + startSin84 * ox + startCos84 * oy
      ); if (!hit) continue;
      const nx = hit.nx, ny = hit.ny, dx = roadProbe.x - x, dy = roadProbe.y - y;
      const slip84 = mine && hit.lone ? slipPost84(v, nx, ny, dx, dy, c, s, steer) : 0;
      if (slip84) { if (slip84 > impact) { impact = slip84; ix = roadProbe.x - nx * cr; iy = roadProbe.y - ny * cr; } if (slip84 > postImp) postImp = slip84; c = Math.cos(v.a); s = Math.sin(v.a); continue; }
      v.x += dx; v.y += dy;
      const imp = -(v.vx * nx + v.vy * ny);
      if (imp > 0) { const kick = imp * (imp > 105 ? 1.09 : 1); v.vx += kick * nx; v.vy += kick * ny; if (imp > impact) { impact = imp; ix = roadProbe.x - nx * cr; iy = roadProbe.y - ny * cr; } if (hit.post && imp > postImp) postImp = imp; }
    }
    const mark84 = !pivot && !v.dead && !v.fireT && (mine || v.driver) &&
      v.type !== 'streetcar' && v.type !== 'float' && (hard84 || v.skid);
    const ink84 = mark84 ? clamp(.25 + speed / 1200 + Math.abs(l) / 380, .28, .62) : 0;
    tireStep84(v,tx84,ty84,tc84,ts84,c,s,ink84);
    if (!pivot && !v.dead && (mine || v.driver) &&
      v.type !== 'streetcar' && v.type !== 'float' && v.ai !== 'rail')
      strikeProps84(v,tx84,ty84,tc84,ts84,c,s,speed);
  }
  v.x = clamp(v.x, 24, W.WPX - 24); v.y = clamp(v.y, 24, W.HPX - 24);
  stepStunt84(v, dt, mine);
  v.flash = decay(v.flash, dt); v.hitCd = decay(v.hitCd, dt); if (v._postT84) v._postT84 = decay(v._postT84, dt); v.backOff = decay(v.backOff, dt);
  // shared damage allowance across all pursuing police cars
  const reserve = Math.min(10, sp.hp * .067); v._budget = Math.min(reserve, (v._budget == null ? reserve : v._budget) + Math.min(2.55, sp.hp * .017) * dt);
  if (impact > 70) {
    damageVehicle(v, (impact - 70) * .105 + (postImp > 105 ? postImp * .09 : 0));
    if (v === P.car || impact > 120) sfxAt('crash', v.x, v.y, clamp(impact / 260, .25, 1));
    if (v === P.car) { G.cam.shake = Math.min(8, impact / 40); if (G.onPlayerCrash) G.onPlayerCrash(null, impact); }
    spark(ix, iy, 4);
  }
  if (v.hp < sp.hp * .38 && !v.dead) { v.smokeT = (v.smokeT || 0) - dt; if (v.smokeT <= 0) { v.smokeT += v.fireT ? .04 : .12; part(v.x + c * sp.L * .35, v.y + s * sp.L * .35, v.fireT ? 'fire' : 'smoke'); } }
  if (v.fireT > 0 && (v.fireT -= dt) <= 0) explode(v);
}
function stopRam(v) { if (rammer !== v) return; rammer = null; ramWait = 6.5; v._charge = 0; v.tell = 0; v.backOff = Math.max(v.backOff || 0, 1.9); }
function vehicleHit(a, b, imp, ex, ey, ma, mb, va, vb) {
  const pc = P.car, o = a === pc ? b : b === pc ? a : null, da = (imp - 40) * .07 * Math.min(2, mb / ma), db = (imp - 40) * .07 * Math.min(2, ma / mb);
  if (!o || !isUnit(o)) { damageVehicle(a, da); damageVehicle(b, db); return; }
  const chasing = o.ai === 'cop' || o.siren || o.backOff > 0 || heatLevel() > 0;
  const mine = a === pc ? va : vb, theirs = a === pc ? vb : va, nose = (a === pc ? -1 : 1) * (ex * Math.cos(pc.a) + ey * Math.sin(pc.a));
  // only a deliberate frontal hit on a unit that is not chasing you is a crime
  if (!chasing && !(G.ramCd > 0) && mine > 90 && mine > Math.max(0, theirs) + 55 && nose > .65) { G.ramCd = 3; addHeat(S.heat < 1 ? 1 : .25, 'Ramming a police unit'); }
  const committed = rammer === o && o._charge > 0 && !o.tell, base = (a === pc ? da : db) * .5, reserve = Math.min(10, pc.spec.hp * .067), available = pc._budget == null ? reserve : pc._budget;
  const cost = Math.min(available, base * (committed ? 1 : chasing ? .52 : 1), committed ? 9 : 5); pc._budget = available - cost;
  damageVehicle(pc, cost * 2); damageVehicle(o, a === pc ? db : da); stopRam(o); o.backOff = Math.max(o.backOff || 0, 1.6);
}
/* police knowledge: units only know the last place somebody saw you */
function reportAt(x, y) { reportX = searchReport.x = x; reportY = searchReport.y = y; }
function hasEyes(o, l) { // a short moment to recognise you, except up close
  if (!l) { o._visual = false; o._acquire = 0; return false; }
  const q = P.car || P, dx = q.x - o.x, dy = q.y - o.y, d2 = dx * dx + dy * dy, range = sightPx[l];
  if (d2 >= range * range || !los(o.x, o.y, q.x, q.y)) { o._visual = false; o._acquire = 0; return false; }
  if (l === 3 || l >= 5 || d2 < 86 * 86) { o._visual = true; return true; }
  if (o._visual) return true;
  if (o._eyeTick !== fightTime) { o._eyeTick = fightTime; o._acquire = (o._acquire || 0) + streetDt; }
  if (o._acquire >= (l === 1 ? .36 : l === 2 ? .28 : .13)) { o._visual = true; return true; }
  return false;
}
function roadGuide(x, y) {
  const tx = Math.floor(reportX / T), ty = Math.floor(reportY / T);
  if (tx !== radioX || ty !== radioY) {
    radioX = tx; radioY = ty; radioDist.fill(0); let end = 0;
    for (let r = 0; r <= 4 && !end; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const rx = tx + i, ry = ty + j; if (rx < 0 || ry < 0 || rx * T >= W.WPX || ry * T >= W.HPX || !W.isRoad(rx, ry)) continue; const z = 2380 + j * 69 + i; radioDist[z] = 1; radioQ[end++] = z; }
    for (let head = 0; head < end; head++) { const z = radioQ[head], i = z % 69, j = (z / 69) | 0; if (!i || i === 68 || !j || j === 68) continue;
      for (let k = 0; k < 4; k++) { const u = z + radioStep[k]; if (radioDist[u]) continue; const rx = tx + u % 69 - 34, ry = ty + ((u / 69) | 0) - 34; if (rx < 0 || ry < 0 || rx * T >= W.WPX || ry * T >= W.HPX) continue; if (W.isRoad(rx, ry)) { radioDist[u] = radioDist[z] + 1; radioQ[end++] = u; } } }
  }
  const i = Math.floor(x / T) - tx + 34, j = Math.floor(y / T) - ty + 34; if (i < 2 || i > 66 || j < 2 || j > 66) return null;
  let z = j * 69 + i;
  for (let h = 0; h < 2; h++) { let best = z, d = radioDist[z] || 32767; for (let k = 0; k < 4; k++) { const u = z + radioStep[k]; if (radioDist[u] && radioDist[u] < d) { d = radioDist[u]; best = u; } } if (best === z) break; z = best; }
  if (!radioDist[z] || radioDist[z] === 1) return null;
  roadProbe.x = (tx + z % 69 - 33.5) * T; roadProbe.y = (ty + ((z / 69) | 0) - 33.5) * T; return roadProbe;
}
function searchPoint(o, dt) {
  const x = reportX, y = reportY, d = Math.hypot(o.x - x, o.y - y);
  if (o._reportX !== x || o._reportY !== y) { o._reportX = x; o._reportY = y; o._scan = 0; }
  if (d > 190) o._scan = 0;
  if (d > 75 && !o._scan && !los(o.x, o.y, x, y)) { const g = roadGuide(o.x, o.y); if (g) return g; }
  if (d < 95 || o._scan > 0) {
    o._scan = decay(o._scan, dt);
    if (!o._scan || Math.hypot(o.x - o._sx, o.y - o._sy) < 36) { o._scan = rand(1.7, 2.7); o._sx = x; o._sy = y;
      for (let n = 0; n < 10; n++) { const i = Math.floor(x / T + rand(-5, 6)), j = Math.floor(y / T + rand(-5, 6)); if (i < 0 || j < 0 || i * T >= W.WPX || j * T >= W.HPX) continue; const gx = (i + .5) * T, gy = (j + .5) * T; if (W.isRoad(i, j) && los(o.x, o.y, gx, gy)) { o._sx = gx; o._sy = gy; break; } } }
    roadProbe.x = o._sx; roadProbe.y = o._sy;
  } else { roadProbe.x = x; roadProbe.y = y; }
  return roadProbe;
}
function chaseAI(v, dt, target, aggressive) {
  const police = isUnit(v) && v.ai === 'cop', lvl = police ? heatLevel() : 0; let x = target.x, y = target.y;
  const pd = Math.hypot(x - v.x, y - v.y), speed = Math.hypot(v.vx, v.vy); let goal = v.spec.max, hb = false;
  if (!police) { // story gangster cars still pursue directly
    const g = pd >= 150 && (target === P || target === P.car) && fieldTarget(v.x, v.y, 3);
    if (g) { x = g.x; y = g.y; } else { x += (target.vx || 0) * .25; y += (target.vy || 0) * .25; }
    if (!aggressive && pd < 85) goal = 0;
  } else if (!v._eyes) { const g = searchPoint(v, dt); x = g.x; y = g.y; const nr = Math.hypot(v.x - reportX, v.y - reportY) < 150; goal = lvl === 1 ? (nr ? 64 : 143) : lvl === 2 ? (nr ? 72 : 165) : nr ? 83 : 182 + 9 * lvl; }
  else {
    v._scan = 0; const car = target === P.car, ts = car ? Math.hypot(target.vx, target.vy) : 0, c = Math.cos(target.a), s = Math.sin(target.a), wing = lvl >= 2 && v._slot % 2 === 1, gap = wing ? 45 : lvl === 1 ? 108 : 76;
    if (aggressive) { if (v.tell > 0) goal = Math.max(60, ts - 15); else { x = v._rx; y = v._ry; } } // wind-up, then commit to a predicted point you can dodge
    else if (!car || ts < 42) goal = clamp((pd - 61) * 2.2, 0, 140);
    else {
      const lead = wing ? clamp(ts * .58, 52, 133) : -gap, side = wing ? (v._side || 1) * 23 : 0, gx = x + c * lead - s * side, gy = y + s * lead + c * side;
      if (!W.solidPx(gx, gy) && los(v.x, v.y, gx, gy)) { x = gx; y = gy; }
      const actualMax = target.spec.max * surface(target.x, target.y) * (target.hp < target.spec.hp * .30 ? .78 : 1);
      const cap = lvl === 1 ? Math.min(192, actualMax * .79) : lvl === 2 ? (wing ? Math.min(229, actualMax * .95) : Math.min(216, actualMax * .89)) : lvl === 3 ? Math.min(264, actualMax * (.97 + .108 * clamp((actualMax - 195) / 50, 0, 1))) : lvl === 4 ? Math.min(269, actualMax * (1.035 + .063 * clamp((actualMax - 195) / 50, 0, 1))) : 286;
      goal = clamp(ts + (pd - gap) * .68 + (wing ? 26 : -9), 45, Math.max(45, cap));
      if (wing && (v.x - target.x) * c + (v.y - target.y) * s > 42) goal = Math.min(goal, ts * .86); // slow across the escape line
      if (!wing && pd < gap) { goal = Math.min(goal, Math.max(0, ts - 66)); x = target.x + c * 36; y = target.y + s * 36; }
      if (lvl === 1 && v._chasing > 4.4) goal *= .62; else if (lvl === 2 && v._chasing > 4.9) goal *= .67; // now and then leave an opening
    }
  }
  if (v.backOff > 0) goal = Math.min(goal, 55);
  const df = angd(Math.atan2(y - v.y, x - v.x), v.a), ad = Math.abs(df); let steer = clamp(df * 2.4, -1, 1);
  if (ad > .55) goal = Math.min(goal, clamp(165 - 65 * ad, 54, 140));
  hb = ad > 1.12 && speed > 115;
  const f = v.vx * Math.cos(v.a) + v.vy * Math.sin(v.a); let thr = goal < 2 && f < 5 ? 0 : clamp((goal - f) / 43 + .14, -1, 1);
  if (speed < 12 && thr > .25) v.stuckT = (v.stuckT || 0) + dt; else v.stuckT = 0;
  if (v.stuckT > .87) { v.rev = .72; v.stuckT = 0; }
  if (v.rev > 0) { v.rev -= dt; thr = -1; steer = -steer; hb = false; }
  stepVehicle(v, dt, thr, steer, hb); return pd;
}
function copCarAI(v, dt) {
  const l = heatLevel(), q = P.car || P; if (!l) { standDown(v); return trafficAI(v, dt); }
  if (P.dead) { stopRam(v); v.tell = 0; stepVehicle(v, dt, 0, 0, true); return; }
  if (badge !== l) changeBadge(l);
  v._eyes = hasEyes(v, l); v._chasing = ((v._chasing || 0) + dt) % 7.4;
  const d = v._eyes ? Math.hypot(q.x - v.x, q.y - v.y) : Infinity, ts = P.car && v._eyes ? Math.hypot(q.vx, q.vy) : 0, aim = v._eyes ? Math.atan2(q.y - v.y, q.x - v.x) : 0;
  if (rammer === v) {
    if (!v._eyes || !P.car || l < 3 || v.backOff > 0 || v.fireT) stopRam(v);
    else if (v.tell > 0) { v.tell = decay(v.tell, dt); if (!v.tell) { v._charge = .86; v._rx = q.x + q.vx * .92; v._ry = q.y + q.vy * .92; } }
    else if ((v._charge -= dt) <= 0) stopRam(v);
  } else if (!rammer && !ramWait && l >= 3 && P.car && ts > 50 && d > 63 && d < 154 && Math.abs(angd(aim, v.a)) < .48 && !(v.backOff > 0) && !v.fireT) { rammer = v; v.tell = .73; v._charge = 0; G.toast('Police ram!', .85); }
  chaseAI(v, dt, v._eyes ? q : searchReport, rammer === v);
  if (!v._eyes || v.fireT || !los(v.x, v.y, q.x, q.y)) return;
  const spd = Math.hypot(v.vx, v.vy); v._door = decay(v._door, dt);
  if (d < 108 && spd < 44 && ts < 55 && (v.copsOut || 0) < 2 && !v._door) {
    v._door = 1.15; const side = v.copsOut ? -18 : 18, cop = makePed('cop', v.x - Math.sin(v.a) * side, v.y + Math.cos(v.a) * side, { wpn: 'pistol' });
    v.copsOut = (v.copsOut || 0) + 1; cop.fromCar = v; cop.cd = 1; pushOut(cop, 6); sfxAt('door', v.x, v.y, .6); if (Math.random() < .5) bark(cop, 'cop', true);
  }
  // one shared firearms cooldown for the entire police force
  if (l >= 4 && d < 238 && P.car && !shotWait && !rammer) { shotWait = rand(4.8, 7.8); fire(v, aim + rand(-.32, .32), 'pistol', false); }
}
function changeBadge(l) {
  if (!badge) { const q = P.car || P; reportAt((Math.floor(q.x / 96) + .5) * 96, (Math.floor(q.y / 96) + .5) * 96); radioX = radioY = -100000; copT = 0; seenT = 0; ramWait = 4; shotWait = 5; S.heatT = evadeSecs[l]; }
  else S.heatT = clamp((S.heatT || 0) + evadeSecs[l] - evadeSecs[badge], 1, evadeSecs[l]);
  badge = l;
}
function addHeat(x, why) {
  if (S.noHeat || x <= 0) return; const b = heatLevel(); let nh = Math.min(5.9, S.heat + x);
  // minor driving offences never push an active chase past level 2
  if (b >= 1 && (why === 'Reckless driving' || why === 'Striking an officer' || why === 'Assault' || why === 'Ramming a police unit')) nh = b >= 3 ? S.heat : Math.min(nh, 2.95);
  if (Math.floor(nh) > b && b >= 1 && G.heatUpT > 0) nh = b + .95;
  if (P.car && why !== 'Officer down' && why !== 'Firing on police' && why !== 'Discharging a firearm') nh = Math.min(nh, Math.max(S.heat, 3.95));
  S.heat = Math.max(S.heat, nh); const l = heatLevel(); if (l > 0 && badge !== l) changeBadge(l);
  if (l > b) { G.heatUpT = 9; sfx('star'); if (why) G.toast(why, 2); }
}
function standDown(v) { stopRam(v); v.ai = 'traffic'; v.siren = false; v.lastX = -1; v.laneC = null; v._eyes = false; v._scan = 0; v.tell = 0; v._chasing = 0; const dd = W.laneDir(Math.floor(v.x / T), Math.floor(v.y / T)); if (dd.length) v.dir = dd[0]; }
function stepHeat(dt, finalStep) {
  streetDt = dt; fightTime += dt; if (P.dead && !combatDead) G.resetPursuitCombat(); combatDead = !!P.dead;
  if (S.noHeat || P.dead || G.downing || heatLevel()) clearGunfire();
  else if (gunCall && fightTime + 1e-7 >= gunCall.at) {
  addHeat(1 - S.heat, 'Someone phoned in shots fired.');
  reportAt(gunCall.x, gunCall.y);
  clearGunfire();
  }
  // officers do not walk into a live fight to cuff you: no arrests while a gang is on you
  underFire = false; if (!P.car) for (const p of G.peds) if ((p.kind === 'goon' || p.hostile) && p.kind !== 'cop' && p.st !== 'dead' && p.see && Math.abs(p.x - P.x) < 260 && Math.abs(p.y - P.y) < 260 && (!p.guard || p.alert)) { underFire = true; break; }
  for (let i = 0; i < 2; i++) { const o = attackers[i]; if (o && (o.st === 'dead' || o.st === 'down' || o.gone || o.inCar || !o.tell || o._end < fightTime - .10 || G.peds.indexOf(o) < 0)) cancelTell(o); }
  if (rammer && (rammer.dead || rammer.gone || rammer.fireT || !rammer.driver || rammer.ai !== 'cop' || G.vehicles.indexOf(rammer) < 0)) stopRam(rammer);
  G.ramCd = decay(G.ramCd, dt); G.heatUpT = decay(G.heatUpT, dt); ramWait = decay(ramWait, dt); shotWait = decay(shotWait, dt);
  const l = heatLevel(), q = P.car || P; if (l && badge !== l) changeBadge(l); if (!l) { badge = 0; seenT = 0; copT = 0; pursuitAge = 0; officerStrike = false; } else pursuitAge += dt;
  let want = S.maxCops == null ? defaultCops[l] : Math.min(S.maxCops, 5); if (l === 2 && pursuitAge < 8.5) want = Math.min(want, 1);
  let units = 0, seen = false, near = 1e9, activeRam = false;
  // units already chasing get priority over ambient patrols
  for (let pass = 0; pass < 2; pass++) for (const v of G.vehicles) {
    if (!isUnit(v) || v.gone || v.dead || !v.driver || v === P.car) continue;
    if (pass === 0 && v.ai !== 'cop') continue; if (pass === 1 && v.ai === 'cop') continue;
    const d = Math.hypot(q.x - v.x, q.y - v.y);
    if (!l || units >= want || v.fireT || d > 1500) { if (v.ai === 'cop') { standDown(v); v._visual = false; v._acquire = 0; if (l && d > 1500) v.gone = true; } continue; }
    if (pass === 1 && d > 650) continue;
    if (v.ai !== 'cop') { v._visual = false; v._acquire = 0; }
    v.ai = 'cop'; v.siren = true; v._slot = units++; if (!v._side) v._side = Math.random() < .5 ? -1 : 1; if (v === rammer) activeRam = true;
    near = Math.min(near, d); if (hasEyes(v, l)) seen = true;
  }
  if (rammer && !activeRam) stopRam(rammer);
  if (l) for (const p of G.peds) { if (p.kind !== 'cop' || p.st === 'dead' || p.st === 'down' || p.inCar || p.gone) continue; if (hasEyes(p, l)) seen = true; }
  // Suppressed while busted/wasted is resolving (G.downing): the player is already
  // defeated and a cop/pursuit can still be "near" for this one frame, which would
  // otherwise immediately re-arm the chase-music timer underneath the busted/wasted
  // sting and carry it straight into the respawn location.
  //
  // This is also the ONLY place that calls AudioSys.siren() per frame: the player's own
  // manually-toggled cruiser lightbar (P.car.siren, set by the L key — see bindInput below)
  // used to drive a second, independent AudioSys.siren() call every frame, racing this one.
  // Whichever of the two ran later in a given frame won, so with both a manual siren on and
  // a live pursuit near, the siren flipped on/off roughly twice a frame (~160 conflicting
  // events in under 7 seconds at 60fps) instead of settling on a state. Folded into one
  // decision: the player's own siren takes priority and always gets full proximity volume
  // (dist01 1, i.e. as loud as pursuit siren gets at zero range) since it's right under the
  // player, not out at some distance to compute near/900 against.
  const ownSiren = !!(P.car && P.car.driver && P.car.siren);
  try { if (finalStep !== false && window.AudioSys && !G.downing) AudioSys.siren(l > 0 && near < 900, clamp(1 - near / 900, 0, 1), false, ownSiren); } catch (e) {}
  if (!l) { if (S.heat > 0) { S.heat = Math.max(0, S.heat - dt * .04); if (!S.heat) { S.heatT = 0; if (G.onHeatLost) G.onHeatLost(); } } return; }
  if (seen) { reportAt(q.x, q.y); seenT = 0; S.heatT = Math.min(evadeSecs[l], S.heatT + dt * (l === 1 ? .20 : l === 2 ? .36 : l === 3 ? .90 : l === 4 ? .92 : 1.38)); } // a glimpse restores time gradually
  else { seenT += dt; S.heatT = Math.min(evadeSecs[l], S.heatT) - dt;
    if (S.heatT <= 0) { S.heat = 0; S.heatT = 0; badge = 0; seenT = 0; copT = 0; pursuitAge = 0; officerStrike = false; for (const v of G.vehicles) if (v.ai === 'cop' && !v.dead && v !== P.car) { standDown(v); v._visual = false; v._acquire = 0; } for (const p of G.peds) if (p.kind === 'cop') { p._visual = false; p._acquire = 0; } G.toast('They lost you.', 2.5); sfx('unlock'); if (G.onHeatLost) G.onHeatLost(); return; } }
  copT -= dt * (seen ? 1 : l <= 2 ? .35 : l === 4 ? .38 : .48); if (units >= want || copT > 0 || S.heatT < 5) return; copT = .85;
  const ca = Math.cos(q.a), sa = Math.sin(q.a);
  for (let i = 0; i < 5; i++) {
    const rear = !units && l >= 3 && i < 3, s = rear ? randomRoadNear(9, 12, false) : randomRoadNear(10, 17, true); if (!s) continue;
    const dx = s.x - q.x, dy = s.y - q.y, distance = Math.hypot(dx, dy); if (dx * ca + dy * sa > (rear ? -.62 : .12) * distance) continue; // never straight ahead
    if (Math.hypot(s.x - reportX, s.y - reportY) > 660) continue;
    const v = makeVehicle(l === 5 && Math.random() < .5 ? 'fed' : 'cop', s.x, s.y, s.dir * PI / 2, { ai: 'cop', driver: true, dir: s.dir }), rolling = rear ? 196 : 114;
    v.vx = Math.cos(v.a) * rolling; v.vy = Math.sin(v.a) * rolling; v.siren = true; v._slot = units; v._eyes = false; copT = l === 2 ? 8.5 : 7.6 - .78 * l; break;
  }
}
/* fights: attack turns, wind-ups, stun and a three-hit combo */
function cancelTell(p) { if (attackers[0] === p) attackers[0] = null; if (attackers[1] === p) attackers[1] = null; p.tell = 0; p._shots = 0; p._end = 0; }
function claimTurn(p, duration, gun) {
  if (fightTime < nextSwing) return false;
  for (let i = 0; i < 2; i++) { const o = attackers[i]; if (o && o.st !== 'dead' && o.st !== 'down' && !o.gone && !o.inCar && o.tell > 0 && o._end >= fightTime - streetDt - 1e-7) continue;
    attackers[i] = p; p.tell = duration; p._end = fightTime + duration; p._atHp = p.hp; p._gunTell = !!gun; p._shots = gun && p.kind !== 'cop' && p.wpn === 'pistol' ? 2 : 0; /* one turn covers a short volley */ nextSwing = fightTime + (gun ? rand(.5, .65) : rand(.34, .50)); G.say(p, '!', .4); return true; }
  return false;
}
function fightPush(o, a, n) { o.x += Math.cos(a) * n; o.y += Math.sin(a) * n; pushOut(o, 6); }
function enemyAI(p, dt) {
  const cop = p.kind === 'cop', l = heatLevel(), bust = cop && l <= 2 && !p.hostile, w = p.wpn && WEAPON[p.wpn], melee = !w || w.melee || (cop && l === 3), q = P.car || P;
  const x = q.x - p.x, y = q.y - p.y, d = Math.hypot(x, y), a = Math.atan2(y, x); 
  if (P.dead || p.st === 'dead' || p.st === 'down' || p.gone || p.inCar) { cancelTell(p); p._stun = 0; p._openUntil = 0; return; }
  p.tell = p.tell || 0; p.cd = decay(p.cd, dt); const volley = !cop && p.wpn === 'pistol' && !melee; if (p._openUntil && p._openUntil <= fightTime) p._openUntil = 0;
  if (p._stun > 0 && p._stunEnd != null) p._stun = Math.min(p._stun, Math.max(0, p._stunEnd - fightTime + dt));
  if (P.car && d < 280) { const speed = Math.hypot(q.vx, q.vy); if (speed > 12 && clearLane(p, q, speed, Math.cos(q.a), Math.sin(q.a))) return; }
  if (cop && !l && !p.hostile) { cancelTell(p); p.bustT = 0; p.st = 'walk'; return civAI(p, dt); }
  p.losT = decay(p.losT, dt); if (cop && l) p.see = hasEyes(p, l); else if (!p.losT || p.tell > 0 || !p._noticed) { p.losT = .11; p.see = d < 460 && los(p.x, p.y, q.x, q.y); }
  if (p.guard && !p.alert) { if (d < p.guard && p.see) p.alert = true; else { cancelTell(p); p.anim = 0; return; } }
  if (p.see && !p._noticed) { p._noticed = true; if (!cop && !melee) p.cd = Math.min(p.cd, .045); }
  if (p.tell && ((!volley && p.hp < p._atHp) || bust || !p.see || P.dead || p._gunTell === melee || p._stun > 0)) { cancelTell(p); p.cd = Math.max(p.cd, melee ? .35 : .18); }
  if (p._stun > 0) { const h = Math.min(dt, p._stun); p._stun -= h; fightPush(p, p._ka, p._kick * easeK(15, h)); p._kick *= Math.exp(-15 * h); p.vx = p.vy = p.anim = 0; return; }
  if (p.tell > 0) { // resolve an announced attack along the direction it was aimed
    p.vx = p.vy = p.anim = 0; if (volley) p._aim += angd(a, p._aim) * dt / (.068 + dt); // gunmen track with a little lag, so running sideways works
    p.a = p._aim; p.tell = Math.max(0, p._end - fightTime); if (p.tell > 0) return;
    if (volley && p._shots > 0) {
      if (d >= w.range || !los(p.x, p.y, q.x, q.y)) { cancelTell(p); p.cd = .35; return; }
      const spread = Math.atan2(10.5, Math.max(45, d)); fire(p, p._aim + rand(-spread, spread), p.wpn, false); p._shots--;
      if (p._shots > 0) { p._end += .15; p.tell = Math.max(.0001, p._end - fightTime); p.cd = 0; } else { const late = Math.max(0, fightTime - p._end); cancelTell(p); p.cd = Math.max(.10, rand(.9, 1.2) - late); }
      return;
    }
    cancelTell(p);
    if (melee) { p.cd = rand(1.02, 1.31); p.punchT = .21; sfxAt('punch', p.x, p.y, .7);
      if (d < 24 && !P.car && Math.abs(angd(a, p.a)) < .78) { const hp = P.hp; hurtPlayer(Math.max(9, p.dmg || 5), 'fist'); if (P.hp < hp) { fightPush(P, p.a, 8); P.cd = Math.max(P.cd || 0, .22); } } else if (!P.car) { p._openUntil = fightTime + .82; p.cd += .22; } }
    else { p.cd = Math.max(.56, w.rate * (p.wpn === 'shotgun' ? 2 : 1.36)) + rand(.15, .38); if (d < w.range && (!cop || !l || (l >= 4 && !shotWait))) { if (cop && l) shotWait = rand(4.8, 7.8); const spread = cop ? .26 : clamp(9.5 / Math.max(65, d), .045, .125); fire(p, p.a + rand(-spread, spread), p.wpn, false); } }
    return;
  }
  if (!p.see) { p.bustT = 0; const g = cop && l ? searchPoint(p, dt) : fieldTarget(p.x, p.y, 2); const gx = g ? g.x : q.x, gy = g ? g.y : q.y, hox = p.x, hoy = p.y, hspd = cop ? 112 : 98;
    movePed(p, gx - p.x, gy - p.y, hspd, dt);
    if (Math.abs(p.x - hox) + Math.abs(p.y - hoy) < hspd * dt * .3) { p._huntStuckT = (p._huntStuckT || 0) + dt;
      if (p._huntStuckT > .6) { p._huntStuckT = 0; const side = Math.random() < .5 ? 1 : -1, ang = Math.atan2(gy - p.y, gx - p.x) + side * Math.PI / 2; movePed(p, Math.cos(ang) * 10, Math.sin(ang) * 10, hspd, dt); }
    } else p._huntStuckT = 0;
    return; }
  p._scan = 0; p.a += angd(a, p.a) * easeK(15, dt);
  if (bust) { const slow = !P.car || Math.hypot(q.vx, q.vy) < 28; if (d < 22 && slow && !underFire && !(P.missionProtect > 0)) { p.bustT = (p.bustT || 0) + dt; if (p.bustT >= 1.1 && !P.dead) { p.bustT = 0; if (G.onBusted) G.onBusted(); } } else p.bustT = decay(p.bustT, .65 * dt); }
  // Nightsticks Out (heat level 3): nobody gets cuffed from behind the wheel, but sitting
  // still with officers crowding the car isn't safe either — they drag the driver out and
  // go to fists, same as anyone caught on foot.
  if (cop && l === 3 && !p.hostile && P.car && d < 22 &&
  Math.hypot(q.vx, q.vy) < 28 && !underFire && !(P.missionProtect > 0)) {
  // stepHeat advances fightTime by dt after each pedestrian step. A skipped step breaks contact.
  if (p._pullNext !== fightTime || p._pullId !== q.id) p._pullT = 0;
  p._pullId = q.id;
  p._pullNext = fightTime + dt;
  p._pullT += dt;
  if (p._pullT >= 2 - 1e-8) {
  enterExit();
  G.toast('Pulled out of the car!');
  return;
  }
  }
  const close = bust || melee, want = close ? 16 : Math.min(w.range * .54, 146);
  const can = !bust && !P.dead && !p.cd && (melee ? !P.car && d < 22 : d < w.range * .92 && (!cop || !l || (l >= 4 && !shotWait)));
  if (can && fightTime >= nextSwing && claimTurn(p, melee ? rand(.38, .45) : cop ? rand(.51, .66) : p.wpn === 'shotgun' ? rand(.65, .8) : rand(.31, .39), !melee)) { p._aim = p.a = a; p.vx = p.vy = p.anim = 0; return; }
  if (cop && P.car && d < 145) { const speed = Math.hypot(q.vx, q.vy); // officers keep beside a moving car, never in front of it
    if (speed > 28) { const ux = q.vx / speed, uy = q.vy / speed, side = (p.y - q.y) * ux - (p.x - q.x) * uy < 0 ? -1 : 1, offset = q.spec.Wd * .5 + 18, gx = q.x - ux * 14 - uy * side * offset, gy = q.y - uy * 14 + ux * side * offset;
      if (!W.solidPx(gx, gy) && los(p.x, p.y, gx, gy)) movePed(p, gx - p.x, gy - p.y, 96, dt); else p.vx = p.vy = p.anim = 0; return; } }
  if (d > want + 1) movePed(p, x, y, cop ? 115 : melee ? 91 : 100, dt);
  else if (bust) p.vx = p.vy = p.anim = 0;
  else { p.strT = decay(p.strT, dt); if (!p.strT) { p.strT = rand(.75, 1.55); p.strD = Math.random() < .5 ? -1 : 1; } const speed = close ? 16 : 35; if (d > .01) movePed(p, -y * p.strD, x * p.strD, speed, dt); else movePed(p, Math.cos(p.a), Math.sin(p.a), speed, dt); p.a = a; }
}
function playerAttack() {
  const w = WEAPON[S.cur]; if (P.cd > 0) return;
  if (w.sic) { P.cd = .25; if (!P._sicHeld) { I.sic = true; P._sicHeld = true; } return; }
  if (w.melee) {
    const hit = P._chainUntil > fightTime ? (P._chain || 0) + 1 : 1, big = hit === 3; P.cd = big ? .72 : hit === 1 ? .42 : .45; P.punchT = big ? .26 : .19;
    let best = null, score = Infinity; const reach = clamp(w.range + 13, 28, 36) + (big ? 3 : 0) + (hit > 1 ? 4 : 0); // chain continuations get a small reach bonus so knockback spacing doesn't drop the combo
    for (const p of G.peds) { if (p.st === 'dead' || p.inCar || p.gone) continue; const x = p.x - P.x, y = p.y - P.y, d = Math.hypot(x, y); const open = p._openUntil > fightTime; if (d > reach + (open ? 14 : 0)) continue; const err = Math.abs(angd(Math.atan2(y, x), P.a)); if (err > (open ? 1.65 : 1.32) || !los(P.x, P.y, p.x, p.y)) continue; const cost = d + err * 14 + (p.kind === 'civ' && !p.hostile ? 35 : 0) - (open ? 19 : 0); if (cost < score) { score = cost; best = p; } }
    P._chain = best && !big ? hit : 0; if (!best) { P._chainUntil = 0; sfx('whoosh'); return; }
    const p = best, a = Math.atan2(p.y - P.y, p.x - P.x), counter = p._openUntil > fightTime; P.a = a;
    if (counter) { p._openUntil = 0; P.cd *= .75; const step = clamp(Math.hypot(p.x - P.x, p.y - P.y) - 22, 0, 14); if (step) fightPush(P, a, step); } // punish a missed swing
    P._chainUntil = fightTime + P.cd + .34; cancelTell(p);
    hurtPed(p, Math.max(1, Math.round(w.dmg * (big ? 1.16 : .53) * (counter ? 1.55 : 1))), true, P.x, P.y);
    p._stun = big ? .44 : counter ? .32 : .22; p._stunEnd = fightTime + p._stun; p.cd = Math.max(p.cd || 0, p._stun + .11); p._ka = a; p._kick = big ? 25 : 7; p.vx = Math.cos(a) * p._kick * 12; p.vy = Math.sin(a) * p._kick * 12;
    puff(p.x, p.y, '#fff', big ? 5 : 3); G.cam.shake = Math.max(G.cam.shake || 0, big ? 3.5 : 1.6);
    if (p.st !== 'dead' && p.kind === 'civ' && !p.mission && !p.invuln && !p.pet) { if (Math.random() < .4) { p.prev = 'walk'; p.st = 'down'; p.t = 1.6; } bark(p, 'hit', true); }
    sfx('punch'); scare(P.x, P.y, 150); return;
  }
  P._chain = 0; if (S.cur === 'pistol') { const interval = Math.max(.55, w.rate), previous = P._nextPistol || 0, lateness = fightTime - previous; P._nextPistol = previous > 0 && lateness >= 0 && lateness <= streetDt + 1e-6 ? previous + interval : fightTime + interval; P.cd = Math.max(.01, P._nextPistol - fightTime - 1e-7); }
  else { P._nextPistol = 0; P.cd = w.rate; }
  if (S.wpn[S.cur] <= 0) { S.cur = 'fist'; P.cd = 0; G.toast('Out of ammo'); return; }
  S.wpn[S.cur]--; const t = autoAim(w.range); let a = P.car ? P.car.a : P.a; if (t) { a = Math.atan2(t.y - P.y, t.x - P.x); if (!P.car) P.a = a; }
  fire(P, a, S.cur, true); if (S.wpn[S.cur] <= 0) { G.toast(WEAPON[S.cur].name + ' is empty'); S.cur = 'fist'; P.cd = 0; }
}
/* people jump clear of cars when they can */
function clearLane(p, v, spd, c, s) {
  const cop = p.kind === 'cop', dx = p.x - v.x, dy = p.y - v.y, ux = v.vx / spd, uy = v.vy / spd, ahead = dx * ux + dy * uy, side = dy * ux - dx * uy, face = Math.abs(c * ux + s * uy), drift = Math.abs(c * uy - s * ux);
  const front = (v.spec.L * face + v.spec.Wd * drift) * .5 + 6, width = (v.spec.Wd * face + v.spec.L * drift) * .5 + 6, hold = p._yieldCar === v && p._yieldEnd > fightTime;
  const civilian = p.kind === 'civ' && !p.hostile && !p.mission;
  if (civilian && v._laneTick84 !== fightTime) {
    const dt = fightTime - v._laneTick84;
    v._laneSteady84 = dt > 0 && dt <= streetDt * 1.5 + .00001 &&
      spd <= v._laneSpeed84 + 18 * dt &&
      ux * v._laneX84 + uy * v._laneY84 >= 1 - .02 * dt * dt;
    v._laneSpeed84 = spd;
    v._laneX84 = ux;
    v._laneY84 = uy;
    v._laneTick84 = fightTime;
  }
  if (ahead < -front || ahead > front + spd * (cop ? .67 : .51) + 8 || Math.abs(side) > width + 14) return false;
  if (ahead < 0 && !hold) return false; if (!hold && Math.abs(side) > width + 6) return false; if (p._yieldTick === fightTime) return true;
  if (!hold) { if (!los(v.x, v.y, p.x, p.y)) return false; let dir = side < 0 ? -1 : 1;
    for (let i = 0; i < 2; i++) { const gap = width + 10 - dir * side, x = p.x - uy * dir * gap, y = p.y + ux * dir * gap; if (!W.solidPx(x, y) && los(p.x, p.y, x, y)) break; if (!i) dir = -dir; else dir = side < 0 ? -1 : 1; }
    p._yieldDir = dir; p._yieldCar = v; p._yieldEnd = fightTime + .76;
    if (civilian && spd > 105 && !p.busk && !p.pet && !p.office && !p.wlStartle) { p.wlStartle = fightTime + .8; p.wlFX = v.x + ux * 40; p.wlFY = v.y + uy * 40; } }
  p._yieldTick = fightTime; const dir = p._yieldDir, ox = p.x, oy = p.y;
  const left = Math.max(0, width + 11 - side * dir);
  let step = Math.min(left, (cop ? 180 : 148) * streetDt);
  if (!civilian || !v._laneSteady84) {
    if (p._laneSpan84) p._laneSpan84 = 0;
  } else if (!hold) {
    const lateral = ((p.vy || 0) * ux - (p.vx || 0) * uy) * dir;
    p._laneSpan84 = lateral >= -4 ? left : 0;
  }
  if (p._laneSpan84 > 0) {
    const span = p._laneSpan84;
    const duration = Math.max(.20, Math.min(.35, span / 94));
    const age = Math.max(0, fightTime - (p._yieldEnd - .76));
    if (age < duration) {
      const closing = spd + Math.max(0, -(p.vx || 0) * ux - (p.vy || 0) * uy);
      if (spd > 110 || drift > .20 || span > 34.5 ||
          ahead - front <= closing * (duration - age + .10 + streetDt)) {
        p._laneSpan84 = 0;
      } else {
        const u = Math.min(1, (age + streetDt) / duration);
        const remaining = span * (1 - u * u * (3 - 2 * u));
        step = Math.min(step, Math.max(0, left - remaining));
      }
    }
  }
  cancelTell(p); p.bustT = 0; p.x -= uy * dir * step; p.y += ux * dir * step; pushOut(p, 6); p.vx = (p.x - ox) / streetDt; p.vy = (p.y - oy) / streetDt; if (step > 0) {
    if (civilian && p._laneSpan84 > 0) {
      const moved = Math.hypot(p.x - ox, p.y - oy);
      if (moved > .0001) {
        p.a += angd(Math.atan2(p.vy, p.vx), p.a) * (1 - Math.exp(-14 * streetDt));
        p.anim = (p.anim || 0) + moved * (13 / 148);
      }
    } else {
      p.a += angd(Math.atan2(p.vy, p.vx), p.a) * (1 - Math.exp(-14 * streetDt));
      p.anim = (p.anim || 0) + streetDt * 13;
    }
  }
  return true;
}
function vehicleVsPeds(v) {
  const spd = Math.hypot(v.vx, v.vy); if (spd < 12 || v.dead) return; const mine = v === P.car, c = Math.cos(v.a), s = Math.sin(v.a), hl = v.spec.L * .5 + 5, hw = v.spec.Wd * .5 + 5, scan = Math.max(60, spd * .67 + hl + hw + 20);
  for (const p of G.peds) {
    if (p.st === 'dead' || p.st === 'down' || p.inCar || p.pet || p.gone) continue; let dx = p.x - v.x, dy = p.y - v.y; if (Math.abs(dx) > scan || Math.abs(dy) > scan) continue;
    let f = dx * c + dy * s, l = -dx * s + dy * c;
    if (Math.abs(f) >= hl || Math.abs(l) >= hw) { if (mine || spd > 42) { clearLane(p, v, spd, c, s); dx = p.x - v.x; dy = p.y - v.y; f = dx * c + dy * s; l = -dx * s + dy * c; } }
    if (spd < 34 || Math.abs(f) >= hl || Math.abs(l) >= hw) continue;
    const cop = p.kind === 'cop', vf = v.vx * c + v.vy * s, vl = -v.vx * s + v.vy * c, frontHit = hl - Math.abs(f) <= hw - Math.abs(l), closing = frontHit ? Math.max(0, vf * Math.sign(f || 1)) : Math.max(0, vl * Math.sign(l || 1));
    if (closing < 5 && f * vf + l * vl < 0) { const side = l < 0 ? -1 : 1, push = hw - Math.abs(l) + 2; p.x -= s * side * push; p.y += c * side * push; pushOut(p, 6); continue; }
    cancelTell(p); p.bustT = 0; p._yieldEnd = 0; p._yieldCar = null; sfxAt('punch', p.x, p.y, 1); p.vx = v.vx * .9 + (l > 0 ? -s : s) * 40; p.vy = v.vy * .9 + (l > 0 ? c : -c) * 40;
    if (closing > 150) hurtPed(p, 200, mine, v.x, v.y);
    else { p.prev = p.st; p.st = 'down'; p.t = 2.4; p.hp = Math.max(1, p.hp - 8);
      if (mine) { bark(p, 'hit', true); if (cop) { if (heatLevel() > 0) { if (!officerStrike) { officerStrike = true; addHeat(.5, 'Striking an officer'); } } else { addHeat(.5, 'Striking an officer'); if (heatLevel() > 0) officerStrike = true; } } else if (copNear(p.x, p.y, 380)) addHeat(.35, 'Reckless driving'); } }
    if (mine) scare(p.x, p.y, 220);
  }
  if (!mine && !P.car && !G.streetcarRide84 && !P.dead && v.driver && spd > 60) { const dx = P.x - v.x, dy = P.y - v.y, f = dx * c + dy * s, l = -dx * s + dy * c; if (Math.abs(f) < hl && Math.abs(l) < hw) { hurtPlayer(spd * .16, 'car'); P.x += (l > 0 ? -s : s) * 14; P.y += (l > 0 ? c : -c) * 14; pushOut(P, 6); } }
}

/* ---------------- particles / pickups / toasts ---------------- */
function part(x, y, k, vx, vy) { if (G.parts.length > 260) G.parts.shift(); const p = { x, y, k, vx: vx || rand(-12, 12), vy: vy || rand(-12, 12), t: 0, life: .6, s: 4 };
  if (k === 'smoke') { p.life = 1.1; p.s = rand(4, 7); p.vy -= 10; } else if (k === 'fire') { p.life = .5; p.s = rand(4, 8); } else if (k === 'flash') { p.life = .06; p.s = 7; p.vx = p.vy = 0; } else if (k === 'note') { p.life = 1.6; p.vy = -22; p.vx = rand(-10, 10); p.c = pick(['#f2c230','#ff6fb0','#6fe0d0','#fff']); } else if (k === 'bead') { p.life = 1.2; p.c = pick(['#a45fe0','#3fc070','#f2c230']); p.s = 2.5; } else if (k === 'spark') { p.life = .25; p.s = 2; } else if (k === 'dust') { p.life = .5; p.s = 3; }
  G.parts.push(p); }
function spark(x, y, n) { for (let i = 0; i < n; i++) part(x, y, 'spark', rand(-90, 90), rand(-90, 90)); }
function puff(x, y, c, n) { for (let i = 0; i < n; i++) { part(x, y, 'dust', rand(-40, 40), rand(-40, 40)); G.parts[G.parts.length - 1].c = c; } }
G.part = part; G.spark = spark;
G.toast = function (text, t) { for (const x of G.toasts) if (x.text === text) { x.t = t || 3; return; } G.toasts.push({ text, t: t || 3 }); if (G.toasts.length > 3) G.toasts.shift(); };
G.giveMoney = function (n) { S.money += n; if (n > 0) sfx('cash'); G.moneyFx = { n, t: 2 }; };
function stepPickups(dt) {
  for (let i = G.pickups.length - 1; i >= 0; i--) { const k = G.pickups[i]; k.t += dt; if (k.k === 'cash' && k.t > 40) { G.pickups.splice(i, 1); continue; }
    if (G.streetcarRide84 || (k.car === false && (P.car || G.ferry || P.dead))) continue;
    const d = Math.hypot(k.x - P.x, k.y - P.y); if (d > (P.car ? 30 + (T - 32) / 2 : 18)) continue;   // from a car: the kerb is half a sidewalk tile from the door, and that grew with T if (P.car && !k.car && k.k !== 'dbl') continue;
    if (k.k === 'health' && P.hp >= 100) continue;
    G.pickups.splice(i, 1);
    if (k.k === 'cash') G.giveMoney(k.v);
    else if (k.k === 'health') { P.hp = Math.min(100, P.hp + 50); sfx('pickup'); G.toast('Roast beef po-boy, dressed. You feel human again.'); }
    else if (k.k === 'dbl') { S.dbl.push(k.id); sfx('doubloon'); G.giveMoney(50); G.toast('Doubloon ' + S.dbl.length + ' of ' + G.DBL.length + (S.dbl.length === G.DBL.length ? ' \u2014 all of them! +$5,000' : ''), 3); if (S.dbl.length === G.DBL.length) G.giveMoney(5000); G.save && G.save(); }
    else if (WEAPON[k.k]) { const had = S.wpn[k.k] > 0; S.wpn[k.k] += k.v; sfx('pickup'); if (!had) { S.cur = k.k; P.cd = 0; P._chainUntil = 0; P._nextPistol = 0; } G.toast(WEAPON[k.k].name + ' +' + k.v); }
    else if (k.k === 'item') { sfx('pickup'); if (k.on) k.on(k); }
  }
}
function stepParts(dt) {
  const debris84 = G.debris84;
  if (debris84) {
    for (const q of debris84) q.t += dt;
    while (debris84.length && debris84[0].t >= 6) debris84.shift();
  }
  const age84 = G.tire84;
  if (age84) {
    age84.now += dt;
    age84.tick++;
    while (age84.first < age84.next &&
      age84.now - age84.data[(age84.first % age84.cap) * 10 + 8] >= 90) age84.first++;
  }
  for (let i = G.parts.length - 1; i >= 0; i--) { const p = G.parts[i]; p.t += dt; if (p.t > p.life) { G.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'bead') p.vy += 60 * dt; }
  for (let i = G.tracers.length - 1; i >= 0; i--) { G.tracers[i].t -= dt; if (G.tracers[i].t <= 0) G.tracers.splice(i, 1); }
  for (let i = G.bubbles.length - 1; i >= 0; i--) { const b = G.bubbles[i]; b.t -= dt; if (b.t <= 0 || b.e.st === 'dead') G.bubbles.splice(i, 1); }
  for (let i = G.toasts.length - 1; i >= 0; i--) { G.toasts[i].t -= dt; if (G.toasts[i].t <= 0) G.toasts.splice(i, 1); } }

/* ---------------- ambient population ---------------- */
let ambFrame=0, ambTime=0, ambNext=0, ambBark=3, ambVoice=0;
let ambPX=NaN, ambPY=NaN, ambCut=0, ambMode, ambFast, ambNight;
let ambX=1, ambY=0, ambU=1, ambV=0, ambFog=752, ambFlip=0;
let ambRailX, ambRailY, ambRailEnd;
let ambPhase=1, ambHeat=0, ambSame=0, ambRays=0, ambTries=0;

const ambClear=[], ambStops=[], ambLocal=[], ambFree=[[],[],[],[]];
const ambTaken=new Set(), ambBlocked=new Set();
const ambN=new Int32Array(3);
const ambWant=new Int32Array(3);
G.ambN=ambN; G.ambWant=ambWant; // diagnostic-only exposure for test/density.js
const ambFeed=new Int32Array(3);
const ambCount=new Int32Array(12);
const ambBusy=new Int32Array(4);
let ambCBD=false, ambParkN=0;
const ambSizes=Object.create(null);
const ambParkList=[];
const ambKerbOpen=31*T/32, ambKerbTight=36.5*T/32, ambWalkLead=42;   // kerb bays are painted per tile, so their offset from the lane centre scales with the tile
let ambGridCars=-1, ambGridPeds=-1;
const ambCarHead=new Int32Array(256), ambCarNext=[], ambCars=[];
const ambPedHead=new Int32Array(256), ambPedNext=[], ambPeople=[];
const ambPadHead=new Int32Array(4096), ambPadNext=[], ambPadCar=[];

const ambFrom=new Int32Array(512);
const ambTo=new Int32Array(512);
const ambUntil=new Float64Array(512);
const ambClearRay=new Uint8Array(512);

const ambLines=[
  'One more set?',
  'You got cab fare?',
  'Last call already?',
  'Hear that brass?'
];
const ambYells=['Hold your horses!','Easy, pal!','I hear you!'];
const ambDog=['Woof.','Woof!','*sniffs the sidewalk*','*wags*','Arf.'];

if (!G.onScreen) G.onScreen=function(x,y,m) {
  const c=G.cam;
  return Math.abs(x-c.x)<c.vw/2+m && Math.abs(y-c.y)<c.vh/2+m;
};

// Tile-pair LOS cache for population classification.
// Spawn and removal visibility still use exact coordinates.
// -1 means the current ray budget is exhausted.

function ambD(x,y,u,w) {
  return (x-u)*(x-u)+(y-w)*(y-w);
}

function ambKey(x,y) {
  return Math.floor(x/T)+65536*Math.floor(y/T);
}

function ambHide(x,y) {
  const dx=x-P.x, dy=y-P.y;
  const d=Math.sqrt(dx*dx+dy*dy);

  if (ambTime<ambCut) return d>=200;
  if (d<=170) return false;

  const f=dx*ambX+dy*ambY;

  if (f>=.825335615*d) return d>=ambFog;
  if (d>260 && f<-.323289567*d) return true;

  // Defer the placement if we cannot verify occlusion this pulse.
  if (ambRays<=0) return false;

  ambRays--;
  return !los(P.x,P.y,x,y);
}

function ambRear(x,y) {
  const dx=x-P.x, dy=y-P.y;
  return dx*ambX+dy*ambY<-.323289567*Math.sqrt(dx*dx+dy*dy);
}

function ambBand(x,y) {
  const dx=x-P.x, dy=y-P.y;
  const d=Math.sqrt(dx*dx+dy*dy);
  const f=dx*ambX+dy*ambY;

  if (f<.825335615*d) return 3;

  if (f>=.91308894*d &&
      (d<=750 || Math.abs(dx*ambV-dy*ambU)<110)) {
    const seen=ambSight(x,y);

    if (seen===1) return d<=750?0:1;
    if (seen<0) return 3;
  }

  return d>=ambFog?2:3;
}

function trafficTick(v,dt) {
  const c=P.car;
  const d=ambD(v.x,v.y,P.x,P.y);
  const held=!!v.ambHold;
  const fresh=v.ambFrame!==ambFrame-1 || held;
  v.ambFrame=ambFrame;
  v.ambHold=false;
  if (v.ambTail && v.vx*v.vx+v.vy*v.vy>36) v.ambTail=0;
  const dir=v.dir, a=DV[dir];
  let target=0;
  const safe=!ambHeat && v.type!=='cop' && v.type!=='float';
  if (c && a && !v.mission && !v.used && !v.dead &&
      d<1000000 && (safe ||
        (!(v.panic>0) &&
         c.vx*c.vx+c.vy*c.vy>(held?8100:14400)))) {
    const dx=a[0], dy=a[1];
    const f=v.vx*dx+v.vy*dy;
    if (safe?ambCrossStop(v,c,dx,dy,dt,held):
        ambYield(v,c,dx,dy,dt)) {
      v.ambHold=true;
      v.ambUntil=0;
      v._thr=v._steer=0;
      if (!safe) {
        if (f<=14) v.vx=v.vy=0;
        stepVehicle(v,dt,f>14?-1:0,0,false);
        if (v.vx*dx+v.vy*dy<0) v.vx=v.vy=0;
      }
      return;
    }
    const speed=c.vx*dx+c.vy*dy;
    const x=v.x-c.x, y=v.y-c.y;
    const gap=x*dx+y*dy;
    if (speed>105 && v.type!=='float' && gap>0 &&
        gap<(safe?540:ambHeat?440:350) &&
        Math.abs(y*dx-x*dy)<(safe?27:23)) {
      if (speed-f>(safe?5:25)) {
        v.ambUntil=ambTime+2;
        v.ambDir=dir;
      }
      if (v.ambUntil>ambTime && v.ambDir===dir) {
        target=safe?Math.min(250,speed+12):Math.min(230,speed);
      }
    }
  }
  if (!target && !fresh &&
      d>(safe?336400:102400) &&
      (ambFrame+(v.id|0))%3!==0 &&
      (d>562500 ||
       (v.x-P.x)*ambX+(v.y-P.y)*ambY<.91308894*Math.sqrt(d))) {
    v.wlStill=v.vx*v.vx+v.vy*v.vy<9?(v.wlStill||0)+dt:0;
    stepVehicle(v,dt,v._thr||0,v._steer||0,false);
    return;
  }
  const cruise=v.cruise;
  if (target) v.cruise=Math.max(cruise||0,target);
  trafficAI(v,dt);
  if (!target) return;
  v.cruise=cruise;
  if (v.dir!==dir || v.dead || v.panic>0 ||
      !(v._thr>0) || Math.abs(v._steer)>.16) return;
  const dx=a[0], dy=a[1];
  const f=v.vx*dx+v.vy*dy;
  if (f>=target || !ambStraight(v,dx,dy) ||
      !ambRunway(v,dx,dy)) return;
  const add=Math.min(target-f,dt*280);
  v.vx+=dx*add;
  v.vy+=dy*add;
}

function ambLandmarks() {
  ambClear.length=0;

  for (const k in W.LOC) {
    const l=W.LOC[k];
    if (l) ambClear.push(l.x,l.y,l.cx,l.cy);
  }

  const d=G.SIDE && G.SIDE.data;
  for (let j=0;d && j<2;j++) {
    const a=j?d.races:d.jobs;
    for (let i=0;a && i<a.length;i++) {
      if (a[i]) ambClear.push(a[i].x,a[i].y);
    }
  }
}

function ambReserved(x,y) {
  for (let i=0;i<ambClear.length;i+=2) {
    if (ambD(x,y,ambClear[i],ambClear[i+1])<12100) return true;
  }
  return false;
}

// Build pedestrian exclusion tiles only during the pedestrian pulse.
// Moving traffic no longer excludes both neighbouring sidewalks.
function ambIndex(v) {
  ambLocal.push(v);

  if (ambPhase!==2) return;

  const u=Math.floor(v.x/T), w=Math.floor(v.y/T);
  const r=v.kerb?38:26;

  ambTaken.add(u+65536*w);

  for (let i=-1;i<=1;i++) {
    for (let j=-1;j<=1;j++) {
      if (ambD((u+i+.5)*T,(w+j+.5)*T,v.x,v.y)<r*r) {
        ambBlocked.add(u+i+65536*(w+j));
      }
    }
  }
}

function ambSpace(x,y,h,park,line) {
  let row=0;
  for (let i=0;i<ambLocal.length;i++) {
    const v=ambLocal[i];
    const dx=Math.abs(v.x-x), dy=Math.abs(v.y-y);
    const gap=h?dx:dy, side=h?dy:dx;
    if (dx<70 && dy<70) {
      const parallel=DV[v.dir] &&
        !!DV[v.dir][0]===h &&
        !v.used && !v.dead &&
        Math.abs(angd(v.a,v.dir*PI/2))<.04;
      if (!park && parallel &&
          ((v.kerb && v.ai==='parked' &&
            side>=ambKerbOpen) ||
           (v.ai==='traffic' && side>=T-2))) continue;
      if (!(park && parallel && v.ai==='traffic' &&
          side>=Math.max(ambKerbOpen-4,v.spec.Wd*.5+14))) {
        return false;
      }
    }
    if (!park) {
      if (line && v.ai==='traffic' && side<25 &&
          gap<(ambFast?165:122)) return false;
    } else if (v.kerb && !v.used) {
      if (side<8) {
        // Leave a transition between opposite pedestrian routes.
        if (gap<(side>3?160:96) ||
            (gap<=384 && ++row>=3)) return false;
      } else if (side<100 &&
          gap<(ambCBD?64:110)) return false;
    }
  }
  if (park) {
    for (let i=0;i<G.peds.length;i++) {
      const p=G.peds[i];
      if (!p.inCar &&
          Math.abs(p.x-x)<(h?36:18) &&
          Math.abs(p.y-y)<(h?18:36)) return false;
    }
  }
  return true;
}

function ambCiv(p) {
  return p.kind==='civ' && !p.mission && !p.busk && !p.pet && !p.inCar;
}

// Population indices: 0 traffic, 1 kerb, 2 pedestrians.
function ambAdd(k,x,y,b) {
  ambN[k]++;
  ambCount[k*4+b]++;

  if (b<3 && ambD(x,y,P.x,P.y)>=ambFog*ambFog) {
    ambFeed[k]++;
  }
}

function ambRoad(k,u,w,mode,prefer) {
  if (W.tileAt(u,w)!==TT.ROAD || !W.goodEdge(u,w)) return false;
  const dirs=W.laneDir(u,w);
  if (dirs.length!==1) return false;
  const dir=dirs[0], dx=DV[dir][0], dy=DV[dir][1];
  const facing=dx*ambU+dy*ambV;
  const line=mode<2 || mode===4;
  if (line && (!facing || (prefer && facing!==prefer))) return false;

  let off=0, shift=0;
  if (k) {
    if (!ambKerbOK(u,w,dx,dy)) return false;
    off=ambKerbOffset(u,w,dx,dy);
    // On the first eligible tile after an intersection:
    // 3.5*32 + 12 - 56/2 = 96 px to the rear bumper.
    if (!ambHeat &&
        !ambKerbTile(u-4*dx,w-4*dy,dx,dy)) shift=12;
  }

  const x=(u+.5)*T-dy*off+dx*shift;
  const y=(w+.5)*T+dx*off+dy*shift;
  const rx=x-P.x, ry=y-P.y;
  const d=rx*rx+ry*ry;
  if (d>1000000 || d<10000 ||
      (mode===4 && (d<ambFog*ambFog || !ambRear(x,y))) ||
      (mode===0 && d>562500) ||
      (mode===1 && d<=562500)) return false;
  const c=P.car;
  const ahead=rx*dx+ry*dy;
  const side=Math.abs(ry*dx-rx*dy);
  const flow=!k && ambCBD && mode===1 && facing>0 &&
    ahead>=740 && !!c &&
    (side>25 ||
     (W.isRoad(u+dy,w-dx) &&
      W.laneDir(u+dy,w-dx).indexOf(dir)>=0) ||
     (W.isRoad(u-dy,w+dx) &&
      W.laneDir(u-dy,w+dx).indexOf(dir)>=0));

  if (k) {
    if (ambReserved(x,y)) return false;
  } else {
    if (ambBox(u,w,dx,dy) ||
        ambBox(u+dx,w+dy,dx,dy) ||
        !W.goodEdge(u+dx,w+dy) ||
        W.laneDir(u+dx,w+dy).indexOf(dir)<0 ||
        (!flow && ambLead(x,y,dir))) return false;
    if (c && ahead>0 && ahead<480 && side<25 &&
        (facing>0 || c.vx*dx+c.vy*dy>0)) return false;
    if (ambFast && d<270400 &&
        (rx*ambX+ry*ambY>0 ||
         (c && rx*c.vx+ry*c.vy>0))) return false;
    if ((ambFast || ambHeat) && mode===2 && !facing &&
        Math.abs(rx*ambV-ry*ambU)<(ambHeat?260:195)) {
      return false;
    }
    for (let i=0;i<ambLocal.length;i++) {
      const q=ambLocal[i];
      if (q.ai!=='traffic' || q.dir!==dir ||
          (!q.ambHold && !q.ambTail)) continue;
      const ax=q.x-x, ay=q.y-y;
      const f=ax*dx+ay*dy;
      if (f>0 && f<700 &&
          Math.abs(ay*dx-ax*dy)<18) return false;
    }
  }

  if (!ambSpace(x,y,!!dx,k,line) || !ambHide(x,y)) return false;
  const b=ambBand(x,y);
  if (b!==(mode===4?3:mode)) return false;
  let type=G.randomCarType(), v;
  if (type==='cop' || type==='streetcar') return false;
  if (k) {
    if (!ambSizes[type] || type==='float') type='sedan';
    v=makeVehicle(type,x,y,dir*PI/2,{
      ai:'parked',driver:false,dir
    });
    v.kerb=true;
    v.ambU=u;
    v.ambV=w;
    v.ambOffset=off;
  } else {
    if (!ambHeat && (mode===2 || mode===3) &&
        Math.random()<.045 && ambOffAxis(x,y) &&
        ambPatrolRoom()) type='cop';
    if (S.parade && Math.random()<.12 &&
        W.districtAt(x,y)===2) type='float';
    v=makeVehicle(type,x,y,dir*PI/2,{
      ai:'traffic',
      driver:true,
      dir,
      cruise:type==='float'?30:undefined
    });
    v.laneC=(dx?w+.5:u+.5)*T;
    if (type==='cop') v.ambPatrol=true;
    if (mode===4) {
      v.ambInbound=true;
    } else if (line) {
      ambFlip=facing>0?0:1;
    }
    if (flow && type!=='float' && ambRunway(v,dx,dy)) {
      const speed=Math.min(220,
        Math.max(v.cruise||0,c.vx*dx+c.vy*dy));
      v.ambFlow=true;
      v.vx=dx*speed;
      v.vy=dy*speed;
      v.ambUntil=ambTime+2;
      v.ambDir=dir;
    }
  }
  ambIndex(v);
  ambAdd(k,x,y,b);
  return true;
}

function ambWalker(u,w,mode) {
  if ((ambHeat && mode<2) ||
      !goodWalk(W.tileAt(u,w)) ||
      W.solidAt(u,w)) return false;
  const x=(u+.5)*T, y=(w+.5)*T;
  const d=ambD(x,y,P.x,P.y);
  if (ambTaken.has(ambKey(x,y)) ||
      d>1000000 ||
      (mode===0 && d>562500) ||
      (mode===1 && d<=562500) ||
      (ambHeat && !ambOffAxis(x,y)) ||
      !ambPedRoom(x,y) ||
      !ambHide(x,y) ||
      ambBand(x,y)!==mode) return false;
  const beat=!ambHeat && !S.parade &&
    mode>=2 && d>176400 &&
    Math.random()<.05 &&
    ambOffAxis(x,y) &&
    ambBeatRoom();
  const p=makePed(beat?'cop':'civ',x,y);
  if (beat) p.ambBeat=true;
  if (mode<2 && !beat) {
    const sign=mode===1 || Math.random()<.55?-1:1;
    p.dir=ambU?(ambU*sign>0?0:2):(ambV*sign>0?1:3);
    if (ambOffice(p) && W.tileAt(u,w)===TT.WALK) {
      const dir=p.dir, a=DV[dir];
      if (W.tileAt(u+a[0],w+a[1])===TT.WALK &&
          Math.random()<.24 &&
          ambN[2]+1<ambWant[2] &&
          !ambCorner(x,y)) {
        const ax=x-7*ambV, ay=y+7*ambU;
        const bx=x+7*ambV, by=y-7*ambU;
        if (ambPedRoom(ax,ay) && ambPedRoom(bx,by) &&
            ambHide(ax,ay) && ambHide(bx,by)) {
          const mate=makePed('civ',bx,by);
          p.x=ax;
          p.y=ay;
          p.office=mate.office=true;
          mate.dir=dir;
          p.ambPace=mate.ambPace=rand(39,46);
          p.ambStride=7*sign;
          mate.ambStride=-7*sign;
          p.ambPairEnd=mate.ambPairEnd=ambTime+6;
          pedPick(mate);
          ambAdd(2,bx,by,mode);
        }
      }
    }
  }
  pedPick(p);
  ambWalkTile(x,y);
  ambAdd(2,x,y,mode);
  return true;
}

function ambLine(k,mode,goal,limit) {
  if (goal<=0 || limit<=0) return;
  const lo=mode===0 ?
    (ambTime<ambCut?(!k && ambFast?520:200):ambFog) :
    mode===4?ambFog:750;
  if (mode===0 && lo>=750) return;
  const first=Math.floor(lo/T);
  const last=mode===0?24:32;
  const span=k===2?4:2;
  const sign=mode===4?-1:1;
  const side=Math.random()<.5?-1:1;
  const passes=!k && mode!==4 &&
    ((!ambFast && !ambHeat) || ambCBD)?2:1;
  if (!k && mode===1) ambFlip=0;
  for (let pass=0;pass<passes;pass++) {
    for (let i=first;i<=last;i++) {
      const a=Math.floor(P.x/T)+ambU*i*sign;
      const c=Math.floor(P.y/T)+ambV*i*sign;
      for (let j=0;j<=2*span;j++) {
        if (--ambTries<0) return;
        const s=((j+1)>>1)*(j%2?side:-side);
        const u=a-ambV*s, w=c+ambU*s;
        const pref=mode===4?1:
          k || pass?0:
          ambFast || ambHeat || !ambFlip?-1:1;
        const before=ambN[k];
        const made=k===2 ?
          ambWalker(u,w,mode) :
          ambRoad(k,u,w,mode,pref);
        if (!made) continue;
        const added=ambN[k]-before;
        goal-=added;
        limit-=added;
        if (goal<=0 || limit<=0 || ambN[k]>=ambWant[k]) return;
        if (k===2) break;
      }
    }
  }
}

// Spend the remaining forward allowance on cross streets and side walks.
function ambScatter(k,forward,need) {
  const mode=forward?2:3;
  const attempts=Math.min(180,36+need*17);

  for (let i=0;need>0 && i<attempts;i++) {
    const a=forward?rand(-.59,.59):rand(.65,TAU-.65);
    const d=forward?rand(ambFog+4,999):rand(275,890);
    const along=Math.cos(a)*d, side=Math.sin(a)*d;

    const u=Math.floor((P.x+along*ambX-side*ambY)/T);
    const w=Math.floor((P.y+along*ambY+side*ambX)/T);

    if (k===2 ? ambWalker(u,w,mode) : ambRoad(k,u,w,mode,0)) {
      need--;
    }
  }
}

function ambPool(k) {
  const want=ambWant[k], base=4*k;
  if (!want) return;
  const cut=ambTime<ambCut;
  const slow=!ambFast && !ambHeat;
  const scale=Math.min(1,
    want/(k===0?(ambHeat?6:17):k===1?25:22));
  const view=ambCBD?(k===0?4:k===1?4:10):
    Math.ceil(scale*(
      k===0?(slow?4:2):
      k===1?6:7
    ));
  const deficit=Math.max(0,view-ambCount[base]);
  let lead=Math.max(0,
    Math.ceil(scale*(
      k===0?(slow?2:1):
      k===1?4:3
    ))-Math.max(0,ambCount[base]-view));
  if (ambCBD) {
    const seen=ambCount[base];
    if (k===0) lead=seen>=5?0:seen>=3?1:2;
    if (k===1) lead=seen>=3?1:2;
    if (k===2) lead=seen>=9?1:seen>=6?2:3;
  }
  const feed=Math.ceil(want*(ambFast?.66:.60));
  const burst=cut?(ambCBD?12:9):ambFast?5:4;
  const list=k===2?G.peds:G.vehicles;
  let inlet=0;
  let approach=ambCount[base+1];
  if (k===0 && slow && want>3) {
    inlet=2;
    approach=0;
    for (let i=0;i<ambLocal.length;i++) {
      const v=ambLocal[i];
      if (v.ai!=='traffic' || v.dead || !DV[v.dir]) continue;
      const heading=DV[v.dir][0]*ambU+DV[v.dir][1]*ambV;
      if (v.ambInbound) {
        if (heading>0 && ambRear(v.x,v.y)) {
          inlet--;
        } else {
          v.ambInbound=false;
        }
      }
      if (heading<0 && ambBand(v.x,v.y)===1) approach++;
    }
    if (!ambCBD) lead=deficit>0?2:1;
  }
  const need=Math.max(0,lead-approach)+Math.max(0,inlet)+
    (cut || ambNight?deficit:0);
  const excess=Math.max(0,ambN[k]-want);
  const shortage=Math.max(need,feed-ambFeed[k]);
  let release=Math.min(burst,
    excess+Math.max(0,shortage-Math.max(0,want-ambN[k])));
  if (shortage>0) release=Math.max(1,release);
  // worldlife: recycle traffic that has sat still for a long time while
  // out of the player's sight (wedged, blocked by a wreck, gridlocked).
  if (k===0) {
    for (let i=list.length-1;i>=0;i--) {
      const o=list[i];
      if (!(o.wlStill>14) || o.ai!=='traffic' || o.mission || o.used ||
          o===P.car || o===G.lastCar || o.dead || o.ambHold) continue;
      const d=ambD(o.x,o.y,P.x,P.y);
      if (d<=122500 || G.onScreen(o.x,o.y,60) || !ambHide(o.x,o.y)) continue;
      list.splice(i,1);
      ambN[k]--;
      ambCount[base+3]--;
    }
  }
  for (let pass=0;pass<2 && release>0;pass++) {
    for (let i=list.length-1;i>=0 && release>0;i--) {
      const o=list[i];
      if (o.mission || o===P.car || o===G.lastCar ||
          o===G.streetcar) continue;
      if (k===2) {
        if (!ambCiv(o) || o.keep ||
            (o.st!=='walk' && !(o.st==='idle' && o.act))) {
          continue;
        }
      } else {
        if (o.used || o.dead || o.type==='streetcar' ||
            (k===1?(!o.kerb || o.ai!=='parked'):
             o.ai!=='traffic')) continue;
      }
      const d=ambD(o.x,o.y,P.x,P.y);
      if (d<=202500 || ambRear(o.x,o.y)!==(pass===0)) continue;
      if (o.ambInbound && slow) continue;
      if (pass && (
          ambN[k]<want-Math.min(need,2) ||
          (o.x-P.x)*ambX+(o.y-P.y)*ambY>=
            .825335615*Math.sqrt(d))) continue;
      if (!ambHide(o.x,o.y)) continue;
      list.splice(i,1);
      ambN[k]--;
      ambCount[base+3]--;
      release--;
    }
  }
  const cap=Math.min(want,ambN[k]+burst);
  if (ambN[k]<cap) {
    ambLine(k,0,deficit,cap-ambN[k]);
    const before=ambN[k];
    ambLine(k,1,lead-approach,cap-ambN[k]);
    approach+=ambN[k]-before;
    if (inlet>0) ambLine(0,4,1,cap-ambN[0]);
    const reserve=Math.min(2,
      Math.max(0,lead-approach)+(inlet>0 && deficit>0?1:0));
    let room=cap-ambN[k]-reserve;
    if (room>0) {
      ambScatter(k,true,Math.min(room,feed-ambFeed[k],4));
    }
    room=cap-ambN[k]-reserve;
    if (room>0 && ambFeed[k]>=feed && !reserve) {
      ambScatter(k,false,Math.min(room,2));
    }
  }
  if (k===2 && cut) ambStage();
}

function ambIdle(p,act,end,a) {
  p.st='idle';
  p.act=act;
  p.ambEnd=end;
  p.ambFace=p.a=a;
  p.ambLook=0;
  p.vx=p.vy=p.anim=p.ambAnim=0;
}

function ambDrop(p) {
  p.act=null;
  p.ambLead=p.ambStop=null;

  if (p.st==='idle') {
    p.ambRest=ambTime+5;
    p.st='walk';
    pedPick(p);
  }
}

// Restore walk phase after civAI's idle branch.
function ambMove(p,x,y,speed,dt) {
  const dx=x-p.x, dy=y-p.y;
  const d=Math.sqrt(dx*dx+dy*dy);

  if (d<.6 || dt<=0) {
    p.vx=p.vy=0;
    return;
  }

  p.anim=p.ambAnim;
  movePed(p,dx/d,dy/d,Math.min(speed,d/dt),dt);
  p.ambAnim=p.anim;
}

function ambStep(p,dt) {
  if (p.st!=='idle') {
    ambDrop(p);
    return;
  }

  if (p.act==='pairF') {
    const q=p.ambLead;

    if (!q || q.ambLive!==ambFrame ||
        q.st!=='walk' || !ambCiv(q) ||
        ambD(p.x,p.y,q.x,q.y)>8100) {
      ambDrop(p);
      return;
    }

    q.ambPaired=ambFrame;

    const x=q.x-13*p.ambSide*Math.sin(q.a);
    const y=q.y+13*p.ambSide*Math.cos(q.a);
    const speed=Math.sqrt(q.vx*q.vx+q.vy*q.vy) || q.speed;

    ambMove(p,x,y,
      speed+Math.min(30,3*Math.sqrt(ambD(x,y,p.x,p.y))),dt);

  } else if (ambTime>=p.ambEnd) {
    ambDrop(p);
  } else if (p.act==='aside') {
    ambMove(p,p.ambX,p.ambY,46,dt);
  }
}

function ambStations(r) {
  if (!r) {
    ambStops.length=0;
    ambRailX=undefined;
    return;
  }

  if (ambRailX===r.x0 && ambRailY===r.y && ambRailEnd===r.x1) return;

  ambRailX=r.x0;
  ambRailY=r.y;
  ambRailEnd=r.x1;
  ambStops.length=0;

  for (let x=r.x0;x<=r.x1;x+=14*T) {
    let best=9*T*T, stop=null;

    for (let j=-2;j<=2;j++) {
      for (let i=-3;i<=3;i++) {
        const u=Math.floor(x/T)+i, v=Math.floor(r.y/T)+j;
        const a=(u+.5)*T, b=(v+.5)*T;
        const d=ambD(a,b,x,r.y);

        if (d>best) continue;

        const t=W.tileAt(u,v);

        if ((t===TT.WALK || t===TT.GRASS || t===TT.PLAZA) &&
            !W.solidAt(u,v)) {
          best=d;
          stop={
            x:a,y:b,track:x,next:0,
            goal:1+(Math.random()*3|0)
          };
        }
      }
    }

    if (stop) ambStops.push(stop);
  }
}

function ambWait(s,room,free) {
  const key=ambKey(s.x,s.y);

  if (s.n || s.here || ambTime<s.next ||
      ambBlocked.has(key) || ambTaken.has(key) ||
      ambCorner(s.x,s.y) ||
      (ambHeat && ambBand(s.x,s.y)<2) ||
      !ambHide(s.x,s.y)) return 0;

  const n=Math.min(s.goal,room,free.length);

  for (let i=0;i<n;i++) {
    if (!ambHide(s.x+(i-(n-1)/2)*11,s.y)) return 0;
  }

  for (let i=0;i<n;i++) {
    const p=free.pop();

    p.x=s.x+(i-(n-1)/2)*11;
    p.y=s.y;

    ambIdle(p,'stop',Infinity,
      Math.atan2(ambRailY-p.y,s.track-p.x));

    p.ambStop=s;
  }

  return n;
}

function ambGroup(room,free,b) {
  const q=free.pop();
  const u=Math.floor(q.x/T), v=Math.floor(q.y/T);
  const x=(u+.5)*T, y=(v+.5)*T;

  if (ambBlocked.has(ambKey(x,y)) || !ambHide(x,y)) return 0;

  let wall=-1;

  if (W.tileAt(u,v)===TT.WALK) {
    for (let i=0;i<4;i++) {
      if (W.tileAt(u+DV[i][0],v+DV[i][1])===TT.BLD) {
        wall=i;
        break;
      }
    }
  }

  const bar=ambNight && wall>=0 && W.districtAt(x,y)===1;
  const cap=Math.min(room,free.length+1);

  if (cap>=2 && Math.random()<(bar ? .68 : b===0 ? .2 : .32)) {
    const n=bar?Math.min(cap,2+(Math.random()*3|0)):2;
    const end=ambTime+(bar?rand(24,52):rand(9,21));

    for (let i=0;i<n;i++) {
      const a=i*TAU/n+PI/4;
      if (!ambHide(x+10*Math.cos(a),y+10*Math.sin(a))) return 0;
    }

    for (let i=0;i<n;i++) {
      const p=i?free.pop():q;
      const a=i*TAU/n+PI/4;

      p.x=x+10*Math.cos(a);
      p.y=y+10*Math.sin(a);

      ambIdle(p,bar?'bar':'chat',end,a+PI);
    }

    return n;
  }

  if (wall>=0 && !ambNight && (cap===1 || Math.random()<.18)) {
    q.x=x;
    q.y=y;

    ambIdle(q,'shop',ambTime+rand(7,16),wall*PI/2);
    return 1;
  }

  if (cap<2) return 0;

  // Keep the leader's existing path and assign a lateral follower.
  const a=Math.atan2(q.ty-q.y,q.tx-q.x);
  let side=Math.random()<.5?-1:1;

  for (let i=0;i<2;i++,side=-side) {
    const fx=q.x-side*13*Math.sin(a);
    const fy=q.y+side*13*Math.cos(a);

    if (!goodWalk(W.tileAt(Math.floor(fx/T),Math.floor(fy/T))) ||
        W.solidPx(fx,fy) ||
        !ambHide(fx,fy) ||
        ambBlocked.has(ambKey(fx,fy))) continue;

    const p=free.pop();

    q.a=a;
    p.x=fx;
    p.y=fy;

    ambIdle(p,'pairF',Infinity,a);

    p.ambLead=q;
    p.ambSide=side;
    q.ambPaired=ambFrame;

    return 2;
  }

  return 0;
}

// Recruitment stays within each visibility band.
// Both the source walker and every destination must pass ambHide.
function ambActivities(tram) {
  ambStations(W.RAIL);
  ambBusy.fill(0);

  for (let i=0;i<ambStops.length;i++) {
    const s=ambStops[i];

    s.n=0;
    s.here=tram && tram.wait>0 && Math.abs(tram.x-s.track)<3*T;

    if (s.here && !s.arrived) s.next=ambTime+rand(10,17);

    s.arrived=!!s.here;
  }

  for (let i=0;i<G.peds.length;i++) {
    const p=G.peds[i];

    if (!ambCiv(p)) continue;

    const b=ambBand(p.x,p.y);

    if (p.st==='walk' && p.ambPaired!==ambFrame) {
      if (!(p.ambRest>ambTime) &&
          ambHide(p.x,p.y) &&
          goodWalk(W.tileAt(Math.floor(p.x/T),Math.floor(p.y/T)))) {
        ambFree[b].push(p);
      }

      continue;
    }

    if (p.st==='idle' && p.act) {
      if (p.act==='bar' && !ambNight) {
        ambDrop(p);
        continue;
      }

      if (p.act==='stop') {
        const s=p.ambStop;

        if (ambStops.indexOf(s)<0) {
          ambDrop(p);
          continue;
        }

        s.n++;

        if (s.here && p.ambEnd===Infinity) {
          p.ambEnd=ambTime+rand(2,4);
        }

        if (!(p.ambLook>ambTime)) {
          p.a=tram && ambD(p.x,p.y,tram.x,tram.y)<62500 ?
            Math.atan2(tram.y-p.y,tram.x-p.x) : p.ambFace;
        }
      } else if (p.act==='bar' || p.act==='chat' || p.act==='shop') {
        if (!(p.ambLook>ambTime)) p.a=p.ambFace;

        if (p.act==='bar' &&
            ambD(p.x,p.y,P.x,P.y)<32400 &&
            ambTime>ambVoice &&
            Math.random()<.012) {
          G.say(p,pick(ambLines),2);
          ambVoice=ambTime+rand(10,18);
        }
      }
    } else if (p.ambPaired!==ambFrame) {
      continue;
    }

    ambBusy[b]++;
  }

  for (let b=0;b<4;b++) {
    const free=ambFree[b];
    let room=Math.round(.41*ambCount[8+b])-ambBusy[b];

    // Let a complete pair enter through the fog.
    if (b===1 && free.length>=2 && ambBusy[0]+ambBusy[1]<3) {
      room=Math.max(room,2);
    }

    for (let i=0;i<ambStops.length && room>0 && free.length;i++) {
      const s=ambStops[i];

      if (ambD(s.x,s.y,P.x,P.y)<=1000000 &&
          ambBand(s.x,s.y)===b) {
        room-=ambWait(s,room,free);
      }
    }

    for (let i=0;i<5 && room>0 && free.length;i++) {
      room-=ambGroup(room,free,b);
    }

    free.length=0;
  }
}

function cityHorn(x,y) {
  const a=P.car?P.car.a:P.a;
  const dx=Math.cos(a), dy=Math.sin(a);

  for (let i=0;i<G.peds.length;i++) {
    const p=G.peds[i];

    if (!ambCiv(p) ||
        (p.st!=='walk' && !(p.st==='idle' && p.act))) continue;

    const u=p.x-x, v=p.y-y;
    const along=u*dx+v*dy, side=v*dx-u*dy;

    if (along<0 || along>165 ||
        Math.abs(side)>42+.25*along ||
        !los(x,y,p.x,p.y)) continue;

    const face=Math.atan2(-v,-u);

    if (p.st==='idle' && p.act!=='pairF') {
      p.a=face;
      p.ambLook=ambTime+rand(1,2);
    } else {
      const s=side<0?-18:18;
      const tx=p.x-dy*s, ty=p.y+dx*s;

      if (Math.abs(side)<32 &&
          !W.solidPx(tx,ty) &&
          los(p.x,p.y,tx,ty)) {
        ambIdle(p,'aside',ambTime+.4,face);
        p.ambX=tx;
        p.ambY=ty;
      } else {
        ambIdle(p,'watch',ambTime+rand(.7,1.6),face);
      }

      p.ambLead=null;
    }

    if (ambTime>=ambVoice && Math.random()<.14) {
      G.say(p,pick(ambYells),1.6);
      ambVoice=ambTime+5;
    }
  }
}

function cityGunfire(x,y) {
  // worldlife: nearby drivers step on it to get clear (obstacle checks stay on)
  for (let i=0;i<G.vehicles.length;i++) {
    const v=G.vehicles[i];
    if (v.ai!=='traffic' || !v.driver || v.dead || v.mission || v.sleep) continue;
    const d=ambD(x,y,v.x,v.y);
    if (d<122500 && !(v.wlRush>ambTime)) {
      v.wlRush=ambTime+rand(3,5);
      if (d<40000 && Math.random()<.3) trafficHorn(v);
    }
  }
  for (let i=0;i<G.peds.length;i++) {
    const p=G.peds[i];

    if (!ambCiv(p) || p.st!=='walk') continue;

    const d=ambD(x,y,p.x,p.y);

    if (d>108900 && d<=270400 &&
        Math.random()<.45 && los(x,y,p.x,p.y)) {
      ambIdle(p,'watch',ambTime+rand(1.6,3.3),
        Math.atan2(y-p.y,x-p.x));
    }
  }
}

function ambBarking() {
  let who=null, n=0, grr=false;
  const g=G.gumbo;

  for (let i=0;i<G.peds.length;i++) {
    const p=G.peds[i];

    if (p.kind==='civ' && p.st==='walk' && !p.mission &&
        ambD(p.x,p.y,P.x,P.y)<22500 &&
        Math.random()<1/++n) {
      who=p;
    }

    if (g && (p.kind==='goon' || p.hostile) &&
        p.st!=='dead' && ambD(p.x,p.y,g.x,g.y)<48400) {
      grr=true;
    }
  }

  if (who) bark(who,'idle');

  if (g && !g.inCar && ambD(g.x,g.y,P.x,P.y)<67600 &&
      Math.random()<.5) {
    G.say(g,grr?'Grrrr.':pick(ambDog),2.2);
    if (grr) sfx('whistle',{vol:.0});
  }
}

// Tile-pair LOS cache for population classification.
// Spawn and removal visibility still use exact coordinates.
// -1 means the current ray budget is exhausted.
function ambSight(x,y) {
  const a=ambKey(P.x,P.y), b=ambKey(x,y);
  const h=(Math.imul(a,31)^Math.imul(b,79)^
    (b>>16)*37^(a>>16))&511;

  if (ambFrom[h]===a && ambTo[h]===b && ambUntil[h]>ambTime) {
    return ambClearRay[h];
  }

  if (ambRays<=0) return -1;

  ambRays--;
  ambFrom[h]=a;
  ambTo[h]=b;
  ambUntil[h]=ambTime+.48;

  return ambClearRay[h]=los(P.x,P.y,x,y)?1:0;
}

// A normal two-tile street has road on only one lateral side.
// A crossing street opens both sides of the lane.
function ambBox(u,w,dx,dy) {
  return W.isRoad(u-dy,w+dx) && W.isRoad(u+dy,w-dx);
}

// Signed longitudinal coordinate of the next intersection entrance.
// Cache the road geometry until the vehicle changes tile or direction.
function ambEntry(v,dx,dy) {
  const u=Math.floor(v.x/T), w=Math.floor(v.y/T);
  const key=(u+65536*w)*4+v.dir;

  if (v.ambCell===key) return v.ambEntry;

  v.ambCell=key;
  v.ambEntry=Infinity;

  // Vehicles already inside the intersection must clear it.
  if (ambBox(u,w,dx,dy)) return Infinity;

  for (let j=1;j<=6;j++) {
    const a=u+j*dx, b=w+j*dy;

    if (!W.isRoad(a,b)) break;

    if (ambBox(a,b,dx,dy)) {
      v.ambEntry=((a+.5)*dx+(b+.5)*dy-.5)*T;
      break;
    }
  }

  return v.ambEntry;
}

function ambYield(v,c,dx,dy,dt) {
  const along=c.vx*dx+c.vy*dy;
  const cross=c.vy*dx-c.vx*dy;
  const rx=v.x-c.x, ry=v.y-c.y;
  const side=ry*dx-rx*dy;
  const t=ambHeat?2.6:1.6;
  const speed2=c.vx*c.vx+c.vy*c.vy;

  // Measure clearance against the player's actual velocity vector.
  // This catches centre-line excursions independently of camera yaw.
  let close=false;

  if (along<0 && speed2>14400 && along*along>.70*speed2) {
    const f=rx*c.vx+ry*c.vy;
    const r=rx*c.vy-ry*c.vx;

    close=f>0 && f*f<90000*speed2 && r*r<676*speed2;
  }

  const crossing=Math.abs(cross)>Math.abs(along);

  if (!close) {
    if (crossing) {
      const ahead=side*Math.sign(cross);

      if (ahead< -68 || ahead>Math.abs(cross)*t+48) return false;
    } else {
      if (along>=0 || Math.abs(side)>T+16) return false;
    }
  }

  const entry=ambEntry(v,dx,dy);
  const gap=entry-v.x*dx-v.y*dy-v.spec.L*.5;
  const fwd=Math.max(0,v.vx*dx+v.vy*dy);

  // Include one physics step in the stop-line clearance.
  if (gap<6+fwd*(dt||0) ||
      (!close && gap>(ambHeat?135:110))) return false;

  if (!ambStraight(v,dx,dy) ||
      ambBox(Math.floor(v.x/T),Math.floor(v.y/T),dx,dy)) {
    return false;
  }

  if (close) return true;

  const lane=c.x*dx+c.y*dy-entry;

  return crossing ?
    lane>=-8 && lane<=2*T+8 :
    lane>=-36 && lane<=2*T-along*t+24;
}

function ambStraight(v,dx,dy) {
  const lateral=dx?v.y:v.x;
  const speed=v.vx*dx+v.vy*dy;

  return speed>=-1 &&
    Math.abs(lateral-(Math.floor(lateral/T)+.5)*T)<=4.5 &&
    Math.abs(angd(v.a,v.dir*PI/2))<.14 &&
    Math.abs(v.vy*dx-v.vx*dy)<=Math.max(5,speed*.14) &&
    W.laneDir(Math.floor(v.x/T),Math.floor(v.y/T)).indexOf(v.dir)>=0;
}

// Additional acceleration is allowed only with a clear straight lane.
function ambRunway(v,dx,dy) {
  const gap=ambEntry(v,dx,dy)-v.x*dx-v.y*dy-v.spec.L*.5;

  if (gap<52) return false;

  const reach=Math.min(162,gap+38);

  for (let i=0;i<G.vehicles.length;i++) {
    const q=G.vehicles[i];

    if (q===v || q.gone) continue;

    const x=q.x-v.x, y=q.y-v.y;
    const f=x*dx+y*dy;

    if (f>0 && f<reach && Math.abs(y*dx-x*dy)<25) return false;
  }

  for (let i=0;i<G.peds.length;i++) {
    const p=G.peds[i];

    if (p.inCar || p.st==='dead') continue;

    const x=p.x-v.x, y=p.y-v.y;
    const f=x*dx+y*dy;

    if (f>0 && f<reach && Math.abs(y*dx-x*dy)<22) return false;
  }

  return true;
}

function ambKerbTile(u,w,dx,dy) {
  return W.tileAt(u,w)===TT.ROAD &&
    W.goodEdge(u,w) &&
    W.tileAt(u-dy,w+dx)===TT.WALK &&
    !W.solidAt(u-dy,w+dx) &&
    W.isRoad(u+dy,w-dx) &&
    !ambBox(u,w,dx,dy) &&
    W.laneDir(u,w).indexOf(dx?dx>0?0:2:dy>0?1:3)>=0;
}

function ambKerbOK(u,w,dx,dy) {
  const n=ambHeat?4:2;
  for (let j=ambHeat?-4:-2;j<=n;j++) {
    if (!ambKerbTile(u+j*dx,w+j*dy,dx,dy)) return false;
  }
  return true;
}

// Check both the camera street and actual driving direction.
// This covers the interval while the chase camera catches up after a turn.
function ambLead(x,y,dir) {
  const a=DV[dir];

  if (!a || (!ambFast && !ambHeat)) return false;

  const dx=a[0], dy=a[1];
  const rx=x-P.x, ry=y-P.y;

  if (rx*dx+ry*dy<=0 || Math.abs(ry*dx-rx*dy)>65) return false;

  const c=P.car;

  return dx*ambU+dy*ambV>0 ||
    (c && c.vx*dx+c.vy*dy>Math.abs(c.vy*dx-c.vx*dy));
}

function ambStage() {
  if (ambHeat || ambFast ||
      ambTime>=ambCut || ambWant[2]<8) return;

  let q=null, mate=null, best=Infinity;
  let cx=0, cy=0, sx=0, sy=0;

  for (let i=0;i<G.peds.length;i++) {
    const p=G.peds[i];

    if (!ambCiv(p)) continue;

    if (p.st==='idle' &&
        (p.act==='chat' || p.act==='bar') &&
        ambBand(p.x,p.y)===0) return;

    if (p.st!=='walk' || p.keep ||
        p.ambPaired===ambFrame-1 ||
        p.ambRest>ambTime ||
        !ambHide(p.x,p.y)) continue;

    if (!mate) mate=p;

    const u=Math.floor(p.x/T), w=Math.floor(p.y/T);
    const x=(u+.5)*T, y=(w+.5)*T;
    const score=Math.abs(ambD(x,y,P.x,P.y)-420*420);

    if (score>=best ||
        !goodWalk(W.tileAt(u,w)) ||
        W.solidAt(u,w) ||
        ambBand(x,y)!==0 ||
        ambCorner(x,y)) continue;

    // First try the original lengthwise arrangement, then two
    // arrangements across the walk, shifted away from parked cars.
    for (let j=0;j<3;j++) {
      const offset=j===0?0:j===1?8:-8;

      const a=x+offset*ambU, b=y+offset*ambV;
      const dx=j?-8*ambV:9*ambU;
      const dy=j?8*ambU:9*ambV;

      if (!ambChatFit(a,b,dx,dy)) continue;

      if (mate===p) mate=q;

      q=p;
      best=score;
      cx=a;
      cy=b;
      sx=dx;
      sy=dy;

      break;
    }
  }

  if (!q || !mate || q===mate) return;

  const b=ambBand(mate.x,mate.y);

  if (b!==0) {
    ambCount[8+b]--;
    ambCount[8]++;
  }

  q.x=cx-sx;
  q.y=cy-sy;

  mate.x=cx+sx;
  mate.y=cy+sy;

  const a=Math.atan2(sy,sx);
  const end=ambTime+rand(18,28);

  ambIdle(q,'chat',end,a);
  ambIdle(mate,'chat',end,a+PI);
}

// Run only on traffic population pulses.
// Reuse ambLocal before its normal placement index is constructed.
// The front partition contains held cars and their connected queues.
function ambQueues() {
  let end=0;

  for (let i=0;i<G.vehicles.length;i++) {
    const v=G.vehicles[i];

    if (v.ai!=='traffic' || !v.driver ||
        v.used || v.dead || v.gone ||
        v.mission || v===G.lastCar || v===P.car ||
        !DV[v.dir]) continue;

    const held=v.ambHold && v.ambFrame===ambFrame-1;

    if (!held && (v.vx*v.vx+v.vy*v.vy>36 ||
        ambD(v.x,v.y,P.x,P.y)>1120*1120)) {
      v.ambTail=0;
      continue;
    }

    ambLocal.push(v);

    if (held) {
      v.ambTail=0;

      ambLocal[ambLocal.length-1]=ambLocal[end];
      ambLocal[end++]=v;
    }
  }

  // Trace stopped followers backwards in the same lane.
  // Newly connected followers become eligible queue heads themselves.
  for (let i=0;i<end;i++) {
    const q=ambLocal[i], a=DV[q.dir];

    for (let j=end;j<ambLocal.length;j++) {
      const v=ambLocal[j];

      if (v.dir!==q.dir) continue;

      const x=q.x-v.x, y=q.y-v.y;
      const f=x*a[0]+y*a[1];

      if (f<=0 || f>120 || Math.abs(y*a[0]-x*a[1])>16) {
        continue;
      }

      if (!v.ambTail) v.ambTail=ambTime;

      ambLocal[j]=ambLocal[end];
      ambLocal[end++]=v;
    }
  }

  // A stopped car disconnected from the queue loses its timer.
  for (let i=end;i<ambLocal.length;i++) {
    ambLocal[i].ambTail=0;
  }

  ambLocal.length=0;
}

// Exclude the pavement corner and its surrounding one-tile ring.
function ambCorner(x,y) {
  const u=Math.floor(x/T), w=Math.floor(y/T);

  for (let a=u-1;a<=u+1;a++) {
    for (let b=w-1;b<=w+1;b++) {
      if (!W.isRoad(a,b) &&
          (W.isRoad(a-1,b) || W.isRoad(a+1,b)) &&
          (W.isRoad(a,b-1) || W.isRoad(a,b+1))) {
        return true;
      }
    }
  }

  return false;
}

// Shared by existing pedestrians and newly created walkers.
// ambGroup already consults ambBlocked before placing stationary groups.
function ambWalkTile(x,y) {
  const key=ambKey(x,y);

  ambTaken.add(key);

  if (!ambBlocked.has(key) &&
      ((ambHeat && !ambOffAxis(x,y)) || ambCorner(x,y))) {
    ambBlocked.add(key);
  }
}

// Additional angular guard for police and chase-time civilians.
// This remains valid when the population LOS budget is exhausted.
function ambOffAxis(x,y) {
  const dx=x-P.x, dy=y-P.y;

  return dx*ambX+dy*ambY<.91308894*Math.sqrt(dx*dx+dy*dy);
}

// Called only after a successful police spawn roll.
// A global cap prevents returning officers from overflowing the local cap.
function ambBeatRoom() {
  let n=0;

  for (let i=0;i<G.peds.length;i++) {
    const p=G.peds[i];

    if (p.ambBeat && p.kind==='cop' &&
        p.st!=='dead' && ++n>=2) return false;
  }

  return true;
}

// Called only after the 4.5% scatter-path roll succeeds.
function ambPatrolRoom() {
  for (let i=0;i<G.vehicles.length;i++) {
    const v=G.vehicles[i];

    if (v.type==='cop' && v.ai==='traffic' &&
        !v.dead && !v.gone) return false;
  }

  return true;
}

// Check the actual two chat positions on short blocks.
// This permits a conversation beside a neighbouring parked car while
// keeping both pedestrians clear of the vehicle and intersection.
function ambChatFit(x,y,dx,dy) {
  if (!ambPedRoom(x-dx,y-dy) ||
      !ambPedRoom(x+dx,y+dy)) return false;
  if (!ambHide(x-dx,y-dy) ||
      !ambHide(x+dx,y+dy)) return false;
  for (let i=0;i<ambLocal.length;i++) {
    const v=ambLocal[i], r=v.kerb?36:26;
    if (ambD(x-dx,y-dy,v.x,v.y)<r*r ||
        ambD(x+dx,y+dy,v.x,v.y)<r*r) return false;
  }
  return ambBand(x-dx,y-dy)===0 &&
    ambBand(x+dx,y+dy)===0;
}

function ambBodyHit(v,x,y,r) {
  const dx=x-v.x, dy=y-v.y;
  if (Math.abs(dx)>72 || Math.abs(dy)>72) return false;
  const c=Math.cos(v.a), s=Math.sin(v.a);
  return Math.abs(dx*c+dy*s)<v.spec.L*.5+r-.00001 &&
    Math.abs(dy*c-dx*s)<v.spec.Wd*.5+r-.00001;
}

function ambPedRoom(x,y) {
  for (let j=ambPad(x,y);j;j=ambPadNext[j]) {
    const v=ambPadCar[j];
    if (v.ai==='parked' && !v.gone && v!==P.car &&
        ambBodyHit(v,x,y,6)) return false;
  }
  return true;
}

function ambFoot(p,j) {
  p.ambFootFrame=ambFrame;
  ambClipWalk(p,false,j);
}

function ambOffice(p) {
  return !ambHeat && !S.parade && S.time>=7 && S.time<18 &&
    ambCiv(p) && W.districtAt(p.x,p.y)===2;
}

function ambHazard(v,reach) {
  const c=Math.cos(v.a), s=Math.sin(v.a);
  const half=v.spec.L*.5, w=v.spec.Wd*.5;
  const near=half-6, far=half+reach;
  const dx=P.x-v.x, dy=P.y-v.y;
  const f=dx*c+dy*s;
  const car=P.car;
  if (!car && f>near && f<far+8 &&
      Math.abs(dy*c-dx*s)<w+8) return 2;

  if (car && f>near && f<600 &&
      Math.abs(angd(v.dir*PI/2,v.a))<.16) {
    const a=DV[v.dir];
    const x=car.x-v.x, y=car.y-v.y;
    const along=car.vx*a[0]+car.vy*a[1];
    const closing=v.vx*a[0]+v.vy*a[1]-along;
    const side=y*a[0]-x*a[1];
    const lat=car.vy*a[0]-car.vx*a[1];
    const gap=x*a[0]+y*a[1]-half-car.spec.L*.5;
    if (along< -70 && closing>90 &&
        gap>0 && gap<closing*1.2 &&
        Math.abs(side)<16 && Math.abs(lat)<55 &&
        Math.abs(side+lat*Math.min(.65,gap/closing))<
          w+car.spec.Wd*.5 &&
        !ambBox(Math.floor(v.x/T),Math.floor(v.y/T),
          a[0],a[1])) return 2;
  }

  const radius=far+96;
  const x0=(v.x-radius)>>8, x1=(v.x+radius)>>8;
  const y0=(v.y-radius)>>8, y1=(v.y+radius)>>8;
  let hit=0;
  for (let row=y0;row<=y1;row++) {
    const base=(row&15)<<4;
    for (let col=x0;col<=x1;col++) {
      const h=base|(col&15);
      for (let i=ambCarHead[h];i;i=ambCarNext[i]) {
        const q=ambCars[i];
        // worldlife: a sleeping (frozen, beyond the sim radius) car is
        // still a solid obstacle; skipping it let followers drive into it.
        if (q===v || q.gone) continue;
        const x=q.x-v.x, y=q.y-v.y;
        if (Math.abs(x)>far+60 ||
            Math.abs(y)>far+60) continue;
        const g=x*c+y*s;
        if (g<=0 || g>far+60) continue;
        const b=q.spec.Wd*.5;
        const l=Math.max(0,q.spec.L*.5-b);
        const side=Math.abs(y*c-x*s);
        if (side>w+b+l+2) continue;
        const angle=q.a-v.a;
        const m=Math.abs(Math.sin(angle));
        const n=Math.abs(Math.cos(angle));
        if (g+l*n<near ||
            side>w+b+l*m+(q===car?2:0)) continue;

        // Only exempt correctly aligned ambient parking with
        // measured lateral clearance. Displaced cars remain hazards.
        if (q.kerb && q.ai==='parked' &&
            !q.used && !q.dead &&
            q.ambOffset>=ambKerbOpen && m<.12) {
          const a=DV[v.dir];
          const sep=Math.abs(y*a[0]-x*a[1]);
          if (sep>=Math.max(q.ambOffset-4,w+b+2)) continue;
        }

        const gap=g-l*n-b-half;
        if (q===car) {
          const rel=Math.max(0,(v.vx-q.vx)*c+(v.vy-q.vy)*s);

          // Once committed to a box, ignore a false head-on
          // projection only if the actual lane separation remains
          // sufficient throughout the predicted encounter.
          if (gap>6 && rel>90 && q.vx*c+q.vy*s< -65 &&
              Math.abs(angd(v.dir*PI/2,v.a))<.2) {
            const a=DV[v.dir];
            if (ambBox(Math.floor(v.x/T),Math.floor(v.y/T),
                a[0],a[1])) {
              const r=y*a[0]-x*a[1];
              const drift=(q.vy-v.vy)*a[0]-(q.vx-v.vx)*a[1];
              const projected=r+drift*Math.min(.6,g/rel);
              if (Math.abs(r)>w+b+2 &&
                  Math.abs(projected)>w+b+2 &&
                  r*projected>0) continue;
            }
          }
          if (gap<reach ||
              gap<18+rel*.3+rel*rel/500) return 2;
        } else if (gap<reach) {
          hit=1;
        }
      }
      if (hit) continue;
      for (let i=ambPedHead[h];i;i=ambPedNext[i]) {
        const p=ambPeople[i];
        if (p.st==='dead' || p.inCar) continue;
        const x=p.x-v.x, y=p.y-v.y;
        const g=x*c+y*s;
        if (g>near && g<far+6 &&
            Math.abs(y*c-x*s)<w+6) {
          hit=1;
          break;
        }
      }
    }
  }
  return hit;
}

function ambLane(v,tx,ty) {
  const d=v.dir, a=DV[d], t=a[0]?ty:tx;
  const key=(tx+65536*ty)*4+d;
  if (v.ambLaneKey===key) return;
  v.ambLaneKey=key;
  const dirs=W.laneDir(tx,ty);
  // Preserve the occupied legal lane on two-lane one-way roads.
  if (dirs.indexOf(d)>=0) {
    v.laneC=(t+.5)*T;
  } else {
    const line=W.laneCoord(d,tx,ty);
    if (Number.isFinite(line)) v.laneC=line;
  }
}

function ambTrafficRoute(v,guard) {
  const x=Math.floor(v.x/T), y=Math.floor(v.y/T);
  const i=W.vIdx[x], j=W.hIdx[y];
  const road=W.isRoad(x,y);
  const vr=road && i>=0 &&
    (W.isRoad(x,y-1)||W.isRoad(x,y+1));
  const hr=road && j>=0 &&
    (W.isRoad(x-1,y)||W.isRoad(x+1,y));
  if (vr && hr) {
    const id=i*65536+j;
    if (v.lastX!==id) {
      v.lastX=id;
      let best=(v.dir+2)&3, n=0;
      // Avoid initiating a discretionary turn across the player.
      if (guard && W.edgeOK(i,j,v.dir)) {
        best=v.dir;
      } else {
        for (let d=0;d<4;d++) {
          if (d===((v.dir+2)&3) || !W.edgeOK(i,j,d)) continue;
          const k=d===v.dir?(v.type==='float'?8:2):1;
          if (Math.random()*(n+=k)<k) best=d;
        }
      }
      v.nextDir=best;
    }
    const nd=v.nextDir;
    if (nd!=null && nd!==v.dir) {
      const line=((nd&1?W.VX[i]:W.HY[j])+
        (nd===3||nd===0?1.5:.5))*T;
      const a=DV[v.dir];
      if (nd===((v.dir+2)&3) ||
          (v.x-line)*a[0]+(v.y-line)*a[1]>=-14) {
        v.dir=nd;
        v.laneC=line;
        v.ambLaneKey=-1;
      }
    }
  } else if (hr || vr) {
    v.lastX=-1;
    if (!!(v.dir&1)!==vr) {
      const opts=W.laneDir(x,y);
      v.dir=opts.length?opts[0]:
        vr?(x===W.VX[i]?1:3):(y===W.HY[j]?2:0);
    }
    const a=DV[v.dir];
    if (!W.isRoad(x+a[0],y+a[1]) ||
        !W.isRoad(x+2*a[0],y+2*a[1])) {
      v.dir=(v.dir+2)&3;
      v.ambLaneKey=-1;
    }
    ambLane(v,x,y);
  }
  if (v.laneC==null) v.laneC=W.laneCoord(v.dir,x,y);
}

function ambRoadBias(v,a) {
  const full=Math.max(0,Math.min(3.25,14.5-v.spec.Wd*.5));
  let bias=full;
  for (let i=0;i<ambParkN;i++) {
    const q=ambParkList[i];
    const x=q.x-v.x, y=q.y-v.y;
    if (Math.abs(x)>185 || Math.abs(y)>185 ||
        q.used || q.gone || q.ai!=='parked') continue;
    const l=a[0]?(q.y-v.laneC)*a[0]:
      (v.laneC-q.x)*a[1];
    if (l<12 || l>ambKerbTight+5) continue;
    const f=x*a[0]+y*a[1];
    if (f< -96 || f>180) continue;
    const pass=q.ambOffset===ambKerbTight?-1:
      q.ambOffset===ambKerbOpen?2:0;
    const fade=clamp(Math.max(f-96,-f-68)/84,0,1);
    bias=Math.min(bias,pass+(full-pass)*fade);
  }
  return bias;
}

function ambCrossStop(v,c,dx,dy,dt,held) {
  const cross=c.vy*dx-c.vx*dy;
  const along=c.vx*dx+c.vy*dy;
  const rx=v.x-c.x, ry=v.y-c.y;
  const side=ry*dx-rx*dy;
  const opposing=along<-(held?55:90) &&
    Math.abs(cross)<-along*.45;

  if (opposing) {
    if (Math.abs(side)>48 || rx*dx+ry*dy>=0) return false;
  } else {
    if (Math.abs(cross)<=Math.abs(along) ||
        Math.abs(cross)<(held?40:65)) return false;
    const d=side*Math.sign(cross);
    if (d< -78 || d>Math.abs(cross)*1.65+64) return false;
  }

  const entry=ambEntry(v,dx,dy);
  const gap=entry-v.x*dx-v.y*dy-v.spec.L*.5;
  if (gap<4 || gap>176 ||
      Math.abs(angd(v.a,v.dir*PI/2))>.25) return false;
  const lane=c.x*dx+c.y*dy-entry;
  const f=Math.max(0,v.vx*dx+v.vy*dy);

  if (opposing) {
    const half=c.spec.L*.5;
    if (lane< -half-8 ||
        lane>2*T+half-along*1.35) return false;
    if (!held) {
      const enter=(lane-2*T-half)/(-along);
      const leave=(lane+half)/(-along);
      const speed=Math.max(45,f);
      if (leave<gap/speed-.12 ||
          enter>(gap+2*T+v.spec.L)/speed+.12 ||
          gap<12+f*dt) return false;
    }
  } else if (lane< -24 || lane>2*T+24) {
    return false;
  }

  const room=Math.max(0,gap-(opposing?48:40));
  if (!held && room>f*f/420+f*dt+8) return false;
  const speed=Math.max(0,Math.min(
    f-240*dt,Math.sqrt(420*room),room/Math.max(.001,dt)
  ));
  v.vx=dx*speed;
  v.vy=dy*speed;
  v.a+=angd(v.dir*PI/2,v.a)*Math.min(1,12*dt);
  stepVehicle(v,dt,0,0,false);
  return true;
}

function ambGrid() {
  ambCarHead.fill(0);
  ambPedHead.fill(0);
  ambPadHead.fill(0);
  ambGridCars=G.vehicles.length;
  ambGridPeds=G.peds.length;
  ambParkN=0;
  let n=0, m=0;
  for (let i=ambGridCars-1;i>=0;i--) {
    const v=G.vehicles[i];
    const d=ambD(v.x,v.y,P.x,P.y);
    if (v.gone || d>2250000) continue;
    const h=((v.x>>8)&15)|(((v.y>>8)&15)<<4);
    ambCars[++n]=v;
    ambCarNext[n]=ambCarHead[h];
    ambCarHead[h]=n;
    if (v.ai!=='parked' || v===P.car || d>1440000) continue;
    ambParkList[ambParkN++]=v;

    const c=Math.abs(Math.cos(v.a));
    const s=Math.abs(Math.sin(v.a));
    const a=v.spec.L*.5+6+(v.kerb?ambWalkLead:0);
    const b=v.spec.Wd*.5+6;
    const rx=c*a+s*b+4, ry=s*a+c*b+4;
    const x0=(v.x-rx)>>6, x1=(v.x+rx)>>6;
    const y0=(v.y-ry)>>6, y1=(v.y+ry)>>6;
    for (let y=y0;y<=y1;y++) {
      const row=(y&63)<<6;
      for (let x=x0;x<=x1;x++) {
        const key=row|(x&63);
        ambPadCar[++m]=v;
        ambPadNext[m]=ambPadHead[key];
        ambPadHead[key]=m;
      }
    }
  }
  n=0;
  for (let i=ambGridPeds-1;i>=0;i--) {
    const p=G.peds[i];
    if (ambD(p.x,p.y,P.x,P.y)>2250000) continue;
    const h=((p.x>>8)&15)|(((p.y>>8)&15)<<4);
    ambPeople[++n]=p;
    ambPedNext[n]=ambPedHead[h];
    ambPedHead[h]=n;
  }
}

function ambPad(x,y) {
  return ambPadHead[((x>>6)&63)|(((y>>6)&63)<<6)];
}

function ambClipWalk(p,target,j) {
  let x=target?p.tx:p.x, y=target?p.ty:p.y;
  for (;j;j=ambPadNext[j]) {
    const v=ambPadCar[j], dx=x-v.x, dy=y-v.y;
    if (Math.abs(dx)>84 || Math.abs(dy)>84 ||
        v.ai!=='parked' || v.gone || v===P.car) continue;
    const c=Math.cos(v.a), s=Math.sin(v.a);
    const f=dx*c+dy*s, l=dy*c-dx*s;
    const a=v.spec.L*.5+6, b=v.spec.Wd*.5+6;
    const end=a-Math.abs(f), side=b-Math.abs(l);
    if (side<=.00001) continue;
    const off=v.ambOffset;
    if (v.kerb && off && !v.used && !v.dead && DV[v.dir] &&
        end>-(target?ambWalkLead:0) &&
        Math.abs(angd(v.a,v.dir*PI/2))<.01) {
      const outer=off===ambKerbOpen && l+off>=T*.5;
      const t=(outer?b+.25:-b-.25)-l;
      const nx=x-s*t, ny=y+c*t;
      if (!W.solidPx(nx,ny)) {
        x=nx;
        y=ny;
        continue;
      }
    }
    if (end<=.00001) continue;
    if (end<side) {
      const t=f<0?-end:end;
      x+=c*t;
      y+=s*t;
    } else {
      const t=l<0?-side:side;
      x-=s*t;
      y+=c*t;
    }
  }
  if (target) {
    p.tx=x;
    p.ty=y;
  } else {
    p.x=x;
    p.y=y;
  }
}

function ambCheckFeet(p) {
  const j=ambPad(p.x,p.y);
  if (j && p.ambFootFrame!==ambFrame && !p.inCar &&
      ambD(p.x,p.y,P.x,P.y)<=810000 &&
      !ambPedRoom(p.x,p.y)) {
    ambFoot(p,j);
  }
}

function ambKerbOffset(u,w,dx,dy) {
  for (let j=-2;j<=2;j++) {
    const x=u+j*dx-2*dy, y=w+j*dy+2*dx;
    if (!goodWalk(W.tileAt(x,y)) ||
        W.isRoad(x,y) || W.solidAt(x,y)) {
      return ambKerbTight;
    }
  }
  return ambKerbOpen;
}

function populate(dt) {
  ambFrame++;
  ambTime+=dt;
  const jump=!Number.isFinite(ambPX) ||
    ambD(P.x,P.y,ambPX,ambPY)>360000;
  ambPX=P.x;
  ambPY=P.y;
  if (jump || G.booting) ambCut=ambTime+1.5;
  const car=P.car;
  ambFast=!!car && car.vx*car.vx+car.vy*car.vy>14400;
  ambNight=S.time>=19 || S.time<5;
  ambFog=ambNight?607:752;
  const yaw=Number.isFinite(G.camYaw) ?
    G.camYaw : car?car.a:P.a;
  ambX=Math.cos(yaw);
  ambY=Math.sin(yaw);
  ambU=Math.abs(ambX)>=Math.abs(ambY)?Math.sign(ambX):0;
  ambV=ambU?0:Math.sign(ambY);
  const heat=heatLevel();
  const reset=jump || ambMode!==S.noTraffic ||
    !!heat!==!!ambHeat;
  ambHeat=heat;
  if (reset) {
    ambPhase=heat?0:1;
    ambNext=ambTime;
  }
  const k=ambTime>=ambNext?ambPhase:-1;
  const far=Math.max(G.cam.vw,G.cam.vh)/2+420;
  const limit=Math.max(1050,far);
  let tram=null, beats=0, patrols=0;
  ambRays=k<0?3:24;
  if (k>=0) {
    ambMode=S.noTraffic;
    ambNext=ambTime+(
      ambTime<ambCut?.027:
      ambFast?.046:.065
    );
    ambTries=ambTime<ambCut?285:155;
    ambN[k]=0;
    ambFeed[k]=0;
    ambCount.fill(0,k*4,k*4+4);
    ambLocal.length=0;
    if (k===0) ambQueues();
    if (k===1) ambLandmarks();
    if (k===2) {
      ambTaken.clear();
      ambBlocked.clear();
    }
    const z=W.districtAt(P.x,P.y);
    ambCBD=!heat && !S.parade && z===2 &&
      S.time>=7 && S.time<18;
    if (ambCBD) ambRays-=6;
    const quiet=z===9 || z===13;
    const normalPeds=S.parade?60:z===1?36:
      z===16?4:z===2?(ambCBD?36:28):22;
    ambWant[0]=S.noTraffic?0:
      Math.round((z===16?3:quiet?11:17)*(heat?.35:1));
    ambWant[1]=S.noTraffic?0:z===16?2:quiet?12:25;
    ambWant[2]=heat?Math.round(normalPeds*.7):normalPeds;
  }

  for (let i=G.vehicles.length-1;i>=0;i--) {
    const v=G.vehicles[i];
    const d=ambD(v.x,v.y,P.x,P.y);
    if (v===G.streetcar && !v.dead && !v.gone) tram=v;
    const own=v.kerb && v.ai==='parked' &&
      !v.used && !v.dead && !v.mission &&
      v!==P.car && v!==G.lastCar;
    if (!v.mission && v!==P.car &&
        v.type!=='streetcar' && v!==G.streetcar) {
      v.life+=dt;
      const lot=v.ai==='parked' && !v.kerb &&
        !v.used && !v.dead;
      const lim=lot?99999:
        v===G.lastCar?far*2.2:
        v.ai==='cop'?1500:
        own || (v.ai==='traffic' && !v.used)?limit:far;
      if (v.gone ||
          (d>lim*lim &&
            (!(own || v.ai==='traffic') || ambHide(v.x,v.y))) ||
          (v.dead && (d>far*far*.64 ||
            (v.life>90 && !G.onScreen(v.x,v.y,40)))) ||
          (own && (S.noTraffic ||
            (k===1 && ambReserved(v.x,v.y) &&
             ambHide(v.x,v.y))))) {
        G.vehicles.splice(i,1);
        continue;
      }
      if (k===0 && v.ai==='traffic' &&
          !v.dead && !v.used && v!==G.lastCar) {
        const patrol=v.ambPatrol && v.type==='cop';
        const surplus=patrol && d<=1000000 && ++patrols>1;
        const tail=v.ambTail &&
          ambTime-v.ambTail>=3 &&
          !v.ambHold &&
          v.vx*v.vx+v.vy*v.vy<=36;
        const lead=!(ambCBD && v.ambFlow &&
          v.dir===v.ambDir) &&
          ambLead(v.x,v.y,v.dir) &&
          (heat || (v.cruise||0)<150 ||
            v.vx*DV[v.dir][0]+v.vy*DV[v.dir][1]<150);
        if ((tail || lead || surplus ||
             (heat && patrol && d>250000)) &&
            ambHide(v.x,v.y)) {
          G.vehicles.splice(i,1);
          continue;
        }
      }
      if (k===1 && own && heat && DV[v.dir]) {
        const dx=DV[v.dir][0], dy=DV[v.dir][1];
        const u=v.ambU===undefined ?
          Math.floor(v.x/T)+dy:v.ambU;
        const w=v.ambV===undefined ?
          Math.floor(v.y/T)-dx:v.ambV;
        if (v.ambWide===undefined) {
          v.ambWide=ambKerbOK(u,w,dx,dy);
        }
        if (!v.ambWide && ambHide(v.x,v.y)) {
          G.vehicles.splice(i,1);
          continue;
        }
      }
    }
    if (k<0) continue;
    if (k===1 && v.spec &&
        v.spec.Wd<=22 && v.spec.L<=56) {
      ambSizes[v.type]=1;
    }
    if (d<1120*1120) ambIndex(v);
    if ((k===1 && own) || (k===0 && v.ai==='traffic')) {
      ambAdd(k,v.x,v.y,ambBand(v.x,v.y));
    }
  }

  for (let i=G.peds.length-1;i>=0;i--) {
    const p=G.peds[i];
    if (p.mission || p.busk || p.pet || p.inCar) continue;
    const d=ambD(p.x,p.y,P.x,P.y);
    const cop=p.kind==='cop';
    const protectedCop=cop &&
      (p._visual || p.see || p.keep || p.st==='follow');
    if (k>=0 && p.ambBeat && cop && p.st!=='dead') {
      const surplus=d<=1000000 && ++beats>2;
      if ((heat || surplus) &&
          !protectedCop && d>250000 &&
          (p.st==='walk' || p.st==='idle') &&
          ambHide(p.x,p.y)) {
        G.peds.splice(i,1);
        continue;
      }
    }
    if (!protectedCop && d>limit*limit &&
        ambHide(p.x,p.y)) {
      G.peds.splice(i,1);
      continue;
    }
    if (k===2) {
      ambWalkTile(p.x,p.y);
      ambAdd(2,p.x,p.y,ambBand(p.x,p.y));
    }
  }

  if (k>=0) {
    if (ambCBD) ambRays+=6;
    // Keep spawn probes current if an external system changed
    // the vehicle collection since the preceding pulse.
    if (k===2 && ambGridCars!==G.vehicles.length) ambGrid();
    if (k===2 && heat) {
      const cap=Math.min(ambWant[2],ambN[2]+4);
      if (cap>ambN[2]) {
        ambScatter(2,true,Math.min(2,cap-ambN[2]));
      }
      if (cap>ambN[2]) {
        ambScatter(2,false,cap-ambN[2]);
      }
    } else {
      ambPool(k);
    }
    ambLocal.length=0;
    ambPhase=k===1?0:k===0?2:1;
  }

  const refresh=k>=0 ||
    ambGridCars!==G.vehicles.length ||
    ambGridPeds!==G.peds.length;
  if (refresh) ambGrid();

  for (let i=0;i<G.peds.length;i++) {
    const p=G.peds[i];
    if (p.st==='walk' && ambCiv(p)) {
      p.ambLive=ambFrame;
    }
  }
  for (let i=0;i<G.peds.length;i++) {
    const p=G.peds[i];
    const active=p.act && ambCiv(p);
    if (active) ambStep(p,dt);
    if (k!==2 && !p.inCar &&
        (active || refresh || p.st==='idle' || p.busk)) {
      ambCheckFeet(p);
    }
  }
  if (k===2) {
    ambActivities(tram);
    for (let i=0;i<G.peds.length;i++) {
      ambCheckFeet(G.peds[i]);
    }
  }
  ambBark-=dt;
  if (ambBark<=0) {
    ambBark=rand(3.5,7);
    ambBarking();
  }
}

/* ---------------- player ---------------- */
let radioPreloaded = false;
function enterExit() {
if (G.streetcarRide84) return;
  if (P.car) { const v = P.car, c = Math.cos(v.a), s = Math.sin(v.a); if (Math.hypot(v.vx, v.vy) > (v.fireT ? 220 : 130)) { G.toast('Slow down first.'); return; }
    const o = v.spec.Wd / 2 + 11, A = [v.x + s * o, v.y - c * o], B = [v.x - s * o, v.y + c * o], tg = G.R && G.R.target, sc = q => W.solidPx(q[0], q[1]) ? 1e9 : (tg ? Math.hypot(q[0] - tg.x, q[1] - tg.y) : (W.roadLike(W.tileAt(Math.floor(q[0] / T), Math.floor(q[1] / T))) ? 1 : 0)); const best = sc(A) <= sc(B) ? A : B; let ex = best[0], ey = best[1];
    if (W.solidPx(ex, ey)) { ex = v.x - c * (v.spec.L / 2 + 10); ey = v.y - s * (v.spec.L / 2 + 10); }
    v.doorAnimStart = performance.now(); v.doorSide = (-(ex - v.x) * s + (ey - v.y) * c) >= 0 ? 1 : -1;
    P.x = ex; P.y = ey; P.car = null; v.driver = false; v.ai = 'parked'; v.used = true; v.siren = false; G.lastCar = v; sfx('door');
    // A DJ line already queued/retrying for a station change made a moment before exiting
    // (voice.js radio()'s djTimer fires up to ~4s after the keypress) must not start once
    // the player is standing outside the car.
    try { AudioSys.engine(false); AudioSys.radio(false); AudioSys.siren(false, 0); } catch (e) {}
    for (const p of G.peds) if (p.inCar) { p.inCar = false; p.x = v.x + s * (v.spec.Wd / 2 + 10); p.y = v.y - c * (v.spec.Wd / 2 + 10); pushOut(p, 6); }
    for (const p of G.peds) if (p.kind === 'cop') p._pullT = 0;
    if (G.onExitCar) G.onExitCar(v); return; }
  const v = nearestVehicle(P.x, P.y, 46 * T / 32); if (!v) return; if (v.locked) { G.toast(v.locked); return; }
  if (G.M?.cur?.step?.deferEntry?.(G.M.cur, v)) return;
  if (v.driver) { const c = Math.cos(v.a), s = Math.sin(v.a); if (v.type === 'cop' || v.type === 'fed') { if (v.ai === 'cop') { G.toast('Not that one.'); return; } addHeat(2, 'Stealing a police unit'); }
    const d = makePed(v.type === 'cop' ? 'cop' : 'civ', v.x - s * 20, v.y + c * 20); d.prev = 'flee'; d.st = 'down'; d.t = .4; d.vx = -s * 70; d.vy = c * 70; bark(d, 'scared', true); if (v.type !== 'cop' && copNear(v.x, v.y, 330)) addHeat(1, 'Grand theft auto'); scare(v.x, v.y, 160); S.stats.cars++; }
  { const sa = Math.sin(v.a), ca = Math.cos(v.a); v.doorAnimStart = performance.now(); v.doorSide = (-(P.x - v.x) * sa + (P.y - v.y) * ca) >= 0 ? 1 : -1; }
  v.driver = true; v.ai = 'player'; v.siren = false; v.used = true; P.car = v; G.lastCar = v; v.vx *= .3; v.vy *= .3; sfx('door'); sfx('engineStart'); G.carFx = { name: v.tag && v.mission ? '' : (CARNAME[v.type] || ''), t: 3.2 };
  for (const p of G.peds) if (p.st === 'follow' && Math.hypot(p.x - v.x, p.y - v.y) < 150) {
    if (p === G.gumbo) G.cancelGumboSic();
    p.inCar = true;
  }
  try { AudioSys.radio(true); } catch (e) {}
  if (!radioPreloaded && window.VoiceSys && window.FLAVOR && FLAVOR.radio) {
    radioPreloaded = true;
    const lines = [];
    for (const id in FLAVOR.radio) {
      const arr = FLAVOR.radio[id];
      if (Array.isArray(arr)) arr.forEach(text => lines.push(['DJ_' + id, text]));
    }
    VoiceSys.scene(lines);
  }
  if (G.onEnterCar) G.onEnterCar(v);
}
G.enterExit = enterExit;
function streetStopped84(v) {
  return v.wait > 0 || v.railBlocked84;
}

function canBoardStreetcar84() {
  const v = G.streetcar;
  if (!v || P.car || P.dead || G.ferry || G.hidePlayer || G.streetcarRide84 ||
      v.dead || v.ai !== 'rail' || !v.driver || !streetStopped84(v)) return false;
  const dx = Math.max(0, Math.abs(P.x - v.x) - v.spec.L / 2);
  const dy = Math.max(0, Math.abs(P.y - v.y) - v.spec.Wd / 2);
  return dx * dx + dy * dy <= 18 * 18 && G.vehicles.includes(v);
}

function streetLabel84(next) {
  const old = G.actLabel || '';
  if (old === next) return;
  G.actLabel = next;
  if (G.refreshStreet84) G.refreshStreet84();
  if (!old && next === 'RIDE' && I.src === 'kb') G.toast(G.keyLabel('act') + ' - Ride streetcar');
}

function boardStreetcar84() {
  const v = G.streetcar;
  const party = G.peds.filter(p => p && !p.inCar && !p.gone && p.st === 'follow' &&
    Math.hypot(p.x - v.x, p.y - v.y) < 150);
  for (const p of party) {
    if (p === G.gumbo) G.cancelGumboSic();
    p.inCar = true;
  }
  G.streetcarRide84 = { v, party, side: P.y < v.y ? -1 : 1,
    origin: { x: P.x, y: P.y }, exitRequested: false };
  G.hidePlayer = true;
  P.x = v.x; P.y = v.y; P.a = v.a; P.moving = false;
  sfx('door');
  G.toast(I.src === 'kb' ? G.keyLabel('act') + ' - Request a stop or get off while stopped.' : 'Tap STOP to request the next stop.');
}

function streetOccupied84(x, y, pad) {
  return G.vehicles.some(o => {
    const dx = x - o.x, dy = y - o.y;
    if (Math.hypot(dx, dy) > o.spec.L + o.spec.Wd + pad) return false;
    const c = Math.cos(o.a), s = Math.sin(o.a);
    if (Math.abs(dx*c + dy*s) < o.spec.L / 2 + pad &&
        Math.abs(dy*c - dx*s) < o.spec.Wd / 2 + pad) return true;
    const cc = vehCircles(o), n = cc.length - 1;
    for (let k = 0; k < n; k++)
      if (Math.hypot(x - cc[k][0], y - cc[k][1]) < cc[n] + pad) return true;
    return false;
  });
}

function streetExits84(r) {
  const v = r.v, pad = Math.max(6, P.r), gap = 2 * pad + 2, spots = [];
  for (const sign of [r.side, -r.side]) for (const col of [0, -1, 1, -2, 2]) {
    const x = v.x + col * gap;
    for (let row = 0; row <= Math.floor(r.party.length / 5); row++) {
      const y = v.y + sign * (v.spec.Wd / 2 + Math.max(11, pad + 2) + row * gap);
      if (x < 16 || y < 16 || x > W.WPX - 16 || y > W.HPX - 16) break;
      if (W.solidPx(x, y) || pushOut({ x, y }, pad) || streetOccupied84(x, y, pad)) break;
      // A post exactly under the first probe has zero separation.
      if (pushOut({ x: x + .03, y }, pad)) break;
      if (G.peds.some(p => p && !p.inCar && !p.gone && Math.hypot(p.x-x, p.y-y) < pad+6)) break;
      const road = W.roadLike(W.tileAt(Math.floor(x / T), Math.floor(y / T)));
      spots.push({ x, y, score: (road ? 100 : 0) + 10*row + Math.abs(col) });
    }
  }
  spots.sort((a,b) => a.score - b.score);
  if (spots.length && r.party.length) {
    const side = Math.sign(spots[0].y - v.y);
    spots.sort((a,b) => (side * (a.y-v.y) < 0) - (side * (b.y-v.y) < 0));
  }
  return spots;
}

function clearStreetcar84(spots) {
  const r = G.streetcarRide84;
  G.streetcarRide84 = null;
  if (r) {
    G.hidePlayer = false;
    r.party.forEach((p,i) => {
      const q = spots ? spots[i+1] : r.origin;
      p.inCar = false; p.x = q.x; p.y = q.y;
    });
  }
  if (!spots) streetLabel84('');
}
G.clearStreetcar84 = clearStreetcar84;

function leaveStreetcar84(r) {
  r.exitRequested = false;
  const spots = streetExits84(r);
  if (spots.length <= r.party.length) { G.toast("Can't get off here. Try another stop."); return; }
  const q = spots[0];
  P.x = q.x; P.y = q.y; P.a = q.y > r.v.y ? PI / 2 : -PI / 2;
  P.moving = false;
  clearStreetcar84(spots);
  sfx('door');
}

function rideInput84(dt) {
  const r = G.streetcarRide84, act = I.act;
  I.act = I.swap = I.radio = I.lights = false;
  exertion84(P, dt, false, 0);
  if (!act) return;
  if (streetStopped84(r.v)) { leaveStreetcar84(r); return; }
  r.exitRequested = !r.exitRequested;
  G.toast(r.exitRequested ? 'Next stop requested.' : 'Stop request canceled.');
}

function syncStreetcar84() {
  const r = G.streetcarRide84;
  if (!r) return;
  const v = r.v;
  P.x = v.x; P.y = v.y; P.a = v.a; P.moving = false;
  for (const p of r.party) { p.x = v.x; p.y = v.y; }
  if (r.exitRequested && v.wait > 0) leaveStreetcar84(r);
}

function stepPlayer(dt) {
  readMove(); if (P.cd > 0) P.cd -= dt; if (P.punchT > 0) P.punchT -= dt; if (P.inv > 0) P.inv -= dt; if (P.flash > 0) P.flash -= dt; if (P.missionProtect > 0) P.missionProtect -= dt;
  const ride84 = G.streetcarRide84;
  if (ride84 && (P.dead || P.car || ride84.v !== G.streetcar || ride84.v.dead ||
      ride84.v.ai !== 'rail' || !ride84.v.driver || !G.vehicles.includes(ride84.v))) {
    clearStreetcar84();
    I.act = false;
  }
  if (P.dead) return;
  if (!G.streetcarRide84 && I.act) {
    I.act = false;
    if (!(G.onAction && G.onAction())) {
      if (canBoardStreetcar84()) boardStreetcar84();
      else enterExit();
    }
  }
  if (G.streetcarRide84) { rideInput84(dt); return; }
  if (I.swap) { I.swap = false; swapWeapon(); }
  if (I.radio) { I.radio = false; if (P.car && window.AudioSys) {
    let st = AudioSys.nextStation(); if (st && st.id === 'neon' && G.era93 && G.era93()) st = Object.assign({}, st, { name: 'N-97 "Neon Nights" (Now 24hr Hits)', dj: 'Roxy Lamarque (syndicated)', genre: '1993 dance-pop' }); let lotLine = st && st.id === 'lot' && window.FLAVOR && FLAVOR.lotOutcomeLine && FLAVOR.lotOutcomeLine(); let djLine = st ? (lotLine || (window.FLAVOR && FLAVOR.radio[st.id] ? (function (a) { return window.VoiceSys && VoiceSys.pickLine ? VoiceSys.pickLine(st.id, a) : (function () { var v = window.VoiceSys && VoiceSys.has ? a.filter(function (t) { return VoiceSys.has('DJ_' + st.id, t); }) : []; return pick(v.length ? v : a); })(); })(FLAVOR.pick93('radio', st.id, FLAVOR.radio[st.id])) : '')) : '';
    // The caption used to show for a flat 5s regardless of the line's length, clipping
    // anything longer than that short; now sized (with a floor of 5s so short lines are
    // unaffected) off the clip's own recorded duration, or an estimate from its length when
    // unvoiced, the same way driving dialogue times its own auto-advance (main.js/ui.js).
    let djDur = st && djLine && window.VoiceSys && VoiceSys.duration ? VoiceSys.duration('DJ_' + st.id, djLine) : null;
    if (!(typeof djDur === 'number' && djDur > 0)) djDur = djLine ? 1.4 + djLine.length * .035 : 0;
    G.radioFx = st ? { st, t: Math.max(5, djDur + 1.2), line: djLine } : null; } }
  const v = P.car;
  if (v) {
    exertion84(P, dt, false, 0);
    const di = driveInput(v, dt); stepVehicle(v, dt, di.thr, di.steer, di.hb);
    P.x = v.x; P.y = v.y; P.a = v.a; const spd = Math.hypot(v.vx, v.vy); S.stats.dist += spd * dt;
    { const q84 = clamp(spd / v.spec.max, 0, 1), rev84 = di.thr > 0 && !v.fireT ? .18 * di.thr * clamp(1 - q84 / .27, 0, 1) : 0; try { AudioSys.engine(true, q84 + rev84, true); } catch (e) {} }   // the engine note lifts under throttle at low speed (pull-aways, pushing on a wall)
    if (v.skid && spd > 60) { v.skT = (v.skT || 0) - dt; if (v.skT <= 0) { v.skT = .28; sfx('skid', { vol: .35 }); } const skx = v.x - Math.cos(v.a) * 18, sky = v.y - Math.sin(v.a) * 18; if (W.tileAt(Math.floor(skx / T), Math.floor(sky / T)) === TT.GRASS) puff(skx, sky, '#7a6a3a', 2); else part(skx, sky, 'dust'); }
    if (I.fire) { if (S.cur !== 'fist' && S.wpn[S.cur] > 0) playerAttack(); else if (P.cd <= 0) { P.cd = .6; sfx('horn'); if (G.onHorn) G.onHorn(); cityHorn(P.x, P.y); } } else P._sicHeld = false;
    if (I.lights) { I.lights = false; if (v.type === 'cop' || v.type === 'fed') { v.siren = !v.siren; sfx(v.siren ? 'door' : 'door'); G.toast(v.siren ? 'Lights and siren on.' : 'Lights and siren off.', 1.6); } else G.toast("This car doesn't have a lightbar.", 1.4); }
    // v.siren here only drives the flashing lightbar render (render3d.js) and flags state for
    // stepHeat's single combined AudioSys.siren() call (core.js, above) to pick up — it used to
    // also call AudioSys.siren() directly right here, a second independent per-frame call racing
    // stepHeat's own, which is what caused the manual siren to flicker on/off against pursuit state.
  } else {
    const px84 = P.x, py84 = P.y;
    const m = Math.hypot(I.mx, I.my); P.moving = false; let mvx = 0, mvy = 0, sp = 0; const slow = surface(P.x, P.y) < .6 ? .6 : 1;
    if (I.src === 'kb') { P.a += I.mx * 3 * dt; if (I.my) { sp = (I.my < 0 ? pace84(P) : -35) * slow; mvx = Math.cos(P.a); mvy = Math.sin(P.a); } }
    else if (m > .1) { const wa = Math.atan2(I.my, I.mx) + (G.camYaw || 0) + PI / 2; sp = pace84(P) * Math.min(1, m) * slow; mvx = Math.cos(wa); mvy = Math.sin(wa); P.a += angd(wa, P.a) * Math.min(1, 12 * dt); }
    P.moving = sp !== 0;
    P.x += mvx * sp * dt;
    P.y += mvy * sp * dt;
    pushOut(P, P.r);
    for (const o of G.vehicles) { if (Math.abs(o.x - P.x) > 60 || Math.abs(o.y - P.y) > 60) continue; const cc = vehCircles(o), r = cc[cc.length - 1] + P.r - 2; for (let k = 0; k < cc.length - 1; k++) { const dx = P.x - cc[k][0], dy = P.y - cc[k][1], d = Math.hypot(dx, dy); if (d < r && d > .01) { P.x += dx / d * (r - d); P.y += dy / d * (r - d); } } }
    for (const d2 of G.vendors) { if (d2.prop84 && d2.prop84.broken) continue; const dx = P.x - d2.x, dy = P.y - d2.y, r = 13 + P.r, dist = Math.hypot(dx, dy); if (dist < r && dist > .01) { P.x += dx / dist * (r - dist); P.y += dy / dist * (r - dist); } }
    P.x = clamp(P.x, 16, W.WPX - 16); P.y = clamp(P.y, 16, W.HPX - 16);
    const dx84 = P.x - px84;
    const dy84 = P.y - py84;
    const projected84 = (dx84 * mvx + dy84 * mvy) * Math.sign(sp);
    const dist84 = projected84 > 0.0001 ? Math.min(Math.abs(sp) * dt, Math.hypot(dx84, dy84)) : 0;
    P.moving = dist84 > 0.0001;
    exertion84(P, dt, I.sprint84, dist84, sp < 0);
    if (I.fire) playerAttack(); else P._sicHeld = false;
  }
}

/* ---------------- the streetcar & the ferry ---------------- */
function initStreetcar() { clearStreetcar84(); const y = W.RAIL.y; const v = makeVehicle('streetcar', W.RAIL.x0 + 12 * T, y, 0, { ai: 'rail' }); v.rdir = 1; v.wait = 0; v.driver = true; G.streetcar = v; }

/* river traffic: ambient paddlewheelers and barges running the length of the river (upriver/downriver),
 * crosswise to the ferries. Purely decorative - no physics, no collision, no interaction hook. */
function initRiverCraft() {
  G.riverCraft.length = 0;
  const x0 = (44 + W.SHIFT) * T, x1 = (358 + W.SHIFT) * T;
  const mk = (kind, frac, dir, speed, laneOff) => { const id = 'rc' + G.riverCraft.length;
    const x = x0 + (x1 - x0) * frac;
    G.riverCraft.push({ id, kind, x, y: W.rc(x / T) * T + laneOff, a: dir > 0 ? 0 : PI, dir, speed, x0, x1 }); };
  mk('steamboat', .12, 1, 46, -22);
  mk('barge', .55, -1, 30, 18);
  mk('barge', .78, 1, 30, -18);
}
function stepRiverCraft(dt) {
  for (const r of G.riverCraft) {
    r.x += r.dir * r.speed * dt;
    if (r.x > r.x1) { r.x = r.x1; r.dir = -1; r.a = PI; }
    else if (r.x < r.x0) { r.x = r.x0; r.dir = 1; r.a = 0; }
  }
}
G.initRiverCraft = initRiverCraft;
function railAI(v, dt) {
  const x0 = W.RAIL.x0, x1 = W.RAIL.x1; if (v.wait > 0) { v.wait -= dt; v.vx = v.vy = 0; return; }
  let blocked = false; const fx = v.x + v.rdir * (v.spec.L / 2 + 26);
  if (!P.car && !G.streetcarRide84 && Math.abs(P.x - fx) < 26 && Math.abs(P.y - v.y) < 16) blocked = true;
  for (const o of G.vehicles) if (o !== v && Math.abs(o.x - fx) < 34 && Math.abs(o.y - v.y) < 22) blocked = true;
  v.railBlocked84 = blocked;
  if (blocked) { v.vx = v.vy = 0; v.bellT = (v.bellT || 0) - dt; if (v.bellT <= 0) { v.bellT = 2.5; sfxAt('streetcar', v.x, v.y, .8); } return; }
  v.vx = v.rdir * 62; v.vy = 0; v.x += v.vx * dt; v.y = W.RAIL.y; v.a = v.rdir > 0 ? 0 : PI;
  v.stopT = (v.stopT || 9) - dt; if (v.stopT <= 0) { v.stopT = rand(10, 16); v.wait = 4; v.vx = v.vy = 0; sfxAt('streetcar', v.x, v.y, .7); }
  if ((v.rdir > 0 && v.x > x1) || (v.rdir < 0 && v.x < x0)) { v.rdir *= -1; v.wait = 5; v.vx = v.vy = 0; }
}
G.ferry = null; let ferryArmed = true;
// the two river crossings: [East Bank landing, West Bank landing]. Both behave the same; G.ferry.r is the route index.
const FERRY_ROUTES = [['ferryE', 'ferryW'], ['ferryJackson', 'ferryGretna']];
function stepFerry(dt) {
  const L = W.LOC; if (G.ferry) { const f = G.ferry; f.t += dt; if (f.t > 1.1 && !f.moved) { f.moved = true; const R = FERRY_ROUTES[f.r || 0], LE = L[R[0]], LW = L[R[1]], to = f.to === 'W' ? { x: LW.x, y: LW.y + 64 * T / 32, a: PI / 2 } : { x: LE.x, y: LE.y - 70 * T / 32, a: -PI / 2 };
      if (P.car) { P.car.x = to.x; P.car.y = to.y; P.car.a = to.a; P.car.vx = P.car.vy = 0; } P.x = to.x; P.y = to.y; P.a = to.a; G.cam.x = P.x; G.cam.y = P.y; S.time = (S.time + .4) % 24; for (const p of G.peds) if (p.st === 'follow' && !p.inCar) { if (p === G.gumbo) G.cancelGumboSic(); p.x = P.x + 14; p.y = P.y; } if (G.onFerry) G.onFerry(f.to, f.r || 0); }
    if (f.t > 2.6) { G.ferry = null; ferryArmed = false; } return; }
  let near = Infinity, r = 0, to = 'W';
  for (let k = 0; k < FERRY_ROUTES.length; k++) { const LE = L[FERRY_ROUTES[k][0]], LW = L[FERRY_ROUTES[k][1]]; if (!LE || !LW) continue; const dE = Math.hypot(P.x - LE.x, P.y - LE.y), dW = Math.hypot(P.x - LW.x, P.y - LW.y), d = Math.min(dE, dW); if (d < near) { near = d; r = k; to = dE < dW ? 'W' : 'E'; } }
  if (near > 80 * T / 32) ferryArmed = true;
  else if (r === 0 && to === 'W' && G.M?.cur?.step?.decoyLanding) ferryArmed = false;
  if (ferryArmed && near < 34 && !S.noFerry) { if (heatLevel() >= 3) { G.toast('The ferry won\'t board anybody this hot.'); return; } const spd = P.car ? Math.hypot(P.car.vx, P.car.vy) : 0; if (spd > 160) return; G.ferry = { t: 0, to, r }; sfx('shiphorn'); }
}

/* ---------------- world step ---------------- */
function step(dt, finalStep) {
  S.time = S.timeLock != null ? S.timeLock : (S.time + dt / 42) % 24;
  if (G.ferry) { clearStreetcar84(); stepFerry(dt); stepParts(dt); stepRiverCraft(dt); return; }
  stepPlayer(dt);
  fieldT -= dt; if (fieldT <= 0) { fieldT = .45; computeField(); }
  const act = []; const R = Math.max(G.cam.vw, G.cam.vh) / 2 + 520;
  for (const v of G.vehicles) { v.sleep = Math.abs(v.x - P.x) > R || Math.abs(v.y - P.y) > R; if (v.sleep && v.ai !== 'route' && v.ai !== 'rail' && !v.mission) continue; if (v.sleep && v.ai === 'parked' && !v.mustEscape) continue; act.push(v);
    if (v === P.car) continue;
    if (v.ai === 'traffic' && v.driver) trafficTick(v, dt); else if (v.ai === 'cop' && v.driver) copCarAI(v, dt); else if (v.ai === 'route' && v.driver) routeAI(v, dt); else if (v.ai === 'chase' && v.driver) chaseAI(v, dt, P.car || P, true); else if (v.ai === 'rail') railAI(v, dt); else { if (Math.abs(v.vx) + Math.abs(v.vy) > .5 || v.fireT || v.hp < v.spec.hp * .38) stepVehicle(v, dt, 0, 0, true); } }
  collideVehicles(act);
  syncStreetcar84();
  for (const v of act) vehicleVsPeds(v);
  stepPeds(dt); stepHeat(dt, finalStep); stepPickups(dt); stepParts(dt); if (!G.streetcarRide84) stepFerry(dt); populate(dt); stepRiverCraft(dt);
  const rideUI84 = G.streetcarRide84;
  streetLabel84(rideUI84 ? (streetStopped84(rideUI84.v) ? 'EXIT' : rideUI84.exitRequested ? 'CANCEL' : 'STOP')
    : canBoardStreetcar84() ? 'RIDE' : '');
  if (S.parade) { G.beadT = (G.beadT || 0) - dt; if (G.beadT <= 0) { G.beadT = .15; for (const v of G.vehicles) if (v.type === 'float' && G.onScreen(v.x, v.y, 40)) part(v.x + rand(-30, 30), v.y + rand(-10, 10), 'bead', rand(-70, 70), rand(-90, -20)); } }
  // vendors: a po-boy for two dollars
  if (!P.car && !G.streetcarRide84 && P.hp < 100) for (const d of G.vendors) if (Math.hypot(d.x - P.x, d.y - P.y) < 26 * T / 32 && S.money >= 2) { S.money -= 2; P.hp = Math.min(100, P.hp + 40); sfx('pickup'); G.toast('Hot sausage po-boy, $2. Worth every nickel.'); }
}
G.step = step; G.initStreetcar = initStreetcar; G.computeField = computeField; G.pedPick = pedPick;
})();
