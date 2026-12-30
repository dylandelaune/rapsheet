/* textures.js — procedural canvas textures for the New Orleans '84 game.
 * Plain script, needs global THREE (r149). Exposes window.G3T:
 *   facade(kind) -> { ground, upper, groundLit, upperLit, storey:30 }
 *   roof(kind), water(kind) -> CanvasTexture
 *   sky(hour) -> shared state object, skyTexture(state) -> cached CanvasTexture
 *   sign(text, {big}) -> { tex, w, h }
 * Facades are drawn in a 256x128 logical space (1 repeat = 64 x 30 world units)
 * and rasterised at 2x (512x256); the Lit maps are 256x128.
 * Everything is seeded: no Math.random, so results are stable between runs.
 */
(function () {
  'use strict';
  try { if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false; } catch (e) {}

  var W = 256, H = 128, DAY_SCALE = 2, LIT_SCALE = 1, PI = Math.PI;
  var g = null;        // current 2D context
  var LIT = false;     // true while painting an emissive (night window) map
  var R = null;        // seeded rng for the current texture
  var LR = null;       // seeded rng deciding which windows are lit
  var TW = W, TH = H;  // wrap size of the current canvas (logical units)
  var E = {};

  /* ---------- basics ---------- */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c) {
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    t.encoding = THREE.sRGBEncoding;
    t.needsUpdate = true;
    return t;
  }
  function begin(w, h, scale, seed, lit) {
    var c = mk(w * scale, h * scale);
    g = c.getContext('2d');
    g.setTransform(scale, 0, 0, scale, 0, 0);
    TW = w; TH = h; LIT = !!lit;
    R = rng(hash(seed)); LR = rng(hash(seed + '#lit'));
    if (LIT) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
    return c;
  }

  /* ---------- paint helpers (LIT-aware: opaque paint turns black, overlays vanish) ---------- */
  function col(c) { return LIT ? '#000' : c; }
  function fr(c, x, y, w, h) { g.fillStyle = LIT ? '#000' : c; g.fillRect(x, y, w, h); }
  function ov(c, x, y, w, h) { if (LIT) return; g.fillStyle = c; g.fillRect(x, y, w, h); }
  function ln(c, x1, y1, x2, y2, lw) {
    g.strokeStyle = col(c); g.lineWidth = lw || 1;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  }
  function vg(x, y, w, h, c0, c1) {
    if (LIT) return;
    var gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, c0); gr.addColorStop(1, c1);
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  }
  function hg(x, y, w, h, c0, c1) {
    if (LIT) return;
    var gr = g.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, c0); gr.addColorStop(1, c1);
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  }
  function circ(c, x, y, r) { g.fillStyle = col(c); g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill(); }
  function ring(c, x, y, r, lw) { g.strokeStyle = col(c); g.lineWidth = lw || 1; g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.stroke(); }
  function poly(c, pts) {
    g.fillStyle = col(c); g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath(); g.fill();
  }
  /* rectangle with optional arched top (ar = rise of the arch, <= w/2) */
  function box(x, y, w, h, ar) {
    g.beginPath();
    if (!ar) { g.rect(x, y, w, h); return; }
    var hw = w / 2, rad = (hw * hw + ar * ar) / (2 * ar), a = Math.asin(Math.min(1, hw / rad));
    g.moveTo(x, y + h); g.lineTo(x, y + ar);
    g.arc(x + hw, y + rad, rad, -PI / 2 - a, -PI / 2 + a);
    g.lineTo(x + w, y + h); g.closePath();
  }
  function fbox(c, x, y, w, h, ar) { box(x, y, w, h, ar); g.fillStyle = col(c); g.fill(); }

  /* small rects scattered with horizontal (and vertical) wrap; uses its own sub-rng */
  function speck(n, x0, y0, w, h, cols, smin, smax, tall) {
    var r = rng((R() * 4294967296) >>> 0);
    if (LIT) return;
    for (var i = 0; i < n; i++) {
      var s = smin + r() * (smax - smin), s2 = tall ? s * (1 + r() * tall) : s * (.6 + r() * .8);
      var x = x0 + r() * w, y = y0 + r() * (h - s2);
      g.fillStyle = cols[(r() * cols.length) | 0];
      g.fillRect(x, y, s, s2);
      if (x + s > TW) g.fillRect(x - TW, y, s, s2);
    }
  }
  /* soft elliptical blotch, wrapped in x and y */
  function blot(x, y, rx, ry, rgb, a) {
    if (LIT) return;
    for (var dx = -TW; dx <= TW; dx += TW) {
      if (x + dx + rx < 0 || x + dx - rx > TW) continue;
      for (var dy = -TH; dy <= TH; dy += TH) {
        if (y + dy + ry < 0 || y + dy - ry > TH) continue;
        g.save(); g.translate(x + dx, y + dy); g.scale(1, ry / rx);
        var gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
        gr.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
        g.fillStyle = gr; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
      }
    }
  }
  function grime(h, a) {
    h = h || 34; a = a == null ? .3 : a;
    vg(0, H - h, W, h, 'rgba(70,58,40,0)', 'rgba(70,58,40,' + a + ')');
    speck(26, 0, H - h * .9, W, h * .9, ['rgba(60,50,35,.10)', 'rgba(40,35,25,.08)'], 1.2, 2.6, 6);
  }
  function eaveShadow(y, h, a) { vg(0, y, W, h, 'rgba(10,8,20,' + (a == null ? .5 : a) + ')', 'rgba(10,8,20,0)'); }

  /* ---------- wall surfaces ---------- */
  function stucco(base) {
    fr(base || '#f1eee7', 0, 0, W, H);
    if (LIT) { R(); R(); return; }
    var i;
    for (i = 0; i < 9; i++) blot(R() * W, R() * H, 22 + R() * 30, 12 + R() * 16, i % 3 ? '120,104,80' : '255,255,255', i % 3 ? .07 + R() * .05 : .35);
    speck(260, 0, 0, W, H, ['rgba(0,0,0,.045)', 'rgba(255,255,255,.3)', 'rgba(90,75,55,.05)'], .6, 1.6);
    speck(10, 0, 8, W, 60, ['rgba(60,50,40,.07)'], .7, 1.2, 30);     // rain streaks
  }
  function clapboard(base, pitch) {
    fr(base || '#f3f1ea', 0, 0, W, H);
    if (LIT) { R(); R(); return; }
    pitch = pitch || 6.4;
    for (var y = 0; y < H; y += pitch) {
      ov('rgba(0,0,0,.30)', 0, y, W, .9);
      ov('rgba(255,255,255,.55)', 0, y + .9, W, .7);
      vg(0, y + 1.6, W, pitch - 1.6, 'rgba(0,0,0,0)', 'rgba(0,0,0,.07)');
      var bx = R() * W; ov('rgba(0,0,0,.18)', bx, y + 1, .7, pitch - 1);   // butt joint
    }
    speck(70, 0, 0, W, H, ['rgba(110,100,85,.10)', 'rgba(255,255,255,.25)'], 1, 3.5);   // worn paint
  }
  function bricks(y0, y1, bw, bh, tone) {
    fr('#b9b2a6', 0, y0, W, y1 - y0);
    if (LIT) { R(); return; }
    var r = rng((R() * 4294967296) >>> 0), row = 0;
    for (var y = y0; y < y1; y += bh, row++) {
      var off = (row & 1) ? bw / 2 : 0;
      for (var x = -off; x < W; x += bw) {
        var v = (tone || 222) + ((r() * 34) | 0) - 17, k = r();
        var rr = v + (k > .85 ? -26 : 0), gg = v - (k > .85 ? 34 : 4), bb = v - (k > .85 ? 36 : 8);
        g.fillStyle = 'rgb(' + rr + ',' + gg + ',' + bb + ')';
        g.fillRect(x + .5, y + .5, bw - .5, bh - .5);
      }
      ov('rgba(0,0,0,.10)', 0, y + bh - .5, W, .5);
    }
  }
  function blocks(y0, y1, bw, bh, face, joint, hi) {          // rusticated / ashlar stone, CMU
    fr(face, 0, y0, W, y1 - y0);
    if (LIT) { R(); return; }
    var r = rng((R() * 4294967296) >>> 0), row = 0;
    for (var y = y0; y < y1; y += bh, row++) {
      var off = (row & 1) ? bw / 2 : 0;
      for (var x = -off; x < W; x += bw) {
        var a = r() * .09;
        ov('rgba(0,0,0,' + a.toFixed(3) + ')', x, y, bw, bh);
        ov(joint, x, y, 1, bh);
        if (hi) ov(hi, x + 1, y + 1, .8, bh - 1);
      }
      ov(joint, 0, y, W, 1);
      if (hi) ov(hi, 0, y + 1, W, .8);
    }
  }
  function corrugated(base, period) {
    fr(base, 0, 0, W, H);
    if (LIT) return;
    for (var x = 0; x < W; x += period) {
      ov('rgba(0,0,0,.26)', x, 0, period * .28, H);
      ov('rgba(0,0,0,.10)', x + period * .28, 0, period * .2, H);
      ov('rgba(255,255,255,.34)', x + period * .58, 0, period * .26, H);
    }
  }
  function rustStreak(x, y, len, w, a) {
    if (LIT) return;
    var gr = g.createLinearGradient(0, y, 0, y + len);
    gr.addColorStop(0, 'rgba(150,72,28,' + a + ')'); gr.addColorStop(1, 'rgba(150,72,28,0)');
    g.fillStyle = gr; g.fillRect(x, y, w, len);
    if (x + w > TW) g.fillRect(x - TW, y, w, len);
  }

  /* ---------- glass / windows / doors ---------- */
  var WARM = [['#ffe6a8', '#ffbd62'], ['#ffd27a', '#f29a3a'], ['#fff1c8', '#ffd08a'], ['#ffc06a', '#e5822c'], ['#ffdc96', '#ffb050']];
  var TVROOM = [['#ffd98e', '#f0a24a']];
  var SHEDLIT = [['#f2e3a8', '#d9c27a'], ['#ffd98e', '#e8a850']];
  var COOL = [['#fff3cf', '#ffe2a6'], ['#f4f1dc', '#e9e2bd'], ['#ffe9b4', '#ffd589'], ['#eaf0ee', '#d5e0dc']];
  function glass(x, y, w, h, o) {
    o = o || E;
    var ar = o.arch || 0, gr;
    box(x, y, w, h, ar);
    if (LIT) {
      var r = LR(), k = LR(), p = o.lit != null ? o.lit : (o.p == null ? .55 : o.p);
      if (r < p) {
        var cs = o.cols || WARM, c = cs[(k * cs.length) | 0];
        gr = g.createLinearGradient(0, y, 0, y + h);
        gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]);
        g.fillStyle = gr;
      } else g.fillStyle = (r < p + .05 && !o.cols) ? '#33477c' : '#000';
      g.fill();
      return;
    }
    gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, o.c0 || '#42586a'); gr.addColorStop(.5, o.c1 || '#1f2c38'); gr.addColorStop(1, o.c2 || '#121a22');
    g.fillStyle = gr; g.fill();
    g.save(); g.clip();
    if (o.cur) {                                   // pale curtains
      g.fillStyle = 'rgba(232,226,208,.55)';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * .42, y); g.quadraticCurveTo(x + w * .2, y + h * .45, x + w * .12, y + h); g.lineTo(x, y + h); g.fill();
      g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w * .58, y); g.quadraticCurveTo(x + w * .8, y + h * .45, x + w * .88, y + h); g.lineTo(x + w, y + h); g.fill();
    }
    g.fillStyle = 'rgba(200,225,245,.13)';          // sky reflection streak
    g.beginPath(); g.moveTo(x + w * .55, y); g.lineTo(x + w * .95, y); g.lineTo(x + w * .45, y + h); g.lineTo(x + w * .05, y + h); g.fill();
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x, y, w, 1.6); g.fillRect(x, y, 1.2, h);   // reveal shadow
    g.restore();
  }
  function shutter(x, y, w, h, c) {
    fr(c, x, y, w, h);
    if (LIT) return;
    for (var yy = y + 2.5; yy < y + h - 2.5; yy += 2.5) ov('rgba(0,0,0,.36)', x + 1.5, yy, w - 3, 1);
    ov(c, x, y + h * .5 - 1.5, w, 3);
    ov('rgba(255,255,255,.16)', x, y, 1, h); ov('rgba(255,255,255,.12)', x, y, w, 1);
    ov('rgba(0,0,0,.35)', x + w - .8, y, .8, h);
    ov('rgba(0,0,0,.22)', x + w, y + 1.5, 1.8, h);             // shadow on the wall
  }
  /* generic window: trim, glass, muntins, optional shutters and sill */
  function win(x, y, w, h, o) {
    o = o || E;
    var t = o.t == null ? 2 : o.t, tc = o.trim || '#f7f4ec', ar = o.arch || 0, px = o.px || 2, py = o.py || 3, i;
    ov('rgba(0,0,0,.22)', x - t + 1.5, y + h + (o.sill === 0 ? 0 : 2.5), w + 2 * t + 2, 2);
    fbox(tc, x - t, y - t, w + 2 * t, h + t, ar ? ar + t * .6 : 0);
    if (o.cap) { fr(tc, x - t - 2, y - t - o.cap, w + 2 * t + 4, o.cap); ov('rgba(0,0,0,.28)', x - t - 2, y - t, w + 2 * t + 4, 1.2); }
    glass(x, y, w, h, { arch: ar, p: o.p, lit: o.lit, cols: o.cols, cur: o.cur, c0: o.c0, c1: o.c1, c2: o.c2 });
    var mw = o.mw || 1;
    for (i = 1; i < px; i++) fr(tc, x + w * i / px - mw / 2, y, mw, h);
    for (i = 1; i < py; i++) fr(tc, x, y + ar + (h - ar) * i / py - mw / 2, w, (o.rail && i === o.rail) ? mw * 2 : mw);
    if (ar) fr(tc, x, y + ar - mw / 2, w, mw);
    if (o.sill !== 0) { fr(tc, x - t - 2, y + h, w + 2 * t + 4, 2.5); ov('rgba(0,0,0,.15)', x - t - 2, y + h + 1.7, w + 2 * t + 4, .8); }
    if (o.sh) {
      var sy = y + ar * .7, shh = h - ar * .7;
      shutter(x - t - o.sh, sy, o.sh, shh, o.shc || '#24402e');
      shutter(x + w + t, sy, o.sh, shh, o.shc || '#24402e');
    }
  }
  function panel(x, y, w, h) {
    ov('rgba(0,0,0,.34)', x, y, w, 1); ov('rgba(0,0,0,.26)', x, y, 1, h);
    ov('rgba(255,255,255,.2)', x, y + h - 1, w, 1); ov('rgba(255,255,255,.16)', x + w - 1, y, 1, h);
    ov('rgba(0,0,0,.07)', x + 1, y + 1, w - 2, h - 2);
  }
  /* pair of glazed French doors (optionally arched with a fanlight) */
  function french(x, y, w, h, o) {
    var ar = o.arch || 0, tc = o.trim || '#f7f4ec', dc = o.col || '#2c4a36', t = o.t == null ? 2.5 : o.t, i;
    fbox(tc, x - t, y - t, w + 2 * t, h + t, ar ? ar + t * .6 : 0);
    var gh = (h - ar) * .76 + ar;
    glass(x, y, w, gh, { arch: ar, p: o.p, lit: o.lit, cur: o.cur });
    fr(dc, x, y + gh, w, h - gh);
    panel(x + 3, y + gh + 2.5, w / 2 - 5, h - gh - 5); panel(x + w / 2 + 2, y + gh + 2.5, w / 2 - 5, h - gh - 5);
    fr(dc, x, y + ar, 2.2, h - ar); fr(dc, x + w - 2.2, y + ar, 2.2, h - ar); fr(dc, x + w / 2 - 1.6, y + ar, 3.2, h - ar);
    ov('rgba(0,0,0,.45)', x + w / 2 - .3, y + ar, .6, h - ar);
    var rows = o.rows || 4;
    for (i = 1; i < rows; i++) fr(dc, x, y + ar + (gh - ar) * i / rows - .6, w, 1.2);
    if (ar) {
      fr(dc, x, y + ar - 1.2, w, 2.4);
      for (i = 1; i < 5; i++) { var a = PI + PI * i / 5; ln(dc, x + w / 2, y + ar, x + w / 2 + Math.cos(a) * w * .5, y + ar + Math.sin(a) * ar, 1); }
      fbox(dc, x + w / 2 - 4, y + ar - 4, 8, 4, 4);
    } else fr(dc, x, y, w, 1.6);
    circ('#c9a24a', x + w / 2 + 2.6, y + ar + (h - ar) * .56, .9);
  }

  /* ---------- ironwork, plants, columns ---------- */
  function lace(y0, y1) {                          // cast-iron lace railing band, period 16
    var c = '#0d0d0f', cy = (y0 + y1) / 2, hh = (y1 - y0) / 2, x, cx;
    g.strokeStyle = col(c); g.lineWidth = .9; g.lineJoin = 'round';
    for (x = 0; x < W; x += 16) {
      cx = x + 8;
      g.beginPath();
      g.moveTo(cx, y0 + 4); g.lineTo(x + 16, cy); g.lineTo(cx, y1); g.lineTo(x, cy); g.closePath();      // diamond
      g.moveTo(cx + 3.4, cy); g.arc(cx, cy, 3.4, 0, PI * 2);                                               // rosette
      g.moveTo(cx, cy - 3.4); g.lineTo(cx, y0 + 4); g.moveTo(cx, cy + 3.4); g.lineTo(cx, y1);
      g.moveTo(x + 4.2, y0 + 8.5); g.arc(x, y0 + 8.5, 4.2, 0, PI);                                         // scrolls at the pickets
      g.moveTo(x + 4.2, y1 - 4.5); g.arc(x, y1 - 4.5, 4.2, 0, PI, true);
      g.moveTo(cx - 5.5, cy - hh * .42); g.quadraticCurveTo(cx, cy - hh * .9, cx + 5.5, cy - hh * .42);
      g.moveTo(cx - 5.5, cy + hh * .5); g.quadraticCurveTo(cx, cy + hh * .95, cx + 5.5, cy + hh * .5);
      g.stroke();
      fr(c, x - .6, y0, 1.2, y1 - y0);
      circ(c, cx, cy, 1.2); circ(c, x, cy, 1.4);
      for (var k = 2; k < 16; k += 4) ring(c, x + k, y0 + 2, 1.5, .7);                                     // top bead row
    }
    fr(c, 0, y0 - 1.5, W, 2); fr(c, 0, y0 + 3.6, W, .9); fr(c, 0, y1, W, 1.6);
    ov('rgba(255,255,255,.22)', 0, y0 - 1.5, W, .5);
  }
  function laceFrieze(y0, y1) {                    // hanging lace under a gallery roof
    var c = '#0d0d0f', x;
    fr(c, 0, y0, W, 1.4);
    g.strokeStyle = col(c); g.lineWidth = .8;
    for (x = 0; x < W; x += 8) {
      g.beginPath(); g.arc(x + 4, y0 + 1, 4, 0, PI); g.moveTo(x + 4, y0 + 5); g.lineTo(x + 4, y1);
      g.moveTo(x + 5.4, y0 + 2.6); g.arc(x + 4, y0 + 2.6, 1.4, 0, PI * 2); g.stroke();
      circ(c, x + 4, y1, .9);
    }
  }
  function ironPost(x, y0, y1, bracket) {
    var c = '#0d0d0f', d, r;
    fr(c, x - 1.4, y0, 2.8, y1 - y0);
    ov('rgba(255,255,255,.2)', x - 1.4, y0, .6, y1 - y0);
    ov('rgba(0,0,0,.18)', x + 1.4, y0 + 4, 2, y1 - y0 - 4);
    fr(c, x - 2.4, y1 - 5, 4.8, 5); fr(c, x - 2.2, y0 + bracket - 1, 4.4, 2);
    if (!bracket) return;
    g.strokeStyle = col(c); g.lineWidth = .9;
    for (d = -1; d <= 1; d += 2) {
      g.beginPath();
      g.moveTo(x, y0 + bracket); g.quadraticCurveTo(x + d * bracket * .25, y0 + bracket * .25, x + d * bracket, y0 + 1);
      for (r = 4; r < bracket; r += 4.5) { g.moveTo(x + d * r, y0 + 1); g.arc(x, y0 + 1, r, d > 0 ? 0 : PI, PI / 2, d < 0); }
      g.moveTo(x + d * bracket * .55, y0 + bracket * .5); g.arc(x + d * bracket * .42, y0 + bracket * .42, 2.2, 0, PI * 2);
      g.stroke();
    }
  }
  function fern(cx, cy, s) {
    var cs = ['#2f6b2a', '#3f8a35', '#255a22', '#57a043'], i, n = 15;
    ln('#1a1a1a', cx - 3, 0, cx, cy - 3, .5); ln('#1a1a1a', cx + 3, 0, cx, cy - 3, .5);
    g.lineCap = 'round';
    for (i = 0; i < n; i++) {
      var a = -PI * 1.12 + PI * 1.24 * i / (n - 1), r = s * (.75 + R() * .45);
      g.strokeStyle = col(cs[i % 4]); g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(cx, cy);
      g.quadraticCurveTo(cx + Math.cos(a) * r * .8, cy + Math.sin(a) * r * .7 - 1, cx + Math.cos(a) * r, cy + Math.sin(a) * r * .35 + s * .55);
      g.stroke();
    }
    g.lineCap = 'butt';
    poly('#7a4a2c', [cx - 3, cy - 1.5, cx + 3, cy - 1.5, cx + 2, cy + 2.5, cx - 2, cy + 2.5]);
  }
  function column(cx, w, y0, y1, o) {
    o = o || E;
    var c = o.col || '#f6f4ee', x = cx - w / 2, i;
    hg(cx + w / 2, y0, 9, y1 - y0, 'rgba(0,0,10,.24)', 'rgba(0,0,10,0)');        // cast shadow
    fr(c, x, y0, w, y1 - y0);
    if (!LIT) {
      if (o.flute) for (i = 1; i < w / 2.4; i++) ov('rgba(0,0,0,.10)', x + i * 2.4, y0, .8, y1 - y0);
      hg(x, y0, w, y1 - y0, 'rgba(255,255,255,0)', 'rgba(20,20,40,.30)');
      ov('rgba(255,255,255,.5)', x + w * .18, y0, w * .14, y1 - y0);
    }
    if (o.cap) {                                                                  // capital
      fr(c, x - 3, y0, w + 6, 3); fr(c, x - 1.5, y0 + 3, w + 3, 2.2);
      ov('rgba(0,0,0,.25)', x - 3, y0 + 3, w + 6, .8); ov('rgba(0,0,0,.2)', x - 1.5, y0 + 5.2, w + 3, .8);
      if (o.cap > 1) { ring('#8d8a82', x - 1.6, y0 + 4.4, 1.7, .8); ring('#8d8a82', x + w + 1.6, y0 + 4.4, 1.7, .8); }
    }
    if (o.base) {
      fr(c, x - 2.5, y1 - 3.5, w + 5, 3.5); fr(c, x - 1.2, y1 - 6, w + 2.4, 2.5);
      ov('rgba(0,0,0,.22)', x - 1.2, y1 - 3.7, w + 2.4, .7); ov('rgba(0,0,0,.14)', x + w * .6, y1 - 6, w * .4 + 2.5, 6);
    }
  }
  function dentils(y, h, step) {
    for (var x = 0; x < W; x += step) { ov('rgba(0,0,0,.28)', x + step * .5, y, step * .5, h); }
    ov('rgba(0,0,0,.3)', 0, y + h, W, 1);
  }
  function neon(c, dayC, drawPath, lw) {
    lw = lw || 1.5;
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (LIT) {
      g.strokeStyle = c; g.globalAlpha = .16; g.lineWidth = lw + 8; drawPath(); g.stroke();
      g.globalAlpha = .34; g.lineWidth = lw + 3.5; drawPath(); g.stroke();
      g.globalAlpha = 1; g.lineWidth = lw; drawPath(); g.stroke();
      g.strokeStyle = '#fff'; g.globalAlpha = .75; g.lineWidth = lw * .4; drawPath(); g.stroke();
      g.globalAlpha = 1;
    } else {
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = lw; g.save(); g.translate(.8, 1.2); drawPath(); g.stroke(); g.restore();
      g.strokeStyle = dayC; g.lineWidth = lw; drawPath(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = lw * .35; drawPath(); g.stroke();
    }
    g.lineCap = 'butt';
  }
  function lamp(x, y, s) {                         // small wall lantern, glows at night
    if (LIT) {
      blotLit(x, y + s * .5, s * 4.5, '255,170,70', .55);
      g.fillStyle = '#ffd890'; g.fillRect(x - s * .5, y, s, s * 1.3);
      return;
    }
    fr('#15130f', x - s * .7, y - s * .5, s * 1.4, s * .5); fr('#15130f', x - s * .2, y - s * 1.3, s * .4, s);
    fr('#e9dcae', x - s * .5, y, s, s * 1.3); fr('#15130f', x - s * .7, y + s * 1.3, s * 1.4, s * .35);
    ln('#15130f', x, y, x, y + s * 1.3, .5);
  }
  function blotLit(x, y, r, rgb, a) {
    var gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  /* abstract hand-lettering: rows of little strokes, never readable */
  function scribble(x, y, w, h, c, rows) {
    var r = rng((R() * 4294967296) >>> 0), i, xx;
    rows = rows || 1;
    var rh = h / rows;
    for (i = 0; i < rows; i++) {
      for (xx = x; xx < x + w - 2;) {
        var cw = 1.6 + r() * 2.6, k = r();
        if (k < .16) { xx += cw; continue; }
        fr(c, xx, y + i * rh + (k > .8 ? rh * .3 : 0), cw * .55, rh * (k > .8 ? .45 : .75));
        if (k > .45) fr(c, xx, y + i * rh + (k > .7 ? rh * .6 : 0), cw, rh * .16);
        xx += cw + 1;
      }
    }
  }

  /* ================= FACADES ================= */
  var F = {};

  /* --- French Quarter Creole townhouse --- */
  F.townhouse = {
    ground: function () {
      stucco('#f2eee6');
      if (!LIT) {                                   // patch of exposed soft brick
        g.save(); g.beginPath(); g.ellipse(232, 104, 15, 10, -.3, 0, PI * 2); g.ellipse(118, 118, 12, 7, .2, 0, PI * 2); g.clip();
        g.fillStyle = '#c59a82'; g.fillRect(100, 90, 156, 38);
        for (var yy = 90; yy < 128; yy += 3.2) { ov('rgba(90,50,35,.35)', 100, yy, 156, .6); for (var xx = 100 + ((yy * 10) % 7); xx < 256; xx += 8) ov('rgba(90,50,35,.3)', xx, yy, .6, 3.2); }
        g.restore();
      }
      fr('#d9d4c8', 0, 121, W, 7); ov('rgba(0,0,0,.2)', 0, 121, W, .8);
      // bay A: arched carriage-style opening with fanlight
      french(44, 22, 40, 106, { arch: 20, col: '#27463a', lit: 1, cur: 1, rows: 4 });
      if (!LIT) { g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = .8; box(40, 18, 48, 110, 23); g.stroke(); }
      // bay B: rectangular French doors with open louvered shutters
      shutter(160, 30, 12, 98, '#27463a'); shutter(224, 30, 12, 98, '#27463a');
      french(174, 30, 48, 98, { col: '#27463a', lit: 0, cur: 1, rows: 4, t: 2 });
      fr('#f7f4ec', 170, 24, 56, 4); ov('rgba(0,0,0,.25)', 170, 28, 56, 1);
      lamp(128, 40, 4.2);
      fr('#8f8a80', 38, 124, 52, 4); fr('#8f8a80', 170, 124, 56, 4); ov('rgba(255,255,255,.3)', 38, 124, 52, .7); ov('rgba(255,255,255,.3)', 170, 124, 56, .7);
      // gallery deck above + posts
      eaveShadow(0, 40, .55);
      fr('#3a332c', 0, 0, W, 3.5); ov('rgba(0,0,0,.5)', 0, 3.5, W, 1.5);
      ironPost(0, 3, 128, 13); ironPost(W, 3, 128, 13);
      grime(30, .26);
    },
    upper: function () {
      stucco('#f2eee6');
      eaveShadow(0, 30, .42);
      win(46, 18, 36, 110, { px: 2, py: 5, sh: 12, shc: '#27463a', sill: 0, cur: 1, lit: 0, cap: 3 });
      win(174, 18, 36, 110, { px: 2, py: 5, sh: 12, shc: '#27463a', sill: 0, cur: 1, lit: 1, cap: 3 });
      fr('#2c4a36', 46, 100, 36, 28); panel(49, 103, 13, 22); panel(66, 103, 13, 22);
      fr('#2c4a36', 174, 100, 36, 28); panel(177, 103, 13, 22); panel(194, 103, 13, 22);
      fern(112, 22, 11); fern(240, 25, 10);
      ov('rgba(0,0,0,.16)', 0, 86, W, 3);          // rail shadow on the wall
      fr('#2e2925', 0, 123.5, W, 4.5); ov('rgba(255,255,255,.18)', 0, 123.5, W, .7);
      lace(85, 122);
      fr('#3a332c', 0, 0, W, 2.5);
      laceFrieze(2.5, 9);
      ironPost(0, 2, 124, 15); ironPost(W, 2, 124, 15);
    }
  };

  /* --- shotgun house --- */
  function gingerbread(px) {                        // scroll-sawn bracket pair at a post top
    var c = '#f7f5ee', d;
    for (d = -1; d <= 1; d += 2) {
      g.fillStyle = col(c); g.beginPath();
      g.moveTo(px, 8); g.lineTo(px + d * 20, 8); g.quadraticCurveTo(px + d * 17, 13, px + d * 11, 14);
      g.quadraticCurveTo(px + d * 4, 16, px + d * 2.5, 27); g.lineTo(px, 27); g.closePath(); g.fill();
      if (!LIT) {
        g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = .7; g.stroke();
        g.fillStyle = 'rgba(30,30,40,.55)';
        g.beginPath(); g.arc(px + d * 5.5, 12.5, 1.9, 0, PI * 2); g.fill();
        g.beginPath(); g.arc(px + d * 11, 11, 1.3, 0, PI * 2); g.fill();
        g.beginPath(); g.arc(px + d * 3.6, 18.5, 1.1, 0, PI * 2); g.fill();
      }
    }
  }
  function spindles(y) {
    var c = '#f7f5ee', x;
    for (x = 2; x < W; x += 4) { fr(c, x - .6, y, 1.2, 6); fr(c, x - 1.1, y + 2.2, 2.2, 1.6); }
    fr(c, 0, y + 5.6, W, 1.3); ov('rgba(0,0,0,.3)', 0, y + 6.9, W, .8);
  }
  function porchPost(x) {
    var c = '#f7f5ee';
    hg(x + 2.5, 20, 6, 100, 'rgba(0,0,10,.2)', 'rgba(0,0,10,0)');
    fr(c, x - 2.5, 8, 5, 113);
    fr(c, x - 3.5, 96, 7, 25); fr(c, x - 3.5, 26, 7, 2); fr(c, x - 3.2, 92, 6.4, 1.6);
    hg(x - 3.5, 8, 7, 113, 'rgba(255,255,255,0)', 'rgba(0,0,20,.22)');
  }
  F.shotgun = {
    ground: function () {
      clapboard('#f3f1ea', 6.4);
      fr('#ebe8df', 0, 0, 3, H); fr('#ebe8df', W - 3, 0, 3, H); ov('rgba(0,0,0,.18)', 3, 0, .7, H); ov('rgba(0,0,0,.18)', W - 3.7, 0, .7, H); // corner boards
      win(30, 30, 26, 78, { px: 2, py: 2, rail: 1, sh: 9.5, shc: '#1f3b2c', cur: 1, lit: 1, cap: 4, t: 2.2, mw: 1.1 });
      win(200, 30, 26, 78, { px: 2, py: 2, rail: 1, sh: 9.5, shc: '#1f3b2c', cur: 1, lit: 0, cap: 4, t: 2.2, mw: 1.1 });
      // door with transom
      fr('#f7f5ee', 108, 20, 40, 100); fr('#f7f5ee', 105, 16, 46, 4.5); ov('rgba(0,0,0,.28)', 105, 20.5, 46, 1);
      glass(112, 24, 32, 9, { lit: 1 }); fr('#f7f5ee', 127.4, 24, 1.2, 9);
      fr('#6d3b2a', 112, 36, 32, 84);
      glass(116, 41, 24, 32, { lit: 1, cur: 1 }); if (!LIT) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = .8; g.strokeRect(116, 41, 24, 32); }
      panel(116, 77, 10.5, 17); panel(129.5, 77, 10.5, 17); panel(116, 97, 24, 19);
      circ('#d2ad55', 141, 82, 1.2); ov('rgba(0,0,0,.4)', 112, 36, 32, 1.4);
      // porch deck, piers, steps
      fr('#bdb7aa', 0, 119, W, 3.2); ov('rgba(255,255,255,.4)', 0, 119, W, .7); ov('rgba(0,0,0,.4)', 0, 122.2, W, 1.2);
      fr('#2b2622', 0, 123.2, W, 4.8);
      for (var i = 0; i < 4; i++) { var bx = i * 64 - 6; fr('#a2634e', bx, 122.5, 12, 5.5); ov('rgba(60,25,15,.4)', bx, 124.3, 12, .6); ov('rgba(60,25,15,.4)', bx + 6, 122.5, .6, 1.8); if (i === 0) { fr('#a2634e', W - 6, 122.5, 12, 5.5); } }
      fr('#c9c4b8', 104, 121.5, 48, 2.2); fr('#d6d1c6', 100, 123.7, 56, 2.2); fr('#c2bdb1', 96, 125.9, 64, 2.1);
      ov('rgba(0,0,0,.3)', 104, 123.5, 48, .6); ov('rgba(0,0,0,.3)', 100, 125.7, 56, .6);
      // eave: beam, shadow, spindle frieze, brackets, posts
      eaveShadow(8, 30, .42);
      fr('#f7f5ee', 0, 0, W, 8.5); ov('rgba(0,0,0,.14)', 0, 3.4, W, .7); ov('rgba(0,0,0,.45)', 0, 8.5, W, 1.2);
      ov('rgba(0,0,10,.5)', 0, 0, W, 1.6);
      spindles(9.5);
      porchPost(0); porchPost(W); porchPost(85); porchPost(171);
      gingerbread(0); gingerbread(W); gingerbread(85); gingerbread(171);
      grime(18, .14);
    },
    upper: function () {
      clapboard('#f3f1ea', 6.4);
      fr('#ebe8df', 0, 0, 3, H); fr('#ebe8df', W - 3, 0, 3, H);
      win(50, 34, 28, 70, { px: 2, py: 2, rail: 1, sh: 10, shc: '#1f3b2c', cur: 1, lit: 0, cap: 4, t: 2.2, mw: 1.1 });
      win(178, 34, 28, 70, { px: 2, py: 2, rail: 1, sh: 10, shc: '#1f3b2c', cur: 1, lit: 1, cap: 4, t: 2.2, mw: 1.1 });
      eaveShadow(12, 22, .45);
      fr('#f7f5ee', 0, 0, W, 12); ov('rgba(0,0,10,.55)', 0, 0, W, 2); ov('rgba(0,0,0,.4)', 0, 12, W, 1.2); ov('rgba(0,0,0,.12)', 0, 6, W, .7);
      for (var x = 16; x < W; x += 32) {            // paired eave brackets
        for (var d = -4; d <= 4; d += 8) {
          g.fillStyle = col('#f7f5ee'); g.beginPath(); g.moveTo(x + d - 2, 4); g.lineTo(x + d + 2, 4); g.lineTo(x + d + 2, 14);
          g.quadraticCurveTo(x + d + 1.5, 21, x + d - 2, 22); g.closePath(); g.fill();
          ov('rgba(0,0,0,.3)', x + d + 2, 5, 1.2, 15); ov('rgba(0,0,0,.2)', x + d - 2, 4, .6, 18);
        }
      }
      fr('#e4e0d6', 0, 125, W, 3); ov('rgba(0,0,0,.25)', 0, 124.4, W, .7);
    }
  };

  /* --- Garden District mansion --- */
  function mansionWall() {
    fr('#f5f3ee', 0, 0, W, H);
    if (LIT) { R(); return; }
    for (var y = 0; y < H; y += 9.14) ov('rgba(0,0,20,.07)', 0, y, W, .7);
    speck(120, 0, 0, W, H, ['rgba(0,0,0,.03)', 'rgba(255,255,255,.3)'], .8, 2);
    blot(70, 60, 60, 30, '110,120,110', .05); blot(200, 90, 50, 26, '120,110,90', .05);
  }
  F.mansion = {
    ground: function () {
      mansionWall();
      fr('#e2dfd7', 0, 119, W, 9); ov('rgba(0,0,0,.25)', 0, 119, W, .8); ov('rgba(255,255,255,.4)', 0, 119.8, W, .8);
      win(42, 22, 34, 96, { px: 2, py: 5, rail: 2, sh: 11, shc: '#1c2b22', cur: 1, lit: 1, cap: 5, t: 2.5, sill: 0 });
      // grand entrance: door, sidelights, transom
      fr('#f8f6f0', 160, 14, 64, 106); fr('#f8f6f0', 156, 9, 72, 6); ov('rgba(0,0,0,.26)', 156, 15, 72, 1.2);
      glass(164, 19, 56, 11, { lit: 1 }); for (var i = 1; i < 5; i++) fr('#f8f6f0', 164 + i * 11.2 - .5, 19, 1, 11);
      glass(164, 34, 9, 60, { lit: 1 }); glass(211, 34, 9, 60, { lit: 1 });
      for (i = 1; i < 4; i++) { fr('#f8f6f0', 164, 34 + i * 15 - .5, 9, 1); fr('#f8f6f0', 211, 34 + i * 15 - .5, 9, 1); }
      panel(164, 97, 9, 20); panel(211, 97, 9, 20);
      fr('#1d2a24', 177, 34, 30, 86); panel(180, 38, 24, 30); panel(180, 72, 24, 18); panel(180, 94, 24, 22);
      ov('rgba(255,255,255,.08)', 177, 34, 30, 86); circ('#d8b45c', 203, 80, 1.4); ring('#d8b45c', 192, 52, 2.4, 1);
      ov('rgba(0,0,0,.4)', 177, 34, 30, 1.5);
      fr('#d9d5cb', 154, 120, 76, 3); fr('#e6e2d9', 150, 123, 84, 5); ov('rgba(0,0,0,.25)', 154, 122.6, 76, .7);
      // entablature (gallery deck above)
      eaveShadow(11, 34, .4);
      fr('#f8f6f0', 0, 0, W, 11); ov('rgba(0,0,10,.45)', 0, 0, W, 1.5); dentils(5, 3.2, 5.333); ov('rgba(0,0,0,.4)', 0, 11, W, 1.3);
      column(0, 15, 11, 128, { flute: 1, cap: 1, base: 1 }); column(W, 15, 11, 128, { flute: 1, cap: 1, base: 1 });
      column(128, 15, 11, 128, { flute: 1, cap: 1, base: 1 });
      grime(14, .1);
    },
    upper: function () {
      mansionWall();
      win(42, 20, 34, 104, { px: 2, py: 5, rail: 2, sh: 11, shc: '#1c2b22', cur: 1, lit: 0, cap: 5, t: 2.5, sill: 0 });
      win(174, 20, 34, 104, { px: 2, py: 5, rail: 2, sh: 11, shc: '#1c2b22', cur: 1, lit: 1, cap: 5, t: 2.5, sill: 0 });
      eaveShadow(13, 30, .4);
      fr('#f8f6f0', 0, 0, W, 13); ov('rgba(0,0,10,.45)', 0, 0, W, 1.5); dentils(6, 3.6, 5.333); ov('rgba(0,0,0,.4)', 0, 13, W, 1.3);
      fr('#ece9e1', 0, 123, W, 5); ov('rgba(0,0,0,.3)', 0, 123, W, .8);
      column(0, 13, 13, 124, { flute: 1, cap: 2, base: 1 }); column(W, 13, 13, 124, { flute: 1, cap: 2, base: 1 });
      column(128, 13, 13, 124, { flute: 1, cap: 2, base: 1 });
      // simple iron railing
      var c = '#101012', x;
      ov('rgba(0,0,0,.13)', 0, 94, W, 2.5);
      for (x = 3; x < W; x += 6) fr(c, x - .5, 92, 1, 30);
      for (x = 24; x < W; x += 24) { poly(c, [x + 3, 101, x + 6, 106, x + 3, 111, x, 106]); }
      fr(c, 0, 90, W, 2.4); fr(c, 0, 96, W, .9); fr(c, 0, 120.5, W, 1.6); ov('rgba(255,255,255,.25)', 0, 90, W, .5);
    }
  };

  /* --- 1960s brick ranch --- */
  F.ranch = {
    ground: function () {
      bricks(0, H, 10.667, 4, 224);
      fr('#d5d1c8', 0, 122, W, 6); ov('rgba(0,0,0,.25)', 0, 122, W, .8);            // slab
      // picture window group
      fr('#f5f3ec', 22, 40, 118, 58);
      glass(26, 44, 22, 50, { lit: 1, cols: TVROOM, cur: 1 }); glass(52, 44, 58, 50, { lit: 1, cols: TVROOM, cur: 1 }); glass(114, 44, 22, 50, { lit: 1, cols: TVROOM, cur: 1 });
      fr('#f5f3ec', 26, 68.4, 22, 1.4); fr('#f5f3ec', 114, 68.4, 22, 1.4);
      for (var x = 22; x < 140; x += 5.9) { fr('#b9b0a2', x, 98, 5.4, 4.5); ov('rgba(0,0,0,.14)', x + 5.4, 98, .5, 4.5); }          // rowlock sill
      ov('rgba(0,0,0,.3)', 22, 102.5, 118, 1.6);
      shutter(10, 40, 10.5, 58, '#3a3f44'); shutter(141.5, 40, 10.5, 58, '#3a3f44');
      // door: flush slab with three staggered lights, storm-door frame
      fr('#f5f3ec', 178, 30, 42, 92); fr('#3d7276', 182, 34, 34, 88);
      glass(186, 42, 8, 8, { lit: 1 }); glass(195, 53, 8, 8, { lit: 1 }); glass(204, 64, 8, 8, { lit: 1 });
      ov('rgba(255,255,255,.1)', 182, 34, 34, 88); ov('rgba(0,0,0,.4)', 182, 34, 34, 1.5); circ('#cfd2d4', 211, 84, 1.5);
      fr('#cfcbc1', 172, 121, 54, 3); fr('#dcd8ce', 168, 124, 62, 4); ov('rgba(0,0,0,.25)', 172, 123.6, 54, .7);
      lamp(228, 48, 3.2);
      fr('#22201e', 160, 70, 9, 6); fr('#e8e2cf', 161, 71, 7, 4);                     // house-number plaque
      // low eave
      eaveShadow(9, 36, .55);
      fr('#efece4', 0, 0, W, 9); ov('rgba(0,0,10,.5)', 0, 0, W, 1.8); ov('rgba(0,0,0,.45)', 0, 9, W, 1.3);
      for (x = 8; x < W; x += 32) ov('rgba(0,0,0,.2)', x, 6.2, 12, 1.4);              // soffit vents
      grime(16, .16);
    },
    upper: function () {
      bricks(0, H, 10.667, 4, 224);
      win(40, 44, 46, 44, { px: 2, py: 1, sh: 10, shc: '#3a3f44', cur: 1, lit: 1, t: 2.5 });
      win(170, 44, 46, 44, { px: 2, py: 1, sh: 10, shc: '#3a3f44', cur: 1, lit: 0, t: 2.5 });
      eaveShadow(9, 30, .5);
      fr('#efece4', 0, 0, W, 9); ov('rgba(0,0,10,.5)', 0, 0, W, 1.8); ov('rgba(0,0,0,.45)', 0, 9, W, 1.3);
    }
  };

  /* --- CBD office tower --- */
  function concrete(y0, y1) {
    fr('#ecebe6', 0, y0, W, y1 - y0);
    if (LIT) { R(); return; }
    speck(60, 0, y0, W, y1 - y0, ['rgba(0,0,0,.04)', 'rgba(255,255,255,.25)'], .8, 2.2);
  }
  F.tower = {
    upper: function () {
      concrete(0, H);
      var x, i;
      // ribbon of bronze-tinted glass between precast spandrels
      for (i = 0; i < 4; i++) {
        x = i * 64;
        glass(x + 2, 12, 60, 84, { lit: [1, 0, 1, 0][i], cols: COOL, c0: '#8fb0c4', c1: '#3f5664', c2: '#22313a' });
        if (!LIT) {
          var k = R();
          if (k < .5) { var bh = 10 + R() * 40; ov('rgba(225,222,205,.5)', x + 2, 12, 60, bh); for (var yy = 14; yy < 12 + bh; yy += 2.4) ov('rgba(0,0,0,.14)', x + 2, yy, 60, .7); }
          else ov('rgba(0,0,0,.12)', x + 2, 12, 60, 84);
        } else { R(); R(); if (i === 2) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x + 2, 12, 30, 84); } }
        fr('#3b3d40', x + 31.3, 12, 1.4, 84);
      }
      for (i = 0; i <= 4; i++) {                    // projecting concrete fins
        x = i * 64;
        fr('#f3f2ed', x - 3, 0, 6, H);
        ov('rgba(0,0,10,.28)', x + 1.6, 0, 1.4, H); ov('rgba(255,255,255,.6)', x - 3, 0, 1.1, H);
        hg(x + 3, 12, 6, 84, 'rgba(0,0,10,.30)', 'rgba(0,0,10,0)');
      }
      ov('rgba(0,0,10,.36)', 0, 12, W, 2.2);                                          // head shadow
      fr('#d9d8d2', 0, 96, W, 2); ov('rgba(0,0,0,.32)', 0, 98, W, 1);
      ov('rgba(0,0,0,.10)', 0, 110.5, W, .8); ov('rgba(0,0,0,.14)', 0, 127.2, W, .8); ov('rgba(0,0,0,.14)', 0, 0, W, .8);
      for (i = 0; i < 4; i++) { ov('rgba(0,0,0,.10)', i * 64 + 32, 98, .7, 30); ov('rgba(0,0,0,.10)', i * 64 + 32, 0, .7, 12); }
      speck(14, 0, 99, W, 28, ['rgba(60,55,45,.09)'], 1.2, 2.2, 10);                  // drip stains
    },
    ground: function () {
      concrete(0, H);
      // lobby glazing, full height
      glass(0, 22, W, 100, { p: 1, cols: [['#fff0c2', '#ffd58e']], c0: '#587281', c1: '#243038', c2: '#141c22' });
      if (LIT) {                                    // darker ceiling, bright floor wash, elevator-core silhouettes
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 22, W, 10);
        g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(40, 60, 22, 62); g.fillRect(150, 70, 14, 52); g.fillRect(214, 64, 10, 58);
      } else {
        ov('rgba(255,236,190,.10)', 0, 60, W, 62);
        ov('rgba(0,0,0,.25)', 40, 60, 22, 62); ov('rgba(0,0,0,.2)', 150, 70, 14, 52);
        poly('rgba(60,110,60,.55)', [22, 122, 26, 96, 30, 122]); poly('rgba(60,110,60,.5)', [228, 122, 235, 92, 241, 122]);   // lobby plants
      }
      var m = '#b9bcbe', x;
      for (x = 32; x < W; x += 32) if (x !== 128) fr(m, x - .9, 22, 1.8, 100);
      fr(m, 0, 44, W, 1.6);
      // revolving / double doors in the middle bay
      fr('#2a2c2e', 162, 46, 60, 76); glass(165, 49, 26, 73, { p: 1, cols: [['#fff0c2', '#ffd58e']] }); glass(193, 49, 26, 73, { p: 1, cols: [['#fff0c2', '#ffd58e']] });
      fr('#d7c27a', 168, 86, 20, 1.6); fr('#d7c27a', 196, 86, 20, 1.6);
      fr('#2a2c2e', 158, 40, 68, 6); ov('rgba(255,255,255,.2)', 158, 40, 68, .8);
      // header slab, soffit shadow, granite base, piers
      fr('#eeede8', 0, 0, W, 22); ov('rgba(0,0,0,.1)', 0, 10.5, W, .8); ov('rgba(0,0,10,.5)', 0, 22, W, 2); eaveShadow(24, 26, .42);
      fr('#56585c', 0, 122, W, 6); ov('rgba(255,255,255,.2)', 0, 122, W, .8);
      speck(50, 0, 122, W, 6, ['rgba(255,255,255,.16)', 'rgba(0,0,0,.2)'], .6, 1.4);
      [0, 128, W].forEach(function (cx) {
        hg(cx + 11, 22, 10, 100, 'rgba(0,0,10,.3)', 'rgba(0,0,10,0)');
        fr('#efeee9', cx - 11, 0, 22, 122); hg(cx - 11, 0, 22, 122, 'rgba(255,255,255,0)', 'rgba(0,0,20,.2)');
        ov('rgba(0,0,0,.1)', cx - 11, 60, 22, .8); ov('rgba(255,255,255,.6)', cx - 11, 0, 1.2, 122);
        fr('#4c4e52', cx - 12, 116, 24, 12);
      });
      for (x = 16; x < W; x += 32) ov('rgba(0,0,0,.10)', x, 0, .8, 22);
      grime(10, .12);
    }
  };

  /* --- two more downtown tower styles (Astra): deco masonry, 80s curtain wall --- */
F.tower2 = {
  upper: function () {
    const stone='#e9e3d6', ivory='#fff4da', bronze='#534333';
    const first=Math.floor(R()*4), second=R()<.6, drop=R()<.5?16:28;
    fr(stone,0,0,256,128);

    for(let i=0;i<4;i++){
      const x=i*64, m=x+32, k=(i+first)%4;

      // Continuous limestone ribs and recessed metal spandrels.
      fr('#faf4e7',x+2,0,4,128);
      fr('#c8c1b4',x+6,0,3,128);
      fr('#80776b',x+9,0,3,128);
      fr('#283338',x+12,0,40,128);
      fr('#45504f',x+17,0,32,128);
      fr('#c5a66c',x+49,0,3,128);
      fr(ivory,x+52,0,4,128);

      // Shallow masonry joints across the projecting piers.
      for(const y of [32,76,118]){
        fr('#b7b1a7',x+54,y,10,2);
        fr('#b7b1a7',x,y,8,2);
      }

      // Alternating stepped bronze ornament.
      if(i%2){
        fr('#90835e',x+21,11,22,3);
      }else{
        for(let j=-2;j<=2;j++){
          const y=3+Math.abs(j)*3;
          fr('#c5a66c',m+5*j-1.5,y,3,19-y);
        }
      }
      fr('#a98956',x+17,18,32,3);

      // Deep window head, left reveal and sunlit right return.
      fr('#4b4740',x+9,22,46,77);
      fr('#938778',x+12,25,43,74);
      fr(ivory,x+51,26,4,73);
      fr(bronze,x+14,28,37,69);

      glass(x+16,30,33,65,{
        lit:k===0 || (k===2 && second)?1:0,
        cols:WARM,
        c0:'#809da8',c1:'#476271',c2:'#233847'
      });

      // Partially lowered cream roller shades.
      if(k===2 || (k===1 && !second)){
        const h=k===2?drop:16;
        fr('#c6bda7',x+16,30,33,h);
        fr('#756b5c',x+16,28+h,33,2);
      }

      ov('rgba(9,22,33,.36)',x+16,30,33,7);
      ov('rgba(9,22,33,.26)',x+16,37,4,58);

      // Bronze sash and high transom.
      fr(bronze,x+31,30,3,65);
      fr(bronze,x+16,48,33,3);

      // Projecting stone sill with a cast shadow below.
      fr('#302f2e',x+9,103,49,5);
      ov('rgba(15,27,34,.32)',x+12,108,46,7);
      fr('#c9bda6',x+7,96,50,7);
      fr(ivory,x+7,96,50,4);

      // Small geometric spandrel relief.
      fr('#ab915e',x+20,115,24,3);
      poly('#d3b374',[m,110,m+6,116,m,122,m-6,116]);
    }
  },

  ground: function () {
    const stone='#e8e2d5', cream='#fff3d8';
    const metal='#57432e', gold='#d2aa68';
    const shop={
      p:.82,cols:WARM,
      c0:'#819ca1',c1:'#3b5659',c2:'#253436'
    };

    // Ashlar base and slightly darker pavement plinth.
    fr(stone,0,0,256,128);
    blocks(0,128,64,24,stone,
      'rgba(61,49,36,.22)','rgba(255,251,235,.66)');
    fr('#beb6a6',0,108,256,20);
    fr('#817869',0,122,256,6);

    // Deep-set shopfronts with broad stone surrounds.
    for(const x of [16,172]){
      fr('#50483b',x,22,68,82);
      fr(cream,x+5,27,63,77);
      fr(metal,x+5,27,59,76);

      glass(x+8,30,53,69,shop);

      fr(metal,x+8,46,53,4);
      fr(metal,x+33,30,3,69);
      fr(gold,x+8,46,53,2);

      ov('rgba(17,27,33,.40)',x+8,30,53,7);
      ov('rgba(17,27,33,.25)',x+8,37,5,62);

      fr('#746956',x,108,68,5);
      fr(cream,x,100,68,5);
      fr('#cfc4ab',x,105,68,3);
    }

    // Recessed central entrance and bronze fanlight.
    fr('#41392f',96,18,64,110);
    fr('#b49057',100,23,58,100);
    fr(metal,103,26,52,97);

    glass(106,29,46,18,{...shop,lit:1});

    for(const x of [109,119,139,149]){
      poly(metal,[128,47,x-1.5,29,x+1.5,29,131,47]);
    }
    fr(gold,103,48,52,3);

    // Paired glazed bronze doors, kick plates and brass pulls.
    for(const x of [104,130]){
      fr('#ab8149',x,53,24,68);
      fr(metal,x+2,55,20,63);
      glass(x+4,57,16,47,{...shop,lit:1});
      fr(gold,x+4,106,16,3);
      fr(gold,x===104?120:135,80,3,16);
    }

    fr(cream,97,122,62,3);
    fr('#a69a86',97,125,62,3);

    // Projecting limestone piers, capitals and plinths.
    for(const x of [4,84,160,240]){
      fr('#807565',x+10,16,5,101);
      fr(stone,x,16,12,101);
      fr(cream,x,16,3,101);
      fr('#c3b8a5',x+9,16,3,101);
      fr('#b3a895',x-2,112,16,10);
      fr(cream,x-2,110,16,3);
      fr(cream,x-2,16,16,6);
    }

    // Continuous stone fascia below the physical belt course.
    fr('#cfc6b4',0,0,256,16);
    fr(cream,0,9,256,5);
    fr('#7a6d58',0,14,256,3);
    eaveShadow(17,13,.46);
    grime(13,.25);
  }
};

F.tower3 = {
  upper: function () {
    const alu='#c2bbb0', bronze='#76624e', ink='#172d33';
    const first=Math.floor(R()*5), pair=R()<.4, deep=R()<.5;
    const edge=[0,50,102,154,206,256];

    // Continuous opaque spandrel behind the aluminium grid.
    fr('#263d40',0,0,256,128);
    fr('#394c4b',0,5,256,5);
    fr(ink,0,10,256,7);
    fr('#101f27',0,98,256,6);
    fr('#4a5650',0,113,256,3);

    for(let i=0;i<5;i++){
      const x=edge[i], w=edge[i+1]-x, k=(i+first)%5;
      const amber=k===1 || (pair && k===2);

      // Dark gasket and bright right-hand reveal.
      fr('#12252b',x+2,14,w-4,79);
      fr(alu,x+w-6,18,4,76);

      glass(x+6,19,w-12,71,{
        lit:k===1 || k===4?1:0,
        cols:amber?WARM:COOL,
        c0:amber?'#a79276':'#588b91',
        c1:amber?'#635548':'#28565c',
        c2:amber?'#352f30':'#132e37'
      });

      // Office blinds. Opaque slats also mask night emission.
      if(k===4 || (pair && k===2)){
        const rows=k===4 && deep?6:3;

        for(let j=0;j<rows;j++){
          fr('#9c9b8b',x+6,19+j*6,w-12,4);
        }
        fr('#514d46',x+6,19+rows*6,w-12,3);
      }

      // Recess shadow inside each glazed unit.
      ov('rgba(8,22,30,.44)',x+6,19,w-12,7);
      ov('rgba(8,22,30,.29)',x+6,26,4,64);

      // Reflected light on the horizontal pressure plate.
      fr('#d3c7ae',x+4,90,w-8,3);
      fr(bronze,x+4,93,w-8,5);

      // Aluminium fins continue through the spandrel.
      fr(alu,x,0,2,128);
      fr('#514638',x+2,0,2,128);
      fr('#14272a',x+4,0,2,128);
      fr(alu,x+w-2,0,2,128);
    }

    // Shadow below the continuous floor rail.
    ov('rgba(6,18,25,.30)',0,104,256,6);
  },

  ground: function () {
    const granite='#252f34', silver='#d1cbbe', bronze='#9f825d';
    const pane={
      p:.72,cols:COOL,
      c0:'#5e898e',c1:'#274f54',c2:'#132c34'
    };

    // Dark granite and recessed lobby interior.
    fr(granite,0,0,256,128);
    fr('#111f27',0,12,256,105);
    fr('#3c4749',0,114,256,14);
    fr('#92948c',0,114,256,3);

    // Glazing behind the projecting column line.
    for(const x of [24,180]){
      fr(silver,x+3,30,49,75);
      fr('#574c40',x+3,30,46,72);

      glass(x+6,33,40,66,pane);

      fr(bronze,x+6,49,40,3);
      fr(bronze,x+25,33,3,66);

      ov('rgba(5,17,24,.46)',x+6,33,40,10);
      ov('rgba(5,17,24,.37)',x+6,43,7,56);
      fr('#0e2027',x,105,52,6);
    }

    // Polished entrance surround and backlit transom.
    fr('#0c1d24',92,21,72,101);
    fr(silver,97,28,64,90);
    fr('#564b40',100,31,58,86);

    glass(103,33,52,16,{...pane,lit:1,cols:WARM});
    fr(silver,101,49,56,3);

    // Full-height glass entrance doors.
    for(const x of [101,130]){
      fr(bronze,x,53,27,63);
      glass(x+3,56,21,55,{...pane,lit:1,cols:WARM});
      fr(silver,x,53,2,63);
      fr(silver,x===101?120:135,74,3,22);
      fr('#d8c49d',x+2,111,23,4);
    }

    fr('#d4cfbe',94,117,68,4);
    fr('#6c7574',91,121,74,4);

    // Deep soffit and bronze fascia.
    fr('#354549',0,0,256,13);
    fr('#b4a085',0,10,256,3);
    fr('#18282e',0,13,256,10);

    // Four square stone columns with dark granite feet.
    for(const x of [8,76,164,232]){
      ov('rgba(7,17,23,.42)',x+16,23,8,91);

      fr('#776e62',x,13,16,109);
      fr('#ddd9ce',x,13,12,104);
      fr('#fff6de',x,13,3,104);

      fr('#465255',x-2,106,20,17);
      fr('#788183',x-2,106,4,17);
      fr('#1c2b30',x+14,106,4,17);
      fr(silver,x-2,105,20,3);
    }

    eaveShadow(13,23,.50);
    grime(9,.22);
  }
};

  /* --- stone civic / bank --- */
  F.civic = {
    ground: function () {
      blocks(0, H, 42.667, 16, '#eceae3', 'rgba(40,36,30,.42)', 'rgba(255,255,255,.55)');
      if (!LIT) { for (var y = 0; y < H; y += 16) vg(0, y + 9, W, 7, 'rgba(0,0,0,0)', 'rgba(0,0,0,.09)'); }
      speck(120, 0, 0, W, H, ['rgba(0,0,0,.04)', 'rgba(255,255,255,.2)'], .8, 2);
      // grand arched entrance with voussoirs
      var cx = 128, i;
      fbox('#f1efe8', 90, 10, 76, 110, 38);
      if (!LIT) {
        g.strokeStyle = 'rgba(40,36,30,.4)'; g.lineWidth = .9;
        for (i = 0; i <= 10; i++) { var a = PI + PI * i / 10; g.beginPath(); g.moveTo(cx + Math.cos(a) * 28, 48 + Math.sin(a) * 28); g.lineTo(cx + Math.cos(a) * 38, 48 + Math.sin(a) * 38); g.stroke(); }
        for (i = 0; i < 5; i++) { ov('rgba(40,36,30,.4)', 90, 48 + i * 14.4, 10, .9); ov('rgba(40,36,30,.4)', 156, 48 + i * 14.4, 10, .9); }
        box(90, 10, 76, 110, 38); g.strokeStyle = 'rgba(40,36,30,.45)'; g.lineWidth = 1; g.stroke();
      }
      poly('#f6f4ee', [cx - 6, 8, cx + 6, 8, cx + 4.5, 22, cx - 4.5, 22]); ov('rgba(0,0,0,.2)', cx - 4.5, 22, 9, 1);     // keystone
      fbox('#15120f', 100, 20, 56, 100, 28);
      glass(103, 23, 50, 26, { arch: 25, lit: 1 });
      for (i = 1; i < 6; i++) { var b = PI + PI * i / 6; ln('#6b5527', cx, 49, cx + Math.cos(b) * 25, 49 + Math.sin(b) * 25, 1); }
      ring('#6b5527', cx, 49, 12, 1); fr('#6b5527', 100, 48, 56, 3);
      fr('#4a3a1c', 104, 52, 23, 68); fr('#4a3a1c', 129, 52, 23, 68);                 // bronze doors
      for (i = 0; i < 3; i++) { panel(107, 55 + i * 21.5, 17, 18); panel(132, 55 + i * 21.5, 17, 18); }
      ov('rgba(255,220,150,.10)', 104, 52, 48, 68); circ('#d9b862', 125, 88, 1.5); circ('#d9b862', 131, 88, 1.5);
      ov('rgba(0,0,0,.45)', 100, 50.8, 56, 2);
      lamp(82, 54, 4); lamp(174, 54, 4);
      // flanking barred windows
      [26, 208].forEach(function (x) {
        win(x, 38, 22, 46, { px: 2, py: 3, t: 3, lit: x < 100 ? 1 : 0, trim: '#f3f1ea' });
        poly('#f6f4ee', [x + 7, 28, x + 15, 28, x + 14, 36, x + 8, 36]);
        for (var k = 0; k < 5; k++) fr('#141414', x + 2 + k * 4.5 - .5, 38, 1, 46);
        fr('#141414', x, 50, 22, 1); fr('#141414', x, 72, 22, 1);
      });
      // steps
      fr('#dedbd2', 78, 116, 100, 4); fr('#e8e5dc', 72, 120, 112, 4); fr('#d8d5cc', 66, 124, 124, 4);
      ov('rgba(0,0,0,.3)', 78, 119.4, 100, .7); ov('rgba(0,0,0,.3)', 72, 123.4, 112, .7); ov('rgba(255,255,255,.5)', 78, 116, 100, .7);
      fr('#f4f2ec', 0, 0, W, 7); ov('rgba(0,0,10,.4)', 0, 0, W, 1.3); ov('rgba(0,0,0,.4)', 0, 7, W, 1.3); eaveShadow(8, 12, .25);
      grime(20, .18);
    },
    upper: function () {
      blocks(0, H, 32, 12.8, '#efede6', 'rgba(40,36,30,.16)', null);
      speck(90, 0, 0, W, H, ['rgba(0,0,0,.035)', 'rgba(255,255,255,.2)'], .8, 2);
      [46, 174].forEach(function (x, n) {
        fr('#f6f4ee', x - 8, 9, 52, 5); ov('rgba(0,0,0,.3)', x - 8, 14, 52, 1.2);      // cornice lintel on consoles
        fr('#f6f4ee', x - 6, 14, 4, 8); fr('#f6f4ee', x + 38, 14, 4, 8);
        win(x, 20, 36, 84, { px: 2, py: 4, rail: 2, t: 3.5, lit: n, cur: n, trim: '#f6f4ee', sill: 0 });
        fr('#f6f4ee', x - 6, 104, 48, 3); ov('rgba(0,0,0,.28)', x - 6, 107, 48, 1);
        fr('#e9e6de', x - 4, 108, 44, 14);                                            // balustrade panel
        for (var k = 0; k < 7; k++) { ov('rgba(0,0,0,.32)', x - 1 + k * 6, 110, 2.4, 10); }
        fr('#f6f4ee', x - 6, 121, 48, 2.5);
      });
      fr('#f6f4ee', 0, 0, W, 9); ov('rgba(0,0,10,.4)', 0, 0, W, 1.3); dentils(4, 3, 4); ov('rgba(0,0,0,.35)', 0, 9, W, 1.2);
      fr('#f3f1ea', 0, 124, W, 4); ov('rgba(0,0,0,.25)', 0, 123.3, W, .7);
      column(0, 18, 9, 124, { flute: 1, cap: 2, base: 1 }); column(W, 18, 9, 124, { flute: 1, cap: 2, base: 1 });
      column(128, 18, 9, 124, { flute: 1, cap: 2, base: 1 });
    }
  };

  /* --- wharf shed / warehouse --- */
  function rollDoor(x, y, w, h, open, c) {
    fr('#3a3d40', x - 3, y - 5, w + 6, h + 5);
    fr(c, x, y, w, h);
    if (!LIT) {
      for (var yy = y; yy < y + h; yy += 3.2) { ov('rgba(0,0,0,.28)', x, yy, w, .9); ov('rgba(255,255,255,.22)', x, yy + .9, w, .8); }
      hg(x, y, w, h, 'rgba(0,0,0,.14)', 'rgba(0,0,0,0)');
    }
    if (open) {
      var oh = h * open;
      fr('#0c0d0f', x, y + h - oh, w, oh);
      if (!LIT) {
        ov('rgba(140,110,70,.35)', x + w * .12, y + h - oh * .55, w * .26, oh * .55); ov('rgba(120,95,60,.3)', x + w * .42, y + h - oh * .8, w * .2, oh * .8);
        ov('rgba(0,0,0,.3)', x + w * .12, y + h - oh * .28, w * .26, .8);
        vg(x, y + h - oh, w, oh * .5, 'rgba(0,0,0,.6)', 'rgba(0,0,0,0)');
      } else { blotLit(x + w * .5, y + h - oh * .4, w * .5, '255,190,110', .5); g.fillStyle = '#000'; g.fillRect(x - 3, y - 5, w + 6, h - oh + 5); g.fillRect(x - 60, y, 60, h); g.fillRect(x + w, y, 60, h); }
      fr('#55595d', x, y + h - oh - 2, w, 2.4);
    } else { fr('#55595d', x, y + h - 3, w, 3); fr('#1b1b1b', x + w / 2 - 4, y + h - 9, 8, 1.6); }
    ov('rgba(0,0,0,.45)', x, y, w, 2);
  }
  function bollard(x) { fr('#e7b416', x - 2.5, 104, 5, 24); for (var y = 107; y < 126; y += 7) fr('#1b1b1b', x - 2.5, y, 5, 3); circ('#e7b416', x, 104, 2.5); ov('rgba(0,0,0,.25)', x + 1, 104, 1.5, 24); }
  F.shed = {
    ground: function () {
      corrugated('#e6e7e4', 5.333);
      ov('rgba(0,0,0,.3)', 0, 64, W, 1); ov('rgba(255,255,255,.3)', 0, 65, W, .8);
      var i;
      for (i = 0; i < 16; i++) rustStreak(R() * W, 64 + R() * 4, 16 + R() * 34, 1.5 + R() * 3, .16 + R() * .2);
      for (i = 0; i < 10; i++) rustStreak(R() * W, 0, 12 + R() * 26, 1.5 + R() * 3, .12 + R() * .16);
      vg(0, 104, W, 24, 'rgba(130,66,30,0)', 'rgba(130,66,30,.42)');
      speck(60, 0, 106, W, 22, ['rgba(120,60,26,.3)', 'rgba(80,40,20,.25)'], 1, 3);
      rollDoor(8, 26, 90, 102, 0, '#c9cdc9');
      rollDoor(158, 26, 90, 102, .42, '#c9cdc9');
      // dock number plates (abstract)
      fr('#f1e9c9', 44, 8, 18, 11); scribble(47, 10.5, 12, 6, '#1d1d1d', 1);
      fr('#f1e9c9', 194, 8, 18, 11); scribble(197, 10.5, 12, 6, '#1d1d1d', 1);
      // personnel door with caged lamp
      fr('#3a3d40', 112, 46, 32, 82); fr('#7f8d94', 115, 49, 26, 79);
      glass(121, 56, 14, 16, { lit: 1 }); if (!LIT) { for (i = 1; i < 4; i++) { ov('rgba(200,200,200,.25)', 121 + i * 3.5, 56, .5, 16); ov('rgba(200,200,200,.25)', 121, 56 + i * 4, 14, .5); } }
      ov('rgba(0,0,0,.2)', 115, 100, 26, 28); fr('#c6c9ca', 136, 92, 3, 5); ov('rgba(0,0,0,.4)', 115, 49, 26, 1.5);
      rustStreak(118, 72, 30, 3, .3);
      lamp(128, 36, 3.6);
      fr('#d4281f', 148, 84, 6, 9); ov('rgba(255,255,255,.5)', 149.5, 86, 3, 2);       // fire-alarm box
      bollard(3); bollard(103); bollard(153); bollard(253);
      grime(14, .22);
    },
    upper: function () {
      corrugated('#e6e7e4', 5.333);
      ov('rgba(0,0,0,.3)', 0, 78, W, 1); ov('rgba(255,255,255,.3)', 0, 79, W, .8);
      var i, j;
      [20, 148].forEach(function (x) {
        fr('#35383a', x - 2, 28, 92, 36);
        for (i = 0; i < 6; i++) for (j = 0; j < 3; j++) {
          var k = R();
          if (k < .16) fr('#9aa4a2', x + i * 14.7 + .6, 30 + j * 10.7 + .6, 13.4, 9.5);                 // painted-over pane
          else glass(x + i * 14.7 + .6, 30 + j * 10.7 + .6, 13.4, 9.5, { p: .2, cols: SHEDLIT, c0: '#5c7078', c1: '#2a363c', c2: '#1a2226' });
          if (k > .9 && !LIT) poly('#0a0c0d', [x + i * 14.7 + 3, 32 + j * 10.7, x + i * 14.7 + 11, 34 + j * 10.7, x + i * 14.7 + 6, 39 + j * 10.7]);   // broken
        }
        fr('#35383a', x - 3, 64, 94, 2.2); ov('rgba(0,0,0,.3)', x - 3, 66.2, 94, 1.2);
        for (i = 0; i < 4; i++) rustStreak(x + 6 + R() * 78, 66, 22 + R() * 34, 2 + R() * 3, .22 + R() * .2);
      });
      fr('#55595c', 116, 34, 24, 26);                                                // louvered vent
      for (i = 0; i < 7; i++) { ov('rgba(0,0,0,.5)', 118, 36.5 + i * 3.3, 20, 1.5); ov('rgba(255,255,255,.2)', 118, 38 + i * 3.3, 20, .6); }
      rustStreak(120, 60, 40, 14, .2);
      for (i = 0; i < 10; i++) rustStreak(R() * W, 6, 10 + R() * 26, 1.5 + R() * 3, .12 + R() * .18);
      fr('#b9bcb9', 0, 0, W, 5); ov('rgba(0,0,10,.5)', 0, 0, W, 1.5); ov('rgba(0,0,0,.4)', 0, 5, W, 1.2); eaveShadow(6, 12, .3);
    }
  };

  /* --- bayou fishing camp --- */
  function boards(rot) {
    fr('#d9d6cd', 0, 0, W, H);
    if (LIT) { R(); R(); return; }
    var r = rng((R() * 4294967296) >>> 0), x = 0, w;
    while (x < W) {
      w = 10 + ((r() * 4) | 0) * 2; if (W - x - w < 10) w = W - x;
      var v = 196 + ((r() * 50) | 0), warm = r() * 10;
      g.fillStyle = 'rgb(' + (v + 2) + ',' + (v - warm * .4 | 0) + ',' + (v - warm * 1.6 | 0) + ')'; g.fillRect(x, 0, w, H);
      for (var k = 0; k < 4; k++) ov('rgba(60,50,40,' + (.05 + r() * .09).toFixed(2) + ')', x + 1.5 + r() * (w - 3), r() * 40, .6 + r() * .8, 50 + r() * 78);   // grain
      if (r() < .4) { var ky = 14 + r() * 96, kx = x + 3 + r() * (w - 6); g.fillStyle = 'rgba(70,50,35,.45)'; g.beginPath(); g.ellipse(kx, ky, 1.3, 2.2, 0, 0, PI * 2); g.fill(); ring('rgba(70,50,35,.25)', kx, ky, 3, .5); }
      ov('rgba(15,12,10,.75)', x, 0, 1.1, H); ov('rgba(255,255,255,.3)', x + 1.1, 0, .7, H);
      circ('#4a3b30', x + w / 2 + 1, 14, .7); circ('#4a3b30', x + w / 2 + 1, 70, .7); circ('#4a3b30', x + w / 2 + 1, 112, .7);
      if (r() < .5) rustStreak(x + w / 2 + .4, 14 + (r() < .5 ? 56 : 0), 10 + r() * 14, 1.2, .35);
      if (r() < .3 && rot) { var bh = 2 + r() * 5; ov('rgba(26,21,18,.8)', x + 1.1, 119.4 - bh, w - 1.1, bh); }                                        // rotted ends
      x += w;
    }
    vg(0, 70, W, 58, 'rgba(70,90,60,0)', 'rgba(70,90,60,.26)');                      // green damp
  }
  F.shack = {
    ground: function () {
      boards(1);
      // window with one crooked shutter
      win(52, 44, 38, 46, { px: 2, py: 2, t: 3, trim: '#cfc9bb', lit: 1, cols: [['#ffb85c', '#e07a26'], ['#ffc670', '#e88a30']], mw: 1.3 });
      g.save(); g.translate(40, 42); g.rotate(.13); shutter(-1, 0, 12, 50, '#3d5d63'); g.restore();
      circ('#2a2420', 95, 48, 1.2); circ('#2a2420', 95, 86, 1.2);                     // hinge pins of the missing one
      ov('rgba(0,0,0,.12)', 95, 44, 11, 46);
      // screen door
      g.save(); g.translate(170, 77); g.rotate(-.012); g.translate(-170, -77);
      fr('#1b1714', 148, 28, 44, 94);
      glass(150, 30, 40, 90, { lit: 1, cols: [['#a8702c', '#6e3c12']], c0: '#3a3a34', c1: '#25251f', c2: '#1a1a16' });
      if (!LIT) { g.fillStyle = 'rgba(160,160,150,.16)'; for (var i = 0; i < 40; i += 1.6) g.fillRect(150 + i, 30, .5, 90); for (i = 0; i < 90; i += 1.6) g.fillRect(150, 30 + i, 40, .5); }
      var dc = '#8ea39a';
      fr(dc, 150, 30, 40, 5); fr(dc, 150, 114, 40, 6); fr(dc, 150, 30, 5, 90); fr(dc, 185, 30, 5, 90); fr(dc, 150, 76, 40, 4.5);
      ln(dc, 154, 114, 186, 81, 2.6); ln(dc, 154, 76, 170, 35, 1.4); ln(dc, 186, 76, 170, 35, 1.4);
      speck(30, 150, 30, 40, 90, ['rgba(60,50,40,.35)', 'rgba(230,225,210,.3)'], .7, 1.8);
      circ('#2a2420', 183, 84, 1.3); g.restore();
      fr('#8a857a', 144, 122, 52, 2.4);
      // rusty tin patch and a net float on a nail
      g.save(); g.translate(224, 80); g.rotate(.05);
      fr('#a9a79f', -18, -20, 36, 40);
      if (!LIT) { for (var x = -18; x < 18; x += 4) { ov('rgba(0,0,0,.25)', x, -20, 1.2, 40); ov('rgba(255,255,255,.3)', x + 2.2, -20, 1, 40); } ov('rgba(150,72,28,.45)', -18, -6, 36, 26); ov('rgba(120,56,22,.4)', -18, 8, 36, 12); }
      circ('#2a2420', -15, -17, .9); circ('#2a2420', 15, -17, .9); circ('#2a2420', -15, 17, .9); circ('#2a2420', 15, 17, .9);
      g.restore();
      ln('#3b332b', 118, 40, 119, 54, .7); circ('#e2632a', 119, 59, 5); fr('#f1ece0', 114.2, 57.6, 9.6, 2.8); circ('#2a2420', 118, 40, 1);
      // eave with rafter tails; pilings below
      eaveShadow(5, 26, .5);
      fr('#8f897c', 0, 0, W, 5); ov('rgba(0,0,10,.55)', 0, 0, W, 1.6);
      for (x = 10; x < W; x += 32) { fr('#6f695e', x, 3, 5, 6); ov('rgba(0,0,0,.4)', x + 5, 4, 1.5, 6); }
      fr('#17130f', 0, 122, W, 6);
      for (x = 14; x < W; x += 64) { fr('#5d5348', x, 120, 9, 8); ov('rgba(255,255,255,.14)', x, 120, 1.5, 8); ov('rgba(40,70,40,.5)', x, 125, 9, 3); }
      fr('#9c968a', 0, 119.2, W, 2.8); ov('rgba(0,0,0,.4)', 0, 122, W, 1);
    },
    upper: function () {
      boards();
      win(108, 46, 40, 36, { px: 2, py: 2, t: 3, trim: '#cfc9bb', lit: 1, cols: [['#ffb85c', '#e07a26']], mw: 1.3 });
      g.save(); g.translate(152, 45); g.rotate(-.06); shutter(0, 0, 12, 39, '#3d5d63'); g.restore();
      eaveShadow(5, 26, .5);
      fr('#8f897c', 0, 0, W, 5); ov('rgba(0,0,10,.55)', 0, 0, W, 1.6);
      for (var x = 10; x < W; x += 32) { fr('#6f695e', x, 3, 5, 6); ov('rgba(0,0,0,.4)', x + 5, 4, 1.5, 6); }
    }
  };

  /* --- corner store / bar / po-boy shop --- */
  function bottle(x, y, h, c) { fr(c, x, y - h, 3, h); fr(c, x + .9, y - h - 2.6, 1.2, 2.6); ov('rgba(255,255,255,.35)', x + .4, y - h + 1, .7, h - 2); }
  F.store = {
    ground: function () {
      stucco('#f1eee7');
      var shop = [['#fff2c8', '#ffd98e'], ['#fff5d6', '#ffe0a0']], i, x;
      // tiled bulkhead
      fr('#e9e5d8', 0, 104, W, 24);
      if (!LIT) { for (x = 0; x < W; x += 8) for (i = 0; i < 3; i++) if (((x / 8) + i) & 1) ov('rgba(30,80,70,.75)', x, 106 + i * 6, 8, 6); ov('rgba(0,0,0,.3)', 0, 104, W, 1); ov('rgba(0,0,0,.25)', 0, 124, W, .8); }
      fr('#cfcabd', 0, 124.8, W, 3.2);
      // plate-glass windows
      [[8, 96], [152, 96]].forEach(function (b, n) {
        fr('#3b3f3c', b[0] - 2.5, 41.5, b[1] + 5, 64);
        glass(b[0], 44, b[1], 59, { p: 1, cols: shop, c0: '#5a7684', c1: '#2a3942', c2: '#1b252b' });
        if (LIT) { g.fillStyle = 'rgba(120,60,0,.35)'; g.fillRect(b[0], 86, b[1], 17); }
        // shelf of goods
        fr('#3a2e22', b[0], 96, b[1], 1.6);
        var cs = ['#5b7d3a', '#8a4b22', '#b7882c', '#3c6d7a', '#a33b2e'];
        for (x = b[0] + 4; x < b[0] + b[1] - 5; x += 4.6) if (R() > .25) bottle(x, 96, 7 + R() * 6, cs[(R() * 5) | 0]);
        fr('#b7a98c', b[0] + b[1] * .55, 97.6, 16, 5.4); fr('#9b8e74', b[0] + b[1] * .2, 97.6, 12, 5.4);
        // painted-on-glass sign blocks (abstract lettering)
        if (n === 0) {
          fr('#c8372b', b[0] + 8, 50, 46, 15); fr('#f4e6b6', b[0] + 10, 52, 42, 11); scribble(b[0] + 13, 54, 36, 7, '#c8372b', 1);
          fr('#f1c232', b[0] + 62, 49, 26, 26); ring('#c8372b', b[0] + 75, 62, 9, 2); scribble(b[0] + 66, 59.5, 18, 5, '#1d1d1d', 1);
          fr('#f4f1e4', b[0] + 10, 70, 30, 18); scribble(b[0] + 12, 72, 26, 14, '#27408b', 3);
        } else {
          fr('#f4f1e4', b[0] + 58, 68, 30, 20); scribble(b[0] + 60, 70, 26, 16, '#b02a20', 3);
          fr('#1f5f4c', b[0] + 56, 48, 34, 13); scribble(b[0] + 59, 50.5, 28, 8, '#f6e9bd', 1);
          neon('#ff3d9a', '#f0a6c4', function () { g.beginPath(); g.moveTo(b[0] + 10, 62); g.bezierCurveTo(b[0] + 12, 48, b[0] + 24, 48, b[0] + 22, 62); g.bezierCurveTo(b[0] + 20, 74, b[0] + 34, 74, b[0] + 34, 58); g.lineTo(b[0] + 34, 50); g.moveTo(b[0] + 40, 50); g.lineTo(b[0] + 40, 72); g.lineTo(b[0] + 48, 72); }, 1.4);
          neon('#35e0d0', '#a4dcd6', function () { g.beginPath(); g.rect(b[0] + 6, 45.5, 46, 31); }, 1.1);
        }
        ov('rgba(0,0,0,.42)', b[0], 44, b[1], 2.2);
      });
      // recessed door
      fr('#232624', 106, 40, 44, 85);
      vg(106, 40, 44, 85, 'rgba(0,0,0,.5)', 'rgba(0,0,0,0)');
      poly('#8d887b', [106, 125, 150, 125, 144, 118, 112, 118]);
      fr('#f3f0e6', 112, 46, 32, 72); glass(115, 49, 26, 9, { p: 1, cols: shop });
      fr('#2f5d50', 115, 61, 26, 57); glass(118, 64, 20, 32, { p: 1, cols: shop }); if (LIT) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(118, 64, 20, 32); }
      fr('#f4f1e4', 121, 70, 14, 8); scribble(122.5, 71.5, 11, 5, '#b02a20', 1);
      fr('#b8a56a', 115, 108, 26, 8); ov('rgba(255,255,255,.3)', 115, 108, 26, 1); fr('#c9c9c4', 137, 96, 1.6, 8);
      // awning: stripes, scalloped valance, shadow beneath
      eaveShadow(26, 26, .5);
      for (x = 0; x < W; x += 16) {
        var c = (x / 16) & 1 ? '#f4ead0' : '#bf3327';
        fr(c, x, 0, 16, 22);
        g.fillStyle = col((x / 16) & 1 ? '#e9dfc4' : '#a82a20'); g.beginPath(); g.moveTo(x, 21.5); g.lineTo(x + 16, 21.5); g.lineTo(x + 16, 26); g.arc(x + 8, 26, 8, 0, PI); g.closePath(); g.fill();
      }
      vg(0, 0, W, 22, 'rgba(0,0,10,.34)', 'rgba(255,255,255,.10)'); ov('rgba(0,0,0,.28)', 0, 21.5, W, 1);
      ov('rgba(0,0,10,.5)', 0, 0, W, 1.6);
      grime(12, .2);
    },
    upper: function () {
      stucco('#f1eee7');
      win(34, 36, 30, 62, { px: 2, py: 2, rail: 1, sh: 10, shc: '#2a3f4a', cur: 1, lit: 1, cap: 3.5, t: 2.2 });
      win(192, 36, 30, 62, { px: 2, py: 2, rail: 1, sh: 10, shc: '#2a3f4a', cur: 1, lit: 0, cap: 3.5, t: 2.2 });
      // faded hand-painted wall sign between the windows
      if (!LIT) {
        ov('rgba(176,52,40,.42)', 90, 44, 76, 44); ov('rgba(244,234,200,.6)', 93, 47, 70, 38);
        g.globalAlpha = .5; scribble(98, 51, 60, 12, '#8e2a22', 1); scribble(100, 67, 56, 14, '#2c3f6e', 2); g.globalAlpha = 1;
        speck(60, 90, 44, 76, 44, ['rgba(241,238,231,.55)'], 1, 3.5);
      } else { R(); R(); R(); }
      // bracketed cornice
      eaveShadow(11, 20, .4);
      fr('#f6f3eb', 0, 0, W, 11); ov('rgba(0,0,10,.5)', 0, 0, W, 1.6); ov('rgba(0,0,0,.4)', 0, 11, W, 1.2); ov('rgba(0,0,0,.12)', 0, 5.5, W, .7);
      for (var x = 8; x < W; x += 16) { fr('#f6f3eb', x - 1.8, 5, 3.6, 12); ov('rgba(0,0,0,.3)', x + 1.8, 6, 1.2, 11); ov('rgba(0,0,0,.25)', x - 1.8, 17, 3.6, .8); }
      fr('#e6e2d8', 0, 124, W, 4); ov('rgba(0,0,0,.25)', 0, 123.3, W, .7);
    }
  };

  /* --- roadhouse / supper club --- */
  function cmu() {
    fr('#4a4550', 0, 0, W, H);
    if (LIT) { R(); R(); return; }
    var r = rng((R() * 4294967296) >>> 0), row = 0;
    for (var y = 0; y < H; y += 8, row++) {
      for (var x = (row & 1) ? -16 : 0; x < W; x += 32) {
        ov('rgba(0,0,0,' + (r() * .16).toFixed(3) + ')', x, y, 32, 8);
        ov('rgba(0,0,0,.42)', x, y, .9, 8); ov('rgba(255,255,255,.07)', x + .9, y, .7, 8);
      }
      ov('rgba(0,0,0,.42)', 0, y, W, .9); ov('rgba(255,255,255,.08)', 0, y + .9, W, .7);
    }
    speck(200, 0, 0, W, H, ['rgba(0,0,0,.10)', 'rgba(255,255,255,.05)'], .7, 1.6);
  }
  F.roadhouse = {
    ground: function () {
      cmu();
      vg(0, 92, W, 36, 'rgba(0,0,0,0)', 'rgba(0,0,0,.4)');
      // padded door under a little canopy
      fr('#17151a', 98, 30, 60, 98); fr('#c9a44c', 101, 33, 54, 95);
      fr('#7d1626', 103, 35, 50, 93);
      if (!LIT) {
        g.save(); g.beginPath(); g.rect(103, 35, 50, 82); g.clip();
        g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1;
        for (var i = -8; i < 16; i++) { g.beginPath(); g.moveTo(103 + i * 12.5, 35); g.lineTo(103 + i * 12.5 + 82, 117); g.moveTo(103 + i * 12.5, 35); g.lineTo(103 + i * 12.5 - 82, 117); g.stroke(); }
        g.strokeStyle = 'rgba(255,150,160,.2)'; g.lineWidth = .6;
        for (i = -8; i < 16; i++) { g.beginPath(); g.moveTo(104 + i * 12.5, 35); g.lineTo(104 + i * 12.5 + 82, 117); g.stroke(); }
        g.restore();
        for (var yy = 35; yy <= 117; yy += 12.5) for (var xx = 103 + ((Math.round((yy - 35) / 12.5) & 1) ? 6.25 : 0); xx <= 153; xx += 12.5) circ('#e0bf6a', xx, yy, 1);
      }
      fr('#c9a44c', 103, 117, 50, 11); ov('rgba(255,255,255,.3)', 103, 117, 50, 1); ov('rgba(0,0,0,.25)', 103, 124, 50, 4);
      poly('#c9a44c', [128, 48, 137, 60, 128, 72, 119, 60]);                          // diamond porthole
      g.save(); g.beginPath(); g.moveTo(128, 50.5); g.lineTo(135, 60); g.lineTo(128, 69.5); g.lineTo(121, 60); g.closePath(); g.clip();
      glass(119, 48, 18, 24, { p: 1, cols: [['#ffb04a', '#ff7a2a']] }); g.restore();
      fr('#c9a44c', 147, 78, 2.4, 14);
      fr('#17151a', 90, 22, 76, 9); ov('rgba(255,255,255,.12)', 90, 22, 76, 1); eaveShadow(31, 12, .5);
      if (LIT) { blotLit(128, 34, 30, '255,150,70', .5); g.fillStyle = '#000'; g.fillRect(90, 22, 76, 9); }
      // neon: cocktail glass + running tube lines
      neon('#31e6d6', '#9fded8', function () { g.beginPath(); g.moveTo(196, 50); g.lineTo(232, 50); g.lineTo(214, 72); g.closePath(); g.moveTo(214, 72); g.lineTo(214, 92); g.moveTo(204, 93); g.lineTo(224, 93); }, 1.6);
      neon('#ff3d9a', '#efa5c4', function () { g.beginPath(); g.arc(220, 46, 3.2, 0, PI * 2); g.moveTo(218, 44); g.lineTo(208, 62); }, 1.3);
      neon('#ffd23f', '#eedc9a', function () { g.beginPath(); g.moveTo(26, 52); g.lineTo(34, 44); g.lineTo(42, 52); g.lineTo(50, 44); g.lineTo(58, 52); g.lineTo(66, 44); g.lineTo(74, 52); }, 1.3);
      fr('#17151a', 22, 60, 58, 22); if (!LIT) { ov('rgba(255,255,255,.08)', 22, 60, 58, 1); scribble(26, 64, 50, 14, '#d8d2c2', 2); }
      neon('#ff3d9a', '#efa5c4', function () { g.beginPath(); g.moveTo(-4, 13); g.lineTo(W + 4, 13); }, 1.7);
      neon('#31e6d6', '#9fded8', function () { g.beginPath(); g.moveTo(-4, 18.5); g.lineTo(W + 4, 18.5); }, 1.4);
      fr('#2a262e', 0, 0, W, 5); ov('rgba(0,0,0,.5)', 0, 5, W, 1.2);
      fr('#2e2a30', 0, 123, W, 5); ov('rgba(255,255,255,.06)', 0, 123, W, .8);
    },
    upper: function () {
      cmu();
      fr('#2a262e', 0, 0, W, 7); ov('rgba(255,255,255,.1)', 0, 0, W, 1); ov('rgba(0,0,0,.5)', 0, 7, W, 1.4);     // parapet cap
      fr('#5a5660', 180, 50, 30, 22); for (var i = 0; i < 6; i++) ov('rgba(0,0,0,.45)', 182, 52.5 + i * 3.2, 26, 1.5);                     // vent
      rustStreak(184, 72, 30, 22, .14);
      fr('#3a363e', 60, 20, 3, 108); ov('rgba(255,255,255,.1)', 60, 20, .8, 108); fr('#3a363e', 58, 18, 7, 4);                             // conduit
      neon('#ff3d9a', '#efa5c4', function () { g.beginPath(); g.moveTo(-4, 112); g.lineTo(W + 4, 112); }, 1.7);
      neon('#31e6d6', '#9fded8', function () { g.beginPath(); g.moveTo(-4, 117.5); g.lineTo(W + 4, 117.5); }, 1.4);
    }
  };

  /* --- cathedral --- */
  var STAINED = ['#c2402e', '#2e58a8', '#d9a52c', '#3f8a55', '#7c3f97', '#e07a2a', '#3aa0b8'];
  function stainedWin(x, y, w, h, seed) {
    var ar = w / 2, r = rng(seed), tc = '#f4f1e8', i, j;
    fbox('#dcd8cc', x - 5, y - 5, w + 10, h + 5, ar + 5); fbox(tc, x - 3.5, y - 3.5, w + 7, h + 3.5, ar + 3.5);
    if (!LIT) { box(x - 5, y - 5, w + 10, h + 5, ar + 5); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = .8; g.stroke(); }
    box(x, y, w, h, ar); g.fillStyle = LIT ? '#1a1206' : '#151c26'; g.fill();
    g.save(); box(x, y, w, h, ar); g.clip();
    var cw = w / 4, ch = 7;
    for (j = 0; j * ch < h; j++) for (i = 0; i < 4; i++) {
      var k = r(), c = STAINED[(r() * STAINED.length) | 0], edge = (i === 0 || i === 3);
      if (LIT) { g.globalAlpha = edge ? .95 : (k < .5 ? .95 : .75); g.fillStyle = edge ? c : (k < .5 ? '#ffd98a' : c); }
      else { g.globalAlpha = edge ? .62 : (k < .5 ? .16 : .5); g.fillStyle = edge ? c : (k < .5 ? '#9fb4c6' : c); }
      g.fillRect(x + i * cw + .5, y + j * ch + .5, cw - 1, ch - 1);
    }
    g.globalAlpha = 1;
    // central medallion
    g.fillStyle = LIT ? '#fff0b8' : 'rgba(210,190,120,.5)'; g.beginPath(); g.arc(x + w / 2, y + ar + 12, w * .26, 0, PI * 2); g.fill();
    g.fillStyle = LIT ? '#d03a2a' : 'rgba(170,50,40,.7)'; g.beginPath(); g.arc(x + w / 2, y + ar + 12, w * .13, 0, PI * 2); g.fill();
    g.fillStyle = LIT ? '#000' : 'rgba(0,0,0,.4)'; g.fillRect(x, y, w, 2); g.fillRect(x, y, 1.4, h);
    g.restore();
    fr('#1b1b1e', x + w / 2 - .7, y + 2, 1.4, h - 2); fr('#1b1b1e', x, y + ar, w, 1.2); fr('#1b1b1e', x, y + ar + (h - ar) * .5, w, 1.2);
    fr(tc, x - 6, y + h, w + 12, 3.5); ov('rgba(0,0,0,.3)', x - 6, y + h + 3.5, w + 12, 1.5);
  }
  function ashlarLines() {
    if (LIT) return;
    for (var y = 0, row = 0; y < H; y += 16, row++) {
      ov('rgba(90,80,60,.13)', 0, y, W, .8);
      for (var x = (row & 1) ? 16 : 0; x < W; x += 32) ov('rgba(90,80,60,.11)', x, y, .8, 16);
    }
  }
  function pilaster(cx, y0, y1) {
    hg(cx + 8, y0, 6, y1 - y0, 'rgba(0,0,10,.18)', 'rgba(0,0,10,0)');
    fr('#f7f5ee', cx - 8, y0, 16, y1 - y0); ov('rgba(255,255,255,.6)', cx - 8, y0, 1.2, y1 - y0); ov('rgba(0,0,0,.12)', cx + 6.5, y0, 1.5, y1 - y0);
  }
  F.cathedral = {
    ground: function () {
      stucco('#f3f0e8'); ashlarLines();
      fr('#e2ded3', 0, 104, W, 24); ov('rgba(0,0,0,.25)', 0, 104, W, 1); ov('rgba(255,255,255,.5)', 0, 105, W, .8);
      if (!LIT) for (var x = 0; x < W; x += 32) { ov('rgba(0,0,0,.2)', x, 104, .9, 24); ov('rgba(0,0,0,.14)', x + 16, 116, .9, 12); } ov('rgba(0,0,0,.16)', 0, 116, W, .8);
      pilaster(0, 0, 128); pilaster(W, 0, 128);
      // portal
      fbox('#dcd8cc', 92, 12, 72, 116, 36); fbox('#f4f1e8', 96, 16, 64, 112, 32);
      if (!LIT) { box(92, 12, 72, 116, 36); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = .8; g.stroke(); }
      fbox('#1c1612', 102, 22, 52, 106, 26);
      g.save(); box(104, 24, 48, 24, 24); g.clip(); stainedPane(104, 24, 48, 24); g.restore();
      fr('#f4f1e8', 102, 48, 52, 3.5);
      fr('#5a3a22', 104, 52, 23.4, 76); fr('#5a3a22', 128.6, 52, 23.4, 76);
      if (!LIT) { for (var i = 0; i < 6; i++) { ov('rgba(0,0,0,.22)', 104 + i * 4, 52, .7, 76); ov('rgba(0,0,0,.22)', 128.6 + i * 4, 52, .7, 76); } }
      [62, 86, 112].forEach(function (y) { fr('#16130f', 104, y, 18, 2); fr('#16130f', 134, y, 18, 2); circ('#16130f', 122, y + 1, 1.6); circ('#16130f', 134, y + 1, 1.6); });
      ring('#16130f', 124, 94, 2.2, 1); ring('#16130f', 132, 94, 2.2, 1); ov('rgba(0,0,0,.5)', 102, 51.5, 52, 2);
      fr('#d9d5ca', 88, 122, 80, 3); fr('#e4e0d6', 82, 125, 92, 3); ov('rgba(0,0,0,.28)', 88, 124.6, 80, .7);
      lamp(80, 56, 3.6); lamp(176, 56, 3.6);
      stainedWin(32, 34, 22, 64, 11); stainedWin(202, 34, 22, 64, 23);
      fr('#f7f5ee', 0, 0, W, 6); ov('rgba(0,0,0,.3)', 0, 6, W, 1.2); ov('rgba(0,0,10,.4)', 0, 0, W, 1.2);
      grime(22, .16);
    },
    upper: function () {
      stucco('#f3f0e8'); ashlarLines();
      stainedWin(48, 14, 32, 100, 101); stainedWin(176, 14, 32, 100, 202);
      pilaster(0, 0, 128); pilaster(W, 0, 128); pilaster(128, 0, 128);
      fr('#f7f5ee', 0, 0, W, 8); ov('rgba(0,0,10,.4)', 0, 0, W, 1.3); ov('rgba(0,0,0,.3)', 0, 8, W, 1.2); eaveShadow(9, 12, .25);
      if (!LIT) for (var x = 4; x < W; x += 8) { g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.arc(x, 9, 3, 0, PI); g.fill(); }     // corbel table
      fr('#f7f5ee', 0, 123, W, 5); ov('rgba(0,0,0,.25)', 0, 122.2, W, .8);
    }
  };
  function stainedPane(x, y, w, h) {
    var r = rng(77), i, j;
    g.fillStyle = LIT ? '#1a1206' : '#151c26'; g.fillRect(x, y, w, h);
    for (j = 0; j < h; j += 6) for (i = 0; i < w; i += 6) {
      var c = STAINED[(r() * STAINED.length) | 0], k = r();
      g.globalAlpha = LIT ? .9 : .5; g.fillStyle = (LIT && k < .4) ? '#ffd98a' : c; g.fillRect(x + i + .5, y + j + .5, 5, 5);
    }
    g.globalAlpha = 1;
  }

  /* --- World's Fair pavilion --- */
  var PK = '#ff4f9a', TL = '#18b8ac', YL = '#ffd21f', BK = '#1c1c22';
  function pavPanels() {
    fr('#f7f7f4', 0, 0, W, H);
    if (LIT) return;
    for (var x = 0; x < W; x += 32) { ov('rgba(0,0,20,.14)', x, 0, .8, H); ov('rgba(255,255,255,.7)', x + .8, 0, .7, H); }
    ov('rgba(0,0,20,.14)', 0, 0, W, .8); ov('rgba(0,0,20,.14)', 0, 64, W, .8); ov('rgba(255,255,255,.7)', 0, 64.8, W, .7);
    speck(60, 0, 0, W, H, ['rgba(0,0,0,.025)'], 1, 3);
  }
  function squiggle(x, y, n, c, lw) {
    g.strokeStyle = col(c); g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y);
    for (var i = 0; i < n; i++) g.lineTo(x + (i + 1) * 6, y + ((i & 1) ? 0 : -6));
    g.stroke(); g.lineCap = 'butt';
  }
  F.pavilion = {
    ground: function () {
      pavPanels();
      var x, i;
      // stepped yellow base stripe and teal dado
      fr(TL, 0, 100, W, 7); fr(YL, 0, 112, W, 16); ov('rgba(0,0,0,.2)', 0, 112, W, .8);
      for (x = 0; x < W; x += 16) fr(BK, x, 122, 8, 6);
      // portal: teal frame, pink lintel, glass doors
      fr(TL, 92, 22, 72, 106); fr(PK, 84, 12, 88, 12); ov('rgba(0,0,0,.3)', 84, 24, 88, 1.4);
      for (x = 88; x < 170; x += 8) poly(YL, [x, 22, x + 4, 14, x + 8, 22]);
      glass(100, 30, 56, 98, { p: 1, cols: [['#fff4cf', '#ffe09a']], c0: '#5b7f92', c1: '#27363f', c2: '#18222a' });
      fr('#e9e9e6', 127, 30, 2, 98); fr('#e9e9e6', 100, 52, 56, 1.6); fr('#e9e9e6', 113.5, 30, 1.2, 22); fr('#e9e9e6', 141.5, 30, 1.2, 22);
      fr(YL, 121, 84, 2, 14); fr(YL, 133, 84, 2, 14);
      ov('rgba(0,0,0,.4)', 100, 30, 56, 2);
      // striped pink columns
      [76, 180].forEach(function (cx) {
        hg(cx + 6, 24, 8, 104, 'rgba(0,0,20,.22)', 'rgba(0,0,20,0)');
        fr(PK, cx - 6, 24, 12, 104); for (i = 0; i < 7; i++) fr('#ffffff', cx - 6, 30 + i * 15, 12, 5);
        hg(cx - 6, 24, 12, 104, 'rgba(255,255,255,.2)', 'rgba(0,0,30,.25)');
        circ(YL, cx, 19, 7); ov('rgba(0,0,0,.2)', cx - 6, 24, 12, 1.2);
      });
      // super-graphics on the side panels
      poly(PK, [8, 96, 36, 40, 64, 96]); poly('#ffffff', [22, 96, 36, 68, 50, 96]);
      circ(TL, 50, 36, 11); circ('#f7f7f4', 50, 36, 5);
      squiggle(6, 24, 5, BK, 2);
      fr(YL, 196, 34, 22, 22); fr(BK, 200, 38, 22, 22); fr(TL, 204, 42, 22, 22);
      for (i = 0; i < 6; i++) poly(PK, [196 + i * 9, 96, 202 + i * 9, 96, 212 + i * 9, 72, 206 + i * 9, 72]);
      squiggle(218, 22, 5, PK, 2);
      for (i = 0; i < 4; i++) circ(BK, 12 + (i % 2) * 6, 58 + i * 5, 1.4);
      ov('rgba(0,0,10,.35)', 0, 0, W, 1.4); eaveShadow(1, 10, .2);
      grime(8, .08);
    },
    upper: function () {
      pavPanels();
      var x, i;
      // running teal band with yellow pinstripe, checker strip under the cap
      fr(TL, 0, 84, W, 14); fr(YL, 0, 101, W, 3); fr(PK, 0, 107, W, 1.6);
      for (x = 0; x < W; x += 8) { fr(BK, x, 4, 4, 4); fr(BK, x + 4, 8, 4, 4); }
      fr(BK, 0, 3, W, 1); fr(BK, 0, 12, W, 1);
      // big shapes
      g.fillStyle = col(PK); g.beginPath(); g.moveTo(16, 84); g.arc(48, 84, 32, PI, 0); g.closePath(); g.fill();
      g.fillStyle = col('#f7f7f4'); g.beginPath(); g.arc(48, 84, 19, PI, 0); g.closePath(); g.fill();
      g.fillStyle = col(YL); g.beginPath(); g.arc(48, 84, 9, PI, 0); g.closePath(); g.fill();
      poly(YL, [104, 76, 124, 24, 144, 76]); poly(BK, [118, 76, 124, 60, 130, 76]);
      for (i = 0; i < 5; i++) fr(i & 1 ? TL : PK, 162, 24 + i * 9, 54 - i * 8, 5);
      squiggle(92, 118, 12, PK, 2.2); squiggle(176, 124, 10, TL, 2);
      circ(BK, 236, 34, 9); circ(YL, 236, 34, 5);
      // little square windows
      [[228, 54], [228, 68], [12, 22], [26, 22]].forEach(function (p) { fr(BK, p[0] - 1.5, p[1] - 1.5, 13, 13); glass(p[0], p[1], 10, 10, { p: .75, cols: [['#fff4cf', '#ffe09a'], ['#ffd0ea', '#ff9ccf'], ['#c8fff6', '#7fe8dc']] }); });
      for (i = 0; i < 5; i++) circ(BK, 150 + i * 6, 112, 1.3);
      fr('#e6e6e2', 0, 124.5, W, 3.5); ov('rgba(0,0,0,.2)', 0, 124, W, .7);
    }
  };

  var FACADES = {};
  function facade(kind) {
    var f = FACADES[kind];
    if (f) return f;
    var k = F[kind] ? kind : 'store', d = F[k], c;
    f = { storey: 30 };
    var G0 = window.G || {}, ds = G0.lowSpec ? 2 : G0.coarse ? 3 : 4;                 // sharper facades where the device can afford them
    c = begin(W, H, ds, k + ':g', false); d.ground(); f.ground = tex(c);
    c = begin(W, H, ds, k + ':u', false); d.upper(); f.upper = tex(c);
    c = begin(W, H, LIT_SCALE, k + ':g', true); d.ground(); f.groundLit = tex(c);
    c = begin(W, H, LIT_SCALE, k + ':u', true); d.upper(); f.upperLit = tex(c);
    FACADES[kind] = f;
    return f;
  }

  /* ================= ROOFS (128x128, tile in both directions) ================= */
  var ROOFS = {}, RN = 128;
  function wr(c, x, y, w, h) {                       // rect wrapped at right/bottom edges
    g.fillStyle = c; g.fillRect(x, y, w, h);
    var ox = x + w > RN, oy = y + h > RN;
    if (ox) g.fillRect(x - RN, y, w, h);
    if (oy) g.fillRect(x, y - RN, w, h);
    if (ox && oy) g.fillRect(x - RN, y - RN, w, h);
  }
  var RF = {
    slate: function () {
      fr('#8b9097', 0, 0, RN, RN);
      var row = 0, x, y, v, k;
      for (y = 0; y < RN; y += 8, row++) for (x = (row & 1) ? -4 : 0; x < RN; x += 8) {
        v = 128 + ((R() * 44) | 0); k = R();
        g.fillStyle = k < .1 ? 'rgb(' + (v - 6) + ',' + (v - 14) + ',' + (v + 4) + ')' : k < .18 ? 'rgb(' + (v - 12) + ',' + v + ',' + (v - 8) + ')' : 'rgb(' + (v - 4) + ',' + v + ',' + (v + 8) + ')';
        g.fillRect(x, y, 8, 8);
        ov('rgba(0,0,0,.34)', x, y, .9, 8); ov('rgba(255,255,255,.16)', x + .9, y + 1.4, .6, 6.6);
        if (k > .93) ov('rgba(0,0,0,.2)', x + 2, y + 2 + R() * 3, 4, .6);
      }
      for (y = 0; y < RN; y += 8) { ov('rgba(0,0,0,.45)', 0, y, RN, 1.3); ov('rgba(255,255,255,.22)', 0, y + 7.2, RN, .8); }
      for (k = 0; k < 6; k++) blot(R() * RN, R() * RN, 18 + R() * 16, 10 + R() * 10, '60,80,60', .1);
    },
    tar: function () {
      fr('#6c6a68', 0, 0, RN, RN);
      var i, x, y, w, h;
      for (i = 0; i < 7; i++) blot(R() * RN, R() * RN, 20 + R() * 22, 14 + R() * 16, i & 1 ? '20,18,16' : '150,146,138', .22);
      speck(900, 0, 0, RN, RN, ['rgba(215,210,200,.5)', 'rgba(30,28,26,.5)', 'rgba(150,140,125,.5)', 'rgba(95,92,88,.6)'], .7, 1.5);
      for (y = 32; y <= RN; y += 32) { ov('rgba(15,14,13,.5)', 0, y - 1, RN, 1.6); ov('rgba(255,255,255,.08)', 0, y + .6, RN, .7); }   // roll seams
      for (i = 0; i < 2; i++) {                     // patches with tar-mopped edges
        x = R() * RN; y = R() * RN; w = 14 + R() * 18; h = 10 + R() * 14;
        wr(i & 1 ? 'rgba(52,50,48,.6)' : 'rgba(122,118,112,.5)', x, y, w, h);
        wr('rgba(16,15,14,.6)', x - 1, y - 1, w + 2, 1.6); wr('rgba(16,15,14,.6)', x - 1, y + h - .6, w + 2, 1.6);
        wr('rgba(16,15,14,.6)', x - 1, y, 1.6, h); wr('rgba(16,15,14,.6)', x + w - .6, y, 1.6, h);
      }
      for (i = 0; i < 4; i++) { x = R() * RN; y = R() * RN; blot(x, y, 12 + R() * 10, 8 + R() * 6, '25,30,28', .4); blot(x, y, 16 + R() * 8, 11 + R() * 5, '190,180,150', .1); }   // ponding
    },
    tin: function () {
      fr('#c3c7c8', 0, 0, RN, RN);
      var x, y, i;
      for (x = 0; x < RN; x += 8) {
        ov('rgba(0,0,0,.30)', x, 0, 1.6, RN); ov('rgba(0,0,0,.12)', x + 1.6, 0, 1.6, RN);
        ov('rgba(255,255,255,.42)', x + 4.4, 0, 1.8, RN); ov('rgba(255,255,255,.14)', x + 6.2, 0, 1, RN);
      }
      for (y = 0; y < RN; y += 64) { ov('rgba(0,0,0,.4)', 0, y, RN, 1.2); ov('rgba(255,255,255,.3)', 0, y + 1.2, RN, .8); for (x = 4; x < RN; x += 16) { g.fillStyle = '#5d6163'; g.fillRect(x - .7, y + 3.2, 1.6, 1.6); } }
      for (i = 0; i < 9; i++) blot(R() * RN, R() * RN, 8 + R() * 16, 10 + R() * 22, '150,74,30', .3 + R() * .25);
      for (i = 0; i < 26; i++) { x = R() * RN; y = R() * RN; var l = 8 + R() * 26; var gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(140,66,26,.5)'); gr.addColorStop(1, 'rgba(140,66,26,0)'); wr(gr, x, y, 1.5 + R() * 2.5, Math.min(l, RN - y)); }
      speck(120, 0, 0, RN, RN, ['rgba(120,58,24,.35)', 'rgba(255,255,255,.2)'], .7, 1.8);
    },
    shingle: function () {
      fr('#8a6a50', 0, 0, RN, RN);
      var row = 0, x, y, v;
      for (y = 0; y < RN; y += 6.4, row++) for (x = (row & 1) ? -8 : 0; x < RN; x += 16) {
        v = (R() * 40) | 0;
        g.fillStyle = 'rgb(' + (120 + v) + ',' + (92 + v * .8 | 0) + ',' + (68 + v * .6 | 0) + ')'; g.fillRect(x, y, 16, 6.4);
        ov('rgba(0,0,0,.4)', x, y + 2, .9, 4.4);
      }
      speck(1100, 0, 0, RN, RN, ['rgba(40,28,18,.35)', 'rgba(210,180,150,.3)', 'rgba(90,60,40,.35)'], .6, 1.2);
      for (y = 0; y < RN; y += 6.4) { ov('rgba(0,0,0,.42)', 0, y, RN, 1.1); ov('rgba(255,235,210,.14)', 0, y + 5.5, RN, .8); }
      for (v = 0; v < 5; v++) blot(R() * RN, R() * RN, 20 + R() * 14, 12 + R() * 10, '40,30,24', .14);
    },
    tile: function () {
      fr('#c9714a', 0, 0, RN, RN);
      var x, y, v;
      for (x = 0; x < RN; x += 8) for (y = 0; y < RN; y += 16) {
        v = (R() * 44) | 0;
        g.fillStyle = 'rgb(' + (178 + v) + ',' + (92 + v * .7 | 0) + ',' + (58 + v * .5 | 0) + ')'; g.fillRect(x, y, 8, 16);
        if (R() < .12) ov('rgba(70,80,50,.2)', x, y, 8, 16);
      }
      for (x = 0; x < RN; x += 8) {                 // barrel shading
        ov('rgba(40,10,0,.5)', x, 0, 1.2, RN); ov('rgba(40,10,0,.22)', x + 1.2, 0, 1.2, RN);
        ov('rgba(255,225,190,.38)', x + 3.6, 0, 1.6, RN); ov('rgba(40,10,0,.16)', x + 6.4, 0, 1.6, RN);
      }
      for (y = 0; y < RN; y += 16) { ov('rgba(40,10,0,.5)', 0, y, RN, 1.4); ov('rgba(255,225,190,.3)', 0, y + 1.4, RN, .9); vg(0, y + 9, RN, 7, 'rgba(40,10,0,0)', 'rgba(40,10,0,.2)'); }
    }
  };
  function roof(kind) {
    var t = ROOFS[kind];
    if (t) return t;
    var k = RF[kind] ? kind : 'tar', c = begin(RN, RN, (window.G && window.G.lowSpec) ? 1 : 2, 'roof:' + k, false);
    RF[k]();
    return (ROOFS[kind] = tex(c));
  }

  /* ================= WATER (128x128) ================= */
  var WATERS = {};
  function swirl(n, cols, lenMin, lenMax, amp, lw) {
    for (var i = 0; i < n; i++) {
      var x = R() * RN, y = R() * RN, l = lenMin + R() * (lenMax - lenMin), a = (R() - .5) * amp, b = (R() - .5) * amp, c = cols[(R() * cols.length) | 0], w = lw * (.5 + R());
      g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round';
      for (var dx = -RN; dx <= RN; dx += RN) for (var dy = -RN; dy <= RN; dy += RN) {
        if (x + dx + l < 0 || x + dx > RN || y + dy < -amp || y + dy > RN + amp) continue;
        g.beginPath(); g.moveTo(x + dx, y + dy);
        g.bezierCurveTo(x + dx + l * .33, y + dy + a, x + dx + l * .66, y + dy + b, x + dx + l, y + dy + (a + b) * .3); g.stroke();
      }
    }
    g.lineCap = 'butt';
  }
  function water(kind) {
    var t = WATERS[kind];
    if (t) return t;
    var lake = kind === 'lake', c = begin(RN, RN, 1, 'water:' + kind, false), i;
    if (lake) {
      fr('#5f8482', 0, 0, RN, RN);
      for (i = 0; i < 8; i++) blot(R() * RN, R() * RN, 26 + R() * 24, 14 + R() * 12, i & 1 ? '60,96,110' : '108,134,112', .3);
      swirl(150, ['rgba(40,66,70,.4)', 'rgba(52,80,86,.35)'], 6, 18, 5, 1.6);
      swirl(120, ['rgba(196,216,208,.38)', 'rgba(170,198,196,.3)'], 4, 12, 4, .9);
      swirl(26, ['rgba(232,240,232,.5)'], 3, 7, 2, .7);
    } else {
      fr('#9a7a54', 0, 0, RN, RN);
      for (i = 0; i < 9; i++) blot(R() * RN, R() * RN, 30 + R() * 26, 10 + R() * 12, i & 1 ? '120,92,58' : '176,146,104', .34);
      swirl(46, ['rgba(112,84,52,.3)', 'rgba(128,98,62,.28)'], 40, 110, 22, 3.2);
      swirl(40, ['rgba(196,168,126,.3)', 'rgba(182,152,110,.28)'], 36, 100, 18, 2);
      swirl(26, ['rgba(222,200,160,.3)'], 14, 40, 8, .8);
      swirl(14, ['rgba(84,62,40,.3)'], 20, 50, 10, 1);
    }
    return (WATERS[kind] = tex(c));
  }

  /* ================= SKY ================= */
  // hour, top, horizon, fog, sun/moon colour, sunI, ambI, night
  var KEYS = [
    [0.0, 0x0a0b26, 0x2e1a48, 0x1c1532, 0x8fa2dc, 0.18, 0.28, 1],
    [5.0, 0x0b0d2a, 0x331c4c, 0x1e1634, 0x8fa2dc, 0.18, 0.28, 1],
    [5.4, 0x1a1f4a, 0x7a3f62, 0x4a2f50, 0xb39ad0, 0.08, 0.31, 0.85],
    [5.9, 0x34457e, 0xf08a70, 0xa8707c, 0xffa070, 0.34, 0.42, 0.5],
    [6.5, 0x5f8fcf, 0xffcf9c, 0xe9bfa6, 0xffd49a, 0.72, 0.62, 0.12],
    [7.0, 0x5c9ade, 0xf6e2c4, 0xdcd0c6, 0xffe6ba, 0.9, 0.74, 0],
    [9.0, 0x4f9ae6, 0xc4def2, 0xb4d0e8, 0xfff4de, 1.08, 0.9, 0],
    [12.5, 0x58a4ec, 0xcfe4f4, 0xbcd6ea, 0xfffbf0, 1.2, 1.0, 0],
    [16.0, 0x5298e0, 0xdfe6dc, 0xc6d6da, 0xfff2d4, 1.08, 0.92, 0],
    [17.5, 0x4f80cc, 0xffd29a, 0xe6c6a4, 0xffd08c, 0.92, 0.78, 0],
    [18.4, 0x4c62b0, 0xff9c5e, 0xe89a72, 0xff9c54, 0.68, 0.6, 0.12],
    [19.1, 0x343784, 0xf0668a, 0xb0607e, 0xff7068, 0.36, 0.45, 0.45],
    [19.75, 0x1c1c50, 0x8a3c72, 0x54305a, 0xc08ac0, 0.08, 0.33, 0.8],
    [20.5, 0x0c0d2c, 0x3a1e54, 0x221838, 0x8fa2dc, 0.17, 0.28, 1],
    [24.0, 0x0a0b26, 0x2e1a48, 0x1c1532, 0x8fa2dc, 0.18, 0.28, 1]
  ];
  var HX = [], SKY_T0 = 5.4, SKY_T1 = 19.75;
  (function () { for (var i = 0; i < 256; i++) HX.push((i < 16 ? '0' : '') + i.toString(16)); })();
  var SKY = { top: '#000000', horizon: '#000000', fog: '#000000', sun: '#000000', sunI: 0, ambI: .28, dir: [0, 1, 0], night: 1, _t: 0, _h: 0, _f: 0, hour: -1 };
  function mixHex(a, b, t) {
    var r = ((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t,
      gg = ((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t,
      bb = (a & 255) + ((b & 255) - (a & 255)) * t;
    return ((r + .5) | 0) << 16 | ((gg + .5) | 0) << 8 | ((bb + .5) | 0);
  }
  function hexStr(n) { return '#' + HX[(n >> 16) & 255] + HX[(n >> 8) & 255] + HX[n & 255]; }
  /* dir convention: +y up, the sun rises toward +x, sets toward -x and leans toward +z (south). */
  function sky(hour) {
    hour = +hour || 0; hour = ((hour % 24) + 24) % 24;
    if (hour === SKY.hour) return SKY;
    var i = 1; while (i < KEYS.length - 1 && KEYS[i][0] <= hour) i++;
    var a = KEYS[i - 1], b = KEYS[i], t = (hour - a[0]) / (b[0] - a[0]);
    var top = mixHex(a[1], b[1], t), hor = mixHex(a[2], b[2], t), fog = mixHex(a[3], b[3], t);
    if (top !== SKY._t) { SKY._t = top; SKY.top = hexStr(top); }
    if (hor !== SKY._h) { SKY._h = hor; SKY.horizon = hexStr(hor); }
    if (fog !== SKY._f) { SKY._f = fog; SKY.fog = hexStr(fog); }
    SKY.sun = hexStr(mixHex(a[4], b[4], t));
    SKY.sunI = a[5] + (b[5] - a[5]) * t; SKY.ambI = a[6] + (b[6] - a[6]) * t; SKY.night = a[7] + (b[7] - a[7]) * t;
    var day = hour >= SKY_T0 && hour < SKY_T1, p;
    if (day) p = (hour - SKY_T0) / (SKY_T1 - SKY_T0);
    else p = ((hour - SKY_T1 + 24) % 24) / (24 - SKY_T1 + SKY_T0);
    var ang = p * PI, x = Math.cos(ang), y = Math.max(.14, Math.sin(ang) * (day ? 1 : .75)), z = day ? .38 : -.3;
    var l = 1 / Math.sqrt(x * x + y * y + z * z), d = SKY.dir;
    d[0] = x * l; d[1] = y * l; d[2] = z * l;
    SKY.hour = hour;
    return SKY;
  }
  var skyTex = null, skyCtx = null, skyLast = [-999, -999, -999];
  function cdiff(a, b) { return Math.abs(((a >> 16) & 255) - ((b >> 16) & 255)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255)); }
  function hexInt(s) { return parseInt(s.slice(1), 16) || 0; }
  function rgba(n, a) { return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function skyTexture(s) {
    s = s || SKY;
    var top = hexInt(s.top), hor = hexInt(s.horizon), fog = hexInt(s.fog);
    if (!skyTex) {
      var c = mk(64, 256);
      skyCtx = c.getContext('2d');
      skyTex = new THREE.CanvasTexture(c);
      skyTex.wrapS = THREE.RepeatWrapping; skyTex.wrapT = THREE.ClampToEdgeWrapping;   // clamp vertically so zenith and horizon never bleed
      skyTex.anisotropy = 4; skyTex.encoding = THREE.sRGBEncoding;
    } else if (cdiff(top, skyLast[0]) + cdiff(hor, skyLast[1]) + cdiff(fog, skyLast[2]) < 4) return skyTex;
    skyLast[0] = top; skyLast[1] = hor; skyLast[2] = fog;
    var x = skyCtx, gr = x.createLinearGradient(0, 0, 0, 256), n = s.night || 0;
    gr.addColorStop(0, hexStr(top));
    gr.addColorStop(.5, hexStr(mixHex(top, hor, .16)));
    gr.addColorStop(.78, hexStr(mixHex(top, hor, .52)));
    gr.addColorStop(.93, hexStr(mixHex(top, hor, .92)));
    gr.addColorStop(1, hexStr(hor));
    x.fillStyle = gr; x.fillRect(0, 0, 64, 256);
    // soft glow band hugging the horizon: humid haze by day, purple city glow at night
    var glow = mixHex(mixHex(hor, 0xffffff, .35 * (1 - n)), 0xb05ad0, .30 * n);
    gr = x.createLinearGradient(0, 190, 0, 256);
    gr.addColorStop(0, rgba(glow, 0)); gr.addColorStop(.7, rgba(glow, .5 + .2 * n)); gr.addColorStop(1, rgba(mixHex(glow, fog, .5), .6));
    x.fillStyle = gr; x.fillRect(0, 190, 64, 66);
    gr = x.createLinearGradient(0, 226, 0, 256); gr.addColorStop(0, rgba(fog, 0)); gr.addColorStop(.55, rgba(fog, 1)); gr.addColorStop(1, rgba(fog, 1));   // the dome meets the fog in exactly the fog colour
    x.fillStyle = gr; x.fillRect(0, 226, 64, 30);
    skyTex.needsUpdate = true;
    return skyTex;
  }

  /* ================= SIGNS ================= */
  var SIGNS = {}, SIGN_INK = ['#8f1d1d', '#1f3f6e', '#1f5a3c', '#3b2a1a', '#7a1f52'];
  function pow2(n) { var p = 32; while (p < n) p *= 2; return p; }
  function sign(text, opts) {
    var big = !!(opts && opts.big);
    text = String(text == null ? '' : text).toUpperCase().slice(0, 24);
    var key = (big ? 'B:' : 's:') + text, s = SIGNS[key];
    if (s) return s;
    var LH = big ? 128 : 64, fs = big ? 76 : 40, pad = big ? 34 : 16;
    var font = '700 ' + fs + 'px "Barlow Condensed","Arial Narrow",sans-serif';
    var m = mk(4, 4).getContext('2d'); m.font = font;
    var tw = Math.max(fs * .6, m.measureText(text).width), LW = Math.ceil(tw + pad * 2);
    var cw = Math.min(1024, pow2(LW)), ch = LH, c = mk(cw, ch), x = c.getContext('2d'), r = rng(hash(key)), i;
    x.setTransform(cw / LW, 0, 0, 1, 0, 0);
    x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    if (big) {
      var gr = x.createLinearGradient(0, 0, 0, LH); gr.addColorStop(0, '#1a1024'); gr.addColorStop(1, '#0a0812');
      x.fillStyle = gr; x.fillRect(0, 0, LW, LH);
      x.fillStyle = '#2a2030'; x.fillRect(0, 0, LW, 4); x.fillRect(0, LH - 4, LW, 4); x.fillRect(0, 0, 4, LH); x.fillRect(LW - 4, 0, 4, LH);
      var tube = function (cx, colr, inset, rad, lw) {
        x.beginPath();
        if (x.roundRect) x.roundRect(inset, inset, LW - inset * 2, LH - inset * 2, rad); else x.rect(inset, inset, LW - inset * 2, LH - inset * 2);
        x.shadowColor = colr; x.shadowBlur = 14; x.strokeStyle = colr; x.lineWidth = lw; x.stroke(); x.stroke();
        x.shadowBlur = 0; x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = lw * .35; x.stroke();
      };
      tube(0, '#ffc93c', 11, 14, 4); tube(0, '#ff3d9a', 20, 9, 2.6);
      var pink = (r() < .5);
      x.shadowColor = pink ? '#ff3d9a' : '#ffb52e'; x.shadowBlur = 18;
      x.strokeStyle = pink ? '#ff4fa6' : '#ffc23a'; x.lineWidth = 5; x.strokeText(text, LW / 2, LH / 2 + 3); x.strokeText(text, LW / 2, LH / 2 + 3);
      x.shadowBlur = 6; x.fillStyle = pink ? '#ffe3f1' : '#fff3cf'; x.fillText(text, LW / 2, LH / 2 + 3);
      x.shadowBlur = 0;
    } else {
      x.fillStyle = '#efe4c6'; x.fillRect(0, 0, LW, LH);
      var ink = SIGN_INK[(r() * SIGN_INK.length) | 0], ink2 = SIGN_INK[(r() * SIGN_INK.length) | 0];
      for (i = 0; i < 5; i++) { x.fillStyle = 'rgba(120,100,60,' + (.04 + r() * .05).toFixed(3) + ')'; x.fillRect(0, r() * LH, LW, 2 + r() * 8); }
      x.strokeStyle = '#5a4630'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, LW - 3, LH - 3);
      x.strokeStyle = ink2; x.lineWidth = 1.6; x.strokeRect(6, 6, LW - 12, LH - 12);
      x.fillStyle = 'rgba(0,0,0,.22)'; x.fillText(text, LW / 2 + 2, LH / 2 + 4);
      x.fillStyle = ink; x.fillText(text, LW / 2, LH / 2 + 2);
      for (i = 0; i < 50; i++) { x.fillStyle = r() < .5 ? 'rgba(239,228,198,.55)' : 'rgba(90,70,45,.12)'; x.fillRect(r() * LW, r() * LH, 1 + r() * 3, 1 + r() * 2); }
      x.fillStyle = 'rgba(110,60,30,.35)'; x.fillRect(8, 3, 2, 2); x.fillRect(LW - 10, 3, 2, 2);
    }
    var h = big ? 14 : 9;
    s = { tex: tex(c), w: Math.round(h * LW / LH * 10) / 10, h: h };
    SIGNS[key] = s;
    return s;
  }

  /* cast-iron lace railing: transparent, tiles horizontally. Top 58% = balustrade, bottom 42% = hanging frieze */
  var IRON = null;
  function iron() {
    if (IRON) return IRON;
    var c = mk(128, 128), x = c.getContext('2d'), i, k;
    x.strokeStyle = '#ffffff'; x.fillStyle = '#ffffff'; x.lineCap = 'round';
    // canvas y runs down: v = 1 is the top row. Balustrade occupies y 0..74, frieze y 74..128.
    x.fillRect(0, 2, 128, 6); x.fillRect(0, 62, 128, 5); x.fillRect(0, 12, 128, 2.5);
    for (i = 0; i < 4; i++) {
      var cx = i * 32 + 16;
      x.fillRect(cx - 16 - 1.6, 2, 3.2, 64);
      x.lineWidth = 2.6;
      x.beginPath(); x.moveTo(cx, 14); x.bezierCurveTo(cx - 15, 22, cx - 15, 40, cx, 38); x.bezierCurveTo(cx + 15, 40, cx + 15, 22, cx, 14); x.stroke();
      x.beginPath(); x.moveTo(cx, 62); x.bezierCurveTo(cx - 13, 56, cx - 12, 44, cx, 44); x.bezierCurveTo(cx + 12, 44, cx + 13, 56, cx, 62); x.stroke();
      x.lineWidth = 2.2;
      for (k = -1; k <= 1; k += 2) { x.beginPath(); x.arc(cx + k * 5.5, 27, 4, 0, 6.3); x.stroke(); x.beginPath(); x.arc(cx + k * 9, 52, 3, 0, 6.3); x.stroke(); }
      x.beginPath(); x.arc(cx, 41, 3.2, 0, 6.3); x.fill();
      x.fillRect(cx - 1.2, 14, 2.4, 48);
      // frieze: scalloped lace hanging from a rail
      x.lineWidth = 2.4;
      x.beginPath(); x.arc(cx, 82, 15, 0, 3.1416); x.stroke();
      x.beginPath(); x.arc(cx, 82, 8, 0, 3.1416); x.stroke();
      x.beginPath(); x.moveTo(cx, 82); x.lineTo(cx, 104); x.stroke();
      x.beginPath(); x.arc(cx, 107, 3, 0, 6.3); x.fill();
      x.beginPath(); x.arc(cx - 16, 100, 2.6, 0, 6.3); x.fill();
    }
    x.fillRect(0, 76, 128, 6);
    var t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; t.repeat.set(1, 1);
    return (IRON = t);
  }
  /* bullet-impact atlas: left half (u 0..0.5) a dark ragged hole with paint-chip flecks for
   * body panels / stucco walls, right half (u 0.5..1) a radial glass crack. Both on transparent
   * ground so a single textured quad can be dropped over car paint or a wall with no cutout. */
  var DMG = null;
  function damage() {
    if (DMG) return DMG;
    var cw = 128, ch = 64, c = mk(cw, ch), x = c.getContext('2d'), r = rng(hash('bullet84')), i, a, rr;
    x.clearRect(0, 0, cw, ch);
    { // ---- hole + chip, cell 0 ----
      var cx = 32, cy = 32, n = 10, pts = [];
      for (i = 0; i < n; i++) { a = i / n * PI * 2; rr = 7 + r() * 5; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
      var grad = x.createRadialGradient(cx, cy, 1, cx, cy, 20);
      grad.addColorStop(0, 'rgba(12,10,8,.95)'); grad.addColorStop(.4, 'rgba(28,22,16,.82)');
      grad.addColorStop(.62, 'rgba(70,54,36,.45)'); grad.addColorStop(1, 'rgba(70,54,36,0)');
      x.fillStyle = grad; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (i = 1; i < n; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); x.fill();
      x.fillStyle = 'rgba(4,4,5,.92)'; x.beginPath(); x.arc(cx, cy, 3.6, 0, PI * 2); x.fill();
      for (i = 0; i < 16; i++) { a = r() * PI * 2; rr = 9 + r() * 13; x.fillStyle = 'rgba(50,40,28,' + (.14 + r() * .26).toFixed(2) + ')'; x.fillRect(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 1 + r() * 2, 1 + r() * 2); }
    }
    { // ---- radial glass crack, cell 1 ----
      var cx2 = 96, cy2 = 32, rays = 9;
      x.fillStyle = 'rgba(18,20,24,.5)'; x.beginPath(); x.arc(cx2, cy2, 3, 0, PI * 2); x.fill();
      x.strokeStyle = 'rgba(235,245,255,.82)'; x.lineCap = 'round';
      for (i = 0; i < rays; i++) {
        a = i / rays * PI * 2 + r() * .3; var len = 11 + r() * 15;
        var mx = cx2 + Math.cos(a) * len * .5 + (r() - .5) * 6, my = cy2 + Math.sin(a) * len * .5 + (r() - .5) * 6;
        var ex = cx2 + Math.cos(a) * len, ey = cy2 + Math.sin(a) * len;
        x.lineWidth = 1.1; x.beginPath(); x.moveTo(cx2, cy2); x.lineTo(mx, my); x.lineTo(ex, ey); x.stroke();
        if (r() < .55) { var a2 = a + .3 + r() * .3, len2 = len * .4; x.beginPath(); x.moveTo(mx, my); x.lineTo(mx + Math.cos(a2) * len2, my + Math.sin(a2) * len2); x.stroke(); }
      }
      for (i = 0; i < 2; i++) { var ring = 9 + i * 7; x.lineWidth = .8; x.strokeStyle = 'rgba(235,245,255,' + (.3 - i * .1) + ')'; x.beginPath(); x.arc(cx2, cy2, ring, 0, PI * 2); x.stroke(); }
    }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; t.needsUpdate = true;
    return (DMG = { tex: t, hole: [0, 0, .5, 1], crack: [.5, 0, 1, 1] });
  }
  /* fine grey grain multiplied over the ground: aggregate specks, hairline cracks, soft blotches (mean about 0.645) */
  var DETAIL = null;
  function detail() {
    if (DETAIL) return DETAIL;
    var n = 256, c = mk(n, n), x = c.getContext('2d'), r = rng(hash('detail')), i, im = x.createImageData(n, n), d = im.data, v;
    for (i = 0; i < n * n; i++) { v = 164 + (r() - .5) * 42 + (r() < .06 ? (r() - .3) * 70 : 0); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v < 0 ? 0 : v > 255 ? 255 : v; d[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0);
    for (i = 0; i < 26; i++) { var bx = r() * n, by = r() * n, br = 14 + r() * 30, g2 = x.createRadialGradient(bx, by, 1, bx, by, br), dk = r() < .5; g2.addColorStop(0, dk ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.09)'); g2.addColorStop(1, 'rgba(128,128,128,0)'); x.fillStyle = g2;
      for (var ox = -n; ox <= n; ox += n) for (var oy = -n; oy <= n; oy += n) { x.setTransform(1, 0, 0, 1, ox, oy); x.fillRect(bx - br, by - br, br * 2, br * 2); } }
    x.setTransform(1, 0, 0, 1, 0, 0);
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    return (DETAIL = t);
  }

  /* ground detail pass (Astra): painted over W.renderGround's base tiles, zero triangles */
function groundDecor(cv, cx, cy, W) {
  // Painted in real world units: one canvas unit is one world unit, a tile is S = W.T wide (48),
  // a lane is one tile, a sedan is 22 x 46. Nothing here is scaled with the tile except loose scatter.
  const S=W.T||32, H=S/2, CH=12*S;
  const c = cv.getContext('2d'), k = cv.width / CH;
  c.save();
  c.setTransform(1,0,0,1,0,0);
  c.scale(k,k);
  c.translate(-cx*CH,-cy*CH);

  const T=W.TT, D=W.DZ, X=cx*12, Y=cy*12, pi=Math.PI;
  const ink='#202735', paint='#f3e6c4', tar='#242833';

  // Real sizes, in world units.
  const LINE=(W.PAINT&&W.PAINT.LW)||1.2; // painted line weight, shared with the base tiles
  const TRACK=9;                  // tyre track offset either side of the lane centre
  const WEAR=5;                   // width of a tyre-polished band
  const GUT=6, EDGE=3;            // gutter pan and its dark contact edge
  const KERB=3, FACE=2.5;         // kerb stone top behind the raised kerb face
  const SLAB=16, JOINT=2;         // sidewalk flags and their joints
  const STOP0=S-6, STOPW=4;       // stop bar: far edge 6 short of the crossing tile
  const BAYL=72;                  // kerbside parking bay length (ticks)

  c.lineJoin=c.lineCap='round';
  c.globalAlpha=1;
  c.globalCompositeOperation='source-over';
  c.setLineDash([]);

  // Deterministic world-coordinate hash.
  function hash(x,y) {
    let a=Math.imul(x,0x9e3779b1)^
          Math.imul(y,0x85ebca77)^0x51ed270b;
    a=Math.imul(a^(a>>>16),0x7feb352d);
    a=Math.imul(a^(a>>>15),0x846ca68b);
    return (a^(a>>>16))>>>0;
  }

  let seed;

  function rand() {
    seed^=seed<<13;
    seed^=seed>>>17;
    seed^=seed<<5;
    return (seed>>>0)/4294967296;
  }

  function box(f,x,y,w,h) {
    c.fillStyle=f;
    c.fillRect(x,y,w,h);
  }

  function oval(f,x,y,a,b,angle=0) {
    c.beginPath();
    c.ellipse(x,y,a,b,angle,0,2*pi);
    c.fillStyle=f;
    c.fill();
  }

  function stroke(f,w) {
    c.strokeStyle=f;
    c.lineWidth=w;
    c.stroke();
  }

  function shape(f,w,...p) {
    c.beginPath();
    c.moveTo(p[0],p[1]);
    for (let i=2;i<p.length;i+=2)
      c.lineTo(p[i],p[i+1]);
    if (w) stroke(f,w);
    else {
      c.closePath();
      c.fillStyle=f;
      c.fill();
    }
  }

  function arc(f,w,x,y,a,b) {
    c.beginPath();
    c.ellipse(x,y,a,b,0,pi*1.09,pi*1.48);
    stroke(f,w);
  }

  // Exact quarter turns around a tile or junction.
  const dx=[1,0,-1,0], dy=[0,1,0,-1];

  function turn(d,r=H) {
    const a=dx[d], b=dy[d];
    c.transform(a,b,-b,a,r*(1-a+b),r*(1-a-b));
  }

  // Padding includes junction detection across chunk boundaries.
  const N=20;
  const tiles=new Int16Array(N*N);
  const road=new Uint8Array(N*N);
  const lanes=new Uint8Array(N*N);
  const core=new Uint8Array(N*N);
  const step=[1,N,-1,-N];

  for (let j=0,p=0;j<N;j++) {
    for (let i=0;i<N;i++,p++) {
      const t=tiles[p]=W.tileAt(X+i-4,Y+j-4);
      road[p]=+(t===T.ROAD || t===T.BRIDGE);
    }
  }

  function pair(p,n) {
    return road[p] && road[p-n] &&
           !road[p+n] && !road[p-2*n];
  }

  // Find complete 2x2 junctions, including T-junctions.
  // Arm bits are west, north, east, south.
  // Only the north-west tile paints the entire junction.
  for (let j=1;j<N-2;j++) {
    for (let i=1;i<N-2;i++) {
      const p=j*N+i, b=p+N;
      if (!road[p] || !road[p+1] ||
          !road[b] || !road[b+1]) continue;

      const arms=
        (road[p-1]&road[b-1]) |
        ((road[p-N]&road[p-N+1])<<1) |
        ((road[p+2]&road[b+2])<<2) |
        ((road[b+N]&road[b+N+1])<<3);

      if (arms===7 || arms===11 || arms===13 ||
          arms===14 || arms===15) {
        core[p]=arms;
        core[p+1]=core[b]=core[b+1]=16;
      }
    }
  }

  // Cast-iron cover, nine units across (a sedan is 22 wide).
  function lid(x,y) {
    oval(ink,x,y,4.5,4.5);
    oval('#64656a',x,y,3,3);
    box(tar,x-2,y-1,4,2);
    arc(paint,1.5,x,y,3.6,3.6);
  }

  function puddle(x,y,a,b) {
    oval('#172831',x,y,a,b);
    oval('#1c5357',x-1,y-.5,a-1.5,b-1);
    oval('#1c5357',x+a*.55,y+1,a*.48,b*.65);
    arc('#eedfb7',1.75,x,y,a*.7,b*.57);
  }

  function junction(arms) {
    // Broad, irregular central wear.
    c.save();
    turn(seed&3,S);
    c.scale(S/32,S/32);
    shape('#30343c',0,
      18,27,28,21,42,24,44,36,35,41,23,39);
    c.restore();

    // Turning paths connect only existing street arms: the two tyre tracks of each lane.
    c.lineCap='butt';
    const first=rand()<.5;

    for (let d=0;d<4;d++) {
      if (!(arms&(1<<d)) ||
          !(arms&(1<<((d+1)&3)))) continue;

      c.save();
      turn(d,S);

      const tight=!!(d&1)===first;

      for (let r of (tight?[H-TRACK,H+TRACK]:[S+H-TRACK,S+H+TRACK])) {
        c.beginPath();
        c.arc(0,0,r,0,pi/2);
        stroke(tight?'#b4b0a51a':'#161e3042',4);
      }

      c.restore();
    }

    if (rand()<.42) lid(S,S);
  }

  // Mostly continuous paint, interrupted by worn gaps.
  function worn(y,len,f) {
    if (rand()<.55) {
      box(f,0,y,len,LINE);
    } else {
      const x=5+rand()*(len-18);
      const w=4+rand()*5;
      box(f,0,y,x,LINE);
      box(f,x+w,y,len-x-w,LINE);
    }
  }

  function asphalt(p,tx,ty,q,cbd) {
    // Local +x follows traffic. y=0 centre line, y=S kerb.
    for (let d=0;d<4;d++) {
      const s=step[d], n=step[(d+1)&3];

      if (!pair(p,n) || !road[p+s] || !road[p-s])
        continue;

      const zebra=core[p+s] || core[p-s];

      if (!zebra && (!pair(p+s,n) || !pair(p-s,n)))
        continue;

      turn(d);

      const wear=cbd?'#4b4d53':q?'#535358':'#4e5056';

      // Lighten the asphalt beneath the zebra bars.
      // Existing brighter paint survives the per-channel maximum.
      if (zebra) c.globalCompositeOperation='lighten';

      // Two tyre-polished tracks, a car's track width apart.
      box(wear,0,H-TRACK-WEAR/2,S,WEAR);
      box(wear,0,H+TRACK-WEAR/2,S,WEAR);

      if (zebra) return;

      lanes[p]=d+1;

      const stop=!!core[p+2*s];
      const end=cbd && stop?STOP0-STOPW-2:S-3;
      const u=dx[d]?tx:ty, v=dx[d]?ty:tx;
      const edge=hash(u>>3,v)%5<2;

      // Dark gutter with a solid ink contact edge.
      box('#30343e',0,S-GUT,S,GUT);
      box(ink,0,S-EDGE,S,EDGE);

      // One dominant asphalt feature per tile.
      const a=rand(), m=12+rand()*(end-24);

      if (stop && a<.63) {
        oval('#242733ce',m,H,8,4.5,.14);
        oval('#292938b0',m-5,H-2,4.5,3.5);
        oval('#182231',m+2,H+1,3,2.5);

      } else if (a<.085) {
        lid(m,H);

      } else if (a<(q ? .18 : .115) && !cbd) {
        oval(tar,m,H,9,7,.1);
        puddle(m,H,7,5);

      } else if (a<(q ? .48 : cbd ? .15 : .27)) {
        // Repair width 14-26 units.
        const w=14+rand()*12;
        const x=2+rand()*(end-w-2);
        const y=10+rand()*13;

        shape(rand()<.65?'#343741':'#59595c',0,
          x,y+3,
          x+w*.6,y,
          x+w,y+2,
          x+w-1,y+11,
          x+w*.5,y+14,
          x+2,y+12);

        stroke('#252935',2);

      } else if (a<(q ? .60 : cbd ? .19 : .35)) {
        shape(tar,1.75,4,14,15,22,22,18,30,29,end,32);
      }

      // World-spaced drains, puddles and parking ticks.
      const g=rand();

      if (((u+hash(v,21))&3)===0 &&
          g<(cbd ? .72 : .34)) {
        // Kerb inlet: a grate one stride long set in the gutter.
        box(ink,H-7,S-GUT-1,14,GUT+1);
        box('#767574',H-6,S-GUT,12,GUT-2);

        for (let i=H-5;i<H+5;i+=3)
          box(ink,i,S-GUT,1.5,GUT-2);

      } else if (g<(q ? .39 : cbd ? .07 : .16)) {
        puddle(H-4+rand()*8,S-4.5,9+rand()*3,3.8);

      } else if (!edge && !stop && hash(u>>3,v)%3===0) {
        // Kerbside bay ticks every BAYL along the block, whatever the tile size:
        // a car-width stem from the gutter with a short cap on the traffic side.
        const o0=((BAYL/6-u*S)%BAYL+BAYL)%BAYL;

        for (let o=o0;o<S;o+=BAYL) {
          const x=d<2?o:S-o;
          box('#f3e6c492',x-LINE/2,S-GUT-22,LINE,22);
          box('#f3e6c492',x-4,S-GUT-22,8,LINE);
        }
      }

      // A faded edge line on selected street blocks.
      if (edge)
        worn(S-GUT-4,cbd && stop?STOP0-STOPW:S,'#f3e6c478');

      // Each lane contributes one side of the CBD double line.
      if (cbd) {
        worn(LINE,stop?STOP0-STOPW:S,'#f3e6c497');
        if (stop) box('#f3e6c4cd',STOP0-STOPW,LINE,STOPW,S-GUT-LINE);
      }

      return;
    }
  }

  const brick=[
    '#9a5a4a','#a8685a','#8c5148','#975e53'
  ];

  const slab=[
    '#ffffff11','#493b480e','#fff2cc24','#33273b18',''
  ];

  function walk(p,tx,ty,q) {
    if (q) {
      // Muted running bond, bricks 8 x 4 with mortar: six to the tile, twelve courses.
      // Shared brick identities across tile boundaries.
      const bw=8, bh=4, nx=Math.round(S/bw), ny=Math.round(S/bh);
      box('#634742',0,0,S,S);

      for (let j=0;j<ny;j++) {
        const odd=(ty*ny+j)&1;

        for (let i=-odd;i<nx;i++) {
          const left=(i+odd*.5)*S/nx;
          const x=Math.max(0,left);
          const f=brick[hash(tx*nx+i,ty*ny+j)&3];

          box(f,x,j*S/ny,Math.min(S,left+S/nx-1.4)-x,S/ny-1.2);
        }
      }

    } else {
      // Concrete flags with joints broad enough to survive mipmapping.
      for (let j=0;j<S;j+=SLAB) {
        for (let i=0;i<S;i+=SLAB) {
          const f=slab[rand()*5|0];
          if (f) box(f,i,j,SLAB-JOINT,SLAB-JOINT);

          box('#62596265',i+SLAB-JOINT,j,JOINT,SLAB);
          box('#62596265',i,j+SLAB-JOINT,SLAB-JOINT,JOINT);
        }
      }
    }

    const a=rand();

    if (a<.19) {
      c.save();
      turn(rand()*4|0);

      if (a<.07) {
        shape('#493843bf',1.75,
          2,9,7,5,11,11,16,9,21,16);

      } else if (a<.11) {
        // One replaced flag.
        box('#716668',0,0,SLAB-JOINT,SLAB-JOINT);
        box('#928782',2,2,SLAB-JOINT-2,SLAB-JOINT-2);

      } else {
        // Utility vault cover.
        box('#403d46',3,3,10,9);
        box('#757273',5,5,6,5);
        box('#e2ca9f',5,4.5,6,1.5);
      }

      c.restore();
    }

    // Kerb stones, dark contact edge and pavement stains.
    for (let d=0;d<4;d++) {
      if (!road[p+step[(d+1)&3]]) continue;

      c.save();
      turn(d);

      if (rand()<.29)
        oval('#392f4273',H-4+rand()*8,S-FACE-KERB-3,8+rand()*4,4,.06);

      box('#584b52',0,S-FACE-KERB,S,FACE+KERB);
      box('#dfcdaa',0,S-FACE-KERB,S,KERB);

      if (q) for (let i=H/2;i<S;i+=H) box('#897466',i-1,S-FACE-KERB,2,KERB);

      c.restore();
    }
  }

  // Two-step baked wall occlusion on walkable surfaces.
  function walls(p) {
    for (let d=0;d<4;d++) {
      if (tiles[p+step[(d+1)&3]]!==T.BLD) continue;

      c.save();
      turn(d);
      c.globalCompositeOperation='multiply';

      // Outer six units at 10%, inner six at 22%.
      box('#79768c1a',0,S-12,S,6);
      box('#79768c38',0,S-6,S,6);

      // Each inside corner receives one additional contact patch.
      if (tiles[p+step[d]]===T.BLD)
        box('#57536530',S-8,S-8,8,8);

      c.restore();
    }
  }

  // Continuous diagonal mowing bands, one mower deck (16) wide.
  // One grass clip and one phase shared by the entire world.
  c.save();
  c.beginPath();

  let grass=false;

  for (let j=0;j<12;j++) {
    for (let i=0;i<12;i++) {
      const t=tiles[(j+4)*N+i+4];

      if (t===T.GRASS || t===T.LEVEE) {
        c.rect((X+i)*S,(Y+j)*S,S,S);
        grass=true;
      }
    }
  }

  if (grass) {
    c.clip();
    c.translate(X*S,Y*S);
    c.rotate(pi/4);

    const phase=S*(X+Y)*Math.SQRT1_2, P=32;

    for (let x=Math.floor(phase/P)*P-phase;x<CH*1.42;x+=P)
      box('#a8d67540',x,-CH*.73,P/2,CH*1.46);
  }

  c.restore();

  function lawn(p) {
    // Grass tufts and occasional flowers.
    for (let i=rand()*5|0;i>0;i--) {
      const x=7+(S-14)*rand(), y=8+(S-14)*rand();
      const h=4+rand()*4;
      const f=rand()<.5?'#1f5a4596':'#c4d66caa';

      if (rand()<.3) {
        oval(f,x,y,6,2.6,-.32);
      } else {
        shape(f,0,
          x-3,y+2,
          x-6,y-3,
          x-1,y-1,
          x,y-h,
          x+2,y-1,
          x+5,y-3,
          x+3,y+2);
      }

      if (rand()<.13) {
        oval(paint,x-3,y-3,1.6,1.6);
        oval('#e0a83a',x+3,y-5,1.6,1.6);
      }
    }

    // Worn shortcuts connecting adjoining pavements: a footpath one stride wide.
    for (let d=0;d<4;d++) {
      const a=tiles[p-step[(d+1)&3]];
      const b=tiles[p-step[d]];

      if ((a===T.WALK || a===T.PLAZA) &&
          (b===T.WALK || b===T.PLAZA) && rand()<.65) {
        c.save();
        turn(d);

        shape('#92734e',0,
          0,26,15,17,26,0,38,0,25,24,0,38);

        shape('#b99a65',0,
          0,28,18,17,28,0,35,0,22,22,0,35);

        c.restore();
        break;
      }
    }

    // Three-unit grass contact edge beside banquettes.
    for (let d=0;d<4;d++) {
      if (tiles[p+step[(d+1)&3]]!==T.WALK) continue;

      c.save();
      turn(d);
      box('#214836ab',0,S-3,S,3);
      c.restore();
    }
  }

  // Main pass. Junctions can extend beyond their anchor tile.
  for (let j=-1;j<=12;j++) {
    for (let i=-1;i<=12;i++) {
      const tx=X+i, ty=Y+j;
      const p=(j+4)*N+i+4, t=tiles[p];

      if (core[p]===16 ||
          (!core[p] && (i<0 || i>11 || j<0 || j>11)))
        continue;

      seed=hash(tx,ty)||1;

      c.save();
      c.translate(tx*S,ty*S);

      if (core[p]) {
        junction(core[p]);

      } else if (t===T.ROAD) {
        const z=W.districtAt((tx+.5)*S,(ty+.5)*S);
        asphalt(p,tx,ty,z===D.quarter,z===D.cbd);

      } else if (t===T.WALK || t===T.PLAZA) {
        if (t===T.WALK)
          walk(p,tx,ty,
            W.districtAt((tx+.5)*S,(ty+.5)*S)===D.quarter);

        walls(p);

      } else if (t===T.LOT) {
        // Bay lines are painted with the base tile (W.lotRow: 1 bay row, 2 aisle).
        // Here: a flow arrow at the head of each aisle run and every fourth tile along it.
        const row=W.lotRow?W.lotRow(tx,ty):((ty%3+3)%3?1:2);

        if (row===2 && (tiles[p-1]!==t || (!(tx&3) && tiles[p-2]===t))) {
          if ((ty>>1)&1) turn(2);      // neighbouring aisles flow opposite ways

          shape('#f3e6c4a0',0,
            H-12,H-1.5,H+2,H-1.5,H+2,H-6,H+12,H,H+2,H+6,H+2,H+1.5,H-12,H+1.5);
        }

      } else if (t===T.GRASS || t===T.LEVEE) {
        lawn(p);

      } else if (t===T.DIRT) {
        if (tiles[p+1]!==t && tiles[p-1]!==t)
          turn(1);

        // Two wheel ruts a car's track apart.
        for (let y=H-TRACK;y<=H+TRACK;y+=2*TRACK) {
          const h=rand()*5-2.5;

          shape('#614b3c9c',0,
            0,y-2,
            H+2,y-2+h,
            S,y-2,
            S,y+2,
            H+2,y+2+h,
            0,y+2);
        }

      } else if (t===T.WHARF) {
        // Deck planks, six units wide with a two-unit gap.
        for (let y=0;y<S;y+=8) {
          if (rand()<.5)
            box('#f3c68232',0,y,S,6);

          box('#523e37ae',0,y+6,S,2);

          if (rand()<.27)
            box('#523e37ae',rand()*(S-4),y,2,6);
        }

      } else if (t===T.SAND && rand()<.6) {
        const x=rand()*(S-24);

        for (let y=12;y<=S-12;y+=S-24) {
          c.beginPath();
          c.moveTo(x+2,y+3);
          c.quadraticCurveTo(x+10,y-5,x+21,y);
          stroke('#ad855989',2);
        }
      }

      c.restore();
    }
  }

  // Union every overlapping oak canopy before applying shade.
  // Overlapping trees cannot compound the darkness.
  const leaves=[];
  let shade=false;
  const x0=X*S+CH/2, y0=Y*S+CH/2, half=CH/2;

  c.beginPath();

  for (const tree of W.trees || []) {
    if (tree.k!==0 || !(tree.r>0)) continue;

    // Trees are in world units, as is this pass.
    const r=tree.r*1.6;
    const x=tree.x+r*.24, y=tree.y+r*.3;

    if (Math.abs(x-x0)>half+12+r*1.1 ||
        Math.abs(y-y0)>half+12+r*1.1)
      continue;

    shade=true;

    seed=hash(
      Math.round(tree.x*4),
      Math.round(tree.y*4)
    )||1;

    // Separated canopy lobes leave crisp patches of sunlight.
    for (let i=0;i<12;i++) {
      const a=i*2.4+rand()*.35;
      const b=r*(i<4 ? .23 : .52+.23*rand());
      const u=x+Math.cos(a)*b;
      const v=y+Math.sin(a)*b;
      const w=r*(.17+.13*rand());

      if (Math.abs(u-x0)>half+1.5+w ||
          Math.abs(v-y0)>half+1.5+w)
        continue;

      c.moveTo(u+w,v);
      c.ellipse(u,v,w,w*.76,0,0,2*pi);
    }

    // Six ochre leaves per oak.
    for (let i=0;i<6;i++) {
      const a=rand()*2*pi;
      const b=rand()*r*.85;
      const u=x+b*Math.cos(a);
      const v=y+b*Math.sin(a);
      const tilt=rand()*pi;

      if (Math.abs(u-x0)<half+6 &&
          Math.abs(v-y0)<half+6)
        leaves.push(u,v,tilt);
    }
  }

  if (shade) {
    c.save();
    c.clip();
    c.globalCompositeOperation='multiply';

    // Separate asphalt and land treatments.
    for (let layer=0;layer<2;layer++) {
      c.beginPath();

      for (let j=0;j<12;j++) {
        for (let i=0;i<12;i++) {
          const p=(j+4)*N+i+4, t=tiles[p];
          const u=(X+i)*S, v=(Y+j)*S;

          if (!layer && lanes[p]) {
            // Protect centre markings and complete zebra tiles.
            const d=lanes[p]-1, m=4;

            c.rect(
              u+(d===3?m:0),
              v+(d===0?m:0),
              S-m*Math.abs(dy[d]),
              S-m*Math.abs(dx[d])
            );

          } else if (layer && (
            t===T.WALK || t===T.GRASS || t===T.LEVEE ||
            t===T.PLAZA || t===T.DIRT || t===T.LOT
          )) {
            c.rect(u,v,S,S);
          }
        }
      }

      // Asphalt receives a nearly neutral 13–15% darkening.
      // Land receives a stronger, slightly cooler shadow.
      c.fillStyle=layer?'#8f88ad99':'#d9dbe0';
      c.fill();
    }

    // Restore normal compositing. The land path survives restore.
    c.restore();
    c.clip();
    c.beginPath();

    for (let i=0;i<leaves.length;i+=3) {
      const x=leaves[i], y=leaves[i+1], a=leaves[i+2];

      c.moveTo(x+3.4*Math.cos(a),y+3.4*Math.sin(a));
      c.ellipse(x,y,3.4,1.8,a,0,2*pi);
    }

    c.fillStyle='#e0a83acd';
    c.fill();
  }

  c.beginPath();
  c.restore();
}

  window.G3T = { facade: facade, roof: roof, sky: sky, skyTexture: skyTexture, water: water, sign: sign, iron: iron, detail: detail, groundDecor: groundDecor, damage: damage };
})();

/* shared sign-painter lettering atlas (Astra) */
/*LAB0*/
// gptlabel.js — Rap Sheet: Neutral Ground
// Shared sign-painter atlas. ES2017, Canvas 2D, no dependencies.
(function () {
'use strict';

const ink='#102837', cream='#f3e6c4', gold='#e0a83a', green='#1f5a45',
      red='#b5432e', teal='#0f3b3a', navy='#12254a', pink='#f29a8e';

const sans='900 64px "Arial Black",Arial,"Helvetica Neue","Liberation Sans","DejaVu Sans",sans-serif',
      serif='bold 64px Georgia,"Times New Roman","Liberation Serif",serif';

const styles={};
function cell(name,w,h,lit,alpha) {
  styles[name]={w,h,lit,alpha};
}
cell('street',288,60,0,0);
cell('shop',256,48,0,0);
cell('neon',256,64,1,0);
cell('neonv',56,224,1,0);
cell('aframe',96,128,0,0);
cell('valance',256,28,0,1);
cell('cab',256,56,0,1);
cell('police',256,56,0,1);
cell('window',192,64,0,1);

const api=window.GPTLABEL={
  init,canvas:null,styles,get,dirty:false,short,preview
};

let size,atlas,c,cache,shelves,bottom;

function init(n) {
  size=n||2048;
  const a=api.canvas=document.createElement('canvas');
  a.width=a.height=size;
  atlas=a.getContext('2d');

  // Reusable scratch surface including the extrusion margin.
  const b=document.createElement('canvas');
  b.width=260;
  b.height=228;
  c=b.getContext('2d',{willReadFrequently:true});

  cache=new Map();
  shelves=[];
  bottom=0;
  api.dirty=false;
  return a;
}

function hash(s) {
  let x=2166136261;
  for(let i=0;i<s.length;i++)
    x=Math.imul(x^s.charCodeAt(i),16777619);
  return x>>>0;
}

function caps(t) {
  return String(t).normalize('NFC').toUpperCase()
    .replace(/[‘’]/g,"'")
    .replace(/\s+/g,' ').trim();
}

function short(t,max=7) {
  max=Math.max(1,max|0);

  const words=caps(t)
    .replace(/[^A-ZÀ-ÖØ-ÞŒŠŸŽ0-9']/g,' ')
    .split(/ +/)
    .map(w=>w.replace(/^'+|'+$/g,''))
    .filter(w=>w&&!/^(THE|OF)$/.test(w));

  const generic=/^(A|AN|AND|AT|IN|ON|LA|LE|LES|DE|DU|BAR|GRILL|CLUB|CAFE|CAFÉ|OYSTER|OYSTERS|TAVERN|RESTAURANT|LOUNGE|SHOP|STORE|BANK|TRUST|HOTEL|MOTEL|MARKET|HARDWARE|CORNER|JAZZ|MUSIC|HRS|HOURS|OPEN|INC|CO|BEER|SEAFOOD|ROOM|HALL|GILDED|SALOON|SALLE)$/;

  let best='',score=-Infinity;

  for(const w of words) {
    const n=w.replace(/'/g,'').length;
    const v=(n>max?-1000:0)
      +Math.min(n,max)
      +(generic.test(w)?-30:0)
      +(/'S$/.test(w)?12:0)
      +(/\d/.test(w)?-50:0);

    if(v>=score) {
      best=w;
      score=v;
    }
  }

  const plain=best.replace(/'/g,'');
  return plain.length>max ? plain.slice(0,max) : best;
}

// Two extruded texels per side give a four-texel inter-cell gutter.
// Prefer exact-height shelves. Reclaim taller shelf tails when full.
function reserve(w,h) {
  w+=4;
  h+=4;

  if(w>size || h>size) return null;

  let row;
  for(const r of shelves) {
    if(r.x+w>size || r.h<h) continue;
    if(!row || r.h<row.h) row=r;
    if(r.h===h) break;
  }

  if((!row || row.h!==h) && bottom+h<=size) {
    row={x:0,y:bottom,h};
    bottom+=h;
    shelves.push(row);
  }

  if(!row) return null;

  row.x+=w;
  return [row.x-w,row.y];
}

function get(text,style,seed) {
  if(!Object.prototype.hasOwnProperty.call(styles,style)) return null;
  if(!api.canvas) init();

  text=String(text);
  const key=style+'\0'+text;

  if(cache.has(key)) return cache.get(key);

  const {w,h,lit,alpha}=styles[style];
  const pos=reserve(w,h);
  if(!pos) return null;

  const [x,y]=pos;
  const s=seed==null?hash(text):seed>>>0;

  c.clearRect(0,0,w+4,h+4);
  c.save();
  c.translate(2,2);
  c.lineJoin=c.lineCap='round';
  paint(style,caps(text),s);
  c.restore();

  const stride=w+4;
  const im=c.getImageData(0,0,stride,h+4);
  const d=im.data;
  const p=new Uint32Array(d.buffer,d.byteOffset,d.length/4);

  // Binary cutouts for alphaTest 0.5.
  if(alpha) {
    for(let i=3;i<d.length;i+=4)
      d[i]=d[i]>=128?255:0;
  } else if(style==='shop') {
    // Seeded ink and paper grain.
    let r=s^0x7284b3;
    for(let i=0;i<d.length;i+=4) {
      r=(Math.imul(r,1664525)+1013904223)>>>0;
      const k=(r>>>28)-7;
      d[i]+=k;
      d[i+1]+=k;
      d[i+2]+=k;
    }
  }

  // Extrude exact RGBA values, including the four corners.
  for(let j=2;j<h+2;j++) {
    const a=j*stride,b=a+stride-1;
    p[a]=p[a+1]=p[a+2];
    p[b]=p[b-1]=p[b-2];
  }
  for(let i=0;i<2;i++) {
    p.copyWithin(i*stride,2*stride,3*stride);
    p.copyWithin((h+2+i)*stride,(h+1)*stride,(h+2)*stride);
  }

  atlas.putImageData(im,x,y);

  // Half-texel inset, CanvasTexture default flipY.
  const result={
    u0:(x+2.5)/size,
    v0:1-(y+h+1.5)/size,
    u1:(x+w+1.5)/size,
    v1:1-(y+2.5)/size,
    w,h,lit
  };

  cache.set(key,result);
  api.dirty=true;
  return result;
}

// ------------------------------------------------------------------
// Sign-painter primitives
// ------------------------------------------------------------------

function rect(x,y,w,h,color) {
  c.fillStyle=color;
  c.fillRect(x,y,w,h);
}

function frame(x,y,w,h,r,color,lw) {
  c.beginPath();
  c.moveTo(x+r,y);
  c.arcTo(x+w,y,x+w,y+h,r);
  c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r);
  c.arcTo(x,y,x+w,y,r);
  c.closePath();
  c.strokeStyle=color;
  c.lineWidth=lw;
  c.stroke();
}

function star(x,y,r,color) {
  c.beginPath();
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    const b=i%2?r*.33:r;
    c.lineTo(x+b*Math.cos(a),y+b*Math.sin(a));
  }
  c.closePath();
  c.fillStyle=color;
  c.fill();
}

// Measure actual painted bounds at a fixed reference size.
// Manual tracking keeps spacing independent of browser support.
function run(t,font=sans,track=1) {
  c.font=font;

  let x=0,left=Infinity,right=-Infinity,top=0,base=0;
  const glyphs=[];

  for(const ch of t||' ') {
    const m=c.measureText(ch);
    const modern=Number.isFinite(m.actualBoundingBoxAscent);

    left=Math.min(left,x-(modern?m.actualBoundingBoxLeft:0));
    right=Math.max(right,x+(modern?m.actualBoundingBoxRight:m.width));
    top=Math.max(top,modern?m.actualBoundingBoxAscent:50);
    base=Math.max(base,modern?m.actualBoundingBoxDescent:3);

    glyphs.push([ch,x]);
    x+=m.width+track;
  }

  return {
    font,glyphs,left,top,
    w:Math.max(1,right-left),
    h:Math.max(1,top+base)
  };
}

// Take the requested height, condense to 62%, then shrink uniformly.
function fit(a,w,h) {
  const sy=Math.min(h/a.h,w/(.62*a.w));
  const sx=Math.min(sy,w/a.w);
  return {a,sx,sy,w:a.w*sx,h:a.h*sy};
}

// Centre using ink bounds rather than a nominal font baseline.
function print(f,x,y,color,edge,lw) {
  const {a,sx,sy}=f;

  c.save();
  c.translate(x-f.w/2,y-f.h/2);
  c.scale(sx,sy);
  c.font=a.font;

  if(edge) {
    c.lineWidth=lw/Math.sqrt(sx*sy);
    c.strokeStyle=edge;
    for(const [ch,u] of a.glyphs)
      c.strokeText(ch,u-a.left,a.top);
  }

  c.fillStyle=color;
  for(const [ch,u] of a.glyphs)
    c.fillText(ch,u-a.left,a.top);

  c.restore();
}

// Find the most balanced two-line break by measured width.
function pair(t,font,track) {
  const words=t.split(' ');
  let best=[t],cost=Infinity;

  for(let i=1;i<words.length;i++) {
    const a=words.slice(0,i).join(' ');
    const b=words.slice(i).join(' ');
    const k=Math.max(run(a,font,track).w,run(b,font,track).w);

    if(k<cost) {
      cost=k;
      best=[a,b];
    }
  }

  return best;
}

// ------------------------------------------------------------------
// Enamel street blades
// ------------------------------------------------------------------

const suffix={
  STREET:'ST',
  AVENUE:'AVE',
  BOULEVARD:'BLVD',
  DRIVE:'DR',
  ROAD:'RD',
  LANE:'LN',
  COURT:'CT',
  PLACE:'PL',
  CIRCLE:'CIR',
  HIGHWAY:'HWY',
  EXPRESSWAY:'EXPY',
  PARKWAY:'PKWY',
  TERRACE:'TER',
  SQUARE:'SQ',
  LANDING:'LANDING',
  ROW:'ROW',
  WAY:'WAY',
  WALK:'WALK',
  ALLEY:'ALY',
  PLAZA:'PLZ',
  QUAY:'QUAY',
  BRIDGE:'BRG',
  TRAIL:'TRL',
  PIER:'PIER',
  ROUTE:'RTE',
  LEVEE:'LEVEE',
  PASS:'PASS',
  RAMP:'RAMP'
};

for(const v of Object.values(suffix)) suffix[v]=v;

function street(t) {
  // NOLA black-plate / white-block-lettering / thin ornate border, matching the
  // HUD/caption sign style (G.signPanel) rather than the old green street-sign look.
  const h=60, w=h*4.8, pad=h/10, line=h/30;
  rect(0,0,w,h,ink);
  frame(line,line,w-2*line,h-2*line,2*line,cream,line);

  const a=t.split(' ');
  const end=a.length>1
    ?suffix[a[a.length-1].replace(/\.$/,'')]
    :null;

  if(end) a.pop();

  const small=end?fit(run(end),h*(end.length>4?1.25:.95),h/2):null;
  const tail=small?small.w+pad:0;
  const main=fit(
    run(a.join(' '),sans,1.3),
    w-2*pad-tail,
    h*0.6
  );

  const left=(w-main.w-tail)/2;

  print(main,left+main.w/2,h/2,cream);

  if(small)
    print(small,left+main.w+pad+small.w/2,h/2,cream);
}

// ------------------------------------------------------------------
// Painted shop fascias
// ------------------------------------------------------------------

function shop(t,s) {
  const i=s%6;
  const bg=[cream,gold,pink,red,teal,navy][i];
  const fg=i<3?ink:cream;
  const shade=[pink,cream,cream,navy,red,red][i];
  const font=((s^(s>>>3))&1)?serif:sans;

  rect(0,0,256,48,bg);
  frame(3.5,3.5,249,41,2,fg,1);

  const f=fit(run(t,font,1),238,30);
  const lines=f.h<19?pair(t,font,1):[t];

  lines.forEach((line,j)=>{
    const z=lines.length===1?f:fit(run(line,font,2),236,15);
    const y=lines.length===1?23.5:14.5+18*j;

    // One-pixel displaced second ink pass.
    print(z,129,y+1,shade);
    print(z,128,y,fg);

    if(z.w<204) {
      for(const sign of [-1,1])
        star(128+sign*(z.w/2+11),y,4,fg);
    }
  });
}

// ------------------------------------------------------------------
// Original single-stroke neon alphabet, 10 by 16 design units.
// Rounded centreline paths produce real luminous tube shapes.
// ------------------------------------------------------------------

const tubes={
  A:'M0 16L4 1Q5 -1 6 1L10 16M2 10H8',
  B:'M0 16V0H5Q9 0 9 4T5 8H1M5 8Q10 8 10 12T5 16H0',
  C:'M10 3C8 -2 0 -1 0 5V11C0 17 8 18 10 13',
  D:'M0 0H4Q10 0 10 6V10Q10 16 4 16H0Z',
  E:'M10 0H0V16H10M1 8H8',
  F:'M10 0H0V16M1 8H8',
  G:'M10 3C8 -2 0 -1 0 5V11C0 18 10 18 10 12V9H6',
  H:'M0 0V16M10 0V16M0 8H10',
  I:'M0 0V16',
  J:'M10 0V11C10 18 0 18 0 11',
  K:'M0 0V16M10 0L0 9M4 6L10 16',
  L:'M0 0V16H9',
  M:'M0 16V0L6 10L12 0V16',
  N:'M0 16V0L10 16V0',
  O:'M0 5C0 -2 10 -2 10 5V11C10 18 0 18 0 11Z',
  P:'M0 16V0H5C12 0 12 9 5 9H1',
  Q:'M0 5C0 -2 10 -2 10 5V11C10 18 0 18 0 11ZM6 11L11 16',
  R:'M0 16V0H5C12 0 12 8 5 8H1M5 8L10 16',
  S:'M10 3C9 -2 0 -1 0 4C0 9 10 7 10 12C10 17 1 18 0 13',
  T:'M0 0H10M5 0V16',
  U:'M0 0V11C0 18 10 18 10 11V0',
  V:'M0 0L5 16L10 0',
  W:'M0 0L3 16L7 6L11 16L14 0',
  X:'M0 0L10 16M10 0L0 16',
  Y:'M0 0L5 8L10 0M5 8V16',
  Z:'M0 0H10L0 16H10',

  1:'M1 4L5 0V16M1 16H9',
  2:'M0 4C0 -2 10 -2 10 4Q10 6 7 9L0 16H10',
  3:'M0 2Q2 0 5 0C12 0 11 8 5 8H3M5 8C12 8 12 16 5 16Q2 16 0 14',
  4:'M8 16V0L0 11H10',
  5:'M10 0H1L0 7C13 3 13 20 0 15',
  6:'M9 1Q0 -2 0 10C0 18 10 18 10 11C10 5 2 5 0 10',
  7:'M0 0H10L3 16',
  8:'M5 8C-1 8 -1 0 5 0C11 0 11 8 5 8C-2 8 -2 16 5 16C12 16 12 8 5 8',
  9:'M1 15Q10 18 10 6C10 -2 0 -2 0 5C0 11 8 11 10 6',

  '-':'M0 8H6',
  "'":'M2 0L0 4',
  '.':'M0 15V16',
  '&':'M11 16L2 5C-1 -1 10 -2 8 4C7 7 0 8 0 12C0 18 9 17 11 9'
};

tubes[0]=tubes.O;

const paths=Object.create(null);

const widths={
  I:0,M:12,W:14,L:9,
  ' ':4,"'":2,'.':0,'-':6,'&':11
};

function light(path,color,k) {
  c.save();

  c.shadowColor=color;
  c.shadowBlur=6*k;
  c.strokeStyle=color;
  c.lineWidth=3*k;
  c.stroke(path);

  c.shadowBlur=0;
  c.strokeStyle='#fff9e7';
  c.lineWidth=1.18*k;
  c.stroke(path);

  c.restore();
}

function tubeWord(t,x,y,w,h,color) {
  const chars=Array.from(t);
  const width=ch=>widths[ch]==null?10:widths[ch];
  const span=chars.reduce((a,ch)=>a+width(ch)+5,-5);

  const sy=Math.min(h/16,w/(.62*Math.max(1,span)));
  const sx=Math.min(sy,w/Math.max(1,span));
  const k=Math.min(1.3,Math.max(.6,Math.min(sy,sx*1.25)));

  let u=x-span*sx/2;

  for(const ch of chars) {
    const dx=width(ch)*sx;

    if(tubes[ch]) {
      const path=new Path2D();

      if(!paths[ch]) paths[ch]=new Path2D(tubes[ch]);

      path.addPath(paths[ch],{
        a:sx,b:0,c:0,d:sy,e:u,f:y-8*sy
      });

      light(path,color,k);
    } else if(ch!==' ') {
      // Preserve accented characters and uncommon punctuation.
      const f=fit(run(ch),dx,16*sy);

      c.save();
      c.shadowColor=color;
      c.shadowBlur=6;
      print(f,u+dx/2,y,'#fff9e7',color,2*k);
      c.restore();
    }

    u+=dx+5*sx;
  }
}

function neon(t,s,v) {
  const color=['#ff4fa3','#ffc23a','#41bfff','#5effbf'][s%4];
  const w=v?56:256;
  const h=v?224:64;

  rect(0,0,w,h,'#0c1726');

  c.save();
  c.shadowColor=color;
  c.shadowBlur=5;
  frame(4,4,w-8,h-8,8,color,2.6);
  c.restore();

  frame(4,4,w-8,h-8,8,'#fff5de',.85);

  if(!v) {
    tubeWord(t,w/2,h/2,229,35,color);
    return;
  }

  // Keep an apostrophe beside its preceding letter.
  const rows=t.match(/[^'\s]'?/g)||[];
  const pitch=Math.min(34,181/Math.max(1,rows.length));

  rows.forEach((ch,j)=>{
    tubeWord(
      ch,
      28,
      102+(j-(rows.length-1)/2)*pitch,
      32,pitch*.69,color
    );
  });

  light(
    new Path2D('M18 201L28 211L38 201M28 196V210'),
    color,.95
  );
}

// ------------------------------------------------------------------
// Sidewalk sandwich boards
// ------------------------------------------------------------------

function wrap(t) {
  if(t.includes('/'))
    return t.split('/').map(x=>x.trim()).filter(Boolean);

  const a=t.split(' '),out=[];
  let line='';

  for(const w of a) {
    const next=line?line+' '+w:w;

    if(line && out.length<3 && fit(run(next),78,21).h<15) {
      out.push(line);
      line=w;
    } else {
      line=next;
    }
  }

  return out.length?out.concat(line):pair(t,sans,1);
}

function aframe(t,s) {
  const dark=s&1;
  const fg=dark?cream:teal;
  const accent=dark?gold:red;

  rect(0,0,96,128,dark?teal:cream);
  frame(3,3,90,122,2,fg,2);
  frame(6.5,6.5,83,115,1,accent,1);

  const a=wrap(t);
  const pitch=Math.min(40,99/Math.max(1,a.length));

  for(const y of [13,115]) {
    rect(23,y-.5,17,1,fg);
    rect(56,y-.5,17,1,fg);
    star(48,y,4.5,accent);
  }

  a.forEach((line,i)=>{
    const f=fit(
      run(line,i%2?sans:serif,1),
      76,Math.min(27,pitch*.74)
    );

    c.save();
    c.translate(48,64+(i-(a.length-1)/2)*pitch);
    c.rotate(i%2 ? .022 : -.032);
    print(f,0,0,i%2?accent:fg);
    c.restore();
  });
}

// ------------------------------------------------------------------
// Style dispatch and transparent lettering
// ------------------------------------------------------------------

function paint(style,t,s) {
  switch(style) {
    case 'street':
      return street(t);

    case 'shop':
      return shop(t,s);

    case 'neon':
      return neon(t,s,false);

    case 'neonv':
      return neon(t,s,true);

    case 'aframe':
      return aframe(t,s);

    case 'valance':
      return print(
        fit(run(t,sans,10),248,22),
        128,14,s&1?ink:cream
      );

    case 'cab': {
      const f=fit(run(t,sans,1.5),244,38);

      print(f,128,24,'#090909');
      rect(
        Math.round(128-f.w/2),
        48,Math.round(f.w),2,'#090909'
      );

      return;
    }

    case 'police':
      return print(
        fit(run(t,sans,3),246,44),
        128,28,'#fff6da',gold,3.6
      );

    case 'window': {
      const a=t.includes('/')
        ?t.split(/ *\/ */)
        :pair(t,serif,3);

      const pitch=54/a.length;

      a.forEach((line,i)=>{
        const f=fit(
          run(line,serif,i?6:2),
          180,Math.min(36,pitch*(i ? .66 : .87))
        );

        const y=5+pitch*(i+.5);

        print(f,96,y,gold,ink,3.5);

        if(f.w<145) {
          for(const k of [-1,1])
            star(96+k*(f.w/2+10),y,5,gold);
        }
      });

      return;
    }
  }
}

// ------------------------------------------------------------------
// Representative atlas proof
// ------------------------------------------------------------------

function preview() {
  if(!api.canvas) init();

  const samples={
    street:[
      'Vendôme Street',
      'St. Gabriel Avenue',
      'North Bastion Street',
      'Beauvent Expressway'
    ],
    shop:[
      'Red Rooster Hardware',
      "Miss Nettie's Corner",
      'Delta Gulf Trust Bank',
      'Pelican Dry Goods',
      'Bastion Marine Supply',
      'New Crescent Mercantile & Sundries'
    ],
    neon:[
      'The Gilded Gator',
      'Crescent Moon Jazz',
      "Clotilde's All-Nite",
      'Bayou 84'
    ],
    window:[
      'Belle Rive / Jewelers',
      'Crescent Antiques'
    ],
    neonv:[
      'CORNET',
      "LULU'S",
      'MINUIT',
      'PELICAN'
    ],
    aframe:[
      'Po-boys / Red beans / Cold beer',
      'Oysters 25c'
    ],
    valance:[
      'Maison Marais',
      'Royal Arcade'
    ],
    cab:[
      'Crescent Cab'
    ],
    police:[
      'N.C.P.D.'
    ]
  };

  for(const style of Object.keys(samples))
    samples[style].forEach((t,i)=>get(t,style,i));

  return api.canvas;
}

})();
/*LAB1*/
