/* LAGNIAPPE — render.js : camera, world drawing, HUD, radar. */
(function () {
'use strict';
const G = window.G, W = G.W, T = W.T, S = G.S, P = G.player, U = G.util;
const PI = Math.PI, TAU = PI * 2;
let cv, ctx, dpr = 1, cw = 0, ch = 0, mini = null;
const R = G.R = { markers: [], blips: [], objective: '', timer: null, target: null, district: { name: '', t: 0, id: -1 }, meter: null };
const FONT = 'Cambria,"Times New Roman","Liberation Serif",serif', DISP = 'Georgia,Cambria,"Times New Roman",serif', SCRIPT = 'Georgia,Cambria,"Times New Roman",serif';
G.signFont = FONT;

function resize() { dpr = Math.min(2, window.devicePixelRatio || 1); cw = cv.clientWidth || window.innerWidth; ch = cv.clientHeight || window.innerHeight; cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
G.initRender = function (canvas) { cv = canvas; ctx = cv.getContext('2d'); resize(); addEventListener('resize', resize); if (window.ResizeObserver) new ResizeObserver(resize).observe(cv); mini = W.buildMinimap(); G.miniCanvas = mini; };

function fleur(c, x, y, s, fill) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = fill; c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1 / s; c.beginPath(); c.moveTo(0, -10); c.bezierCurveTo(4, -5, 4, 2, 0, 6); c.bezierCurveTo(-4, 2, -4, -5, 0, -10); c.fill(); c.stroke();
  for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * 1.5, 4); c.bezierCurveTo(k * 4, -4, k * 10, -6, k * 9, 0); c.bezierCurveTo(k * 8.5, 3, k * 6, 3, k * 6, 1); c.bezierCurveTo(k * 5, 3, k * 4, 5, k * 1.5, 6); c.fill(); c.stroke(); }
  c.fillRect(-5, 5.5, 10, 2.2); c.beginPath(); c.moveTo(-3, 8); c.lineTo(0, 12); c.lineTo(3, 8); c.fill(); c.stroke(); c.restore(); }
G.fleur = fleur;

function darkness() { const h = S.time; if (h >= 7 && h <= 17.5) return 0; if (h > 17.5 && h < 20) return (h - 17.5) / 2.5 * .56; if (h >= 20 || h < 5) return .56; return (7 - h) / 2 * .56; }
G.darkness = darkness;

// world-space line-of-sight check for HUD labels pinned over peds/markers: walks the
// camera-to-target line in tile steps and bails if a building/tomb wall is in the way, so a
// label doesn't draw in front of the camera when its target is actually behind a wall.
function labelLOS(x1, y1) { const cam = G.cam3; if (!cam) return true; const x0 = cam.px, y0 = cam.pz, d = Math.hypot(x1 - x0, y1 - y0); if (d < 1) return true; const n = Math.ceil(d / T);
  for (let i = 1; i < n; i++) { const f = i / n, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f, tt = W.tileAt(Math.floor(x / T), Math.floor(y / T)); if (tt === W.TT.BLD || tt === W.TT.TOMB) return false; } return true; }

function wrap(c, text, maxW) { const words = String(text).split(' '), out = []; let line = ''; for (const w of words) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }

/* NOLA street-sign styling pass by GPT-6.3 Astra: shared plate panel used by labels, callouts, objective and toast text.
   Plain rectangular sign-plate shape (no speech-bubble pointer/tail) with a thin ornate double-line border, matching the in-world street signs. */
G.signPanel = function (c, x, y, w, h, r, face) {
  const inset = h <= 18 ? .75 : 1.5;
  const inset2 = inset + (h <= 18 ? 2 : 3);
  c.save();
  c.fillStyle = '#000';
  W.rr(c, x, y, w, h, r);
  c.fill();
  c.lineWidth = 1;
  c.strokeStyle = '#fff';
  W.rr(c, x + inset, y + inset, w - inset * 2, h - inset * 2, Math.max(0, r - inset));
  c.stroke();
  if (w - inset2 * 2 > 4 && h - inset2 * 2 > 4) {
    c.lineWidth = .75;
    c.strokeStyle = face === 'danger' ? '#e0392f' : '#e0a83a';
    W.rr(c, x + inset2, y + inset2, w - inset2 * 2, h - inset2 * 2, Math.max(0, r - inset2));
    c.stroke();
  }
  c.restore();
};

/* ------------- HUD ------------- */
let conf = null;
const reputation = { name: 'reputation', x: 10, y: 10, w: 144, h: 60 };
function drawHUD(t, dt) {
  const c = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.textBaseline = 'alphabetic';
  // hurt flash & low health vignette
  if (P.flash > 0 || P.hp < 30) { const a = Math.max(P.flash > 0 ? .3 : 0, P.hp < 30 ? .16 + .08 * Math.sin(t * 6) : 0); const g = c.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * .3, cw / 2, ch / 2, Math.max(cw, ch) * .7); g.addColorStop(0, 'rgba(160,0,0,0)'); g.addColorStop(1, 'rgba(160,0,0,' + a + ')'); c.fillStyle = g; c.fillRect(0, 0, cw, ch); }
  if (S.parade) { if (!conf) { conf = []; for (let i = 0; i < 40; i++) conf.push({ x: Math.random(), y: Math.random(), s: U.rand(.03, .09), c: ['#a45fe0', '#3fc070', '#f2c230'][i % 3], p: Math.random() * 6 }); } for (const k of conf) { k.y += k.s * dt; if (k.y > 1) k.y = 0; c.fillStyle = k.c; c.fillRect(k.x * cw + Math.sin(t * 2 + k.p) * 12, k.y * ch, 4, 6); } }
  if (G.state !== 'play') return;
  // labels and speech pinned to things in the world (ui.js's label layout pass, UI.floatLabels, takes these over when present)
  const ownLabels = !(G.UI && G.UI.floatLabels);
  c.textAlign = 'center';
  if (ownLabels) {
  for (const m of R.markers) { if (!m.label && !m.glyph) continue; const d = Math.hypot(m.x - P.x, m.y - P.y); if (d > 520) continue; const q = G.project(m.x, m.y, 34); if (!q.vis || !labelLOS(m.x, m.y)) continue; const txt = m.label || ({ E: "EARL'S PAINT & BODY", P: 'PAWN', H: 'HOME', F: 'FERRY' }[m.glyph] || m.glyph); c.font = '700 12px ' + FONT; const w = c.measureText(txt).width + 12; G.signPanel(c, q.x - w / 2, q.y - 9, w, 18, 5, 'blade'); c.fillStyle = '#fff'; c.fillText(txt, q.x, q.y + 4.5); }
  for (const p of G.peds) { if (!p.label || p.st === 'dead' || p.inCar) continue; if (Math.hypot(p.x - P.x, p.y - P.y) > 420) continue; const q = G.project(p.x, p.y, 34); if (!q.vis || !labelLOS(p.x, p.y)) continue; c.font = '700 11px ' + FONT; const w = c.measureText(p.label).width + 8; G.signPanel(c, q.x - w / 2, q.y - 8, w, 15, 4, p.hostile || p.kind === 'goon' ? 'danger' : 'blade'); c.fillStyle = '#fff'; c.fillText(p.label, q.x, q.y + 3.5); }
  for (const v of G.vehicles) { if (!v.tag || !v.mission || v.dead || v === P.car) continue; if (Math.hypot(v.x - P.x, v.y - P.y) > 600) continue; const q = G.project(v.x, v.y, 38); if (!q.vis) continue; c.font = '700 11px ' + FONT; const w = c.measureText(v.tag).width + 8; G.signPanel(c, q.x - w / 2, q.y - 8, w, 15, 4, 'blade'); c.fillStyle = '#fff'; c.fillText(v.tag, q.x, q.y + 3.5); }
  // v2: speech text bubbles no longer rendered now that ambient dialogue is voiced (G.bubbles data itself is left untouched — voice.js's barks() still reads it for audio triggering).
  }
  const pad = 10, sm = Math.min(cw, ch) < 520, short = ch < 480;
  const layout = G.UI.hudLayout84(cw, ch), padB = layout.personal.y;
  // uis84 folds in an automatic width-based factor (see G.UI.uiScale84 in ui.js) on top of the manual UI Scale
  // setting, so the HUD stays legible on a narrow phone screen even if the player never touches that setting.
  // ui.js layout() uses the same combined factor for the "stats"/clock/street/etc. boxes, so the two stay in sync.
  const uis84 = G.UI.uiScale84();
  // money / health / stamina / heat — every offset and box size in this cluster is multiplied by the UI scale (uis84), not just the fonts; ui.js layout() sizes the "stats" rect to match.
  const hy84 = v => padB + v * uis84;
  const cb84 = G.DRIVE && G.DRIVE.cb === 'on';
  const hw = (sm ? 104 : 130) * uis84;
  const wpn84 = G.WEAPON[S.cur], wTxt = wpn84.name.toUpperCase() + (S.cur === 'fist' || S.cur === 'sicem' ? '' : '  ' + S.wpn[S.cur]);
  c.textAlign = 'left'; c.font = '600 ' + 14 * uis84 + 'px ' + FONT; const wTxtW84 = c.measureText(wTxt).width;
  c.font = '700 ' + (sm ? 21 : 25) * uis84 + 'px ' + DISP; const mt = '$' + Math.floor(S.money).toLocaleString('en-US');
  // soft dark plate so the cluster stays readable over bright pavement or a white car
  c.fillStyle = 'rgba(8,5,12,.36)'; W.rr(c, pad - 6, hy84(-2), Math.max(c.measureText(mt).width, wTxtW84, hw + (cb84 ? 44 * uis84 : 0), (cb84 ? 172 : 105) * uis84) + 14, 120 * uis84, 8); c.fill();
  c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(mt, pad + 1.5, hy84(22.5)); c.fillStyle = '#f2d59b'; c.fillText(mt, pad, hy84(21));
  if (G.moneyFx && G.moneyFx.t > 0) { G.moneyFx.t -= dt; c.globalAlpha = Math.min(1, G.moneyFx.t); c.font = '700 ' + 15 * uis84 + 'px ' + FONT; c.fillStyle = G.moneyFx.n >= 0 ? '#8fe08f' : '#ff8a7a'; c.fillText((G.moneyFx.n >= 0 ? '+$' : '-$') + Math.abs(G.moneyFx.n).toLocaleString('en-US'), pad + c.measureText(mt).width + (sm ? 46 : 60), hy84(20)); c.globalAlpha = 1; }
  c.fillStyle = 'rgba(0,0,0,.5)'; W.rr(c, pad, hy84(29), hw, 9 * uis84, 4 * uis84); c.fill(); c.fillStyle = P.hp > 30 ? '#e0524a' : (Math.sin(t * 10) > 0 ? '#ff7a6a' : '#b03028'); const vest84 = G.armor84();
  const hpH84 = (vest84.cap ? 3.5 : 6) * uis84, hin84 = 1.5 * uis84;
  W.rr(c, pad + hin84, hy84(30.5), Math.max(3, (hw - 2 * hin84) * P.hp / 100), hpH84, hpH84 / 2); c.fill();
  if (cb84) { c.font = '700 ' + 9 * uis84 + 'px ' + FONT; c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText('HP ' + Math.ceil(P.hp), pad + hw + 5, hy84(37)); }
  if (vest84.cap) {
    c.save();
    c.fillStyle = '#183748';
    c.fillRect(pad + hin84, hy84(35), hw - 2 * hin84, 2 * uis84);
    if (vest84.left > 0) {
      c.fillStyle = '#67c9ff';
      c.fillRect(pad + hin84, hy84(35), (hw - 2 * hin84) * vest84.left / vest84.cap, 2 * uis84);
    }
    c.restore();
  }
  const runner84 = G.player;
  if (G.state === 'play' && runner84 && !runner84.car && !runner84.dead && Number.isFinite(runner84.stamina)) {
    const energy84 = Math.max(0, Math.min(100, runner84.stamina));
    const color84 = runner84.exhausted ? '#ff805e' : '#ebbf61';
    const label84 = (runner84.exhausted ? 'WINDED ' : 'STAMINA ') + Math.floor(energy84) + '%';
    c.font = '600 ' + 14 * uis84 + 'px ' + FONT;
    c.fillStyle = 'rgba(0,0,0,.75)'; c.fillText(label84, pad + 1, hy84(54));
    c.fillStyle = color84; c.fillText(label84, pad, hy84(53));
    c.fillStyle = 'rgba(0,0,0,.5)'; W.rr(c, pad, hy84(58), hw, 9 * uis84, 4 * uis84); c.fill();
    const fill84 = (hw - 2 * hin84) * energy84 / 100;
    if (fill84 > 0) { c.fillStyle = color84; W.rr(c, pad + hin84, hy84(59.5), fill84, 6 * uis84, Math.min(3 * uis84, fill84 / 2)); c.fill(); }
  }
  const lvl = G.heatLevel(); for (let i = 0; i < 5; i++) { const on = i < lvl, blink = on && S.heatT < 5 && Math.sin(t * 9) > 0; fleur(c, pad + (10 + i * 21) * uis84, hy84(85), .82 * uis84, on ? (blink ? '#fff' : '#f2d59b') : 'rgba(255,255,255,.18)'); }
  if (cb84) { c.font = '700 ' + 12 * uis84 + 'px ' + FONT; c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText('HEAT ' + lvl + '/5', pad + (10 + 5 * 21 + 4) * uis84, hy84(89)); }
  c.font = '600 ' + 14 * uis84 + 'px ' + FONT; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillText(wTxt, pad + 1, hy84(112)); c.fillStyle = '#fffbed'; c.fillText(wTxt, pad, hy84(111));
  // radar
  const rr0 = sm ? 70 : 100, rx = cw - pad - rr0, ry = pad + rr0, span = 46;
  c.save(); c.beginPath(); c.arc(rx, ry, rr0, 0, TAU); c.clip(); c.fillStyle = '#103b35'; c.fillRect(rx - rr0, ry - rr0, rr0 * 2, rr0 * 2);
  const k = rr0 * 2 / (span * 2), rot = -(G.camYaw || 0) - PI / 2, cr = Math.cos(rot), sr = Math.sin(rot); c.save(); c.translate(rx, ry); c.rotate(rot); c.imageSmoothingEnabled = false; const big = span * 1.45; c.drawImage(mini, P.x / T * 2 - big, P.y / T * 2 - big, big * 2, big * 2, -big * k, -big * k, big * 2 * k, big * 2 * k); c.imageSmoothingEnabled = true; c.restore();
  const blip = (x, y, col, shape, lab) => { const ex = (x - P.x) / T * 2 * k, ey = (y - P.y) / T * 2 * k; let dx = ex * cr - ey * sr, dy = ex * sr + ey * cr; const d = Math.hypot(dx, dy), lim = rr0 - 6; if (d > lim) { dx = dx / d * lim; dy = dy / d * lim; } c.fillStyle = col; c.strokeStyle = '#000'; c.lineWidth = 1; c.beginPath(); if (shape === 'sq') c.rect(rx + dx - 3.5, ry + dy - 3.5, 7, 7); else if (shape === 'tri') { c.moveTo(rx + dx, ry + dy - 5.5); c.lineTo(rx + dx + 5, ry + dy + 4); c.lineTo(rx + dx - 5, ry + dy + 4); c.closePath(); } else c.arc(rx + dx, ry + dy, shape === 'big' ? 5.5 : 3.2, 0, TAU); c.fill(); c.stroke(); if (lab) { c.fillStyle = '#102f43'; c.font = '700 8px ' + FONT; c.textAlign = 'center'; c.fillText(lab, rx + dx, ry + dy + 3); } };
  for (const b of R.blips) { if (b.near && Math.hypot(b.x - P.x, b.y - P.y) > span * T * .47) continue; blip(b.x, b.y, b.col || '#f2d59b', b.shape || 'big', b.lab); }
  for (const v of G.vehicles) if ((v.type === 'cop' || v.type === 'fed') && v.ai === 'cop' && Math.hypot(v.x - P.x, v.y - P.y) < span * T * .6) blip(v.x, v.y, (t * 4 | 0) % 2 ? '#ff4a4a' : '#4a8aff', cb84 ? 'tri' : 'sm', cb84 ? 'C' : null);
  if (R.target) blip(R.target.x, R.target.y, '#ee896c', 'big', cb84 ? '\u2605' : null);
  c.restore(); c.strokeStyle = '#f2d59b'; c.lineWidth = 2; c.beginPath(); c.arc(rx, ry, rr0, 0, TAU); c.stroke();
  c.save(); c.translate(rx, ry); c.rotate(P.a + PI / 2 + rot); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 1; c.beginPath(); const arrowScale = rr0 / (sm ? 43 : 54); c.moveTo(0, -6 * arrowScale); c.lineTo(4.5 * arrowScale, 5 * arrowScale); c.lineTo(0, 2.5 * arrowScale); c.lineTo(-4.5 * arrowScale, 5 * arrowScale); c.closePath(); c.fill(); c.stroke(); c.restore();
  // clock under radar
  const hh = Math.floor(S.time), mm = Math.floor((S.time % 1) * 60), clockTxt = (hh % 12 || 12) + ':' + (mm < 10 ? '0' : '') + mm + (hh < 12 ? ' AM' : ' PM'); c.font = '600 ' + 16 * uis84 + 'px ' + FONT; c.textAlign = 'center'; c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(clockTxt, rx + 1, ry + rr0 + 5 + 15 * uis84); c.fillStyle = '#fffbed'; c.fillText(clockTxt, rx, ry + rr0 + 4 + 15 * uis84);
  { R.stT = (R.stT || 0) - dt; if (R.stT <= 0) { R.stT = .4; R.street = W.streetAt(P.x, P.y); } if (R.street) { c.font = '600 ' + 16 * uis84 + 'px ' + FONT; c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(R.street, rx + 1, ry + rr0 + 40); c.fillStyle = '#b9e3cd'; c.fillText(R.street, rx, ry + rr0 + 39); } }
  // Leave the radar column and objective bands clear. Register the panel with the floating label pass.
  const showRep = G.era93 && G.era93() && S.mi < G.MISSIONS.length && S.flags && Number.isFinite(S.flags.crewTrust) && Number.isFinite(S.flags.tfConfidence);
  const repIndex = layout.fixed.indexOf(reputation);
  if (!showRep && repIndex >= 0) layout.fixed.splice(repIndex, 1);
  if (showRep) {
    if (repIndex < 0) layout.fixed.push(reputation);
    // On narrow phones sit below pause, or fit beside it if the car controls push stats up.
    const b = reputation, leftRoom = layout.touch ? cw / 2 - 25 - b.x - 6 : 144;
    b.y = leftRoom < 144 && padB >= 132 ? 60 : 10;
    b.w = b.y === 60 ? 144 : Math.min(144, leftRoom);
    const mx84 = b.x + 6, mw84 = b.w - 12, rh84 = 26; let my84 = b.y + 16;
    c.fillStyle = 'rgba(8,5,12,.78)'; W.rr(c, b.x, b.y, b.w, b.h, 8); c.fill();
    c.font = '700 ' + U.clamp(11 * uis84, 12, 14) + 'px ' + FONT;
    for (const [lab84, raw84, col84] of [['CREW TRUST', S.flags.crewTrust, '#f2d59b'], ['TASK FORCE', S.flags.tfConfidence, '#6fe0d0']]) {
      const n84 = U.clamp(Math.round(raw84), 0, 100), low84 = n84 < 25, num84 = n84 + (cb84 && low84 ? ' LOW' : '');
      const labelWidth = mw84 - c.measureText(num84).width - 5;
      c.textAlign = 'left'; c.fillStyle = cb84 ? '#fff' : '#b9e3cd'; c.fillText(lab84, mx84, my84, labelWidth);
      c.textAlign = 'right'; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillText(num84, mx84 + mw84 + 1, my84 + 1); c.fillStyle = low84 && !cb84 ? '#ff8a7a' : '#fffbed'; c.fillText(num84, mx84 + mw84, my84);
      c.fillStyle = 'rgba(0,0,0,.5)'; W.rr(c, mx84, my84 + 3, mw84, 6, 3); c.fill();
      if (n84 > 0) { c.fillStyle = low84 && !cb84 ? '#ff8a7a' : col84; W.rr(c, mx84 + 1, my84 + 4, Math.max(3, (mw84 - 2) * n84 / 100), 4, 2); c.fill(); }
      c.fillStyle = '#fffbed'; c.fillRect(mx84 + 1 + (mw84 - 2) * .25 - .5, my84 + 2, 1, 8);
      my84 += rh84;
    }
    c.textAlign = 'center';
  }
  // objective
  let oy = pad + (sm ? 100 : 104);
  if (R.objective) { c.font = '600 ' + (sm ? 20 : 22) * uis84 + 'px ' + FONT; c.textAlign = 'center'; const lines = wrap(c, R.objective, Math.min(cw - 30, 520)); const bw = Math.max(...lines.map(l => c.measureText(l).width)) + 22, bh = lines.length * 19 + 9; G.signPanel(c, cw / 2 - bw / 2, oy, bw, bh, 8, 'blade'); c.fillStyle = '#fff'; lines.forEach((l, i) => c.fillText(l, cw / 2, oy + 19 + i * 19)); oy += bh + 6; }
  if (R.timer != null) { const s = Math.max(0, R.timer), txt = Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + Math.floor(s % 60); c.font = '700 ' + 26 * uis84 + 'px ' + DISP; c.textAlign = 'center'; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillText(txt, cw / 2 + 1.5, oy + 27.5); c.fillStyle = s < 10 ? ((t * 4 | 0) % 2 ? '#ff6a5a' : '#fff') : '#f2d59b'; c.fillText(txt, cw / 2, oy + 26); oy += 34; }
  if (R.meter) { const mw = Math.min(200, cw * .5); c.fillStyle = 'rgba(0,0,0,.55)'; W.rr(c, cw / 2 - mw / 2, oy, mw, 12, 6); c.fill(); c.fillStyle = R.meter.col || '#ee896c'; W.rr(c, cw / 2 - mw / 2 + 2, oy + 2, Math.max(4, (mw - 4) * U.clamp(R.meter.v, 0, 1)), 8, 4); c.fill(); c.font = '700 ' + 16 * uis84 + 'px ' + FONT; c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(R.meter.label, cw / 2, oy + 24); oy += 30; }
  // district name
  const zid = W.districtAt(P.x, P.y); if (zid && zid !== R.district.id && zid < 26) { R.district.id = zid; R.district.name = W.DN[zid]; R.district.t = 3.6; }
  if (R.district.t > 0 && (R.objective || short)) R.district.t -= dt;
  else if (R.district.t > 0) { R.district.t -= dt; c.globalAlpha = Math.min(1, R.district.t, (3.6 - R.district.t) * 3); c.font = 'italic 700 ' + (sm ? 30 : 38) + 'px ' + SCRIPT; c.textAlign = 'center'; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillText(R.district.name, cw / 2 + 2, ch * .3 + 2); c.fillStyle = '#fffbed'; c.fillText(R.district.name, cw / 2, ch * .3); c.globalAlpha = 1; }
  // target arrow at screen edge
  const tg = ownLabels && R.target; if (tg) { const dm = Math.hypot(tg.x - P.x, tg.y - P.y), q = G.project(tg.x, tg.y, 30); const yd = Math.round(dm / 32 * 3);
    if (q.vis && dm < 900) { c.font = '700 12px ' + FONT; c.textAlign = 'center'; c.fillStyle = '#ee896c'; c.beginPath(); c.moveTo(q.x, q.y - 4); c.lineTo(q.x - 8, q.y - 18); c.lineTo(q.x + 8, q.y - 18); c.closePath(); c.fill(); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillText(yd + ' yd', q.x + 1, q.y - 21); c.fillStyle = '#fff'; c.fillText(yd + ' yd', q.x, q.y - 22); }
    else { const rel = Math.atan2(tg.y - P.y, tg.x - P.x) - (G.camYaw || 0), a = rel - PI / 2, rad = Math.min(cw, ch) * .33, ax = cw / 2 + Math.cos(a) * rad, ay = ch * .46 + Math.sin(a) * rad * .8; c.save(); c.translate(ax, ay); c.rotate(a); c.fillStyle = '#ee896c'; c.strokeStyle = '#092b25'; c.lineWidth = 2; c.beginPath(); c.moveTo(15, 0); c.lineTo(-9, -10); c.lineTo(-3, 0); c.lineTo(-9, 10); c.closePath(); c.fill(); c.stroke(); c.restore(); c.font = '700 12px ' + FONT; c.textAlign = 'center'; const ex = cw / 2 + Math.cos(a) * (rad - 24), ey = ch * .46 + Math.sin(a) * (rad - 24) * .8 + 4; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillText(yd + ' yd', ex + 1, ey + 1); c.fillStyle = '#fff'; c.fillText(yd + ' yd', ex, ey); } }
  // toasts
  let ty = short ? ch - 16 : ch - (sm ? 196 : 120); const tcx = short ? cw * .36 : cw / 2; c.font = '600 19px ' + FONT; c.textAlign = 'center';
  for (let i = G.toasts.length - 1; i >= 0; i--) { const o = G.toasts[i]; c.globalAlpha = Math.min(1, o.t * 2); const lines = wrap(c, o.text, Math.min(short ? cw * .5 : cw - 40, 420)); const w2 = Math.max(...lines.map(l => c.measureText(l).width)) + 18, h2 = lines.length * 23 + 7; G.signPanel(c, tcx - w2 / 2, ty - h2, w2, h2, 7, 'tile'); c.fillStyle = '#fff'; lines.forEach((l, j) => c.fillText(l, tcx, ty - h2 + 23 + j * 23)); ty -= h2 + 5; c.globalAlpha = 1; }
  // radio banner
  if (G.radioFx && G.radioFx.t > 0) { G.radioFx.t -= dt; const st = G.radioFx.st; c.globalAlpha = Math.min(1, G.radioFx.t); const name = st ? (String(st.name).match(/"(.+)"/) || [0, st.name])[1] : 'Radio off'; c.textAlign = 'center'; c.font = 'italic 700 24px ' + SCRIPT; const yb = ch * .2; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillText(name, cw / 2 + 1.5, yb + 1.5); c.fillStyle = '#f2d59b'; c.fillText(name, cw / 2, yb); if (st) { c.font = '600 12px ' + FONT; c.fillStyle = '#b9e3cd'; c.fillText((st.freq + ' \u00b7 ' + st.dj).toUpperCase(), cw / 2, yb + 17); if (G.radioFx.line) { c.font = 'italic 500 13px ' + FONT; c.fillStyle = '#fff'; wrap(c, '\u201c' + G.radioFx.line + '\u201d', Math.min(cw - 40, 420)).forEach((l, i) => c.fillText(l, cw / 2, yb + 35 + i * 15)); } } c.globalAlpha = 1; }
  if (G.carFx && G.carFx.t > 0 && G.carFx.name) { G.carFx.t -= dt; c.globalAlpha = Math.min(1, G.carFx.t); c.textAlign = 'right'; c.font = 'italic 700 26px ' + SCRIPT; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillText(G.carFx.name, cw - 15, ch - (sm ? 214 : 58) + 1.5); c.fillStyle = '#b9e3cd'; c.fillText(G.carFx.name, cw - 16, ch - (sm ? 214 : 58)); c.globalAlpha = 1; }
  // joystick
  const j = G.input.joy; if (j && G.state === 'play') { const r0 = cv.getBoundingClientRect(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(j.ox - r0.left, j.oy - r0.top, 50, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,217,90,.55)'; c.beginPath(); c.arc(j.x - r0.left, j.y - r0.top, 22, 0, TAU); c.fill(); }
  // ferry fade
  if (G.ferry) { const f = G.ferry, a = f.t < 1.1 ? f.t / 1.1 : Math.max(0, 1 - (f.t - 1.5) / 1.1); c.fillStyle = 'rgba(8,14,22,' + Math.min(1, a) + ')'; c.fillRect(0, 0, cw, ch); if (a > .6) { c.textAlign = 'center'; c.font = '700 34px ' + SCRIPT; c.fillStyle = '#fffbed'; const N = W.NAMES, r2 = f.r === 1; c.fillText(r2 ? N.ferry2 : N.ferry, cw / 2, ch / 2 - 6); c.font = '600 13px ' + FONT; c.fillStyle = '#b9e3cd'; c.fillText(f.to === 'W' ? (r2 ? N.ferry2ToW : N.ferryToW) + ' \u00b7 FARE: FREE, LIKE IT OUGHTA BE' : (r2 ? N.ferry2ToE : N.ferryToE) + ' \u00b7 MIND THE WAKE', cw / 2, ch / 2 + 18); } }
}
G.draw = function (t, dt) { G.draw3D(t, dt); drawHUD(t, dt); };
G.wrapText = wrap;
/* full city map for the pause screen */
G.drawBigMap = function (canvas) {
  const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height; c.imageSmoothingEnabled = false; c.fillStyle = '#0c211e'; c.fillRect(0, 0, w, h);
  const k = Math.min(w / (W.MW * 2), h / (W.MH * 2)), ox = (w - W.MW * 2 * k) / 2, oy = (h - W.MH * 2 * k) / 2; c.drawImage(mini, ox, oy, W.MW * 2 * k, W.MH * 2 * k);
  const px = x => ox + x / T * 2 * k, py = y => oy + y / T * 2 * k; c.imageSmoothingEnabled = true; c.textAlign = 'center';
  const lab = (tx, ty, s, col, f) => { c.font = (f || '600 ' + Math.max(14, 13 * k) + 'px ' + FONT); c.fillStyle = 'rgba(0,0,0,.65)'; c.fillText(s, px(tx * T) + 1, py(ty * T) + 1); c.fillStyle = col || '#fff'; c.fillText(s, px(tx * T), py(ty * T)); };
  for (const L of W.MAPLABELS) lab(L[0], L[1], L[2], L[3]);
  c.textAlign = 'left'; c.font = '700 ' + Math.max(18, 30 * k) + 'px ' + DISP; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillText(W.CITY, ox + 11, oy + h - 2 * oy - 25); c.fillStyle = '#f2d59b'; c.fillText(W.CITY, ox + 10, oy + h - 2 * oy - 26); c.font = '600 ' + Math.max(14, 12 * k) + 'px ' + FONT; c.fillStyle = 'rgba(255,255,255,.7)'; c.fillText('LOUISIANA \u00b7 1984 \u00b7 ' + W.CREDIT, ox + 11, oy + h - 2 * oy - 10); c.textAlign = 'center';
  for (const b of R.blips) { c.fillStyle = b.col || '#f2d59b'; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.arc(px(b.x), py(b.y), 6, 0, TAU); c.fill(); c.stroke(); if (b.lab) { c.fillStyle = '#102f43'; c.font = '700 9px ' + FONT; c.fillText(b.lab, px(b.x), py(b.y) + 3); } }
  if (R.target) { c.fillStyle = '#ee896c'; c.strokeStyle = '#000'; c.beginPath(); c.arc(px(R.target.x), py(R.target.y), 6, 0, TAU); c.fill(); c.stroke(); }
  c.save(); c.translate(px(P.x), py(P.y)); c.rotate(P.a + PI / 2); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -8); c.lineTo(6, 7); c.lineTo(0, 3); c.lineTo(-6, 7); c.closePath(); c.fill(); c.stroke(); c.restore();
};
})();
