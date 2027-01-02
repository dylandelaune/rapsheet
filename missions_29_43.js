/* RAP SHEET: NEUTRAL GROUND — missions_29_43.js : Stage 2, "Thin Blue Line". Fifteen jobs as Officer Theo Villere.
   An original story. All characters, agencies and incidents are fictional; see notes/stage2_treatment.md \u00a77.

   Merged and shipping: data in the G.MISSIONS schema, loaded as its own <script> straight after missions_15_28.js
   (see index.html), and appended to G.MISSIONS by the hand-off block at the bottom of this file. Reuses every primitive missions_15_28.js defines on A2/G — no new engine, no new step types.
   Three new pieces of persistent state (spec'd in the treatment's Appendix): S.flags.crewTrust / S.flags.tfConfidence
   (0-100 dual meter), S.flags.locker (array of evidence ids), S.flags.signal (mission-local wiretap value). */
(function () {
'use strict';
const G = window.G, S = G.S, W = G.W, A2 = G.A2, P = G.player;
if (!A2) { console.warn('missions_29_43: A2 helpers missing \u2014 load after missions_15_28.js'); return; }
const say = (...L) => ({ t: 'say', L });
const card = (over, title, under, poster) => ({ t: 'card', over, title, under, poster });

/* ================= cast new to Stage 2 (Fontenette/Delacroix were renamed per treatment \u00a70 to avoid collisions) ================= */
if (G.CAST) {
  if (!G.CAST.LANDRY) G.CAST.LANDRY = { name: 'Capt. Earl Landry', skin: '#e8c4a0', hair: '#9a9a9a', style: 'sides', top: '#1f2a3a', collar: '#f2efe6', tie: '#4a3a2a', bg: '#1a2230' };
  if (!G.CAST.PICOU) G.CAST.PICOU = { name: 'Sgt. Donnie Picou', skin: '#d8ab80', hair: '#2a2420', style: 'sides', top: '#1f2a3a', collar: '#f2efe6', tie: '#2a2a2a', bg: '#14181f' };
  if (!G.CAST.SUGGS) G.CAST.SUGGS = { name: 'Officer Ray Suggs', skin: '#e0b48c', hair: '#4a3a2a', style: 'sides', top: '#1f2a3a', collar: '#f2efe6', tie: '#333', bg: '#14181f' };
  if (!G.CAST.MAUREPAS) G.CAST.MAUREPAS = { name: 'Anton "Cap" Maurepas', skin: '#caa074', hair: '#2a2420', style: 'pomp', top: '#2f3a2f', collar: '#efe6d0', bg: '#1a1f16' };
  if (!G.CAST.AUCOIN) G.CAST.AUCOIN = { name: 'Mayor Corinne Aucoin', skin: '#e6c4a0', hair: '#3a2a20', style: 'wrap', top: '#5a2f3f', collar: '#efe6d0', bg: '#2a1a22' };
  if (!G.CAST.REYES) G.CAST.REYES = { name: 'Supt. Walker Reyes', skin: '#caa074', hair: '#4a4a4a', style: 'sides', top: '#1a2230', collar: '#f2efe6', tie: '#2a3a4a', bg: '#10141c' };
  if (!G.CAST.YVETTE) G.CAST.YVETTE = { name: 'Yvette Prudhomme', skin: '#9a6a44', hair: '#1a1410', style: 'wrap', top: '#8a3a3a', collar: '#efe6d0', bg: '#241414' };
  if (!G.CAST.DOUCETTE) G.CAST.DOUCETTE = { name: 'Agent Marcus Doucette', skin: '#d8ab80', hair: '#2a2420', style: 'sides', top: '#2a2a2a', collar: '#f2efe6', tie: '#3a3a3a', bg: '#14141a' };
  // Two generic, unnamed Stage Two speaker keys used directly in say() (no proper-noun CAST entry
  // above matches them), so without these they fell through to CAST.REMY's portrait/color and showed
  // Dalton's own face in their dialogue box.
  if (!G.CAST['SHIFT SGT.']) G.CAST['SHIFT SGT.'] = { name: 'Shift Sgt.', skin: '#caa074', hair: '#5a5a5a', style: 'crop', top: '#1f2a3a', collar: '#f2efe6', tie: '#2a2a2a', stache: '#5a5a5a', bg: '#1a2230' };
  if (!G.CAST.WITNESS) G.CAST.WITNESS = { name: 'Tenant', skin: '#9a6a44', hair: '#2a2016', style: 'curls', top: '#5a5a4a', collar: '#efe6d0', bg: '#241e14' };
  // Stage Two's narrator/inner-monologue speaker is Officer Theo Villere, a different character from Act
  // One/Two's Dalton — G.CAST.VO ("Dalton \u00b7 looking back") is already claimed by Dalton's own
  // retrospective VO, so Stage Two needs its own key or every narration line here shows Dalton's face/name.
  if (!G.CAST.VO93) G.CAST.VO93 = { name: 'Theo \u00b7 looking back', skin: '#8a5a3a', hair: '#1a1410', style: 'crop', top: '#1f2a3a', collar: '#f2efe6', bg: '#14181f', vo: true };
}

/* ================= places (A2 helpers; see missions_15_28.js for the lookup machinery) =================
   NCPD HQ, 'Cypress Avenue Central', is the existing 'police' landmark (sign NAMES.police = 'N.C.P.D.').
   The Tchoupitoulas House (9th District satellite precinct) has no building of its own in world.js, so it is
   anchored to the Lock Street / Cypress Avenue crossing \u2014 explicitly a *different* spot from HQ, per the
   treatment's \u00a70 fix separating the two precincts. Gentilly Gardens is DZ.gentilly. */
const DZ = W.DZ;
const ctr = (x, y, cx, cy) => (x - cx) * (x - cx) + (y - cy) * (y - cy);
const HQ = () => A2.sign('N.C.P.D.');
/* the Tchoupitoulas House has no building of its own in world.js (the treatment's \u00a70 fix keeps it a
   separate, satellite precinct from the real 'police' landmark/HQ), so it is anchored in the Treme district,
   near Lock Street (NAMES.basin), rather than reusing the HQ building. */
const TCH = () => A2.zone(DZ.treme, 'tch', ctr);
const GARDENS = k => A2.zone(DZ.gentilly, k || 'a', (x, y, cx, cy) =>
  ctr(x, y, cx + (k === 'm32' ? 12 : k === 'm39' ? -17 : 0), cy + (k === 'm31' ? 5 : 0)));
const DINER = () => A2.cross('Crown Street', 'Packet Street');   // Crown St. (NAMES.canal, a V street) genuinely crosses Packet St. (NAMES.decatur, H)
/* Chandler St./Front Levee St./Seawall Blvd. are all H-axis streets in world.js and never cross each other on
   this grid (A2.cross is for a V/H pair only) \u2014 these waypoints use real districts instead: the industrial
   district for the stash house, and the existing 'wharf' landmark for the riverside standoff. */
const STASH = () => A2.zone(DZ.industrial, 'stash', ctr);
const LEVEE = () => W.LOC.wharf;
const CORRIDOR = () => A2.zone(DZ.lakeshore, 'corridor', ctr);
const PATROL_LOOP = () => A2.zone(DZ.uptown, 'patrol', ctr);
const BAR = () => A2.sign('THE HALF SHELL BAR');

/* ================= dual meter + locker: small helpers, spec'd in the treatment's Appendix ================= */
function meterDelta(crew, tf) { S.flags.crewTrust = Math.max(0, Math.min(100, (S.flags.crewTrust | 0) + (crew || 0))); S.flags.tfConfidence = Math.max(0, Math.min(100, (S.flags.tfConfidence | 0) + (tf || 0))); }
function lock(id) { S.flags.locker = S.flags.locker || []; if (!S.flags.locker.includes(id)) S.flags.locker.push(id); }
const blow = why => { const f = G.failMission || (G.debug && G.debug.fail); if (f) f(why); };
const afoot = (at, txt, r) => ({ t: 'until', foot: true, at, txt, f: () => { if (P.car || G.ferry) return false; const p = typeof at === 'function' ? at() : at; return !p || Math.hypot(P.x - p.x, P.y - p.y) < (r || 46); } });
const free = p => { if (!W.solidPx(p.x, p.y)) return p; for (let r = 1; r < 7; r++) for (let a = 0; a < 8; a++) { const x = p.x + Math.cos(a * Math.PI / 4) * r * 22, y = p.y + Math.sin(a * Math.PI / 4) * r * 22; if (!W.solidPx(x, y)) return { x, y }; } return p; };
const off = (f, dx, dy) => () => { const p = typeof f === 'function' ? f() : f; return { x: p.x + dx, y: p.y + dy }; };
const alive = g => G.peds.filter(p => p.mission && p.group === g && p.st !== 'dead');
const kerb = f => () => { const p = typeof f === 'function' ? f() : f; return { x: p.cx != null ? p.cx : p.x, y: p.cy != null ? p.cy : p.y }; };

/* ================= m42: Picou's run and the levee standoff =================
   The sedan is a driven 'route' car that flees ahead of the player (a 'chase' car hunts the player, and a car
   with no driver flag is never ticked at all). The route is the shortest drivable path over the street lattice
   (W.edgeOK), HQ -> lakeshore corridor -> the levee, so it follows whatever streets the map actually has. */
const nodePx = (i, j) => ({ x: (W.VX[i] + 1) * W.T, y: (W.HY[j] + 1) * W.T });
function roadLeg(from, toPx) {   // lattice nodes [[i,j],...] from `from` to the reachable node nearest toPx
  const nH = W.HY.length, N = W.VX.length * nH, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  dist[from[0] * nH + from[1]] = 0;
  for (;;) { let u = -1, ud = Infinity; for (let k = 0; k < N; k++) if (!done[k] && dist[k] < ud) { ud = dist[k]; u = k; } if (u < 0) break; done[u] = 1;
    const i = (u / nH) | 0, j = u % nH;
    for (let d = 0; d < 4; d++) { if (!W.edgeOK(i, j, d)) continue; const ni = i + (d === 0 ? 1 : d === 2 ? -1 : 0), nj = j + (d === 1 ? 1 : d === 3 ? -1 : 0), k = ni * nH + nj, w = Math.abs(W.VX[ni] - W.VX[i]) + Math.abs(W.HY[nj] - W.HY[j]); if (ud + w < dist[k]) { dist[k] = ud + w; prev[k] = u; } } }
  let best = -1, bd = Infinity; for (let k = 0; k < N; k++) { if (!done[k]) continue; const q = nodePx((k / nH) | 0, k % nH), d = Math.hypot(q.x - toPx.x, q.y - toPx.y); if (d < bd) { bd = d; best = k; } }
  const out = []; for (let k = best; k >= 0; k = prev[k]) out.push([(k / nH) | 0, k % nH]); return out.reverse();
}
function picouRoute(startPx) {   // begins a block or so from the cruiser so the sedan is in sight when the job opens
  let s = null, sd = Infinity; for (let i = 0; i < W.VX.length; i++) for (let j = 0; j < W.HY.length; j++) { if (![0, 1, 2, 3].some(d => W.edgeOK(i, j, d))) continue; const q = nodePx(i, j), d = Math.hypot(q.x - startPx.x, q.y - startPx.y); if (d >= 150 && d < sd) { sd = d; s = [i, j]; } }
  if (!s) return null; const a = roadLeg(s, CORRIDOR()), b = roadLeg(a[a.length - 1], LEVEE()); const nodes = a.concat(b.slice(1));
  if (nodes.length < 2) return null; const R = G.gridRoute(nodes, { speed: 200 });
  R.via = R.pts[a.length - 1]; R.end = R.pts[R.pts.length - 1];   // the two drive objectives sit on the route itself: the lakeshore zone centre and the wharf are both off the pavement
  return R;
}
// Allow punches and bites to cross the arrest threshold, but let a 200-point
// collision or explosion kill through the reserve. Gun hits use onGunHit.
const PICOU_HP = 130, PICOU_RES = 70;
function picouRun(m, dt) {
  const v = m.v.picouCar, d = Math.hypot(v.x - P.x, v.y - P.y);
  const stopped = v.dead || v.fireT > 0 || v.routeDone;
  if (stopped) { v.ai = 'parked'; v.driver = false; }
  else v.route.speed = d > 700 ? 40 : d > 420 ? 120 : d > 220 ? 180 : 210;
  m.st.lost = d > 800 ? (m.st.lost || 0) + dt : 0;
  if (m.st.lost >= 8) { blow('You lost Picou.'); return false; }
  if (m.st.lost) G.R.objective = 'Losing Picou! Close the gap. ' + Math.ceil(8 - m.st.lost) + 's';
  else if (P.car !== m.v.cruiser) G.R.objective = 'Get back in the patrol cruiser.';
  else if (stopped) G.R.objective = 'Pull up to the stopped sedan.';
  else if (v.ri > v.route.pts.indexOf(v.route.via)) G.R.objective = 'Run him down to the levee. He runs out of road at the wharf.';
  if (!stopped || d > 150 || P.car !== m.v.cruiser) return false;
  const q = free({ x: v.x - Math.sin(v.a) * 40, y: v.y + Math.cos(v.a) * 40 });
  const p = G.makePed('goon', q.x, q.y, { mission: true, name: 'picou5', wpn: 'pistol', label: 'SGT. PICOU', group: 'picouFinal', hostile: true, hp: PICOU_HP + PICOU_RES, boss: true });
  p.onGunHit = () => { if (p.hp <= PICOU_RES) p.shotDown = true; };
  p.keep = true; m.p.picou5 = p;
  return true;
}

const HEAD = {
  29: ['Rookie Class Graduates 40 to N.C.P.D.', 'Mayor Aucoin Vows "A Department New Crescent Can Trust"'],
  30: ['9th District Quiet on First Patrol Week', 'DOJ Inquiry Said to Be Widening'],
  31: ['Gentilly Gardens Tenants Say Little Has Changed', 'City Council Debates Curfew Extension'],
  32: ['Numbers Window Operates Openly, Residents Say', 'Reform Chief Meets Community Leaders'],
  33: ['Evidence Room Break-In Unconfirmed, NCPD Says', 'Overtime Pay Questioned in Internal Memo'],
  34: ['Tenant Files Brutality Complaint Against 9th District Sergeant', 'Mayor Calls for "Full and Fair" Review'],
  35: ['Officer Reassignment Request Denied', 'Shoreline Drive Lane Closures Continue'],
  36: ['Residents Report Unmarked Van on Chandler Street', 'City Hears Public Comment on Reform Plan'],
  37: ['Triple Homicide at Crown Street Diner', 'Off-Duty Officer Among the Dead'],
  38: ['9th District Shift Placed on Alert After Leak Fears', 'Internal Affairs Declines to Comment'],
  39: ['Tenant Organizer Found Dead at Gentilly Gardens', 'Mayor Aucoin: "This City Owes Her the Truth"'],
  40: ['Superintendent Reyes Pledges "Full Accounting"', 'Funeral Set for Gentilly Gardens Organizer'],
  41: ['Multi-Agency Raid Hits 9th District Station House', 'Captain, Several Officers Taken Into Custody'],
  42: ['Sergeant Sought After Station House Raid', 'Standoff Reported Near the Levee'],
  43: ['Mayor Aucoin: "The Thin Blue Line Protects No One If It Protects the Wrong People"', '9th District to Be Disbanded, Reyes Says']
};
const NEWS = {
  29: 'Forty recruits graduated the academy this week, the largest class since the department began its reform push.',
  30: 'The 9th District reports a quiet first week for its newest patrol officers.',
  31: 'Tenant association leaders at Gentilly Gardens say promises of reform have yet to reach their block.',
  32: "A community meeting with the reform chief drew a modest crowd on a hot Tuesday night.",
  33: 'The department would not confirm or deny an incident in its evidence room.',
  34: 'A tenant has filed a formal brutality complaint against a 9th District sergeant.',
  35: 'A request for reassignment inside the 9th District was denied without explanation.',
  36: 'Residents on Chandler Street report an unmarked van parked for several nights running.',
  37: 'Three people, including an off-duty officer, were killed in an overnight robbery at a Crown Street diner.',
  38: 'The 9th District shift was reportedly placed on alert amid fears of an internal leak.',
  // 39/40 (Yvette) and 42 (Picou) used to announce a fixed outcome regardless of how the
  // player actually left things in m39/m42 — the broadcast text now reads the same
  // S.flags.yvetteAlive / S.flags.picouFate the epilogue dialogue already keys off (see the
  // 'sayf' steps above), so it can't contradict what actually happened.
  39: () => typeof S.flags.yvetteAlive !== 'boolean' ? 'The complaint from Gentilly Gardens remains under review.'
    : S.flags.yvetteAlive
    ? 'A Gentilly Gardens tenant organizer was hospitalized after an overnight attack but is expected to recover.'
    : 'A Gentilly Gardens tenant organizer was found dead early this morning.',
  40: () => typeof S.flags.yvetteAlive !== 'boolean' ? 'The complaint from Gentilly Gardens remains under review.'
    : S.flags.yvetteAlive
    ? 'The reform superintendent has promised a full investigation into the attack on the organizer.'
    : 'The reform superintendent has promised a full accounting of the organizer\u2019s death.',
  41: 'A coordinated raid by city and federal agents hit the 9th District station house before dawn.',
  42: () => S.flags.picouFate === 'killed' ? 'A sergeant named in the raid was killed resisting arrest, officials say.'
    : S.flags.picouFate === 'captured' ? 'A sergeant named in the raid is in custody tonight.'
    : S.flags.picouFate === 'escaped' ? 'A sergeant named in the raid remains at large tonight.'
    : 'Officials have yet to confirm the fate of Sgt. Donnie Picou.',
  43: 'The mayor announced the 9th District will be disbanded and its territory folded into Cypress Avenue Central.'
};

/* ================================================================================================== */
const STAGE2 = [
/* ---- m29 Rookie Blue ---- */
{ id: 'm29', poster: 'quarter', title: 'Rookie Blue', blurb: 'A badge, a partner, and a shift sergeant who talks in suggestions.', start: 'police', glyph: 'T', reward: 400, time: 7.5,
  chapter: card('1993 \u00b7 NEW CRESCENT', 'Act Three', 'Thin Blue Line', 'quarter'),
  steps: [
    { t: 'do', f: () => { S.flags.crewTrust = 50; S.flags.tfConfidence = 50; S.flags.locker = S.flags.locker || []; } },
    say(['VO93', "I signed the papers six months after they forced my uncle out for refusing to look away from a precinct shakedown. The 9th District was the worst house in the city, which is exactly why Reyes's office wanted me in it."],
        ['VO93', "My uncle was Luke. Dalton stood up at my christening on his word \u2014 the cab driver who helped him burn down Dudley's whole Vice operation, boat and all. I grew up on that story at every table in this family."],
        ['SHIFT SGT.', "Out here, 'by the book' is a suggestion, not a title. You'll learn the difference, or you'll transfer, or you'll get hurt. Pick one."],
        ['VO93', "I picked a fourth thing. I didn't tell him about it."]),
    { t: 'do', f: (m, A) => { A.V('cruiser', 'cop', 'police@', { tag: 'PATROL CRUISER' }); } },
    { t: 'enter', v: 'cruiser', txt: 'Take the cruiser out on patrol.' },
    { t: 'go', at: PATROL_LOOP, r: 110, veh: 'cruiser', keep: ['cruiser'], txt: 'Run the patrol loop: Cypress Avenue into Pierce Avenue, into the 9th District.' },
    { t: 'choice', key: 'a3cred', title: 'A credibility check', text: "The shift sergeant is on the radio, asking how you want to log a loitering stop that could go either way.", opts: [
        { k: 'book', label: 'Write it up straight', sub: 'By the book. It will cost you with the house.' },
        { k: 'look', label: 'Let it go, like he would', sub: "Buys you credibility you'll need later." }] },
    { t: 'do', f: m => { if (S.flags.a3cred === 'look') meterDelta(5, 0); else meterDelta(-5, 5); } },
    say(['SHIFT SGT.', "Not bad for a first week, rook. We'll see if it holds."])
  ] },
/* ---- m30 Taking the Envelope ---- */
{ id: 'm30', poster: 'pelican', title: 'Taking the Envelope', blurb: 'The price of staying credible.', start: 'police', glyph: 'T', reward: 300, time: 20.5,
  steps: [
    { t: 'do', f: (m, A) => { A.P('picou', 'civ', BAR, { look: A.look('PICOU'), st: 'idle', invuln: true, label: 'SGT. PICOU' }); } },
    afoot(BAR, 'Walk into the Half Shell Bar, off Breaux Street.'),
    say(['PICOU', "Every rookie in this house takes the envelope his first month. It's not a test you can fail quiet \u2014 only loud."],
        ['PICOU', "You're gonna hear things in this house that sound ugly from the outside. Just remember \u2014 the outside's never had to keep this city from eating itself."]),
    { t: 'choice', key: 'a3env', title: 'Taking the envelope', text: 'Picou slides it across. Refusing outright burns you before you have any cover built. How do you log it for Doucette after?', opts: [
        { k: 'disclose', label: 'Full disclosure to Doucette', sub: "He'll trust the report. The house won't trust you." },
        { k: 'partial', label: 'Partial \u2014 a lie of omission', sub: "The house breathes easier. Doucette files it, and keeps the receipt." }] },
    { t: 'do', f: m => { if (S.flags.a3env === 'disclose') { delete S.flags.a2envelope; meterDelta(-10, 15); } else { meterDelta(10, -5); S.flags.a2envelope = 'partial'; } } },
    { t: 'sayf', f: () => S.flags.a3env === 'partial' ?
      [['VO93', "Two hundred dollars, folded in a bar napkin. I logged it the way I logged everything that month \u2014 carefully, and not quite completely."]] : [] }
  ] },
/* ---- m31 Quiet Word ---- */
{ id: 'm31', poster: 'quarter', title: 'Quiet Word', blurb: "A witness who needs convincing not to see what she saw.", start: 'police', glyph: 'T', reward: 350, time: 21.5,
  steps: [
    { t: 'do', f: (m, A) => { A.V('cruiser', 'cop', 'police@', { tag: 'PATROL CRUISER' }); A.P('witness', 'civ', GARDENS('m31'), { look: A.look('YVETTE'), st: 'idle', invuln: true, label: 'TENANT' }); } },
    { t: 'go', at: kerb(() => GARDENS('m31')), r: 120, veh: 'cruiser', keep: ['cruiser'], txt: 'Drive to a tenant\u2019s unit at Gentilly Gardens, reached via Lock Street.' },
    afoot(() => GARDENS('m31'), 'Go talk to the tenant alone.'),
    { t: 'choice', key: 'a3quiet', title: 'Quiet word', text: 'Picou wants this witness to recant. There\u2019s a line between convincing her and something you can\u2019t take back.', opts: [
        { k: 'press', label: 'Press, right up to the line', sub: 'Convincing enough for Picou, without crossing it.' },
        { k: 'shove', label: 'Push past it', sub: "She'll recant. You'll be hearing yourself say it for a long time." }] },
    { t: 'branch', f: () => S.flags.a3quiet === 'shove', yes: [
        { t: 'do', f: () => { S.flags.cleanHands = false; } }, say(['VO93', "I heard myself say something I couldn't take back, and I knew I wasn't going to be the kind of cop who gets to feel clean about any of this."]) ],
      no: [ { t: 'do', f: () => meterDelta(5, 0) },
        say(['WITNESS', "Tell Picou I didn't see nothing. Tell him I never do."]) ] }
  ] },
/* ---- m32 The Gardens Run ---- */
{ id: 'm32', poster: 'pelican', title: 'The Gardens Run', blurb: "A ride-along with a man who thinks zoning is a kind of honesty.", start: 'police', glyph: 'T', reward: 250, time: 22,
  steps: [
    { t: 'do', f: (m, A) => { A.V('cruiser', 'cop', 'police@', { tag: 'PATROL CRUISER' }); A.P('picou2', 'civ', 'police', { look: A.look('PICOU'), st: 'follow', invuln: true, label: 'SGT. PICOU' }); } },
    { t: 'go', at: kerb(() => GARDENS('m32')), r: 160, veh: 'cruiser', keep: ['cruiser'], withP: 'picou2', txt: 'Drive Picou through Gentilly Gardens, past Castelar Street, to Maurepas\u2019s numbers window.' },
    say(['PICOU', "Every building you see, somebody in my building gets paid. That's not corruption, rook. That's zoning."]),
    { t: 'choice', key: 'a3gardens', title: 'Riding along', text: 'Picou watches the buildings go by, and then he watches you. He is waiting to see what you do with it.', opts: [
        { k: 'nod', label: 'Nod along', sub: "Picou likes a rookie who listens." },
        { k: 'push', label: 'Ask one question too many', sub: "Picou's smile doesn't move, but something behind it does." }] },
    { t: 'do', f: m => { if (S.flags.a3gardens === 'push') meterDelta(-5, 0); } }
  ] },
/* ---- m33 Paper Trail ---- */
{ id: 'm33', poster: 'quarter', title: 'Paper Trail', blurb: 'The evidence room, after hours.', start: 'police', glyph: 'T', reward: 500, time: 23.5,
  steps: [
    { t: 'do', f: (m, A) => { A.V('cruiser', 'cop', 'police@', { tag: 'PATROL CRUISER' }); S.flags.suspicion33 = 0; } },
    afoot(TCH, 'Walk into the Tchoupitoulas House, the 9th District\u2019s own station house.'),
    say(['VO93', "The evidence room introduces a new kind of fear: not getting caught holding a gun, but getting caught holding a camera."]),
    { t: 'collect', keep: ['cruiser'], clean: true, txt: 'Photograph the ledger pages. No police heat.', items: [
        { at: () => TCH(), label: 'EVIDENCE ROOM LEDGER', line: 'The dates match Picou\u2019s overtime slips exactly.', f: () => lock('ledger') } ] },
    { t: 'until', txt: 'Get clear of the station.', f: (m, dt) => {
        const room = TCH(), distance = Math.hypot(P.x - room.x, P.y - room.y);
        const before = S.flags.suspicion33;
        S.flags.suspicion33 = Math.min(100, before + 14 * dt);
        if (before < 100 && S.flags.suspicion33 >= 100) {
          meterDelta(-10, 0);
          G.toast('Somebody noticed the evidence room door. Nobody says a word about it, which is worse.', 4);
        }
        if (S.flags.suspicion33 < 100) G.R.objective += ' Suspicion ' + Math.floor(S.flags.suspicion33) + '%.';
        G.R.meter = { v: distance / (4 * W.T), label: 'DISTANCE FROM STATION', col: '#6fe0d0' };
        return distance >= 4 * W.T; } }
  ] },
/* ---- m34 Yvette's Complaint ---- */
{ id: 'm34', poster: 'pelican', title: "Yvette's Complaint", blurb: 'A formal complaint lands on the front desk.', start: 'police', glyph: 'T', reward: 300, time: 7,
  steps: [
    { t: 'do', f: (m, A) => { A.P('yvette', 'civ', TCH, { look: A.look('YVETTE'), st: 'idle', invuln: true, label: 'YVETTE PRUDHOMME' }); } },
    afoot(TCH, 'Walk up to the front desk at the Tchoupitoulas House.'),
    say(['YVETTE', "I didn't file that complaint for an apology. I filed it so the next mother in Gentilly don't have to."],
        ['VO93', "Picou and Suggs had roughed up her nephew. She wanted it on paper where it couldn't be quietly lost."]),
    { t: 'choice', key: 'a3complaint', title: "Yvette's complaint", text: 'Slow-walk it, or flag it up to Reyes\u2019s office.', opts: [
        { k: 'slow', label: 'Slow-walk it', sub: "It goes in a drawer. The house owes you one." },
        { k: 'flag', label: "Flag it to Reyes's office", sub: "It goes in a file that doesn't get lost. Picou will notice by morning." }] },
    /* NOT locked into S.flags.locker: the Appendix's locker.length gate counts exactly 4 entries, from missions
       5/8/9/12 (ledger, wiretap, suggs-link, handover) \u2014 the slow-walked complaint is tracked as its own flag
       rather than a 5th locker entry, so the 2/3/4-entry thresholds in mission 13 (m41) stay exactly as spec'd. */
    { t: 'do', f: m => { if (S.flags.a3complaint === 'flag') { meterDelta(-10, 15); } else { meterDelta(10, 0); S.flags.suppressedComplaint = true; } } }
  ] },
/* ---- m35 Whisper Campaign ---- */
{ id: 'm35', poster: 'quarter', title: 'Whisper Campaign', blurb: 'Picou starts building a case to discredit her.', start: 'police', glyph: 'T', reward: 400, time: 21,
  steps: [
    { t: 'do', f: (m, A) => { A.V('cruiser', 'cop', 'police@', { tag: 'PATROL CRUISER' }); } },
    { t: 'enter', v: 'cruiser', txt: 'Take the cruiser out to Seawall Boulevard.' },
    { t: 'go', at: CORRIDOR, r: 180, veh: 'cruiser', keep: ['cruiser'], txt: 'Patrol Seawall Boulevard and Shoreline Drive, then head back to the station house.' },
    { t: 'go', at: kerb(TCH), r: 110, veh: 'cruiser', keep: ['cruiser'], txt: 'Return to the Tchoupitoulas House.' },
    { t: 'do', f: (m, A) => { A.P('picou3', 'civ', TCH, { look: A.look('PICOU'), st: 'idle', invuln: true, label: 'SGT. PICOU' }); } },
    afoot(TCH, 'Walk up to Picou.'),
    say(['PICOU', "Funny thing about a leak. Everybody looks guilty once you start looking."]),
    { t: 'choice', key: 'a3whisper', title: 'The confrontation', text: "He's not asking a question. He's reading your face for the answer.", opts: [
        { k: 'steady', label: 'Hold steady, give him nothing', sub: "Fifteen years reading faces, and yours gives him nothing back." },
        { k: 'rattle', label: 'Let him see you rattled', sub: "Just a flicker. Picou doesn't need more than that." }] },
    { t: 'branch', f: () => S.flags.a3whisper === 'rattle', yes: [ { t: 'do', f: () => { meterDelta(-15, 0); S.flags.a3pulled10 = true; } }, say(['VO93', "He saw it. That was the mistake."]) ],
      no: [ { t: 'do', f: () => meterDelta(15, 0) }, say(['VO93', "I gave him nothing. Fifteen years in that house taught him to read a face, but mine had six months of practice he didn't know about."]) ] }
  ] },
/* ---- m36 Static on the Line ---- */
{ id: 'm36', poster: 'quarter', title: 'Static on the Line', blurb: 'A recon van, a signal meter, and a patrol that won\u2019t stay away.', start: 'police', glyph: 'T', reward: 450, time: 1.5,
  steps: [
    { t: 'do', f: (m, A) => { S.flags.signal = 0; A.V('reconvan', 'van', 'police@', { tag: 'RECON VAN', a: 0 }); } },
    say(['VO93', "Doucette wanted a wiretap on the stash house, not a confession. The recon van was supposed to be invisible. In this neighborhood, nothing parked for ten minutes was invisible."],
        ['VO93', "Landry ran a patrol past Chandler Street like clockwork. Every pass was a coin flip I hadn't agreed to make."]),
    { t: 'enter', v: 'reconvan', txt: 'Take the recon van to the stash house block off Chandler Street, near Front Levee Street.' },
    { t: 'go', at: kerb(STASH), r: 130, stop: true, veh: 'reconvan', keep: ['reconvan'], txt: 'Park the recon van near the stash house.' },
    say(['VO93', "I killed the engine and watched the needle twitch, like it was trying to decide whether it trusted me either."]),
    { t: 'do', f: (m, A) => {
        m.tapKerb = kerb(STASH)();
        const cop = A.P('landryPatrol', 'cop', off(STASH, 12 * W.T, 0), { wpn: 'fist', label: "LANDRY'S PATROL", group: 'landryPatrol', speed: 32 });
        cop.tx = STASH().x; // Start the sidewalk pass when recording begins.
      } },
    { t: 'until', keep: ['reconvan'], at: m => P.car === m.v.reconvan ? m.tapKerb : m.v.reconvan,
      txt: 'Stay parked in the recon van.', f: (m, dt) => {
        const v = m.v.reconvan, p = m.tapKerb, aboard = P.car === v;
        const near = aboard && Math.hypot(v.x - p.x, v.y - p.y) < 130 + G.KERB_REACH;
        const parked = near && Math.hypot(v.vx, v.vy) < 5;
        S.flags.signal = Math.max(0, Math.min(60, S.flags.signal + (parked ? 6 : -4) * dt));
        G.R.meter = { v: S.flags.signal / 60, label: 'SIGNAL', col: '#6fe0d0' };
        if (!near) {
          G.R.objective = aboard ? 'Return to the stash house.' : 'Get back in the recon van.';
          m.st.t = 0; // The 50-second attempt starts over when Theo returns.
          return false;
        }
        if (!parked || S.flags.signal < 12) return false; // Even a partial tap needs two seconds of signal.
        const patrol = alive('landryPatrol').some(g => Math.hypot(g.x - v.x, g.y - v.y) < 220);
        if (patrol) { meterDelta(-5, 0); lock('wiretap-partial'); G.toast('A cruiser clocked the van. The tap is too thin to use alone.', 4); return true; }
        if (m.st.t > 50 && S.flags.signal < 60) { lock('wiretap-partial'); G.toast('Signal never held. Doucette: "Too thin to use alone."', 4); return true; }
        if (S.flags.signal >= 60) { lock('wiretap'); return true; }
        return false; } }
  ] },
/* ---- m37 The Diner Job ---- */
{ id: 'm37', poster: 'pelican', title: 'The Diner Job', blurb: 'A 911 call, and a scene nobody in the house wants worked.', start: 'police', glyph: 'T', reward: 400, time: 2,
  steps: [
    { t: 'do', f: (m, A) => { A.V('cruiser', 'cop', 'police@', { tag: 'PATROL CRUISER' }); A.P('landry', 'civ', DINER, { look: A.look('LANDRY'), st: 'idle', invuln: true, label: 'CAPT. LANDRY' }); } },
    { t: 'go', at: kerb(DINER), r: 120, veh: 'cruiser', keep: ['cruiser'], txt: 'Respond to the 911 call at the 24-hour diner on Crown Street, near the Crown Street Ferry landing.' },
    afoot(DINER, 'Walk into the diner.'),
    say(['VO93', "Suggs and a civilian associate had robbed the place and it had spiraled into a triple homicide \u2014 one of them an off-duty officer who'd been working security and recognized him."],
        ['LANDRY', "Process it the way I taught you, Villere. Nice and clean."],
        ['VO93', "I'd heard that song before, secondhand. Dudley told his own captain the same thing once, on a boat that burned to the waterline for it. Landry sounded exactly as sure of himself."]),
    { t: 'choice', key: 'a3diner', title: 'Processing the scene', text: 'The first hard link between Suggs and the Maurepas Syndicate is sitting on this table, and Landry is watching you bag it.', opts: [
        { k: 'plant', label: 'Log it quietly, exactly as taught', sub: "Clean paperwork. Landry never blinks. Doucette gets what he needs without ever knowing how." },
        { k: 'act', label: 'Move on Suggs right now', sub: "Landry's hand goes for his radio before you finish the sentence." }] },
    { t: 'branch', f: () => S.flags.a3diner === 'act', yes: [ { t: 'do', f: () => blow("You went for Suggs in front of Landry. The house knows now.") } ],
      no: [ { t: 'do', f: () => { meterDelta(5, 10); lock('suggs-link'); } }, say(['VO93', "I processed it exactly the way he taught me, and I hated how easy that had gotten."]) ] }
  ] },
/* ---- m38 Burn Notice ---- */
{ id: 'm38', poster: 'quarter', title: 'Burn Notice', blurb: 'A loyalty test for the whole shift.', start: 'police', glyph: 'T', reward: 500, time: 3,
  /* shown by promptRetry (main.js) in place of the stock line when the job was blown at the trust gate below: the
     only way back up is the pawn shop's "Pay a Snitch in the House" row (ui.js drawSnitch), so say so, in-world. */
  retryText: () => (S.flags.crewTrust | 0) < 25 ? 'Nobody on that shift will vouch for you: crew trust stands at ' + (S.flags.crewTrust | 0) + ', and Picou wants to see 25 before he stops counting your answers. The man behind the counter at Bayou Pawn & Tackle knows somebody in the house. Ask him to Pay a Snitch in the House, forty dollars a point, then walk back into the station.' : null,
  steps: [
    { t: 'until', txt: 'The whole shift is waiting in the locker room.', f: () => { if ((S.flags.crewTrust | 0) < 25) { blow('Picou made you for a cop that writes things down.'); return false; } return true; } },
    { t: 'do', f: (m, A) => { A.P('picou4', 'civ', TCH, { look: A.look('PICOU'), st: 'idle', invuln: true, label: 'SGT. PICOU' }); } },
    afoot(TCH, 'Walk into the locker room and motor pool at the Tchoupitoulas House.'),
    say(['PICOU', "Everybody's got a price, rook. I ain't worried about yours. I'm worried about the day you forget you already took it."]),
    { t: 'choice', key: 'a3burn', title: 'The gauntlet', text: 'Picou has the whole shift watching your face. Whatever you give him now, he keeps.', opts: [
        { k: 'hold', label: 'Give the house exactly what it expects', sub: 'Laugh when they laugh. Owe what they owe.' },
        { k: 'slip', label: 'Hesitate, just for a second', sub: 'Half a second is a long time in a room full of cops.' }] },
    { t: 'branch', f: () => S.flags.a3burn === 'slip', yes: [ { t: 'do', f: () => blow('You hesitated half a second too long. Burned.') } ],
      no: [ say(['VO93', "I passed, the way you pass a test you've already decided to fail the men giving it."]) ] }
  ] },
/* ---- m39 The Hit ---- */
{ id: 'm39', poster: 'pelican', title: 'The Hit', blurb: "Picou orders Yvette's murder to kill the complaint for good.", start: 'police', glyph: 'T', reward: 600, time: 4,
  steps: [
    { t: 'do', f: (m, A) => { A.V('cruiser', 'cop', 'police@', { tag: 'PATROL CRUISER' }); A.P('yvette2', 'civ', GARDENS('m39'), { look: A.look('YVETTE'), st: 'idle', invuln: true, label: 'YVETTE PRUDHOMME' }); S.flags.hitRace = 0; } },
    say(['PICOU', "This was never about her. It's about everybody watching what happens to people who talk."]),
    { t: 'choice', key: 'a3hit', title: 'The hit', text: "Picou's people are already on their way to Yvette's apartment at Gentilly Gardens. Call Doucette's extraction team and race them there, or say nothing and go through her door yourself.", opts: [
        { k: 'race', label: "Call it in and race Doucette's team there", sub: 'A hallway full of federal jackets. Nobody has to draw.' },
        { k: 'fight', label: 'Go in yourself, alone', sub: 'Nobody hears it on a radio. If a gun comes out in that apartment, it is on you.' }] },
    { t: 'do', f: m => { m.hitDriveStart = performance.now(); m.hitDrivePauseMs = G.pauseAccumMs || 0; } },
    { t: 'go', at: kerb(() => GARDENS('m39')), r: 140, veh: 'cruiser', keep: ['cruiser'], stop: true, txt: "Stop the cruiser near Yvette's apartment at Gentilly Gardens." },
    { t: 'do', f: m => { S.flags.hitRace = (performance.now() - m.hitDriveStart - ((G.pauseAccumMs || 0) - m.hitDrivePauseMs)) / 1000; } },
    { t: 'until', foot: true, at: () => GARDENS('m39'), txt: "Go to Yvette's door on foot.", f: m => {
        const door = GARDENS('m39');
        if (P.car || G.ferry || G.streetcarRide84 || P.dead || G.downing ||
            Math.hypot(P.x - door.x, P.y - door.y) >= 46) {
          m.st.footStart = null;
          return false;
        }
        if (m.st.footStart == null) m.st.footStart = m.st.t;
        const elapsed = m.st.t - m.st.footStart;
        G.R.objective = "Stay at Yvette's door on foot. " + Math.ceil(14 - elapsed) + 's';
        if (elapsed >= 14) { const drive = S.flags.hitRace || 10, swing = Math.max(-1, Math.min(1, (drive - 10) / 10)) * .05;
          const lethal = S.flags.a3hit === 'fight' && Math.random() < (.15 + swing);
          S.flags.yvetteAlive = !lethal;
          S.flags.lethalM39 = lethal;
          if (lethal) meterDelta(0, -20);
          if (G.HEADLINES) G.HEADLINES[39] = lethal
            ? HEAD[39]
            : ['Gentilly Gardens Organizer Survives Attack', 'Yvette Prudhomme Filed Complaint Against Sergeant'];
          return true; } return false; } },
    { t: 'branch', f: () => S.flags.yvetteAlive, yes: [ say(['VO93', "We got there first. She lived. It was the only clean thing I did that whole year."]) ],
      no: [ say(['VO93', "We were seconds too slow. I have replayed those seconds more times than I've replayed anything."]) ] }
  ] },
/* ---- m40 What's Left of Her ---- */
{ id: 'm40', poster: 'quarter', title: "What's Left of Her", blurb: 'The handover decision.', start: 'police', glyph: 'T', reward: 300, time: 7,
  steps: [
    { t: 'do', f: (m, A) => { A.V('cruiser', 'cop', 'police@', { tag: 'PATROL CRUISER' }); A.P('reyes', 'civ', HQ, { look: A.look('REYES'), st: 'idle', invuln: true, label: 'SUPT. REYES' }); } },
    { t: 'go', at: kerb(HQ), r: 120, veh: 'cruiser', keep: ['cruiser'], txt: "Drive to Cypress Avenue Central \u2014 Reyes's office, NCPD HQ." },
    afoot(HQ, "Walk up to Reyes's office."),
    say(['REYES', "I didn't come here to make friends in that building. I came here to make sure there's a building left worth saving."]),
    { t: 'choice', key: 'a3handover', title: 'The handover', text: "Reyes wants everything you have put away since the academy. How much of it she can move on depends on how far Doucette's people still believe your reports.", opts: [
        { k: 'full', label: 'Hand over everything', sub: "She'll move on the whole thing \u2014 if she believes you." },
        { k: 'partial', label: 'Hand over what you can justify', sub: "Enough to act on. Not enough to finish it." }] },
    { t: 'do', f: m => { if (S.flags.a3handover === 'full' && (S.flags.tfConfidence | 0) >= 25) { lock('handover'); } else { S.flags.a3handover = 'partial'; G.toast('Doucette: "I can\u2019t sell the rest of this upstairs yet."', 4); } }
      },
    { t: 'do', f: () => { if (G.HEADLINES) G.HEADLINES[40] = S.flags.yvetteAlive === true
        ? [HEAD[40][0], 'Inquiry Into Attack on Yvette Prudhomme']
        : S.flags.yvetteAlive === false ? HEAD[40]
        : ['Gentilly Gardens Complaint Under Review', '9th District Faces Questions']; } }
  ] },
/* ---- m41 Full Weight ---- */
{ id: 'm41', poster: 'pelican', title: 'Full Weight', blurb: 'A coordinated raid on the Tchoupitoulas House.', start: 'police', glyph: 'T', reward: 1500, time: 2.5,
  steps: [
    { t: 'do', f: (m, A) => { A.P('landry2', 'goon', TCH, { wpn: 'pistol', label: 'CAPT. LANDRY', group: 'raid', hostile: true, hp: 110 }); [0, 1, 2].forEach(i => A.P('inner' + i, 'goon', off(TCH, 60 * (i - 1), 40), { wpn: 'pistol', label: "LANDRY'S INNER CIRCLE", group: 'raid', hostile: true, hp: 80 })); } },
    say(['LANDRY', "Villere. Tell me you're not part of this."],
        ['VO93', "I didn't answer him. Some questions you let sit so the silence can answer them for you."]),
    afoot(TCH, 'Move in on the Tchoupitoulas House from the inside.'),
    { t: 'kill', g: 'raid', txt: "Landry and his inner circle are not coming out quietly. Put them down." },
    { t: 'do', f: m => { const n = (S.flags.locker || []).length;
        // The evidence decides the case against the house. Read the captain's fate
        // from the mission reference even if his body has already left G.peds.
        const killed = m.p.landry2.st === 'dead';
        if (n >= 4) { S.flags.raidOutcome = 'full'; }
        else if (n >= 2) { S.flags.raidOutcome = 'partial'; G.toast('Reyes: "It\u2019s not enough to touch Maurepas."', 5); }
        else { S.flags.raidOutcome = 'disrupted'; G.toast('The house is rattled tonight. By Monday it will be the same house.', 5); }
        S.flags.landryFate = killed ? 'killed' : S.flags.raidOutcome === 'full' ? 'convicted' : S.flags.raidOutcome === 'partial' ? 'indicted' : 'reassigned';
        if (G.HEADLINES) G.HEADLINES[41] = killed ? [HEAD[41][0], 'Captain Landry Killed in Raid'] : HEAD[41]; } },
    { t: 'sayf', f: () => S.flags.landryFate === 'killed' ? [] :
        [['LANDRY', "Reyes's office owns tonight. That doesn't mean she owns tomorrow."]] },
    { t: 'sayf', f: m => {
        // Insert a speech-free card on this run only. Keep the normal Skip Scene chain.
        if (S.flags.raidOutcome === 'full' && S.flags.landryFate === 'killed') {
          m.steps.splice(m.i + 1, 0, card('FULL WEIGHT', 'The Evidence Locker', 'Every name in that locker just became a subpoena.', 'river'));
          return [];
        }
        return S.flags.raidOutcome === 'full'
          ? [['DOUCETTE', "Every name in that locker just became a subpoena. Landry's lawyer already knows it."]]
          : S.flags.raidOutcome === 'partial'
            ? [['DOUCETTE', "It's enough to break the house. It isn't enough to touch Maurepas."]]
            : [['DOUCETTE', "We scattered them. Scattered isn't the same as gone."]]; } },
    { t: 'choice', key: 'a3maurepas', title: 'Maurepas', text: 'Maurepas is in a holding room upstairs, offering everything he has on the house. Charge him with the cops he paid, or let him walk on his testimony.', opts: [
        { k: 'take', label: 'Take Maurepas down too', sub: 'The whole arrangement, badge and bagman. It only sticks if your evidence does.' },
        { k: 'deal', label: 'Let him walk for testimony', sub: 'The cops fall. He opens again under a different name.' }] }
  ] },
/* ---- m42 Thin Blue Line ---- */
{ id: 'm42', poster: 'quarter', title: 'Thin Blue Line', blurb: 'Picou goes rogue rather than be arrested.', start: 'police', glyph: 'T', reward: 1200, time: 1,
  steps: [
    { t: 'do', f: (m, A) => { S.flags.picouFate = null; A.V('cruiser', 'cop', 'police@', { tag: 'PATROL CRUISER' });
        const c = m.v.cruiser, R = picouRoute({ x: c.x, y: c.y });
        if (!R) return blow("Picou's route is blocked.");
        const a = R.pts[0], b = R.pts[1];
        const v = A.V('picouCar', 'sedan', a, { tag: "PICOU'S SEDAN", color: '#2a2a2a', route: R, a: Math.atan2(b.y - a.y, b.x - a.x) });
        v.locked = "That's Picou's sedan."; v.hp = 300; } },   // sturdy enough that a traffic scrape at speed does not end the run for him
    say(['PICOU', "This was never about her."]),
    { t: 'enter', v: 'cruiser', txt: 'Get in the patrol cruiser.' },
    { t: 'do', f: m => { const v = m.v.picouCar; v.ai = 'route'; v.driver = true; } },
    { t: 'until', keep: ['cruiser'], at: m => P.car === m.v.cruiser ? m.v.picouCar : m.v.cruiser,
      txt: "Stay on Picou's sedan. He is running for Seawall Boulevard and Shoreline Drive.", f: picouRun },
    // Resolve the hit before checking whether Theo needs to approach on foot.
    { t: 'until', at: m => m.p.picou5, txt: "Take Picou alive: swap weapons to Sic 'Em and let Gumbo put him down, or use your fists. A bullet ends it the other way, and Doucette answers for it.", f: m => {
        const p = m.p.picou5, st = m.st, MM = G.M;
        if (!p) { blow('You lost Picou.'); return false; }
        if (MM) { MM.stepMarkers.length = 0; MM.stepBlips.push({ x: p.x, y: p.y, col: '#ff5a4a', shape: 'sm' }); }
        const g = G.gumbo, lethal = p.st === 'dead' || p.shotDown;
        // A low-speed knockdown leaves at least one real HP. A later jab can finish it.
        if (!lethal && p.st === 'down' && !st.down) p.hp = Math.max(p.hp, PICOU_RES + 1);
        st.down = p.st === 'down';
        if (!lethal && p.hp > PICOU_RES) {
          if (P.car || G.ferry || Math.hypot(P.x - p.x, P.y - p.y) > 100) {
            G.R.objective = P.car || G.ferry ? 'Get out and approach Picou on foot.' : 'Get closer to Picou.'; return false;
          }
          if (!st.ready) {
            st.ready = st.t;
            if (g && !g.gone) { g.x = P.x + 24; g.y = P.y + 16; g.inCar = false; g.st = 'follow'; }
          }
          if (st.t - st.ready > 1.5) p.alert = true;
          return false;
        }
        const dog = !!(g && g.sicTarget === p);
        if (G.cancelGumboSic) G.cancelGumboSic();
        m.picouFate = lethal ? 'killed' : 'captured';
        if (lethal) {
          if (p.st !== 'dead') G.hurtPed(p, 1e6, false, P.x, P.y);
          G.toast(p.shotDown ? 'Picou is dead. Doucette will be explaining that round all winter.' : 'Picou is dead.', 5);
        } else { p.hp = 1; p.prev = 'idle'; p.st = 'down'; p.t = 600; p.vx = p.vy = 0; p.hostile = false; p.alert = false; p.wpn = null; p.invuln = true;
          G.toast(dog ? 'Gumbo has him by the gun arm, face down on the pavement. Picou is yours.' : 'Picou is face down on the pavement with your knee in his back. He is yours.', 5); }
        return true; } },
    { t: 'wait', s: 3.5, txt: '' },
    { t: 'do', f: m => {
        // The wait can still fail. Commit the result and penalty together after it.
        if (m.picouFate) S.flags.picouFate = m.picouFate;
        if (m.picouFate === 'killed') meterDelta(0, -25);
        if (G.HEADLINES) G.HEADLINES[42] = S.flags.picouFate === 'captured'
          ? ['Sgt. Picou Taken Into Custody', '9th District Inquiry Continues']
          : S.flags.picouFate === 'killed'
            ? ['Sgt. Picou Killed After Pursuit', '9th District Inquiry Continues']
            : S.flags.picouFate === 'escaped' ? HEAD[42]
            : ['9th District Inquiry Continues', 'No Official Word on Sgt. Picou']; } }
  ] },
/* ---- m43 Neutral Ground (Epilogue) ---- */
{ id: 'm43', poster: 'pelican', title: 'Neutral Ground (Epilogue)', blurb: 'What the year cost, and what it bought.', start: 'police', glyph: 'T', reward: 0, time: 8,
  steps: [
    { t: 'do', f: (m, A) => { A.P('aucoin', 'civ', HQ, { look: A.look('AUCOIN'), st: 'idle', invuln: true, label: 'MAYOR AUCOIN' }); } },
    say(['REYES', "I came into that building promising to make it worth trusting again. Whether I did is for you to decide, not me."]),
    { t: 'sayf', f: () => typeof S.flags.yvetteAlive !== 'boolean' ? [] : (S.flags.yvetteAlive ? [['YVETTE', "I filed that complaint so the next mother in Gentilly don't have to. Looks like maybe she won't."]] : [['AUCOIN', "This city owes her the truth, and I intend for it to get one."]]) },
    { t: 'sayf', f: () => { const lf = S.flags.landryFate;
        if (lf === 'killed') {
          const m = G.M.cur;
          m.steps.splice(m.i + 1, 0, card('9TH DISTRICT', 'Captain Landry', 'Killed in the raid. He never stood trial.', 'wake'));
          return [];
        }
        return [['VO93', lf === 'convicted' ? "Landry went down with the house he built. A jury didn't need long."
          : lf === 'indicted' ? "Landry was indicted, out on bond, and still finding reporters who'd print his version."
          : "Landry got reassigned to a desk at Cypress Avenue Central \u2014 same pension, different door. Some lines don't bend. That one just moved."]]; } },
    { t: 'sayf', f: m => {
        const pf = S.flags.picouFate;
        if (pf === 'captured') return [['VO93', "Picou's in a cell at Cypress Avenue, waiting on a lawyer and a judge who both already know how this ends."]];
        if (pf === 'escaped') return [['VO93', "Picou's still out there somewhere. New Crescent's a small town to disappear in, but he's managing it."]];
        if (pf === 'killed') m.steps.splice(m.i + 1, 0,
          card('9TH DISTRICT', 'Sgt. Donnie Picou', 'Killed at the end of the pursuit.', 'wake'));
        return []; } },
    { t: 'sayf', f: () => [['DOUCETTE', (S.flags.locker || []).includes('suggs-link')
        ? "Suggs is a name in an indictment now, not a rumor on a bar napkin. Whatever's left of him, it's public."
        : "Suggs is still a ghost on paper. Somebody in that house made sure of it."]] },
    { t: 'sayf', f: () => [['VO93', (S.flags.a3env ?? S.flags.a2envelope) === 'partial'
        ? "Two hundred dollars in a bar napkin, my first month. I never did tell Doucette the whole truth on that one, not even now."
        : "I told Doucette the truth about that envelope my first month. It didn't make the job easier. It made it mine."]] },
    { t: 'sayf', f: () => [['REYES', S.flags.suppressedComplaint
        ? "We found Yvette's complaint in a drawer, in the sergeant's own handwriting. Buried, not destroyed. He wasn't even smart about it."
        : "Yvette's complaint is the first page of the file that buried this house. She filed it so somebody would have to look."]] },
    { t: 'sayf', f: () => { const took = S.flags.a3maurepas === 'take', full = S.flags.raidOutcome === 'full';
        if (took && full) return [['DOUCETTE', "Maurepas went down with the rest of them. First time in this city a syndicate boss and the badges protecting him got read the same charges off the same sheet."],
            ['VO93', "We did it with paper, and it held. That's the part nobody back home is going to believe.", 'caption']];
        if (took) return [['DOUCETTE', "We went after Maurepas anyway. The locker wasn't thick enough to make it stick \u2014 his lawyers had him out before the ink on the warrant dried."],
            ['VO93', "I wanted it to mean something, reaching for him. Mostly it just told him exactly how little we actually had."]];
        return [['REYES', "Maurepas walked, in exchange for everything he had on the house. The cops fall. He'll be running a different name out of a different block inside a year."],
            ['VO93', "Picou's generation of this costs itself. Maurepas's generation just changes its paperwork and keeps the lights on."]]; } },
    { t: 'branch', f: () => (S.flags.crewTrust | 0) >= 70 && (S.flags.tfConfidence | 0) >= 70 && S.flags.raidOutcome === 'full', yes: [
        card('STAGE TWO \u00b7 THE END', 'Full and Fair', 'a department New Crescent can trust', 'title') ],
      no: [ { t: 'branch', f: () => S.flags.raidOutcome === 'disrupted', yes: [
          card('STAGE TWO \u00b7 THE END', 'Disrupted, Not Dismantled', 'the Gardens, under a different name', 'title') ],
        no: [ { t: 'branch', f: () => S.flags.cleanHands === false, yes: [
              card('STAGE TWO \u00b7 THE END', 'Costly, Not Clean', "he crossed a line he can't un-cross", 'title') ],
            no: [ card('STAGE TWO \u00b7 THE END', 'Clean but Costly', 'trusted by no one, believed by enough', 'title') ] } ] } ] }
  ] }
];

/* ================= dev save point : ?stage2 in the URL, or window.G.debug.jumpStage2() ================= */
G.jumpStage2 = function () {
  const i = (G.MISSIONS || []).findIndex(d => d.id === 'm29');
  if (i < 0) { console.warn('jumpStage2: m29 not found \u2014 missions_29_43.js did not load'); return; }
  S.mi = i; S.flags.crewTrust = 50; S.flags.tfConfidence = 50; S.flags.locker = S.flags.locker || [];
};

/* ================= hand-off ================= */
A2.STAGE2 = STAGE2; A2.HEADLINES2 = HEAD; A2.NEWS2 = NEWS;
if (G.MISSIONS && !G.MISSIONS.some(d => d.id === 'm29')) {
  for (const d of STAGE2) G.MISSIONS.push(d);
  if (G.HEADLINES) Object.assign(G.HEADLINES, HEAD);
  if (G.X2 && G.X2.radio_news) Object.assign(G.X2.radio_news, NEWS);
}
})();
