/* LAGNIAPPE — main.js : boot, loop, mission runner, services, save. */
console.log('[boot] script-parse-complete: ' + performance.now().toFixed(0) + 'ms');
(function () {
'use strict';
// Title-screen "Test: Act Three" debug button (fast-forward for testing). Keep true during
// active dev/testing; flip to false only when Dylan explicitly approves hiding it for release.
const SHOW_DEBUG_BUTTON = true;
const G = window.G, W = G.W, T = W.T, S = G.S, P = G.player, U = G.util, UI = G.UI, R = G.R;
const $ = id => document.getElementById(id), PI = Math.PI;
const SAVE_KEY = 'lagniappe84.v1';
G.PLOOK = { skin: '#bb8459', shirt: '#f2efe6', jacket: '#3a2a22', hair: '#362219', pomp: true, pants: '#4a5566', shoes: '#191512' };
/* Cosmetics pawn-shop money-sink: reuses the civilian OUTFITS palette (core.js)
   so the player's sprite wears the same shirt/pants/shoes combos NPCs already
   render, no new art. Persisted under S.flags.cosmetics so old saves (no such
   key) fall back to 'base' -- the player's original look -- with no crash. */
const BASE_OUTFIT = { shirt: G.PLOOK.shirt, pants: G.PLOOK.pants, shoes: G.PLOOK.shoes };
G.OUTFIT_PRESETS = [
  { k: 'base', n: 'Original Fit', d: 'What you walked in wearing.', p: 0, shirt: BASE_OUTFIT.shirt, pants: BASE_OUTFIT.pants, shoes: BASE_OUTFIT.shoes },
  { k: 'red', n: 'Red Shirt', d: 'Loud. Everybody sees you coming.', p: 200, shirt: '#d94f4f', pants: '#2f3a4f', shoes: '#2a1f18' },
  { k: 'teal', n: 'Riverfront Teal', d: 'Local color, practically camouflage down here.', p: 350, shirt: '#3f9c9c', pants: '#4a4038', shoes: '#2a1f18' },
  { k: 'purple', n: 'Nightlife Purple', d: 'Bourbon Street approved.', p: 500, shirt: '#a05fc9', pants: '#453f3a', shoes: '#2a1f18' },
  { k: 'gold', n: 'Tourist Gold', d: 'Blends in with the camera crowd.', p: 650, shirt: '#e8c24a', pants: '#4a4038', shoes: '#2a1f18' },
  { k: 'slate', n: 'Office Slate', d: 'Respectable, for about five minutes.', p: 800, shirt: '#8a8f96', pants: '#2f3a4f', shoes: '#3a2a1c' }
];
G.applyOutfit = function (key) {
  const preset = G.OUTFIT_PRESETS.find(o => o.k === key) || G.OUTFIT_PRESETS[0];
  G.PLOOK.shirt = preset.shirt; G.PLOOK.pants = preset.pants; G.PLOOK.shoes = preset.shoes;
  if (G.rebuildPlayerMesh) G.rebuildPlayerMesh();
};
G.syncOutfit = function () {
  const c = S.flags.cosmetics;
  G.applyOutfit(c && typeof c.equipped === 'string' ? c.equipped : 'base');
};
G.state = 'title';
const M = G.M = { cur: null, armed: true, svcArmed: {} };
const KERB_REACH = G.KERB_REACH = (T - 32) / 2;   // door markers sit half a sidewalk tile from the kerb; that half tile grew with T, so a car parked at the kerb gets the difference back
let clock = 0;

/* ---------------- helpers ---------------- */
function pos(at, m) {
  if (typeof at === 'function') at = at(m); if (!at) return null;
  if (typeof at === 'string') { const curb = at.endsWith('@'), id = curb ? at.slice(0, -1) : at, L = W.LOC[id]; if (!L) { console.warn('missing location', id); return { x: P.x, y: P.y }; } return curb ? { x: L.cx, y: L.cy, side: L.side, curb: true } : { x: L.x, y: L.y, side: L.side }; }
  return at;
}
function freeSpot(p) { if (!p) return { x: P.x, y: P.y }; if (!W.solidPx(p.x, p.y)) return p; for (let r = 1; r < 5; r++) for (let a = 0; a < 8; a++) { const x = p.x + Math.cos(a * PI / 4) * r * 20, y = p.y + Math.sin(a * PI / 4) * r * 20; if (!W.solidPx(x, y)) return { x, y }; } return p; }
const SIDE_A = { S: PI, N: 0, W: -PI / 2, E: PI / 2 };
// Maps CAST keys (ui.js) to their matching NAMED_CAST_ART entry (core.js), by first name
// (e.g. CAST.REMY is "Dalton" -> NAMED_CAST_ART.DALTON). CAST keys with no matching
// NAMED_CAST_ART entry are left out and keep the plain CAST-derived look below.
const CAST_NAMED_ART = {
  REMY: 'DALTON', GUS: 'LUKE', DIZZY: 'DIZZY', TIBOY: 'TIBOY', COLE: 'STEVE',
  LANDRY: 'LANDRY', PICOU: 'PICOU', REYES: 'REYES', AUCOIN: 'AUCOIN', YVETTE: 'YVETTE',
  SUGGS: 'SUGGS', DOUCETTE: 'DOUCETTE', MAUREPAS: 'MAUREPAS', COP: 'COP'
};
function api(m) {
  return {
    V(name, type, at, o) { o = o || {}; const p = pos(at, m) || { x: P.x, y: P.y }; const a = o.a != null ? o.a : (p.curb && p.side ? SIDE_A[p.side] : 0);
      for (let i = G.vehicles.length - 1; i >= 0; i--) { const v = G.vehicles[i]; if (v !== P.car && !v.mission && v.type !== 'streetcar' && Math.hypot(v.x - p.x, v.y - p.y) < 70) G.vehicles.splice(i, 1); }
      const v = G.makeVehicle(type, p.x, p.y, a, { mission: true, name, color: o.color, ai: o.ai || 'parked', route: o.route }); v.tag = o.tag || ''; if (o.max) v.spec = Object.assign({}, v.spec, { max: o.max }); m.v[name] = v; return v; },
    P(name, kind, at, o) { o = o || {}; const p = freeSpot(pos(at, m)); const e = G.makePed(kind, p.x, p.y, Object.assign({ mission: true, name }, o)); if (o.invuln) e.invuln = true; e.keep = true; m.p[name] = e; return e; },
    look(key) {
      const d = G.CAST[key]; const base = { skin: d.skin, shirt: d.top, hair: d.hair, hat: d.style === 'hat' ? d.hatC : (d.style === 'wrap' ? d.hair : null), pants: '#2b2b33', pomp: d.style === 'pomp' };
      // Preserve the speaker ID. Palette overrides can change both skin and hair.
      base.castKey = key;
      const art = G.NAMED_CAST_ART && G.NAMED_CAST_ART[CAST_NAMED_ART[key]];
      if (!art) return base;
      base.artKey = CAST_NAMED_ART[key];
      const pal = art.palette;
      if (pal.skin) base.skin = pal.skin;
      if (pal.hair) base.hair = pal.hair;
      if (pal.hat) base.hat = pal.hat;
      if (pal.jacket || pal.suit) base.jacket = pal.jacket || pal.suit;
      if (pal.shirt) base.shirt = pal.shirt;
      if (pal.pants || pal.denim) base.pants = pal.pants || pal.denim;
      if (pal.shoes) base.shoes = pal.shoes;
      if (pal.glasses) base.glasses = pal.glasses;
      return base;
    }
  };
}

/* ---------------- mission runner ---------------- */
function startMission(def, o) {
  o = o || {}; const begin = () => { const m = M.cur = { def, steps: def.steps.slice(), i: -1, v: {}, p: {}, st: { t: 0 }, step: null, silent: !!o.silent };
    if (def.time != null) { S.timeLock = def.time; S.time = def.time; } S.parade = !!def.parade; next(); };
  M.cur = { def, steps: [], i: 0, v: {}, p: {}, st: { t: 0 }, step: null, pending: true }; R.objective = ''; R.target = null; G.toasts.length = 0;
  if (def.poster && !o.retry) { const c = def.chapter, n = G.MISSIONS.indexOf(def) + 1; UI.card({ over: c ? c.over : 'JOB ' + n + ' OF ' + G.MISSIONS.length, title: def.title, under: c ? c.title + (c.under ? ': ' + c.under : '') : def.blurb, poster: def.poster, seed: def.id }, begin); } else begin();
}
function clearStepUI() { R.objective = ''; R.target = null; R.timer = null; R.meter = null; M.stepMarkers = []; M.stepBlips = []; }
// A mission's remaining steps are "closing" once every step left is narration (say/sayf/card) or
// a housekeeping 'do' — nothing left that can still be failed. Once we reach that point the job's
// outcome is already decided, so we commit success right away instead of leaving the reward (and
// the player) hostage to a stray arrest or death during the goodbye dialogue.
function isClosingFrom(m, idx) {
  for (let k = idx; k < m.steps.length; k++) { const t = m.steps[k].t; if (m.steps[k].canFail || (t !== 'say' && t !== 'sayf' && t !== 'card' && t !== 'do')) return false; }
  return true;
}
function payMission(m) {
  S.mi++;
  m.paid = m.def.payout ? m.def.payout(m) : m.def.reward;
  if (m.paid) G.giveMoney(m.paid);
}
function sealMission(m) {
  if (m.sealed) return; m.sealed = true;
  payMission(m);
  G.setHeat(0); clearCops();
  P.inv = Math.max(P.inv || 0, 8); P.missionProtect = Math.max(P.missionProtect || 0, 8);
}
function next() {
  if (G.state === 'pause' && M.cur) { M.cur.afterPause = next; return; }
  const m = M.cur; if (!m) return; clearStepUI(); m.i++;
  if (m.i >= m.steps.length) { G.skipScene = false; return pass(); }
  if (!m.sealed && !m.def.side && !m.silent && isClosingFrom(m, m.i)) sealMission(m);
  const s = m.step = m.steps[m.i]; m.st = { t: 0 };
  // Both truck routes have paid out, including the optional bonus, by the first closing line.
  if (m.sealed && m.def.id === 'm2' && s.t === 'say' && !m.deliverySaved) {
  m.deliverySaved = G.save();
  if (!m.deliverySaved) G.toast('Delivery complete. Autosave failed.', 4);
  }
  // "Skip Scene" only fast-forwards through the non-interactive say/sayf/card chain that
  // makes up a cutscene; the first step needing player input clears the flag and shows normally.
  if (G.skipScene && s.t !== 'say' && s.t !== 'sayf' && s.t !== 'card') G.skipScene = false;
  switch (s.t) {
    case 'say': m.step = null; if (G.skipScene) { next(); break; } UI.dialog(s.L, () => { if (M.cur === m) next(); }); break;
    case 'sayf': { m.step = null; let L; try { L = s.f(m) || []; } catch (e) { console.error('mission sayf-step failed', e); return fail('Something glitched starting this job — try it again.'); } if (G.skipScene) { next(); break; } if (L.length) UI.dialog(L, () => { if (M.cur === m) next(); }); else next(); break; }
    case 'card': m.step = null; if (G.skipScene) { next(); break; } UI.card(s, () => { if (M.cur === m) next(); }); break;
    case 'do': try { s.f(m, api(m)); } catch (e) { console.error('mission do-step failed', e); return fail('Something glitched starting this job — try it again.'); } if (M.cur === m) next(); break;
    case 'branch': { let list; try { list = s.f(m) ? s.yes : s.no; } catch (e) { console.error('mission branch-step failed', e); return fail('Something glitched starting this job — try it again.'); } m.steps.splice(m.i + 1, 0, ...(list || [])); next(); break; }
    case 'box': m.step = null; UI.boxing(s.o, res => { if (M.cur !== m) return; m.res = res; if (!res.win && !res.threw) fail(res.decision ? 'Ti-Boy lost on points.' : s.failTxt || 'You lost the fight.'); else next(); }); break;
    case 'choice': m.step = null; UI.choice(s.title, s.text, s.opts, k => { S.flags[s.key] = k; if (M.cur === m) next(); }); break;
    case 'collect': { let items; try { items = s.items.map(it => { const p = freeSpot(pos(it.at, m)); const k = { x: p.x, y: p.y, k: 'item', car: !s.foot, t: 0, label: it.label, on: () => { m.st.left--; k.got = true; if (it.line) G.toast(it.line, 4); if (it.f) it.f(m); } }; G.pickups.push(k); return k; }); } catch (e) { console.error('mission collect-step failed', e); return fail('Something glitched starting this job — try it again.'); } m.st.left = s.items.length; m.st.items = items; break; }
    case 'kill': for (const p of G.peds) if (p.mission && p.group === s.g) { p.keep = false; } break;
  }
}
function groupAlive(g) { const out = []; for (const p of G.peds) if (p.mission && p.group === g && p.st !== 'dead') out.push(p); return out; }
function tickMission(dt) {
  if (G.state === 'pause') return;
  if (M.cur?.afterPause) {
    const resume = M.cur.afterPause;
    delete M.cur.afterPause;
    return resume();
  }
  const m = M.cur; if (!m || m.pending) return; const s = m.step; if (!s) return; const st = m.st; st.t += dt;
  // Body repairs can't replace busted cartons.
  if (m.def.id === 'm2' && m.v.truck) m.cargoHP = Math.min(m.cargoHP ?? Infinity, m.v.truck.hp);
  if (s.keep) for (const n of s.keep) { const v = m.v[n]; if (v && (v.dead || v.fireT > 0)) return fail('The ' + (v.tag || 'car').toLowerCase().replace(/^the /, '') + ' is wrecked.'); }
  if (s.time != null) { st.clock = (st.clock == null ? s.time : st.clock) - dt; R.timer = st.clock; if (st.clock <= 0) return fail(s.failTime || 'Too slow.'); }
  if (s.clean && G.heatLevel() >= 1) return fail('A cop got a look at the back seat.');
  const spd = P.car ? Math.hypot(P.car.vx, P.car.vy) : 0; M.stepMarkers = []; M.stepBlips = [];
  switch (s.t) {
    case 'go': { const tp = pos(s.at, m); let tgt = tp, txt = s.txt, ok = true;
      if (s.veh) { const v = m.v[s.veh]; if (P.car !== v) { ok = false; tgt = v; txt = 'Get back in the ' + (v.tag || 'car').toLowerCase().replace(/^the /, '') + '.'; } }
      if (s.withP) { const p = m.p[s.withP]; if (!(p.inCar || Math.hypot(p.x - P.x, p.y - P.y) < 110)) { ok = false; tgt = p; txt = 'Go back for ' + (p.label || 'him') + '.'; } }
      R.target = tgt; R.objective = txt; if (tgt === tp) M.stepMarkers.push({ x: tp.x, y: tp.y, r: Math.min(s.r || 34, 40), col: 'rgba(255,90,170,1)' });
      if (s.sick) { R.meter = { v: m.sick / s.sick, label: "TI-BOY'S STOMACH", col: '#8fc48a' }; if (m.sick >= s.sick) return fail('Ti-Boy got sick all over the truck. The fight is off.'); }
      if (ok && Math.hypot(P.x - tp.x, P.y - tp.y) < (s.r || 34) + (P.car && !tp.curb ? KERB_REACH : 0) && (!s.stop || spd < 55)) next(); break; }
    case 'pick': {
      const ready=!s.veh||(m.v[s.veh]&&P.car===m.v[s.veh]);
      const follower=s.withP&&m.p[s.withP];
      const together=!s.withP||(follower&&(follower.inCar||
        Math.hypot(follower.x-P.x,follower.y-P.y)<110));

      if(s.sick){
        const limit=typeof s.sick==='function'?s.sick(m):s.sick;
        R.meter={
          v:m.sick/limit,
          label:"TI-BOY'S STOMACH",
          col:'#8fc48a'
        };
        if(m.sick>=limit){
          return fail('Ti-Boy got sick all over the truck. The fight is off.');
        }
      }

      const ok=ready&&together&&(!s.stop||spd<55);
      let nearest=null,best=Infinity,chosen=null;

      for(const opt of s.opts){
        const p=pos(opt.at,m);
        if(!p)continue;

        const {x,y}=p;
        const r=opt.r||34;
        const col=opt.col||'rgba(255,90,170,1)';
        const label=opt.label||opt.k;

        M.stepMarkers.push({
          x,y,r:Math.min(r,40),col,label
        });
        M.stepBlips.push({
          x,y,col,lab:label[0],near:true
        });

        const d=Math.hypot(P.x-x,P.y-y);
        if(d<best){
          best=d;
          nearest=p;
        }

        if(ok&&!chosen&&d<r)chosen=opt;
      }

      R.target=nearest;
      R.objective=s.txt;

      if(!ready){
        const v=m.v[s.veh];
        R.target=v;
        R.objective='Get back in the '+
          ((v&&v.tag)||'car').toLowerCase().replace(/^the /, '')+'.';
      }

      if(!together){
        R.target=follower;
        R.objective='Go back for '+
          ((follower&&follower.label)||'him')+'.';
      }

      if(chosen){
        S.flags[s.key]=chosen.k;
        m.pick=chosen.k;
        next();
      }
      break;
    }
    case 'enter': { const v = m.v[s.v]; R.target = v; R.objective = s.txt; if (v.dead) return fail('The ' + (v.tag || 'car').toLowerCase().replace(/^the /, '') + ' is wrecked.'); if (P.car === v) next(); break; }
    case 'collect': { R.objective = s.txt + (s.items.length > 1 ? ' (' + (s.items.length - st.left) + '/' + s.items.length + ')' : ''); let best = null, bd = 1e12; for (const k of st.items) { if (k.got) continue; M.stepMarkers.push({ x: k.x, y: k.y, r: 20, col: 'rgba(255,90,170,1)', label: k.label }); const d = U.dist2(k, P); if (d < bd) { bd = d; best = k; } } R.target = best; if (st.left <= 0) next(); break; }
    case 'kill': { const a = groupAlive(s.g); R.objective = s.txt + (a.length ? ' (' + a.length + ' left)' : ''); let best = null, bd = 1e12; for (const p of a) { M.stepBlips.push({ x: p.x, y: p.y, col: '#ff5a4a', shape: 'sm' }); const d = U.dist2(p, P); if (d < bd) { bd = d; best = p; } if (st.t > 1.5 && d < 300 * 300) p.alert = true; } R.target = best; if (!a.length) next(); break; }
    case 'lose': { R.objective = s.txt; R.target = null; if (s.alive) for (const n of s.alive) if (m.p[n].st === 'dead') return fail('You lost him.'); let ok = true; if (s.withP) { const q = m.p[s.withP]; if (!q.inCar) { ok = false; R.objective = 'Pull up next to ' + (q.label || 'him') + ' and stop so he can get in.'; R.target = q; } } if (ok && G.heatLevel() === 0 && st.t > 1) { S.heat = 0; next(); } break; }
    case 'shake': { const v = m.v[s.v], d = Math.hypot(v.x - P.x, v.y - P.y); R.objective = s.txt; R.target = null; M.stepBlips.push({ x: v.x, y: v.y, col: '#ff5a4a', shape: 'sm' }); st.h = d > s.dist ? (st.h || 0) + dt : 0; R.meter = { v: U.clamp(d / s.dist, 0, 1), label: 'DISTANCE FROM THE TAIL', col: '#6fe0d0' }; if (st.h >= s.hold || v.dead) { v.mission = false; v.gone = !v.dead; G.toast('Lost him.'); next(); } break; }
    case 'ram': { const v = m.v[s.v], d = Math.hypot(v.x - P.x, v.y - P.y); R.objective = s.txt; R.target = v; R.meter = { v: U.clamp((v.hp - v.spec.hp * s.frac) / (150 - v.spec.hp * s.frac), 0, 1), label: (v.tag || 'TARGET') + ' \u00b7 HOW MUCH FIGHT IS LEFT', col: '#ffd95a' }; if (v.routeDone) { v.routeDone = false; v.ri = 0; }
      if (v.dead || v.fireT > 0) return fail('The van went up in flames, cakes and all.');
      if (!s.stationary) { st.far = d > 1500 ? (st.far || 0) + dt : 0; if (st.far > 7) return fail(s.failMsg || 'The van got away.'); }
      if (v.hp <= v.spec.hp * s.frac) { v.ai = 'parked'; v.driver = false; v.vx *= .3; v.vy *= .3; U.sfx('horn'); next(); } break; }
    case 'tail': {
      const v = m.v[s.v];
      if (!v || v.dead || v.fireT > 0 || v.gone) return fail('The truck never made it to the drop.');
      if (P.car === v || (!v.routeDone && (!v.driver || v.ai !== 'route'))) return fail('You stopped the truck instead of following it.');
      const d = Math.hypot(v.x - P.x, v.y - P.y);
      R.objective = s.txt; R.target = v;
      st.sus = U.clamp((st.sus || 0) + (d < s.near ? dt * .55 : -dt * .12), 0, 1.01);
      st.lost = d > s.far ? (st.lost || 0) + dt : 0;
      R.meter = { v: st.lost ? Math.min(1, st.lost / 7) : st.sus, label: st.lost ? 'TOO FAR BACK' : d < s.near ? 'TOO CLOSE' : 'SUSPICION', col: d < s.near ? '#ff5a4a' : '#ffd95a' };
      if (st.sus >= 1) return fail('They made you. The guards radioed it in.'); if (st.lost > 7) return fail('You lost the truck.'); if (G.heatLevel() >= 2) return fail('Too much police attention.');
      if (v.routeDone) {
        v.ai = 'parked'; v.driver = false;
        if (st.lost) R.objective = 'Catch up to the truck before you lose it.';
        else next();
      }
      break;
    }
    case 'wait': {
      R.objective = s.txt || '';
      if (s.park) {
        const car = m.v[s.keep[0]], at = pos(s.park, m);
        const back = P.car !== car, away = Math.hypot(car.x - at.x, car.y - at.y) >= s.r + (at.curb ? 0 : KERB_REACH);
        const waiting = !back && !away && spd <= 8;
        if (!waiting) st.t -= dt; // Pause the clock and its cues together.
        R.meter = { v: Math.min(1, st.t / s.s), label: 'WAIT HERE', col: '#6fe0d0' };
        R.target = waiting ? null : back ? car : at;
        if (!waiting) {
          R.objective = back ? 'Get back in the marked car.' : away ? 'Return to the marker and stop.' : 'Bring the car to a stop.';
          M.stepMarkers.push({ x: R.target.x, y: R.target.y, r: 30, col: 'rgba(255,90,170,1)' });
          break;
        }
      } else if (s.veh) {
        const v = m.v[s.veh];
        if (P.car !== v) {
          st.t -= dt;
          R.target = v; R.objective = 'Get back in the marked car.'; break;
        }
        R.target = null;
      }
      if (s.f) s.f(m);
      if (st.t >= s.s) next();
      break;
    }
    case 'until': { const tp = pos(s.at, m); R.objective = s.txt; R.target = tp; if (tp) M.stepMarkers.push({ x: tp.x, y: tp.y, r: 20, col: 'rgba(255,90,170,1)' }); if (s.f(m, dt)) next(); break; }
  }
}
function cleanupMission(passed) {
  const m = M.cur; if (!m) return; M.cur = null; clearStepUI(); G.skipScene = false;
  for (let i = G.vehicles.length - 1; i >= 0; i--) { const v = G.vehicles[i]; if (!v.mission) continue; v.mission = false; v.tag = ''; v.locked = null; v.used = true; if (v === P.car) continue; if (!passed || v.ai === 'chase' || v.ai === 'route') { if (v.ai === 'chase' || v.ai === 'route' || !G.onScreen(v.x, v.y, 80)) G.vehicles.splice(i, 1); else { v.ai = 'parked'; v.driver = false; } } }
  for (let i = G.peds.length - 1; i >= 0; i--) { const p = G.peds[i]; if (!p.mission) continue; if (p.st === 'dead') { p.mission = false; p.keep = false; continue; } G.peds.splice(i, 1); }
  for (let i = G.pickups.length - 1; i >= 0; i--) if (G.pickups[i].k === 'item') G.pickups.splice(i, 1);
  S.timeLock = null; S.parade = false; S.noFerry = false; S.noHeat = false; S.maxCops = null; M.armed = false;
  M.handoff = passed && !m.silent && !m.def.side ? { x: P.x, y: P.y } : null;
}
function pass() {
  if (!M.cur) return;
  if (G.state === 'pause') { M.cur.afterPause = pass; return; }
  const m = M.cur, def = m.def, silent = m.silent, alreadySealed = m.sealed; cleanupMission(true); if (def.side) return G.SIDE.pass(def); // SIDE
  if (silent) { M.armed = true; return; }
  if (!alreadySealed) payMission(m);
  P.hp = Math.min(100, P.hp + 40);
  if (def.id === 'm28') {
  S.flags.daltonCash = S.money;
  S.money = THEO_CASH;
  }
  // Refresh once after Dalton's final card. Loading a save already rebuilds through enterPlay().
  if (def.id === 'm28' && G.rebuildPlayerMesh) G.rebuildPlayerMesh();
  if (def.id !== 'm43') UI.banner('JOB DONE', def.title + (m.paid ? '  \u00b7  +$' + m.paid.toLocaleString('en-US') : ''), false, 3600); try { AudioSys.sting('pass'); } catch (e) {}
  const mn = +def.id.slice(1), X = G.X2 || {}; if (window.AudioSys?.getStation() >= 0 && X.radio_news && X.radio_news[mn]) { const n = X.radio_news[mn]; M.news = typeof n === 'function' ? n() : n; } { const ch = { 3: 1, 6: 2, 9: 3, 11: 4, 13: 5, 18: 6, 23: 7, 26: 8 }[mn]; if (ch && X.reflections) M.reflect = X.reflections[ch]; }
  const H = G.HEADLINES && G.HEADLINES[def.id.slice(1)]; if (H) setTimeout(() => { if (G.state === 'play') { G.toast('THE CRESCENT COURIER: ' + H[0], 8); if (H[1]) G.toast('ALSO TODAY: ' + H[1], 8); } }, 4200);
  if (def.id === 'm14' && G.MISSIONS[S.mi]) { S.flags.a2told = 1; setTimeout(() => { if (G.state === 'play') G.toast(ACT2_HINT, 10); }, 12500); }   // Act One is over, the game is not: point at job 15
  G.save();
}
const ACT2_HINT = "ACT TWO \u00b7 HURRICANE SEASON. Jamey is asking for you at Clotilde's All-Nite. Walk into the gold ring there when you are ready.";
function fail(reason, noPrompt) {
  const m = M.cur; if (!m) return; if (m.sealed) return; const def = m.def; if (def.side) reason = G.SIDE.failText(reason); /* SIDE */ cleanupMission(false);
  UI.banner('JOB BLOWN', reason, true, 2800); try { AudioSys.sting('fail'); } catch (e) {}
  if (def.id === 'intro') return;
  M.retry = def; if (!noPrompt) setTimeout(promptRetry, 2900);
}
function promptRetry() {
  const def = M.retry; if (!def || M.cur) return; M.retry = null;
  if (G.state !== 'play') { M.retry = def; setTimeout(promptRetry, 700); return; }
  UI.choice('Job blown', (typeof def.retryText === 'function' && def.retryText()) || '"' + def.title + '" can be picked up again any time.', [{ k: 'retry', label: 'Try again now', sub: 'Start over from the top of the job.' }, { k: 'later', label: 'Not now', sub: 'The job will be waiting where you started it.' }], k => { if (k !== 'retry') return;
    const L = W.LOC[def.start]; if (P.car) { P.car.driver = false; P.car.ai = 'parked'; P.car = null; try { AudioSys.engine(false); AudioSys.radio(false); } catch (e) {} } P.x = L.x; P.y = L.y; P.hp = Math.max(P.hp, 100); P.dead = false; G.setHeat(0); clearCops(); G.cam.x = P.x; G.cam.y = P.y; startMission(def, { retry: true }); });
}
function clearCops() { for (let i = G.vehicles.length - 1; i >= 0; i--) { const v = G.vehicles[i]; if (v.ai === 'cop') G.vehicles.splice(i, 1); } for (let i = G.peds.length - 1; i >= 0; i--) { const p = G.peds[i]; if (p.kind === 'cop' && !p.mission) G.peds.splice(i, 1); } }
G.onPlayerCrash = function (o, imp) { const m = M.cur; if (!m || !m.step) return; const s = m.step;
  if (s.sick && imp > 105) { m.sick++; G.toast(U.pick(['Ti-Boy: "Mais, easy!"', 'Ti-Boy: "I\'m gonna be sick, me."', 'Ti-Boy: "Poo-yi. Slow down, cher."'])); }
  if (o && s.t === 'ram' && o === m.v[s.v]) G.damageVehicle(o, imp * .13);
  if (o && s.t === 'tail' && o === m.v[s.v]) m.st.sus = 1.01; };
G.onWasted = function () { if (G.downing) return; downed('LAID OUT', 'hospital', 'You got laid out.'); };
G.onBusted = function () { if (G.downing) return; downed('PINCHED', 'police', 'You got pinched.'); };
function downed(title, where, reason) {
  if (G.downing) return; G.downing = true; G.clearStreetcar84();
  if (S.flags.armorTier84) S.flags.armorLeft84 = 0;
  const sealedM = M.cur && M.cur.sealed; const hadM = M.cur && !M.cur.pending && !sealedM;
  if (P.car) { P.car.driver = false; P.car.ai = 'parked'; P.car = null; }
  const life = run;
  UI.abortDialogue();
  G.bubbles.length = 0;
  M.news = null;
  window.VoiceSys?.reset(4);
  try {
    AudioSys.stopChase();
    AudioSys.engine(false);
    AudioSys.radio(false);
    AudioSys.duck(0);
    AudioSys.sting(where === 'police' ? 'busted' : 'wasted');
  } catch (e) {}
  if (hadM) { const def = M.cur.def; cleanupMission(false); M.retry = def; }
  else if (sealedM) cleanupMission(true); // the job was already committed — an arrest during closing dialogue doesn't take it away
  // Arrest and hospital fees are asymmetric on purpose: arrest also costs you half your ammo
  // (never the weapons themselves), so its cash cut stays a little lower than it used to be,
  // and a death should never be the financially smarter way out of trouble.
  const fee = where === 'police' ? Math.min(S.money, 2000, Math.max(25, Math.round(S.money * .12))) : Math.min(S.money, 2000, Math.max(20, Math.round(S.money * .10)));
  let ammoLost = 0;
  if (where === 'police') for (const k of ['pistol', 'shotgun', 'smg']) { const had = S.wpn[k]; if (had > 0) { const lose = Math.ceil(had * .5); ammoLost += lose; } }
  const lossTxt = where === 'police' ? 'Bail: $' + fee + (ammoLost ? '  \u00b7  Half your ammo confiscated (' + ammoLost + ' rounds)' : '') : 'Hospital bill: $' + fee;
  P.dead = true; UI.banner(title, hadM ? (/^job blown/i.test(reason || '') ? reason : 'Job blown. ' + reason) : lossTxt, true, 3000);
  setTimeout(() => { if (life === run) UI.fade(true); }, 1500);
  setTimeout(() => { if (life !== run) return; const L = W.LOC[where]; P.x = L.x; P.y = L.y; P.hp = 100; P.dead = false; P.inv = 3; G.setHeat(0); clearCops(); S.money -= fee; if (where === 'police') { for (const k of ['pistol', 'shotgun', 'smg']) S.wpn[k] = Math.floor(S.wpn[k] * .5); if (S.wpn[S.cur] <= 0 && S.cur !== 'fist') S.cur = 'fist'; } S.time = (S.time + 3) % 24; G.cam.x = P.x; G.cam.y = P.y; UI.fade(false); G.downing = false; if (M.retry) setTimeout(promptRetry, 900); }, 2600);
}

/* ---------------- services & world extras ---------------- */
const SVC = [];
function initServices() {
  for (const id of ['paint1', 'paint2', 'paint3']) SVC.push({ id, k: 'paint', x: W.LOC[id].cx, y: W.LOC[id].cy, glyph: 'E', col: 'rgba(111,224,208,1)' });
  for (const id of ['pawn1', 'pawn2']) SVC.push({ id, k: 'pawn', x: W.LOC[id].x, y: W.LOC[id].y, glyph: 'P', col: 'rgba(200,200,255,1)' });
  SVC.push({ id: 'home', k: 'home', x: W.LOC.home.x, y: W.LOC.home.y, glyph: 'H', col: 'rgba(143,224,143,1)' });
}
function tickServices() {
  for (const s of SVC) { const d = Math.hypot(P.x - s.x, P.y - s.y), rad = s.k === 'paint' ? 30 : 20; if (d > rad + 30) { M.svcArmed[s.id] = true; continue; } if (d > rad || !M.svcArmed[s.id]) continue;
    if (s.k === 'paint') { const v = P.car; if (!v) continue; if (Math.hypot(v.vx, v.vy) > 70) continue; M.svcArmed[s.id] = false;
      if (S.heat >= 1) { if (S.money < 100) { G.toast('Earl: "A hundred, cash. Come back when you got it."'); continue; } let close = false; for (const o of G.vehicles) if (o.ai === 'cop' && Math.hypot(o.x - v.x, o.y - v.y) < 60) close = true; if (close) { G.toast('Earl: "Not with them right on your bumper!"'); M.svcArmed[s.id] = true; continue; }
        S.money -= 100; G.setHeat(0); clearCops(); v.color = U.pick(['#7a2f2f', '#2f5a44', '#3d4f7a', '#c9b48a', '#565b66', '#b9783a', '#5a3d52']); v.hp = v.spec.hp; U.sting('unlock'); G.toast('Earl: "Never saw you. New color\'s on the house. The hundred ain\'t."', 4); }
      else if (v.hp < v.spec.hp * .9 && S.money >= 50) { S.money -= 50; v.hp = v.spec.hp; U.sting('unlock'); G.toast('Earl banged out the dents. $50.'); }
      else G.toast('Earl: "Come back when somebody\'s chasing you."'); }
    else if (P.car) continue;
    else if (s.k === 'pawn') { M.svcArmed[s.id] = false; UI.shop(); }
    else if (s.k === 'home') { M.svcArmed[s.id] = false; P.hp = 100; G.save(); U.sfx('pickup'); if (!M.cur && machine()) continue; const g = G.gumbo; if (g && g.st === 'follow' && !M.cur) { G.cancelGumboSic(); g.st = 'idle'; g.x = s.x + 22; g.y = s.y; G.toast('Home. Game saved. Gumbo trips on the step, says oops with her whole face, and flops down on the porch.', 3.5); } else G.toast('Home. Game saved. There are red beans on the stove.', 3.5); } }
}
function buildMarkers() {
  const mk = [], bl = [];
  for (const s of SVC) { mk.push({ x: s.x, y: s.y, r: s.k === 'paint' ? 26 : 16, col: s.col, glyph: s.glyph }); bl.push({ x: s.x, y: s.y, col: s.col.replace('rgba', 'rgb').replace(',1)', ')'), lab: s.glyph, near: true }); }
  if (!M.cur && S.mi < G.MISSIONS.length) { const def = G.MISSIONS[S.mi], L = W.LOC[def.start]; mk.push({ x: L.x, y: L.y, r: 24, glyph: def.glyph, label: def.title.toUpperCase() }); bl.push({ x: L.x, y: L.y, col: '#ffd95a', lab: def.glyph }); if (!R.target) R.pointer = L; }
  for (const d of [W.LOC.ferryE, W.LOC.ferryW, W.LOC.ferryJackson, W.LOC.ferryGretna]) mk.push({ x: d.x, y: d.y, r: 26, col: 'rgba(255,255,255,1)', glyph: 'F' });
  if (M.fareMarkers && !M.cur) for (const o of M.fareMarkers) mk.push(o);
  if (M.stepMarkers) for (const o of M.stepMarkers) mk.push(o); if (M.stepBlips) for (const o of M.stepBlips) bl.push(o);
  if (G.SIDE) G.SIDE.markers(mk, bl); // SIDE
  R.markers = mk; R.blips = bl;
}
// Also rebuild before drawing a just-opened pause map, without ticking gameplay.
G.refreshMarkers84 = buildMarkers;
function tickStart() {
  if (M.cur || S.mi >= G.MISSIONS.length || G.downing) return; const def = G.MISSIONS[S.mi], L = W.LOC[def.start], d = Math.hypot(P.x - L.x, P.y - L.y);
  if (!R.objective) { R.target = d > 200 ? L : null; }
  if (d > 70) M.armed = true; const spd = P.car ? Math.hypot(P.car.vx, P.car.vy) : 0;
  const ring = 28 + (P.car ? KERB_REACH : 0);   // a car at the kerb still reaches the door ring
  if (M.handoff) {
    if (d < ring && Math.hypot(P.x - M.handoff.x, P.y - M.handoff.y) < 6) {
      if (!M.handoff.hint) { G.toast('Move in the gold ring to start the next job.'); M.handoff.hint = true; }
      return;
    }
    M.handoff = null; M.armed = true;
  }
  if (M.armed && d < ring && spd < 60 && G.heatLevel() < 2) { M.armed = false; if (P.car) G.enterExit(); startMission(def); }
  else if (M.armed && d < ring && G.heatLevel() >= 2) G.toast('Nobody will talk business while you are this hot.');
}
/* the world answers back: radio news, Dalton thinking out loud, the answering machine, the dog */
let voT = 0, gumT = 60;
function tickVoices(dt) {
  if (M.cur || G.state !== 'play' || !P.car || G.downing || P.dead) { voT = 0; return; }
  if (window.VoiceSys?.busy()) return;
  if (P.car) { voT += dt; if (M.news && voT > 7 && window.AudioSys?.radioActive()) {
    G.toast('RADIO NEWS: ' + M.news, 9); M.news = null; voT = 0;
  } else if (M.reflect && voT > 20) { G.toast('DALTON: ' + M.reflect, 11); M.reflect = null; voT = 0; }
    const g = G.gumbo; if (g && g.inCar) { gumT -= dt; if (gumT <= 0) { gumT = U.rand(70, 130); const a = G.X2 && G.X2.gumbo; if (a) G.toast('DALTON: ' + U.pick(a), 6); } } }
}
function machine() { const X = G.X2 && G.X2.stlouis; if (!X) return false; const due = [4, 6, 9, 11, 13, 17, 25, 27].filter(n => S.mi >= n).length, heard = S.flags.stl | 0; if (heard >= due || heard >= X.length) return false; S.flags.stl = heard + 1; UI.dialog([['VO', 'The light on the answering machine was blinking.'], ['STL', X[heard]]], () => G.save()); return true; }
/* cab work: fares between jobs */
const DEST = { cab: 'the Crescent Cab stand', social: 'the Fontenelli Social Club', clotilde: "Clotilde's All-Nite", gym: 'St. Elmo Athletic', icehouse: 'the Lock Street Icehouse', bakery: "H\u00e9bert's Bakery", bank: 'Castelar Savings', jewel: 'Delacroix Jewelers', police: 'Cypress Avenue Central', hospital: 'Providence General', fair: "the World's Fair gate", wbdock: 'Belle Rive Iron Works', marina: 'the West Jetty Marina', apts: 'the Rosier Arms', pool: 'the Cue & Brew', bar: 'the Half Shell Bar', snoball: 'Sno-Bliz', barber: "Napoleon's Barber", pawn1: 'Bayou Pawn & Tackle', carwash: 'the Suds-N-Shine' };
let fare = null, fareHint = 0, fareIdx = (Math.random() * 24) | 0;
function fareEnd(msg) { if (!fare) return; if (fare.ped) { const p = fare.ped; p.mission = false; p.keep = false; p.label = null; if (p.inCar && P.car) { p.inCar = false; p.x = P.car.x - Math.sin(P.car.a) * 22; p.y = P.car.y + Math.cos(P.car.a) * 22; G.pushOut(p, 6); } p.st = 'walk'; G.pedPick(p); } fare = null; R.objective = ''; R.target = null; R.timer = null; M.fareMarkers = null; if (msg) G.toast(msg, 4); }
function fareStart() { for (let n = 0; n < 8 && !fare; n++) fareTry(); }
function fareTry() { const s = G.randomRoadNear(9, 17, false, true); if (!s) return; let spot = null; for (const [a, b] of [[0, 44], [0, -44], [44, 0], [-44, 0], [0, 76], [0, -76], [76, 0], [-76, 0]]) { const t = W.tileAt(Math.floor((s.x + a) / T), Math.floor((s.y + b) / T)); if (t === W.TT.WALK || t === W.TT.PLAZA) { spot = { x: s.x + a, y: s.y + b }; break; } } if (!spot) return;
  const ped = G.makePed('civ', spot.x, spot.y, { st: 'idle', mission: true, label: 'FARE' }); ped.invuln = true; const farePool = (G.era93 && G.era93() && G.FARES93 && G.FARES93.length) ? G.FARES93 : G.FARES; fare = { st: 'pick', x: s.x, y: s.y, ped, t: 0, text: (farePool && farePool.length) ? farePool[fareIdx++ % farePool.length] : { hail: 'Thank God. I been waving ten minutes.', chat: 'This heat. You could poach an egg on the neutral ground.', tip: 'Keep it, cap.' } }; }
G.onHorn = function () { if (!fare && !M.cur && P.car && P.car.type === 'taxi' && G.heatLevel() === 0) { fareStart(); if (fare) { fareHint = 0; const i = G.toasts.findIndex(x => x.text === 'Cab work: hit the horn to pick up a fare.'); if (i >= 0) G.toasts.splice(i, 1); G.toast('Dispatch: fare waiting. Follow the marker.', 3); } } };
function tickFare(dt) {
  const cab = P.car && P.car.type === 'taxi';
  if (!fare) { if (cab && !M.cur && fareHint <= 0) { fareHint = 40; G.toast('Cab work: hit the horn to pick up a fare.', 4); } if (fareHint > 0) fareHint -= dt; return; }
  if (M.cur) return fareEnd(); fare.t += dt; if (!cab) { fare.out = (fare.out || 0) + dt; if (fare.out > 5) return fareEnd('The fare found another cab.'); } else fare.out = 0;
  if (G.heatLevel() >= 2) return fareEnd('Your fare bailed out. Too much police.'); const spd = P.car ? Math.hypot(P.car.vx, P.car.vy) : 0;
  if (fare.st === 'pick') { R.objective = 'Pick up the fare.'; R.target = fare; M.fareMarkers = [{ x: fare.x, y: fare.y, r: 30, col: 'rgba(255,217,90,1)' }]; if (cab && Math.hypot(P.x - fare.x, P.y - fare.y) < 52 && spd < 45) { const ids = Object.keys(DEST).filter(k => W.LOC[k] && Math.hypot(W.LOC[k].cx - P.x, W.LOC[k].cy - P.y) > 20 * T && Math.hypot(W.LOC[k].cx - P.x, W.LOC[k].cy - P.y) < 75 * T); const id = ids.length ? U.pick(ids) : 'cab', L = W.LOC[id], d = Math.hypot(L.cx - P.x, L.cy - P.y); fare.st = 'drop'; fare.dest = { x: L.cx, y: L.cy }; fare.name = DEST[id]; fare.pay = Math.round(4 + d / 32 * .35); fare.left = fare.total = 22 * T / 32 + d / 120; fare.ped.inCar = true; fare.ped.st = 'follow'; fare.ped.label = null; U.sfx('door'); G.toast('"' + fare.text.hail + '"  To ' + fare.name + '.', 5); } }
  else { fare.left -= dt; R.objective = 'Drive the fare to ' + fare.name + '.'; R.target = fare.dest; R.timer = fare.left; M.fareMarkers = [{ x: fare.dest.x, y: fare.dest.y, r: 32, col: 'rgba(255,90,170,1)' }]; if (!fare.chatted && fare.left < fare.total * .6) { fare.chatted = true; G.toast('"' + fare.text.chat + '"', 6); }
    if (fare.left <= 0) return fareEnd('"I could have walked it faster." No fare.');
    if (cab && Math.hypot(P.x - fare.dest.x, P.y - fare.dest.y) < 56 && spd < 45) { const tip = Math.round(fare.pay * U.clamp(fare.left / fare.total, 0, .35)); G.giveMoney(fare.pay + tip); S.stats.fares = (S.stats.fares || 0) + 1; const line = fare.text.tip; fareEnd('"' + line + '"  Fare $' + fare.pay + (tip ? ' + $' + tip + ' tip' : '') + '. Horn for another.'); G.save(); } }
}
/* small-town legends of the West Bank */
let eggT = 0, bigfoot = null;
function tickEggs(dt) {
  const gm = G.gumbo; if (gm && gm.st === 'idle' && !P.car && Math.hypot(P.x - gm.x, P.y - gm.y) < 26 && Math.hypot(P.x - W.LOC.home.x, P.y - W.LOC.home.y) > 12) { G.cancelGumboSic(); gm.st = 'follow'; G.say(gm, 'Oops! Woof!', 2); G.toast('Gumbo is coming along, all four feet at once. She rides shotgun. Walk her home to leave her on the porch.', 5); }
  const c = G.chair; if (c && !P.car && Math.hypot(P.x - c.x, P.y - c.y) < 16) { if (!c.sat) { c.sat = true; G.toast('You sit in the orange chair. You feel noticeably less smart.', 4); } } else if (c && Math.hypot(P.x - c.x, P.y - c.y) > 60) c.sat = false;
  eggT -= dt; if (eggT > 0) return; eggT = 2;
  if (!bigfoot && !S.flags.bigfoot && W.districtAt(P.x, P.y) === 16 && G.darkness() > .3) { const a = U.rand(0, 6.28), x = P.x + Math.cos(a) * 260, y = P.y + Math.sin(a) * 260; if (!W.solidPx(x, y) && W.districtAt(x, y) === 16) { bigfoot = G.makePed('civ', x, y, { look: { skin: '#4a3220', shirt: '#3a2616', hair: '#2a1a0e', pants: '#2a1a0e', hat: null }, label: '???' }); bigfoot.st = 'flee'; bigfoot.t = 30; bigfoot.fx = P.x; bigfoot.fy = P.y; bigfoot.mission = true; } }
  if (bigfoot) { const d = Math.hypot(bigfoot.x - P.x, bigfoot.y - P.y); bigfoot.fx = P.x; bigfoot.fy = P.y; bigfoot.t = 30; if (d < 150 && !S.flags.bigfoot) { S.flags.bigfoot = true; G.toast('Something tall and hairy just crossed the dirt road. Nobody at the Half Shell is going to believe you.', 5); } if (d > 700 || bigfoot.st === 'dead') { const i = G.peds.indexOf(bigfoot); if (i >= 0) G.peds.splice(i, 1); bigfoot = null; } }
}
let ambT = 0;
function tickAmbient(dt) { ambT -= dt; if (ambT > 0) return; ambT = 1.5; let k = 'day'; const t = W.tileAt(Math.floor(P.x / T), Math.floor(P.y / T)); if (S.parade) k = 'parade'; else if (t === W.TT.WHARF || t === W.TT.LEVEE || t === W.TT.BRIDGE || W.inRiver(Math.floor(P.x / T), Math.floor(P.y / T) + 4) || W.inRiver(Math.floor(P.x / T), Math.floor(P.y / T) - 4)) k = 'river'; else if (G.darkness() > .3) k = 'night'; try { AudioSys.ambient(k); } catch (e) {} UI.labels(); }

/* ---------------- world setup ---------------- */
function populateStatic() {
  G.vehicles.length = 0; G.peds.length = 0; G.pickups.length = 0; G.parts.length = 0; G.bubbles.length = 0; G.vendors.length = 0;
  const rnd = W.mulberry(42);
  for (const l of W.lots) if (rnd() < .55) { const T2 = ['sedan', 'compact', 'pony', 'gt', 'xcab', 'wagon', 'hatch', 'caddy', 'pickup', 'coupe', 'compact', 'sedan', 'pony', 'xcab']; G.makeVehicle(T2[(rnd() * T2.length) | 0], l.x, l.y, l.a + (rnd() < .5 ? PI : 0), { ai: 'parked' }); }
  for (const [tx, ty] of W.SPOTS.vendors) { const p = freeSpot({ x: tx * T, y: ty * T }); p.prop84 = G.bindProp84('vendor:' + tx + ',' + ty, 'cart', p.x, p.y); G.vendors.push(p); }
  const bk = W.SPOTS.buskers;
  for (const [tx, ty, k] of bk) { const p = freeSpot({ x: tx * T, y: ty * T }); const e = G.makePed('civ', p.x, p.y, { busk: k }); e.a = -PI / 2; e.st = 'idle'; }
  // thirty Carnival doubloons
  if (!G.DBL) { const r2 = W.mulberry(1985), ok = new Set([W.TT.WALK, W.TT.PLAZA, W.TT.WHARF, W.TT.SAND, W.TT.GRASS, W.TT.DIRT, W.TT.LOT, W.TT.LEVEE]); G.DBL = []; let guard = 0; while (G.DBL.length < 30 && guard++ < 20000) { const tx = W.SHIFT + ((3 + r2() * (W.MW - W.SHIFT - 6)) | 0), ty = 3 + (r2() * (W.MH - 6)) | 0; if (!ok.has(W.tileAt(tx, ty))) continue; let far = true; for (const d of G.DBL) if (Math.abs(d.tx - tx) + Math.abs(d.ty - ty) < 26) { far = false; break; } if (far) G.DBL.push({ tx, ty, x: (tx + .5) * T, y: (ty + .5) * T, id: G.DBL.length }); } }
  for (const d of G.DBL) if (!S.dbl.includes(d.id)) G.pickups.push({ x: d.x, y: d.y, k: 'dbl', id: d.id, t: 0 });
  G.pickups.push({ x: W.LOC.home.x + 26, y: W.LOC.home.y, k: 'health', t: 0 });
  G.initStreetcar();
  G.initRiverCraft();
  { const h = W.LOC.home, g = G.gumbo = G.makePed('civ', h.x + 22, h.y, { st: 'idle', look: { dog: true, skin: '#8f4c22', shirt: '#8f4c22', hair: '#2a1a12', pants: '#8f4c22' }, label: 'GUMBO', speed: 60 }); g.pet = true; g.invuln = true; g.keep = true; }
  if (S.flags && S.flags.a2end === 'cab') { const c = W.LOC.cab; G.makeVehicle('taxi', c.cx + 56, c.cy, SIDE_A[c.side] || 0, { ai: 'parked' }); }   // cab number nine, bought at the end of Act Two, waits at the stand
  G.chair = { x: W.LOC.camp.x + 78, y: W.LOC.camp.y + 46 };
  if (!W.decor.some(d => d.k === 'chair')) W.decor.push({ k: 'chair', x: G.chair.x, y: G.chair.y });
}
function placePlayer(where) { G.clearStreetcar84(); const L = W.LOC[where] || W.LOC.home; P.x = L.x; P.y = L.y; P.a = ({ N: -PI / 2, S: PI / 2, W: PI, E: 0 })[L.side] || 0; P.car = null; P.dead = false; P.hp = 100; G.cam.x = P.x; G.cam.y = P.y; G.computeField(); }

/* ---------------- save ---------------- */
function saveObj() { return { mi: S.mi, money: S.money, dbl: S.dbl, wpn: S.wpn, cur: S.cur, flags: S.flags, time: S.time, hurt: S.stats.hurt || 0, fares: S.stats.fares || 0, cars: S.stats.cars || 0, dist: S.stats.dist || 0, v: 1 }; }
const pending84 = 'lagniappe84.pendingLoad';
let leaving84 = false;

function valid84(o) {
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  return !!(obj(o) && o.v === 1 && Number.isInteger(o.mi) && o.mi >= 0 &&
    (!G.MISSIONS || o.mi <= G.MISSIONS.length) &&
    Number.isFinite(o.money) && Number.isFinite(o.time) &&
    Array.isArray(o.dbl) && o.dbl.every(x => typeof x === 'string' || Number.isInteger(x)) &&
    obj(o.wpn) && typeof o.cur === 'string' && !!G.WEAPON[o.cur] && obj(o.flags) &&
    (o.hurt === undefined || Number.isFinite(o.hurt)) && (o.fares === undefined || Number.isFinite(o.fares)));
}

G.save = function () {
  if (leaving84) return false;
  try {
    const o = saveObj();
    o.savedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(o));
    return true;
  } catch (e) { return false; }
};

function key84(n) {
  if (!Number.isInteger(n) || n < 0 || n > 10) throw Error('Invalid file number.');
  return n ? 'lagniappe84.slot.' + String(n).padStart(2, '0') : SAVE_KEY;
}

function read84(n) {
  const raw = localStorage.getItem(key84(n));
  if (raw === null) return { n, raw };
  try {
    const o = JSON.parse(raw);
    const f = n ? o : { v: 1, name: 'Current record', savedAt: o.savedAt, data: o };
    if (f.v === 1 && valid84(f.data) && typeof f.name === 'string' &&
      f.name.trim() && f.name.length <= 32 &&
      (!n || (Number.isSafeInteger(f.savedAt) && f.savedAt > 0 && f.savedAt <= 8640000000000000)))
      return { n, raw, name: f.name, savedAt: f.savedAt, data: f.data };
  } catch (e) {}
  return { n, raw, bad: true };
}

function check84(f) {
  if (localStorage.getItem(key84(f.n)) !== f.raw)
    throw Error('File changed. Reopen Case Files.');
}

G.files84 = {
  read: read84,
  allowed() {
    return G.state === 'pause' && !M.cur && !fare && !leaving84;
  },
  suggestion() {
    const m = (G.MISSIONS || [])[S.mi];
    return (m && m.title || 'Free roam').slice(0, 32);
  },
  write(f, action, name) {
    check84(f);
    if (!f.n || leaving84) throw Error('File is protected.');
    const k = key84(f.n);
    if (action === 'Delete') {
      localStorage.removeItem(k);
      return;
    }
    name = name.trim();
    if (!name || name.length > 32) throw Error('Enter a name of 1 to 32 characters.');
    const rename = action === 'Rename';
    if (!rename && !this.allowed()) throw Error('Finish your current job before saving.');
    const data = rename ? f.data : saveObj();
    if (!valid84(data)) throw Error('Cannot save invalid progress.');
    const savedAt = rename ? f.savedAt : Date.now();
    localStorage.setItem(k, JSON.stringify({ v: 1, name, savedAt, data }));
  },
  load(f) {
    check84(f);
    if (leaving84 || !valid84(f.data)) throw Error('Cannot load this file.');
    if (G.state === 'title') {
      this.start(f.data);
      return;
    }
    if (G.state !== 'pause') throw Error('Pause first.');
    sessionStorage.setItem(pending84, JSON.stringify({ at: Date.now(), data: f.data }));
    leaving84 = true;
    try { location.reload(); }
    catch (e) {
      leaving84 = false;
      sessionStorage.removeItem(pending84);
      throw e;
    }
  }
};

// Title checks run before the side roster is initialized. Inspect the saved
// record itself, ignoring the empty side container and its map scale metadata.
function hasProgress84(o) {
  if (!o) return false;
  if (o.mi > 0 || o.money !== 40 || o.dbl.length > 0) return true;
  const s = o.flags.side || {};
  if ([s.inst, s.enc, s.jobs].some(a => Array.isArray(a) && a.length > 0)) return true;
  if (s.races && Object.values(s.races).some(r =>
    r && [1, 2, 3].includes(r.m) && Number.isFinite(r.t) && r.t > 0)) return true;
  const outfits = o.flags.cosmetics && o.flags.cosmetics.unlocked;
  return [o.fares, o.hurt, o.cars, o.dist, o.wpn.pistol, o.wpn.shotgun, o.wpn.smg, o.flags.armorTier84]
    .some(n => Number.isFinite(n) && n > 0) || !!o.flags.bigfoot ||
    (Array.isArray(outfits) && outfits.some(k => k !== 'base'));
}

function loadObj() {
  let hot = null;
  try {
    const h = window.claude && window.claude.hot;
    if (h && valid84(h.data)) hot = h.data;
  } catch (e) {}
  if (hasProgress84(hot)) return hot;
  try {
    const o = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (valid84(o)) return o;
  } catch (e) {}
  return hot;
}
function applySave(o) { if (!o) return; S.mi = o.mi | 0; S.money = +o.money || 0; S.dbl = Array.isArray(o.dbl) ? o.dbl : []; S.wpn = Object.assign({ fist: 1, pistol: 0, shotgun: 0, smg: 0 }, o.wpn || {}); S.cur = o.cur || 'fist'; S.flags = o.flags || {}; S.time = Number.isFinite(o.time) ? o.time : 9; S.stats.hurt = o.hurt | 0; S.stats.fares = o.fares | 0; S.stats.cars = o.cars | 0; S.stats.dist = o.dist | 0; }
G.resetSave = function () { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} };
try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(() => saveObj()); } catch (e) {}

/* ---------------- flow ---------------- */
let titleCv = null, titleT = 0, titleSz = '';
function titlePoster() { titleSz = window.innerWidth + 'x' + window.innerHeight; titleCv = UI.poster($('title'), 'title', 'Rap Sheet', 'Neutral Ground \u2022 1984', 1984, 0); }
/* animated title poster, about 20 frames a second and only on the title screen */
const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function tickTitle(ts) { if (!titleCv || calm && titleSz === window.innerWidth + 'x' + window.innerHeight) return; if (titleSz !== window.innerWidth + 'x' + window.innerHeight) return titlePoster(); if (ts - titleT < 48) return; titleT = ts; try { GPTART.poster(titleCv, 'title', { title: 'Rap Sheet', subtitle: 'Neutral Ground \u2022 1984', seed: 1984, time: (ts / 14000) % 1 }); } catch (e) { UI.dropPoster($('title')); titleCv = null; } }
function enterPlay() { $('title').classList.remove('on'); UI.dropPoster($('title')); titleCv = null; G.refreshStreet84 = () => UI.labels(); G.hidePlayer = !!G.streetcarRide84; G.camOverride = null; G.cam3.init = false; G.state = 'play'; UI.playChrome(true); UI.labels(); G.syncOutfit(); }
const THEO_CASH = 400;
let run = 0;
function resetRun() {
  run++;
  G.setHeat(0);
  P.inv = P.missionProtect = 0;
  G.downing = G.skipScene = false;
  M.retry = M.news = M.reflect = G.carFx = null;
  G.toasts.length = 0;
  voT = ambT = G.pauseAccumMs = 0;
  gumT = 60;
  UI.abortDialogue();
  UI.fade(false);
  window.VoiceSys?.reset(0);
  window.AudioSys?.resetForNewGame();
}
G.newGame = function () {
  resetRun();
  if (G.resetProps84) G.resetProps84();
  if (M.cur) cleanupMission(false); S.mi = 0; S.money = 40; S.dbl = []; S.wpn = { fist: 1, pistol: 0, shotgun: 0, smg: 0 }; S.cur = 'fist'; S.flags = {}; S.stats.hurt = 0; S.stats.fares = 0; S.stats.cars = 0; S.stats.dist = 0; S.heatT = 0; S.heat = 0; S.timeLock = null; S.time = 9; S.parade = false;
  populateStatic();
  /* dev/debug save point for Stage Two (missions_29_43.js): ?stage2 in the URL skips straight to its opening
     mission instead of replaying Act One/Two, the same convention as the existing ?nofx/?noshadow flags. */
  if (G.jumpStage2 && /[?&]stage2\b/.test(location.search)) {
    G.newGameStage2(); return;
  }
  placePlayer('cab'); P.x += 60; P.a = PI; enterPlay(); G.save();
  G.hidePlayer = true; G.camOverride = { x: W.LOC.clotilde.x - 40, y: W.LOC.clotilde.y }; S.timeLock = 5.9; S.time = 5.9;
  startMission({ id: 'intro', title: 'Prologue', steps: [G.PROLOGUE[0], G.PROLOGUE[1], { t: 'do', f: () => { G.hidePlayer = false; G.camOverride = null; G.cam3.init = false; G.cam.x = P.x; G.cam.y = P.y; S.timeLock = 9; S.time = 9; } }, G.PROLOGUE[2]].concat([{ t: 'do', f: () => { G.toast('Walk into the gold ring at the Crescent Cab stand to take your first job.', 6); } }]) }, { silent: true });
};
// Dev/debug save point for Stage Two, callable directly (title-screen button) or via the ?stage2
// URL flag above; resets to a fresh save seated at Stage Two's opening mission rather than replaying
// Act One/Two first.
G.newGameStage2 = function () {
  resetRun();
  if (G.resetProps84) G.resetProps84();
  if (M.cur) cleanupMission(false); S.mi = 0; S.money = 40; S.dbl = []; S.wpn = { fist: 1, pistol: 0, shotgun: 0, smg: 0 }; S.cur = 'fist'; S.flags = {}; S.stats.hurt = 0; S.stats.fares = 0; S.stats.cars = 0; S.stats.dist = 0; S.heatT = 0; S.heat = 0; S.timeLock = null; S.time = 9; S.parade = false;
  populateStatic();
  if (!G.jumpStage2) { G.toast('Stage Two content not loaded.', 4); placePlayer('cab'); enterPlay(); G.save(); return; }
  placePlayer('police'); G.jumpStage2(); S.money = THEO_CASH; enterPlay(); G.save();
  G.toast('DEV SKIP: Act Three \u2014 "Rookie Blue". Walk into the gold ring to take the job.', 6);
};
G.continueGame = function (chosen) {
  const o = chosen || loadObj();
  if (!valid84(o)) {
    $('tTip').textContent = 'Save unavailable. Open Load game.';
    return;
  }
  applySave(o);
  M.armed = true;
  S.heat = 0;
  S.timeLock = null;
  S.parade = false;
  /* MOBILE: iOS WebKit only unlocks audio on touchend/click, not pointerdown; repeat the wake there so a tap on the poster starts the theme on iPhone */
  $('title').addEventListener('touchend', e => { if (e.target.closest && e.target.closest('button')) return; try { AudioSys.init(); } catch (err) {} }, { passive: true });
  populateStatic();
  placePlayer('home');
  P.y += 30;
  M.svcArmed.home = false;
  resetRun();
  enterPlay();
  { const d = G.MISSIONS[S.mi]; if (d && d.id === 'm15' && !S.flags.a2told) { S.flags.a2told = 1; setTimeout(() => { if (G.state === 'play') G.toast(ACT2_HINT, 10); }, 2500); } }   // a save that finished Act One on the old build
};

function boot() {
  const bootT0 = performance.now();
  const tW0 = performance.now(); W.generate(); const tW1 = performance.now(); console.log('[boot] W.generate: ' + (tW1 - tW0).toFixed(0) + 'ms');
  const tC0 = performance.now(); G.buildColliders(); const tC1 = performance.now(); console.log('[boot] G.buildColliders: ' + (tC1 - tC0).toFixed(0) + 'ms');
  // Signs that disagreed with the story text. world.js is the source of these two strings; they are corrected here, after generation, because world.js was frozen for another change (see MERGE notes).
  { const FIX = { "EDDIE'S": 'DEGAS', 'ELYSIAN ARMS APTS': 'ROSIER ARMS APTS' }; for (const b of W.buildings) if (b.sign && FIX[b.sign]) b.sign = FIX[b.sign]; }
  const cv = $('cv');
  const t3D0 = performance.now(); G.init3D(cv); const t3D1 = performance.now(); console.log('[boot] G.init3D: ' + (t3D1 - t3D0).toFixed(0) + 'ms');
  G.initRender($('hud')); G.bindInput(cv);
  const tSvc0 = performance.now(); initServices(); populateStatic(); const tSvc1 = performance.now(); console.log('[boot] initServices+populateStatic: ' + (tSvc1 - tSvc0).toFixed(0) + 'ms');
  // attract mode: the Quarter at night
  P.x = W.SPOTS.attract.x; P.y = W.SPOTS.attract.y; G.cam.x = P.x; G.cam.y = P.y; G.hidePlayer = true; G.camOverride = { x: W.SPOTS.attract.x, y: W.SPOTS.attract.y - 16 }; S.timeLock = 21.5; S.time = 21.5; G.computeField();
  const sv = loadObj(), hasRun84 = hasProgress84(sv);
  /* ONBOARD: with a run in progress, Continue is the gold first button (with how far along the run is) and New game asks twice before replacing the autosave */
  if (hasRun84) { const c = $('tCont'), n = $('tStart'); c.style.display = ''; c.className = 'btn'; n.className = 'btn alt'; n.parentNode.insertBefore(c, n); const jobs = sv.mi | 0; c.innerHTML = 'Continue<small>' + (jobs ? jobs + (jobs === 1 ? ' job' : ' jobs') + ' done' : 'your game') + ' &middot; $' + Math.floor(+sv.money || 0).toLocaleString('en-US') + '</small>'; }
  const tips = ((window.FLAVOR && FLAVOR.tips) || []).concat(G.LOADING || []); tips.unshift($('title').querySelector('.t3').textContent); let ti = 0; for (let i = tips.length - 1; i > 1; i--) { const j = 1 + (Math.random() * i | 0); [tips[i], tips[j]] = [tips[j], tips[i]]; } const showTip = () => { if (!tips.length) return; $('tTip').textContent = String(tips[ti++ % tips.length]).replace(/^TRUE:\s*/, 'True story: '); }; showTip(); setInterval(() => { if (G.state === 'title') showTip(); }, 6000);
  const go = fn => () => { try { AudioSys.init(); window.VoiceSys && window.VoiceSys.kick && window.VoiceSys.kick(); AudioSys.theme && AudioSys.theme(false); AudioSys.setStation(Math.floor(Math.random() * AudioSys.stations.length)); AudioSys.radio(false); } catch (e) {} U.sfx('select'); fn(); };
  $('title').addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('button')) return; try { AudioSys.init(); AudioSys.theme && AudioSys.theme(true); } catch (err) {} });
  { const fresh = go(G.newGame); let arm = -Infinity; $('tStart').addEventListener('click', () => { if (!hasRun84 || performance.now() - arm < 4000) { fresh(); return; } arm = performance.now(); const n = $('tStart'); n.innerHTML = 'New game<small>tap again: replaces your autosave</small>'; setTimeout(() => { n.textContent = 'New game'; }, 4000); }); } $('tCont').addEventListener('click', go(G.continueGame));
  if ($('tStage2')) { if (SHOW_DEBUG_BUTTON) { const jump = go(G.newGameStage2); $('tStage2').addEventListener('click', () => { const cur = loadObj(); if (cur && cur.mi > 0 && !window.confirm('TEST: ACT THREE starts a fresh 1993 test game and replaces your autosave (' + cur.mi + ' jobs done). Saved slots in Load Game are not touched. Continue?')) return; jump(); }); } else $('tStage2').style.display = 'none'; }
  $('title').classList.remove('loading');

  G.files84.start = data => go(() => {
    G.continueGame(data);
    if (!G.save()) G.toast('Loaded. Autosave failed. Check browser storage.', 5);
  })();

  let ticket84;
  try {
    ticket84 = sessionStorage.getItem(pending84);
    if (ticket84 !== null) sessionStorage.removeItem(pending84);
  } catch (e) { ticket84 = null; }

  if (ticket84 !== null) {
    let ticket;
    try { ticket = JSON.parse(ticket84); } catch (e) {}
    if (ticket && Number.isFinite(ticket.at) && Math.abs(Date.now() - ticket.at) < 120000 && valid84(ticket.data))
      G.files84.start(ticket.data);
    else $('tTip').textContent = 'Load expired or invalid. Select the file again.';
  }

  console.log('[boot] total boot(): ' + (performance.now() - bootT0).toFixed(0) + 'ms');
  let warm = 40;
  G.booting = 2; let last = performance.now();
  function frame(ts) {
    let dt = Math.min(.05, (ts - last) / 1000); last = ts; if (!(dt > 0)) dt = .016; clock += dt;
    try {
      if (G.state === 'play') { const n = dt > .028 ? 2 : 1; for (let i = 0; i < n; i++) G.step(dt / n, i === n - 1); tickMission(dt); tickVoices(dt); tickFare(dt); tickStart(); if (G.SIDE) G.SIDE.tick(dt); /* SIDE */ tickServices(); tickEggs(dt); tickAmbient(dt); buildMarkers(); }
      else if (G.state === 'title') { G.input.act = G.input.fire = false; if (!titleCv || warm > 0) G.titleStep(dt); tickTitle(ts); }
      UI.tick(dt); if (G.state !== 'title' || !titleCv || warm-- > 0) G.draw(clock, dt);
    } catch (e) { console.error(e); G.errShown = true; }
    if (G.booting > 0) G.booting--;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
G.titleStep = function (dt) { const hp = P.hp; P.dead = true; G.step(dt); P.dead = false; P.hp = hp; G.cam.x = P.x; G.cam.y = P.y; };
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !leaving84) {
    if (G.state !== 'title' && !M.cur && !fare) G.save();
    if (G.state === 'play') UI.pause();
  }
});
G.debug = { startMission, next, fail, pass, M, pos, tickMission };
G.failMission = fail;   // public handle for story data that has to blow its own job (Act Two, job 26)
titlePoster();
if (document.fonts && document.fonts.ready) { let done = false; const start = () => { if (!done) { done = true; requestAnimationFrame(() => setTimeout(boot, 30)); } }; document.fonts.ready.then(start); setTimeout(start, 400); } else boot();
})();
