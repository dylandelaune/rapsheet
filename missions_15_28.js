/* RAP SHEET: NEUTRAL GROUND — missions_15_28.js : Act Two, "Hurricane Season". Fourteen more jobs, five chapters, three ways out.
   An original story. All characters and businesses are fictional.

   NOT MERGED. This file is data in the shipped G.MISSIONS schema (see ENGINE_NOTES.md), written so that it can either be
   pasted into story.js after m14 or loaded as its own <script> straight after story.js (see MERGE_PLAN.md).

   Scale rules (the map is being rescaled while this is written):
   - no raw tile or pixel coordinates for places. Every place is a W.LOC key, or is looked up at run time by NAME
     (a building's sign, a street name, a district id, a decor kind) through the A2 helpers below;
   - every timer is road distance in tiles x a pace x K, worked out at run time (A2.secs), except the two that are
     about a man on foot, whose speed is in pixels a second and does not change with the map;
   - small formation offsets (a man standing 40 units from another) are left in world units, as the shipped jobs do. */
(function () {
'use strict';
const G = window.G, S = G.S, W = G.W, T = W.T, P = G.player, K = T / 32;   // K: map scale against the 32-unit tile
const TT = W.TT;
const say = (...L) => ({ t: 'say', L });
const card = (over, title, under, poster) => ({ t: 'card', over, title, under, poster });
const OR = 'rgba(255,140,40,1)', TEAL = 'rgba(111,224,208,1)';

/* ================= A2 : places by name, timers by distance ================= */
const A2 = G.A2 = {};
const memo = new Map();
const lazy = (k, f) => { if (!memo.has(k)) { const v = f(); if (v == null) return v; memo.set(k, v); } return memo.get(k); };
const tc = (tx, ty) => ({ x: (tx + .5) * T, y: (ty + .5) * T });
const foot = (tx, ty) => { const t = W.tileAt(tx, ty); return t === TT.WALK || t === TT.PLAZA || t === TT.WHARF || t === TT.LEVEE || t === TT.GRASS || t === TT.DIRT || t === TT.LOT || t === TT.SAND; };
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/* nearest tile to (tx,ty) that passes ok, searching outward ring by ring */
function near(tx, ty, ok, r) {
  tx = Math.floor(tx); ty = Math.floor(ty); let best = null, bd = 1e9;
  for (let d = 0; d <= (r || 30); d++) {
    for (let y = ty - d; y <= ty + d; y++) for (let x = tx - d; x <= tx + d; x++) {
      if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) !== d || !ok(x, y)) continue;
      const q = (x - tx) * (x - tx) + (y - ty) * (y - ty); if (q < bd) { bd = q; best = [x, y]; }
    }
    if (best && bd <= d * d) break;
  }
  return best;
}
/* a LOC-shaped point: x,y = somewhere to stand, cx,cy = the nearest road tile (the kerb) */
function spot(tx, ty, ok) {
  const f = near(tx, ty, ok || foot, 30) || [Math.floor(tx), Math.floor(ty)], c = near(f[0], f[1], W.isRoad, 60) || f, p = tc(f[0], f[1]), q = tc(c[0], c[1]);
  return { x: p.x, y: p.y, cx: q.x, cy: q.y };
}
const fallback = () => W.LOC.clotilde;
A2.loc = id => W.LOC[id];
/* the pavement in front of the door of the building that carries this sign */
A2.sign = text => lazy('s:' + text, () => {
  const b = W.buildings.find(b => b.sign === text); if (!b) { console.warn('A2: no building signed', text); return fallback(); }
  const s = b.side || 'S', tx = s === 'W' ? b.x - 1 : s === 'E' ? b.x + b.w : b.x + b.w / 2, ty = s === 'N' ? b.y - 1 : s === 'S' ? b.y + b.h : b.y + b.h / 2;
  return spot(tx, ty);
});
/* a point beside a piece of set dressing (the Ferris wheel, the moored riverboat), dx/dy tiles away from it */
A2.decor = (k, dx, dy) => lazy('d:' + k + (dx || 0) + ',' + (dy || 0), () => {
  const d = W.decor.find(d => d.k === k); if (!d) { console.warn('A2: no decor', k); return fallback(); }
  return spot(d.x / T - .5 + (dx || 0), d.y / T - .5 + (dy || 0));
});
/* the Evangeline Queen is the moored riverboat at the foot of the King's Ward. queen(0) = the gangway, queen(7) = the stern, queen(12) = the levee below it */
A2.queen = dx => A2.decor('steamboat', dx || 0, 0);
function ztiles(id) { return lazy('z' + id, () => { const a = []; for (let y = 0; y < W.MH; y++) for (let x = 0; x < W.MW; x++) if (W.zone[W.idx(x, y)] === id) a.push([x, y]); return a; }); }
/* a standing tile inside district id, the one with the lowest score(x, y, centreX, centreY) */
A2.zone = (id, key, score, ok, keep) => lazy('zs' + id + key, () => {
  let Z = ztiles(id); if (keep) Z = keep(Z); let cx = 0, cy = 0; for (const q of Z) { cx += q[0]; cy += q[1]; } cx /= Z.length || 1; cy /= Z.length || 1;
  let b = null, bs = 1e18; for (const q of Z) { if (!(ok || foot)(q[0], q[1])) continue; const s = score(q[0], q[1], cx, cy); if (s < bs) { bs = s; b = q; } }
  if (!b) { console.warn('A2: empty district', id); return fallback(); } return spot(b[0], b[1], ok);
});
const DZ = W.DZ;
const ctr = (x, y, cx, cy) => (x - cx) * (x - cx) + (y - cy) * (y - cy);
/* the Pelican Dome: w = the loading door on the west side, e = the far side, s = the south plaza */
A2.dome = k => A2.zone(DZ.dome, k, k === 'w' ? (x, y, cx, cy) => x * 100 + Math.abs(y - cy) : k === 'e' ? (x, y, cx, cy) => -x * 100 + Math.abs(y - cy) : (x, y, cx, cy) => -y * 100 + Math.abs(x - cx));
/* the dead Fair: tent = beside the Ferris wheel, wheel = under it, wall = the far west end by the Marvel Wall, road = the street nearest the wheel */
A2.fair = k => k === 'tent' ? A2.decor('wheel', -4, -1) : k === 'wheel' ? A2.decor('wheel', 3, 3) : k === 'road' ? lazy('fairroad', () => { const p = A2.decor('wheel', -4, -1); return { x: p.cx, y: p.cy, cx: p.cx, cy: p.cy }; })
  : A2.zone(DZ.fair, 'wall', (x, y, cx, cy) => x * 100 + Math.abs(y - cy), (x, y) => W.tileAt(x, y) === TT.PLAZA);
/* St. Remi Cemetery, the old ground off Lock Street: of the cemetery blocks, the one nearest the Lock Street Icehouse. Alphonse's tomb is in the middle of it. */
A2.tomb = () => A2.zone(DZ.cemetery, 'tomb', ctr, null, Z => { const L = W.LOC.icehouse, ix = L.x / T, iy = L.y / T; let b = Z[0], bd = 1e18; for (const q of Z) { const d = (q[0] - ix) * (q[0] - ix) + (q[1] - iy) * (q[1] - iy); if (d < bd) { bd = d; b = q; } } return Z.filter(q => Math.abs(q[0] - b[0]) <= 12 && Math.abs(q[1] - b[1]) <= 8); });
/* the middle of the Harbor Gate Bridge */
A2.bridge = () => lazy('bridge', () => {
  let n = 0, sx = 0, y0 = 1e9, y1 = -1; for (let y = 0; y < W.MH; y++) for (let x = 0; x < W.MW; x++) if (W.tileAt(x, y) === TT.BRIDGE) { n++; sx += x; y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (!n) { console.warn('A2: no bridge'); return fallback(); }
  const b = near(sx / n, (y0 + y1) / 2, (x, y) => W.tileAt(x, y) === TT.BRIDGE, 30), p = tc(b[0], b[1]); return { x: p.x, y: p.y, cx: p.x, cy: p.y };
});
/* streets by the name on the map: xing = tile of the crossing, cross = its centre, nd = its lattice node for G.gridRoute */
function st(name, ax) { return W.ST.filter(s => s.n === name && s.ax === ax); }
function xing(v, h) {
  for (const a of st(v, 'V')) for (const b of st(h, 'H')) if (b.a <= a.p && a.p < b.b && a.a <= b.p && b.p < a.b) return [a.p, b.p];
  const a = st(v, 'V')[0], b = st(h, 'H')[0]; if (!a || !b) { console.warn('A2: no crossing', v, h); return null; } return [a.p, b.p];
}
A2.cross = (v, h) => lazy('x:' + v + '|' + h, () => { const q = xing(v, h); if (!q) return fallback(); const x = (q[0] + 1) * T, y = (q[1] + 1) * T; return { x, y, cx: x, cy: y }; });
A2.nd = (v, h) => { const q = xing(v, h); return q ? [W.vIdx[q[0]], W.hIdx[q[1]]] : null; };
A2.route = (names, o) => G.gridRoute(names.map(n => A2.nd(n[0], n[1])).filter(Boolean), o);
/* a place about `px` world units' walk from p, measured along the ground a man can walk on */
A2.walkFrom = (key, pf, px) => lazy('wf' + key, () => {
  const s = pf(), sx = Math.floor(s.x / T), sy = Math.floor(s.y / T), want = Math.max(4, Math.round(px / T)), seen = new Map([[sx + ',' + sy, 0]]), q = [[sx, sy]]; let best = [sx, sy], bd = 1e9;
  for (let h = 0; h < q.length; h++) { const x = q[h][0], y = q[h][1], n = seen.get(x + ',' + y);
    if (Math.abs(n - want) < bd && foot(x, y)) { bd = Math.abs(n - want); best = [x, y]; } if (n >= want) continue;
    for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + d[0], Y = y + d[1], k = X + ',' + Y; if (seen.has(k) || !(foot(X, Y) || W.isRoad(X, Y))) continue; seen.set(k, n + 1); q.push([X, Y]); } }
  return spot(best[0], best[1]);
});
/* the pay phone on the levee: about 2,200 units' walk from where the getaway car waits. A man walks 64 units a second and runs up to 128, so each leg is 34 seconds at a walk against a 45-second clock. */
A2.phone = () => A2.walkFrom('phone', () => { const q = A2.queen(0); return { x: q.cx, y: q.cy }; }, 2200);
const lp = a => typeof a === 'function' ? a() : typeof a === 'string' ? W.LOC[a] : a;
const kerb = f => m => { const p = lp(f); return { x: p.cx, y: p.cy }; };
const node = n => ({ x: n.x, y: n.y, cx: n.x, cy: n.y });
/* seconds for a drive: road tiles from a to b x pace x K, plus grace. pace is seconds a tile on the 32-unit map:
   .40 hard, .50 the shipped norm, .62 easy (shipped timers work out between .38 and .51). */
A2.tiles = (a, b) => { const A = lp(a), B = lp(b), R = G.SIDE && G.SIDE.roadLen; return (R ? R(A, B) : 1.35 * Math.hypot(A.cx - B.cx, A.cy - B.cy)) / T; };
A2.secs = (pace, grace, legs) => { let n = 0; for (const l of legs) n += A2.tiles(l[0], l[1]); return Math.ceil(n * pace * K) + (grace == null ? 10 : grace); };
/* give a step a clock that is worked out from the road the first time it is read */
function timed(step, pace, grace) { const legs = [].slice.call(arguments, 3); let v = null; Object.defineProperty(step, 'time', { enumerable: true, get() { if (v == null) v = A2.secs(pace, grace, legs); return v; } }); Object.defineProperty(step, 'clock', { value: { pace, grace, legs } }); return step; }
/* a clock for a man on foot: straight-line distance x detour, at the walking pace of 64 units a second, plus grace */
function footTimed(step, a, b, detour, grace) { let v = null; Object.defineProperty(step, 'time', { enumerable: true, get() { if (v == null) v = Math.ceil(far(lp(a), lp(b)) * detour / 64) + grace; return v; } }); Object.defineProperty(step, 'clock', { value: { foot: true, detour, grace } }); return step; }

/* ================= small tools the jobs share ================= */
const endKey = () => ({ witness: 'witness', boss: 'boss' })[S.flags.ending] || 'ferry';
const ammo = () => (S.wpn.pistol | 0) + (S.wpn.shotgun | 0) + (S.wpn.smg | 0);
const alive = (g) => G.peds.filter(p => p.mission && p.group === g && p.st !== 'dead');
const look = (A, key) => G.CAST[key] ? A.look(key) : undefined;
const free = p => { if (!W.solidPx(p.x, p.y)) return p; for (let r = 1; r < 7; r++) for (let a = 0; a < 8; a++) { const x = p.x + Math.cos(a * Math.PI / 4) * r * 22, y = p.y + Math.sin(a * Math.PI / 4) * r * 22; if (!W.solidPx(x, y)) return { x, y }; } return p; };
const off = (f, dx, dy) => () => { const p = lp(f); return { x: p.x + dx, y: p.y + dy }; };
/* a job can only blow itself through the runner. G.debug.fail is what ships today; G.failMission is the name MERGE_PLAN.md asks for. */
const blow = why => { const f = G.failMission || (G.debug && G.debug.fail); if (f) f(why); };
/* a kerb point with no car on it already: two cars put on one spot overlap and the player gets into the wrong one (play-test, job 26: his own ride was parked where the truck appears) */
function clearKerb(p) { const busy = q => G.vehicles.some(v => !v.dead && Math.hypot(v.x - q.x, v.y - q.y) < T * 1.75); if (!busy(p)) return p; for (let n = 1; n <= 6; n++) for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = { x: p.x + d[0] * n * 2 * T, y: p.y + d[1] * n * 2 * T }; if (W.isRoad(Math.floor(q.x / T), Math.floor(q.y / T)) && !busy(q)) return q; } return p; }
/* put a rider back on the pavement */
function drop(p, at) { const q = free(lp(at)); p.inCar = false; p.st = 'idle'; p.x = q.x; p.y = q.y; }
function gone(m, name) { const p = m.p[name]; if (!p) return; const i = G.peds.indexOf(p); if (i >= 0) G.peds.splice(i, 1); delete m.p[name]; }
/* take a job's car off the street (never the one the player is sitting in) */
function towed(m, name) { const v = m.v[name]; if (!v || v === P.car) return; const i = G.vehicles.indexOf(v); if (i >= 0) G.vehicles.splice(i, 1); delete m.v[name]; }
/* Gumbo */
const gumOn = () => { const g = G.gumbo; return !!(g && g.st === 'follow'); };
const gumWith = () => { const g = G.gumbo; return !!(g && g.st === 'follow' && (g.inCar || far(g, P) < 240)); };
function gumFetch(at) { const g = G.gumbo; if (!g) return; if (G.cancelGumboSic) G.cancelGumboSic(); const q = free(lp(at)); g.st = 'follow'; g.inCar = false; g.x = q.x; g.y = q.y; }
/* the ferries. G.onFerry(to, route) is the hook core.js calls when a boat lands: route 0 = Crown Street, 1 = Victory Avenue; to = 'W' or 'E'. */
const BOARD = [{ W: 'ferryE', E: 'ferryW' }, { W: 'ferryJackson', E: 'ferryGretna' }];
function ferryWatch(m) { m.fx = null; G.onFerry = (to, r) => { if (G.M && G.M.cur === m) m.fx = { to, r }; }; }
function ferry(r, to, o) {
  return Object.assign({ t: 'until', at: BOARD[r][to], f: m => {
    const v = o.veh && m.v[o.veh], q = o.withP && m.p[o.withP];
    if (v && P.car !== v && !G.ferry) { G.R.objective = 'Get back in the ' + (v.tag || 'car').toLowerCase().replace(/^the /, '') + '.'; G.R.target = v; }
    if (!m.fx) return false; const ok = m.fx.r === r && m.fx.to === to && (!v || P.car === v) && (!q || q.inCar) && (!o.gumbo || gumWith());
    if (!ok && m.fx.r === r && m.fx.to === to) G.toast(o.miss || 'You crossed without what you came for. Go back.', 4);
    m.fx = null; return ok; } }, o);
}
/* a hard cut: the story jumps, so the player does too */
function cut(m, at, hour) {
  if (P.car) { const v = P.car; v.driver = false; v.ai = 'parked'; v.vx = v.vy = 0; P.car = null; try { AudioSys.engine(false); AudioSys.radio(false); } catch (e) {} }
  const q = free(lp(at)); P.x = q.x; P.y = q.y; G.cam.x = P.x; G.cam.y = P.y;
  for (const p of G.peds) if (p.st === 'follow') { p.inCar = false; p.x = P.x + 16; p.y = P.y + 6; }
  if (hour != null) { S.timeLock = hour; S.time = hour; } if (G.computeField) G.computeField();
}
/* long talks happen on the pavement: a conversation that starts while the player is in a car plays as slow drive-time dialogue (ui.js UI.dialog) and holds the job up */
const ptOf = at => (typeof at === 'function' ? at() : typeof at === 'string' ? W.LOC[at] : at);
const afoot = (at, txt, r) => ({ t: 'until', foot: true, at, txt, f: () => { if (P.car || G.ferry) return false; const p = ptOf(at); return !p || far(P, p) < (r || 46); } });
/* time actually spent aboard the streetcar during this step */
const ride = (secs, txt) => ({ t: 'until', at: () => (G.streetcarRide84 ? null : G.streetcar), txt, f: m => {
  const st = m.st, d = Math.min(.1, st.t - (st.q || 0)); st.q = st.t;
  if (G.streetcarRide84) st.r = (st.r || 0) + d; else G.R.objective = 'Get back on the streetcar. The Captain is not finished talking.';
  return (st.r || 0) >= secs; } });

/* ================= two new faces. Everything else in Act Two is the shipped cast. ================= */
if (G.CAST) {
  if (!G.CAST.ROYCE) G.CAST.ROYCE = { name: 'Royce', skin: '#e6b89a', hair: '#d9d2c2', style: 'hat', hatC: '#e8e2d0', top: '#c9b48a', collar: '#f2efe6', tie: '#7a2f2f', bg: '#3a2a14' };
  if (!G.CAST.VACHON) G.CAST.VACHON = { name: 'Capt. Dudley, N.C.P.D. Vice', skin: '#e8c4a0', hair: '#6b6b6b', style: 'sides', top: '#2f3a4f', collar: '#f2efe6', tie: '#55585e', glasses: 'round', bg: '#1a2a4a' };
}

/* ================= lines that depend on how the player got here ================= */
const V = A2.V = {
  /* how Act One ended (S.flags.ending) */
  open: {
    witness: [
      ['VO', "The government put me in a town with one stoplight and told me to forget New Crescent. I lasted until August. Then I parked the school bus, left the keys on the visor, and bought a ticket home."],
      ['VO', "Mr. Sil was upriver doing his nine years, and the men who used to run his errands were selling insurance. Nobody was looking for me. I found out later that is not the same as nobody finding me."]],
    boss: [
      ['VO', "I had the corner table for six months. Then oil went soft, the offices on Factors Street went dark a floor at a time, and my envelopes started coming in thin."],
      ['VO', "By August I was collecting from a bar, a snoball stand and a barber, same as my first day. Jamey quit that month. He said a table is no good if nobody comes to see you sit at it."]],
    ferry: [
      ['VO', "I took the six o'clock ferry with seventy-one carats in a beignet bag. It turns out a stone with its picture in every newspaper is worth exactly what a nervous man in a back room in Mobile says it is."],
      ['VO', "He said seventy-one thousand. I said that was a thousand a carat. He said he could count. I was home by August with what was left, and a dog who thought the whole trip had been her idea."]]
  },
  knows: {
    witness: [['VACHON', "I also know where the government believes you are living. I have not corrected them. Call that the first favor."]],
    boss: [['VACHON', "I knew Mr. Sil. He paid on the first of the month for nineteen years and never once made me ride a streetcar to ask."]],
    ferry: [['VACHON', "I am told you left town in February carrying something in a paper bag. I have not asked what. Call that the first favor."]]
  },
  jar: {
    stone: [
      ['VO', "It was her sugar jar. The lid stuck. Inside, under two inches of sugar, wrapped in wax paper: seventy-one carats. Miss Odessa is her sister. The Evangeline had been on that counter since Twelfth Night, through a shotgun fight and nine months of my coffee."],
      ['CLO', "I know what it is, baby. I'm asking you what it's for."]],
    baby: [
      ['VO', "It was her sugar jar. The lid stuck. Inside, under two inches of sugar: one plastic baby, off a king cake."],
      ['CLO', "You had my lagniappe once already and you sold it cheap. This time you get the baby. Means you buy the next cake."]]
  },
  /* whether Ti-Boy sat down on Lock Street (S.flags.threw) */
  tiboy: {
    threw: [['TIBOY', "I sat down for a man one time, and I told Maw-Maw I'd never do it again. Then somebody shot him on Vespers Street before I could tell him too."]],
    fought: [['TIBOY', "Forty thousand that man lost on me. He never did get around to collecting. Maw-Maw lit a candle for him anyway. A little one."]]
  },
  /* the count (S.flags.a2skim) */
  skim: {
    square: [
      ['PROF', "The full figure. To the dollar. In thirty years no one has ever handed me an honest count on purpose. I find it suspicious, and I find it restful."],
      ['REMY', "I want to know what the room really makes before I decide what it owes me."]],
    edge: [
      ['PROF', "Ten points, as agreed, and not a dollar past it. That is not stealing, Dalton. That is a little something extra, and this city has run on it for two hundred years."],
      ['REMY', "Lagniappe."],
      ['PROF', "I was trying not to say it. It sounds foolish in my accent."]],
    deep: [
      ['PROF', "A quarter. You have taken a quarter of the night and written the rest down in a very steady hand."],
      ['REMY', "You said he never met a decimal point."],
      ['PROF', "He has met a great many men who believed that about him. Most of them are in Midland now, selling their furniture."]]
  },
  /* the streetcar (S.flags.a2deal) */
  deal: {
    pay: [
      ['VACHON', "Sensible. I'll take the first of it now, so we both remember this as a pleasant ride."],
      ['VO', "Two thousand dollars, on a streetcar, in front of a nun. She didn't look up either."]],
    stall: [['VACHON', "A week. You may have a week. I have found that a man who asks for time has already agreed, and is only getting used to it."]],
    no: [['VACHON', "Five. I see. Then I have wasted your morning, and I do apologize. Somebody will be along shortly to make it up to you."]]
  },
  squeeze: {
    pay: [['DIZZY', "We paid him twenty-five. You know what he wants now? Thirty-five. He says twenty-five was last month's price."]],
    stall: [['DIZZY', "Your week's up. He sent a card. I didn't know they made sympathy cards for that."]],
    no: [['DIZZY', "He pulled the Queen's liquor permit. We never had a liquor permit, Dalton. He pulled it anyway."]]
  },
  /* whether the two windbreakers were answered with hands or with a pistol (S.flags.a2fists) */
  stop: {
    fists: [['GUS', "I was six rows back with a newspaper. You kept that pistol in your belt the whole time. He'll hate that. He wanted to write you up as a man who shoots at policemen."]],
    guns: [['GUS', "I was six rows back with a newspaper. Those two became police officers the second you fired, and by tonight he'll have it in writing. He was hoping you would. You handed him a reason."]]
  },
  /* whether Jamey was told about the spoons (S.flags.a2jamey) */
  told: {
    tell: [['VO', "I told him that night. He swore on his mother, his coupe, and a saint he made up. Then he practiced looking surprised in the mirror for a week. It was hard to watch."]],
    dark: [['VO', "I didn't tell him. I told myself it was for his own good, which is what you tell yourself right before you do something to a friend."]]
  },
  split: {
    tell: [
      ['DIZZY', "They took it! They took all four! Oh, no! We got... nothing! Nothing at all!"],
      ['COLE', "Your friend is a poor actor."],
      ['REMY', "He's a worse pirate."]],
    dark: [
      ['DIZZY', "They took it. All four. Dalton, they knew the place. They knew the hour. Somebody told them!"],
      ['COLE', "Yes. Somebody did."]]
  },
  after: {
    tell: [['DIZZY', "And I never said one word about the spoons. Not one. I been wanting to tell somebody for three days and it's killing me."]],
    dark: [['DIZZY', "And you could have told me, by the way. Spoons! I cried in front of a man from Chicago, Dalton."]]
  },
  /* how Act Two ends (S.flags.a2end) */
  end: {
    cab: [
      ['VO', "Crescent Cab was for sale that fall, like everything else in New Crescent. I didn't buy the company. I bought one car. Number nine: the title, the medallion and the meter."],
      ['VO', "My first fare was a nurse off the night shift, Providence General to the Irish Cut. Four dollars and sixty cents for twenty minutes. Best money I ever made. I ran the meter."]],
    house: [
      ['VO', "I bought the lease on the burnt wharf from the Fair's trustee for less than Jamey paid for his Palomino. Everybody said I was crazy. It was a hole in the levee with a view."],
      ['VO', "But the Professor had done the arithmetic. Someday a boat like the Queen was going to be legal in this state, and when it was, somebody had to be standing on the dock. I bought a chair."]],
    lagniappe: [
      ['VO', "I paid Peter's hospital bill, put a roof on Maw-Maw's camp, and cleared the note on the Tante Rose. Miss Verlie got her car washed every month for a year and never did find out why."],
      ['VO', "When I was done there was four dollars and sixty cents in the last can. I bought a po-boy, dressed, extra pickle, and split it with the dog."]]
  }
};
const pickV = (table, key, dflt) => () => table[key()] || table[dflt];

/* The Crescent Courier after each job, the radio on the way home, and three more things Dalton says to himself at the wheel. */
const HEAD = {
  15: ["Fair's Excursion Steamer Sold at Auction; Buyer Plans 'Dinner Cruises'", 'Downtown Office Vacancy Reaches Record as Oil Firms Consolidate'],
  16: ['Riverfront Merchants Report Late-Night Crowds at Moored Steamer', 'Levee Hounds Open Camp; Coach Promises Improvement'],
  17: ['Last Light Shrimpers Complain of Strangers on the Docks', 'Ferry Ridership Up as Bridge Repairs Slow Traffic'],
  18: ['Bayou Fighter Wins at Dome; State Inspector Orders Gloves Changed', 'Crowd of 2,100 Attends Thursday Night Fights'],
  19: ['Two Men Injured in Disturbance at Streetcar Stop', 'Police Corruption Inquiry Enters Second Year'],
  20: ['Game Wardens Investigate Abandoned Skiff on Bayou Lanterne', 'Tropical Weather Stirs in the Gulf'],
  21: ["Alarm Halts World's Fair Bankruptcy Auction; Souvenir Spoons Reported Missing", 'Trustee Says Fair Creditors May Receive Pennies on the Dollar'],
  22: ['Police Pursue Beige Sedan Across City; Trail Lost at the River', 'Ferry Crew Recalls Nothing Unusual'],
  23: ['Parishioner Reports Automobile Returned Cleaner Than It Left', 'Harbor Gate Bridge Lane Closures to Continue'],
  24: ['Linen Service Denies Operating Friday Route to Press End', 'St. Louis Investors Said to Seek Accounting From Steamer Owner'],
  25: ['Gunfire at Belle Rive Iron Works; Detectives Detain Several', 'Costume Ball Aboard Steamer Ends Early'],
  26: ['Hotel Guests Report Late-Night Argument Over Silverware', 'Shrimp Boat Makes Unscheduled Night Run to Last Light'],
  27: ['Steamer Evangeline Queen Burns to Waterline; Owner Sought', 'Fireboat Arrives Too Late to Save Former Fair Attraction'],
  28: ['Vice Captain Arrested at St. R\u00e9mi Cemetery on All Saints\u2019 Day', 'Families Fill Cemeteries With Whitewash and Chrysanthemums']
};
const NEWS = {
  15: "The World's Fair excursion steamer has a new owner from Houston, who says it will serve dinner at the dock. In business news, two more oil firms are leaving Factors Street.",
  16: "Riverfront merchants report unusual late-night crowds near a moored steamer. The owner describes the vessel as a private supper club.",
  17: "Shrimpers in Last Light say out-of-town men have been asking questions on the docks. The ferry authority reports its busiest week of the summer.",
  18: "A bayou fighter won on points and on principle at the Pelican Dome after a state inspector ordered both corners into fresh gloves.",
  19: "Two men were treated after a disturbance at a streetcar stop on St. Gabriel Avenue. Neither would say what they were doing there.",
  20: "Wardens found an empty skiff and three fishing rods on Bayou Lanterne. The bait had not been touched.",
  21: "An alarm interrupted the World's Fair bankruptcy auction. The only item reported missing is a presentation case of four hundred and six souvenir spoons.",
  22: "Police chased a beige sedan with four occupants across half the city and lost it at the river. A ferry deckhand says he saw nothing unusual.",
  23: "A Faubourg Rosier woman tells police her automobile was returned overnight in better condition than she left it. No charges are expected.",
  24: "A linen company says it has no Friday route to Press End. And investors from St. Louis have asked a local steamer owner for a look at his books.",
  25: "Detectives detained several men after gunfire at an iron works on Couronne Point. Police say they were acting on a telephone call.",
  26: "Guests at a downtown hotel complained of shouting after midnight. A bellman says the argument seemed to be about spoons.",
  27: "The steamer Evangeline Queen burned to the waterline before dawn. Her owner, a Houston businessman, has not been located.",
  28: "A police captain was arrested this morning in St. R\u00e9mi Cemetery as families gathered for All Saints' Day. The arresting officer was reportedly holding a paintbrush."
};
const REFLECT = {
  6: "A boat that didn't go anywhere, a man from Houston, and Jamey in charge of filling it. I'd have laughed, except the first week's count was more than number nine cost new.",
  7: "Everybody on that streetcar wanted a piece of something I hadn't finished building. I used to be the one who came around for the envelope. Now I knew what the barber meant.",
  8: "Four hundred and six teaspoons. I kept them because I couldn't sell them. Peter's grandmother would have had something to say about that."
};

/* What people on the pavement are saying, by chapter of Act Two (core.js bark() picks X2.street.ch1..ch5 by S.mi today; see MERGE_PLAN.md). */
const STREET = {
  ch6: ["A dinner cruise that don't leave the dock. I've had marriages like that.", 'They sold the whole Fair. Somebody bought the turnstiles.', "My nephew took a job in Houston. He says it's flat and everybody's polite.", 'Another office gone dark on Factors Street.', 'Red beans. It must be Monday.', "I heard there's cards on that steamboat. I heard it from a deacon.", "The Hounds open in three weeks. I'm already tired.", 'That bayou boy fights at the Dome on Thursday.'],
  ch7: ["Vice closed the Half Shell again. It'll be open by supper.", 'Who steals spoons?', "A beige car with four people in it. That's every car in this town.", 'I saw a man get off the streetcar in a hurry.', "My neighbor's car came home cleaner than it left. She's lighting candles.", "Storm in the Gulf. There's always a storm in the Gulf.", "They say the Captain's got a beach house.", 'Somebody set off the alarm at the Fair auction. Over souvenirs!'],
  ch8: ['A linen truck in Press End? Nobody down there owns a tablecloth.', "Costume ball on the steamboat Saturday. I'm going as a man with money.", "The sausage plant's got lights on. They ain't making sausage.", 'St. Louis people in town. You can tell by the shoes.', "I wouldn't cross that bridge on a Saturday night.", 'My cousin shrimps out of Last Light. Says the docks are full of strangers.', "Halloween's coming. This town doesn't need the practice.", "There's a fella at the bar drinks club soda. I don't trust it."],
  ch9: ['The steamboat burned. I could see it from Cotton Row.', 'They say it was full of spoons.', "All Saints'. I've got three tombs and one brush.", 'A police captain, arrested in a cemetery. On a holy day!', "The Houston man's gone. They always go.", 'Whitewash is up a dollar a bucket.', 'Chrysanthemums on every corner. Smells like November.', 'I heard the ferry was free today.']
};
/* Three more messages for the answering machine at home (main.js machine() plays X2.stlouis in order as S.mi passes its thresholds). */
const STLOUIS = [
  'Good evening, Dalton. We understand there is a new room on the river. We were sorry not to be consulted about the carpet. Do pass our regards to the gentleman from Houston.',
  "Good evening. Our Houston correspondent assures us that Saturday's figures will be excellent. We have learned to be present when figures are opened. Enjoy the ball.",
  'Good evening, Dalton. We wished to thank you for the spoon. It sits on a desk here, where a number of people can see it. Our office now considers Louisiana closed. Goodnight.'
];

/* ================================================================================================== */
const ACT2 = [
/* ================= CHAPTER SIX : THE HOUSE EDGE ================= */
{ id: 'm15', poster: 'quarter', title: 'Red Beans Monday', blurb: 'Jamey has a boat and a man from Houston.', start: 'clotilde', glyph: 'D', reward: 1500, time: 8.2, chapter: card('AUGUST 1985 \u00b7 SIX MONTHS LATER', 'Chapter Six', 'The House Edge', 'quarter'),
  steps: [
    { t: 'sayf', f: pickV(V.open, endKey, 'ferry') },
    say(['VO', "Either way, it was a Monday in August and I was at Clotilde's counter, because Monday is red beans and Clotilde never made them wrong in her life."],
        ['CLO', "Sit, baby. You look like a man who's been eating somebody else's cooking."],
        ['GUMBO', '*BONK.* ...Oops! (That was the screen door. She thought it was open.)'],
        ['DIZZY', "Dalton! I been looking all over. I got a boat. Okay, I got a man who's got a boat. Same thing. I'm his partner, he said so twice."],
        ['DIZZY', "The Fair went bust and they auctioned it down to the turnstiles. Fella from Houston bought their excursion steamer for less than I paid for my coupe. He ties it up at the foot of the King's Ward and calls it a dinner cruise."],
        ['REMY', "Where's it cruise to?"],
        ['DIZZY', "Nowhere. And nobody eats. Cards, dice, a wheel in the back. He needs somebody to fill it, and that's me. He needs somebody to count it. And he needs somebody who can move money across this town without it getting lost on the way."],
        ['REMY', 'Who counts?'],
        ['DIZZY', "That's the favor. The Professor says he'll come back from Biloxi for one person, and it ain't me. I asked. His boat's at the West Jetty at ten. We get Peter first. He's at the Cue & Brew."],
        ['CLO', "Jamey, you ain't touched your beans."],
        ['DIZZY', "I'm too excited to eat. Wrap 'em up."]),
    { t: 'do', f: (m, A) => { A.V('monte', 'coupe', 'clotilde@', { tag: "JAMEY'S COUPE", color: '#7a2f2f' }); A.P('dizzy', 'civ', 'clotilde', { look: A.look('DIZZY'), st: 'follow', invuln: true, label: 'DIZZY' }); } },
    { t: 'go', at: 'pool@', r: 90, veh: 'monte', keep: ['monte'], withP: 'dizzy', txt: "Take Jamey's coupe and drive him to the Cue & Brew in Faubourg Tambour." },
    afoot('pool', 'Park and walk up to the door of the Cue & Brew.'),
    say(['DEACON', 'Dalton. Six months. You look the same, which at our age is either clean living or a warning.'],
        ['REMY', 'Still playing?'],
        ['DEACON', "Every night since Mardi Gras. Thirty years I carried other men's cases. This summer I carried my own."],
        ['DEACON', 'You know why this town eats red beans on a Monday? Monday was wash day. You put the pot on, you go do the laundry, and the beans mind themselves.'],
        ['REMY', 'So?'],
        ['DEACON', "So a city that plans its supper around its laundry knows what it can't get out of. I respect that. Jamey says there's a door on that boat needs a man standing in it. I'll stand."],
        ['DIZZY', 'I got to see a fella about a fighter. Go get the Professor. And Dalton, he said ten. You know how he is about a number.']),
    { t: 'do', f: (m, A) => { drop(m.p.dizzy, off('pool', 26, 0)); A.P('deacon', 'civ', 'pool', { look: A.look('DEACON'), st: 'follow', invuln: true, label: 'DEACON' }); } },
    timed({ t: 'go', at: 'marina@', r: 80, veh: 'monte', keep: ['monte'], withP: 'deacon', stop: true, failTime: 'Ten came and went. So did the lake boat.', txt: "Drive Deacon to the West Jetty Marina on the lake. The Professor's boat lands at ten." }, .50, 14, ['pool', 'marina']),
    afoot('marina', 'Get out and walk down to the dock.'),
    say(['VO', "A man in a fishing hat tied off the boat. Same hat, same man. He still didn't look up."],
        ['PROF', 'Dalton. I was promised that Biloxi would be restful. It was. I have never in my life been so bored by so much water.'],
        ['CELESTE', 'He counted the waves. He kept a notebook.'],
        ['PROF', 'There was a pattern. Nobody will ever persuade me otherwise. I am told there is a room that needs counting, and that the gentleman who owns it has never met a decimal point.'],
        ['CELESTE', "And I'm told the room has a piano. That's the only reason either of us is standing on this dock. So drive nice."]),
    { t: 'do', f: (m, A) => { A.P('prof', 'civ', 'marina', { look: A.look('PROF'), st: 'follow', invuln: true, label: 'THE PROFESSOR' }); A.P('celeste', 'civ', off('marina', 20, 8), { look: A.look('CELESTE'), st: 'follow', invuln: true, label: 'CELESTE' }); } },
    { t: 'until', at: kerb(() => A2.queen(0)), keep: ['monte'], txt: "Drive everybody to the riverboat moored at the foot of the King's Ward, and drive nice. Stop on Packet Street by the levee.", f: m => {
        const v = m.v.monte, st = m.st, q = m.p.prof; if (st.hp == null) st.hp = v.hp;
        if (v.hp < st.hp - 5) { m.knocks = (m.knocks | 0) + 1; if (m.knocks >= 4) { blow('Four. The Professor got out and walked. He has already owned one car that exploded.'); return false; }
          G.toast(['The Professor: "That was one. I am keeping a tally."', 'The Professor: "Two."', 'The Professor: "Three. I get out at four."'][m.knocks - 1], 3.5); }
        st.hp = v.hp;
        if (P.car !== v) { G.R.objective = "Get back in Jamey's coupe."; G.R.target = v; return false; }
        if (!q.inCar || !m.p.celeste.inCar) { G.R.objective = 'Wait for the Professor and Celeste to get in.'; return false; }
        G.R.objective = "Drive everybody to the riverboat at the foot of the King's Ward, and drive nice: the Professor walks at four hard knocks (" + (m.knocks | 0) + '/4). Stop on Packet Street by the levee.';
        const k = A2.queen(0); return Math.hypot(P.x - k.cx, P.y - k.cy) < 90 && Math.hypot(v.vx, v.vy) < 55; } },
    afoot(() => A2.queen(0), 'Walk down the levee to the gangway.', 120),
    { t: 'do', f: (m, A) => { A.P('door', 'goon', off(() => A2.queen(0), 0, -6), { wpn: 'fist', guard: 70, label: 'DOORMAN', group: 'door', hp: 90 }); } },
    say(['DEACON', "Jamey said there's a door on this boat needs a man standing in it. I see there's a man standing in it."],
        ['REMY', "That's one of Clement's. Boucherie had forty of them."],
        ['DEACON', "Then I'll ask him nice. You ask him the other way."]),
    { t: 'kill', g: 'door', txt: "The man on the gangway is one of Clement's leftovers, and he is not giving up the door. Ask him the other way. Fists will do." },
    say(['ROYCE', "You'd be the driver. And that'd be my doorman, on the ground. Saves me firing him. Royce. Twenty-two years in oil-field pipe, and I got out one day before everybody else, which is the only kind of genius there is."],
        ['ROYCE', "This is the Evangeline Queen. Your Fair couldn't hold on to the diamond, so I bought the boat and named her after the one that got away."],
        ['ROYCE', "Tied up right here, she's on the river. And the river sits between two parishes and belongs to neither one. I'm told y'all have a word for a place like that."],
        ['REMY', 'Neutral ground.'],
        ['ROYCE', "I do like a town that's already done my lawyering for me."],
        ['VO', 'He paid me fifteen hundred dollars to drive four people across town. My daddy made that in two months. I should have asked what it was a down payment on.'])
  ] },
{ id: 'm16', poster: 'pelican', title: 'The Evangeline Queen', blurb: 'One empty line on the count sheet.', start: 'clotilde', glyph: 'P', reward: 3000, time: 22.4,
  steps: [
    say(['PROF', 'Sit. I have done the first week on paper. There is the boat, and there are three rooms on shore that Jamey calls the farm teams: the icehouse on Lock Street, the Cue & Brew, and the back of the Half Shell.'],
        ['PROF', 'Every night each room makes a number. Mr. Royce has asked to see one number, for the whole enterprise, written by me. He is a man who trusts a column if it is neat.'],
        ['REMY', 'And the difference leaves town in a suitcase.'],
        ['PROF', 'The difference no longer leaves town. The gentlemen in St. Louis paid for a carpet in a room that is closed. They will say they are still owed. They may telephone.'],
        ['PROF', 'This time the difference is called the house edge, and ten points of it is ours, by agreement. Collect the three boxes and bring them to the boat. I bought another Brougham. Same model, same color. I am not superstitious. I am stubborn.'],
        ['CLO', "And don't you count money on my counter. It's sticky. The counter, I mean. The money I can't speak for."]),
    { t: 'do', f: (m, A) => { A.V('caddy', 'caddy', 'clotilde@', { tag: 'THE NEW BROUGHAM', color: '#e9e4d6' }); } },
    { t: 'enter', v: 'caddy', txt: "Take the Professor's new Brougham." },
    timed({ t: 'collect', foot: true, keep: ['caddy'], clean: true, failTime: 'The count closed without you.', txt: 'Collect the night\u2019s cash boxes from the three rooms on shore, in any order. Park and walk up to each door. No police heat.', items: [
        { at: 'pool', label: 'CUE & BREW', line: 'Lester: "Every month it\'s somebody new. At least you can read."' },
        { at: 'icehouse', label: 'LOCK ST. ICEHOUSE', line: 'Icehouse man: "It\'s all there. Tell Jamey to quit borrowing from it."' },
        { at: 'bar', label: 'HALF SHELL BAR', line: 'Bartender: "Fair\'s gone and they\'re still all by the river. Now it\'s your boat."' }] }, .50, 30, ['clotilde', 'pool'], ['pool', 'icehouse'], ['icehouse', 'bar']),
    /* the tail only shows up once the player is back at the wheel: a chase car that spawns while he is on foot simply runs him over (play-test) */
    { t: 'enter', v: 'caddy', txt: 'Put the last box in the Brougham and get in.' },
    { t: 'do', f: (m, A) => { const s = G.randomRoadNear(8, 12, false) || { x: P.x - 300, y: P.y, dir: 0 }; const v = A.V('tail', 'sedan', { x: s.x, y: s.y }, { color: '#2f4a3a', tag: 'THE GREEN SEDAN', ai: 'chase', a: s.dir * Math.PI / 2 }); v.driver = true; G.toast('A green sedan has been in your mirror since the Half Shell.', 4); } },
    { t: 'shake', v: 'tail', dist: 600, hold: 3.5, keep: ['caddy'], txt: 'Shake the green sedan before you go anywhere near the boat. Outrun it and stay ahead for a few seconds.' },
    { t: 'go', at: kerb(() => A2.queen(0)), veh: 'caddy', keep: ['caddy'], clean: true, stop: true, r: 90, txt: 'Bring the boxes to the Evangeline Queen. Stop on Packet Street by the levee. No police heat.' },
    afoot(() => A2.queen(0), 'Carry the boxes down the levee to the gangway.'),
    say(['PROF', 'Forty-one thousand three hundred, off four tables, in one night. I have checked it twice, which is once more than it deserves.'],
        ['CELESTE', 'A green sedan sat across from the gangway until you turned the corner. Then it left. Somebody wanted to know what time the boxes come in.'],
        ['PROF', "Noted. Now. Mr. Royce's sheet has one empty line, and I taught you to count for exactly this occasion. Your hand, Dalton. I would like to see what you learned."]),
    { t: 'choice', key: 'a2skim', title: 'The count', text: 'Forty-one thousand three hundred dollars came off four tables tonight. The sheet that goes to Houston has one empty line, and the pen is in your hand.', opts: [
        { k: 'square', label: 'Write it straight', sub: 'Every dollar goes on the sheet. Nothing off the top.' },
        { k: 'edge', label: 'Take the house edge', sub: 'Ten points, exactly as agreed. A little something extra.' },
        { k: 'deep', label: 'Shave it deep', sub: 'A quarter of the night never happened. Somebody may notice.' }] },
    { t: 'sayf', f: pickV(V.skim, () => S.flags.a2skim, 'edge') },
    { t: 'do', f: () => { const n = ({ square: 0, edge: 2000, deep: 6000 })[S.flags.a2skim] | 0; if (n) { G.giveMoney(n); G.toast('Off the top  +$' + n.toLocaleString('en-US'), 4); } } },
    say(['VO', "My end went into chicory cans, and the cans went to the one person in Louisiana no policeman would think to search and no crook would dare to. Maw-Maw kept them at the camp. She said she'd put them somewhere she would never forget."])
  ] },
{ id: 'm17', poster: 'river', title: 'Ice & Fuel', blurb: 'What the boat needs comes by boat.', start: 'wharf', glyph: 'T', reward: 2500, time: 10.5,
  steps: [
    say(['TIBOY', "Dalton! Look at you, cher, all dry. I come over on the Victory Avenue boat. Boats I can do. It's that bridge I can't do."]),
    { t: 'sayf', f: pickV(V.tiboy, () => (S.flags.threw ? 'threw' : 'fought'), 'fought') },
    say(['TIBOY', "Paw-Paw's boat come to me in the spring. The Tante Rose, out of Last Light. I got shrimp, I got crabs, and I got a cousin who meets another boat past the sea buoy and don't ask what flag."],
        ['REMY', 'The Queen needs ice, seafood, and four cases with no tax stamps on them.'],
        ['TIBOY', "Then you need Last Light. My truck's right there. You drive. Me, I'll watch the water. And we go by the ferry. That bridge got a weigh station on the far side, and this truck ain't coming back light."]),
    { t: 'do', f: (m, A) => { A.V('truck', 'xcab', 'wharf@', { tag: "TI-BOY'S TRUCK", color: '#3f6fb5' }); A.P('tiboy', 'civ', 'wharf', { look: A.look('TIBOY'), st: 'follow', invuln: true, label: 'TI-BOY' }); ferryWatch(m); } },
    { t: 'enter', v: 'truck', txt: "Get in Ti-Boy's blue extended-cab." },
    ferry(1, 'W', { veh: 'truck', withP: 'tiboy', keep: ['truck'], miss: 'You crossed without Ti-Boy and his truck. Go back for them.', txt: "Drive Ti-Boy's truck onto the Victory Avenue ferry, one block upriver. Roll onto the landing slowly and the boat will take you to Chicory Bend." }),
    { t: 'go', at: kerb(() => A2.sign('ICE & FUEL')), r: 80, veh: 'truck', keep: ['truck'], withP: 'tiboy', stop: true, txt: 'Follow the river road west out of Chicory Bend to the docks at Last Light. Park by the icehouse.' },
    say(['TIBOY', "That's Last Light. One icehouse, one packing shed, and everybody's your cousin till you owe them money. Park by the ice and walk the row. They know you're coming."],
        ['REMY', 'They know me?'],
        ['TIBOY', 'They know the truck.']),
    { t: 'collect', txt: 'Walk the waterfront shops and collect the order for the Queen.', items: [
        { at: () => A2.sign('FRESH SHRIMP'), label: 'FRESH SHRIMP', line: 'Shrimp man: "Forty pounds, heads on. Tell Chad his cousin still owes me for a net."' },
        { at: () => A2.sign('CRABS & OYSTERS'), label: 'CRABS & OYSTERS', line: 'Oyster lady: "Two sacks. They were in the lake this morning, same as you\'ll be if you drop them."' },
        { at: () => A2.sign('BAIT & TACKLE'), label: 'BAIT & TACKLE', line: 'Bait man: "Four cases of bait. It clinks. Don\'t fish with it."' }] },
    say(['TIBOY', "Brown sedan by the packing shed. Them's Clement's boys. The old man's dead since Ash Wednesday, but they kept the smokehouse and they kept the grudge."],
        ['REMY', 'What do they want with Last Light?'],
        ['TIBOY', "Everything that comes in by boat. Go on. They can't follow us onto the water."]),
    /* play-test: with the two sedans loose while the player walked the 12 tiles back to the truck he was run down four times out of four */
    { t: 'enter', v: 'truck', txt: "Carry the order back to Ti-Boy's truck by the icehouse and get in." },
    { t: 'do', f: (m, A) => { m.fx = null; for (let i = 0; i < 2; i++) { const s = G.randomRoadNear(7 + i * 3, 11 + i * 3, false); if (s) { const v = A.V('bc' + i, 'sedan', { x: s.x, y: s.y }, { color: '#4a1f1f', tag: "DUFRENE'S MEN", ai: 'chase', a: s.dir * Math.PI / 2 }); v.driver = true; } } } },
    ferry(1, 'E', { veh: 'truck', withP: 'tiboy', keep: ['truck'], miss: 'You crossed without Ti-Boy and his truck. Go back for them.', txt: "Get the loaded truck back onto the Chicory Bend ferry. Clement's men are behind you, and a ferry is one place they cannot follow." }),
    timed({ t: 'go', at: kerb(() => A2.queen(0)), r: 90, veh: 'truck', keep: ['truck'], withP: 'tiboy', clean: true, stop: true, failTime: 'The ice melted. The Queen opened dry.', txt: 'Drive the load to the Evangeline Queen before the ice melts. No police heat: there are four cases under that shrimp.' }, .62, 25, ['ferryJackson', () => A2.queen(0)]),
    afoot(() => A2.queen(0), 'Carry the first chest down the levee to the gangway.'),
    say(['TIBOY', 'Not one bottle broke. And I only looked at the road twice.'],
        ['DIZZY', 'There he is! Ti-Boy, I got you a fight. A real one. Gloves, a referee, a doctor with a license. Thursday night at the Pelican Dome.'],
        ['TIBOY', 'The Dome? Where the Hounds lose?'],
        ['DIZZY', "Undercard. Houston's putting up the purse. All you got to do is what you do."],
        ['VO', "A legal fight, on a boat owner's money, promoted by Jamey. I counted three things wrong with that and I was still short."])
  ] },
{ id: 'm18', poster: 'smoker', title: 'Plaster', blurb: 'A clean fight at the Dome, if you can keep it.', start: 'gym', glyph: 'D', reward: 4000, time: 19.3,
  payout(m) {
    if (m.pick !== 'quiet' || !m.res?.win) return this.reward;
    G.toast('Clean card: the commission paid the promoter a bonus  +$500', 4);
    return this.reward + 500;
  },
  steps: [
    say(['DIZZY', "Thursday Night Fights at the Pelican Dome! Six thousand seats, and I sold almost some of them. Ti-Boy's fourth on the card, against Kid Calliope out of Port Vela."],
        ['DIZZY', 'I drove him over at noon. Eleven miles an hour, windows down, and he still made me stop twice.'],
        ['EARL', "Mr. Jamey. I come by to tell you something I didn't see."],
        ['EARL', "I painted a van this week for the Kid's people. I did not see a bucket of plaster of Paris in the back of it, or a roll of gauze, or a pair of gloves left to soak. And it's forty dollars for the paint."],
        ['REMY', "They're loading his gloves."],
        ['DIZZY', "They can't do that! That's cheating! Dalton, there's Houston money all over this fight. I thought it was on us."],
        ['REMY', 'When do they lace up?'],
        ['DIZZY', 'Fifteen minutes before the bell. Take the wagon. We got to be at the Dome before that van unloads.']),
    { t: 'do', f: (m, A) => { A.V('wagon', 'wagon', 'gym@', { tag: "THE PROMOTER'S WAGON", color: '#6f7f6a' }); A.P('dizzy', 'civ', 'gym', { look: A.look('DIZZY'), st: 'follow', invuln: true, label: 'DIZZY' }); } },
    timed({ t: 'go', at: W.NODE.dome, r: 150, veh: 'wagon', keep: ['wagon'], withP: 'dizzy', failTime: 'The gloves went on. Nobody checked them.', txt: 'Drive Jamey to the Pelican Dome before the fighters lace up. The pink marker is the service road behind it.' }, .44, 12, ['gym', node(W.NODE.dome)]),
    { t: 'do', f: (m, A) => { const d = A2.dome('w'); [[-26, 6], [28, -4]].forEach((o, i) => A.P('c' + i, 'goon', { x: d.x + o[0], y: d.y + o[1] }, { wpn: 'fist', guard: 90, label: 'CORNERMAN', group: 'corner', hp: 80 })); } },
    say(['VO', 'The van was at the loading door with two cornermen leaning on it. Around the far side of the building the state had sent one inspector, and he was eating a sandwich in his car.'],
        ['DIZZY', "You could go take them gloves. Or go get the state man and let him take them. He's got a sandwich, Dalton. A man with a sandwich don't want trouble."]),
    { t: 'pick', key: 'a2gloves', txt: 'Take the gloves from the cornermen at the loading door, or walk around the Dome to the state inspector on the far side.', opts: [
        { k: 'hard', at: () => A2.dome('w'), label: 'LOADING DOOR', col: OR, r: 44 },
        { k: 'quiet', at: () => A2.dome('e'), label: 'STATE MAN', col: TEAL, r: 34 }] },
    { t: 'branch', f: () => S.flags.a2gloves === 'quiet',
      yes: [
        say(['REMY', "Sir. Blue corner, loading door. You'll want to pick up the gloves and see what they weigh."],
            ['VO', 'He finished the sandwich first. Then he put on a blazer with the state seal on the pocket, and the two cornermen found somewhere else to be.']),
        { t: 'do', f: m => { gone(m, 'c0'); gone(m, 'c1'); } },
        footTimed({ t: 'collect', failTime: 'The bell rang before the inspector got there.', txt: 'Walk the inspector back round the Dome to the loading door before the bell. Run.', items: [{ at: () => A2.dome('w'), label: 'LOADING DOOR' }] }, () => A2.dome('e'), () => A2.dome('w'), 1.7, 14),
        say(['VO', 'He lifted one glove with two fingers, weighed it in his hand, and wrote for a very long time. Both corners got fresh gloves out of the trunk of a state car.'])
      ],
      no: [
        { t: 'kill', g: 'corner', txt: 'Put both cornermen on the pavement and take the glove bag.' },
        { t: 'collect', txt: 'Pick up the glove bag at the loading door.', items: [{ at: () => A2.dome('w'), label: 'GLOVE BAG' }] },
        say(['DIZZY', 'You hit a man in a satin jacket.'],
            ['REMY', 'He hit me first. In a satin jacket.'])
      ] },
    say(['TIBOY', "Six thousand seats, cher. Maw-Maw's in one of them. She brought her own chair anyway."],
        ['DIZZY', "Fresh gloves, both corners. He's quick, and he likes to throw the big one. Block it and he's wide open till Tuesday."]),
    { t: 'box', o: { name: '"KID CALLIOPE" BRIGNAC', hp: 125, wind: .46, dmg: 13, aggr: 1.25, heavyP: .3, rounds: 4, trunks: '#3d4f7a', skin: '#7a4f30' }, failTxt: 'Ti-Boy got counted out under the big roof.' },
    say(['TIBOY', 'With a referee, Dalton. And a bell that somebody rang on purpose. I never knew it could be like that.'],
        ['MAWMAW', 'Chad! You kept your hands up. I been telling you since you was nine.'],
        ['ROYCE', "That's a fine fighter, son. I had forty thousand dollars on the other fella. I was told his hands would be heavier."],
        ['REMY', 'Somebody told you wrong.'],
        ['ROYCE', "No. Somebody told me right, and then somebody changed it. In my business we call that a dry hole. I don't get angry at a dry hole. I just want to know who read me the map."],
        ['ROYCE', "Meet my guest. Captain Dudley runs Vice for the city. He's been a friend to the Queen since before she had a name."],
        ['VACHON', "Mr. Royce is too kind. I am a public servant. You and I will talk. I'll send a card."])
  ] },
/* ================= CHAPTER SEVEN : THE SQUEEZE ================= */
{ id: 'm19', poster: 'heat', title: 'Neutral Ground', blurb: 'No automobile, no pistol, no dog.', start: 'cab', glyph: 'V', reward: 800, time: 10.8, chapter: card('SEPTEMBER 1985', 'Chapter Seven', 'The Squeeze', 'heat'),
  steps: [
    say(['VO', 'The card was under my wiper the next morning. It had the city seal on the front. On the back, in very good handwriting: the St. Gabriel car, today. No automobile, no pistol, no dog.'],
        ['PROF', 'Go. A man who sets conditions wants an agreement. A man who wants you dead does not specify the streetcar.'],
        ['DIZZY', "Don't go. Or go, but bring the pistol. Or bring the dog. He didn't say nothing about me. I could come."],
        ['REMY', 'He said no dog, Jamey.'],
        ['DIZZY', "...That's hurtful."]),
    { t: 'until', at: () => G.streetcar, txt: 'Find the green St. Gabriel streetcar on the avenue and board it when it stops. On foot: the action button reads RIDE.', f: () => !!G.streetcarRide84 },
    ride(4, 'Take a seat. The Captain is by the window.'),
    say(['VACHON', "You're prompt. Sit. I like the streetcar. Nobody can follow it, nobody can hurry it, and nobody raises his voice in front of a nun."],
        ['VACHON', 'I have been in Vice eleven years. In that time I have closed every card room in this city at least once. I think of it as a subscription.'],
        ['VACHON', 'The Queen pays me five points. That was a fair number for a boat. It is not a fair number for a boat, three rooms on shore, and a fighter at the Dome.'],
        ['REMY', "What's a fair number?"],
        ['VACHON', "Twenty-five. And it comes out of your end and Jamey's, not Mr. Royce's. He and I have discussed it. He was very understanding."]),
    { t: 'sayf', f: pickV(V.knows, endKey, 'ferry') },
    ride(5, 'Ride. Think about twenty-five points.'),
    { t: 'choice', key: 'a2deal', title: 'Twenty-five points', text: 'The car rocks past the oaks on the neutral ground. At the back, two men in windbreakers are reading the same newspaper.', opts: [
        { k: 'pay', label: 'Agree to it', sub: 'Twenty-five, out of your end. Buy time with money.' },
        { k: 'stall', label: 'Ask for a week', sub: 'Tell him the count is not yours to cut. Buy time with talk.' },
        { k: 'no', label: 'Tell him five', sub: 'The boat pays what the boat pays.' }] },
    { t: 'sayf', f: pickV(V.deal, () => S.flags.a2deal, 'stall') },
    { t: 'do', f: () => { if (S.flags.a2deal === 'pay') { const n = Math.min(2000, S.money | 0); S.money -= n; G.toast('The first of the twenty-five  -$' + n.toLocaleString('en-US'), 4); } } },
    say(['VACHON', "One more thing. You drink coffee with a detective. I would give that up. It's bad for the stomach."],
        ['VACHON', 'This is my stop. No, stay. Yours is the next one.']),
    ride(3, 'Stay on to the next stop.'),
    { t: 'until', txt: 'Get off at the next stop. Press the action button to ask for it.', f: () => !G.streetcarRide84 },
    { t: 'do', f: (m, A) => { m.ammo = ammo(); S.noHeat = true; [[-52, 14], [50, -12]].forEach((o, i) => A.P('w' + i, 'goon', { x: P.x + o[0], y: P.y + o[1] }, { wpn: 'fist', label: "DUDLEY'S MAN", group: 'plain', hostile: true, hp: 85 })); G.toast('Two men in windbreakers got off behind you.', 4); } },
    { t: 'kill', g: 'plain', txt: "Dudley's men want you to remember the conversation. Put them both down." },
    { t: 'do', f: m => { S.noHeat = false; G.setHeat(0); S.flags.a2fists = ammo() >= m.ammo; } },
    { t: 'sayf', f: pickV(V.stop, () => (S.flags.a2fists ? 'fists' : 'guns'), 'fists') },
    say(['GUS', "Dudley owns a camp, a boat and a beach house on a captain's pay. Everybody knows it. Knowing isn't worth a nickel. I need his handwriting on something."],
        ['REMY', 'He told me to quit drinking coffee with you.'],
        ['GUS', "Then he's worried. Come by Clotilde's. I'm buying. That still makes me a radical."],
        ['VO', 'One of the windbreakers had dropped a money clip. Eight hundred dollars. I decided it was a refund.'])
  ] },
{ id: 'm20', poster: 'bayou', title: 'Holes in the Bayou', blurb: 'Maw-Maw moved the cans. Twice.', start: 'bar', glyph: 'M', reward: 3000, time: 16.8,
  steps: [
    say(['VO', 'The Half Shell has one telephone, behind the bar, and it only ever rings for bad news. That afternoon it rang for me.'],
        ['MAWMAW', "City boy? It's me. There's a boat been up and down my bayou two days with two men in it who can't fish. Polo shirts. One of them had the rod upside down."],
        ['MAWMAW', "They're looking for your coffee cans. They won't find them. I moved them. Twice."],
        ['REMY', 'Where are they now?'],
        ['MAWMAW', "Somewhere I'd never forget. And I forgot. So you come out the Shell Road, and you bring that dog."],
        ['REMY', 'Why the dog?'],
        ['MAWMAW', "What'd you wrap that money in, cher?"],
        ['VO', "Butcher paper, from Clement's smokehouse. I'd had a roll of it, and at the time I thought it was funny. Gumbo had been trying to get into those cans since August."]),
    { t: 'until', at: () => G.gumbo || W.LOC.home,   /* the marker sits on the dog: the porch ring is 12 units from the home point, and standing in it never picked her up */ txt: "Walk up to Gumbo on the porch at home, three blocks down Chandler Street. She's coming along.", f: () => gumOn() },
    { t: 'do', f: (m, A) => { A.V('pick', 'pickup', 'home@', { tag: 'THE PICKUP', color: '#b9783a' }); const c = W.LOC.camp; A.P('maw', 'civ', { x: c.x - 40, y: c.y + 44 }, { look: A.look('MAWMAW'), st: 'idle', invuln: true, label: 'MAW-MAW' });
        m.cans = [[-170, -40], [130, -120], [60, 160]].map(o => { const q = free({ x: c.x + o[0], y: c.y + o[1] }); return { x: q.x, y: q.y, up: false, got: false }; });
        // Decoys: old crab-trap and raccoon-dig spots that smell just as interesting to Gumbo but hold no can,
        // so the search has real near-misses instead of a single clean detection radius.
        m.decoys = [[-60, 120], [220, 30], [-130, 170]].map(o => { const q = free({ x: c.x + o[0], y: c.y + o[1] }); return { x: q.x, y: q.y, spent: false }; }); } },
    { t: 'go', at: () => A2.bridge(), r: 130, txt: 'Put Gumbo in the pickup and take the Harbor Gate Bridge across the river.' },
    say(['VO', 'Gumbo rode with her head out the window the whole length of the bridge. Halfway over she sneezed, and bit the wind for it.'],
        ['VO', "Past Last Light the pavement quits. The Shell Road is the last road upriver, and Maw-Maw's camp is the last thing on it. After that it's only water that hasn't made up its mind to be land."]),
    { t: 'until', at: 'camp', txt: "Drive west through Chicory Bend and Last Light, then out the dirt Shell Road to Maw-Maw's camp on Bayou Lanterne. It is a dead end.", f: () => {
        if (!gumWith()) { G.R.objective = 'Go back for Gumbo. Maw-Maw asked for the dog, not for you.'; G.R.target = G.gumbo; return false; }
        if (far(P, W.LOC.camp) < 110 && P.car) G.R.objective = 'Park and get out. Maw-Maw is on the porch.'; return far(P, W.LOC.camp) < 110 && !P.car; } },
    say(['MAWMAW', "There she is. Hello, baby. No. Down. Lord, she's all elbows."],
        ['GUMBO', "*CLANG.* ...Oops! (That was the crab pot. She's wearing it.)"],
        ['MAWMAW', "Three cans. Somewhere between the cistern and the dock. And don't you sit in that orange chair. It ain't good for you."]),
    { t: 'until', at: m => m.cans.find(c => c.up && !c.got) || null, txt: 'Walk Gumbo around the camp.', f: m => {
        const g = G.gumbo, st = m.st, on = g && g.st === 'follow' && !g.inCar; let got = 0;
        for (const c of m.cans) { if (c.got) { got++; continue; } if (c.up) continue; const d = on ? far(g, c) : 1e9;
          if (d < 74) { c.up = true; G.say(g, 'Woof!', 2); G.toast('Gumbo is digging. Coffee can!', 3); G.pickups.push({ x: c.x, y: c.y, k: 'item', t: 0, col: '#f2c230', label: 'COFFEE CAN', on: () => { c.got = true; G.toast('A chicory can, heavier than coffee.', 2.5); } }); }
          else if (d < 200 && st.t - (st.w == null ? -9 : st.w) > 4) { st.w = st.t; G.say(g, 'Sniff. Sniff.', 1.6); } }
        // Decoys: same sniff cue, but a short dig that turns up nothing — false positives so the
        // nose-down cue alone doesn't guarantee a can, without adding a second UI element.
        for (const dcy of m.decoys || []) { if (dcy.spent) continue; const d = on ? far(g, dcy) : 1e9;
          if (d < 74) { dcy.spent = true; G.say(g, 'Huff.', 1.6); G.toast("Just an old crab trap. Nothing here.", 2.2); }
          else if (d < 200 && st.t - (dcy.w == null ? -9 : dcy.w) > 4) { dcy.w = st.t; G.say(g, 'Sniff. Sniff.', 1.6); } }
        G.R.objective = 'Walk Gumbo around the camp on foot. When her nose goes down you are close; when she barks, dig. Not every sniff is a can. (' + got + '/3 cans)'; return got === m.cans.length; } },
    { t: 'wait', s: 4, txt: "Last can's up. Something's coming up the bayou.", f: m => { if (!m.warned) { m.warned = true; G.toast('An outboard motor, close. Get ready.', 2.6); } } },
    { t: 'do', f: (m, A) => { const c = W.LOC.camp, n = S.flags.a2skim === 'deep' ? 4 : 3; [[250, -150, 'fist'], [286, -120, 'pistol'], [226, -110, 'fist'], [270, -180, 'fist']].slice(0, n).forEach((o, i) => { const q = free({ x: c.x + o[0], y: c.y + o[1] }); A.P('f' + i, 'goon', q, { wpn: o[2], label: 'POLO SHIRT', group: 'polo', hostile: true, hp: 65 }); }); } },
    say(['MAWMAW', "There's your fishermen. They found the landing. And they left the rods in the boat, so I guess we're done pretending."],
        ['REMY', 'Go inside, Maw-Maw.'],
        ['MAWMAW', "It's my yard. You go inside."]),
    { t: 'kill', g: 'polo', txt: "Run them off Maw-Maw's yard. Swap weapons to Sic 'Em and Gumbo will take one down for you." },
    say(['MAWMAW', 'Polo shirts. In a swamp. Their mamas would be ashamed.'],
        ['MAWMAW', "Them cans go back in the ground tonight, forty steps from the old holes. I'll draw you a map."],
        ['VO', 'She drew it on a paper plate. Then she served me supper on the plate. I ate around the bayou and tried to remember the rest.'],
        ['VO', "Those weren't policemen. They were what was left of Boucherie's forty, cleaned up and rented by the day. Somebody with a badge had told them where to fish."])
  ] },
{ id: 'm21', poster: 'fair', title: 'A Sure Thing', blurb: 'The auction is cash and carry.', start: 'pool', glyph: 'D', reward: 0, time: 13.4,
  steps: [
    { t: 'sayf', f: pickV(V.squeeze, () => S.flags.a2deal, 'stall') },
    say(['DIZZY', "And Houston cut our ten points to four. So I been thinking, and before you make that face, it's a sure thing."],
        ['DIZZY', "The Fair's bankruptcy auction. Day two is cash and carry. One table, one cashier, one rent-a-guard, and a steel box. Tookie's cousin sweeps the tent."],
        ['TOOKIE', "I wrote the speech down this time. It's in my... Jolene, which pocket?"],
        ['JOLENE', 'Left. I sewed it in.'],
        ['REMY', 'No.'],
        ['DIZZY', "You ain't even heard the part about the bullhorn."],
        ['JOLENE', "We got my mama's car. She don't need it till Mass. All you have to do is sit in it."],
        ['VO', 'Mr. Sil told me once that Jamey was my responsibility. Mr. Sil was gone. The responsibility had stayed.']),
    { t: 'do', f: (m, A) => { A.V('mama', 'compact', 'pool@', { tag: "MISS VERLIE'S CAR", color: '#c9b48a' });
        A.P('dizzy', 'civ', 'pool', { look: A.look('DIZZY'), st: 'follow', invuln: true, label: 'DIZZY' });
        A.P('tookie', 'civ', off('pool', 22, 6), { look: A.look('TOOKIE'), st: 'follow', invuln: true, label: 'TOOKIE' });
        A.P('jolene', 'civ', off('pool', -22, 6), { look: A.look('JOLENE'), st: 'follow', invuln: true, label: 'JOLENE' }); } },
    { t: 'go', at: () => A2.fair('road'), r: 80, veh: 'mama', keep: ['mama'], withP: 'dizzy', stop: true, txt: "Drive the crew to the World's Fair grounds. Stop on the street by the Ferris wheel, outside the auction tent." },
    { t: 'do', f: m => { const t = A2.fair('tent'); drop(m.p.dizzy, off(t, 0, 0)); drop(m.p.tookie, off(t, 24, 10)); drop(m.p.jolene, off(t, -24, 10)); } },
    { t: 'wait', s: 11, park: () => A2.fair('road'), r: 80, veh: 'mama', keep: ['mama'], txt: 'Stay in the car. All you have to do is sit in it.', f: m => { const t = m.st.t;
        if (!m.w1 && t > 3) { m.w1 = true; G.toast('Through a bullhorn that used to belong to the Fair: "NOBODY MOVE. This is a... Jolene?"', 4); }
        if (!m.w2 && t > 7.5) { m.w2 = true; G.util.sfx('bell'); G.util.sfx('glass'); G.toast('The alarm.'); } } },
    say(['DIZZY', "It's the wrong tent! They moved the cashier! Tookie did the whole speech to a man selling paddle boats!"],
        ['REMY', "Where's Jolene?"],
        ['DIZZY', "She went for the box! Tookie went the other way! I don't know which way I went, I'm right here!"]),
    { t: 'do', f: m => { drop(m.p.jolene, () => A2.fair('wheel')); drop(m.p.tookie, () => A2.fair('wall')); m.p.dizzy.st = 'follow'; G.setHeat(2.2); S.maxCops = 2; m.got = {}; } },
    timed({ t: 'until', keep: ['mama'], failTime: 'The patrol cars sealed the Fair gates with half your crew inside.', at: m => (!m.got.jolene ? m.p.jolene : !m.got.tookie ? m.p.tookie : m.v.mama), txt: 'Collect your crew.', f: m => {
        for (const n of ['jolene', 'tookie']) { const p = m.p[n]; if (!m.got[n] && far(P, p) < 80) { m.got[n] = true; p.st = 'follow';
          G.toast(n === 'jolene' ? 'Jolene: "I got the box! It was the only box!"' : 'Tookie: "I dropped the speech. It had my name on it."', 4); } }
        const all = m.got.jolene && m.got.tookie, seated = all && P.car === m.v.mama && m.p.jolene.inCar && m.p.tookie.inCar && m.p.dizzy.inCar;
        G.R.objective = !m.got.jolene ? 'Jolene ran for the Ferris wheel. Go and get her, on foot or in the car.' : !m.got.tookie ? 'Tookie ran the wrong way, to the far end by the Marvel Wall. Go and get him.' : "Everybody into Miss Verlie's car. Pull up beside them and stop.";
        return !!seated; } }, .62, 55, [() => A2.fair('road'), () => A2.fair('wall')], [() => A2.fair('wall'), () => A2.fair('road')]),
    { t: 'do', f: () => { G.setHeat(3.2); S.maxCops = 3; G.toast('Jolene has a steel box on her lap. Nobody has opened it.', 4); } },
    { t: 'go', at: 'fair@', r: 80, veh: 'mama', keep: ['mama'], txt: 'Three fleurs. Get the car out to the Fair gate on Front Levee Street.' },
    { t: 'lose', keep: ['mama'], txt: 'Lose the police before anybody opens that box.' },
    afoot(null, 'Pull over somewhere quiet and get everybody out of the car.'),
    say(['DIZZY', 'Open it. Open it, open it.'],
        ['JOLENE', "It's... spoons."],
        ['TOOKIE', "World's Fair commemorative teaspoons. Four hundred and six. There's a little pelican on the handle."],
        ['DIZZY', "That's the wrong box!"],
        ['JOLENE', 'The cash went to the bank at noon, Jamey. In a truck. With a sign on it. We watched it go by.'],
        ['VO', 'Four of us, a borrowed car, an alarm, and four hundred and six teaspoons. I have been in worse spots. I have never been in a dumber one.']),
    { t: 'do', f: () => { G.toast('Your end: 406 commemorative teaspoons.', 5); } },
    say(['VO', 'We went back to the Cue & Brew to think. For about an hour nobody was looking for us. Jamey said that was a good sign. Jamey had been wrong since noon.'])
  ] },
{ id: 'm22', poster: 'heat', title: 'Last Boat to the Point', blurb: 'Beige sedan, four occupants.', start: 'pool', glyph: 'J', reward: 1000, time: 16.2,
  steps: [
    say(['JOLENE', "Every radio in the parish just said beige Cormorant, four occupants. That's my mama's car, Dalton. She's got a rosary on the mirror."],
        ['DIZZY', "The Iron Works on the Point. Peter's got a key. We get across the river, we're fine."],
        ['REMY', "The ferry won't board a car the police want that bad. We get it under three fleurs first. Then we make the last boat."],
        ['TOOKIE', 'What about the bridge?'],
        ['REMY', "They'll have the bridge."],
        ['TOOKIE', '...Can I leave the spoons?'],
        ['REMY', 'The spoons stay in the car.']),
    { t: 'do', f: (m, A) => { A.V('mama', 'compact', 'pool@', { tag: "MISS VERLIE'S CAR", color: '#c9b48a' });
        A.P('dizzy', 'civ', 'pool', { look: A.look('DIZZY'), st: 'follow', invuln: true, label: 'DIZZY' });
        A.P('tookie', 'civ', off('pool', 22, 6), { look: A.look('TOOKIE'), st: 'follow', invuln: true, label: 'TOOKIE' });
        A.P('jolene', 'civ', off('pool', -22, 6), { look: A.look('JOLENE'), st: 'follow', invuln: true, label: 'JOLENE' }); ferryWatch(m); } },
    { t: 'enter', v: 'mama', txt: "Get in Miss Verlie's car." },
    { t: 'do', f: (m, A) => { G.setHeat(4.2); S.maxCops = 4; const s = G.randomRoadNear(8, 12, false); if (s) { const v = A.V('vice', 'sedan', { x: s.x, y: s.y }, { color: '#2f4a3a', tag: 'THE GREEN SEDAN', ai: 'chase', a: s.dir * Math.PI / 2 }); v.driver = true; } G.toast('Four fleurs. And the green sedan is back.', 4); } },
    { t: 'until', keep: ['mama'], txt: 'Four fleurs. The ferry will not board you at three or more. Break their line of sight until the meter drops, or pay Earl a hundred dollars never to have seen you.', f: m => {
        if (P.car !== m.v.mama) { G.R.objective = "Get back in Miss Verlie's car."; G.R.target = m.v.mama; return false; }
        return m.st.t > 2 && G.heatLevel() < 3; } },
    { t: 'do', f: m => { m.fx = null; G.toast('Under three. The Crown Street ferry will take you now.', 4); } },
    timed(ferry(0, 'W', { veh: 'mama', withP: 'dizzy', keep: ['mama'], failTime: 'The last boat left without you.', miss: 'You crossed without the crew. Go back for them.', txt: 'Make the last Crown Street ferry to Couronne Point. Roll onto the landing slowly. If the heat climbs back to three, the deckhand waves you off.' }), .62, 40, ['fence', 'ferryE']),
    { t: 'go', at: 'wbdock@', r: 70, veh: 'mama', keep: ['mama'], stop: true, txt: 'Drive to Belle Rive Iron Works on the Point and kill the lights.' },
    { t: 'lose', keep: ['mama'], txt: 'Sit tight until every fleur is gone.' },
    afoot('wbdock', 'Get out and go to the door of the Iron Works.'),
    say(['DEACON', 'Four people got out of a car with a rosary on the mirror, carrying a box of spoons. I have played funerals with more dignity.'],
        ['DIZZY', 'It was a sure thing, Peter.'],
        ['DEACON', 'It was. You were sure, and it was a thing. Sit down, all of you. Dalton and me got a car to put right before Mass.'],
        ['VO', 'Jamey paid me a thousand dollars out of his own pocket that night. It had never happened before, and he made sure I knew it.'])
  ] },
{ id: 'm23', poster: 'dawn', title: "Seven O'Clock Mass", blurb: 'Put it back like it never left.', start: 'wbdock', glyph: 'B', reward: 1500, time: 4.8,
  payout(m) {
    const v = m.v.mama, pay = Math.floor(this.reward * v.hp / v.spec.hp);
    if (pay < this.reward) G.toast('New dents -$' + (this.reward - pay), 4);
    return pay;
  },
  steps: [
    say(['DEACON', 'I am going to say each thing one time, because it is ten to five, and Miss Verlie leaves for seven o\'clock Mass at twenty till.'],
        ['DEACON', 'Her car has a hole in the trunk lid, a police description, and a pistol under the seat that Jamey says he never fired. It goes back in her driveway looking like it spent the night there.'],
        ['DEACON', "One. The bridge. You stop in the middle, and what don't belong in that car goes in the river. Not the spoons."],
        ['REMY', 'Why not the spoons?'],
        ['DEACON', 'A man caught with four hundred spoons is a fool. A man seen throwing four hundred spoons off a bridge is a suspect. Two, the pawn shop. Three, Earl. Go.']),
    { t: 'do', f: (m, A) => { const v = A.V('mama', 'compact', 'wbdock@', { tag: "MISS VERLIE'S CAR", color: '#c9b48a' }); v.hp = Math.round(v.spec.hp * .62); A.P('deacon', 'civ', 'wbdock', { look: A.look('DEACON'), st: 'follow', invuln: true, label: 'DEACON' }); } },
    { t: 'enter', v: 'mama', txt: "Get in Miss Verlie's car. Deacon rides with you." },
    { t: 'go', at: () => A2.bridge(), r: 80, veh: 'mama', keep: ['mama'], withP: 'deacon', stop: true, clean: true, txt: 'ONE. Drive onto the Harbor Gate Bridge and stop at the middle of the span.' },
    { t: 'wait', s: 4, park: () => A2.bridge(), r: 80, keep: ['mama'], txt: 'Hold still.', f: m => { if (!m.w1 && m.st.t > .6) { m.w1 = true; G.util.sfx('pickup'); G.toast('A pistol, a bullhorn, and a cash box that never had cash in it. The river took all three without comment.', 4); } } },
    { t: 'do', f: (m, A) => { const s = G.randomRoadNear(8, 12, false) || { x: P.x, y: P.y + 500, dir: 0 }; const v = A.V('vice', 'sedan', { x: s.x, y: s.y }, { color: '#2f4a3a', tag: 'THE GREEN SEDAN', ai: 'chase', a: s.dir * Math.PI / 2 }); v.driver = true; G.toast('Headlights at the foot of the bridge. The green sedan.', 4); } },
    { t: 'shake', v: 'vice', dist: 600, hold: 3.5, keep: ['mama'], clean: true, txt: 'The green sedan was waiting at the foot of the bridge. Shake it before you lead it to Earl, and do it without one fleur of police heat.' },
    say(['DEACON', "That's twice that car has found you. Somebody is telling it where to look."]),
    timed({ t: 'go', at: 'pawn2@', r: 70, veh: 'mama', keep: ['mama'], withP: 'deacon', stop: true, clean: true, failTime: 'The sun came up on a car with a hole in it.', txt: 'TWO. Cross to the East Bank and get to Bayou Pawn & Tackle in Press End while it is still dark. No police heat.' }, .50, 20, [() => A2.bridge(), 'pawn2']),
    say(['VO', 'Bayou Pawn offered me a nickel a spoon. Then the man looked in the box and took the offer back. He said he had a garage full of the Fair already.'],
        ['DEACON', "Then they ride with you. My grandmother used to say: the thing you can't sell is the thing you're meant to keep."]),
    { t: 'go', at: 'paint2@', r: 60, veh: 'mama', keep: ['mama'], withP: 'deacon', stop: true, clean: true, txt: "THREE. Take the car to Earl's Paint & Body, round the corner." },
    say(['EARL', "Deacon. I don't see a hole, I don't smell a river, and it's forty dollars."],
        ['DEACON', 'Same color, Earl. Exactly the same.'],
        ['EARL', "That ain't beige. That's Desert Fawn, eighty-two. I got eleven beiges and that ain't one of them. I'll mix it."],
        ['EARL', 'Twenty years, and nobody ever paid me to make a car look like nothing happened to it.']),
    { t: 'wait', s: 6, park: 'paint2@', r: 60, keep: ['mama'], txt: 'Earl is mixing Desert Fawn.', f: m => { if (!m.w2 && m.st.t > 4.5) { m.w2 = true; const v = m.v.mama; v.hp = v.spec.hp; v.color = '#c9b48a'; G.util.sting('unlock'); G.toast('Earl: "There. That\'s a car nothing ever happened to."', 3.5); } } },
    timed({ t: 'go', at: 'apts@', r: 60, veh: 'mama', keep: ['mama'], withP: 'deacon', stop: true, clean: true, failTime: 'Miss Verlie came out for Mass and her driveway was empty.', txt: "Put the car back in Miss Verlie's driveway behind the Rosier Arms before she leaves for seven o'clock Mass. No police heat. No new dents." }, .44, 18, ['paint2', 'apts']),
    { ...afoot(null, 'Leave the keys under the mat and step away from the car.'), keep: ['mama'] },
    say(['VO', 'Miss Verlie came out at twenty till seven with her hat on. She looked at the car for a long time. Then she said it had never been that clean, and asked me what I wanted.'],
        ['DEACON', "One more thing, and this one I'll say twice. Mr. Royce sent word he ain't angry about the auction. He laughed."],
        ['DEACON', "A man that rich who ain't angry has already decided something."])
  ] },
/* ================= CHAPTER EIGHT : SPOONS ================= */
{ id: 'm24', poster: 'pool', title: 'Follow the Linen', blurb: 'A client who hides the ending.', start: 'clotilde', glyph: 'C', reward: 2500, time: 11.2, chapter: card('OCTOBER 1985', 'Chapter Eight', 'Spoons', 'pool'),
  steps: [
    say(['CELESTE', "Dalton. Sit down before you hear this. Solomon's been at the Hotel Castelar three nights running, in Royce's suite, with the count sheets."],
        ['CELESTE', "He comes home and he doesn't hum. Solomon hums when he's honest. I always said I would know if he ever turned. I think I know."],
        ['CELESTE', "And there's a man at the end of the Queen's bar every night who drinks club soda and counts the exits."],
        ['COLE', 'Eleven. Two of them are windows. Hello, driver.'],
        ['COLE', 'Mr. Royce has retained me for the last Saturday of the month. His own boat, his own count. He is insured in Houston, and he has partners in St. Louis who are owed a share of a number he would like to be zero.'],
        ['COLE', 'He asked me to bring three local men nobody would look for afterward. He named you first. He has also arranged for the split to be interrupted.'],
        ['REMY', 'Why tell me?'],
        ['COLE', 'Because I was not told. I found out. A client who hides the ending from me has written me into it.'],
        ['COLE', 'Do not take my word. Every Friday a linen truck leaves his boat with two men in it who have never folded a sheet. Follow it. Then decide.']),
    { t: 'do', f: (m, A) => { A.V('ride', 'sedan', 'clotilde@', { tag: 'YOUR RIDE', color: '#565b66' });
        const R = A2.route([/* starts at Garrison, not St. Odile: from St. Odile the truck drove straight past the kerb at Clotilde's and the tail was blown in its first two seconds (play-test) */ ['Garrison Street', 'Packet Street'], ['Garrison Street', 'Vespers Street'], ['Sidemen Street', 'Vespers Street'], ['Sidemen Street', 'Regent Street'], ['Marigold Street', 'Regent Street'], ['Marigold Street', 'Packet Street'], ['Mandolin Street', 'Packet Street'], ['Mandolin Street', 'Front Levee Street'], ['Gin Street', 'Front Levee Street']], { speed: 108, polite: true });
        m.linenAt = R.pts[0]; A.V('linen', 'truck', R.pts[0], { tag: 'LINEN TRUCK', color: '#e9e4d6', route: R, a: 0 }); } },
    { t: 'go', at: m => m.linenAt, r: 230, keep: ['linen'], txt: 'Take the car outside and drive east on Packet Street. The linen truck is loading at the corner of Garrison Street, downriver past the Queen. Stop short of it, then hang back.' },
    { t: 'do', f: m => { m.v.linen.ai = 'route'; m.v.linen.driver = true; } },
    { t: 'tail', v: 'linen', keep: ['linen'], near: 92, far: 470, txt: 'Follow the linen truck. Not too close, not too far.' },
    say(['VO', "It didn't stop at a laundry. It stopped at Dufrene Sausage Company, where nobody had made a sausage since Ash Wednesday. Two men came out for the envelope like it was payday. It was."],
        ['VO', "Royce wasn't only paying a captain. He was renting what was left of Boucherie's forty men by the week. And the last Saturday of the month was a week away."]),
    { t: 'do', f: (m, A) => { const p = W.LOC.boucherie; [[-34, 12, 'fist'], [36, 10, 'pistol']].forEach((o, i) => A.P('s' + i, 'goon', { x: p.x + o[0], y: p.y + o[1] }, { wpn: o[2], guard: 85, label: "DUFRENE'S MAN", group: 'saus', hp: 70 })); } },
    { t: 'collect', txt: "The linen man tore the paper band off the money and dropped it on the step. Get it. Two sausage men are standing over it: fight them, or grab it and run.", items: [{ at: 'boucherie', label: 'PAPER BAND', line: 'A band off a stack of twenties. An amount, a date, and one initial.' }] },
    { t: 'do', f: (m, A) => { const s = G.randomRoadNear(7, 10, false) || { x: P.x + 300, y: P.y, dir: 0 }; const v = A.V('bc', 'sedan', { x: s.x, y: s.y }, { color: '#4a1f1f', tag: "DUFRENE'S MEN", ai: 'chase', a: s.dir * Math.PI / 2 }); v.driver = true; G.toast('A brown sedan is pulling out of the smokehouse yard.', 4); } },
    { t: 'shake', v: 'bc', dist: 600, hold: 3.5, txt: 'Get back to your car and lose the brown sedan.' },
    say(['VO', 'The band had the amount on it, and the letter V, in very good handwriting. He initialed his own envelopes. I put it in my shoe.']),
    afoot('clotilde', "Go back to Clotilde's and walk in. Steve is on his second club soda."),
    say(['COLE', "So. I walk out with four bags. You drive. At the split, the Captain's people and the sausage men arrive together. The bags go back to Houston, and three local men are found with a very clear story."],
        ['REMY', 'And you?'],
        ['COLE', 'I am paid in advance. I had assumed that meant I was trusted. It means I am expected.'],
        ['REMY', 'Then we do the job. Exactly the way he bought it. You carry four bags, I drive, and they come for us at the split.'],
        ['COLE', 'You have left something out.'],
        ['REMY', 'Yes.'],
        ['COLE', 'Good. Do not tell me what. I will be more convincing.'],
        ['CLO', "I didn't hear any of that. And I want it known I didn't hear it over a full pot of fresh coffee that nobody's paid for."]),
    { t: 'choice', key: 'a2jamey', title: 'Jamey', text: 'He will be in the car on Saturday. He has never kept a secret longer than a red light.', opts: [
        { k: 'tell', label: 'Tell Jamey everything', sub: 'He is your partner. He will do his very best to act surprised.' },
        { k: 'dark', label: 'Tell Jamey nothing', sub: 'What he does not know, he cannot say at the top of his voice.' }] },
    { t: 'sayf', f: pickV(V.told, () => S.flags.a2jamey, 'dark') },
    say(['VO', "Then I made one telephone call, to an icehouse in Last Light, and asked a man if he would bring a shrimp boat upriver on a dark Saturday without asking what he was hauling. He said that wasn't a favor. That was just shrimping."])
  ] },
/* ================= CHAPTER NINE : NINETY SECONDS (one job, told twice) ================= */
{ id: 'm25', poster: 'heat', title: "The Driver's Story", blurb: 'What everybody saw.', start: 'icehouse', glyph: 'C', reward: 0, time: 21.3, chapter: card('THE LAST SATURDAY IN OCTOBER \u00b7 9:20 P.M.', 'Chapter Nine', 'Ninety Seconds', 'heat'),
  steps: [
    say(['VO', "This is the version I told afterward, to anybody who asked. It has the advantage of being true. It just isn't all of it."],
        ['COLE', 'Four bags. Deacon and I carry. Jamey watches the gangway. The driver does not leave the car.'],
        ['DIZZY', "It's a costume ball. I'm a pirate. Peter, what are you?"],
        ['DEACON', 'A trombone player.'],
        ['DIZZY', "That ain't a costume."],
        ['DEACON', "It's been one for thirty years."],
        ['COLE', 'I am dressed as a man nobody remembers. Drive.']),
    { t: 'do', f: (m, A) => { A.V('get', 'gt', 'icehouse@', { tag: 'GETAWAY CAR', color: '#f4f4f0' }); if (S.wpn.pistol < 30) S.wpn.pistol = 30;
        A.P('cole', 'civ', 'icehouse', { look: A.look('COLE'), st: 'follow', invuln: true, label: 'STEVE' });
        A.P('deacon', 'civ', off('icehouse', 22, 6), { look: A.look('DEACON'), st: 'follow', invuln: true, label: 'DEACON' });
        A.P('dizzy', 'civ', off('icehouse', -22, 6), { look: A.look('DIZZY'), st: 'follow', invuln: true, label: 'DIZZY' }); } },
    { t: 'enter', v: 'get', txt: 'Get in the white getaway car.' },
    { t: 'go', at: kerb(() => A2.queen(0)), r: 90, veh: 'get', keep: ['get'], withP: 'cole', stop: true, txt: 'Drive the crew to the Evangeline Queen. Stop on Packet Street by the levee and leave the engine running.' },
    { t: 'do', f: m => { const q = A2.queen(0); drop(m.p.cole, off(q, 0, 0)); drop(m.p.deacon, off(q, 22, 8)); drop(m.p.dizzy, off(q, -22, 8)); } },
    { t: 'wait', s: 4, park: kerb(() => A2.queen(0)), r: 90, veh: 'get', keep: ['get'], txt: 'Stay in the car.' },
    card('9:41 P.M.', 'Ninety Seconds', 'I sat in the car. Ask anybody.', 'heat'),
    { t: 'do', f: m => { for (const n of ['cole', 'deacon', 'dizzy']) { const p = m.p[n]; p.x = P.x + 30; p.y = P.y + 20; p.st = 'follow'; } G.util.sfx('bell'); } },
    say(['VO', 'Ninety seconds. I counted them. Then the gangway lights came on and three men walked out carrying four bags, not hurrying, the way Steve had taught them in one afternoon.'],
        ['DIZZY', "These are heavy. Dalton, money's heavy! Nobody ever tells you that."],
        ['COLE', 'The bridge. Not the ferry. A ferry has one way off.']),
    { t: 'do', f: () => { G.setHeat(3.2); S.maxCops = 3; } },
    { t: 'go', at: () => A2.bridge(), r: 120, veh: 'get', keep: ['get'], withP: 'cole', txt: 'Get everybody back in the car and take the Harbor Gate Bridge to the Point.' },
    { t: 'lose', keep: ['get'], txt: 'Nobody splits money with police watching. Lose every fleur on the Crossbank.' },
    { t: 'go', at: 'wbdock@', r: 70, veh: 'get', keep: ['get'], stop: true, txt: 'Drive to the split at Belle Rive Iron Works.' },
    say(['COLE', 'Engine off. Bags on the hood. We count once, we split once, and nobody says a number out loud.'],
        ['VACHON', "Evening. Vice. I would tell you nobody move, but honestly, I'd rather somebody did."]),
    { t: 'do', f: (m, A) => { S.noHeat = true; S.wpn.pistol = Math.max(S.wpn.pistol, 30); if (S.cur === 'fist') S.cur = 'pistol'; P.hp = Math.max(P.hp, 80); const p = W.LOC.wbdock;
        A.P('vachon', 'civ', { x: p.x - 150, y: p.y - 96 }, { look: look(A, 'VACHON'), st: 'idle', invuln: true, label: 'CAPT. DUDLEY' });
        [[-96, -40, 'pistol', "DUFRENE'S MAN"], [-70, 60, 'shotgun', "DUFRENE'S MAN"], [-120, 20, 'pistol', "DUFRENE'S MAN"], [-140, -70, 'pistol', 'VICE'], [-104, 96, 'pistol', 'VICE']].forEach((o, i) => A.P('a' + i, 'goon', { x: p.x + o[0], y: p.y + o[1] }, { wpn: o[2], label: o[3], group: 'amb', hostile: true, hp: 70 })); } },
    { t: 'kill', g: 'amb', txt: 'It is an ambush. Get out and fight your way clear of the Iron Works.' },
    { t: 'do', f: m => { S.noHeat = false; G.setHeat(0); gone(m, 'vachon'); G.util.sfx('horn'); } },
    { t: 'sayf', f: pickV(V.split, () => S.flags.a2jamey, 'dark') },
    say(['DEACON', "Dalton. I been shot. It's the left arm. I hold with the left and I slide with the right, so I can still play. I just can't carry."],
        ['VO', "Dudley drove off with four bags while his people kept our heads down. Everybody saw it. Then there were sirens, a lot of them, coming over the bridge from the wrong direction to be his."],
        ['COLE', 'You are very calm, driver.'],
        ['REMY', "I'm a cab driver's boy. We get stiffed all the time."]),
    timed({ t: 'go', at: 'hospital@', r: 70, veh: 'get', keep: ['get'], withP: 'deacon', stop: true, failTime: 'Deacon lost too much blood on the way.', txt: 'Get Deacon to Providence General. He is bleeding on a white interior.' }, .50, 25, ['wbdock', 'hospital']),
    say(['VO', "That's the driver's story, and every word of it will stand up. Now back up six hours, and I'll tell you what the dog saw."])
  ] },
{ id: 'm26', poster: 'trombone', title: 'What the Dog Saw', blurb: 'The same Saturday, six hours earlier.', start: 'cab', glyph: 'G', reward: 12000, time: 16.2, chapter: card('THE SAME SATURDAY \u00b7 4:10 P.M.', 'Chapter Nine', 'Six Hours Earlier', 'trombone'),
  steps: [
    say(['PROF', 'You have spoken to Celeste. Good. It was necessary that she believe it. She cannot sing a lie. I have heard her try.'],
        ['PROF', 'For three nights I have let Mr. Royce teach me how to rob myself. He is a patient teacher. He believes I am his.'],
        ['PROF', 'I seal the count bags at six. No one opens a sealed bag but the man who sealed it. That is the entire religion of a count room, and tonight our friend from Chicago will carry out four of mine in perfect good faith.'],
        ['REMY', 'Sealed with what in them?'],
        ['PROF', 'I weighed it. One hundred and eighteen thousand dollars in mixed bills comes within an ounce of four hundred and six commemorative teaspoons. It is the most beautiful number anyone has ever handed me.'],
        ['REMY', "Steve doesn't know."],
        ['PROF', 'He has been paid by Houston, in advance and in full. What he does not carry cannot weigh on him. The money leaves by the stern, in ice chests marked shrimp. Go and fetch them. And bring the dog. I am told there is a watchman.']),
    { t: 'until', at: () => G.gumbo || W.LOC.home,   /* the marker sits on the dog: the porch ring is 12 units from the home point, and standing in it never picked her up */ txt: 'Walk up to Gumbo on the porch at home, one block down Chandler Street. Tonight she works.', f: () => gumOn() },
    { t: 'do', f: (m, A) => { A.V('ride', 'sedan', 'home@', { tag: 'YOUR RIDE', color: '#565b66' }); ferryWatch(m); } },
    ferry(1, 'W', { gumbo: true, miss: 'You crossed without Gumbo. Go back for her.', txt: 'Take Gumbo across on the Victory Avenue ferry, at the foot of the avenue past the wharf. On foot or in the car.' }),
    { t: 'until', at: () => A2.sign('SALETTE PACKING'), txt: 'Find Ti-Boy at the Salette Packing shed on the Last Light docks. Walk up to the door.', f: () => { if (!gumWith()) { G.R.objective = 'Go back for Gumbo.'; G.R.target = G.gumbo; return false; } return !P.car && far(P, A2.sign('SALETTE PACKING')) < 70; } },
    say(['TIBOY', "The Tante Rose is iced and fueled. I'll have her under the Queen's stern at eight with the lights off. Maw-Maw's coming. She says somebody got to hold the flashlight and it ain't going to be a man."],
        ['TIBOY', "The chests are in my truck. Take it. And you go back by the ferry, cher, I don't care if I ain't in it. That truck never been on that bridge and it ain't starting tonight."],
        ['GUMBO', '*SPLASH.* ...Oops! (That was the bait well. She is fine. The bait is not.)']),
    { t: 'do', f: (m, A) => { const tp = clearKerb(kerb(() => A2.sign('SALETTE PACKING'))(m)); A.V('truck', 'xcab', tp, { tag: "TI-BOY'S TRUCK", color: '#3f6fb5' }); m.fx = null;
        // Gumbo was only guaranteed to be within gumWith() range of the player on foot;
        // without this she can be left standing wherever that was while the truck drives
        // off, so the return ferry's (!o.gumbo || gumWith()) check can never pass again.
        if (!gumWith()) gumFetch(off(tp, -18, 10)); } },
    ferry(1, 'E', { veh: 'truck', keep: ['truck'], gumbo: true, miss: 'You crossed without the truck and the dog. Go back.', txt: "Drive Ti-Boy's truck and the four empty ice chests back onto the Chicory Bend ferry. Gumbo rides shotgun." }),
    { t: 'go', at: kerb(() => A2.queen(0)), r: 90, veh: 'truck', keep: ['truck'], stop: true, clean: true, txt: 'Take the ice chests to the Evangeline Queen. Stop on Packet Street by the levee. No police heat.' },
    say(['VO', 'I left four empty ice chests by the kitchen door, where the Professor could find them. Then I waited for dark, which in October takes its time.']),
    card('8:15 P.M.', 'The Stern', 'one watchman, one dog', 'river'),
    { t: 'do', f: (m, A) => { cut(m, () => A2.queen(0), 20.3); towed(m, 'truck'); towed(m, 'ride'); gumFetch(off(() => A2.queen(0), 18, 8)); const q = A2.queen(7); m.ammo = ammo();
        A.P('watch', 'goon', { x: q.x, y: q.y }, { wpn: 'pistol', guard: 110, label: 'WATCHMAN', group: 'watch', hp: 70 }); } },
    { t: 'until', at: () => alive('watch')[0] || null, txt: "STAY QUIET: any gunshot brings the whole police detail down on you \u2014 hands or Sic 'Em only. Walk east along the levee to the Queen's stern. The watchman is Royce's.", f: m => {
        if (ammo() < m.ammo) { blow('The police detail at the gangway heard the shot.'); return false; } return !alive('watch').length; } },
    { t: 'collect', txt: 'Four ice chests marked SHRIMP are stacked by the stern door. Carry them out.', items: [
        { at: off(() => A2.queen(7), -30, -18), label: 'SHRIMP', line: 'Twenty-nine thousand five hundred, on ice.' },
        { at: off(() => A2.queen(7), 30, -18), label: 'SHRIMP', line: 'The Professor packed it in tens and twenties. It rattles less.' },
        { at: off(() => A2.queen(7), -30, 22), label: 'SHRIMP', line: 'Gumbo has decided this one is hers.' },
        { at: off(() => A2.queen(7), 30, 22), label: 'SHRIMP', line: 'Four chests. A hundred and eighteen thousand dollars.' }] },
    { t: 'go', at: () => A2.queen(12), r: 40, txt: 'Carry them down the levee to the dark boat below the stern.' },
    say(['TIBOY', 'Heaviest shrimp I ever hauled.'],
        ['MAWMAW', 'Quit talking and stack. Dalton, your dog is in my boat.'],
        ['REMY', 'She thinks she bought the ticket.'],
        ['VO', 'A hundred and eighteen thousand dollars went down the river at four knots with a grandmother sitting on it. I have never felt so safe about money in my life.']),
    card('9:41 P.M.', 'The Ninety Seconds', 'I sat in the car. Mostly.', 'heat'),
    { t: 'do', f: (m, A) => { const q = A2.queen(0), c = { x: q.cx, y: q.cy }; A.V('get', 'gt', c, { tag: 'GETAWAY CAR', color: '#f4f4f0' }); cut(m, { x: c.x + 34, y: c.y + 26 }, 21.7);
        const g = G.gumbo; if (g) { if (G.cancelGumboSic) G.cancelGumboSic(); g.st = 'idle'; g.inCar = false; g.x = c.x - 30; g.y = c.y + 26; }
        m.called = false; m.phone = A2.phone(); G.pickups.push({ x: m.phone.x, y: m.phone.y, k: 'item', t: 0, col: '#6fe0d0', label: 'PAY PHONE', on: () => { m.called = true; G.util.sting('unlock'); G.toast('One dime. One call. Now get back to the car.', 3); } }); } },
    { t: 'until', time: 45, failTime: 'The gangway lights came on, and the driver was not in the car.', keep: ['get'], at: m => m.phone, txt: 'Ninety seconds: forty-five out, forty-five back. Run east along the levee to the pay phone and make one call.', f: m => m.called },
    say(['GUS', 'Who is this?'],
        ['REMY', "You told me once I'd want one cop in this city who owed me a cup of coffee. Belle Rive Iron Works, eleven o'clock. Bring more than a notebook."],
        ['GUS', "Dalton. If this is what I think it is, don't be standing there when I arrive."],
        ['REMY', "I'll be standing right there. That's how you'll know it's real."]),
    { t: 'until', time: 45, failTime: 'The gangway lights came on, and the driver was not in the car.', keep: ['get'], at: m => m.v.get, txt: 'Forty-five seconds. Get back behind the wheel before the gangway lights come on.', f: m => P.car === m.v.get },
    say(['VO', 'Then the gangway lights came on, and Steve walked out with the finest stainless steel the Fair ever stamped. I had been in that car the whole time. Ask anybody.'],
        ['VO', 'At midnight Mr. Royce opened four bags in a suite at the Hotel Castelar, in front of a gentleman from St. Louis. The Professor was in the room. He says the gentleman picked up one spoon, read the handle, and put it in his breast pocket like a pen.']),
    { t: 'do', f: () => { const g = G.gumbo; if (g && g.st !== 'follow') { g.st = 'follow'; g.inCar = false; } } }
  ] },
/* ================= CHAPTER TEN : ALL SAINTS ================= */
{ id: 'm27', poster: 'river', title: 'The Arithmetic', blurb: 'This time, go in.', start: 'hospital', glyph: 'C', reward: 5000, time: 5.3, chapter: card('THREE NIGHTS LATER \u00b7 BEFORE SUNUP', 'Chapter Ten', 'All Saints', 'river'),
  steps: [
    say(['DEACON', "They asked me did I want the gown open in the back, or open in the back. I said that ain't a choice. That's a philosophy."],
        ['DIZZY', 'Dalton! Come to the window. Look down there. White Palomino GT, T-tops, eleven miles on it. I paid cash!'],
        ['REMY', 'I said wait a month.'],
        ['DIZZY', 'I waited till the dealership opened!']),
    { t: 'sayf', f: pickV(V.after, () => S.flags.a2jamey, 'dark') },
    say(['CELESTE', "Dalton. Solomon went to the Queen at midnight to close the books, and he hasn't come home. Royce sent the crew away. The deckhand says the boiler deck smells like kerosene."],
        ['CELESTE', "A boat's insured for fire the same as for robbery. And the only man who knows what was really in those bags is locked in the count room."],
        ['CELESTE', 'Last year I told you not to go in. This time, go in.']),
    { t: 'do', f: (m, A) => { A.V('pal', 'pony', 'hospital@', { tag: "JAMEY'S NEW PALOMINO", color: '#f2efe6' }); A.P('dizzy', 'civ', 'hospital', { look: A.look('DIZZY'), st: 'follow', invuln: true, label: 'DIZZY' }); } },
    timed({ t: 'go', at: kerb(() => A2.queen(0)), r: 110, veh: 'pal', keep: ['pal'], failTime: 'The Queen went up with the Professor still in the count room.', txt: "Take Jamey's new Palomino and race to the Evangeline Queen before Royce's men light her." }, .42, 12, ['hospital', () => A2.queen(0)]),
    { t: 'do', f: (m, A) => { S.noHeat = true; S.wpn.shotgun = S.flags.m27Ammo ? Math.max(S.wpn.shotgun, 8) : S.wpn.shotgun + 8;
        S.flags.m27Ammo = true; S.wpn.pistol = Math.max(S.wpn.pistol, 30); S.cur = 'shotgun'; P.hp = Math.max(P.hp, 105); const q = A2.queen(0);
        [[-60, -20, 'pistol'], [-10, -46, 'shotgun'], [50, -24, 'pistol'], [110, 0, 'smg'], [160, -30, 'pistol']].forEach((o, i) => { const s = free({ x: q.x + o[0], y: q.y + o[1] }); A.P('k' + i, 'goon', s, { wpn: o[2], label: "DUFRENE'S MAN", group: 'burn', hostile: true, hp: 70 }); });
        const t = A2.queen(-3); A.V('kero', 'van', { x: t.x, y: t.y }, { tag: 'KEROSENE TRUCK', color: '#7a2f2f' }); m.v.kero.locked = 'It is full of kerosene. Leave it.'; G.toast('Jamey: "Take the shotgun. It came with the car. I asked for floor mats."', 4); } },
    { t: 'kill', g: 'burn', txt: 'Five of the sausage men are on the levee with kerosene cans. Clear them off before they light the boat.' },
    { t: 'collect', time: 45, failTime: 'The boiler deck caught, and the count room door was still locked.', txt: 'The count room door is at the stern. Get the Professor out.', items: [{ at: () => A2.queen(7), label: 'COUNT ROOM' }] },
    { t: 'do', f: (m, A) => { A.P('prof', 'civ', () => A2.queen(7), { look: A.look('PROF'), st: 'follow', invuln: true, label: 'THE PROFESSOR' }); const v = m.v.kero; if (!v.dead) { v.hp = Math.min(v.hp, v.spec.hp * .3); v.fireT = 38; G.toast('The kerosene truck is burning.', 3); } } },
    { t: 'until', at: 'clotilde', time: 40, failTime: 'You were too close when the levee went up.', txt: "Get the Professor away from the levee. Run for Clotilde's.", f: m => { const q = m.p.prof; if (far(q, P) > 130 && !q.inCar) { G.R.objective = 'Go back for the Professor.'; G.R.target = q; return false; } return far(P, A2.queen(0)) > 420; } },
    { t: 'do', f: m => { const v = m.v.kero; if (!v.dead) { v.hp = 0; v.fireT = .3; } S.noHeat = false; G.setHeat(0); } },
    { t: 'wait', s: 2.5, txt: 'Do not look back.' },
    say(['PROF', 'Twice. I have now been pulled out of the arithmetic twice by the same cab driver. Statistically, I ought to tip.'],
        ['PROF', 'Mr. Royce checked out of the Castelar at four. He told the desk he was going home to Houston. St. Louis says he never got on the plane. Houston says he never got off it. I do not intend to reconcile the two.'],
        ['DIZZY', "My car's got a hole in it. Eleven miles, Dalton. Now it's got fourteen miles and a hole."],
        ['PROF', 'That leaves the Captain. He has lost his boat, his Texan, and four bags of money he was seen carrying. He has one thing left worth having. He knows there are coffee cans.'],
        ['VO', 'The Queen burned to the waterline before the fireboat got there. The Courier called it a total loss. For once the Courier and I agreed about something.'])
  ] },
{ id: 'm28', poster: 'wake', title: 'All Saints', blurb: 'A little something extra.', start: 'clotilde', glyph: '\u2020', reward: 0, time: 6.4, chapter: card("ALL SAINTS' DAY \u00b7 NOVEMBER 1, 1985", "Clotilde's All-Nite", 'a little something extra', 'wake'),
  steps: [
    say(['CLO', "All Saints' Day, baby. Whole city's in the cemeteries with a bucket and a brush. I got a tomb to whitewash and a husband to catch up on the news."],
        ['GUS', "I have two of Dudley's men and four bags of spoons with his fingerprints on the handles. It's enough to embarrass him. It isn't enough to hold him."],
        ['PROF', 'Then you will want these. The Queen kept two sets of books. I kept a third. One column is headed with the letter V, and every Friday is initialed. He insisted. He did not trust the linen men.'],
        ['REMY', "And this. It's a band off one of his envelopes. It's been in my shoe since October."],
        ['GUS', 'His handwriting.'],
        ['PROF', 'His handwriting is excellent. It was the first thing I noticed about him.'],
        ['REMY', 'He sent me another card. St. R\u00e9mi, the old ground off Lock Street, this morning. He wants the cans and the pages. No guns among the dead.'],
        ['CLO', "That's where my husband is. So you carry my bucket and I'll carry your pages, and we'll see which one of us he searches. And the dog comes. Alphonse liked a dog."]),
    { t: 'do', f: (m, A) => { A.V('wagon', 'wagon', 'clotilde@', { tag: "CLOTILDE'S WAGON", color: '#2f8f83' }); A.P('clo', 'civ', 'clotilde', { look: A.look('CLO'), st: 'follow', invuln: true, label: 'CLOTILDE' }); if (!gumWith()) gumFetch(off('clotilde', -20, 10)); ferryWatch(m); } },
    { t: 'go', at: kerb(() => A2.tomb()), r: 90, veh: 'wagon', keep: ['wagon'], withP: 'clo', stop: true, txt: "Drive Clotilde and Gumbo to St. R\u00e9mi Cemetery, the old ground off Lock Street. Park at the gate." },
    { t: 'until', foot: true, at: () => A2.tomb(), txt: "Walk Clotilde to her husband's tomb, in the middle of the old ground. Bring the dog.", f: m => { const q = m.p.clo; if (!P.car && far(q, P) > 150) { G.R.objective = 'Go back for Clotilde.'; G.R.target = q; return false; } return !P.car && far(P, A2.tomb()) < 46; } },
    say(['CLO', "Morning, Alphonse. I brought company. This one's the cab driver. I told you about him."],
        ['VACHON', "Good morning. I did say no dog. I see you're a man who reads a card closely and then does as he likes."],
        ['VACHON', "I retire in March. I had a boat on the river and a Texan paying for it. Now I have neither, and a detective going through my Fridays. I would like the pages. And I would like the cans, for my trouble."],
        ['REMY', 'And if I say five points?'],
        ['VACHON', "Then I'm sorry about the day. It's a nice one for it."]),
    { t: 'do', f: (m, A) => { S.noHeat = true; S.wpn.pistol = Math.max(S.wpn.pistol, 24); P.hp = Math.max(P.hp, 90); const t = A2.tomb(); if (!gumWith()) gumFetch(off(t, -20, 12));
        A.P('vachon', 'civ', free({ x: t.x + 150, y: t.y - 30 }), { look: look(A, 'VACHON'), st: 'idle', invuln: true, label: 'CAPT. DUDLEY' });
        [[120, 40, 'pistol'], [170, -80, 'pistol'], [90, -110, 'shotgun']].forEach((o, i) => A.P('l' + i, 'goon', free({ x: t.x + o[0], y: t.y + o[1] }), { wpn: o[2], label: "DUDLEY'S MAN", group: 'last', hostile: true, hp: 75 })); } },
    { t: 'kill', g: 'last', txt: "Three of Dudley's men, among the tombs. Use the stone for cover, and Sic 'Em for the one with the shotgun." },
    { t: 'do', f: () => { S.noHeat = false; G.setHeat(0); } },
    say(['GUS', "That's enough, Dudley. I've been whitewashing my mother's tomb for forty minutes, two rows over, listening to you ask for things."],
        ['VACHON', "You'll be the loneliest man in that building, Luke."],
        ['VO', "\"The Lieutenant.\" Nobody called him that so cold since his mother, and she's buried thirty feet from where he was standing. Dudley used it like a pocketknife."],
        ['GUS', "I've eaten lunch by myself for eleven years. I've gotten good at it. Half my district takes envelopes. As of this morning it's half, less one."],
        ['GUS', "Dalton. I owe you a cup of coffee. I'm going to be a long time paying it off."],
        ['CLO', "Now carry me across the river. Alphonse's sister is on the Point, and she'll want to hear this from me before she reads it."]),
    { t: 'do', f: m => { gone(m, 'vachon'); m.fx = null; } },
    ferry(0, 'W', { veh: 'wagon', withP: 'clo', keep: ['wagon'], gumbo: true, miss: 'You crossed without Clotilde and the dog. Go back for them.', txt: 'Drive Clotilde and Gumbo onto the Crown Street ferry. The ferry is free.' }),
    afoot(null, 'Pull off the landing on the Point side and step out of the wagon.'),
    say(['CLO', "Here. For the boat. I'd say don't open it till you're on the water, but you can still smell the water from here. Go on."]),
    { t: 'sayf', f: () => V.jar[endKey() === 'ferry' ? 'baby' : 'stone'] },
    say(['VO', "The Queen was ashes, the Captain was in the back of Luke's brown sedan, and there were coffee cans in the bayou with my name on a paper plate. For the first time in my life, nobody was waiting on me to bring them something."]),
    { t: 'choice', key: 'a2end', title: 'A little something extra', text: 'Gumbo has her chin on the ferry rail. Clotilde is looking at the river. What is in the cans is yours, and nobody is going to tell you what it is for.', opts: [
        { k: 'cab', label: 'Buy cab number nine', sub: 'The title, the medallion and the meter. Run it honest.' },
        { k: 'house', label: 'Buy the wharf lease', sub: 'Someday a boat like that will be legal. Be standing on the dock.' },
        { k: 'lagniappe', label: 'Give it away', sub: "Deacon's arm, Maw-Maw's roof, Ti-Boy's boat note. Keep the dog." }] },
    { t: 'sayf', f: pickV(V.end, () => S.flags.a2end, 'cab') },
    { t: 'branch', f: () => S.flags.a2end === 'house', yes: [
        { t: 'do', f: () => G.giveMoney(40000) }, card('ENDING TWO OF THREE', 'The House', 'standing on the dock', 'river')
      ], no: [{ t: 'branch', f: () => S.flags.a2end === 'lagniappe', yes: [
        { t: 'do', f: () => { S.money = 5; } }, card('ENDING THREE OF THREE', 'A Little Something Extra', 'dressed, extra pickle', 'kingcake')
      ], no: [
        { t: 'do', f: (m, A) => { G.giveMoney(15000); const p = P.car || P; A.V('cab9', 'taxi', free({ x: p.x + 70, y: p.y + 40 }), { tag: 'CAB No. 9' }); } }, card('ENDING ONE OF THREE', 'Number Nine', 'run the meter', 'title')
      ] }] },
    say(['VO', 'Jamey moved to Houston. He is the only man I ever heard of who went there because nobody in Houston knew him yet.'],
        ['VO', "Ti-Boy fought twice more under the big roof and won both, with Maw-Maw in her own chair. Peter plays Sidemen Street six nights a week. He holds with the left. You'd never know."],
        ['VO', 'The Professor and Celeste went back to Biloxi. He sends me the wave counts. Steve sent one postcard, no return address, with a teaspoon taped inside. It said: Driver. I kept one.'],
        ['VO', 'And Luke ate lunch by himself until there were enough honest cops to fill a table. It took a while. He saved me a seat anyway.'],
        ['GUMBO', '*THUD.* ...Oops! (That was the last step off the ferry. She meant to do that.)']),
    card('RAP SHEET: NEUTRAL GROUND', 'The End', 'a little something extra', 'title')
  ] }
];

/* ================= hand-off ================= */
A2.MISSIONS = ACT2; A2.HEADLINES = HEAD; A2.NEWS = NEWS; A2.REFLECT = REFLECT; A2.STREET = STREET; A2.STLOUIS = STLOUIS;
A2.LOADING = ["Jamey said the boat was a sure thing. Jamey says that about weather.", "Maw-Maw never wrote anything down. That's how they catch you.", "The Professor came home from Biloxi with a notebook full of waves.", "Steve never stayed past the score. He did send a postcard.", "A streetcar can't be followed, can't be hurried, and can't be argued with.", "Four hundred and six teaspoons. I counted them twice. The Professor counted them once."];
if (G.MISSIONS && !G.MISSIONS.some(d => d.id === 'm15')) {
  for (const d of ACT2) G.MISSIONS.push(d);
  if (G.HEADLINES) Object.assign(G.HEADLINES, HEAD);
  if (G.X2 && G.X2.radio_news) Object.assign(G.X2.radio_news, NEWS);
  if (G.X2 && G.X2.reflections) Object.assign(G.X2.reflections, REFLECT);
  if (G.X2 && G.X2.street) Object.assign(G.X2.street, STREET);
  if (G.X2 && Array.isArray(G.X2.stlouis) && G.X2.stlouis.length === 5) for (const l of STLOUIS) G.X2.stlouis.push(l);
  if (G.LOADING) for (const l of A2.LOADING) G.LOADING.push(l);
}
})();
