/* LAGNIAPPE — ui.js : dialogue, portraits, cards, menus, the boxing ring. */
(function () {
'use strict';
const G = window.G, S = G.S, U = G.util, W = G.W;
const $ = id => document.getElementById(id);
const UI = G.UI = {};
const show = (id, on) => $(id).classList.toggle('on', !!on);
const TAU = Math.PI * 2;

/* ---------- cast ---------- */
const CAST = G.CAST = {
  REMY: { name: 'Dalton', skin: '#b37646', hair: '#362219', style: 'pomp', top: '#4f3426', collar: '#f2efe6', bg: '#3b2450' },
  VO: { name: 'Dalton \u00b7 looking back', skin: '#e0ac80', hair: '#1a1410', style: 'pomp', top: '#4f3426', collar: '#f2efe6', bg: '#1f3a40', vo: true },
  SIL: { name: 'Mr. Sil', skin: '#e8c4a0', hair: '#c9c9c9', style: 'slick', top: '#1f1f26', collar: '#f2efe6', glasses: 'tint', cigar: true, bg: '#40202a' },
  DIZZY: { name: 'Jamey "Dizzy"', skin: '#d9a47a', hair: '#0f0c0a', style: 'slick', top: '#b3262e', chain: true, scar: true, bg: '#4a2a1a' },
  PROF: { name: 'The Professor', skin: '#f0d0b0', hair: '#d8d0bf', style: 'sides', top: '#9fb6bd', bowtie: '#7a3fb0', glasses: 'round', bg: '#22384a' },
  TIBOY: { name: 'Chad "Ti-Boy"', skin: '#d99a70', hair: '#583721', style: 'shag', top: '#252831', beard: '#39261e', glasses: 'shades', shoes: '#65442f', bg: '#2f4a30' },
  MAWMAW: { name: 'Maw-Maw', skin: '#e3b898', hair: '#e6e6e6', style: 'curls', top: '#32669a', glasses: 'round', bg: '#2f4a30' },
  BOUCH: { name: 'Clement "Boucherie"', skin: '#e6b89a', hair: '#3a2a1c', style: 'bald', top: '#f2efe6', beard: '#3a2a1c', apron: true, bg: '#4a1f1f' },
  GUS: { name: 'Lt. Luke, N.C.P.D.', skin: '#7a4f30', hair: '#1a1410', style: 'crop', top: '#b9a888', collar: '#f2efe6', tie: '#3d4f7a', stache: '#1a1410', bg: '#26324a' },
  COLE: { name: 'Steve', skin: '#e3bd9c', hair: '#b9bcc2', style: 'crop', top: '#16161a', glasses: 'shades', bg: '#1c2228' },
  DEACON: { name: 'Peter "Deacon"', skin: '#8a5a3a', hair: '#1a1410', style: 'hat', hatC: '#5a2a5a', top: '#5a2a5a', collar: '#f2efe6', stache: '#1a1410', thin: true, bg: '#3a2a14' },
  CLO: { name: 'Clotilde', skin: '#7a4f30', hair: '#f2c230', style: 'wrap', top: '#2f8f83', earrings: true, bg: '#402a14' },
  ODESSA: { name: 'Miss Odessa', skin: '#9c6a43', hair: '#bdbdbd', style: 'curls', top: '#e39ab0', apron: true, glasses: 'round', bg: '#4a2a3a' },
  CELESTE: { name: 'Celeste', skin: '#c68b5e', hair: '#1a1014', style: 'big', top: '#7a1f4a', lips: '#c2264a', earrings: true, bg: '#3a1430' },
  TOOKIE: { name: 'Tookie', skin: '#b66b42', hair: '#1a1410', style: 'crop', top: '#e8c24a', bg: '#2a3a2a' },
  JOLENE: { name: 'Jolene', skin: '#f0c9a0', hair: '#b08a4a', style: 'big', top: '#4f8fd9', lips: '#c2264a', bg: '#2a3a2a' },
  EARL: { name: 'Earl', skin: '#7a4f30', hair: '#3a3a3a', style: 'hat', hatC: '#c2572f', top: '#3d4f7a', bg: '#3a2a1a' },
  GUMBO: { name: 'Gumbo', skin: '#8e4a22', hair: '#20160f', style: 'crop', top: '#7a2433', bg: '#4a2a14' },
  STL: { name: 'Answering machine \u00b7 St. Louis', skin: '#e8c8b0', hair: '#6b6b6b', style: 'slick', top: '#55585e', collar: '#f2efe6', tie: '#222', bg: '#22262c' },
  COP: { name: 'N.C.P.D.', skin: '#e0ac80', hair: '#1a1a22', style: 'hat', hatC: '#1f2f5a', top: '#3a5fa8', bg: '#1a2a4a' },
  RADIO: { name: 'On the radio', skin: '#555', hair: '#333', style: 'bald', top: '#333', bg: '#101820', radio: true },
  ROYCE: { name: 'Royce', skin: '#e6b89a', hair: '#d9d2c2', style: 'hat', hatC: '#e8e2d0', top: '#c9b48a', collar: '#f2efe6', tie: '#7a2f2f', bg: '#3a2a14' },
  VACHON: { name: 'Capt. Dudley, N.C.P.D. Vice', skin: '#e8c4a0', hair: '#6b6b6b', style: 'sides', top: '#2f3a4f', collar: '#f2efe6', tie: '#55585e', glasses: 'round', bg: '#1a2a4a' },
  GOON: { name: 'Clement\'s man', skin: '#d9a47a', hair: '#2a1a10', style: 'crop', top: '#5a5a3a', scar: true, bg: '#3a1a1a' },
  PICOU: { name: 'Sgt. Picou, N.C.P.D.', skin: '#d9a47a', hair: '#6b6b6b', style: 'crop', top: '#3a5fa8', collar: '#f2efe6', tie: '#222', stache: '#6b6b6b', bg: '#1a2a4a' },
  LANDRY: { name: 'Capt. Landry, N.C.P.D.', skin: '#c68b5e', hair: '#3a3a3a', style: 'sides', top: '#2f3a4f', collar: '#f2efe6', tie: '#55585e', bg: '#262a2f' },
  REYES: { name: 'Supt. Reyes, N.C.P.D.', skin: '#8a5a3a', hair: '#1a1410', style: 'bald', top: '#2f3a4f', collar: '#f2efe6', tie: '#3d4f7a', bg: '#1f2a24' },
  AUCOIN: { name: 'Mayor Aucoin', skin: '#e3b898', hair: '#d9d2c2', style: 'sides', top: '#c9b48a', collar: '#f2efe6', tie: '#7a2f2f', bg: '#3a2a14' },
  YVETTE: { name: 'Yvette Prudhomme', skin: '#9c6a43', hair: '#1a1014', style: 'curls', top: '#8f5f8a', bg: '#4a2a3a' }
};
/* Inked portraits by GPT-6.3 Astra (gptface.js, gptface2.js). face() returns the painter that knows this key; anything unknown falls through to the simple drawing below. */
const face = key => { for (const F of [window.GPTFACE2, window.GPTFACE]) if (F && F.KEYS.indexOf(key) >= 0) return F; return null; };
const MOOD = { GUMBO: 'happy' };
/* the painters blink for .155 s in every 5.13 s, offset by the key's index; ph picks the moment (1 = eyes open) */
function inked(cv, key, ph) { const F = face(key); if (!F) return false; const n = window.GPTFACE ? Math.max(0, GPTFACE.KEYS.indexOf(key)) : 0; try { F.draw(cv, key, { mood: MOOD[key] || 'neutral', time: 5.13 * 5 + ph - n * .719 - 1.25 }); return true; } catch (e) { console.warn('portrait', key, e.message); return false; } }
UI.inked = inked;
/* hex -> HSL -> hex, used to derive readable eyebrow/shading tones from any hair color (incl. grays/whites) */
function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16), r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h /= 6; }
  return [h, s, l];
}
function hslToHex(h, s, l) {
  const hue2rgb = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
  let r, g, b;
  if (s === 0) { r = g = b = l; } else { const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; r = hue2rgb(p, q, h + 1 / 3); g = hue2rgb(p, q, h); b = hue2rgb(p, q, h - 1 / 3); }
  const hx = v => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0');
  return '#' + hx(r) + hx(g) + hx(b);
}
/* derives an eyebrow/root tone from the hair color's own HSL lightness, so grays/whites still read
   instead of the hardcoded hex-string allowlist this replaced */
function hairTone(hex) {
  const [h, s, l] = hexToHsl(hex);
  const targetL = l > .55 ? Math.max(.28, l - .35) : Math.max(0, l - .12);
  return hslToHex(h, s, targetL);
}
function portrait(cv, key) {
  if (inked(cv, key, 1)) return;
  const d = CAST[key] || CAST.REMY, c = cv.getContext('2d'), s = cv.width / 96; c.setTransform(s, 0, 0, s, 0, 0); c.clearRect(0, 0, 96, 96);
  const g = c.createLinearGradient(0, 0, 0, 96); g.addColorStop(0, d.bg); g.addColorStop(1, '#120a18'); c.fillStyle = g; c.fillRect(0, 0, 96, 96);
  if (d.radio) { c.strokeStyle = '#6fe0d0'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { const h = 8 + ((i * 37) % 28); c.beginPath(); c.moveTo(16 + i * 8, 48 - h / 2); c.lineTo(16 + i * 8, 48 + h / 2); c.stroke(); } c.fillStyle = '#ff5aaa'; c.fillRect(12, 74, 72, 3); return; }
  const E = (x, y, rx, ry, col, rot) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fill(); };
  // shoulders
  c.fillStyle = d.top; c.beginPath(); c.moveTo(8, 96); c.quadraticCurveTo(12, 66, 38, 64); c.lineTo(58, 64); c.quadraticCurveTo(84, 66, 88, 96); c.closePath(); c.fill();
  if (d.tank) { c.fillStyle = d.skin; c.beginPath(); c.moveTo(8, 96); c.quadraticCurveTo(12, 68, 30, 65); c.lineTo(30, 96); c.closePath(); c.fill(); c.beginPath(); c.moveTo(88, 96); c.quadraticCurveTo(84, 68, 66, 65); c.lineTo(66, 96); c.closePath(); c.fill(); }
  if (d.apron) { c.fillStyle = '#f7f3ea'; c.fillRect(34, 72, 28, 24); c.fillStyle = 'rgba(190,80,90,.35)'; c.fillRect(40, 80, 8, 6); }
  E(48, 62, 9, 8, W.shade(d.skin, -.15));                                                 // neck
  if (d.collar) { c.fillStyle = d.collar; c.beginPath(); c.moveTo(36, 66); c.lineTo(48, 78); c.lineTo(60, 66); c.lineTo(54, 63); c.lineTo(48, 70); c.lineTo(42, 63); c.closePath(); c.fill(); }
  if (d.tie) { c.fillStyle = d.tie; c.beginPath(); c.moveTo(46, 71); c.lineTo(50, 71); c.lineTo(52, 92); c.lineTo(48, 96); c.lineTo(44, 92); c.closePath(); c.fill(); }
  if (d.bowtie) { c.fillStyle = d.bowtie; c.beginPath(); c.moveTo(48, 71); c.lineTo(38, 66); c.lineTo(38, 76); c.closePath(); c.fill(); c.beginPath(); c.moveTo(48, 71); c.lineTo(58, 66); c.lineTo(58, 76); c.closePath(); c.fill(); }
  if (d.chain) { c.strokeStyle = '#f2c230'; c.lineWidth = 2; c.beginPath(); c.arc(48, 62, 13, .3, Math.PI - .3); c.stroke(); }
  if (d.style === 'big') { E(48, 38, 27, 26, d.hair); } if (d.style === 'shag') { E(48, 40, 23, 24, d.hair); } if (d.style === 'curls') { for (let i = 0; i < 9; i++) E(48 + Math.cos(Math.PI + i * Math.PI / 8) * 19, 36 + Math.sin(Math.PI + i * Math.PI / 8) * 17, 7, 7, d.hair); }
  E(27, 44, 4, 6, W.shade(d.skin, -.1)); E(69, 44, 4, 6, W.shade(d.skin, -.1));         // ears
  const hrx = d.thin ? 17.5 : 19.5, hry = 23;
  const headG = c.createRadialGradient(41, 34, 3, 48, 42, hrx * 1.35);                  // soft key light from upper-left
  headG.addColorStop(0, W.shade(d.skin, .12)); headG.addColorStop(.55, d.skin); headG.addColorStop(1, W.shade(d.skin, -.14));
  c.fillStyle = headG; c.beginPath(); c.ellipse(48, 42, hrx, hry, 0, 0, TAU); c.fill();  // head
  c.fillStyle = 'rgba(0,0,0,.10)'; c.beginPath(); c.ellipse(54, 44, 14, 21, 0, -1.2, 1.4); c.fill();
  // hair
  c.fillStyle = d.hair;
  if (d.style === 'pomp') { c.beginPath(); c.moveTo(28, 38); c.quadraticCurveTo(26, 14, 50, 12); c.quadraticCurveTo(74, 12, 68, 36); c.quadraticCurveTo(62, 24, 46, 26); c.quadraticCurveTo(34, 27, 28, 38); c.fill(); E(52, 15, 13, 7, d.hair, -.2); }
  else if (d.style === 'slick') { c.beginPath(); c.moveTo(28, 40); c.quadraticCurveTo(26, 16, 48, 17); c.quadraticCurveTo(70, 16, 68, 40); c.quadraticCurveTo(64, 26, 48, 25); c.quadraticCurveTo(32, 26, 28, 40); c.fill(); }
  else if (d.style === 'crop') { c.beginPath(); c.moveTo(28, 38); c.quadraticCurveTo(28, 17, 48, 18); c.quadraticCurveTo(68, 17, 68, 38); c.quadraticCurveTo(62, 27, 48, 27); c.quadraticCurveTo(34, 27, 28, 38); c.fill(); }
  else if (d.style === 'sides') { E(29, 40, 4, 9, d.hair); E(67, 40, 4, 9, d.hair); }
  else if (d.style === 'shag' || d.style === 'big') { c.beginPath(); c.moveTo(27, 44); c.quadraticCurveTo(24, 14, 48, 15); c.quadraticCurveTo(72, 14, 69, 44); c.quadraticCurveTo(64, 28, 48, 28); c.quadraticCurveTo(33, 28, 27, 44); c.fill(); }
  else if (d.style === 'wrap') { c.fillStyle = d.hair; c.beginPath(); c.moveTo(26, 38); c.quadraticCurveTo(22, 6, 48, 6); c.quadraticCurveTo(74, 6, 70, 38); c.quadraticCurveTo(60, 26, 48, 27); c.quadraticCurveTo(36, 26, 26, 38); c.fill(); c.fillStyle = W.shade(d.hair, -.2); c.beginPath(); c.moveTo(34, 20); c.quadraticCurveTo(48, 8, 62, 20); c.quadraticCurveTo(48, 16, 34, 20); c.fill(); E(64, 12, 7, 5, d.hair, .5); }
  else if (d.style === 'hat') { c.fillStyle = d.hatC; c.fillRect(22, 27, 52, 5); c.beginPath(); c.moveTo(30, 28); c.quadraticCurveTo(30, 10, 48, 10); c.quadraticCurveTo(66, 10, 66, 28); c.closePath(); c.fill(); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(30, 23, 36, 4); }
  // face
  c.fillStyle = '#1a1210'; if (d.glasses !== 'shades') { E(40, 42.5, 4, 3, '#f4efe6'); E(56, 42.5, 4, 3, '#f4efe6'); E(40.6, 42.6, 2.3, 2.6, '#1a1210'); E(56.6, 42.6, 2.3, 2.6, '#1a1210'); c.fillStyle = hairTone(d.hair); if (d.style === 'wrap' || d.style === 'hat') c.fillStyle = '#1a1410'; c.fillRect(35, 36, 10, 2); c.fillRect(51, 36, 10, 2); }
  if (d.glasses === 'round') { c.strokeStyle = '#d9c98a'; c.lineWidth = 1.6; c.beginPath(); c.arc(40, 42, 6.5, 0, TAU); c.stroke(); c.beginPath(); c.arc(56, 42, 6.5, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(46.5, 42); c.lineTo(49.5, 42); c.stroke(); }
  if (d.glasses === 'shades' || d.glasses === 'tint') { c.fillStyle = d.glasses === 'tint' ? 'rgba(90,50,20,.75)' : '#0c0c10'; W.rr(c, 32, 37, 14, 10, 3); c.fill(); W.rr(c, 50, 37, 14, 10, 3); c.fill(); c.fillRect(46, 40, 4, 2); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(34, 39, 5, 2); c.fillRect(52, 39, 5, 2); }
  c.strokeStyle = W.shade(d.skin, -.3); c.lineWidth = 1.6; c.beginPath(); c.moveTo(48, 44); c.quadraticCurveTo(51, 52, 46, 53); c.stroke();
  c.strokeStyle = d.lips || W.shade(d.skin, -.45); c.lineWidth = d.lips ? 3 : 2; c.beginPath(); c.moveTo(41, 58); c.quadraticCurveTo(48, key === 'DIZZY' || key === 'CLO' ? 63 : 60, 55, 58); c.stroke();
  if (d.stache) { c.fillStyle = d.stache; c.beginPath(); c.moveTo(39, 56); c.quadraticCurveTo(48, 51, 57, 56); c.quadraticCurveTo(48, 55, 39, 56); c.fill(); if (!d.thin) { c.fillRect(40, 54, 16, 2.5); } }
  if (d.beard) { c.fillStyle = d.beard; c.beginPath(); c.moveTo(30, 48); c.quadraticCurveTo(32, 70, 48, 70); c.quadraticCurveTo(64, 70, 66, 48); c.quadraticCurveTo(60, 60, 48, 60); c.quadraticCurveTo(36, 60, 30, 48); c.fill(); }
  if (d.scar) { c.strokeStyle = 'rgba(120,40,40,.8)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(60, 34); c.lineTo(64, 50); c.stroke(); }
  if (d.earrings) { E(27, 52, 2.5, 2.5, '#f2c230'); E(69, 52, 2.5, 2.5, '#f2c230'); }
  if (d.cigar) { c.fillStyle = '#6b4a2a'; c.fillRect(54, 57, 16, 4); c.fillStyle = '#ff8a3a'; c.fillRect(70, 57, 3, 4); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(73, 56); c.quadraticCurveTo(78, 46, 74, 38); c.stroke(); }
  /* "looking back" flashback tint: soft-light keeps hair/skin contrast (flat source-over here
     crushed dark hair into a near-black bg, reading as bald on any non-inked 'vo' character) */
  if (d.vo) { c.globalCompositeOperation = 'soft-light'; c.fillStyle = 'rgba(60,110,120,.55)'; c.fillRect(0, 0, 96, 96); c.globalCompositeOperation = 'source-over'; }
}
UI.portrait = portrait;

/* ---------- dialogue ---------- */
let dlg = null;
UI.abortDialogue = function () {
  dlg = null;
  show('dialog', false);
  $('dialog').classList.remove('drv');
  show('bars', false);
  clearTimeout(cardT);
  cardCb = null;
  if (G.state === 'card') { show('card', false); UI.dropPoster($('card')); }
};
UI.dialog = function (lines, cb) {
  if (!lines || !lines.length) { cb && cb(); return; }
  // Driving dialogue (e.g. a handler calling in) must never take over the drive screen:
  // the player keeps full steering/gas/brake control and the touch pad stays up.
  const driving = !!(G.player && G.player.car);
  dlg = { lines, i: 0, n: 0, cb, t: 0, driving, wait: 0 };
  if (driving) { $('dialog').classList.add('drv'); show('dialog', true); }
  else { G.state = 'dialog'; show('dialog', true); show('bars', true); show('touch', false); show('bPause', false); show('keys', false); }
  try { AudioSys.duck(.6); AudioSys.duckChapterSting(true); } catch (e) {} if (window.VoiceSys) VoiceSys.scene(lines); /* VOICE */ setLine();
};
function setLine() { const L = dlg.lines[dlg.i], key = L[0], d = CAST[key] || { name: key }; dlg.n = 0; dlg.text = L[1]; dlg.wait = 0; $('dwho').textContent = d.name; $('dtxt').textContent = ''; $('dbox').classList.toggle('vo', !!d.vo); portrait($('dport'), key); if (window.VoiceSys) {
  if (L[2] === 'caption') VoiceSys.stop();
  else VoiceSys.line(key, L[1], dlg.lines[dlg.i + 1]);
} /* VOICE */ }
function advance() { if (!dlg || dlg.driving) return; if (dlg.n < dlg.text.length) { dlg.n = dlg.text.length; $('dtxt').textContent = dlg.text; return; } U.sfx('blip'); dlg.i++; if (dlg.i >= dlg.lines.length) endDialog(); else setLine(); }
function endDialog() { if (window.VoiceSys) VoiceSys.stop(); /* VOICE */ const cb = dlg && dlg.cb; const wasDriving = dlg && dlg.driving; dlg = null; show('dialog', false); $('dialog').classList.remove('drv'); if (!wasDriving) { show('bars', false); G.state = 'play'; UI.playChrome(true); } try { AudioSys.duck(0); AudioSys.duckChapterSting(false); } catch (e) {} cb && cb(); }
UI.tick = function (dt) {
  // Driving dialogue keeps G.state === 'play' so the player keeps driving while it plays
  // (see UI.dialog above), which is exactly what let Escape pause the game in the middle
  // of one: G.state flips to 'pause' but this function kept running every frame anyway,
  // so the line's text kept filling in, its auto-advance timer (dlg.wait) kept counting
  // down, and a finished line could still fire setLine()/endDialog() -> the mission's
  // callback -> completion and payout, all while the pause screen was up. Freeze the
  // dialogue clock itself on pause; voice.js separately stops the clip's own audio timeline
  // (see its blocked()/valid() checks), and both resume from the same spot on unpause since
  // neither dlg.n/dlg.wait nor the clip's position were touched while frozen.
  const paused = G.state === 'pause';
  { /* subtitles off: the words hide only while that line's voice clip is audibly playing, so an unvoiced line always shows */ const hs = !!(dlg && G.DRIVE.subs === 'off' && window.VoiceSys && VoiceSys.speaking && VoiceSys.speaking()), ds = $('dtxt').style; if ((ds.visibility === 'hidden') !== hs) ds.visibility = hs ? 'hidden' : ''; }
  if (!paused) {
  if (dlg && dlg.n < dlg.text.length) { dlg.n = Math.min(dlg.text.length, dlg.n + dt * 62); $('dtxt').textContent = dlg.text.slice(0, dlg.n | 0); } if (dlg) { dlg.t += dt; const b = dlg.t % 4.3, k = b < 4 ? -1 : b < 4.07 ? 0 : b < 4.14 ? 1 : b < 4.21 ? 2 : 3; if (k >= 0 && k !== dlg.bk) inked($('dport'), dlg.lines[dlg.i][0], [.04, .078, .12, 1][k]); dlg.bk = k;
    // Driving dialogue auto-advances on a timer instead of waiting for a tap, since the
    // player's hands stay on the wheel.
    if (dlg.driving && dlg.n >= dlg.text.length) {
      dlg.wait += dt;
      const vd = window.VoiceSys && VoiceSys.duration && VoiceSys.duration(dlg.lines[dlg.i][0], dlg.text);
      const waitFor = (typeof vd === 'number' && vd > 0) ? vd + 0.4 : 1.4 + dlg.text.length * .035;
      if (dlg.wait > waitFor) { dlg.i++; if (dlg.i >= dlg.lines.length) endDialog(); else setLine(); }
    }
  } if (ring) stepRing(dt); }
  if (!G.keysSeen) { const cab = G.player && G.player.car && G.player.car.type === 'taxi' && G.S.cur === 'fist';
    $('keys').innerHTML = '<b>W/S</b> go &middot; <b>A/D</b> turn &middot; <b>F</b> car &middot; <b>J</b> or click ' + (cab ? 'horn' : 'fire') + ' &middot; <b>Space</b> handbrake &middot; <b>Q</b> weapon &middot; <b>R</b> radio &middot; <b>M</b> map'; } };
$('dialog').addEventListener('pointerdown', e => { if (e.target.id === 'dskip') return; e.preventDefault(); advance(); });
// Skip Scene must clear the whole scripted scene, not just this dialog box: the mission
// runner's next() chains several say/sayf/card steps into one cutscene, so flag the chain
// to fast-forward and let it run until a step that needs player input turns the flag back off.
$('dskip').addEventListener('click', e => { e.stopPropagation(); if (dlg && G.state !== 'pause') { G.skipScene = true; endDialog(); } });
UI.playChrome = function (on) { show('touch', on); show('bPause', on); show('keys', on && !G.keysSeen); if (on) { const a = document.activeElement; if (a && a.tagName === 'BUTTON') a.blur(); } /* A11Y: no focus left on a closed menu's button */ };

/* ---------- cards, banners, fades ---------- */
let cardCb = null, cardT = null;
/* Poster art (gptart.js). A still poster is drawn once when a card opens; the title poster is animated by main.js. Nothing here draws in the play state. */
const wrapTitle = t => { t = String(t); if (t.length <= 14 || t.indexOf(' ') < 0) return t; let best = t, bd = 1e9; for (let i = 0; i < t.length; i++) if (t[i] === ' ') { const d = Math.abs(i - (t.length - i)); if (d < bd) { bd = d; best = t.slice(0, i) + '\n' + t.slice(i + 1); } } return best; };
UI.posterCanvas = function (host) { let cv = host.querySelector('.pcv'); if (cv) cv.remove(); cv = document.createElement('canvas'); cv.className = 'pcv'; cv.setAttribute('aria-hidden', 'true'); const w = window.innerWidth || 390, h = window.innerHeight || 760, k = Math.min(window.devicePixelRatio || 1, 2, 1600 / Math.max(w, h)); cv.width = Math.max(2, Math.round(w * k)); cv.height = Math.max(2, Math.round(h * k)); host.insertBefore(cv, host.firstChild); return cv; };
UI.poster = function (host, id, title, sub, seed, time) { if (!window.GPTART) { host.classList.remove('pst'); return null; } try { const cv = UI.posterCanvas(host); GPTART.poster(cv, id, { title: wrapTitle(title), subtitle: String(sub || '').replace(/\u00b7/g, '\u2022'), seed, time: time || .3 }); host.classList.add('pst'); return cv; } catch (e) { console.warn('poster', e.message); const c = host.querySelector('.pcv'); if (c) c.remove(); host.classList.remove('pst'); return null; } };
UI.dropPoster = function (host) { const c = host.querySelector('.pcv'); if (c) { c.width = c.height = 1; c.remove(); } host.classList.remove('pst'); };
UI.card = function (o, cb) { $('c1').textContent = o.over || ''; $('c2').textContent = o.title || ''; $('c3').textContent = o.under || ''; show('card', true); UI.poster($('card'), o.poster || 'quarter', o.title || 'Neutral Ground', o.over || '', o.seed || o.title); G.state = 'card'; UI.playChrome(false); try { AudioSys.sting('chapter'); } catch (e) {} cardCb = cb; clearTimeout(cardT); cardT = setTimeout(closeCard, o.ms || 4200); };
function closeCard() { if (G.state !== 'card') return; clearTimeout(cardT); show('card', false); UI.dropPoster($('card')); G.state = 'play'; UI.playChrome(true); try { AudioSys.fadeChapterSting(250); } catch (e) {} const cb = cardCb; cardCb = null; cb && cb(); }
$('card').addEventListener('pointerdown', () => { if (performance.now() - cardShown > 700) closeCard(); }); let cardShown = 0; new MutationObserver(() => { if ($('card').classList.contains('on')) cardShown = performance.now(); }).observe($('card'), { attributes: true });
let banT = null;
UI.banner = function (t1, t2, fail, ms) { $('b1').textContent = t1; $('b2').textContent = t2 || ''; $('banner').classList.toggle('fail', !!fail); show('banner', false); void $('banner').offsetWidth; show('banner', true); clearTimeout(banT); banT = setTimeout(() => show('banner', false), ms || 3200); };
UI.fade = function (on) { $('fade').style.opacity = on ? 1 : 0; };

/* ---------- choices ---------- */
UI.choice = function (title, text, opts, cb) { $('chT').textContent = title; $('chP').textContent = text || ''; const o = $('chO'); o.innerHTML = ''; const prev = G.state; G.state = 'menu'; UI.playChrome(false);
  opts.forEach(op => { const b = document.createElement('button'); b.className = 'opt'; b.textContent = op.label; if (op.sub) { const s = document.createElement('small'); s.textContent = op.sub; b.appendChild(s); } b.addEventListener('click', () => { U.sfx('select'); show('choice', false); G.state = prev === 'menu' ? 'play' : prev; if (G.state === 'play') UI.playChrome(true); cb(op.k); }); o.appendChild(b); });
  show('choice', true); };

/* ---------- pawn shop ---------- */
UI.shop = function () { const L = $('shopL'); L.innerHTML = ''; G.state = 'menu'; UI.playChrome(false);
  const refreshMoney = () => { $('shopMoney').textContent = 'You have $' + S.money; };
  refreshMoney();
  const items = [{ k: 'pistol', n: '.38 Special', d: '24 rounds. Fits in a po-boy bag.', p: 150, a: 24 }, { k: 'shotgun', n: 'Pump 12-Gauge', d: '12 shells. For ducks, officially.', p: 650, a: 12 }, { k: 'smg', n: 'Machine Pistol', d: '60 rounds. He never saw it, you never bought it.', p: 1500, a: 60 }, { k: 'hp', n: 'Muffuletta, whole', d: 'Fixes everything short of a bullet.', p: 35, a: 0 }];
  items.forEach(it => { const d = document.createElement('div'); d.className = 'item'; d.innerHTML = '<b></b><span></span>'; d.children[0].textContent = it.n + ' \u2014 $' + it.p; d.children[1].textContent = it.d; const b = document.createElement('button'); b.className = 'btn alt'; b.textContent = 'Buy'; b.addEventListener('click', () => { if (S.money < it.p) { b.textContent = 'Short'; U.sting('fail'); return; } S.money -= it.p; refreshMoney(); U.sfx('cash'); if (it.k === 'hp') G.player.hp = 100; else { S.wpn[it.k] += it.a; S.cur = it.k; G.player.cd = 0; G.player._chainUntil = 0; G.player._nextPistol = 0; } b.textContent = 'Sold'; setTimeout(() => b.textContent = 'Buy', 700); }); d.appendChild(b); L.appendChild(d); });
  const gearRows84 = [];
  function drawGear84(cooldown) {
    for (const row of gearRows84) row.remove();
    gearRows84.length = 0;
    const a = G.armor84(), mi = S.mi;
    const names = ['Secondhand Vest', 'Police Surplus Vest', 'Military Flak Jacket'];
    function addGear(name, desc, price, tier) {
      const row = document.createElement('div');
      row.className = 'item';
      row.innerHTML = '<b></b><span></span>';
      row.children[0].textContent = name + (price ? ' — $' + price : '');
      row.children[1].textContent = desc;
      const b = document.createElement('button');
      b.className = 'btn alt';
      b.textContent = price ? 'Buy' : 'Full';
      b.disabled = !price || cooldown;
      if (cooldown && price) setTimeout(() => { b.disabled = false; }, 450);
      b.addEventListener('click', () => {
        if (b.disabled || !price || G.state !== 'menu' || !L.contains(b)) return;
        const live = G.armor84();
        if (S.mi !== mi || live.tier !== a.tier || live.left !== a.left) {
          drawGear84(false);
          return;
        }
        if (S.money < price) { b.textContent = 'Short'; U.sting('fail'); return; }
        b.disabled = true;
        S.money -= price;
        refreshMoney();
        S.flags.armorTier84 = tier;
        S.flags.armorLeft84 = tier * 25;
        U.sfx('cash');
        drawGear84(true);
      });
      row.appendChild(b);
      L.appendChild(row);
      gearRows84.push(row);
    }
    if (a.tier) {
      addGear('Replacement Inserts', names[a.tier - 1] + ' · ' + a.left + '/' + a.cap + ' · $10 per point',
        Math.ceil((a.cap - a.left) * 10), a.tier);
    }
    if (a.tier < 3 && mi >= 4 + 2 * a.tier) {
      const next = a.tier + 1;
      addGear(names[a.tier], 'Absorbs half of gun damage. Includes ' + (next * 25) + ' points.',
        next === 1 ? 1500 : next * 2000, next);
    }
  }
  drawGear84(false);
  const closetRows = [];
  function closetState() { if (!S.flags.cosmetics) S.flags.cosmetics = { unlocked: ['base'], equipped: 'base' }; return S.flags.cosmetics; }
  function drawCloset() {
    for (const row of closetRows) row.remove();
    closetRows.length = 0;
    const c = closetState();
    G.OUTFIT_PRESETS.forEach(preset => {
      const owned = c.unlocked.indexOf(preset.k) >= 0;
      const equipped = c.equipped === preset.k;
      const row = document.createElement('div');
      row.className = 'item';
      row.innerHTML = '<b></b><span></span>';
      row.children[0].textContent = preset.n + (preset.p ? ' \u2014 $' + preset.p : '');
      row.children[1].textContent = preset.d;
      const b = document.createElement('button');
      b.className = 'btn alt';
      b.textContent = equipped ? 'Worn' : owned ? 'Wear' : 'Buy';
      b.disabled = equipped;
      b.addEventListener('click', () => {
        if (b.disabled) return;
        if (!owned) {
          if (S.money < preset.p) { b.textContent = 'Short'; U.sting('fail'); return; }
          S.money -= preset.p;
          refreshMoney();
          c.unlocked.push(preset.k);
          U.sfx('cash');
        }
        c.equipped = preset.k;
        G.applyOutfit(preset.k);
        drawCloset();
      });
      row.appendChild(b);
      L.appendChild(row);
      closetRows.push(row);
    });
  }
  drawCloset();
  const snitchRows = [];
  function drawSnitch() {
    for (const row of snitchRows) row.remove();
    snitchRows.length = 0;
    if (!(G.era93 && G.era93())) return;   // m29 is array index 28; S.mi is the in-progress mission's own index (not yet incremented until it completes), so a literal S.mi>=29 check only goes true after m29 itself is already finished. Use G.era93() (S.mi >= m29's real index) so this (and the Act Three meter HUD in render.js) is live from the moment m29 starts, matching core.js/flavor.js/main.js/render3d.js, which all gate the same way.
    const defs = [
      { k: 'crewTrust', n: 'Pay a Snitch in the House', d: 'Cash, quiet, for a word in the right ear. Raises crew trust.' },
      { k: 'tfConfidence', n: 'Pay an Informant for Doucette', d: "Buys confidence in what you're feeding the task force." }
    ];
    defs.forEach(def => {
      const cur = S.flags[def.k] ?? 50, buyable = cur < 40;
      const pts = Math.min(5, Math.max(0, 40 - cur)), price = pts * 40;
      const row = document.createElement('div');
      row.className = 'item';
      row.innerHTML = '<b></b><span></span>';
      row.children[0].textContent = def.n + (buyable ? ' \u2014 $40/pt' : ' \u2014 Earn the rest');
      row.children[1].textContent = def.d + ' (' + cur + '/100)' + (buyable ? '' : ' \u2014 past 40, only mission choices move this.');
      const b = document.createElement('button');
      b.className = 'btn alt';
      b.textContent = buyable ? 'Buy ' + pts : (cur >= 100 ? 'Full' : 'Locked');
      b.disabled = !buyable;
      b.addEventListener('click', () => {
        if (b.disabled || !buyable || G.state !== 'menu' || !L.contains(b) || !G.era93()) return;
        if (S.flags[def.k] !== cur) return drawSnitch();
        if (S.money < price) { b.textContent = 'Short'; U.sting('fail'); return; }
        S.money -= price;
        refreshMoney();
        S.flags[def.k] = cur + pts;
        U.sfx('cash');
        drawSnitch();
      });
      row.appendChild(b);
      L.appendChild(row);
      snitchRows.push(row);
    });
  }
  drawSnitch();
  show('shop', true); };
$('shopX').addEventListener('click', () => { show('shop', false); G.state = 'play'; UI.playChrome(true); G.save && G.save(); });

/* ---------- pause ---------- */
/* Pause-menu city map by GPT-6.3 Astra: sizes itself to the phone, few labels in the overview, tap to zoom, drag to pan, greedy label collision avoidance. Replaces G.drawBigMap for the pause menu. */
(() => {
const maps = new WeakMap();
let active = null;

const UI_FONT = 'Cambria,"Times New Roman","Liberation Serif",serif';
const DISPLAY_FONT = 'Georgia,Cambria,"Times New Roman",serif';
const GOLD = "#f2d59b";
const PINK = "#ff5aaa";
const DARK = "#12202a";
const CREAM = "#faf6e9";
const ZOOM = 2.6;
const TAP = 8;
const PAD = 3;

const priorities = new Map([
["LAKE BEAUVENT", 0],
["MISSISSIPPI RIVER", 1],
["The King's Ward", 2],
["The Irish Cut", 3],
["The Exchange", 4],
["Faubourg Tambour", 5],
["World's Fair", 6],
["Couronne Point", 7],
["Bayou Lanterne", 8],
["Chicory Bend", 9],
["Faubourg Rosier", 20],
["Oleander Place", 21],
["Press End", 22],
["Shell Ridge", 22],
["Lakeshore", 23],
["Mercy Ward", 24],
["Cotton Row", 25],
["Bellefleur", 26],
["Tin Shed Crossing", 32],
["Sugar Kettle", 33],
["Last Light", 34],
["Grand Lagoon Park", 28],
["Pelican Dome", 29],
["Heron Grove Park", 30],
["Shell Road Race Course", 31]
]);

function clamp(v, lo, hi) {
return Math.max(lo, Math.min(hi, v));
}

function createMap(canvas) {
const c = canvas.getContext("2d");
let w = 0, h = 0;
let zoomed = false;
let cx = W.MW / 2, cy = W.MH / 2;
let scale = 1, ox = 0, oy = 0;
let buttonX = 0, buttonY = 0;
let pointer = null;
let pending = false;

function visible() {
if (!canvas.isConnected || !canvas.clientWidth ||
!canvas.getClientRects().length) return false;
if (typeof canvas.checkVisibility === "function") {
return canvas.checkVisibility({
visibilityProperty: true,
opacityProperty: true
});
}
return window.getComputedStyle(canvas).visibility !== "hidden";
}

function setView() {
scale = w / W.MW * (zoomed ? ZOOM : 1);
const halfW = w / (2 * scale);
const halfH = h / (2 * scale);

cx = halfW >= W.MW / 2
? W.MW / 2
: clamp(cx, halfW, W.MW - halfW);
cy = halfH >= W.MH / 2
? W.MH / 2
: clamp(cy, halfH, W.MH - halfH);

ox = w / 2 - cx * scale;
oy = h / 2 - cy * scale;
}

function project(tx, ty) {
return { x: ox + tx * scale, y: oy + ty * scale };
}

function worldPoint(o) {
return project(o.x / W.T, o.y / W.T);
}

function resize() {
const width = canvas.clientWidth;
if (!width) return;

w = width;
const ratio = w < 520 ? 0.62 : w < 800 ? 0.58 : 0.55;
h = Math.ceil(Math.max(w * ratio, w * W.MH / W.MW));

const dpr = Math.min(2, window.devicePixelRatio || 1);
const bw = Math.round(w * dpr);
const bh = Math.round(h * dpr);

canvas.style.height = h + "px";
if (canvas.width !== bw) canvas.width = bw;
if (canvas.height !== bh) canvas.height = bh;

c.setTransform(bw / w, 0, 0, bh / h, 0, 0);
c.imageSmoothingEnabled = false;

buttonX = w - 23;
buttonY = 23;
draw();
}

function pill(x, y, width, height, radius, fill, stroke) {
const r = Math.min(radius, height / 2, width / 2);
c.beginPath();
c.moveTo(x + r, y);
c.lineTo(x + width - r, y);
c.arcTo(x + width, y, x + width, y + r, r);
c.lineTo(x + width, y + height - r);
c.arcTo(x + width, y + height, x + width - r, y + height, r);
c.lineTo(x + r, y + height);
c.arcTo(x, y + height, x, y + height - r, r);
c.lineTo(x, y + r);
c.arcTo(x, y, x + r, y, r);
c.closePath();
c.fillStyle = fill;
c.fill();
if (stroke) {
c.strokeStyle = stroke;
c.lineWidth = 1;
c.stroke();
}
}

function disc(x, y, radius, fill, stroke, width) {
c.beginPath();
c.arc(x, y, radius, 0, TAU);
c.fillStyle = fill;
c.fill();
if (stroke) {
c.lineWidth = width;
c.strokeStyle = stroke;
c.stroke();
}
}

function drawBase() {
c.fillStyle = DARK;
c.fillRect(0, 0, w, h);

const src = G.miniCanvas;
if (!src || !src.width || !src.height) return;

const tx0 = Math.max(0, -ox / scale);
const ty0 = Math.max(0, -oy / scale);
const tx1 = Math.min(W.MW, (w - ox) / scale);
const ty1 = Math.min(W.MH, (h - oy) / scale);
const tw = tx1 - tx0, th = ty1 - ty0;

if (tw <= 0 || th <= 0) return;

const sx = src.width / W.MW;
const sy = src.height / W.MH;

c.imageSmoothingEnabled = false;
c.drawImage(
src,
tx0 * sx, ty0 * sy, tw * sx, th * sy,
ox + tx0 * scale, oy + ty0 * scale,
tw * scale, th * scale
);

if (!zoomed) {
c.fillStyle = "rgba(255,217,90,.38)";
c.fillRect(0, Math.max(0, oy - 1), w, 1);
c.fillRect(0, Math.min(h - 1, oy + W.MH * scale), w, 1);
}
}

function draw() {
if (!w || !h) return;
setView();

c.save();
c.globalAlpha = 1;
c.globalCompositeOperation = "source-over";
c.lineJoin = "round";
c.lineCap = "round";
c.textAlign = "left";
c.textBaseline = "alphabetic";

drawBase();

const occupied = [];
const markers = [];
const placed = [];

function reserve(x, y, width, height) {
occupied.push({ x, y, w: width, h: height });
}

function reserveCircle(x, y, r) {
reserve(x - r, y - r, r * 2, r * 2);
}

function free(x, y, width, height) {
for (const b of occupied) {
if (x < b.x + b.w + PAD &&
x + width + PAD > b.x &&
y < b.y + b.h + PAD &&
y + height + PAD > b.y) return false;
}
return true;
}

function onscreen(p, r) {
return p.x >= -r && p.x <= w + r &&
p.y >= -r && p.y <= h + r;
}

// Reserve the masthead, zoom control and footer first.
const city = W.CITY || "New Crescent";
const citySize = w < 340 ? 13 : 15;
const cityFont = citySize + "px " + DISPLAY_FONT;
const subFont = "700 16px " + UI_FONT;

c.font = cityFont;
const cityWidth = c.measureText(city).width;
c.font = subFont;
const subWidth = c.measureText(G.era93 && G.era93() ? "LOUISIANA - 1993" : "LOUISIANA - 1984").width;

const headW = Math.min(
w - 62,
Math.ceil(Math.max(cityWidth, subWidth)) + 20
);
const headH = 39;

reserve(6, 6, headW, headH);
reserveCircle(buttonX, buttonY, 18);

const hint = zoomed
? "DRAG TO PAN - TAP TO ZOOM OUT"
: "TAP TO ZOOM";
const credit = "© OpenStreetMap contributors";
const hintFont = "700 16px " + UI_FONT;
const creditFont = "500 16px " + UI_FONT;

c.font = hintFont;
const hintW = Math.min(w - 12, Math.ceil(c.measureText(hint).width) + 16);
c.font = creditFont;
const creditW = Math.min(w - 12, Math.ceil(c.measureText(credit).width) + 14);

const footH = 19;
const creditX = w - creditW - 6;
const creditY = h - footH - 6;
const hintX = 6;
const hintY = hintW + creditW + 18 <= w
? creditY
: creditY - footH - 4;

reserve(hintX, hintY, hintW, footH);
reserve(creditX, creditY, creditW, footH);

// Mission markers and objective retain their screen-space size.
const blips = G.R && G.R.blips || [];
for (const b of blips) {
const p = worldPoint(b);
if (!onscreen(p, 12)) continue;
markers.push({ x: p.x, y: p.y, col: b.col || GOLD, lab: b.lab });
reserveCircle(p.x, p.y, 11);
}

let target = null;
if (G.R && G.R.target) {
const p = worldPoint(G.R.target);
if (onscreen(p, 13)) {
target = p;
reserveCircle(p.x, p.y, 12);
}
}

let player = null;
if (G.player) {
const p = worldPoint(G.player);
if (onscreen(p, 16)) {
player = { x: p.x, y: p.y, a: G.player.a || 0 };
reserveCircle(p.x, p.y, 15);
}
}

// Stable priority sorting keeps labels deterministic.
const labels = (W.MAPLABELS || []).map((item, i) => {
const text = item[2] === "World's Fair" && G.era93 && G.era93() ? 'Convention Center' : item[2];
return {
tx: item[0],
ty: item[1],
text,
col: item[3] || "#fff",
priority: priorities.has(text) ? priorities.get(text) : 15,
order: i
};
}).filter(item => zoomed || item.priority <= 10);

labels.sort((a, b) =>
a.priority - b.priority || a.order - b.order
);

function measureLine(text, size) {
const m = c.measureText(text);
const left = Math.max(0, m.actualBoundingBoxLeft || 0);
const right = Math.max(m.width, m.actualBoundingBoxRight || 0);
const ascent = Math.max(
size * 0.78,
m.actualBoundingBoxAscent || 0
);
const descent = Math.max(
size * 0.22,
m.actualBoundingBoxDescent || 0
);
return {
text,
width: left + right,
left,
ascent,
descent,
height: ascent + descent
};
}

function makeLayout(lines, size) {
const measured = lines.map(s => measureLine(s, size));
const gap = 1;
const halo = 2;
const width = Math.ceil(
Math.max(...measured.map(m => m.width)) + halo * 2
);
const height = Math.ceil(
measured.reduce((sum, m) => sum + m.height, 0) +
gap * (measured.length - 1) + halo * 2
);
return { measured, width, height, gap, halo };
}

function layoutsFor(text, size) {
const single = makeLayout([text], size);
const layouts = [single];
if (text.length < 10 || !text.includes(" ")) return layouts;

const words = text.trim().split(/\s+/);
let best = null, bestScore = Infinity;

for (let i = 1; i < words.length; i++) {
const first = words.slice(0, i).join(" ");
const second = words.slice(i).join(" ");
if (first === "&" || second === "&") continue;

const split = makeLayout([first, second], size);
const a = split.measured[0].width;
const b = split.measured[1].width;
const score = Math.max(a, b) + Math.abs(a - b) * 0.32;

if (score < bestScore) {
bestScore = score;
best = split;
}
}
if (best && best.width < single.width - 5) layouts.push(best);
return layouts;
}

function placeLabel(item) {
const p = project(item.tx, item.ty);
if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) return;

const water = item.priority < 2;
const size = 16;
const font = "700 " + size + "px " + UI_FONT;
c.font = font;

const layouts = layoutsFor(item.text, size);
const edge = 3;
const tried = new Set();
const candidates = [];

function candidate(layout, dx, dy, split) {
const bw = layout.width, bh = layout.height;
if (bw + edge * 2 > w || bh + edge * 2 > h) return;

const x = clamp(
Math.round(p.x + dx - bw / 2),
edge, w - bw - edge
);
const y = clamp(
Math.round(p.y + dy - bh / 2),
edge, h - bh - edge
);

const key = x + ":" + y + ":" + bw + ":" + bh;
if (tried.has(key)) return;
tried.add(key);

const ax = x + bw / 2 - p.x;
const ay = y + bh / 2 - p.y;

candidates.push({
x, y, layout, split,
distance: ax * ax + ay * ay
});
}

function attempt(q) {
const { x, y, layout } = q;
if (!free(x, y, layout.width, layout.height)) return false;

reserve(x, y, layout.width, layout.height);
placed.push({
x, y, layout, font,
color: item.col,
water
});
return true;
}

const directions = [
[0, -1], [0, 1],
[-1, 0], [1, 0],
[-1, -1], [1, -1],
[-1, 1], [1, 1]
];

for (let i = 0; i < layouts.length; i++) {
const layout = layouts[i];
const hw = layout.width / 2;
const hh = layout.height / 2;

candidate(layout, 0, 0, i);

for (const [sx, sy] of directions) {
const diagonal = sx !== 0 && sy !== 0;

// Clear the nearer edge of the label box along this ray.
const extent = diagonal ? Math.min(hw, hh) : sx ? hw : hh;
const near = Math.ceil(extent + 14);
const far = Math.max(
near + 7,
Math.ceil(extent + 19),
diagonal ? 24 : 33
);

candidate(layout, sx * near, sy * near, i);
candidate(layout, sx * far, sy * far, i);
}
}

// Compare actual displacement after viewport clamping.
candidates.sort((a, b) =>
a.distance - b.distance || a.split - b.split
);

for (const q of candidates) {
if (attempt(q)) return;
}

// Important overview labels get one final search through the
// gaps between compass rays, especially around clustered blips.
if (!zoomed && item.priority <= 10) {
  const radius = 130;
  const rows = [];
  candidates.length = 0;

  // Each half-row advances horizontally away from the anchor.
  // Its clamped distance is nondecreasing.
  function advance(row) {
    while (Math.abs(row.dx) <= row.end) {
      candidate(layouts[row.i], row.dx, row.dy, row.i);
      row.dx += row.step;

      if (candidates.length) {
        row.q = candidates.pop();
        return true;
      }
    }

    return false;
  }

  function before(a, b) {
    return a.q.distance < b.q.distance ||
      (a.q.distance === b.q.distance &&
       a.q.split < b.q.split);
  }

  function sink(i) {
    const row = rows[i];

    for (
      let j = 2 * i + 1;
      j < rows.length;
      j = 2 * i + 1
    ) {
      if (
        j + 1 < rows.length &&
        before(rows[j + 1], rows[j])
      ) j++;

      if (!before(rows[j], row)) break;

      rows[i] = rows[j];
      i = j;
    }

    rows[i] = row;
  }

  for (let i = 0; i < layouts.length; i++) {
    for (let dy = -radius; dy <= radius; dy++) {
      const end = Math.floor(
        Math.sqrt(radius * radius - dy * dy)
      );

      for (let step = 1; step >= -1; step -= 2) {
        const row = {
          i,
          dy,
          end,
          step,
          dx: step > 0 ? 0 : -1,
          q: null
        };

        if (advance(row)) rows.push(row);
      }
    }
  }

  // Keep one pending candidate per half-row.
  for (let i = (rows.length >> 1) - 1; i >= 0; i--) {
    sink(i);
  }

  while (rows.length) {
    const row = rows[0];

    if (attempt(row.q)) return;

    if (!advance(row)) {
      const last = rows.pop();

      if (!rows.length) break;

      rows[0] = last;
    }

    sink(0);
  }
}
}

for (const item of labels) placeLabel(item);

// Paint measured layouts with a solid ink halo.
c.textAlign = "left";
c.textBaseline = "alphabetic";

for (const label of placed) {
const layout = label.layout;
c.font = label.font;
c.strokeStyle = "rgba(7,20,30,.96)";
c.lineWidth = label.water ? 3.8 : 3.4;
c.fillStyle = label.color;

let yy = label.y + layout.halo;
for (const m of layout.measured) {
const xx = label.x + (layout.width - m.width) / 2 + m.left;
const baseline = yy + m.ascent;
c.strokeText(m.text, xx, baseline);
c.fillText(m.text, xx, baseline);
yy += m.height + layout.gap;
}
}

// City masthead.
pill(6, 6, headW, headH, 8,
"rgba(9,25,35,.88)", "rgba(243,230,196,.25)");
c.textAlign = "left";
c.textBaseline = "alphabetic";
c.font = cityFont;
c.fillStyle = CREAM;
c.fillText(city, 16, 23, headW - 20);
c.font = subFont;
c.fillStyle = GOLD;
c.fillText(G.era93 && G.era93() ? "LOUISIANA - 1993" : "LOUISIANA - 1984", 16, 37, headW - 20);

// Interaction hint and required attribution.
pill(hintX, hintY, hintW, footH, 8, "rgba(9,25,35,.88)");
c.font = hintFont;
c.textBaseline = "middle";
c.fillStyle = GOLD;
c.fillText(hint, hintX + 8, hintY + footH / 2 + 0.5, hintW - 16);

pill(creditX, creditY, creditW, footH, 8, "rgba(9,25,35,.88)");
c.font = creditFont;
c.fillStyle = CREAM;
c.fillText(credit, creditX + 7, creditY + footH / 2 + 0.5, creditW - 14);

// Gold zoom control with a larger invisible touch target.
disc(buttonX, buttonY, 16, "rgba(9,25,35,.92)", GOLD, 1.5);
c.strokeStyle = GOLD;
c.lineWidth = 2.4;
c.beginPath();
c.moveTo(buttonX - 6, buttonY);
c.lineTo(buttonX + 6, buttonY);
if (!zoomed) {
c.moveTo(buttonX, buttonY - 6);
c.lineTo(buttonX, buttonY + 6);
}
c.stroke();

// Mission blips.
c.font = "700 16px " + UI_FONT;
c.textAlign = "center";
c.textBaseline = "middle";

for (const b of markers) {
disc(b.x, b.y, 9, b.col, DARK, 2.5);
if (b.lab != null && b.lab !== "") {
const letter = String(b.lab).charAt(0);
c.lineWidth = 2.4;
c.strokeStyle = DARK;
c.fillStyle = "#fff";
c.strokeText(letter, b.x, b.y + 0.5);
c.fillText(letter, b.x, b.y + 0.5);
}
}

if (target) {
disc(target.x, target.y, 9, PINK, DARK, 2.5);
disc(target.x, target.y, 3.5, CREAM);
}

// Player always draws last. Heading zero points east.
if (player) {
c.save();
c.translate(player.x, player.y);
c.rotate(player.a);
c.beginPath();
c.moveTo(13, 0);
c.lineTo(-9, -8);
c.lineTo(-5, 0);
c.lineTo(-9, 8);
c.closePath();
c.strokeStyle = "#07141e";
c.lineWidth = 4.5;
c.stroke();
c.fillStyle = "#fff";
c.fill();
c.restore();
}

c.restore();
}

function localPoint(e) {
const r = canvas.getBoundingClientRect();
return {
x: (e.clientX - r.left) * w / (r.width || w),
y: (e.clientY - r.top) * h / (r.height || h)
};
}

function buttonHit(p) {
const dx = p.x - buttonX, dy = p.y - buttonY;
return dx * dx + dy * dy <= 22 * 22;
}

function changeZoom(next, point, aboutPlayer) {
if (next === zoomed) return;

if (next) {
if (aboutPlayer && G.player) {
cx = G.player.x / W.T;
cy = G.player.y / W.T;
} else {
cx = clamp((point.x - ox) / scale, 0, W.MW);
cy = clamp((point.y - oy) / scale, 0, W.MH);
}
} else {
cx = W.MW / 2;
cy = W.MH / 2;
}

zoomed = next;
canvas.style.touchAction = zoomed ? "none" : "pan-y";
draw();
}

function clearPointer() {
if (!pointer) return;
const id = pointer.id;
pointer = null;
if (canvas.hasPointerCapture(id)) {
canvas.releasePointerCapture(id);
}
}

function pointerDown(e) {
if (pointer || e.isPrimary === false || e.button !== 0 || !w) return;

const p = localPoint(e);
pointer = {
id: e.pointerId,
x: p.x,
y: p.y,
cx,
cy,
scale,
dragging: false,
button: buttonHit(p)
};

canvas.setPointerCapture(e.pointerId);
if (zoomed && e.cancelable) e.preventDefault();
}

function updateDrag(p) {
if (!pointer) return;
const dx = p.x - pointer.x;
const dy = p.y - pointer.y;

if (!pointer.dragging && dx * dx + dy * dy >= TAP * TAP) {
pointer.dragging = true;
}

if (!pointer.dragging || !zoomed || pointer.button) return;

const oldX = cx, oldY = cy;
cx = pointer.cx - dx / pointer.scale;
cy = pointer.cy - dy / pointer.scale;
setView();

if (cx !== oldX || cy !== oldY) draw();
}

function pointerMove(e) {
if (!pointer || pointer.id !== e.pointerId) return;
if (zoomed && e.cancelable) e.preventDefault();
updateDrag(localPoint(e));
}

function pointerUp(e) {
if (!pointer || pointer.id !== e.pointerId) return;

const p = localPoint(e);
updateDrag(p);
const tap = !pointer.dragging;
const button = pointer.button;
clearPointer();

if (!tap || p.x < 0 || p.x > w || p.y < 0 || p.y > h) return;
if (button && !buttonHit(p)) return;

changeZoom(!zoomed, p, button);
}

function pointerCancel(e) {
if (pointer && pointer.id === e.pointerId) clearPointer();
}

function wheel(e) {
if (!w || pointer || e.deltaY === 0 || e.ctrlKey) return;

const next = e.deltaY < 0;
if (next === zoomed) return;

if (e.cancelable) e.preventDefault();
changeZoom(next, localPoint(e), false);
}

canvas.addEventListener("pointerdown", pointerDown);
canvas.addEventListener("pointermove", pointerMove);
canvas.addEventListener("pointerup", pointerUp);
canvas.addEventListener("pointercancel", pointerCancel);
canvas.addEventListener("lostpointercapture", pointerCancel);
canvas.addEventListener("wheel", wheel, { passive: false });

function reset() {
clearPointer();
zoomed = false;
cx = W.MW / 2;
cy = W.MH / 2;
canvas.style.touchAction = "pan-y";

if (canvas.clientWidth) {
resize();
} else if (!pending) {
// One deferred measurement if pause() reveals the canvas after calling us.
pending = true;
window.requestAnimationFrame(() => {
pending = false;
if (active === instance && visible()) resize();
});
}
}

function onResize() {
if (!visible()) return;
clearPointer();
resize();
}

const instance = { reset, onResize };
return instance;
}

window.addEventListener("resize", () => {
if (active) active.onResize();
});

UI.bigMap = function (canvas) {
if (!canvas) return;
let instance = maps.get(canvas);
if (!instance) {
instance = createMap(canvas);
maps.set(canvas, instance);
}
active = instance;
instance.reset();
};
})();
UI.pause = function () { if (G.state !== 'play') return; G.state = 'pause'; G.pauseStarted = performance.now(); window.VoiceSys?.pause(true); UI.playChrome(false); show('pause', true); UI.bigMap($('mapcv')); try { AudioSys.duck(.8); AudioSys.engine(false); AudioSys.siren(false, 0); } catch (e) {}
  const st = $('pStory'); st.innerHTML = ''; const M = G.MISSIONS || []; const h = document.createElement('h3'); h.textContent = 'Jobs done: ' + Math.min(S.mi, M.length) + ' of ' + M.length + ' \u00b7 Doubloons: ' + S.dbl.length + ' of ' + (G.DBL ? G.DBL.length : 30);
  // Overall = items done / items total across story jobs, doubloons and the four side counts (G.SIDE.progress), floored; left off until the side data exists.
  try { const sp = G.SIDE && G.SIDE.progress; if (sp && G.DBL) { let d = Math.max(0, Math.min(S.mi | 0, M.length)) + G.DBL.filter(x => S.dbl.includes(x.id)).length, t = M.length + G.DBL.length; for (const k in sp) { d += Math.max(0, Math.min(sp[k][0], sp[k][1])); t += sp[k][1]; } if (t > 0 && d >= 0) h.textContent += ' \u00b7 Overall:\u00a0' + Math.max(0, Math.min(100, Math.floor(100 * d / t))) + '%'; } } catch (e) { }
  st.appendChild(h);
  M.forEach((m, i) => { if (m.id === 'm1' || m.id === 'm15' || m.id === 'm29') { const a = document.createElement('p'); a.textContent = m.id === 'm1' ? 'ACT ONE \u00b7 1984\u201385' : m.id === 'm15' ? 'ACT TWO \u00b7 HURRICANE SEASON \u00b7 1985' : 'STAGE TWO \u00b7 THIN BLUE LINE \u00b7 1993'; a.style.cssText = 'color:#ffd95a;letter-spacing:.08em;margin-top:10px;opacity:.85'; st.appendChild(a); } const p = document.createElement('p'); p.textContent = (i < S.mi ? '\u2713 ' : i === S.mi ? '\u25b8 ' : '\u00b7 ') + (i <= S.mi ? m.title + ' \u2014 ' + m.blurb : '???'); p.style.color = i < S.mi ? '#b8f0a8' : i === S.mi ? '#ffd95a' : '#777'; st.appendChild(p); });
  const gl = $('pGloss'); if (!gl.firstChild && window.FLAVOR) { const dl = document.createElement('dl'); FLAVOR.glossary.forEach(g => { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = g.term; dd.textContent = g.meaning; dl.appendChild(dt); dl.appendChild(dd); }); gl.appendChild(dl); const h3 = document.createElement('h3'); h3.textContent = 'The Crescent Courier'; gl.appendChild(h3); FLAVOR.news.forEach(n => { const p = document.createElement('p'); p.textContent = n; gl.appendChild(p); }); } };
UI.resume = function () { if (G.state !== 'pause') return; stopKeyListen(); show('pause', false); G.state = 'play'; G.pauseAccumMs = (G.pauseAccumMs || 0) + (performance.now() - G.pauseStarted); UI.playChrome(true); try { AudioSys.duck(dlg ? .6 : 0); } catch (e) {} window.VoiceSys?.pause(false); };
const case84 = $('case84');

function open84() {
  const F = G.files84, paused = G.state === 'pause';
  if (case84.open || !F || (!paused && G.state !== 'title')) return;
  case84.showModal();
  let back, status;

  function el(tag, text, parent = case84) {
    const x = document.createElement(tag);
    x.textContent = text;
    parent.appendChild(x);
    return x;
  }

  function run(fn) {
    try { fn(); }
    catch (e) {
      status.textContent = e.name === 'Error' ? e.message : 'Storage unavailable or full. Check browser settings.';
      status.scrollIntoView({ block: 'nearest' });
    }
  }

  function button(label, fn, parent = case84) {
    const b = el('button', label, parent);
    b.type = 'button';
    b.onclick = () => run(fn);
    return b;
  }

  function page(title, prev) {
    case84.replaceChildren();
    back = prev;
    button(prev === close ? 'Close' : 'Back', prev).className = 'cfBack';
    el('h2', title);
    status = el('p', '');
    status.setAttribute('role', 'status');
    case84.scrollTop = 0;
  }

  function close() {
    case84.close();
  }

  function label(f) {
    return (f.n ? String(f.n).padStart(2, '0') : 'AUTO') + ' \u00b7 ' +
      (f.bad ? 'Unreadable file' : f.name || 'Empty file');
  }

  function details(f) {
    const d = f.data, date = new Date(f.savedAt);
    const stamp = Number.isFinite(f.savedAt) && Number.isFinite(+date)
      ? date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '\u2014';
    return d.mi + ' jobs done \u00b7 $' + d.money.toLocaleString() + ' \u00b7 ' + d.dbl.length + ' doubloons \u00b7 ' + stamp;
  }

  function list(msg = '', focus = 0) {
    page('Case Files', close);
    status.textContent = msg || (paused && !F.allowed() ? 'Finish your current job before saving.' : '');
    el('p', paused && !F.allowed() ? "Your autosave keeps your progress, but the job you're on restarts when you load. Finish it to save to a slot." : "Progress is saved. You'll return home when you load.");
    for (let i = 0; i <= 10; i++) {
      const f = F.read(i);
      const b = button(label(f), () => select(f));
      b.className = 'cfRow';
      if (f.data) el('small', details(f), b);
      if (!f.data && !(i && (f.bad || F.allowed()))) b.disabled = true;
      if (i === focus && !b.disabled) b.focus();
    }
  }

  function select(f) {
    page(label(f), () => list('', f.n));
    if (f.data) {
      el('p', details(f));
      button('Load', () => edit(f, 'Load'));
    }
    if (f.n) {
      if (F.allowed()) button(f.raw === null ? 'Save' : 'Overwrite', () => edit(f, f.raw === null ? 'Save' : 'Overwrite'));
      if (f.data) button('Rename', () => edit(f, 'Rename'));
      if (f.raw !== null) button('Delete', () => edit(f, 'Delete'));
    }
    case84.querySelector('button').focus();
  }

  function edit(f, action) {
    page(action + ' \u00b7 ' + label(f), () => select(f));
    const load = action === 'Load', del = action === 'Delete';
    if (load) el('p', (paused ? 'Leave this game and lose unsaved progress? ' : '') +
      (f.n ? 'Loading replaces your autosave.' : 'Load the current autosave?') +
      ($('pTapes').textContent.indexOf('Your Tapes:') === 0 ? ' Loading will clear your uploaded songs.' : ''));
    if (del || action === 'Overwrite') el('p', action + ' this file permanently?');
    const form = el('form', '');
    let input;
    if (!load && !del) {
      input = el('input', '', form);
      input.maxLength = 32;
      input.placeholder = 'File name';
      input.setAttribute('aria-label', 'File name');
      input.value = f.name || F.suggestion();
    }
    const ok = el('button', 'Confirm ' + action.toLowerCase(), form);
    ok.type = 'submit';
    button('Cancel', back, form);
    form.onsubmit = e => {
      e.preventDefault();
      run(() => {
        if (load) {
          F.load(f);
          close();
          return;
        }
        F.write(f, action, input && input.value);
        list(del ? 'File deleted.' : action === 'Rename' ? 'File renamed.' : 'Game saved.', f.n);
      });
    };
    if (input) {
      input.focus();
      input.select();
    } else case84.querySelector('button').focus();
  }

  case84.oncancel = e => {
    e.preventDefault();
    run(back);
  };

  run(list);
}

$('pFiles84').addEventListener('click', open84);
$('tFiles84').addEventListener('click', open84);

window.addEventListener('keydown', e => {
  if (case84.open) e.stopImmediatePropagation();
}, true);

$('pResume').addEventListener('click', UI.resume); $('bPause').addEventListener('click', UI.pause);
$('ptabs').addEventListener('click', e => { const p = e.target.dataset && e.target.dataset.p; if (!p) return; if (p !== 'pKeys') stopKeyListen(); for (const b of $('ptabs').children) { b.classList.toggle('on', b === e.target); b.setAttribute('aria-selected', b === e.target); } for (const id of ['pMap', 'pStory', 'pGloss', 'pHelp', 'pDrive', 'pKeys']) $(id).classList.toggle('on', id === p); /* TOUCH: pDrive, pKeys */ if (p === 'pMap') UI.bigMap($('mapcv')); if (p === 'pKeys') paintKeys(); if (p === 'pHelp') paintHelp(); });
$('pSound').addEventListener('click', () => { try { const m = !AudioSys.isMuted(); AudioSys.setMuted(m); $('pSound').textContent = 'Sound: ' + (m ? 'off' : 'on'); G.DRIVE.sound = m ? 'off' : 'on'; localStorage.setItem('lagniappe84.drive', JSON.stringify(G.DRIVE)); } catch (e) {} });
/* MUSIC */ $('pTapes').addEventListener('click', () => { try { AudioSys.init(); } catch (e) {} $('tapeIn').click(); });
/* MUSIC */ $('tapeIn').addEventListener('change', e => { try { const n = AudioSys.addTapes(e.target.files); $('pTapes').textContent = n ? 'Your Tapes: ' + n + (n > 1 ? ' songs' : ' song') + ' \u00b7 add more' : 'Play your own songs'; } catch (x) {} e.target.value = ''; });
let newArm = -Infinity; $('pNew').addEventListener('click', () => { if (performance.now() - newArm < 3000) { G.resetSave(); location.hash = ''; G.newGame(); show('pause', false); } else { newArm = performance.now(); $('pNew').textContent = 'Tap again to replace autosave'; setTimeout(() => $('pNew').textContent = 'New game', 3000); } });
/* A11Y: keyboard operation of the title, pause, pawn shop and choice menus. Returning 'native' tells core.js not to preventDefault, so the browser's own Tab / Enter / Space work on the buttons.
   Arrows step through the open menu's buttons; Enter, Space or an arrow with no focus in the menu only moves focus in (never activates, so mashing through dialogue cannot pick a choice); Escape leaves the shop. */
for (const b of $('ptabs').children) { b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', b.classList.contains('on')); b.setAttribute('aria-controls', b.dataset.p); $(b.dataset.p).setAttribute('role', 'tabpanel'); } $('ptabs').setAttribute('role', 'tablist');
for (const id of ['pStory', 'pGloss', 'pHelp']) $(id).tabIndex = 0; // text panes: focusable so arrow keys can scroll them
function menuKey(e) {
  const host = ['title', 'pause', 'choice', 'shop'].map($).find(h => h.classList.contains('on'));
  if (e.defaultPrevented) return true; // the key-rebinding listener already took this key
  if (!host || e.ctrlKey || e.metaKey || e.altKey) return 'native';
  const c = e.code, a = document.activeElement, inside = !!a && a !== host && host.contains(a);
  if (c === 'Escape' && host.id === 'shop') { $('shopX').click(); return true; }
  const step = c === 'ArrowDown' || c === 'ArrowRight' ? 1 : c === 'ArrowUp' || c === 'ArrowLeft' ? -1 : 0;
  if (inside ? !step || a.tagName !== 'BUTTON' : !step && c !== 'Enter' && c !== 'Space' && c !== 'Tab') return 'native';
  const list = [...host.querySelectorAll('button')].filter(b => !b.disabled && b.getClientRects().length);
  if (!list.length) return 'native';
  const i = list.indexOf(a);
  (i < 0 ? c === 'Tab' ? list[e.shiftKey ? list.length - 1 : 0] : list.find(b => b.id === 'tCont') || list[0] : list[(i + step + list.length) % list.length]).focus();
  return true;
}
UI.keydown = function (e) { if ($('case84').open) return true;
  if (G.state === 'dialog') { if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF' || e.code === 'KeyJ') { advance(); return true; } if (e.code === 'Escape') { endDialog(); return true; } return true; }
  if (G.state === 'card') { if (e.code === 'Space' || e.code === 'Enter') closeCard(); return true; }
  if (G.state === 'box') { ringKey(e.code, true); return true; }
  if (G.state === 'pause' && (e.code === 'Escape' || e.code === 'KeyM' || e.code === 'KeyP')) { UI.resume(); return true; }
  if (G.state === 'title' || G.state === 'pause' || G.state === 'menu') return menuKey(e);
  if (G.state === 'play' && (e.code === 'Escape' || e.code === 'KeyM' || e.code === 'KeyP')) { UI.pause(); return true; }
  if (G.state !== 'play') return true;
  if (e.code === 'Enter' || e.code === 'Tab') e.preventDefault(); // A11Y: in play, Enter must not click a focused button and Tab must not move focus onto one
  if (!G.keysSeen) { G.keysT = (G.keysT || 0) + 1; if (G.keysT > 14) { G.keysSeen = true; show('keys', false); } }
  return false;
};
addEventListener('keyup', e => { if (G.state === 'box') ringKey(e.code, false); });

/* ---------- touch buttons ---------- */
function hold(id, down, up) { const el = $(id); const d = e => { e.preventDefault(); document.body.classList.add('touch'); el.classList.add('dn'); try { el.setPointerCapture(e.pointerId); } catch (err) {} down && down(); }; const u = e => { el.classList.remove('dn'); up && up(); }; el.addEventListener('pointerdown', d); el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u); el.addEventListener('pointerleave', u); }
const I = G.input;
I.gas = false;
I.touchHB = false;
hold('bFire', () => { I.fire = true; }, () => { I.fire = false; });
hold('bAct', () => { I.act = true; });
hold('bGas', () => { if (G.player && G.player.car) { I.src = 'touch'; I.gas = true; } }, () => { I.gas = false; });
hold('bAlt', () => { if (G.player && G.player.car) { I.src = 'touch'; I.brake = true; } else { I.swap = true; } }, () => { I.brake = false; });
hold('bHB', () => { if (G.player && G.player.car) { I.src = 'touch'; I.touchHB = true; } }, () => { I.touchHB = false; }); /* TOUCH: HANDBRAKE (car only) */
hold('bRadio', () => { I.radio = true; });
hold('bLights', () => { I.lights = true; });
function releaseTouchPedals() { I.gas = false; I.touchHB = false; if (I.src === 'touch') I.brake = false; $('bGas').classList.remove('dn'); $('bAlt').classList.remove('dn'); $('bHB').classList.remove('dn'); }
window.addEventListener('blur', releaseTouchPedals);
document.addEventListener('visibilitychange', () => { if (document.hidden) releaseTouchPedals(); });
addEventListener('touchstart', () => document.body.classList.add('touch'), { passive: true, once: true });
try { if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch'); } catch (e) {}
/* MOBILE: iOS Safari ignores user-scalable=no, so block its pinch-zoom gesture events; block the long-press
   context menu on the on-screen controls and dialogue (a held GAS or FIRE must never pop a menu). */
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => { if (document.body.classList.contains('touch')) e.preventDefault(); }, { passive: false }));
document.addEventListener('contextmenu', e => { if (document.body.classList.contains('touch') && e.target && e.target.closest && e.target.closest('#touch,#bPause,#dialog,#box,#title')) e.preventDefault(); });
UI._ring = () => ring;
/* NG touch-control icon artwork (Astra) */
const syncTouchArt = (() => {

  const gold = '#efc76f';
  const white = '#fff8e8';
  const ink = '#101417';

  const icons = {

    // Parking brake
    hb:
      'M5 3Q-2 12 5 21' +
      'M19 3Q26 12 19 21' +
      'M20 12A8 8 0 1 1 4 12' +
      'A8 8 0 1 1 20 12' +
      'M10 17V8H13' +
      'A2.6 2.6 0 0 1 13 13.2H10',

    // Period portable radio
    radio:
      'M3 7L19 2' +
      'M2 7H22V21H2Z' +
      'M3 12H21' +
      'M15 8V11' +
      'M5 15H12M5 18H12' +
      'M20 16.5A2 2 0 1 1 16 16.5' +
      'A2 2 0 1 1 20 16.5',

    // Door with inward arrow
    enter:
      'M14 6V3H3V21H14V18' +
      'M22 12H8' +
      'M12 8L8 12L12 16',

    // Door with outward arrow
    exit:
      'M14 6V3H3V21H14V18' +
      'M8 12H22' +
      'M18 8L22 12L18 16',

    // Weapon swap
    swap:
      'M3 7H21L16 2' +
      'M21 17H3L8 22',

    // Car horn
    horn:
      'M2 10H7L15 5V19L7 14H2Z' +
      'M7 10V14' +
      'M18 9Q21 12 18 15' +
      'M20 6Q26 12 20 18',

    // Flame
    fire:
      'M12 22C4 22 1 14 7 8' +
      'L8 12Q13 7 11 2' +
      'Q19 6 18 12L20 9' +
      'Q24 21 12 22Z' +
      'M10 21Q7 18 12 13' +
      'Q17 18 14 21',

    // Clenched fist
    punch:
      'M4 13V7Q4 4 8 5' +
      'Q9 2 12 4Q15 2 16 5' +
      'Q20 4 20 8V14' +
      'L17 18V21H7V18' +
      'L3 14V11H11Q12 15 7 15' +
      'M8 5V9M12 4V9' +
      'M16 5V10M7 18H17',

    // Contextual interaction
    use:
      'M3 3H21V17H11' +
      'L5 22V17H3Z' +
      'M7 8H17M7 12H14'
  };

  const cache = new Map();

  function face(key) {

    if (cache.has(key)) {
      return cache.get(key);
    }

    let art;

    if (key === 'gas' || key === 'brake') {

      const gas = key === 'gas';

      const x = gas ? 14 : 2;
      const y = gas ? 2 : 15;

      const trim = gas ? gold : white;

      const ribs = gas
        ? 'M24 12V41M32 12V41M40 12V41M48 12V41'
        : 'M11 25H61M11 32H61M11 39H61';

      art = `
        <rect
          x="${x}"
          y="${y}"
          width="${72-2*x}"
          height="${70-y}"
          rx="8"
          fill="${ink}"
          stroke="${trim}"
          stroke-width="2.5"
        />

        <path
          stroke="${trim}"
          stroke-width="3"
          stroke-linecap="round"
          d="${ribs}"
        />

        <path
          stroke="${trim}"
          stroke-opacity=".55"
          d="${gas ? 'M20 47H52' : 'M9 46H63'}"
        />
      `;

    } else {

      art = `
        <defs>
          <linearGradient id="rim" x1="16%" y1="0%" x2="84%" y2="100%">
            <stop stop-color="#a46c2b"/>
            <stop offset=".16" stop-color="#ffe7ac"/>
            <stop offset=".42" stop-color="#d4a454"/>
            <stop offset=".64" stop-color="#795021"/>
            <stop offset=".84" stop-color="#f0c977"/>
            <stop offset="1" stop-color="#986529"/>
          </linearGradient>
          <radialGradient id="enamel" cx=".39" cy=".16" r=".88">
            <stop stop-color="#384044"/>
            <stop offset=".47" stop-color="#1b2023"/>
            <stop offset=".85" stop-color="#0d1012"/>
            <stop offset="1" stop-color="#060709"/>
          </radialGradient>
          <linearGradient id="lip" x2="0%" y2="100%">
            <stop stop-color="#060709"/>
            <stop offset=".55" stop-color="#222220"/>
            <stop offset="1" stop-color="#776345"/>
          </linearGradient>
        </defs>
        <circle cx="36" cy="36" r="35" fill="#08090a"/>
        <circle cx="36" cy="36" r="34" fill="url(#rim)"/>
        <circle cx="36" cy="36" r="31.8" fill="url(#lip)"/>
        <circle cx="36" cy="36" r="29.8" fill="url(#enamel)"/>
        <path d="M12 19 A29.5 29.5 0 0 1 55 13.5" fill="none" stroke="#ffefd2" stroke-width=".9" opacity=".35"/>
        <g transform="translate(19.2 11) scale(1.4)" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="${icons[key]}" transform="translate(0 .9)" stroke="#000" opacity=".75"/>
          <path d="${icons[key]}" stroke="${white}"/>
        </g>
      `;
    }

    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 72 72">${art}</svg>`;

    const url =
      'url("data:image/svg+xml,' +
      encodeURIComponent(svg) +
      '")';

    cache.set(key, url);

    return url;
  }

  function paint(el, key, label) {

    if (!el) return;

    if (el.dataset.ngFace !== key) {

      el.style.setProperty(
        '--ng-face',
        face(key)
      );

      el.dataset.ngFace = key;
    }

    if (el.dataset.ngLabel !== label) {

      el.dataset.ngLabel = label;

      el.setAttribute(
        'aria-label',
        label
      );
    }
  }

  const byId = id =>
    document.getElementById(id);

  return function () {

    const act = byId('bAct');
    const fire = byId('bFire');
    const alt = byId('bAlt');

    if (!act || !fire || !alt) return;

    const a = act.textContent
      .trim()
      .toUpperCase();

    const f = fire.textContent
      .trim()
      .toUpperCase();

    const brake = alt.textContent
      .trim()
      .toUpperCase() === 'BRAKE';

    paint(
      byId('bGas'),
      'gas',
      'GAS'
    );

    paint(
      byId('bHB'),
      'hb',
      'HAND BRAKE'
    );

    paint(
      byId('bRadio'),
      'radio',
      'RADIO'
    );

    paint(
      alt,
      brake ? 'brake' : 'swap',
      brake ? 'BRAKE' : 'SWAP'
    );

    paint(
      act,
      a === 'EXIT'
        ? 'exit'
        : a === 'ENTER'
          ? 'enter'
          : 'use',
      a
    );

    paint(
      fire,
      f === 'HORN'
        ? 'horn'
        : f === 'PUNCH'
          ? 'punch'
          : 'fire',
      f
    );
  };

})();
UI.labels = function () { const car = !!G.player.car; const isCop = car && (G.player.car.type === 'cop' || G.player.car.type === 'fed'); $('bAct').textContent = car ? 'EXIT' : (G.actLabel || 'ENTER'); $('bFire').textContent = car ? (S.cur === 'fist' ? 'HORN' : 'FIRE') : (S.cur === 'fist' ? 'PUNCH' : S.cur === 'sicem' ? 'SIC' : 'FIRE'); $('bAlt').textContent = car ? 'BRAKE' : 'SWAP'; $('bGas').textContent = 'GAS'; $('bRadio').style.display = car ? 'flex' : 'none'; $('bLights').style.display = isCop ? 'flex' : 'none'; $('bLights').classList.toggle('dn', !!(isCop && G.player.car.siren)); syncTouchArt(); };

/* TOUCH: steering zone, left 40% of the lower screen, car only. Floating anchor where the thumb lands; dead zone 8% of the radius; soft near centre, full at edge. */
G.DRIVE = Object.assign({ steer: 'medium', slide: 'on', cam: 'far', uiScale: '1', cb: 'off', music: 'medium', chapter: 'high', sfx: 'high', shake: 'on', subs: 'on', sound: 'on' }, (() => { try { const v = JSON.parse(localStorage.getItem('lagniappe84.drive')); return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; } catch (e) { return {}; } })());
function applyUiScale() { try { const s = Number(G.DRIVE.uiScale) || 1; document.documentElement.style.setProperty('--uis', s); document.documentElement.classList.toggle('uisBig', s > 1); } catch (e) {} }
applyUiScale();
/* music / effects volume steps; 'medium' music (.5) and 'high' effects (.8) are audio.js's own defaults, and an unknown stored value falls back to them */
const MUSIC_V = { off: 0, low: .25, medium: .5, high: .75, full: 1 }, SFX_V = { off: 0, low: .3, medium: .55, high: .8, full: 1 };
function applyVolumes() { try { AudioSys.setMusicVolume(Object.prototype.hasOwnProperty.call(MUSIC_V, G.DRIVE.music) ? MUSIC_V[G.DRIVE.music] : .5); AudioSys.setSfxVolume(Object.prototype.hasOwnProperty.call(SFX_V, G.DRIVE.sfx) ? SFX_V[G.DRIVE.sfx] : .8);
  AudioSys.setChapterVolume(SFX_V[G.DRIVE.chapter] ?? .8);
  // Master Sound Off used to live only as in-memory state toggled by the pSound button, so it
  // never survived a reload (including loading a named save). Persisted here alongside the
  // other volume prefs in 'lagniappe84.drive' and restored before AudioSys.init() runs its
  // first applyLevels(), same as music/sfx above.
  AudioSys.setMuted(G.DRIVE.sound === 'off');
  const btn = document.getElementById('pSound'); if (btn) btn.textContent = 'Sound: ' + (G.DRIVE.sound === 'off' ? 'off' : 'on');
} catch (e) {} }
applyVolumes();
const STEER_R = { low: 92, medium: 64, high: 44 };
(function steerZone() {
  const zone = $('steer'), ring = $('steerRing'), outR = ring.children[0], dzR = ring.children[1], knob = ring.children[2];
  let st = null;
  zone.style.touchAction = 'none';
  const R = () => STEER_R[G.DRIVE.steer] || STEER_R.medium;
  const sizeRing = () => { const r = R(); outR.style.width = outR.style.height = (2 * r) + 'px'; dzR.style.width = dzR.style.height = (2 * Math.max(.08 * r, 5)) + 'px'; };
  const idle = () => { st = null; G.input.steerV = 0; ring.classList.add('idle'); ring.style.left = (zone.clientWidth * .5) + 'px'; ring.style.top = (zone.clientHeight * .62) + 'px'; knob.style.left = knob.style.top = '0px'; };
  const local = e => { const b = zone.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  function steerMove(e) {
    if (!st || e.pointerId !== st.id) return;
    const r = R(); let dx = e.clientX - st.ax, dy = e.clientY - st.ay, d = Math.hypot(dx, dy);
    if (d > r) { st.ax = e.clientX - dx / d * r; st.ay = e.clientY - dy / d * r; dx = e.clientX - st.ax; dy = e.clientY - st.ay; d = r; }
    const dzPx = Math.max(.08 * r, 5), m = d < dzPx ? 0 : Math.min(1, (d - dzPx) / (r - dzPx));   // dead zone: 8% of radius, at least 5px (Astra)
    G.input.steerV = d > 0 ? (dx / d) * m * (.7 + .3 * m) : 0;   // soft near centre, full lock at the edge
    const p = local({ clientX: st.ax, clientY: st.ay }); ring.style.left = p.x + 'px'; ring.style.top = p.y + 'px';
    knob.style.left = dx + 'px'; knob.style.top = dy + 'px';
  }
  // Promoted to document-level listeners (plus lostpointercapture) so a drag that
  // leaves the zone's bounds -- very likely for a steering stick dragged toward a
  // screen corner -- still delivers its terminating event; otherwise st/steerV can
  // get stuck at the last value forever (Astra, Task 15).
  function trackSteer(id) {
    const doc = zone.ownerDocument, win = doc.defaultView;
    const hooks = [
      [doc, 'pointermove', move, true],
      [doc, 'pointerup', up, true],
      [doc, 'pointercancel', up, true],
      [zone, 'lostpointercapture', lost, false],
      [win, 'blur', finish, false],
      [win, 'pagehide', finish, false]
    ];
    function finish() {
      for (const [node, type, fn, capture] of hooks) node.removeEventListener(type, fn, capture);
      if (!st || st.id !== id) return;
      idle();
    }
    function move(e) { if (e.pointerId !== id) return; if (!st || st.id !== id || !G.player.car) { finish(); return; } steerMove(e); }
    function up(e) { if (e.pointerId === id) finish(); }
    function lost(e) { if (e.target === zone) up(e); }
    for (const [node, type, fn, capture] of hooks) node.addEventListener(type, fn, { capture, passive: false });
  }
  zone.addEventListener('pointerdown', e => { if (st || !G.player.car) return; e.preventDefault(); const p = local(e); st = { id: e.pointerId, ax: e.clientX, ay: e.clientY }; ring.classList.remove('idle'); ring.style.left = p.x + 'px'; ring.style.top = p.y + 'px'; G.input.src = 'touch'; document.body.classList.add('touch'); try { zone.setPointerCapture(e.pointerId); } catch (err) {} trackSteer(e.pointerId); });
  UI.steerRefresh = () => { sizeRing(); if (!st) idle(); };
  sizeRing(); idle();
})();

/* TOUCH: driving assist settings on the pause screen, saved in localStorage 'lagniappe84.drive' */
function paintDrive() { document.querySelectorAll('.setrow').forEach(row => { const k = row.dataset.set; row.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === String(G.DRIVE[k]))); }); }
document.querySelectorAll('.setrow button').forEach(b => b.addEventListener('click', () => { const k = b.parentNode.dataset.set; G.DRIVE[k] = b.dataset.v; try { localStorage.setItem('lagniappe84.drive', JSON.stringify(G.DRIVE)); } catch (e) {} paintDrive(); if (k === 'uiScale') applyUiScale(); if (k === 'music' || k === 'sfx' || k === 'chapter') applyVolumes(); if (UI.steerRefresh) UI.steerRefresh(); }));
paintDrive();

/* TOUCH: keybind remapping, saved by core.js in localStorage 'lagniappe84.keymap' */
const KEY_LABELS = { up: 'Move up', down: 'Move down', left: 'Move left', right: 'Move right', fire: 'Attack / fire', act: 'Interact (enter car, talk)' };
const KEYS_RESERVED = { Escape: 1, KeyM: 1, KeyP: 1 };
function codeLabel(code) { return code ? code.replace(/^Key/, '').replace(/^Arrow/, '') : '—'; }
let keyListening = null;
let keyListenHandler = null;
function stopKeyListen() {
  if (keyListenHandler) { removeEventListener('keydown', keyListenHandler, true); keyListenHandler = null; }
  if (keyListening) { keyListening = null; paintKeys(); }
}
function paintHelp() {
  const p = $('kbHelpP');
  if (!p) return;
  p.innerHTML = '<kbd>' + G.keyLabel('up') + '</kbd> <kbd>' + G.keyLabel('down') + '</kbd> forward and back, <kbd>' + G.keyLabel('left') + '</kbd> <kbd>' + G.keyLabel('right') + '</kbd> turn (arrows work too). <kbd>' + G.keyLabel('act') + '</kbd> car. <kbd>' + G.keyLabel('fire') + '</kbd> or mouse click fire. <kbd>K</kbd> or <kbd>Ctrl</kbd> alt fire. <kbd>Space</kbd> handbrake. <kbd>Q</kbd> weapon. <kbd>E</kbd> alt weapon-swap. <kbd>G</kbd> Sic \'Em. <kbd>L</kbd> police lights and siren (in a cop or fed car). <kbd>R</kbd> radio. <kbd>M</kbd> or <kbd>Esc</kbd> this screen.';
}
function paintKeys() {
  const rows = $('keyRows');
  if (!rows) return;
  const had = rows.contains(document.activeElement) ? document.activeElement.dataset.action : null; // A11Y: the rebuild below destroys the focused button; put focus back on its replacement
  rows.innerHTML = '';
  for (const action in KEY_LABELS) {
    const row = document.createElement('div');
    row.className = 'setrow';
    const b = document.createElement('button');
    b.dataset.action = action;
    b.textContent = KEY_LABELS[action] + ': ' + (keyListening === action ? 'press a key\u2026' : codeLabel(G.KEYMAP[action]));
    b.classList.toggle('on', keyListening === action);
    b.addEventListener('click', () => startKeyListen(action));
    row.appendChild(b);
    rows.appendChild(row);
    if (had === action) b.focus();
  }
}
function startKeyListen(action) {
  if (keyListening) return;
  keyListening = action;
  paintKeys();
  const onKey = e => {
    e.preventDefault();
    keyListening = null;
    keyListenHandler = null;
    removeEventListener('keydown', onKey, true);
    if (KEYS_RESERVED[e.code]) { paintKeys(); return; }
    const taken = G.keymapCodeToAction(e.code);
    if (taken && taken !== action) { paintKeys(); return; }
    G.setKeymapBind(action, e.code);
    paintKeys();
  };
  keyListenHandler = onKey;
  addEventListener('keydown', onKey, true);
}
const pKeysResetBtn = $('pKeysReset');
if (pKeysResetBtn) pKeysResetBtn.addEventListener('click', () => { for (const action in G.KEYMAP_DEFAULT) G.setKeymapBind(action, G.KEYMAP_DEFAULT[action]); paintKeys(); });

/* ---------- the ring: bare-knuckle boxing ---------- */
let ring = null;
UI.boxing = function (o, cb) {
  ring = { o, cb, php: 100, sta: 100, ohp: o.hp || 100, omax: o.hp || 100, round: o.startRound || 1, last: (o.startRound || 1) + (o.rounds || 3) - 1, time: 32, p: 'idle', pt: 0, block: false, q: null, os: 'guard', ot: 1.4, msg: 'FIGHT', msgT: 1.2, dealt: 0, taken: 0, t: 0, shake: 0, crowd: 0, pause: 1.2, threw: false, hitFx: 0, ohitFx: 0, asked: false };
  G.state = 'box'; UI.playChrome(false); show('box', true); U.sfx('bell'); try { AudioSys.duck(.7); AudioSys.ambient('none'); } catch (e) {}
};
function ringKey(code, down) { if (!ring) return; if (code === 'KeyA' || code === 'ArrowLeft') ring.block = down; if (down && (code === 'KeyS' || code === 'KeyJ' || code === 'ArrowUp')) ring.q = 'jab'; if (down && (code === 'KeyD' || code === 'KeyK' || code === 'ArrowRight')) ring.q = 'hook'; }
hold('xBlock', () => { if (ring) ring.block = true; }, () => { if (ring) ring.block = false; });
hold('xJab', () => { if (ring) ring.q = 'jab'; }); hold('xHook', () => { if (ring) ring.q = 'hook'; });
function ringEnd(win) { const r = ring; ring = null; show('box', false); G.state = 'play'; UI.playChrome(true); try { AudioSys.duck(0); } catch (e) {} r.cb({ win, threw: r.threw, decision: r.decision }); }
function stepRing(dt) {
  const r = ring, o = r.o; r.t += dt; if (r.msgT > 0) r.msgT -= dt; if (r.shake > 0) r.shake -= dt * 30; if (r.hitFx > 0) r.hitFx -= dt; if (r.ohitFx > 0) r.ohitFx -= dt; if (r.crowd > 0) r.crowd -= dt;
  if (r.done) { r.done -= dt; if (r.done <= 0) { ringEnd(r.win); return; } drawRing(); return; }
  if (r.pause > 0) { r.pause -= dt; r.q = null; drawRing(); return; }
  if (G.state !== 'box') { drawRing(); return; }
  r.time -= dt; r.sta = Math.min(100, r.sta + dt * (r.block ? 9 : 17));
  // player
  if (r.pt > 0) { r.pt -= dt; if (r.pt <= 0) { if (r.p === 'hookw') { land('hook'); r.p = 'rec'; r.pt = .22; } else r.p = 'idle'; } }
  if (r.p === 'idle' && r.q && !r.block) { if (r.q === 'jab' && r.sta >= 7) { r.sta -= 7; r.p = 'jab'; r.pt = .2; land('jab'); } else if (r.q === 'hook' && r.sta >= 20) { r.sta -= 20; r.p = 'hookw'; r.pt = .36; U.sfx('whoosh', { vol: .5 }); } } r.q = null;
  // opponent
  r.ot -= dt;
  if (r.ot <= 0) {
    if (r.os === 'guard') { r.os = 'wind'; r.ot = (o.wind || .5) * U.rand(.85, 1.15); r.heavy = Math.random() < (o.heavyP || .25); if (r.heavy) r.ot *= 1.35; }
    else if (r.os === 'wind') { r.os = 'strike'; r.ot = .18; const dmg = (o.dmg || 12) * (r.heavy ? 1.7 : 1);
      if (r.block && r.p !== 'hookw') { U.sfx('hit', { vol: .7 }); const chip = dmg * .08; r.php -= chip; r.taken += chip; r.sta = Math.max(0, r.sta - 6); r.os = 'stagger'; r.ot = r.heavy ? 1.25 : .8; r.msg = 'BLOCKED \u2014 HIT HIM'; r.msgT = .7; }
      else { U.sfx('punch'); r.php -= dmg; r.taken += dmg; r.hitFx = .25; r.shake = 8; if (r.p === 'hookw') { r.p = 'rec'; r.pt = .3; } } }
    else { r.os = 'guard'; r.ot = U.rand(.55, 1.5) / (o.aggr || 1); }
  }
  if (r.ohp <= 0) { r.ohp = 0; fin(true, 'KNOCKOUT'); }
  else if (r.php <= 0) { r.php = 0; fin(false, 'DOWN YOU GO'); }
  else if (r.time <= 0) {
    if (r.round >= r.last) {
      r.decision = true;
      const win = r.dealt > 0 && r.dealt >= r.taken * .9;
      fin(win, win ? 'THE CROWD CALLS IT FOR YOU' : 'THE CROWD CALLS IT FOR HIM');
    }
    else { r.round++; r.time = 32; r.pause = 1.6; r.msg = 'ROUND ' + r.round; r.msgT = 1.6; r.php = Math.min(100, r.php + 18); r.ohp = Math.min(r.omax, r.ohp + r.omax * .1); r.sta = 100; r.os = 'guard'; r.ot = 1.2; U.sfx('bell');
      if (o.askRound === r.round && !r.asked) { r.asked = true; G.state = 'menu'; UI.choice(o.askTitle, o.askText, o.askOpts, k => { G.state = 'box'; UI.playChrome(false); if (k === 'dive') { r.threw = true; fin(false, 'HE SAT DOWN'); } }); } }
  }
  function land(kind) { let p = kind === 'jab' ? .34 : .62, mult = 1; if (r.os === 'stagger') { p = 1; mult = 1.5; } else if (r.os === 'wind') { p = kind === 'jab' ? .85 : .7; } else if (r.os === 'strike') p = .5;
    if (Math.random() < p) { const d = (kind === 'jab' ? 5.5 : 14) * mult * (o.tough ? .85 : 1); r.ohp -= d; r.dealt += d; r.ohitFx = .2; r.shake = kind === 'hook' ? 6 : 3; U.sfx('punch', { rate: kind === 'jab' ? 1.3 : .85 }); if (kind === 'hook' && r.os === 'stagger') { r.crowd = 1; U.sfx('crowd', { vol: .6 }); } }
    else U.sfx('hit', { vol: .35, rate: 1.4 }); }
  function fin(win, msg) { r.win = win; r.msg = msg; r.msgT = 3; r.done = 2.4; U.sfx('bell'); if (win) U.sfx('crowd'); }
  drawRing();
}
function drawRing() {
  const r = ring, cv = $('boxcv'), c = cv.getContext('2d'), Wd = 720, H = 460, o = r.o; c.setTransform(1, 0, 0, 1, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a0f14'); g.addColorStop(1, '#2a1a14'); c.fillStyle = g; c.fillRect(0, 0, Wd, H);
  const sx = r.shake > 0 ? U.rand(-r.shake, r.shake) * (G.DRIVE.shake === 'off' ? 0 : G.DRIVE.shake === 'reduced' ? .4 : 1) : 0; c.save(); c.translate(sx, 0);
  // crowd
  for (let i = 0; i < 26; i++) { const x = 14 + i * 28 + ((i * 53) % 9), y = 150 + ((i * 31) % 26) + Math.sin(r.t * (2 + i % 3) + i) * (r.crowd > 0 ? 7 : 2.5); c.fillStyle = ['#2c1c26', '#35222c', '#241620'][i % 3]; c.beginPath(); c.arc(x, y, 15, 0, TAU); c.fill(); c.fillRect(x - 17, y + 10, 34, 70); if (i % 5 === 0) { c.fillStyle = '#ffb060'; c.fillRect(x + 12, y + 2, 3, 3); } }
  // light
  const lg = c.createRadialGradient(360, 60, 10, 360, 240, 380); lg.addColorStop(0, 'rgba(255,220,150,.42)'); lg.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = lg; c.fillRect(0, 0, Wd, H);
  c.strokeStyle = '#555'; c.lineWidth = 2; c.beginPath(); c.moveTo(360, 0); c.lineTo(360, 44); c.stroke(); c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(360, 52, 9, 0, TAU); c.fill();
  // floor + chalk ring
  c.fillStyle = '#4a3a2c'; c.fillRect(0, 300, Wd, 160); c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 12; i++) c.fillRect(i * 64, 300, 2, 160);
  c.strokeStyle = 'rgba(245,240,225,.7)'; c.lineWidth = 4; c.setLineDash([14, 9]); c.beginPath(); c.ellipse(360, 392, 300, 52, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  const fighter = (x, dir, col, skin, hair, state, fx) => {
    const player = dir > 0, t = r.t, left = player ? r.pt : r.ot;
    const ease = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
    const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
    const pulse = (s, peak, end) => ease(s / peak) * (1 - ease((s - peak) / (end - peak)));

    // Lean, lead x/y, rear x/y, knee bend, forward weight.
    const rest = [0, 34, 232, 22, 252, 0, 0];
    const rear = player ? [14, 34, 232, 104, 224, 1, 1] : [18, 34, 232, 118, 220, 1, 1];
    const cache = drawRing.poses || (drawRing.poses = new WeakMap());
    if (!cache.has(r)) cache.set(r, {});
    const pair = cache.get(r);
    const a = pair[dir] || (pair[dir] = { pose: rest, block: false, changed: -1, fade: 0, fx: 0, hit: -1, power: 0 });

    // Keep the move clock running under the guard. A queued jab can skip idle.
    const block = state === 'block';
    if (block) state = r.p === 'idle' ? '' : r.p;
    if (r.done && (state === 'hookw' || state === 'wind')) state = '';
    if (state !== a.state || (state === 'jab' && left > a.left)) {
      a.swing = player
        ? a.state === 'hookw' && state === 'rec' && left <= .22
        : a.state === 'wind' && (state === 'strike' || state === 'stagger');
      a.from = a.pose;
      a.start = t;
      a.state = state;
    }
    a.left = left;
    const s = t - a.start;
    let p;
    if (state === 'jab') {
      const u = ease(s / .05);
      p = mix(a.from, [8, 112, 222, 22, 252, 0, 1], u);
      p[6] += .8 * u * (1 - u);
      p[1] += 6 * pulse(s - .05, .022, .065);
      p = mix(p, rest, ease((s - .080) / .095));
    } else if (state === 'hookw' || state === 'wind') {
      const load = player ? [-10, 34, 232, -18, 246, 7, 0] : [-14, 34, 232, -26, 236, 9, 0];
      const span = player ? .115 : r.heavy ? .13 : .10;
      const u = ease(1 - (left - .015) / span);
      p = mix(mix(a.from, load, ease(s / .16)), rear, u);
      p[4] -= (player ? 68 : 36) * u * (1 - u);
      p[6] += .8 * u * (1 - u);
    } else if (state === 'rec' || state === 'strike' || state === 'stagger') {
      // A block skips the strike frame. An interrupted hook gets .30 s of recovery.
      const stun = state === 'stagger';
      const target = stun ? [-22, 12, 262, 0, 270, 6, 0] : rest;
      const duration = stun ? .105 : state === 'strike' ? .11 : .15;
      const contact = a.swing ? mix(a.from, rear, ease(s / .022)) : a.from;
      p = mix(contact, target, ease((s - (a.swing ? .035 : 0)) / duration));
      if (a.swing) p[3] += (stun ? 3 : player ? 8 : r.heavy ? 11 : 7) * pulse(s, .033, .085);
      if (stun) p[0] -= 5 * pulse(s - .07, .075, .245);
    } else {
      p = mix(a.from, rest, ease(s / .17));
    }
    a.pose = p;
    if (block !== a.block) {
      a.block = block;
      a.cover = a.shown || rest;
      a.changed = t;
      a.fade = block ? .075 : state ? .055 : .12;
    }
    if (block) p = [-4, 30, 204, 36, 222, 5, 0];
    if (t - a.changed < a.fade) p = mix(a.cover, p, ease((t - a.changed) / a.fade));
    a.shown = p;

    // Recoil is additive. Never bake it back into the next transition.
    const braced = block && r.os === 'stagger' && a.os !== 'stagger';
    if (fx > a.fx || braced) {
      a.hit = t + (!player && r.p === 'jab' ? .045 : 0);
      a.power = braced ? 6 : 14;
    }
    a.fx = fx;
    a.os = r.os;
    const recoil = a.power * pulse(t - a.hit, .048, .18);
    const [lean, lf, lfy, rf, rfy, bend, drive] = p;
    const bob = Math.sin(t * 5 + x) * (1 - drive);
    const turn = ease((rf - 22) / 82);

    // Follow a retreating torso without moving either foot.
    const rival = pair[-dir];
    const reach = rival ? drive * Math.max(0, -rival.shown[0]) : 0;
    const dip = bend + bob * 1.2 + recoil * .15;
    const hip = 8 + lean * .45 + 10 * drive + reach * .35 - recoil * .3;
    const chest = 16 + lean + 22 * drive + reach * .65 + bob * 1.5 - recoil;
    const head = chest + 4 + lean * .25 - recoil * .45 + 1.5 * Math.cos(t * 5 + x);
    const belt = hip + (chest - hip) * .36;
    const lx = chest + lf + reach * .55 * (1 - turn), ly = lfy + dip + 2 * bob;
    const rx = chest + rf + reach * .55 * turn, ry = rfy + dip - 3 * bob;

    c.save(); c.translate(x, 0); c.scale(dir, 1);
    c.fillStyle = 'rgba(0,0,0,.35)';
    c.beginPath(); c.ellipse(hip * .3, 398, 52, 11, 0, 0, TAU); c.fill();

    c.strokeStyle = '#2b2b33'; c.lineWidth = 22; c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(hip - 12, 310 + dip); c.lineTo(hip * .5 - 14 + dip, 350 + dip * .5); c.lineTo(-24, 390);
    c.moveTo(hip + 10, 310 + dip); c.lineTo(hip * .5 + 25 + dip, 350 + dip * .5); c.lineTo(26, 390);
    c.stroke();

    const body = (color, mid, y, w, top, width) => {
      c.fillStyle = color; c.beginPath();
      c.moveTo(mid - w, y + dip); c.lineTo(mid + w - 2, y + dip);
      c.lineTo(chest + width, top + dip + 4 * turn);
      c.lineTo(chest - width, top + dip - 4 * turn);
      c.closePath(); c.fill();
    };
    body(col, hip, 316, 30, 214, 34);
    body(skin, belt, 286, 32, 210, 36);
    c.fillRect(head - 10, 198 + dip, 20, 19);

    const shade = W.shade(skin, .12);
    const arm = (sx, sy, ex, ey) => {
      const fold = 5 + 36 * (1 - ease(Math.hypot(ex - sx, ey - sy) / 94));
      c.beginPath(); c.moveTo(sx, sy);
      c.lineTo((sx + ex) / 2 - fold * .25, (sy + ey) / 2 + fold);
      c.lineTo(ex, ey);
      c.strokeStyle = shade; c.lineWidth = 20; c.stroke();
      c.strokeStyle = skin; c.lineWidth = 17; c.stroke();
    };

    arm(chest - 26 + 36 * turn, 222 + dip - 4 * turn, rx, ry);

    c.save(); c.translate(head, 180 + dip + bob); c.rotate(-recoil * .012);
    c.fillStyle = skin; c.beginPath(); c.arc(0, 0, 27, 0, TAU); c.fill();
    c.fillStyle = hair; c.beginPath(); c.arc(-4, -6, 27, Math.PI * .95, Math.PI * 1.95); c.fill();
    c.fillStyle = '#1a1210'; c.fillRect(10, -4, 6, 4);
    if (fx > 0 && t >= a.hit) {
      c.globalAlpha *= Math.min(1, fx / .045);
      c.fillStyle = '#fff'; c.font = '700 26px "DejaVu Sans", sans-serif'; c.fillText('\u2737', 22, -20);
    }
    c.restore();

    arm(chest + 24 - 12 * turn, 224 + dip + 4 * turn, lx, ly);
    c.fillStyle = shade;
    c.beginPath(); c.arc(rx, ry, 13, 0, TAU); c.fill();
    c.beginPath(); c.arc(lx, ly, 13, 0, TAU); c.fill();
    c.strokeStyle = '#f2efe6'; c.lineWidth = 3;
    c.beginPath(); c.arc(lx, ly, 13, 1, 4); c.stroke();
    c.restore();
  };
  const ps = r.block ? 'block' : r.p;
  fighter(250, 1, '#385a7b', '#d99a70', '#583721', ps === 'idle' ? '' : ps, r.hitFx);
  fighter(470, -1, o.trunks || '#8a2f2f', o.skin || '#c68b5e', o.hair || '#1a1410', r.os === 'guard' ? '' : r.os, r.ohitFx);
  if (r.os === 'wind') { c.fillStyle = r.heavy ? '#ff5a4a' : '#ffd95a'; c.font = '400 54px "Limelight",serif'; c.textAlign = 'center'; c.fillText('!', 470, 132); }
  c.restore();
  // bars
  const bar = (x, w, v, col, lab, right) => { c.fillStyle = 'rgba(0,0,0,.6)'; W.rr(c, x, 18, w, 20, 8); c.fill(); c.fillStyle = col; const ww = Math.max(6, (w - 6) * U.clamp(v, 0, 1)); W.rr(c, right ? x + w - 3 - ww : x + 3, 21, ww, 14, 6); c.fill(); c.font = '700 20px "Barlow Condensed",sans-serif'; c.fillStyle = '#fff'; c.textAlign = right ? 'right' : 'left'; c.fillText(lab, right ? x + w : x, 58); };
  bar(20, 280, r.php / 100, '#e0524a', o.you || 'TI-BOY'); bar(420, 280, r.ohp / r.omax, '#e0524a', o.name, true);
  c.fillStyle = 'rgba(0,0,0,.6)'; W.rr(c, 20, 66, 180, 10, 5); c.fill(); c.fillStyle = '#6fe0d0'; W.rr(c, 22, 68, Math.max(4, 176 * r.sta / 100), 6, 3); c.fill(); c.font = '600 16px "Barlow Condensed",sans-serif'; c.textAlign = 'left'; c.fillStyle = '#9ff0e6'; c.fillText('WIND', 206, 76);
  c.textAlign = 'center'; c.font = '400 30px "Limelight",serif'; c.fillStyle = '#ffd95a'; c.fillText(Math.max(0, Math.ceil(r.time)), 360, 40); c.font = '700 17px "Barlow Condensed",sans-serif'; c.fillStyle = '#fff'; c.fillText('ROUND ' + r.round, 360, 60);
  if (r.msgT > 0) { c.font = '400 44px "Limelight",serif'; c.fillStyle = 'rgba(0,0,0,.7)'; c.fillText(r.msg, 363, 133); c.fillStyle = '#ffd95a'; c.fillText(r.msg, 360, 130); }
  if (r.t < 9 && r.round === (o.startRound || 1)) { c.font = '600 19px "Barlow Condensed",sans-serif'; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText('Hold BLOCK when he winds up (!).', 360, 426); c.fillText('When he staggers, unload: jabs are quick, hooks are heavy.', 360, 446); }
}
/* HUD notification manager by GPT-6.3 Astra: wraps G.draw, hides render.js's own objective / timer / meter / district / toasts / radio / car name / street name and redraws them in fixed, non-overlapping bands (one title at a time, one toast at a time, queued). UI.hudRects() lists the rectangles for tests. */
(() => {
const originalDraw = G.draw;
const hud = $("hud");
const c = hud.getContext("2d");

const FONT = 'Cambria,"Times New Roman","Liberation Serif",serif';
const SCRIPT = 'Georgia,Cambria,"Times New Roman",serif';
const GOLD = "#f2d59b";
const CREAM = "#fff";
const TEAL = "#b9e3cd";
const PINK = "#ee896c";
const BOX = "#000";

// Manual "UI Scale" setting (Small/Normal/Large/X-Large) folded together with an automatic width-based factor,
// so the HUD (boxes here in layout()/paint(), matching canvas drawing in render.js's drawHUD) stays legible on
// a narrow phone screen even for a player who never opens settings. The two factors multiply rather than either
// replacing the other. Exposed as G.UI.uiScale84 so render.js can use the exact same combined value.
const uiScaleWant84 = () => {
  const manual = Number(G.DRIVE && G.DRIVE.uiScale) || 1;
  const w = window.innerWidth || 900;
  const viewScale = Math.min(1, w / 900);
  const auto = viewScale > 0 ? Math.min(1.4, 1 / viewScale) : 1;
  return manual * auto;
};
// The scale the HUD is actually drawn at. layout() starts from the wanted scale above and, on a screen too small
// to hold the stats block plus readable centre bands at that size, steps it down until they fit (plan.scale).
// Everything that draws HUD text or boxes (paint() here, drawHUD in render.js) uses this value, so text and boxes agree.
const uiScale = () => plan ? plan.scale : uiScaleWant84();
UI.uiScale84 = uiScale;

const empty = [];
const mask = {id:-1,name:"",t:0};
const seen = new WeakSet();
const notes = [];
const titles = [];
const shown = [];
const cache = Object.create(null);

let plan = null;
let mission, district, lastCar, lastRadio;
let title = null, toast = null;
let now = 0, lastDt = 0;

UI.hudRects = () => shown.map(b => ({...b}));

// Geometry is rebuilt only when the viewport or control mode changes.
let ngTouchRect;
function ngTouchBounds(w, h) {
  if (!document.body.classList.contains('car')) {
    ngTouchRect = null;
    return [w - 185, h - 195, 185, 195];
  }
  if (ngTouchRect && ngTouchRect.w === w && ngTouchRect.h === h) return ngTouchRect.rect;
  const alt = document.getElementById('bAlt');
  const hb = document.getElementById('bHB');
  const a = alt && alt.getBoundingClientRect();
  const b = hb && hb.getBoundingClientRect();
  if (!a || !b || !a.width || !b.height) return [w - 185, h - 265, 185, 265];
  // bRadio and bLights can sit above bAlt/bHB's row (bLights in particular, right:206px), so fold their
  // tops into the exclusion rect too or HUD overlays (toasts, street label) can land on top of them.
  let top = Math.floor(b.top);
  for (const id of ['bRadio', 'bLights']) { const el = document.getElementById(id); const r = el && el.style.display !== 'none' && el.getBoundingClientRect(); if (r && r.width) top = Math.min(top, Math.floor(r.top)); }
  const x = Math.floor(a.left) - 3;
  const y = top - 4;
  const rect = [x, y, w - x, h - y];
  ngTouchRect = { w, h, rect };
  return rect;
}
function layout(w,h,touch) {
const want = uiScaleWant84();
let s = want;
let p = layoutAt84(w,h,touch,s);
// Above Normal, two things limit the scale on a small screen (never below 1):
// 1. the stats block has to fit in the width it is given beside the touch buttons (layoutAt84 narrows personal.w there);
if (s>1 && p.personal.w<140*s-.5) {
s = Math.max(1,p.personal.w/140);
p = layoutAt84(w,h,touch,s);
}
// 2. the stats block and the right-hand column grow with the scale and take room from the centre bands;
//    152 px is what objective + timer + toast + meter need at Normal size, so below that the scale steps down.
while (s>1 && p.room<152) {
s = Math.max(1,s-.05);
p = layoutAt84(w,h,touch,s);
}
p.want = want;
return p;
}
function layoutAt84(w,h,touch,s84) {
const box = (name,x,y,w,h) => ({name,x,y,w,h});
const d = Math.min(w,h)<520 ? 140 : 200;

// UI scale (Small .85 / Normal 1 / Large 1.15 / X-Large 1.3, times the automatic narrow-screen factor) sizes the boxes
// as well as the text drawn in them. render.js draws the stats cluster and the clock with the same factor. At 1 every number below is unchanged.
const ms84 = Math.max(1,s84);
const stats84 = box("stats",10,0,140*s84,116*s84);
const fixed = [
stats84,
box("radar",w-10-d,10,d,d),
box("clock",w-10-d,14+d,d,18*s84)
];

if(touch) {
// Count any shared area between the fixed controls only once.
const x = Math.max(150,w/2-25);
fixed.push(box("pause",x,10,w/2+25-x,44));
fixed.push(box("touch",...ngTouchBounds(w,h)));
} else {
// Desktop: the pause button sits beside the stats block (see #bPause in index.html), clear of the objective band.
fixed.push(box("pause",162,10,50,44));
}

const street = box("street",w-d-34,d+16+18*s84,d+24,20*s84);

// Very short landscape screens leave no room below the clock.
if(touch && street.y+street.h>h-195) {
street.x=10;
street.y=101;
}

const wide = w>=480 && (h<480 || w>=h);
const top = wide ? (touch?60:10) : d+18+38*s84;

const portraitCar = touch && h>w && !!(G.player && G.player.car);
const footReserve84 = 203;
let touchReserve = footReserve84;

if (portraitCar) {
  // Minimum base, two lower rows, RADIO offset and height, toast gap.
  touchReserve = 12 + 72 + 10 + 84 + 10 + 8 + 56 + 8;

  // Account for actual safe-area offsets and button dimensions.
  if (typeof document !== 'undefined') {
    for (const id of ['bRadio', 'bHB']) {
      const el = document.getElementById(id);
      if (!el) continue;

      const rect = el.getBoundingClientRect();

      if (rect.width > 0 && rect.height > 0) {
        touchReserve = Math.max(
          touchReserve,
          Math.ceil(h - rect.top) + 8
        );
      }
    }
  }
}

const middle = touch && wide && h-top-touchReserve<270;
const tiny = touch && !wide && h-top-touchReserve<157;
const compactBottom = (middle||tiny) && !portraitCar;

// Landscape uses the corridor between the two thumb zones.
const bottom = h-(touch ? (compactBottom?8:touchReserve) : 52);
const width = tiny
? w-200
: Math.min(560*ms84,w-2*(middle?191:wide?158:12));

const buttons84 = fixed.find(b => b.name === "touch");
const center84 = (tiny ? w-184 : w)/2;
const mw84 = Math.min(width,300);
const mx84 = center84-mw84/2;
const low84 = bottom-10;
const minEnd84 = top+157;
const clear84 = buttons84 ? buttons84.x-4 : w;

// On short phones, use the free space beside the buttons when necessary.
if (buttons84 && Math.min(w,h)<520 && clear84-stats84.x>=104) {
stats84.w = Math.min(stats84.w,clear84-stats84.x);
}
const right84 = stats84.x+stats84.w+8;
const sameLane84 = center84-width/2 < right84;
let statsBottom84 = low84;
let centerBottom84 = low84;
if (buttons84) {
if (stats84.x+stats84.w>clear84) {
statsBottom84 = Math.min(low84,buttons84.y-4);
} else {
// Preserve the on-foot position if the car buttons are entirely to the right.
if (portraitCar) statsBottom84 = h-(h-top-footReserve84<157 ? 8 : footReserve84)-10;
if (sameLane84) statsBottom84 = Math.min(h-10,Math.max(statsBottom84,minEnd84+6+stats84.h));
}
if (center84+width/2>clear84) {
centerBottom84 = Math.min(low84,buttons84.y-4);
} else if (tiny) {
centerBottom84 = Math.min(h-10,Math.max(low84,minEnd84));
}
}
stats84.y = Math.max(0,statsBottom84-stats84.h);
const upperBottom84 = sameLane84 ? Math.min(centerBottom84,stats84.y-6) : centerBottom84;
const meterBottom84 = mx84<right84 ? upperBottom84 : centerBottom84;
const room = Math.max(1,upperBottom84-top);

// Short portrait driving screens: put stats below pause/reputation, beside the radar.
// Keep the timer and meter left of the old radar-column gauges.
if (portraitCar && !wide && s84 === 1 && room < 100 && buttons84.y >= top + 96) {
stats84.y = 74;
const left = w - d - 30;
const timer = box("timer",8,top,60,26);
const meter = box("meter",8,top,left,26);
const timedMeter = box("meter",72,top,left-64,26);
const objective = box("objective",8,top+38,w-16,36);
const message = box("toast",8,top+78,w-16,Math.min(36,buttons84.y-top-82));
const banner = {...message,name:"title"};
return {w,h,touch,fixed,street,objective,timer,meter,timedMeter,banner,message,
personal:stats84,scale:s84,share84:true,room,compactCar:true};
}

// Objective, timer, meter, title, toast, inter-band gap.
// The row is chosen by the room measured in scaled units, then multiplied back up, so each band grows with its text.
const rs84 = room/s84;
let sizes = rs84>=270
? [46,31,29,82,62,5]
: rs84>=215
? [38,26,24,60,55,3]
: [23,25,21,44,36,2];

let k = Math.min(1,rs84/157)*s84;
// Scaled up with too little room for a fully scaled row (phones): keep the middle row and share the room between
// objective, timer, toast and meter so those stay as large as will fit. The radio title gets no band of its own
// here; it borrows the toast band for its few seconds (share84; paint() and update() hold the toast meanwhile).
let share84 = false;
if (s84>1 && rs84<215 && room>=112) {
sizes = [38,26,24,60,55,3];
share84 = true;
k = Math.min(s84,room/152);
}
const gap = sizes[5]*k;
let y=top;

function band(name,i,maxWidth) {
const bw=Math.min(width,maxWidth*ms84);
let bh=sizes[i]*k;
// MOBILE: on a phone in a car (portrait) the room between radar and the thumb buttons is small and k shrank the
// objective to ~7 px and the timer to ~8 px. Touch layouts keep a legible floor: two 16 px objective lines, a 22 px timer.
if(touch && !tiny && i===0) bh=Math.max(bh,34);
if(touch && !tiny && i===1) bh=Math.max(bh,22);
const b=box(name,center84-bw/2,y,bw,bh);
if(!(share84 && i===3)) y+=bh+gap;
return b;
}

const objective=band("objective",0,560);
const timer=band("timer",1,128);
const banner=band("title",3,460);
const message=band("toast",4,490);
const mh84=sizes[2]*k;
const meter=box("meter",mx84,meterBottom84-mh84,mw84,mh84);
message.y=Math.min(upperBottom84,meter.y)-gap-message.h;

// A wider banner or toast can meet the street label on short, wide screens.
for (const b of [banner,message]) {
if (street.x>center84 && b.y<street.y+street.h && b.y+b.h>street.y && b.x+b.w>street.x-4) {
b.w = 2*(street.x-4-center84);
b.x = center84-b.w/2;
}
}
if (share84) { banner.x=message.x; banner.y=message.y; banner.w=message.w; banner.h=message.h; }

return {
w,h,touch,fixed,street,objective,timer,meter,banner,message,personal:stats84,scale:s84,share84,room
};
}

// Text measurement and wrapping are cached independently per slot.
function fit(text,width) {
if(c.measureText(text).width<=width) return text;

let a=0,b=text.length;
while(a<b) {
const m=(a+b+1)>>1;
if(c.measureText(text.slice(0,m)+"…").width<=width) a=m;
else b=m-1;
}
return text.slice(0,a).trimEnd()+"…";
}

function wrap(key,text,width,hi,lo,count,style) {
text=String(text);

const scale=uiScale();
hi=Math.max(1,Math.round(hi*scale));
lo=Math.max(1,Math.min(hi,Math.round(lo*scale)));

const prev=cache[key];
if(prev &&
prev.text===text &&
prev.width===width &&
prev.count===count &&
prev.hi===hi &&
prev.lo===lo) return prev;

let lines,font,size;

for(size=hi;size>=lo;size--) {
font=style+" "+size+"px "+FONT;
c.font=font;

lines=count===1
? [text]
: G.wrapText(c,text,width).slice();

if(lines.length<=count &&
lines.every(s=>c.measureText(s).width<=width)) break;
}

const cut=lines.length>count;
if(cut) {
lines.length=count;
lines[count-1]=lines[count-1].trimEnd()+"…";
}

for(let i=0;i<lines.length;i++) {
lines[i]=fit(lines[i],width);
}

return cache[key]={
text,width,hi,lo,count,font,lines,cut,size:Math.max(size,lo)
};
}

// Every managed drawing operation is clipped to its declared rectangle.
function begin(b,alpha=1,panel=true) {
shown.push(b);
c.save();
c.translate(b.x,b.y);
c.beginPath();
c.rect(0,0,b.w,b.h);
c.clip();
c.globalAlpha=alpha;

if(panel) {
c.beginPath();
W.rr(c,0,0,b.w,b.h,Math.min(8,b.h/2));
c.fillStyle=BOX;
c.fill();
}
}

function line(s,font,color,x,y,width) {
c.font=font;
c.fillStyle=color;
c.fillText(s,x,y,width);
}

function paragraph(b,p,color,cy,step) {
let y=cy-(p.lines.length-1)*step/2;

for(const s of p.lines) {
line(s,p.font,color,b.w/2,y,b.w-16);
y+=step;
}
}

function fade(item) {
return Math.min(1,(item.age+.016)/.14,item.left/.24);
}

// Exclusive title channel.
function offer(kind,text,duration,source,meta="",quote="") {
const item={
kind,text,source,meta,quote,
born:now,
age:0,
left:duration
};

source.t=duration;

if(kind==="radio") {
if(title && title.kind!=="radio") {
titles.unshift(title);
} else if(title) {
title.source.t=0;
}

title=item;
} else {
titles.push(item);
}
}

function update(R,id,dt,car,radio,inbox) {
now+=dt;

// Mission transitions invalidate outstanding toast messages.
const cur=G.M && G.M.cur;
if(cur!==mission) {
mission=cur;
notes.length=0;
toast=null;
}

// Only advance the visible title's display duration.
if(title) {
title.age+=dt;
title.left=Math.max(0,title.left-dt);
title.source.t=title.left;

if(!title.left) title=null;
}

if(toast && !(plan && plan.share84 && title && title.kind==="radio")) {
toast.age+=dt;
toast.left-=dt;

if(toast.left<=0) toast=null;
}

// District changes remain visible during missions.
if(id!==district || !R.district || R.district.id!==id) {
district=id;
const name=id>=0 && id<26 ? W.DN[id] : "";

R.district={id,name:name||"",t:0};

if(name) offer("district",name,2,R.district);
}

if(car && car!==lastCar && car.name && car.t>0) {
offer("car",car.name,1.8,car);
}

// v3: radio banner restored using the banded HUD layout (size/position
// now scale with the band like the toast/title fixes), after v2 had
// suppressed it entirely for being oversized and mis-placed.
if(radio && radio!==lastRadio && radio.st && radio.t>0) {
offer("radio",radio.st.name,radio.t,radio,radio.st.dj,radio.line);
}

lastCar=car;
lastRadio=radio;

// Discard announcements that have become stale while waiting.
while(titles.length && now-titles[0].born>4) {
titles.shift().source.t=0;
}

if(!title && titles.length) title=titles.shift();

if(title && title.kind==="district" &&
title.age>.6 && titles.length) {
for(let i=0;i<titles.length;i++) {
if(titles[i].kind!=="car") continue;

title.source.t=0;
title=titles.splice(i,1)[0];
break;
}
}

// Treat the core toast array as a read-only inbox.
for(const obj of inbox) {
if(seen.has(obj)) continue;
seen.add(obj);

const text=String(obj.text||"").trim();
if(!text || (toast && toast.text===text)) continue;

let duplicate=false;

for(const q of notes) {
if(q.text===text) {
duplicate=true;
break;
}
}

if(duplicate) continue;

// One current message plus at most five waiting.
if(notes.length>=(toast?5:6)) continue;

notes.push({
text,
age:0,
left:Math.min(7,Math.max(1.8,Number(obj.t)||1.8))
});
}

// Shorten a busy queue without flashing unreadable messages.
if(toast && notes.length) {
toast.left=Math.min(toast.left,1.6-toast.age);
if(toast.left<=0) toast=null;
}

if(!toast && notes.length) toast=notes.shift();
}

UI.clearRadio = function () {
  if (title?.kind === 'radio') title = null;
  if (toast?.text.startsWith('RADIO NEWS: ')) toast = null;
  for (let i=notes.length-1;i>=0;i--)
    if (notes[i].text.startsWith('RADIO NEWS: ')) notes.splice(i,1);
};

UI.hudLayout84 = function(w,h) {
const touch=document.body.classList.contains("touch");
const inCar=!!(G.player && G.player.car);

if(!plan || w!==plan.w || h!==plan.h || touch!==plan.touch || inCar!==plan.inCar || plan.want!==uiScaleWant84()) {
plan=layout(w,h,touch);
plan.inCar=inCar;
}

return plan;
};

function paint(R) {
const w=hud.clientWidth;
const h=hud.clientHeight;

if(!w || !h) return;

const {touch,inCar}=UI.hudLayout84(w,h);

for(const b of plan.fixed) shown.push(b);

const {street,objective,timer,meter,banner,message}=plan;

c.textAlign="center";
c.textBaseline="middle";
c.globalAlpha=1;
c.globalCompositeOperation="source-over";
c.shadowColor="transparent";
c.shadowBlur=0;
c.shadowOffsetX=0;
c.shadowOffsetY=0;

// STREET
if(R.street) {
const b=street;
const right=b.x+b.w;
const us84=uiScale();
const minW=(Math.min(w,h)<520?110:132)*us84;
let maxW=Math.min(190*us84,right-10);
if (plan.compactCar) maxW=Math.min(maxW,right-plan.personal.x-plan.personal.w-6);

if(right===w-10 && objective.y<b.y+b.h) {
maxW=Math.min(maxW,right-objective.x-objective.w-6);
}

const p=wrap("street",R.street,maxW-8,16,16,1,"600");

if(p.pillW==null) {
c.font=p.font;
p.pillW=Math.ceil(c.measureText(p.lines[0]).width)+8;
}

b.w=Math.min(maxW,Math.max(minW,p.pillW));
b.x=right-b.w;

begin(b);

c.textAlign="right";
line(p.lines[0],p.font,CREAM,b.w-4,b.h*.4,b.w-8);

c.restore();
}

// OBJECTIVE
if(R.objective) {
const b=objective;

begin(b);

// Line count and the largest font both follow the band height in scaled units, so text never outgrows its box.
const os84=uiScale();
// Scaled up, the text may come back down to its Normal size (16 px) before it loses a line or is cut short.
const on84=(b.h/2-1)/Math.min(1,os84)>=15.4?2:1;
const oh84=Math.min(18,(on84===2?b.h/2-1:b.h-3)/os84);
const p=wrap(
"objective",R.objective,b.w-18,
oh84,Math.min(16/Math.max(1,os84),oh84),on84,"700"
);

paragraph(
b,p,CREAM,b.h/2,
Math.min(b.h/2-1,p.size+3)
);

c.restore();
}

// TIMER
if(R.timer!=null) {
const b=timer;
const n=Math.max(0,Math.ceil(R.timer));
const time=Math.floor(n/60)+":"+String(n%60).padStart(2,"0");

begin(b);

line(
time,
"700 "+Math.min(26*uiScale(),b.h-1)+"px "+FONT,
n<=10?PINK:GOLD,
b.w/2,b.h/2,b.w-8
);

c.restore();
}

// METER
if (R.meter) {
const b = plan.compactCar && R.timer != null ? plan.timedMeter : meter;
const m = R.meter;

begin(b);

// Above Normal the bar gives the (taller) label a little more of the band; at Normal this is max(1, min(12, h - 12)) as before.
const bs84 = uiScale();
const bh = Math.max(
  bs84 > 1 ? 3 : 1,
  Math.min(12 * bs84, b.h - (bs84 > 1 ? 14 : 12) * bs84)
);

const w = b.w - 12;

c.fillStyle = '#171615';
c.fillRect(6, 2, w, bh);

c.fillStyle = m.col || TEAL;

c.fillRect(
  6,
  2,
  w * Math.max(0, Math.min(1, m.v)),
  bh
);

const ml84=Math.min(plan.compactCar && b.w<100 ? 13 : 16,(b.h-bh-2)/(bs84>1?.76:.62)/bs84);
const p=wrap("meter",m.label||"",b.w-12,ml84,ml84,1,"700");

line(
p.lines[0],p.font,CREAM,
b.w/2,(b.h+bh+2)/2,b.w-12
);

c.restore();
}

// TITLE — exactly one district, car or radio announcement. District and car titles are decorative: the label layout pass (UI.floatLabels) places and draws them.
const floating=typeof UI.floatLabels==="function";
if(title && (title.kind==="radio" || !floating)) {
const b=banner;
const t=title;
const radio=t.kind==="radio";

begin(b,fade(t),radio);

if(radio) {
// Row heights follow the UI scale; a band too short for all three rows drops the DJ quote first, then the station line.
const rs84=uiScale();
const compact=b.h<75*rs84;
const tiny=b.h<55*rs84;
const size=Math.min((tiny?16:compact?21:24)*rs84,b.h-2);
const mh84=(tiny?11:14)*rs84;
const qh84=(tiny?13:15)*rs84;

let q=t.quote && wrap(
"quote",t.quote,b.w-16,
16,16,compact?1:2,"italic 500"
);
let meta84=t.meta;
if(q && size+3+(meta84?mh84:0)+q.lines.length*qh84>b.h) q=null;
if(meta84 && size+3+mh84>b.h) meta84="";

const height=
size+3+
(meta84?mh84:0)+
(q?q.lines.length*qh84:0);

let y=(b.h-height)/2;

line(
t.text,size+"px "+SCRIPT,GOLD,
b.w/2,y+size/2,b.w-16
);

y+=size+3;

if(meta84) {
line(
meta84,"600 "+16*rs84+"px "+FONT,TEAL,
b.w/2,y+mh84/2,b.w-16
);

y+=mh84;
}

if(q) {
paragraph(
b,q,CREAM,
y+q.lines.length*qh84/2,
qh84
);
}
} else {
const car=t.kind==="car";

c.font=(car?26:w<520?30:36)*uiScale()+"px "+SCRIPT;
c.lineJoin="round";
c.strokeStyle="rgba(16,10,22,.95)";
c.lineWidth=4;

c.strokeText(t.text,b.w/2,b.h/2,b.w-18);

c.fillStyle=car?TEAL:GOLD;
c.fillText(t.text,b.w/2,b.h/2,b.w-18);
}

c.restore();
}

// TOAST — a single FIFO message. (Held back while a radio title is borrowing its band; see share84 in layout().)
if(toast && !(plan.share84 && title && title.kind==="radio")) {
const b=message;

begin(b,fade(toast));

// Sizes are worked out in unscaled units (wrap() applies the UI scale once), and both the font and the
// line step are limited by the band height so two or three lines always fit inside the box.
const scale84=uiScale();
const u84=b.h/scale84;
const hi84=Math.max(20,Math.min(34,Math.floor(u84*.42)));
const lo84=Math.max(18,Math.min(hi84-2,Math.floor(u84*.3)));
const h2=Math.min(hi84,Math.floor((u84-2)/1.75));
let p=h2>=13
? wrap("toast",toast.text,b.w-16,h2,Math.min(lo84,h2),2,"600")
: wrap("toast",toast.text,b.w-16,Math.min(hi84,u84-3),Math.min(lo84,u84-3),1,"600");
if(p.cut && h2>=13) {
// Too long for two lines. Three lines: as before on the tall band; when scaled up, also wherever three lines still come out at 18 px or more.
const h3=Math.min(lo84,Math.floor((u84-2)/3.11));
let q=(u84>=60 || (scale84>1 && h3*scale84>=18)) ? wrap("toast3",toast.text,b.w-16,h3,Math.min(16,h3),3,"600") : null;
// Scaled up and still cut short: let two lines come back down to the Normal text size (18 px) rather than lose words.
if((!q || q.cut) && scale84>1) {
const r=wrap("toastS",toast.text,b.w-16,h2,Math.min(lo84/scale84,h2),2,"600");
if(!q || !r.cut) q=r;
}
if(q) p=q;
}
const n84=p.lines.length;

paragraph(b,p,"#fff",b.h/2,n84>1?Math.min(23*scale84,1.28*p.size,(b.h-2-(n84>2?.95:.8)*p.size)/(n84-1)):0);

c.restore();
}

// FLOATING LABELS — one screen-space layout pass for everything anchored in the world.
if(floating) {
c.save();
try {
UI.floatLabels(c,R,{
w,h,touch,t:now,dt:lastDt,
blocked:shown.slice(),
title:title && title.kind!=="radio" ? {kind:title.kind,text:title.text,alpha:fade(title),band:banner} : null
});
} finally {
c.restore();
}
}
}

// Suppress only the original renderer's managed HUD elements.
G.draw=function(t,dt) {
shown.length=0;

const R=G.R;
const P=G.player;

if(G.state!=="play" || !R || !P) {
return originalDraw.apply(this,arguments);
}

const {
objective,timer,meter,street,stT,district:oldDistrict
}=R;

const {toasts,carFx,radioFx}=G;
const id=W.districtAt(P.x,P.y);

mask.id=id;
mask.t=0;
empty.length=0;

let result;

try {
R.objective="";
R.timer=null;
R.meter=null;
R.street="";
R.stT=9;
R.district=mask;

G.toasts=empty;
G.carFx=null;
G.radioFx=null;

result=originalDraw.apply(this,arguments);
} finally {
R.objective=objective;
R.timer=timer;
R.meter=meter;
R.street=street;
R.stT=stT;
R.district=oldDistrict;

G.toasts=toasts;
G.carFx=carFx;
G.radioFx=radioFx;
}

// Driving dialogue keeps G.state === 'play' (the player still has the wheel), so this
// banded overlay — and the ambient toast band in particular — would otherwise keep
// drawing underneath the dialogue box and bleeding through it. Suppress it while any
// dialogue (driving or not) is on screen; queued toasts just resume once dlg clears.
if(G.state!=="play" || dlg) return result;

const step=Number.isFinite(dt)?Math.max(0,dt):0;

R.stT=(R.stT||0)-step;

if(R.stT<=0) {
R.street=W.streetAt(P.x,P.y)||"";
R.stT=.35;
}

lastDt=step;
update(R,id,step,carFx,radioFx,toasts);

c.save();
try {
paint(R);
} finally {
c.restore();
c.globalAlpha=1;
}

return result;
};
})();


/* Floating label layout pass by GPT-6.3 Astra: every world-anchored label (target arrow, ring labels, speech, rival chevrons, name tags, district/car title) is placed in one priority-ordered screen-space pass against the fixed HUD regions. UI.labelRects() lists what was drawn, for tests. */
(function () {
  'use strict';

  const F = 'Cambria,"Times New Roman","Liberation Serif",serif';
  const DF = 'Georgia,Cambria,"Times New Roman",serif';
  const fonts = [
    '700 16px ' + F,
    '700 16px ' + F,
    '600 18px ' + F,
    '700 16px ' + F,
    'italic 700 30px ' + DF,
    'italic 700 36px ' + DF,
    'italic 700 26px ' + DF
  ];
  const sizes = [12, 11, 15, 10, 30, 36, 26];
  const places = {
    E: "EARL'S PAINT & BODY",
    P: 'PAWN',
    H: 'HOME',
    F: 'FERRY'
  };
  const gold = '#f2d59b', ink = '#092b25', empty = [];
  const caps = {
    objective: 4,
    speech: 3,
    ped: 5,
    decor: 3,
    rival: Infinity
  };

  const count = {};
  const states = new WeakMap();
  const live = [], pool = [], order = [];
  const used = [], xs = [], ys = [];
  const nav = {}, title = {}, tmp = {};
  const maps = fonts.map(() => new Map());
  const fifo = [];
  const min = Math.min, max = Math.max, abs = Math.abs;
  const clamp = (x, a, b) => max(a, min(b, x));

  let c, w, h, P;
  let tick = 0, serial = 0, fixed = 0;
  let fade, ease, cursor = 0, loading;

  // Shared 200-entry FIFO. Separate maps avoid constructing font+text keys.
  function metrics(f, s) {
    let m = maps[f].get(s);
    if (m) return m;

    c.font = fonts[f];
    const t = c.measureText(s), size = sizes[f];

    if (fifo.length < 200) {
      fifo.push(m = {});
    } else {
      m = fifo[cursor];
      cursor = (cursor + 1) % 200;
      maps[m.f].delete(m.s);
    }

    m.f = f;
    m.s = s;
    m.width = t.width;
    m.l = Number.isFinite(t.actualBoundingBoxLeft)
      ? t.actualBoundingBoxLeft : t.width / 2 + 1;
    m.r = Number.isFinite(t.actualBoundingBoxRight)
      ? t.actualBoundingBoxRight : t.width / 2 + 1;
    m.a = Number.isFinite(t.actualBoundingBoxAscent)
      ? t.actualBoundingBoxAscent : size * .85;
    m.d = Number.isFinite(t.actualBoundingBoxDescent)
      ? t.actualBoundingBoxDescent : size * .25;

    maps[f].set(s, m);
    return m;
  }

  function box(r, x, y, bw, bh) {
    r.x = x;
    r.y = y;
    r.w = bw;
    r.h = bh;
  }

  // Every accepted rectangle joins the same collision list as the fixed HUD.
  function free(r, x, y, gap) {
    if (x < 6 || y < 6 || x + r.w > w - 6 || y + r.h > h - 6)
      return false;

    for (let i = 0; i < used.length; i++) {
      const b = used[i];
      if (
        x + r.w + gap > b.x + 1e-6 &&
        x < b.x + b.w + gap - 1e-6 &&
        y + r.h + gap > b.y + 1e-6 &&
        y < b.y + b.h + gap - 1e-6
      ) return false;
    }
    return true;
  }

  // The closest legal origin lies at the desired coordinate or an
  // obstacle boundary on each axis. No pixel-by-pixel screen search.
  function nearest(r, lo, hi, vertical, gap) {
    if (hi < lo || r.w > w - 12) return false;

    const x = vertical ? r.x : clamp(r.x, 6, w - 6 - r.w);
    const y = clamp(r.y, lo, hi);

    xs.length = ys.length = 0;
    xs.push(x);
    ys.push(y);

    for (let i = 0; i < used.length; i++) {
      const b = used[i];
      if (!vertical) xs.push(b.x - r.w - gap, b.x + b.w + gap);
      ys.push(b.y - r.h - gap, b.y + b.h + gap);
    }

    let best = Infinity;

    for (let j = 0; j < ys.length; j++) {
      const v = ys[j];
      if (v < lo || v > hi) continue;

      for (let i = 0; i < xs.length; i++) {
        const u = xs[i];
        const d = (u - r.x) ** 2 + (v - r.y) ** 2;

        if (d < best && free(r, u, v, gap)) {
          r.nx = u;
          r.ny = v;
          best = d;
          if (!i && !j) return true;
        }
      }
    }
    return best < Infinity;
  }

  function outline(s, x, y, color, stroke, width) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.strokeText(s, x, y);
    c.fillStyle = color;
    c.fillText(s, x, y);
  }

  // Navigation geometry. Local +X is the pointing direction.
  const triangle = [7, 0, -7, -8, -7, 8];
  const pointer = [15, 0, -9, -10, -3, 0, -9, 10];
  const verts = [];

  function shape(poly, a) {
    const u = Math.cos(a), v = Math.sin(a);
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;

    for (let i = 0; i < poly.length; i += 2) {
      const x = verts[i] = poly[i] * u - poly[i + 1] * v;
      const y = verts[i + 1] = poly[i] * v + poly[i + 1] * u;
      l = min(l, x);
      r = max(r, x);
      t = min(t, y);
      b = max(b, y);
    }

    box(tmp, l, t, r - l, b - t);
  }

  function navBounds(x, y, tx, ty, m, pad) {
    const l = min(tmp.x - pad, tx - m.l - 2);
    const t = min(tmp.y - pad, ty - m.a - 2);

    box(
      nav, x + l, y + t,
      max(tmp.x + tmp.w + pad, tx + m.r + 2) - l,
      max(tmp.y + tmp.h + pad, ty + m.d + 2) - t
    );
  }

  function moveNav(near) {
    if (
      !nearest(nav, 6, h - 6 - nav.h, false, 2) &&
      !nearest(nav, 6, h - 6 - nav.h, false, 0)
    ) return false;

    let dx = nav.nx - nav.x, dy = nav.ny - nav.y;

    if (
      nav.mode === near &&
      Math.hypot(nav.dx - dx, nav.dy - dy) < 40
    ) {
      const u = nav.dx + (dx - nav.dx) * ease;
      const v = nav.dy + (dy - nav.dy) * ease;

      if (
        Math.hypot(u - dx, v - dy) > .25 &&
        free(nav, nav.x + u, nav.y + v, 2)
      ) {
        dx = u;
        dy = v;
      }
    }

    nav.nextX = dx;
    nav.nextY = dy;
    return true;
  }

  function navigation(tg) {
    if (!tg) {
      nav.mode = null;
      return;
    }

    const dx = tg.x - P.x, dy = tg.y - P.y;
    const d = Math.hypot(dx, dy);
    const q = G.project(tg.x, tg.y, 30);
    const near = !!(q && q.vis && d < 900);
    const yd = Math.round(d / 32 * 3);   // yards per world unit, independent of the tile size

    if (nav.yd !== yd) {
      nav.yd = yd;
      nav.name = yd + ' yd';
    }

    const m = metrics(0, nav.name);
    const poly = near ? triangle : pointer;
    const a = near
      ? Math.PI / 2
      : Math.atan2(dy, dx) - (G.camYaw || 0) - Math.PI / 2;

    const u = Math.cos(a), v = Math.sin(a) * .8;
    const rad = min(w, h) * .33;
    const x = near ? q.x : w / 2 + u * rad;
    const y = near ? q.y - 11 : h * .46 + v * rad;

    let tx = 0, ty = -11;

    shape(poly, a);

    if (!near) {
      // Keep long distance strings clear of the inward edge of the arrow.
      let k = 24;

      while (k < 24 + m.width + 40) {
        tx = -u * k;
        ty = 4 - v * k;

        if (
          tx + m.r + 4 <= tmp.x ||
          tx - m.l - 4 >= tmp.x + tmp.w ||
          ty + m.d + 4 <= tmp.y ||
          ty - m.a - 4 >= tmp.y + tmp.h
        ) break;

        k += 2;
      }
    }

    let scale = 1, rotated = false;

    // A rotation-safe envelope prevents a redirected triangle from
    // acquiring a larger footprint after the collision test.
    for (;;) {
      if (rotated) {
        box(tmp, -11, -11, 22, 22);
        ty = -14 - m.d;
      }

      navBounds(x, y, tx, ty, m, near ? 1 : 2);

      box(
        nav,
        x + (nav.x - x) * scale,
        y + (nav.y - y) * scale,
        nav.w * scale,
        nav.h * scale
      );

      if (!moveNav(near)) {
        // Emergency fallback for exceptionally cramped HUD arrangements.
        if (scale < .1) return;
        scale *= .8;
        continue;
      }

      if (
        !near || rotated ||
        Math.hypot(nav.nextX, nav.nextY) <= 12
      ) break;

      rotated = true;
    }

    nav.dx = nav.nextX;
    nav.dy = nav.nextY;
    nav.mode = near;

    const ax = x + nav.dx, ay = y + nav.dy;

    if (rotated) {
      shape(poly, Math.atan2(11 - nav.dy, -nav.dx));
    }

    // Report the actual rotated polygon and text union.
    navBounds(0, 0, tx, ty, m, near ? 1 : 2);

    box(
      nav,
      ax + nav.x * scale,
      ay + nav.y * scale,
      nav.w * scale,
      nav.h * scale
    );

    nav.kind = 'nav';
    nav.pri = 0;
    nav.alpha = 1;
    used.push(nav);

    c.save();
    c.translate(ax, ay);
    if (scale !== 1) c.scale(scale, scale);

    c.beginPath();
    c.moveTo(verts[0], verts[1]);

    for (let i = 2; i < poly.length; i += 2) {
      c.lineTo(verts[i], verts[i + 1]);
    }

    c.closePath();
    c.fillStyle = '#ee896c';
    c.fill();

    if (!near) {
      c.strokeStyle = ink;
      c.lineWidth = 2;
      c.stroke();
    }

    c.font = fonts[0];
    outline(nav.name, tx, ty, '#fffbed', ink, 2);
    c.restore();
  }

  // Candidate collection and stable, nearest-first insertion sorting.
  function add(src, e, kind, pri, name, limit, z, font, col) {
    if (!e || !name) return;

    const d = Math.hypot(e.x - P.x, e.y - P.y);
    if (d > limit) return;

    const q = G.project(e.x, e.y, z);
    if (!q || !q.vis || !Number.isFinite(q.x + q.y)) return;

    let s = states.get(src);

    // Ring snapshots may be rebuilt by the renderer every frame.
    // Preserve their slots by matching the previous world anchor.
    if (!s && font === 0) {
      for (let j = 0; j < live.length; j++) {
        const a = live[j];

        if (
          a.tick !== tick &&
          a.font === 0 &&
          a.name === name &&
          a.wx === e.x &&
          a.wy === e.y
        ) {
          s = a;
          states.delete(a.src);
          break;
        }
      }
    }

    if (!s) {
      s = pool.pop() || {};
      s.id = ++serial;
      s.slot = -1;
      s.opacity = 0;
      s.lines = null;
      live.push(s);
    } else if (s.tick === tick) {
      return;
    }

    if (s.name !== name || s.kind !== kind) {
      s.lines = null;
      s.slot = -1;
      s.opacity = 0;
    }

    if (s.src !== src) {
      states.set(src, s);
      s.src = src;
    }

    s.tick = tick;
    s.kind = kind;
    s.pri = pri;
    s.name = name;
    s.d = d;
    s.wx = e.x;
    s.wy = e.y;
    s.qx = q.x;
    s.qy = q.y;
    s.font = font;
    s.col = col;
    s.factor = font === 2 ? clamp(src.t * 2, 0, 1) : 1;

    let i = order.length;

    while (i) {
      const a = order[i - 1];

      if (
        a.pri < pri ||
        (a.pri === pri &&
          (a.d < d || (a.d === d && a.id < s.id)))
      ) break;

      order[i] = a;
      i--;
    }

    order[i] = s;
  }

  function gather(R) {
    order.length = 0;

    let list = R.markers || empty;

    for (let i = 0; i < list.length; i++) {
      const m = list[i];

      if (m && (m.label || m.glyph)) {
        add(
          m, m,
          m.label ? 'objective' : 'decor',
          m.label ? 1 : 4,
          m.label || places[m.glyph] || m.glyph,
          520, 34, 0,
          m.label ? gold : '#fff'
        );
      }
    }

    list = G.peds || empty;

    for (let i = 0; i < list.length; i++) {
      const p = list[i];

      if (p && p.label && p.st !== 'dead' && !p.inCar) {
        const hostileLabel84 = p.hostile || p.kind === 'goon';
        add(
          p, p, 'ped', 3,
          (G.DRIVE && G.DRIVE.cb === 'on' && hostileLabel84 ? '\u2620 ' : '') + p.label,
          420, 34, 1,
          hostileLabel84 ? '#ff8a7a' : gold
        );
      }
    }

    list = G.vehicles || empty;

    for (let i = 0; i < list.length; i++) {
      const v = list[i];

      if (
        !v || !v.tag || !v.mission ||
        v.dead || v === P.car
      ) continue;

      const rival = v.tag === 'RIVAL';

      add(
        v, v,
        rival ? 'rival' : 'objective',
        rival ? 3 : 1,
        v.tag, 600, 38,
        rival ? 3 : 1,
        gold
      );
    }

    // v2: speech text bubbles no longer rendered now that ambient dialogue is
    // voiced (voice.js's barks() still reads G.bubbles directly for audio
    // triggering, so that data flow is untouched — only the on-screen text
    // bubble draw is suppressed here).
  }

  // Font indices also identify the four world-label drawing styles.
  // 0 ring, 1 name/tag, 2 speech, 3 rival.
  function prepare(s) {
    const f = s.font;

    if (f === 3) {
      const r = G.M && G.M.cur && G.M.cur.rv;
      const bots = (r && r.bots) || empty;

      s.num = '';

      for (let i = 0; i < bots.length; i++) {
        const b = bots[i];
        if (!b || b.v !== s.src) continue;

        let n = 1 + (r.done || r.s > b.s ? 1 : 0);

        for (let j = 0; j < bots.length; j++) {
          const o = bots[j];

          if (
            o && o !== b && !o.out &&
            (o.done || o.s > b.s)
          ) n++;
        }

        s.num = '1234'[n - 1] || '';
        s.col = (b.blip && b.blip.col) || gold;
        break;
      }

      s.bw = 17;
      s.bh = 22;

    } else if (f === 2) {
      if (!s.lines) {
        c.font = fonts[2];
        s.lines = G.wrapText(c, s.name, 170);

        let width = 0;

        for (let i = 0; i < s.lines.length; i++) {
          width = max(width, metrics(2, s.lines[i]).width);
        }

        s.bw = max(22, width + 14);
        s.bh = s.lines.length * 17 + 8;
      }

    } else {
      const m = metrics(f, s.name);
      const base = f ? 11.5 : 13.5;

      s.bw = max(
        m.width + (f ? 8 : 12),
        2 * max(m.l, m.r) + 2
      );

      s.bh = f ? 15 : 18;
      s.top = max(.5, m.a - base + 1);
      s.bottom = max(.5, base + m.d - s.bh + 1);
    }
  }

  // Compute the complete painted footprint for a proposed offset.
  // bx/by remain the body origin. x/y/w/h include tails and ink.
  function candidate(s, dx, dy) {
    const f = s.font, bw = s.bw, bh = s.bh;

    const x = s.bx = s.qx + dx - bw / 2;
    const y = s.by = s.qy + dy -
      (f === 2 ? bh + 6 : f === 3 ? 11 : f ? 8 : 9);

    box(s, x, y, bw, bh);

    if (f === 2) {
      const px = s.qx, py = s.qy;

      // Never put the speaker's projected head inside its own bubble.
      if (
        py >= y && py <= y + bh &&
        px >= x && px <= x + bw
      ) return false;

      const vertical = max(y - py, py - y - bh, 0) >=
        max(x - px, px - x - bw, 0);

      const ax = s.ax = vertical
        ? clamp(px, x + 10, x + bw - 10)
        : px < x ? x + .5 : x + bw - .5;

      const ay = s.ay = vertical
        ? py < y ? y + .5 : y + bh - .5
        : clamp(py, y + 10, y + bh - 10);

      const len = Math.hypot(px - ax, py - ay);
      const k = len > 14 ? max(6, 28 - len) / len : 1;

      const tx = s.tx = ax + (px - ax) * k;
      const ty = s.ty = ay + (py - ay) * k;

      s.vertical = vertical;

      const l = min(x - .5, tx - 1);
      const t = min(y - .5, ty - 1);

      box(
        s, l, t,
        max(x + bw + .5, tx + 1) - l,
        max(y + bh + .5, ty + 1) - t
      );

    } else if (f !== 3) {
      box(
        s, x - .5, y - s.top,
        bw + 1, bh + s.top + s.bottom
      );
    }

    return free(s, s.x, s.y, 2);
  }

  function slot(s, i) {
    let dx = 0, dy = 0;

    if (s.font === 3) {
      // Centre, +1, -1, +2, -2 ... +20, -20.
      // Vertical escape slots also handle obstruction by higher priorities.
      if (i <= 40) {
        dx = (i % 2 ? 1 : -1) * Math.ceil(i / 2);
      } else {
        dy = i === 41 ? -24 : 24;
      }

    } else {
      const step = s.bh +
        (s.font === 2 ? 17 : s.top + s.bottom + 3);

      if (i === 1 || i === 2) dy = -i * step;

      if (i === 3 || i === 4) {
        dx = (i === 3 ? -1 : 1) * (s.bw / 2 + 6);
        dy = s.font === 2 ? -10 : -step;
      }

      if (i === 5) {
        dy = s.kind === 'ped' ? -3 * step :
          s.font === 2 ? s.bh + 16 : step;
      }
      if (i === 6) dy = step;
    }

    if (!candidate(s, dx, dy)) return false;

    s.goalX = dx;
    s.goalY = dy;
    s.slot = i;
    return true;
  }

  function speechSlot(s) {
    if (s.slot >= 0 && candidate(s, s.goalX, s.goalY)) return true;
    if (slot(s, 0)) return true;

    const half = s.bw / 2;
    const left = 7 + half - s.qx;
    const right = w - 7 - half - s.qx;

    if (right < left) return false;

    // Centre and positions immediately beside existing bubbles.
    // Allow room for the outline, tail stub and collision gap.
    xs.length = 0;
    xs.push(clamp(0, left, right));

    for (let i = 0; i < used.length; i++) {
      const b = used[i];
      if (b.kind !== 'speech') continue;

      xs.push(
        clamp(b.x - 10 - half - s.qx, left, right),
        clamp(b.x + b.w + 10 + half - s.qx, left, right)
      );
    }

    // Independent upper-left and upper-right alternatives.
    xs.push(
      clamp(-half - 10, left, right),
      clamp(half + 10, left, right)
    );

    let best = Infinity, bx = 0, by = 0;

    for (let i = 0; i < xs.length; i++) {
      const dx = xs[i];

      // Screen clamping can produce duplicate columns.
      if (xs.indexOf(dx) !== i) continue;

      for (let up = 0; up <= 104; up += 2) {
        const cost = dx * dx + up * up;

        if (cost >= best) break;
        if (!candidate(s, dx, -up)) continue;

        best = cost;
        bx = dx;
        by = -up;

        // Higher positions in this column can only cost more.
        break;
      }
    }

    // Retain the original below-speaker escape position.
    if (best === Infinity) return slot(s, 5);

    s.slot = 7;
    s.goalX = bx;
    s.goalY = by;

    // Restore the winning geometry, including its tail.
    return candidate(s, bx, by);
  }

  function place(s) {
    prepare(s);

    const prev = s.slot;

    let recenter = false;

    if (s.font === 3) {
      // fade is dt / .12, capped at one per frame.
      s.clearTime = prev > 0 && s.opacity > 0 && candidate(s, 0, 0)
        ? (s.clearTime || 0) + fade * .12
        : 0;

      recenter = s.clearTime >= .4 - 1e-6;
    }

    if (s.font === 2) {
      if (!speechSlot(s)) return false;
    } else if (recenter || prev < 0 || !slot(s, prev)) {
      const last = s.font === 3 ? 42 : s.kind === 'ped' ? 6 : 5;
      let i = 0;

      while (i <= last && !slot(s, i)) i++;

      if (i > last) return false;
    }

    let x = s.goalX, y = s.goalY;

    // Smooth offsets rather than world projection. A moving car keeps
    // its marker attached even during a fast camera turn.
    if (
      s.opacity > 0 &&
      (abs(s.dx - x) > .1 || abs(s.dy - y) > .1)
    ) {
      const u = s.dx + (x - s.dx) * ease;
      const v = s.dy + (y - s.dy) * ease;

      if (candidate(s, u, v)) {
        x = u;
        y = v;
      } else {
        // An obstacle may separate two legal slots. Never tween through it.
        candidate(s, x, y);

        if (
          prev !== s.slot &&
          Math.hypot(s.dx - x, s.dy - y) > 12
        ) s.opacity = 0;
      }
    }

    s.dx = x;
    s.dy = y;
    return true;
  }

  function paint(s) {
    const f = s.font;
    const x = s.bx, y = s.by;
    const mid = x + s.bw / 2;

    c.globalAlpha = s.alpha;
    c.font = fonts[f];

    if (f === 3) {
      // 17 x 22 total footprint, including the outlined race number.
      if (s.num) {
        const m = metrics(3, s.num);

        outline(
          s.num, mid, y + 5 + (m.a - m.d) / 2,
          '#fffbed', '#092b25', 2
        );
      }

      c.beginPath();
      c.moveTo(mid - 7, y + 11.5);
      c.lineTo(mid, y + 14.5);
      c.lineTo(mid + 7, y + 11.5);
      c.lineTo(mid + 7, y + 16);
      c.lineTo(mid, y + 20.5);
      c.lineTo(mid - 7, y + 16);
      c.closePath();

      c.fillStyle = s.col;
      c.fill();
      c.strokeStyle = '#092b25';
      c.lineWidth = 2;
      c.stroke();

    } else if (f === 2) {
      G.signPanel(c, x, y, s.bw, s.bh, 6, 'tile');

      const a = s.vertical ? 5 : 0;
      const b = s.vertical ? 0 : 5;

      c.fillStyle = '#000';
      c.beginPath();
      c.moveTo(s.ax - a, s.ay - b);
      c.lineTo(s.tx, s.ty);
      c.lineTo(s.ax + a, s.ay + b);
      c.closePath();
      c.fill();

      c.fillStyle = '#fff';

      for (let i = 0; i < s.lines.length; i++) {
        c.fillText(s.lines[i], mid, y + 17 + i * 17);
      }

    } else {
      const hostile = s.col === '#ff8a7a';
      const objective = s.kind === 'objective';

      G.signPanel(c, x, y, s.bw, s.bh, f ? 4 : 5, hostile ? 'danger' : 'blade');

      c.fillStyle = objective ? '#f2d59b' : '#fff';
      c.fillText(s.name, mid, y + (f ? 11.5 : 13.5));
    }

    used.push(s);
    count[s.kind]++;
  }

  // Decorative script title gets the last available horizontal strip.
  function script(t) {
    if (!t || !t.text || !t.band) {
      title.slot = null;
      return;
    }

    const car = t.kind === 'car';
    const f = car ? 6 : w < 520 ? 4 : 5;
    const m = metrics(f, t.text);
    const b = t.band;

    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;

    if (
      title.name !== t.text ||
      title.f !== f ||
      title.cy !== cy ||
      title.cx !== cx
    ) title.slot = null;

    title.name = t.text;
    title.kind = 'decor';
    title.pri = 4;
    title.f = f;
    title.cx = cx;
    title.cy = cy;
    title.alpha = clamp(t.alpha, 0, 1);

    // Centre actual glyph ink, including Yellowtail's italic overhang.
    // Three pixels per side cover the four-pixel stroke and antialiasing.
    const bw = m.l + m.r + 6;
    const bh = m.a + m.d + 6;

    box(title, cx - bw / 2, cy - bh / 2, bw, bh);

    let lo = 6, hi = h - 6 - bh;

    for (let i = 0; i < fixed; i++) {
      const a = used[i], n = a.name;

      if (n === 'objective' || n === 'timer' || n === 'meter') {
        lo = max(lo, a.y + a.h + 2);
      }

      if (n === 'touch' || n === 'toast') {
        hi = min(hi, a.y - bh - 2);
      }
    }

    const y = title.slot;

    if (
      y === null ||
      y < lo || y > hi ||
      !free(title, title.x, y, 2)
    ) {
      if (!nearest(title, lo, hi, true, 2)) {
        title.slot = null;
        return;
      }

      title.slot = title.ny;
    }

    if (title.alpha <= 0) return;

    title.y = title.slot;

    c.font = fonts[f];
    c.globalAlpha = title.alpha;

    outline(
      t.text,
      title.x + 3 + m.l,
      title.y + 3 + m.a,
      car ? '#b9e3cd' : '#fffbed',
      'rgba(0,43,33,.97)',
      4
    );

    used.push(title);
  }

  UI.floatLabels = function (ctx, R, env) {
    c = ctx;
    P = G.player;
    w = env.w;
    h = env.h;
    tick++;

    const dt = Number.isFinite(env.dt) ? max(0, env.dt) : 1 / 60;

    fade = min(1, dt / .12);
    ease = 1 - Math.exp(-dt * 22);

    // Discard fallback-font measurements when web fonts finish loading.
    const busy = typeof document !== 'undefined' &&
      document.fonts && document.fonts.status === 'loading';

    if (loading && !busy) {
      for (let i = 0; i < maps.length; i++) maps[i].clear();

      fifo.length = 0;
      cursor = 0;

      for (let i = 0; i < live.length; i++) live[i].lines = null;
    }

    loading = busy;

    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.lineJoin = 'round';
    c.shadowColor = 'transparent';
    c.globalAlpha = 1;

    const blocked = env.blocked || empty;

    used.length = 0;
    fixed = blocked.length;

    for (let i = 0; i < fixed; i++) used.push(blocked[i]);

    count.ped = 0;
    count.rival = 0;
    count.decor = 0;
    count.speech = 0;
    count.objective = 0;

    // Priority 0 owns the first legal position.
    navigation(R.target);

    // Priorities 1 through 4, stable nearest-first within each group.
    gather(R);

    for (let i = 0; i < order.length; i++) {
      const s = order[i];

      if (count[s.kind] >= caps[s.kind] || !place(s)) {
        s.opacity = 0;
        continue;
      }

      s.opacity = min(1, s.opacity + fade);
      s.alpha = s.opacity * s.factor;

      if (s.alpha > 0) paint(s);
    }

    // Vanished and out-of-range sources fade at their last legal position.
    // A live source or fixed HUD region can evict them immediately.
    for (let i = live.length - 1; i >= 0; i--) {
      const s = live[i];

      if (s.tick === tick) continue;

      s.opacity = max(0, s.opacity - fade);
      s.alpha = s.opacity * s.factor;

      if (
        s.alpha > 0 &&
        count[s.kind] < caps[s.kind] &&
        free(s, s.x, s.y, 2) &&
        (s.font !== 2 || s.lines)
      ) {
        paint(s);
      } else {
        states.delete(s.src);
        s.src = null;
        s.lines = null;

        live[i] = live[live.length - 1];
        live.pop();
        pool.push(s);
      }
    }

    script(env.title);
    c.globalAlpha = 1;
  };

  // Allocate diagnostic snapshots only when explicitly requested.
  UI.labelRects = function () {
    const result = [];

    for (let i = fixed; i < used.length; i++) {
      const r = used[i];

      if (r.alpha > .05) {
        result.push({
          name: r.name,
          kind: r.kind,
          pri: r.pri,
          x: r.x,
          y: r.y,
          w: r.w,
          h: r.h
        });
      }
    }

    return result;
  };
})();

/* ONBOARD: contextual control tips (shown once each, saved in localStorage 'lagniappe84.coach') and standard gamepad
   support for on-foot play and menus (core.js readDrivePad already handles the wheel, pedals and handbrake in a car).
   Tips read the live keymap, so a rebound key shows as bound; touch devices get the on-screen button names through the
   HUD toast band, a controller gets controller buttons. The old always-on key strip (#keys) is retired in favour of these. */
(() => {
const COACH_LS = 'lagniappe84.coach';
const I = G.input, S = G.S, P = G.player;
let done = {};
try { const v = JSON.parse(localStorage.getItem(COACH_LS)); if (v && typeof v === 'object' && !Array.isArray(v)) done = v; } catch (e) {}
const save = () => { try { localStorage.setItem(COACH_LS, JSON.stringify(done)); } catch (e) {} };
const finish = id => { if (done[id]) return; done[id] = 1; save(); };
G.keysSeen = true; show('keys', false);
UI.coachReset = () => { done = {}; save(); cur = null; gap = 0; playT = 0; };
UI.coachDone = () => Object.assign({}, done);

const el = $('coach');
const mode = () => I.src === 'pad' ? 'pad' : document.body.classList.contains('touch') && (I.src === 'touch' || !Object.keys(I.keys).length) ? 'touch' : 'kb';
const k = a => '<b>' + G.keyLabel(a) + '</b>';
const b = t => '<b>' + t + '</b>';
const ownsGun = () => ['pistol', 'shotgun', 'smg'].some(w => (S.wpn[w] | 0) > 0);
const ammo = () => ['pistol', 'shotgun', 'smg'].reduce((n, w) => n + (S.wpn[w] | 0), 0);
const nearCar = () => { if (P.car || !G.nearestVehicle) return false; const v = G.nearestVehicle(P.x, P.y, 46 * G.W.T / 32); return !!v && !v.locked && !(v.driver && (v.ai === 'cop' || v.type === 'cop' || v.type === 'fed')); };
// Priority order: the first tip whose moment has come wins. max = seconds on screen before it counts as seen.
const TIPS = [
  { id: 'heat', max: 11, when: () => G.heatLevel() > 0, used: () => G.heatLevel() === 0,
    kb: () => 'Cops on you: break line of sight till the fleurs fade, or lose it at Earl\u2019s Paint &amp; Body (' + b('E') + ' on the map)',
    pad: () => 'Cops on you: break line of sight till the fleurs fade, or lose it at Earl\u2019s Paint &amp; Body (' + b('E') + ' on the map)',
    touch: 'Cops on you: break line of sight till the fleurs fade, or lose them at Earl\u2019s Paint & Body (E on the map).' },
  { id: 'weapon', max: 9, when: () => ownsGun() && !P.car, used: s => S.cur !== s.cur0 || ammo() < s.ammo0,
    start: s => { s.cur0 = S.cur; s.ammo0 = ammo(); },
    kb: () => k('fire') + ' or click to shoot &middot; ' + b('Q') + ' switch weapon',
    pad: () => b('RT') + ' shoot &middot; ' + b('LB') + ' switch weapon',
    touch: 'FIRE shoots the nearest threat. SWAP changes weapon.' },
  { id: 'drive', max: 10, delay: 1.2, when: () => !!P.car, used: s => G.radioFx && G.radioFx !== s.radio0, start: s => { s.radio0 = G.radioFx; },
    kb: () => k('up') + '/' + k('down') + ' gas, brake &middot; ' + k('left') + '/' + k('right') + ' steer &middot; ' + b('Space') + ' handbrake &middot; ' + b('R') + ' radio &middot; ' + k('act') + ' get out',
    pad: () => b('RT') + ' gas &middot; ' + b('LT') + ' brake &middot; ' + b('X') + ' handbrake &middot; ' + b('LB') + ' radio &middot; ' + b('Y') + ' get out',
    touch: 'GAS and BRAKE on the right, your left thumb steers. RADIO changes the station.' },
  { id: 'car', max: 14, when: nearCar, used: () => !!P.car,
    kb: () => k('act') + ' get in the car',
    pad: () => b('Y') + ' get in the car',
    touch: 'Tap ENTER to get in the car.' },
  { id: 'move', max: 12, delay: 1.5, when: () => !P.car, used: s => s.walked > 140,
    start: s => { s.walked = 0; s.x = P.x; s.y = P.y; },
    step: s => { s.walked += Math.hypot(P.x - s.x, P.y - s.y); s.x = P.x; s.y = P.y; },
    kb: () => k('up') + ' ' + k('left') + ' ' + k('down') + ' ' + k('right') + ' walk &middot; hold ' + b('Shift') + ' to run',
    pad: () => b('Left stick') + ' walk &middot; hold ' + b('A') + ' to run',
    touch: 'Drag anywhere to walk. Push further to run.' },
  { id: 'pause', max: 7, when: () => done.drive || playT > 75, used: () => false,
    kb: () => b('Esc') + ' or ' + b('P') + ' pause &middot; map, controls, saves',
    pad: () => b('Start') + ' pause &middot; map, controls, saves',
    touch: 'Tap II at the top for the map, controls and saves.' }
];
let cur = null, gap = 0, playT = 0, wait = 0, lastHtml = '';
function hideEl() { if (el.classList.contains('on')) el.classList.remove('on'); }
function calm() { // nothing else is talking: no dialogue box, no scripted camera, no menu
  return G.state === 'play' && !P.dead && !G.camOverride && !G.hidePlayer && !G.streetcarRide84 && !$('dialog').classList.contains('on');
}
function coachTick(dt) {
  if (G.state === 'pause') finish('pause');
  if (P.car) finish('car');
  if (!calm()) { hideEl(); return; }
  playT += dt;
  if (cur) {
    const t = cur.tip;
    if (t.step) t.step(cur);
    cur.t += dt;
    if (t.used(cur) || cur.t >= t.max || !t.when()) {
      if (t.used(cur) || cur.t >= Math.min(t.max, 2.5)) finish(t.id); // a tip cut short by its moment passing comes back next time
      cur = null; gap = 1.2; hideEl(); return;
    }
    if (cur.m !== 'touch') { const html = t[cur.m](); if (html !== lastHtml) { el.innerHTML = lastHtml = html; } }
    return;
  }
  if (gap > 0) { gap -= dt; return; }
  const t = TIPS.find(x => !done[x.id] && x.when());
  if (!t) { wait = 0; return; }
  if ((wait += dt) < (t.delay || .4)) return;
  wait = 0;
  cur = { tip: t, t: 0, m: mode() }; if (t.start) t.start(cur);
  if (cur.m === 'touch') { G.toast(t.touch, Math.min(t.max, 6)); finish(t.id); cur = null; gap = 6; return; }
  el.innerHTML = lastHtml = t[cur.m](); el.classList.add('on');
}

/* GAMEPAD: standard mapping. A run (on foot) / gas (car) / confirm. B brake / back. X handbrake / Sic 'Em. Y get in or out.
   LB switch weapon (on foot) or radio (car). RB or RT fire (RT is gas in a car). Start or Back: pause. R3: lights and siren. */
let prev = [], padFire = false, held = {};
const key = (code, up) => dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', { code, key: code, bubbles: true }));
function pollPad() {
  let p = null;
  try { const slots = navigator.getGamepads ? navigator.getGamepads() : null; if (slots) for (const g of slots) if (g && g.connected !== false && (!g.mapping || g.mapping === 'standard')) { p = g; break; } } catch (e) {}
  if (!p) { if (I.src === 'pad') { I.padX = I.padY = 0; I.padRun = false; } if (padFire) { I.fire = false; padFire = false; } prev = []; return; }
  const now = []; for (let i = 0; i < 17; i++) { const x = p.buttons[i]; now[i] = !!x && (x.pressed || x.value > .5); }
  const edge = i => now[i] && !prev[i];
  let x = p.axes[0] || 0, y = p.axes[1] || 0; const m = Math.hypot(x, y);
  if (m < .22) x = y = 0; else { const s = Math.min(1, (m - .22) / .72) / m; x *= s; y *= s; }
  if (x || y || now.some(Boolean)) { if (I.src !== 'pad') I.src = 'pad'; document.body.classList.add('pad'); }
  const st = G.state;
  if (st === 'play' && I.src === 'pad') {
    I.padX = x; I.padY = y; I.padRun = !P.car && (now[0] || now[10]);
    const f = P.car ? now[5] : now[5] || now[7];
    if (f) { I.fire = true; padFire = true; } else if (padFire) { I.fire = false; padFire = false; }
    if (edge(3)) I.act = true;
    if (edge(4)) { if (P.car) I.radio = true; else I.swap = true; }
    if (edge(2) && !P.car) I.sic = true;
    if (edge(11)) I.lights = true;
    if (edge(9) || edge(8)) UI.pause();
  } else {
    if (padFire) { I.fire = false; padFire = false; }
    if (st === 'dialog' || st === 'card') { if (edge(0) || edge(3)) key('Enter'); }
    else if (st === 'pause' && (edge(9) || edge(1) || edge(8))) UI.resume();
    else if (st === 'box') { // boxing: X/LB block (held), A jab, B hook
      for (const [btn, code] of [[2, 'KeyA'], [4, 'KeyA'], [0, 'KeyS'], [1, 'KeyD']]) { if (now[btn] && !held[btn]) { held[btn] = 1; key(code); } else if (!now[btn] && held[btn]) { held[btn] = 0; key(code, true); } }
    } else if (st === 'title' || st === 'pause' || st === 'menu') {
      if (edge(12) || edge(14) || (y < -.6 && !prev.up)) key('ArrowUp');
      if (edge(13) || edge(15) || (y > .6 && !prev.down)) key('ArrowDown');
      if (edge(0)) { const a = document.activeElement; if (a && a.tagName === 'BUTTON' && a.getClientRects().length) a.click(); else key('ArrowDown'); }
      if (edge(1) && $('shop').classList.contains('on')) $('shopX').click();
    }
  }
  prev = now; prev.up = y < -.6; prev.down = y > .6;
}
addEventListener('gamepadconnected', () => { document.body.classList.add('pad'); const t = $('tPad'); if (t) t.classList.add('on'); });

const baseTick = UI.tick;
let wall = 0; // tip timers run on the wall clock, so a slow frame rate cannot stretch a tip or starve the queue
UI.tick = function (dt) { baseTick(dt); const n = performance.now(), wd = wall ? Math.min(.25, (n - wall) / 1000) : 0; wall = n; try { pollPad(); coachTick(wd); } catch (e) { console.warn('coach', e.message); } };
const tipsBtn = $('pTipsReset');
if (tipsBtn) tipsBtn.addEventListener('click', () => { UI.coachReset(); tipsBtn.textContent = 'Tips will show again'; setTimeout(() => { tipsBtn.textContent = 'Show control tips again'; }, 2500); });
})();

})();
