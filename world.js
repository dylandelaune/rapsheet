/* RAP SHEET: NEUTRAL GROUND — world.js : the city of NEW CRESCENT, Louisiana, 1984, as a tile map.
   A fictional city on the real bones of New Orleans. The layout is "unrolled along the river": lake at the top,
   the Mississippi's crescent along the bottom, the West Bank below it, uptown to the left, downriver to the right.
   The old quarter and the faubourg behind it are drawn to their true proportions (rotated 38 degrees so their grid is
   axis-aligned); the other districts' grids, which really sit at other angles, are straightened onto the same axes.
   Building density, height and footprint size per block are sampled from OpenStreetMap data (src/realmap.js,
   built by tools/build_realmap.py). Street layout derived from OpenStreetMap data (c) OpenStreetMap contributors. */
(function () {
'use strict';
const G = window.G = window.G || {};
const T = 48, MW = 416, MH = 190;   // tile size in world units. Was 32: raised 1.5x so every lot, house and block is wider and deeper beside the same-size people, cars and storeys.
const SHIFT = MW - 368;
const WEST_MEDIANS = SHIFT === 48 ? [['V', 22, 25, 22, 77, 'grove']] : [];
// West bank, west to east: Bayou Lanterne (swamp) x0..LL_X0-1 | Last Light x LL_X0..LL_X1 | Chicory Bend | Couronne Point.
// LLX = how far Last Light's grid sits east of where it was first drawn (x4-43); its block keys below add LLX.
const LLX = 66, LL_X0 = 4 + LLX, LL_X1 = 43 + LLX, CAMP_X = 30;
const CITY = 'New Crescent';
const TT = {WATER:0,ROAD:1,WALK:2,BLD:3,GRASS:4,PLAZA:5,TOMB:6,BRIDGE:7,WHARF:8,SWAMP:9,DIRT:10,TRACK:11,LOT:12,LEVEE:13,SAND:14,POND:15,FREE:255};
const tiles = new Uint8Array(MW * MH).fill(TT.FREE);
const riverMask = new Uint8Array(MW * MH);
const zone = new Uint8Array(MW * MH);            // district id per tile
const ow = new Uint8Array(MW * MH);              // one-way direction + 1 on boulevard carriageways (0 at intersections)
const owl = new Uint8Array(MW * MH);             // same, kept through intersections (lane keeping)
const sH = new Int16Array(MW * MH), sV = new Int16Array(MW * MH);   // street index + 1 covering each tile
const vIdx = new Int16Array(MW).fill(-1), hIdx = new Int16Array(MH).fill(-1);
const VX = [], HY = [];
const BASE_BRX = 105, BRX = BASE_BRX + SHIFT;     // the bridge / expressway column
let bridge84 = null;
function planBridge84() {
  const l = BRX, r = BRX + 1;
  const onSpan = y => tileAt(l, y) === TT.BRIDGE || tileAt(r, y) === TT.BRIDGE;
  let first = 0;
  while (first < MH && !onSpan(first)) first++;
  if (first === MH) return null;
  let last = first;
  while (last + 1 < MH && onSpan(last + 1)) last++;
  const junction = y => roadLike(tileAt(l - 1, y)) || roadLike(tileAt(r + 1, y));
  while (first <= last && junction(first)) first++;
  while (last >= first && junction(last)) last--;
  if (last <= first) return null;
  // Extra clearance at each shore (entrance) end: the first/last BRIDGE tile row sits
  // just ~1-2 tiles past the cross-street intersection there (Lafourche St / La Beauvent Dr
  // at the near/north end, the West Bank Expressway at the south end), so the junction trim
  // above isn't enough to keep the truss tower clear of either approach. Push the truss/tower
  // extent (z0/z1) further from both entrances without moving the deck/roadway tiles
  // themselves, which are placed independently by V('bridge', ...) in realmap.js and
  // unaffected by this.
  const NEAR_SETBACK = 3;
  first = Math.min(last - 1, first + NEAR_SETBACK);
  last = Math.max(first + 1, last - NEAR_SETBACK);
  const z0 = first * T + 4, z1 = (last + 1) * T - 4;
  const n = 4 * Math.max(2, Math.round((z1 - z0) / 240));
  const rampN = Math.max(1, Math.round(n * .08)); // nodes over which the deck tapers down to grade at each landing
  const nodes = [];
  for (let i = 0; i <= n; i++) {
    const u = Math.min(i, n - i) / n;
    const k = Math.max(0, 1 - 5 * Math.abs(u - .25));
    let h = 66 + 168 * k * k * k; // v2: cubed (not squared) falloff reads as a defined tower peak
                                  // rather than a smooth gentle hump; taller peak (236 vs prior 150)
                                  // gives the cantilever towers real visual dominance over the deck.
    const edge = Math.min(i, n - i); // ramp the last few nodes at each end down toward the street, but
    const LANDING_FLOOR = 52; // doubled clearance floor so a box truck reads as clearing the opening
                               // overhead clearance from the low driving camera, not a wall across the road
    if (edge < rampN) h = LANDING_FLOOR + (h - LANDING_FLOOR) * (edge / rampN);
    nodes.push({
      z: z0 + (z1 - z0) * i / n,
      h,
      tower: 4 * i === n || 4 * i === 3 * n
    });
  }
  const B = {
    z0, z1, nodes,
    sides: [l * T - 4, (r + 1) * T + 4],
    walk: null, bars: []
  };
  const land = new Set([TT.WALK, TT.WHARF, TT.PLAZA, TT.LEVEE, TT.GRASS]);
  const usable = t => t === TT.WATER || land.has(t);
  for (const s of [-1, 1]) {
    const x = s < 0 ? l - 1 : r + 1;
    function landing(edge, step) {
      for (let i = 0; i < 4; i++) {
        const y = edge + i * step;
        if (y < first || y > last || !usable(tileAt(x, y))) break;
        if (land.has(tileAt(x, y)) && land.has(tileAt(x + s, y)) && land.has(tileAt(x + 2 * s, y))) return {y, out: s};
      }
      return null;
    }
    const a = landing(first, 1), b = landing(last, -1);
    if (!a || !b || b.y - a.y < 3) continue;
    let ok = true;
    for (let y = a.y; y <= b.y; y++) {
      if (!usable(tileAt(x, y))) { ok = false; break; }
    }
    if (!ok) continue;
    for (let y = a.y; y <= b.y; y++) tiles[idx(x, y)] = TT.WALK;
    for (const end of [a, b]) {
      tiles[idx(x + s, end.y)] = TT.WALK;
      tiles[idx(x + 2 * s, end.y)] = TT.WALK;
    }
    const cx = (x + .5) * T + 2 * s;
    B.walk = {
      x, s, cx, a, b,
      inner: B.sides[s < 0 ? 0 : 1],
      outer: cx + s * (T / 2 - 3),
      lo: (a.y + .5) * T, hi: (b.y + .5) * T
    };
    break;
  }
  if (!B.walk) console.warn('Bridge 84: no clear path to both banks');
  function bar(x, y, z, X, Y, Z, d, color, solid = false) {
    B.bars.push({x, y, z, X, Y, Z, d, color, solid});
  }
  const dark = 0x4e626e, light = 0x91a4ad, steel = 0x718893;
  const [west, east] = B.sides, w = B.walk;
  for (const x of B.sides) {
    bar(x, 3.5, z0, x, 3.5, z1, 7, dark, true);
    for (let i = 0; i <= n; i++) {
      const p = nodes[i], q = nodes[i + 1];
      bar(x, 0, p.z, x, p.h, p.z, p.tower ? 16 : 5, steel, true); // v2: tower post thickened 10->16
      if (p.tower) bar(x, 0, p.z, x, 13, p.z, 18, dark, true); // v2: anchor cable 11->18
      if (!q) continue;
      bar(x, p.h, p.z, x, q.h, q.z, 6, light);
      const a = i % 2 ? q : p, b = i % 2 ? p : q;
      // v2: X-bracing scales with how close this panel is to a tower (taller member = thicker brace),
      // instead of a flat d=4 everywhere, so the truss reads heavier near the towers and lighter
      // out toward midspan/anchor ends — a real varied member silhouette, not uniform boxy beams.
      const braceD = 4 + 6 * Math.max(0, (Math.max(p.h, q.h) - 66) / 170);
      bar(x, 4, a.z, x, b.h, b.z, braceD, steel, true);
      if (p.tower || q.tower) bar(x, 4, b.z, x, a.h, a.z, braceD, dark, true);
    }
  }
  for (let i = 0; i <= n; i++) {
    const p = nodes[i], q = nodes[i + 1];
    bar(west, p.h, p.z, east, p.h, p.z, p.tower ? 8 : 4, steel);
    if (q) {
      bar(west, p.h, p.z, east, q.h, q.z, 2.5, light);
      bar(east, p.h, p.z, west, q.h, q.z, 2.5, light);
    }
    if (p.tower) {
      bar(west, 65, p.z, east, 65, p.z, 5, dark);
      bar(west, 65, p.z, east, p.h, p.z, 4, light);
      bar(east, 65, p.z, west, p.h, p.z, 4, light);
    }
  }
  if (w) {
    const x = w.outer, u = w.lo + T / 2, v = w.hi - T / 2;
    for (const z of [w.lo - T / 2 + 4, w.hi + T / 2 - 4])
      bar(w.inner, 3, z, w.outer + w.s * T, 3, z, 5, dark, true);
    bar(x, 9, u, x, 9, v, 3.5, steel, true);
    bar(x, 4, u, x, 4, v, 2, light);
    for (let z = u; z <= v; z += T) bar(x, 0, z, x, 9, z, 3, dark);
    for (const z of [u, v]) for (const dx of [-9.5, 9.5])
      bar(w.cx + dx, 0, z, w.cx + dx, 10, z, 4, 0xe0ab45, true);
  }
  return B;
}

function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* ---- the river: north (east-bank) and south (west-bank) bank lines, tile y per tile x ---- */
const BN = [[0,143],[100,143],[112,146],[130,149],[150,148],[164,142],[178,132],[186,130],[200,128],[232,127],[270,127],[300,131],[330,138],[362,146],[368,146]];
const BS = [[0,164],[100,165],[130,168],[155,165],[176,154],[190,148],[268,148],[300,152],[330,158],[362,166],[368,166]];
function lerpPts(P, x) { for (let k = 1; k < P.length; k++) if (x <= P[k][0]) { const a = P[k - 1], b = P[k]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return P[P.length - 1][1]; }
// The first 48 columns form a trial upriver bend. Keep the old bank coordinates intact at the join.
if (SHIFT === 48) {
  for (const points of [BN, BS]) for (const p of points) p[0] += SHIFT;
  BN.unshift([0,113], [8,114], [16,119], [32,135], [40,141]);
  // The swamp is the last land upriver; the bank then swells north into the point Last Light sits on (x70-97)
  // and falls back to the old line by x114. From x89 on this is the old bend profile moved east by LLX.
  BS.shift();
  BS.unshift([0,134], [8,139], [16,147], [32,161], [40,163], [50,163], [60,160], [70,153], [89,153], [98,161], [106,163], [114,164]);
} else if (SHIFT !== 0) {
  throw new RangeError('No bank profile for this width');
}
const bnA = new Int16Array(MW), bsA = new Int16Array(MW);
for (let x = 0; x < MW; x++) { bnA[x] = Math.round(lerpPts(BN, x)); bsA[x] = Math.round(lerpPts(BS, x)); }
const CANAL_X = 363 + SHIFT;                      // the canal closes the map on the downriver side
function rc(x) { x = Math.max(0, Math.min(MW - 1, x | 0)); return (bnA[x] + bsA[x]) / 2; }
function inRiver(x, y) { if (x < 0 || x >= MW) return false; if (x >= CANAL_X) return y >= 9 && y < bsA[x]; return y >= bnA[x] && y < bsA[x]; }
function inLake(x, y) { x -= SHIFT; return y + .5 < 7 + 1.6 * Math.sin(x / 17) + 1.0 * Math.sin(x / 7.3); }
function westBank(x, y) { x = Math.max(0, Math.min(MW - 1, x)); return y >= bsA[x]; }
const idx = (x, y) => y * MW + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
function tileAt(x, y) { return inb(x, y) ? tiles[y * MW + x] : TT.WATER; }
function riverCell(x, y) {
  if (!inb(x, y)) return 0;
  const t = tileAt(x, y);
  if (t === TT.WATER) {
    return riverMask[y * MW + x] ? -1 : 0;
  }
  return (
    t === TT.LEVEE ||
    t === TT.WHARF ||
    t === TT.PLAZA
  ) ? 1 : 0;
}
function isQuay(x, y) {
  const t = tileAt(x, y);
  return t === TT.WHARF || t === TT.PLAZA;
}
function solidT(t) { return t === TT.WATER || t === TT.BLD || t === TT.TOMB; }
function solidAt(tx, ty) { return !inb(tx, ty) || solidT(tiles[ty * MW + tx]); }
function solidPx(x, y) { return solidAt(Math.floor(x / T), Math.floor(y / T)); }
function roadLike(t) { return t === TT.ROAD || t === TT.BRIDGE || t === TT.DIRT; }
function isRoad(tx, ty) { return inb(tx, ty) && roadLike(tiles[ty * MW + tx]); }

/* ---------------- names ----------------
   Every district, street and landmark name the map shows lives in NAMES (key -> fictional name), so the whole
   table can be swapped in one place. realmap/names.md documents real -> fictional. */
const NAMES = {
  // districts (by DZ id)
  d1: "The King's Ward", d2: 'The Exchange', d3: 'Oleander Place', d4: 'The Irish Cut', d5: 'Faubourg Tambour', d6: 'Faubourg Rosier', d7: 'Press End', d8: 'Shell Ridge', d9: 'Lakeshore', d10: 'Beau Pr\u00e9 Line', d11: 'Upper Bend', d12: 'Bellefleur', d13: 'Mercy Ward', d14: "Couronne Point", d15: 'Chicory Bend', d16: 'Bayou Lanterne', d17: 'Cotton Row', d18: "World's Fair", d19: 'Grand Lagoon Park', d20: 'Heron Grove Park', d21: 'Louisiana Pelican Dome', d22: 'Three Bells Square', d23: 'St. R\u00e9mi Cemetery', d24: 'Shell Road Race Course', d25: 'Beauvent Beach', d26: 'Mississippi River', d27: 'Lake Beauvent',
  // streets
  shoreline: 'Shoreline Drive', seawall: 'Seawall Boulevard', pierce: 'Pierce Avenue', broad: 'Breaux Street', claiborne: 'Cypress Avenue', robertson: 'Tambour Street', loyola: 'Seminary Avenue', basin: 'Lock Street',
  bolivar: 'Liberator Avenue', srampart: 'South Bastion Street', rampart: 'North Bastion Street', stclaude: 'St. Elmo Avenue', okeefe: 'Okra Street', burgundy: 'Claret Street', baronne: 'Countess Street', dauphine: 'Infanta Street',
  stcharles: 'St. Gabriel Avenue', carondelet: 'Castelar Street', bourbon: 'Vend\u00f4me Street', stcharlescbd: 'St. Gabriel Avenue', royal: 'Regent Street', prytania: 'Lyceum Street', camp: 'Chapel Street', chartres: 'Vespers Street',
  magazine: 'Chandler Street', decatur: 'Packet Street', annunciation: 'Visitation Street', peters: 'Front Levee Street', tchoup: 'Lafourche Street',
  carrollton: 'Charleroi Avenue', napoleon: 'Corsica Avenue', washington: 'Potomac Avenue', third: 'Chestnut Row', jackson: 'Victory Avenue', josephine: 'Atropos Street', felicity: 'Serenity Street', melpomene: 'Lachesis Street', erato: 'Clotho Street',
  expressway: 'Beauvent Expressway', bridge: 'Harbor Gate Bridge', circle: 'Commodore Circle', howard: 'Whitcomb Avenue', julia: 'Ad\u00e8le Street', girod: 'Giraud Street', poydras: 'Factors Street', tulane: 'Parish Avenue', perdido: 'Perdu Street', gravier: 'Gravois Street', canal: 'Crown Street',
  iberville: 'Belcour Street', bienville: 'Montbrun Street', conti: 'Cond\u00e9 Street', stlouis: 'St. R\u00e9mi Street', stpeter: 'St. Pascal Street', orleans: 'Cathedral Avenue', stann: 'St. Odile Street', dumaine: 'Delorme Street', stphilip: 'St. Blaise Street', ursulines: 'Cloister Street', barracks: 'Garrison Street',
  esplanade: 'Promenade Avenue', frenchmen: 'Sidemen Street', touro: 'Marigold Street', elysian: 'All Saints Avenue', mandeville: 'Mandolin Street', franklin: 'Foundry Avenue', press: 'Gin Street', piety: 'Penance Street', desire: 'Longing Street', poland: 'Warsaw Avenue',
  opelousas: 'Troullier Avenue', patterson: 'Perque Street', wbexpressway: 'Crossbank Expressway', shell: 'Shell Road', degaulle: 'Matherne Drive', ferryE: 'Ferry Landing', ferryW: "Couronne Point Landing", ferryGretna: 'Chicory Bend Landing', ferryJackson: 'Victory Avenue Landing', bayourd: 'Bayou Road', marrero: 'Sugar Kettle Street', westwego: 'Last Light Street', foundry: 'Smelter Street',
  // landmarks and labels
  lake: 'Lake Beauvent', river: 'Mississippi River', citypark: 'Grand Lagoon Park', audubon: 'Heron Grove Park', armstrong: 'Cornet Park', auditorium: 'Municipal Auditorium', dome: 'Louisiana Pelican Dome', track: 'Shell Road Race Course', beach: 'Beauvent Beach', marina: 'West Jetty Marina', market: 'The Daybreak Market', market2: 'Farmers Market', brewery: 'Three Mules Brewery', cabildo: 'The Old Council House', presbytere: 'The Priests\u2019 House', fair: 'New Crescent \u201984 World\u2019s Fair', wonderwall: 'The Marvel Wall', ferry: 'Crown Street Ferry', ferryToW: 'TO COURONNE POINT', ferryToE: 'TO THE FOOT OF CROWN STREET', ferry2: 'Victory Avenue Ferry', ferry2ToW: 'TO CHICORY BEND', ferry2ToE: 'TO THE FOOT OF VICTORY AVENUE', police: 'N.C.P.D.'
};
const DN = ['']; for (let k = 1; k <= 27; k++) DN.push(NAMES['d' + k]);
/* district ids are stable (the engine keys on 16 = bayou, 22 = the square, 26/27 = water) */
const DZ = {quarter:1,cbd:2,uptown:3,irish:4,treme:5,marigny:6,bywater:7,midcity:8,lake:9,metairie:10,carrollton:11,gentilly:12,central:13,east:13,algiers:14,gretna:15,swamp:16,warehouse:17,fair:18,citypark:19,audubon:20,dome:21,square:22,cemetery:23,race:24,beach:25,river:26,lakew:27,lakeshore:9,wharf:4,market:1,industrial:7,camp:16,pelican:8,circle:2,cathedral:1,tambourpark:5,marina:9};
if (SHIFT === 48) {
  DZ.oldmetairie = 28;
  DZ.westwego = 29;
  DN[28] = 'Old Beau Pré';
  DN[29] = 'Last Light';
}

/* ---------------- streets ----------------
   Every street is a 2-tile-wide run on a lattice line. H(key, y, xFrom, xTo) / V(key, x, yFrom, yTo): from/to are the
   positions of the cross lines it starts and ends on. ow = one-way direction (0 E, 1 S, 2 W, 3 N) for a boulevard carriageway. */
const ST = [];
const H = (k, y, a, b, o) => ST.push(Object.assign({ k, ax: 'H', p: y, a, b: b + 1 }, o || {}));
const V = (k, x, a, b, o) => ST.push(Object.assign({ k, ax: 'V', p: x, a, b: b + 1 }, o || {}));
(function streets() {
  // --- lake side ---
  H('shoreline', 10, 6, 358); H('seawall', 20, 6, 358); H('pierce', 30, 6, 212); H('broad', 40, 6, 358);
  H('claiborne', 48, 6, 358, { ow: 2 }); H('claiborne', 54, 6, 358, { ow: 0 });
  H('robertson', 62, 6, 129); H('robertson', 62, 152, 358);
  H('loyola', 70, 6, 184); H('basin', 70, 184, 212); H('basin', 70, 240, 358);
  H('bolivar', 78, 6, 105); H('srampart', 78, 105, 184); H('rampart', 78, 184, 274); H('stclaude', 78, 274, 358);
  H('okeefe', 85, 33, 184); H('burgundy', 85, 184, 358);
  H('baronne', 92, 33, 184); H('dauphine', 92, 184, 358);
  // the streetcar avenue: two carriageways round a neutral ground, meeting at the circle
  H('stcharles', 99, 33, 120, { ow: 2 }); H('stcharles', 106, 33, 120, { ow: 0 });
  H('carondelet', 99, 120, 184); H('bourbon', 99, 184, 268);
  H('stcharlescbd', 106, 120, 184); H('royal', 106, 184, 358);
  H('prytania', 113, 33, 105); H('camp', 113, 105, 184); H('chartres', 113, 184, 358);
  H('magazine', 120, 33, 184); H('decatur', 120, 184, 358);
  H('annunciation', 127, 33, 105); H('peters', 127, 105, 184); H('peters', 127, 298, 358);
  H('tchoup', 134, 6, 160);
  // --- uptown cross streets ---
  V('carrollton', 6, 10, 134); V('napoleon', 33, 10, 134);
  V('washington', 42, 62, 134); V('third', 51, 78, 134); V('jackson', 60, 20, 134);
  V('josephine', 69, 78, 134); V('felicity', 78, 62, 134); V('melpomene', 87, 10, 134); V('erato', 96, 78, 134);
  // the expressway and the bridge (one span in '84)
  V('expressway', BASE_BRX, 10, 134); V('bridge', BASE_BRX, 136, 172, { bridge: 1 });
  V('circle', 114, 99, 106, { ow: 1 }); V('circle', 120, 99, 106, { ow: 3 });
  V('howard', 120, 54, 99); V('howard', 120, 106, 134);
  V('julia', 129, 10, 134); V('girod', 138, 70, 134);
  V('poydras', 147, 54, 134, { ow: 1 }); V('poydras', 152, 54, 134, { ow: 3 });
  V('tulane', 160, 10, 70); V('perdido', 160, 70, 134); V('gravier', 169, 62, 127);
  V('canal', 178, 20, 127, { ow: 1 }); V('canal', 184, 20, 127, { ow: 3 });
  // --- the Quarter (and up into the faubourg behind it) ---
  V('iberville', 191, 54, 120); V('bienville', 198, 62, 120);
  V('conti', 205, 54, 70); V('conti', 205, 78, 120);
  V('stlouis', 212, 10, 120);
  V('stpeter', 219, 78, 120); V('orleans', 226, 78, 106); V('stann', 233, 78, 120);
  V('dumaine', 240, 40, 120); V('stphilip', 247, 62, 120); V('ursulines', 254, 54, 120); V('barracks', 261, 62, 120);
  V('esplanade', 268, 20, 120, { ow: 1 }); V('esplanade', 274, 20, 120, { ow: 3 });
  // --- downriver ---
  V('frenchmen', 282, 78, 120); V('touro', 290, 54, 120);
  V('elysian', 298, 10, 127, { ow: 1 }); V('elysian', 304, 10, 127, { ow: 3 });
  V('mandeville', 313, 62, 127); V('franklin', 322, 10, 127); V('press', 331, 62, 127); V('piety', 340, 62, 127); V('desire', 349, 10, 127); V('poland', 358, 10, 127);
  // --- West Bank ---
  H('opelousas', 156, 169, 290); H('patterson', 164, 152, 322); H('wbexpressway', 172, 60, 322); H('shell', 172, 6, 60, { dirt: 1 }); H('degaulle', 180, 60, 322);
  V('ferryE', 181, 127, 130); V('ferryW', 181, 151, 180);
  V('ferryGretna', 100, 165, 180);
  // East Bank end of the second ferry: a stub over the wharf at the foot of Victory Avenue (x60). late = carved after block fill, so the block rectangles and the shared random stream stay exactly as they were.
  V('ferryJackson', 60, 136, 141, { late: 1 });
  V('bayourd', 60, 172, 184); V('marrero', 87, 167, 180); V('westwego', 129, 170, 180); V('foundry', 152, 164, 180);
  for (const [x, n, a] of [[169, 'Gravois Street West', 156], [191, 'Seguin Row', 156], [198, 'Bermuda Row', 156], [205, 'Delaronde Row', 156], [212, 'Vallette Row', 156], [226, 'Belleville Row', 156], [240, 'Elmira Row', 156], [254, 'Pacific Row', 156], [268, 'Atlantic Row', 156], [290, 'Socrates Row', 156], [304, 'Newton Row', 164], [322, 'Behrman Row', 164]]) V('', x, a, 180, { n });
})();
for (const s of ST) if (!s.n) s.n = NAMES[s.k] || s.k;
// Translate the original street list once, after streets() and before lattice().
for (const s of ST) {
  if (s.ax === 'V') s.p += SHIFT;
  else { s.a += SHIFT; s.b += SHIFT; }
}
// Append western roads here in physical tile coordinates before building the lattice.
if (SHIFT === 48) {
  for (const [key, y, start] of [['broad',40,4], ['robertson',62,4]]) {
    const s = ST.find(s => s.ax === 'H' && s.k === key && s.p === y && s.a === SHIFT + 6);
    if (!s) throw new Error('Missing western approach ' + key);
    s.cityStart84 = s.a;
    s.a = start;
  }
  { // Shell Road: the dirt track that leaves Last Light's west edge and ends at the Comeaux camp in the bayou.
    // It is carved after block fill (cityStart84) and is a dead end, so it is named but never a lattice edge (track).
    const s = ST.find(s => s.ax === 'H' && s.k === 'shell' && s.p === 172);
    if (!s) throw new Error('Missing western approach shell');
    s.a = CAMP_X - 3; s.b = LL_X0 - 1; s.cityStart84 = LL_X0; s.track = 1;
  }
  V('', 4, 20, 78, { n: 'Briar Drive' });
  V('', 20, 20, 78, { n: 'North Oaks Blvd', ow: 1 });
  V('', 26, 20, 78, { n: 'North Oaks Blvd', ow: 3 });
  V('', 42, 20, 78, { n: 'Degas Lane' });
  H('', 20, 4, 42, { n: 'Fontenelli Rd' });
  H('', 78, 4, 42, { n: 'Comeaux Road' });
  // Last Light, between the swamp and Chicory Bend. Its east street is Bayou Road (x108), shared with Chicory Bend.
  V('', 4 + LLX, 156, 184, { n: 'Batiste Row' });
  V('', 16 + LLX, 156, 184, { n: 'H\u00e9bert Ave' });
  V('', 30 + LLX, 164, 184, { n: 'Arnaud St' });
  H('', 156, 4 + LLX, 16 + LLX, { n: 'Hollander Row' });
  H('', 164, 4 + LLX, 30 + LLX, { n: 'Vachon St' });
  H('', 172, 4 + LLX, 40 + LLX, { n: 'Dufrene Rd' });
  H('', 184, 4 + LLX, 42 + LLX, { n: 'Marsh Road' });
}
(function lattice() { const xs = new Set(), ys = new Set(); for (const s of ST) (s.ax === 'V' ? xs : ys).add(s.p);
  [...xs].sort((a, b) => a - b).forEach((c, k) => { VX.push(c); vIdx[c] = k; vIdx[c + 1] = k; });
  [...ys].sort((a, b) => a - b).forEach((r, k) => { HY.push(r); hIdx[r] = k; hIdx[r + 1] = k; }); })();
/* neutral grounds (medians) between boulevard carriageways: [axis, first median tile, last median tile, from, to, planting] */
const MEDIANS = [['H', 50, 53, 6, 359, 'under'], ['H', 101, 105, 35, 113, 'rail'], ['V', 180, 183, 22, 126, 'palm'], ['V', 149, 151, 56, 133, 'palm'], ['V', 270, 273, 22, 119, 'oak'], ['V', 300, 303, 12, 126, 'oak']];
const RAIL = { y: 103.5 * T, x0: (37 + SHIFT) * T, x1: (111 + SHIFT) * T };          // the streetcar on the avenue's neutral ground
const ELEV = { y0: 50, y1: 53, x0: 107 + SHIFT, x1: 300 + SHIFT };                 // the elevated expressway over the avenue's neutral ground
// Bent columns outside ELEV.x0..x1 sit on the same centerline (zc) as the 'under' median's oak
// row below, at the same 160px lattice phase render3d.js uses (first = ELEV.x0*T + 48). Oaks
// whose canopy would reach a column's x get skipped so leaves don't clip through the beam.
const I10_COL_PHASE = (ELEV.x0 * T + 48) % 160, I10_COL_CLEAR = 100;
function i10ColumnClear(xPix) { const d = ((xPix - I10_COL_PHASE) % 160 + 160) % 160; return Math.min(d, 160 - d) > I10_COL_CLEAR; }

/* story landmarks. at = a tile inside the block (door faces `side`), or xy = exact top-left tile. Business names are fictional and unchanged. */
const LM = [
  {id:'cab',at:[64,124],side:'N',w:4,h:2,kind:'store',sign:'CRESCENT CAB CO.',c:'#d8b23a'},
  {id:'home',at:[74,124],side:'N',w:2,h:3,kind:'shotgun',sign:"EDDIE'S",c:'#6fb3c9'},
  {id:'social',at:[209,110],side:'S',w:3,h:2,kind:'townhouse',sign:'FONTENELLI SOCIAL CLUB',c:'#b5544a'},
  {id:'clotilde',xy:[236,123],side:'N',w:3,h:2,kind:'store',sign:"CLOTILDE'S ALL-NITE",c:'#2f8f83'},
  {id:'gym',at:[286,74],side:'S',w:3,h:2,kind:'shed',sign:'ST. ELMO ATHLETIC',c:'#8a5a44'},
  {id:'icehouse',at:[195,66],side:'S',w:3,h:2,kind:'shed',sign:'LOCK ST. ICEHOUSE',c:'#6f7f86'},
  {id:'bakery',at:[278,110],side:'W',w:2,h:3,kind:'store',sign:"HÉBERT'S BAKERY",c:'#e39ab0'},
  {id:'bank',at:[174,103],side:'E',w:4,h:3,kind:'civic',sign:'CASTELAR SAVINGS',c:'#cfc6b0'},
  {id:'jewel',at:[174,89],side:'E',w:2,h:3,kind:'store',sign:'DELACROIX JEWELERS',c:'#3d4f7a'},
  {id:'boucherie',xy:[324,130],side:'N',w:4,h:3,kind:'shed',sign:'DUFRENE SAUSAGE CO.',c:'#9c4a3c'},
  {id:'police',at:[166,44],side:'S',w:4,h:3,kind:'civic',sign:NAMES.police,c:'#aab4c4'},
  {id:'hospital',at:[165,58],side:'W',w:3,h:4,kind:'civic',sign:'PROVIDENCE GENERAL',c:'#e6e2d6'},
  {id:'paint1',at:[96,44],side:'S',w:3,h:2,kind:'shed',sign:"EARL'S PAINT & BODY",c:'#c2572f'},
  {id:'paint2',at:[309,89],side:'S',w:3,h:2,kind:'shed',sign:"EARL'S PAINT & BODY",c:'#c2572f'},
  {id:'paint3',at:[202,160],side:'N',w:3,h:2,kind:'shed',sign:"EARL'S PAINT & BODY",c:'#c2572f'},
  {id:'pawn1',at:[92,131],side:'S',w:3,h:2,kind:'store',sign:'BAYOU PAWN & TACKLE',c:'#5d7a4a'},
  {id:'pawn2',at:[318,96],side:'S',w:3,h:2,kind:'store',sign:'BAYOU PAWN & TACKLE',c:'#5d7a4a'},
  {id:'fence',xy:[342,130],side:'N',w:4,h:3,kind:'shed',sign:'PRESS END COLD STORAGE',c:'#7b8a94'},
  {id:'apts',at:[294,96],side:'E',w:3,h:3,kind:'townhouse',sign:'ELYSIAN ARMS APTS',c:'#d9a05b'},
  {id:'carwash',at:[140,44],side:'S',w:3,h:2,kind:'shed',sign:'SUDS-N-SHINE CAR WASH',c:'#4aa3c9'},
  {id:'prof',at:[226,15],side:'S',w:3,h:2,kind:'ranch',sign:'',c:'#d6c7a8'},
  {id:'bar',at:[55,124],side:'S',w:2,h:2,kind:'store',sign:'THE HALF SHELL BAR',c:'#3f6b4f'},
  {id:'snoball',at:[46,131],side:'N',w:2,h:1,kind:'store',sign:'SNO-BLIZ SNOBALLS',c:'#e86f8a'},
  {id:'barber',at:[82,124],side:'N',w:2,h:2,kind:'store',sign:"NAPOLEON'S BARBER",c:'#7d9bd1'},
  {id:'pool',at:[244,74],side:'S',w:3,h:2,kind:'store',sign:'CUE & BREW POOL HALL',c:'#3d6b5a'},
  {id:'wbdock',at:[186,160],side:'N',w:3,h:2,kind:'shed',sign:'BELLE RIVE IRON WORKS',c:'#6f7f76'},
  // The following two buildings are modeled on real historical West Bank New Orleans landmarks' appearance/
  // location, placed for Dylan on purpose. The Marcello house keeps its real, unfictionalized name below —
  // do not "fix" it back to a fictional one. The roadhouse's sign, however, is a fictional name.
  {id:'marcellohouse',xy:[84,174],side:'E',w:3,h:3,kind:'mansion',sign:'MARCELLO RESIDENCE',c:'#f0ede3',roof:'#a0522d'},
  {id:'thibodeaux',xy:[-3,174],side:'N',w:4,h:3,kind:'shack',sign:"THIBODEAUX'S FISH CAMP",c:'#d9d6c8'} // a busted-up white shack, not the glossy roadhouse/supper-club skin
];
/* big set pieces: full block rectangles (inclusive tiles) */
const SPECIAL = [
  { r: [131, 56, 146, 69], type: 'dome' },
  { r: [221, 115, 232, 119], type: 'square' }, { r: [221, 108, 232, 112], type: 'cathedral' },
  { r: [214, 64, 239, 77], type: 'tambourpark' },
  { r: [200, 72, 211, 77], type: 'cemetery' }, { r: [186, 22, 211, 29], type: 'cemetery' },
  { r: [214, 22, 267, 39], type: 'citypark' }, { r: [276, 22, 297, 39], type: 'race' },
  { r: [306, 12, 321, 19], type: 'beach' },
  { r: [8, 108, 32, 126], type: 'audubon' },
  { r: [89, 22, 104, 29], type: 'pelican' },
  { r: [116, 101, 119, 105], type: 'circle' },
  { r: [131, 0, 159, 9], type: 'marina' }
];
// LM and SPECIAL are declared in original city coordinates. Do this once at module load.
if (SHIFT) {
  for (const L of LM) {
    if (L.at) L.at[0] += SHIFT;
    if (L.xy) L.xy[0] += SHIFT;
  }
  for (const { r } of SPECIAL) { r[0] += SHIFT; r[2] += SHIFT; }
}
const LOC = {};            // id -> {x,y,cx,cy,side}
const buildings = [];      // {x,y,w,h,kind,c1,c2,seed,sign,side,lm}
const trees = [];          // {x,y,r,k}
const lamps = [];          // {x,y}
const decor = [];          // {x,y,k,...}
const lots = [];           // parking spots {x,y,a}
const bIndex = new Map();  // spatial hash 8x8 tiles -> building idx list
const BIW = 64;

/* which district a tile belongs to */
// Chicory Bend | Couronne Point line on the west bank: the east kerb of Gravois Street West (x217-218), so the Couronne Point ferry street (x229-230) is inside Couronne Point.
// legacy = the old line (real x198), used only to pick block-fill building types so the generated buildings do not change.
const WB_SPLIT = 219;
function dist(x, y, legacy) {
  if (inRiver(x, y)) return 'river';
  if (SHIFT === 48 && x >= 0 && x < SHIFT) {
    if (westBank(x, y)) return 'swamp';             // the whole upriver end of the west bank is Bayou Lanterne
    return y < 20 ? 'lake' : y < 80 ? 'oldmetairie' : 'carrollton';
  }
  const wb = westBank(x, y);
  // Add western district rules here before enabling the wider map.
  x -= SHIFT;
  if (wb) { const X = x + SHIFT; return SHIFT === 48 && X < LL_X0 ? 'swamp' : SHIFT === 48 && X <= LL_X1 ? 'westwego' : X < (legacy ? 198 + SHIFT : WB_SPLIT) ? 'gretna' : 'algiers'; }
  if (y < 22) return 'lake';
  if (y < 48) return x < 60 ? 'metairie' : x < 214 ? 'midcity' : 'gentilly';
  if (y < 80) return x < 107 ? 'central' : x < 176 ? 'cbd' : x < 270 ? 'treme' : x < 300 ? 'marigny' : 'bywater';
  if (x < 33) return 'carrollton';
  if (x < 107) return y < 101 ? 'central' : y < 122 ? 'uptown' : y < 136 ? 'irish' : 'wharf';
  if (x < 176) { if ((y >= 129 && x >= 121 && x < 160) || (y >= 136 && x < 168)) return 'fair'; return y < 122 ? 'cbd' : 'warehouse'; }
  if (x < 270) return y < 122 ? 'quarter' : 'market';
  if (y >= 129) return 'industrial';
  return x < 300 ? 'marigny' : 'bywater';
}
/* ---- sampled OpenStreetMap density (see tools/build_realmap.py) ---- */
let RM = null;
let beach84 = null;
function rmInit() { const R = window.REALMAP; if (!R || RM) return; const dec = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }; RM = { step: R.step, w: R.w, h: R.h, d: dec(R.d), s: dec(R.s) }; }
function dens(r) { // mean built share, tall share, park / cemetery share, footprint size class over a tile rect
  const o = { valid: false, b: 0, tall: 0, park: 0, cem: 0, size: 0 }; if (!RM) return o; let n = 0, nb = 0;
  for (let y = Math.floor(r.y0 / RM.step); y <= Math.floor(r.y1 / RM.step); y++) for (let x = Math.floor((r.x0 - SHIFT) / RM.step); x <= Math.floor((r.x1 - SHIFT) / RM.step); x++) {
    if (x < 0 || y < 0 || x >= RM.w || y >= RM.h) continue; const v = RM.d[y * RM.w + x]; if (!(v & 128)) continue; n++;
    const b = ((v & 7) + .5) / 9; o.b += b; const sp = (v >> 5) & 3; if (sp === 1) o.park++; else if (sp === 2) o.cem++;
    if ((v & 7) > 0) { nb++; o.tall += ((v >> 3) & 3) / 3; o.size += RM.s[y * RM.w + x]; } }
  if (n) { o.valid = true; o.b /= n; o.park /= n; o.cem /= n; } if (nb) { o.tall /= nb; o.size /= nb; } return o;
}

function setZone(r, z) { for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) if (inb(x, y) && tiles[idx(x, y)] !== TT.WATER) zone[idx(x, y)] = z; }
function addB(x, y, w, h, kind, c1, c2, rnd, extra) {
  for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) tiles[idx(x + a, y + b)] = TT.BLD;
  const o = Object.assign({ x, y, w, h, kind, c1, c2, seed: (rnd() * 1e9) | 0, sign: '', side: 'S' }, extra || {});
  buildings.push(o); return o;
}
// MAMA'S HOUSE: a fixed landmark shotgun in Couronne Point, north side of Troullier Avenue, front door facing south.
// Pinned to its own tile with its own colours and seed, after block fill, with no rnd() draws: it used to be a tag on
// whichever random house the shared stream happened to build on this lot, so any upstream change to the stream lost it.
function placeMomHouse84() {
  const x = 216 + SHIFT, y = 153, w = 1, h = 2;
  const spec = { x, y, w, h, kind: 'shotgun', c1: '#7d9bd1', c2: '#6b6f78', seed: 979652047, sign: "MAMA'S HOUSE", side: 'S', momHouse84: true };
  if (!inb(x, y) || !inb(x, y + h)) return;
  const hit = buildings.filter(b => b.kind !== 'dome' && b.x < x + w && b.x + b.w > x && b.y < y + h && b.y + b.h > y);
  if (hit.length === 1 && hit[0].x === x && hit[0].y === y && hit[0].w === w && hit[0].h === h && !hit[0].lm && !hit[0].sign) {
    const o = hit[0]; for (const k in o) delete o[k]; Object.assign(o, spec); return; // an ordinary house already stands on the lot: it becomes Mama's
  }
  let free = !hit.length && tiles[idx(x, y + h)] === TT.WALK;
  for (let b = 0; b < h; b++) { const t = tiles[idx(x, y + b)]; if (t !== TT.GRASS && t !== TT.FREE) free = false; }
  if (!free) { console.warn("MAMA'S HOUSE lot blocked", x, y); return; }
  for (let b = 0; b < h; b++) tiles[idx(x, y + b)] = TT.BLD;
  buildings.push(spec);
}
function churchLot84(x, y, w, h, side) {
  if (side !== 'N' && side !== 'S') return false;
  if (w < 2 || w > 3 || h < w || h > 5) return false;
  let n = Math.imul(x - SHIFT, 73856093) ^ Math.imul(y, 19349663);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  if (((n ^ (n >>> 16)) >>> 0) % 34 !== 0) return false;
  const cx = x + w / 2, cy = y + h / 2;
  for (const b of buildings) {
    if (b.kind !== 'church' && !b.sign) continue;
    const gap = b.kind === 'church' ? 26 : 5;
    if (Math.hypot(cx - b.x - b.w / 2, cy - b.y - b.h / 2) < gap) return false;
  }
  return true;
}
function pairChurchLots84(first, type) {
  if (!['central', 'treme', 'marigny', 'bywater', 'gentilly'].includes(type)) return;
  for (let i = buildings.length - 1; i > first; i--) {
    const a = buildings[i - 1], b = buildings[i];
    if (a.kind !== 'shotgun' || b.kind !== 'shotgun') continue;
    if (a.sign || b.sign || a.w !== 1 || b.w !== 1) continue;
    if (a.side !== b.side || a.h !== b.h || a.y !== b.y) continue;
    if (a.x + 1 !== b.x) continue;
    if (!churchLot84(a.x, a.y, 2, a.h, a.side)) continue;
    a.kind = 'church'; a.w = 2;
    buildings.splice(i, 1);
  }
}
function freeRect(x, y, w, h) { if (w < 1 || h < 1) return false; for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { if (!inb(x + a, y + b) || tiles[idx(x + a, y + b)] !== TT.FREE) return false; } return true; }
function fillFree(r, t) { for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) if (inb(x, y) && tiles[idx(x, y)] === TT.FREE) tiles[idx(x, y)] = t; }
const pick = (rnd, a) => a[(rnd() * a.length) | 0];
const PAL = {
  creole: ['#d9a05b','#c96f5a','#7fb8a4','#8fb5d6','#e3c98f','#b5544a','#d98a9a','#9aa86b','#e8dcc0','#6f8fae','#c9b458'],
  shot: ['#e0c15a','#6fb3c9','#d97b6c','#8fc48a','#c9a0d6','#f0e6d2','#e39a4f','#7d9bd1','#e86f8a','#9ad1c0','#b9d16a'],
  roof: ['#6b6f78','#7a6a5e','#5d6660','#8a5a4a','#555b66','#74706a'],
  tower: ['#8d98a6','#7a8591','#a39b8e','#6d7b8c','#b0a79a','#5f6b78','#9aa7ad'],
  mansion: ['#f2efe6','#e9e2cf','#f5f0e0','#dfe6e9','#efe3d0'],
  shed: ['#8a8f8c','#7b8a94','#94877a','#6f7f76','#8c7b6b'],
  ranch: ['#cdb79a','#b9a58a','#d6c7a8','#a8b5a0','#c9b0a0'],
  store: ['#c96f5a','#5d7a9a','#d9a05b','#7fa88c','#a8687e','#8a7ab5']
};
function signFor(d, rnd) { const F = window.FLAVOR && window.FLAVOR.signs; const m = { quarter:'quarter', market:'quarter', cbd:'cbd', uptown:'uptown', irish:'uptown', central:'midcity', treme:'treme', marigny:'marigny', bywater:'marigny', midcity:'midcity', gentilly:'midcity', carrollton:'uptown', lake:'lakefront', east:'lakefront', metairie:'lakefront', algiers:'westbank', gretna:'westbank', warehouse:'warehouse', industrial:'warehouse', wharf:'warehouse' }; const a = F && F[m[d]]; return a && a.length ? String(pick(rnd, a)).toUpperCase().slice(0, 22) : ''; }
/* NOTE: signFor() only runs once at world-gen time (city is built before any mission/era is
 * reached), so an era93 check here would never fire. The handful of decorative warehouse-district
 * signs that name the 1984 Fair ("Fair Gate Parking $5" etc.) are instead swapped by exact text at
 * render time in render3d.js's addSign(), alongside the SIGN93 landmark-sign override. */
const tree = (tx, ty, rad, k) => trees.push({ x: tx, y: ty, r: rad, k: k || 0 });
/* a tower whose height follows the share of tall buildings the map data shows on this block (render3d reads the seed) */
function towerSeed(rnd, f) { f = Math.max(0, Math.min(.999, f)); return (((((rnd() * 900) | 0) * 1000 + ((f * 1000) | 0)) << 3) | ((rnd() * 8) | 0)) >>> 0; }

function planFair84(pads, clear) {
  const point = (x, y) => ({ x: x * T, z: y * T });
  const rect = (x, y, w, h) => ({ x, y, w, h });
  const hits = (a, b) =>
    a.x < b.x + b.w && b.x < a.x + a.w &&
    a.y < b.y + b.h && b.y < a.y + a.h;

  const wheel = point(150.5 + SHIFT, 141);
  const gate = point(134.5 + SHIFT, 129.5);

  const avoid = [
    [wheel.x, wheel.z, 3.2 * T],
    [gate.x, gate.z, T]
  ];

  for (const p of Object.values(LOC)) {
    if (!p) continue;
    if (Number.isFinite(p.x) && Number.isFinite(p.y))
      avoid.push([p.x, p.y, T]);
    if (Number.isFinite(p.cx) && Number.isFinite(p.cy))
      avoid.push([p.cx, p.cy, T]);
  }

  const fairX0 = 108 + SHIFT, fairX1 = fairX0 + 57;
  const map = new Uint8Array(57 * 18);
  const cell = (x, y) => map[(y - 130) * 57 + x - fairX0] || 0;

  for (let y = 130; y < 148; y++) {
    for (let x = fairX0; x < fairX1; x++) {
      if ((x >= 133 + SHIFT && x <= 135 + SHIFT && y < 133) || dist(x, y) !== 'fair') continue;

      if (avoid.some(([u, v, r]) => {
        const dx = Math.max(0, Math.abs((x + .5) * T - u) - T / 2);
        const dz = Math.max(0, Math.abs((y + .5) * T - v) - T / 2);
        return dx * dx + dz * dz <= r * r;
      })) continue;

      const t = tileAt(x, y);
      map[(y - 130) * 57 + x - fairX0] =
        t === TT.FREE || t === TT.PLAZA ? 2 :
        t === TT.ROAD || t === TT.WALK ? 1 : 0;
    }
  }

  function fits(r, min = 2) {
    for (let j = r.y; j < r.y + r.h; j++) {
      for (let i = r.x; i < r.x + r.w; i++) {
        if (cell(i, j) < min) return false;
      }
    }
    return true;
  }

  function sites(w, h, tx, ty, make) {
    const out = [];
    for (let y = 130; y <= 148 - h; y++) {
      for (let x = fairX0; x <= fairX1 - w; x++) {
        const bounds = rect(x, y, w, h);
        const s = make(x, y, bounds);
        if (!s) continue;

        let cost = (x + w / 2 - tx) ** 2 + (y + h / 2 - ty) ** 2;
        s.space = s.parts.concat(s.access || []);

        for (const p of pads) {
          if (s.space.some(r => hits(r, p))) cost += 24;
        }

        out.push({
          ...s,
          bounds,
          center: point(x + w / 2, y + h / 2),
          cost
        });
      }
    }
    return out.sort((a, b) => a.cost - b.cost);
  }

  const walls = sites(16, 1, 127 + SHIFT, 136.6, (x, y, r) => {
    if (!fits(r, 1)) return null;

    const parts = [];
    const gates = [];
    const access = [];
    let n = 0;

    for (let i = 0; i < 16;) {
      if (cell(x + i, y) !== 2) {
        i++;
        continue;
      }

      const start = i;
      while (i < 16 && cell(x + i, y) === 2) i++;

      if (i - start >= 2) {
        parts.push(rect(x + start, y, i - start, 1));
        n += i - start;
      }
    }

    if (n < 12) return null;

    for (const mid of [3, 8, 13]) {
      const u = [mid, mid - 1, mid + 1, mid - 2, mid + 2].find(k =>
        parts.some(p => x + k > p.x && x + k < p.x + p.w) &&
        fits(rect(x + k - 1, y - 1, 2, 3), 1) &&
        gates.every(g => Math.abs(g.x - (x + k) * T) >= 3 * T)
      );

      if (u === undefined) return null;

      gates.push(point(x + u, y + .5));

      access.push(
        rect(x + u - 1, y - 1, 2, 1),
        rect(x + u - 1, y + 1, 2, 1)
      );
    }

    return { parts, gates, access };
  });

  const pools = sites(5, 4, 143 + SHIFT, 141, (x, y, r) => {
    if (!fits(r) || !cell(x + 2, y + 4)) return null;

    return {
      parts: [r],
      access: [rect(x + 2, y + 4, 1, 1)],
      stage: point(x + 2.5, y + .75),
      entry: point(x + 2.5, y + 3.75)
    };
  });

  function routes(w) {
    const rows = [];
    const end = w - 3;

    for (let a = 3; a <= 7; a++) {
      for (let b = a + 1; b <= a + 5; b++) {
        for (let c = b + 1; c <= b + 5; c++) {
          if (end - c >= 1 && end - c <= 5)
            rows.push([2, a, b, c, end]);
        }
      }
    }

    const penalty = q => q.reduce(
      (s, v, i) => s + (v - 2 - i * (w - 5) / 4) ** 2,
      0
    );

    rows.sort((a, b) => penalty(a) - penalty(b));

    const stops = [];

    for (const n of [5, 4]) {
      for (let i = 2; i + n <= w - 2; i++) {
        stops.push({ i, n });
      }
    }

    stops.sort((a, b) =>
      b.n - a.n ||
      Math.abs(2 * a.i + a.n - w) - Math.abs(2 * b.i + b.n - w)
    );

    return sites(w, 5, 135 + SHIFT, 136, (x, y) => {
      const parts = [
        rect(x, y, w, 1),
        rect(x, y + 4, w, 1),
        rect(x, y + 1, 2, 3),
        rect(x + w - 2, y + 1, 2, 3)
      ];

      if (!parts.every(p => fits(p, 1))) return null;

      const at = (a, b) => point(x + a + .5, y + b + .5);

      if (cell(x, y + 2) !== 2 || cell(x + w - 1, y + 2) !== 2)
        return null;

      const piers = [
        at(0, 2),
        at(w - 1, 2)
      ];

      let station = null;
      let stationBounds = null;

      for (const j of [0, 4]) {
        const row = rows.find(q =>
          q.every(i => cell(x + i, y + j) === 2)
        );

        if (!row) return null;

        for (const i of row) {
          piers.push(at(i, j));
        }

        const k = stops.find(s =>
          fits(rect(x + s.i, y + j, s.n, 1))
        );

        if (k && (!station || k.n > stationBounds.w)) {
          stationBounds = rect(x + k.i, y + j, k.n, 1);
          station = point(x + k.i + k.n / 2, y + j + .5);
        }
      }

      if (!station) return null;

      return {
        parts,
        station,
        stationBounds,
        piers,
        left: at(2, 2),
        right: at(end, 2),
        radius: 2 * T,
        height: 2 * T,
        length: (2 * (w - 5) + 4 * Math.PI) * T
      };
    });
  }

  function planMonorail84(fairTiles, keep) {
    const k = T / 32, q = v => v * k;   // the plan below was drawn at 32 units per tile; plan distances scale with the tile, the beam height does not

    const shiftPx = SHIFT * T;
    const x0 = q(4352) + shiftPx, x1 = q(4780) + shiftPx, z0 = q(4244), z1 = q(4396);
    const plazaX = q(4592) + shiftPx, riverfrontX = q(4624) + shiftPx;
    const radius = q(32), height = 64, margin = q(12);
    const west = x0 + radius, east = x1 - radius;
    const north = z0 + radius, south = z1 - radius;
    const run = east - west, side = south - north;
    const turn = Math.PI * radius / 2;
    const length = 2 * (run + side) + 4 * turn;

    const piers = [
      [4372, 4244], [4528, 4244], [4656, 4244],
      [4780, 4276], [4760, 4396], [4688, 4396],
      [4560, 4396], [4480, 4396], [4372, 4396]
    ].map(([x, z]) => ({ x: q(x) + shiftPx, z: q(z) }));

    const half = 80, depth = 25;   // the station is a fixed-size model (render3d buildMonorail84), like the cars it stands beside
    for (const [i, sx, dx] of [[1, plazaX, -64], [2, plazaX, 64], [6, riverfrontX, -64], [5, riverfrontX, 64]]) piers[i].x = sx + dx;   // station support piers stay under the platform
    const stations = [
      { name: 'Centennial Plaza', x: plazaX, z: z0, dir: 1,
        s: plazaX - west, supports: [1, 2] },
      { name: 'International Riverfront', x: riverfrontX, z: z1, dir: -1,
        s: run + 2 * turn + side + east - riverfrontX, supports: [6, 5] }
    ];

    function occupies(x, y, w = 1, h = 1) {
      const a = x * T, b = (x + w) * T;
      const c = y * T, d = (y + h) * T;
      for (const p of stations) {
        const edge = p.z + depth * p.dir;
        const back = p.z - margin * p.dir;
        if (a < p.x + half && b > p.x - half &&
            c < Math.max(edge, back) && d > Math.min(edge, back)) return true;
      }
      const near = Math.hypot(Math.max(0, west - b, a - east),
                               Math.max(0, north - d, c - south));
      const far = Math.hypot(Math.max(0, west - a, b - east),
                              Math.max(0, north - c, d - south));
      return near <= radius + margin && far >= radius - margin;
    }

    if (fairTiles.some(p => occupies(p.x, p.y, p.w, p.h)) ||
        keep.some(p => occupies(p.x, p.y, 2, 2))) return null;

    return { x0, x1, z0, z1, radius, height, margin, length,
             half, depth, piers, stations, reserved: occupies };
  }

  const conflict = (a, b) =>
    a.space.some(r => b.space.some(s => hits(r, s)));

  let nRail = 0;

  for (const w of [17, 16, 18, 15, 19, 14, 20, 13]) {
    const rails = routes(w);
    nRail += rails.length;

    if (!pools.length) continue;

    for (const wall of walls) {
      for (const rail of rails) {

        if (conflict(wall, rail)) continue;

        const aqua = pools.find(p =>
          !conflict(p, wall) && !conflict(p, rail)
        );

        if (!aqua) continue;

        const fairTiles = [
          ...wall.space,
          ...rail.space,
          ...aqua.space
        ];

        function reserved(x, y, w = 1, h = 1) {
          const r = rect(x, y, w, h);
          return fairTiles.some(p => hits(p, r));
        }

        const keep = [];
        const displaced = [];

        for (const p of pads) {
          if (reserved(p.x, p.y, 2, 2)) {
            displaced.push(p);
          } else {
            keep.push(p);
          }
        }

        const min = Math.min(3, pads.length);

        for (let y = 130; keep.length < min && y <= 146; y++) {
          for (let x = fairX0; keep.length < min && x <= fairX1 - 2; x += 3) {

            if (!fits(rect(x, y, 2, 2)) ||
                reserved(x, y, 2, 2) ||
                !clear(x, y, 2, 2)) continue;

            if (keep.some(p => hits(p, rect(x - 1, y - 1, 4, 4))))
              continue;

            keep.push({ ...displaced.shift(), x, y });
          }
        }

        if (keep.length < min) continue;

        return {
          ok: true,
          T,
          wall,
          rail,
          aqua,
          gate,
          wheel,
          monorail: planMonorail84(fairTiles, keep),
          tiles: fairTiles,
          reserved,
          pads: keep
        };
      }
    }
  }

  return {
    ok: false,
    counts: {
      wall: walls.length,
      rail: nRail,
      aqua: pools.length
    },
    tiles: [],
    reserved: () => false,
    pads
  };
}

function generate() {
  const rnd = mulberry(1984);
  rmInit();
  let x, y;
  // water
  for (y = 0; y < MH; y++) for (x = 0; x < MW; x++) { if (inRiver(x, y)) { tiles[idx(x, y)] = TT.WATER; zone[idx(x, y)] = DZ.river; } else if (inLake(x, y)) { tiles[idx(x, y)] = TT.WATER; zone[idx(x, y)] = DZ.lakew; } }
  // streets
  ST.forEach((s, n) => { if (s.late) return; const kind = s.bridge ? TT.BRIDGE : s.dirt ? TT.DIRT : TT.ROAD;
    for (let t = s.cityStart84 ?? s.a; t <= s.b; t++) for (let w = 0; w < 2; w++) { const tx = s.ax === 'H' ? t : s.p + w, ty = s.ax === 'H' ? s.p + w : t; if (!inb(tx, ty)) continue; const i = idx(tx, ty);
      if (tiles[i] === TT.WATER && !s.bridge) continue; if (tiles[i] === TT.FREE || tiles[i] === TT.WATER) tiles[i] = kind;
      if (s.ax === 'H') sH[i] = n + 1; else sV[i] = n + 1; if (s.ow != null) { ow[i] = s.ow + 1; owl[i] = s.ow + 1; } } });
  for (let i = 0; i < ow.length; i++) if (sH[i] && sV[i]) ow[i] = 0;
  function prepareBand(lo, hi, rows, rnd) {
    let x, y;
    // Keep local t and m for all planting and radius formulas.
    for (const [ax, m0, m1, a, b, kind] of rows) for (let t = a; t <= b; t++) for (let m = m0; m <= m1; m++) {
      const tx = lo + (ax === 'H' ? t : m), ty = ax === 'H' ? m : t;
      if (tx < lo || tx >= hi || !inb(tx, ty)) throw new RangeError('Median outside band');
      const i = idx(tx, ty);
      if (tiles[i] !== TT.FREE) continue;
      if (kind === 'under') tiles[i] = (tx >= ELEV.x0 && tx <= ELEV.x1) ? TT.LOT : TT.GRASS;
      else if (kind === 'rail') tiles[i] = m === 103 ? TT.TRACK : TT.GRASS;
      else tiles[i] = TT.GRASS;
      if (kind === 'rail' && (m === m0 || m === m1)) {
        const north = m === m0;

        if (t % 3 === 0) {
          tree(
            (tx + .5) * T,
            (ty + .5) * T,
            37 + rnd() * 8,
            0
          );
        } else if (t % 3 === (north ? 1 : 2)) {
          const left = tileAt(tx - 1, ty);
          const right = tileAt(tx + 1, ty);

          if (
            left !== TT.ROAD &&
            left !== TT.BRIDGE &&
            right !== TT.ROAD &&
            right !== TT.BRIDGE
          ) {
            tree(
              (tx + (north ? .7 : .3)) * T,
              (ty + .5) * T,
              34 + ((t + m) % 5),
              0
            );
          }
        }
      }
      if (kind === 'palm' && m === m0 + 1 && t % 4 === 1) tree((tx + (m1 - m0 === 2 ? .5 : 1)) * T, (ty + .5) * T, 17 + rnd() * 4, 2);
      if (kind === 'oak' && (m === m0 + 1) && t % 3 === 0) tree((tx + 1) * T, (ty + .5) * T, 30 + rnd() * 10, 0);
      if (kind === 'under' && tiles[i] === TT.LOT && (m === m0 || m === m1) && t % 2 === 0 && rnd() < .45) lots.push({ x: (tx + .5) * T, y: (ty + .5) * T, a: Math.PI / 2 });
      if (kind === 'under' && tiles[i] === TT.GRASS && m === m0 + 1 && t % 4 === 0) { const rad = 28 + rnd() * 10; if (i10ColumnClear((tx + .5) * T)) tree((tx + .5) * T, (ty + 1) * T, rad, 0); } }
    // levee / wharves / shore
    const nearWater = (x, y, d, test) => { for (let b = -d; b <= d; b++) for (let a = -d; a <= d; a++) if (x + a >= lo && inb(x + a, y + b) && test(x + a, y + b)) return true; return false; };
    for (y = 0; y < MH; y++) for (x = lo; x < hi; x++) {
      riverMask[y * MW + x] = inRiver(x, y) ? 1 : 0;
      if (tiles[idx(x, y)] !== TT.FREE) continue;
      if (nearWater(x, y, 2, inRiver)) {
        const wb = westBank(x, y), u = x - SHIFT; let t = TT.LEVEE;
        if (!wb && ((u >= 36 && u <= 119) || (u >= 300 && x < CANAL_X - 3))) t = TT.WHARF;
        if (!wb && u >= 120 && u <= 268) t = TT.PLAZA;
        if (wb && (u >= 172 && u <= 196 || u >= 92 && u <= 108)) t = TT.WHARF;
        tiles[idx(x, y)] = t;
      } else if (nearWater(x, y, 1, inLake)) tiles[idx(x, y)] = TT.SAND;
    }
    // zones first (roads included), set pieces override
    for (y = 0; y < MH; y++) for (x = lo; x < hi; x++) if (tiles[idx(x, y)] !== TT.WATER) zone[idx(x, y)] = DZ[dist(x, y)] || 0;
  }
  prepareBand(SHIFT, MW, MEDIANS, rnd);
  // landmarks pinned to exact tiles, then the two free-form riverfront sites: the Fair and the downriver wharves
  for (const L of LM) if (L.xy) placeLM(L, null, null, rnd);
  { const cols = ['#e84a8a','#34b6c9','#f2c230','#8a5fd1','#4fc27a','#f07a3a'];
    const clear = (x0, y0, w, h) => { for (let b = -1; b <= h; b++) for (let a = -1; a <= w; a++) { const t = tileAt(x0 + a, y0 + b); if (a >= 0 && b >= 0 && a < w && b < h ? t !== TT.FREE : (t === TT.ROAD || t === TT.BLD || t === TT.WATER)) return false; } return true; };
    const fairCandidates = [];
    for (y = 130; y < 148; y += 3) {
      for (x = 108 + SHIFT; x < 165 + SHIFT; x += 3) {
        if (dist(x, y) !== 'fair' || !clear(x, y, 2, 2)) continue;
        if (Math.hypot(x - SHIFT - 150, y - 140.5) < 3.2 || (x >= 133 + SHIFT && x <= 135 + SHIFT && y < 133)) continue;
        if (rnd() < .85) {
          fairCandidates.push({ x, y, w: 2, h: 2, c1: pick(rnd, cols), c2: pick(rnd, cols), roll: rnd() });
        }
      }
    }
    const fair = G.W.FAIR84 = planFair84(fairCandidates, clear);
    if (fair.ok) {
      for (const r of fair.tiles) {
        fillFree({ x0: r.x, y0: r.y, x1: r.x + r.w - 1, y1: r.y + r.h - 1 }, TT.PLAZA);
      }
      fillFree({ x0: 149 + SHIFT, y0: 140, x1: 151 + SHIFT, y1: 141 }, TT.PLAZA);
    } else {
      console.warn('Fair 84: no compatible layout', fair.counts);
    }
    for (const p of fair.pads) {
      addB(p.x, p.y, 2, 2, 'pavilion', p.c1, p.c2, () => p.roll, { sign: '' });
    }
    // fair84: true marks ground-painted Fair-only signage (the wheel hub and these two name labels) so
    // drawDecor can skip them on the Stage Two (1993) map, where the Wonderwall and the Fair are long gone.
    decor.push({ k: 'wheel', fair84: true, x: (150.5 + SHIFT) * T, y: 141 * T }); decor.push({ k: 'label', fair84: true, x: (127 + SHIFT) * T, y: 136.6 * T, t: NAMES.wonderwall.toUpperCase() }); decor.push({ k: 'label', fair84: true, x: (134.5 + SHIFT) * T, y: 129.5 * T, t: NAMES.fair.toUpperCase() });
    // Astra: visual-only metadata for the fair pavilions (period roof style + the three landmark towers). No tile/collision changes.
    { const pads = buildings.filter(b => b.kind === 'pavilion' && b.x >= 108 + SHIFT && b.x < 165 + SHIFT && b.y >= 130 && b.y < 148);
      for (const b of pads) { b.expoRoof = ((b.x - SHIFT - 108) / 3 + b.y - 130) & 3; b.expoTower = 0; }
      for (const [tx, ty, id] of [[134.5 + SHIFT, 129.5, 1], [127 + SHIFT, 136.6, 2], [150.5 + SHIFT, 141, 3]]) {
        let best = null, distance = Infinity;
        for (const b of pads) { if (b.expoTower) continue; const d = Math.hypot(tx - b.x - 1, ty - b.y - 1); if (d < distance) { best = b; distance = d; } }
        if (!best) break;
        best.expoTower = id;
        const dx = tx - best.x - 1, dz = ty - best.y - 1;
        best.expoYaw = Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) * Math.PI / 2 : dz < 0 ? Math.PI : 0;
        if (id === 3) { best.expoPlaza = true; for (let j = 140; j <= 141; j++) for (let i = 149 + SHIFT; i <= 151 + SHIFT; i++) if (tiles[idx(i, j)] !== TT.PLAZA) best.expoPlaza = false; }
      }
    }
    for (y = 130; y < 146; y += 5) for (x = 307 + SHIFT; x < 357 + SHIFT; x += 7) { const w = 4 + ((rnd() * 2) | 0); if (dist(x, y) !== 'industrial' || !clear(x, y, w, 3)) continue; if (rnd() < .8) addB(x, y, w, 3, 'shed', pick(rnd, PAL.shed), pick(rnd, PAL.roof), rnd, { side: 'N', sign: rnd() < .4 ? signFor('warehouse', rnd) : '' }); } }
  // set pieces
  for (const s of SPECIAL) genCell({ x0: s.r[0], y0: s.r[1], x1: s.r[2], y1: s.r[3] }, s.type, rnd);
  // every other block: maximal free rectangles between the streets
  const claimed = new Uint8Array(MW * MH);
  // reserve the western-approach corridors (carved to ROAD/DIRT below) so block fill never builds over them
  if (SHIFT > 0) for (const s of ST) if (s.cityStart84 != null)
    for (let tx = s.a; tx < s.cityStart84; tx++) for (let ty = s.p; ty <= s.p + 1; ty++) claimed[idx(tx, ty)] = 1;
  function fillBand(lo, hi, rnd) {
    const rects = [];
    let x, y;
    for (y = 0; y < MH; y++) for (x = lo; x < hi; x++) { if (tiles[idx(x, y)] !== TT.FREE || claimed[idx(x, y)]) continue;
      let w = 0; while (x + w < hi && tiles[idx(x + w, y)] === TT.FREE && !claimed[idx(x + w, y)] && w < 110) w++;
      let h = 1; for (; y + h < MH && h < 20; h++) { let ok = true; for (let a = 0; a < w; a++) if (tiles[idx(x + a, y + h)] !== TT.FREE || claimed[idx(x + a, y + h)]) { ok = false; break; } if (!ok) break; }
      for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) claimed[idx(x + a, y + b)] = 1;
      rects.push({ x0: x, y0: y, x1: x + w - 1, y1: y + h - 1 }); }
    for (const r of rects) genCell(r, dist((r.x0 + r.x1) >> 1, (r.y0 + r.y1) >> 1, true), rnd);
  }
  fillBand(SHIFT, MW, rnd);
  // one clean Chicory Bend | Couronne Point line: block fill zones whole rectangles by their centre, so re-cut the two districts at WB_SPLIT
  for (let i = 0; i < zone.length; i++) if (zone[i] === DZ.gretna || zone[i] === DZ.algiers) zone[i] = i % MW < WB_SPLIT ? DZ.gretna : DZ.algiers;
  if (SHIFT > 0) {
    ST.forEach((s, n) => {
      if (s.cityStart84 == null) return;
      for (let tx = s.a; tx < s.cityStart84; tx++) for (let ty = s.p; ty <= s.p + 1; ty++) {
        const i = idx(tx, ty), t = tiles[i];
        if (sV[i] && t === TT.ROAD) ow[i] = 0;
        else if (t === TT.FREE || t === TT.WALK || t === TT.GRASS || t === TT.SWAMP)
          tiles[i] = s.dirt ? TT.DIRT : TT.ROAD;
        else throw new Error('Blocked western approach ' + s.k + ' at ' + tx + ',' + ty);
        if (!s.track || ty === s.p + 1) sH[i] = n + 1;   // a track keeps its name on one row only: edgeOK() never passes, so traffic never turns down the dead end
      }
    });
    edgeMemo.clear();
    for (let k = trees.length - 1; k >= 0; k--) {
      const tx = Math.floor(trees[k].x / T), ty = Math.floor(trees[k].y / T);
      if (tx >= CAMP_X - 3 && tx < LL_X0 && (ty === 172 || ty === 173)) trees.splice(k, 1);
    }
    const westRnd = mulberry(1985);
    prepareBand(0, SHIFT, WEST_MEDIANS, westRnd);
    for (let j = 23; j < 77; j += 3) {
      if (tileAt(23, j) !== TT.GRASS || tileAt(25, j) !== TT.GRASS) continue;
      for (const tx of [23, 25]) tree(tx * T, (j + .5) * T, 36 + westRnd() * 7, 0);
    }
    fillBand(0, SHIFT, westRnd);
  }
  for (let k = 0; k < tiles.length; k++) if (tiles[k] === TT.FREE) tiles[k] = TT.GRASS;
  placeMomHouse84();
  parkSites84();
  for (const L of LM) if (!LOC[L.id]) console.warn('landmark not placed', L.id);
  for (let k = trees.length - 1; k >= 0; k--) { const t = tileAt(Math.floor(trees[k].x / T), Math.floor(trees[k].y / T)); if (t === TT.WATER || t === TT.ROAD || t === TT.BRIDGE || t === TT.WHARF || t === TT.BLD || t === TT.TRACK) trees.splice(k, 1); }
  // ferry landing ticket booths: small set dressing on the plaza/grass beside each crossing point (decor only, clear of the ferry lane itself)
  // late street stubs (the Victory Avenue landing): pave the wharf and name the tiles, after every block is built
  ST.forEach((s, n) => { if (!s.late) return;
    for (let t = s.a; t <= s.b; t++) for (let w = 0; w < 2; w++) { const tx = s.ax === 'H' ? t : s.p + w, ty = s.ax === 'H' ? s.p + w : t; if (!inb(tx, ty)) continue; const i = idx(tx, ty);
      if (tiles[i] === TT.WATER || tiles[i] === TT.BLD) continue; tiles[i] = TT.ROAD; if (s.ax === 'H') sH[i] = n + 1; else sV[i] = n + 1; } });
  for (const [bx, by, side] of [[187 + SHIFT, 126], [187 + SHIFT, 152], [96 + SHIFT, 165, 'E'], [66 + SHIFT, 138]]) {
    let clearSpot = true;
    for (let b = 0; b < 2 && clearSpot; b++) for (let a = 0; a < 3 && clearSpot; a++) { const t = tiles[idx(bx + a, by + b)]; if (t !== TT.PLAZA && t !== TT.GRASS && t !== TT.WHARF) clearSpot = false; }
    if (!clearSpot) continue;
    for (let b = 0; b < 2; b++) for (let a = 0; a < 3; a++) tiles[idx(bx + a, by + b)] = TT.BLD;
    buildings.push({ x: bx, y: by, w: 3, h: 2, kind: 'shed', c1: '#d9c9a0', c2: '#6b6f78', seed: (bx * 31 + by) | 0, sign: 'FERRY TICKETS', side: side || 'W' });
  }
  // lamps at real intersections
  for (const c of VX) for (const r of HY) { if (!(isRoad(c, r) && isRoad(c + 1, r + 1))) continue; if (!(sH[idx(c, r)] && sV[idx(c, r)])) continue; if (tileAt(c, r) === TT.DIRT) continue;
    if (!solidAt(c - 1, r - 1) && !isRoad(c - 1, r - 1)) lamps.push({ x: (c - .3) * T, y: (r - .3) * T }); if (!solidAt(c + 2, r + 2) && !isRoad(c + 2, r + 2)) lamps.push({ x: (c + 2.3) * T, y: (r + 2.3) * T }); }
  buildings.forEach((b, n) => { for (let cy = b.y >> 3; cy <= (b.y + b.h) >> 3; cy++) for (let cx = b.x >> 3; cx <= (b.x + b.w) >> 3; cx++) { const k = cy * BIW + cx; if (!bIndex.has(k)) bIndex.set(k, []); bIndex.get(k).push(n); } });
  // ferry landings + extra named points
  LOC.ferryE = { x: (182 + SHIFT) * T, y: 130.4 * T, cx: (182 + SHIFT) * T, cy: 130.4 * T };
  LOC.ferryW = { x: (182 + SHIFT) * T, y: (bsA[181 + SHIFT] + .6) * T, cx: (182 + SHIFT) * T, cy: (bsA[181 + SHIFT] + .6) * T };
  LOC.ferryGretna = { x: (101 + SHIFT) * T, y: (bsA[100 + SHIFT] + .6) * T, cx: (101 + SHIFT) * T, cy: (bsA[100 + SHIFT] + .6) * T };
  LOC.ferryJackson = { x: (61 + SHIFT) * T, y: (bnA[60 + SHIFT] - .6) * T, cx: (61 + SHIFT) * T, cy: (bnA[60 + SHIFT] - .6) * T };
  LOC.marina = { x: (145 + SHIFT) * T, y: 9.3 * T, cx: (145.5 + SHIFT) * T, cy: 10.5 * T };
  LOC.wharf = { x: (70.5 + SHIFT) * T, y: 138.4 * T, cx: (70.5 + SHIFT) * T, cy: 138.4 * T };
  LOC.fair = { x: (134.5 + SHIFT) * T, y: 129.5 * T, cx: (134.5 + SHIFT) * T, cy: 128.5 * T };
  if (!LOC.camp) LOC.camp = { x: (CAMP_X + .5) * T, y: 178 * T, cx: (CAMP_X + .5) * T, cy: 173.5 * T };
  bridge84 = planBridge84();
}

/* place one story landmark inside block r */
function placeLM(L, r, R, rnd) {
  let bx, by; const o = { side: L.side };
  if (L.xy) { bx = L.xy[0]; by = L.xy[1];
    for (let b = -1; b <= L.h; b++) for (let a = -1; a <= L.w; a++) { const i = idx(bx + a, by + b), t = tiles[i]; if (t === TT.ROAD || t === TT.WATER || t === TT.BRIDGE || t === TT.BLD) continue; tiles[i] = (a < 0 || b < 0 || a >= L.w || b >= L.h) ? TT.WALK : TT.FREE; }
    if (L.side === 'N') { o.x = (bx + L.w / 2) * T; o.y = (by - .5) * T; o.cx = o.x; o.cy = (by - 1.5) * T; }
    else if (L.side === 'S') { o.x = (bx + L.w / 2) * T; o.y = (by + L.h + .5) * T; o.cx = o.x; o.cy = (by + L.h + 1.5) * T; }
    else if (L.side === 'W') { o.x = (bx - .5) * T; o.y = (by + L.h / 2) * T; o.cx = (bx - 1.5) * T; o.cy = o.y; }
    else { o.x = (bx + L.w + .5) * T; o.y = (by + L.h / 2) * T; o.cx = (bx + L.w + 1.5) * T; o.cy = o.y; }
  } else {
    const Wd = R.x1 - R.x0 + 1, Hd = R.y1 - R.y0 + 1, mx = R.x0 + ((Wd - L.w) >> 1), my = R.y0 + ((Hd - L.h) >> 1);
    if (L.side === 'S') { bx = mx; by = R.y1 - L.h + 1; } else if (L.side === 'N') { bx = mx; by = R.y0; } else if (L.side === 'W') { bx = R.x0; by = my; } else { bx = R.x1 - L.w + 1; by = my; }
    if (L.side === 'S') { o.x = (bx + L.w / 2) * T; o.y = (r.y1 + .5) * T; o.cx = o.x; o.cy = (r.y1 + 1.5) * T; }
    if (L.side === 'N') { o.x = (bx + L.w / 2) * T; o.y = (r.y0 + .5) * T; o.cx = o.x; o.cy = (r.y0 - .5) * T; }
    if (L.side === 'W') { o.x = (r.x0 + .5) * T; o.y = (by + L.h / 2) * T; o.cx = (r.x0 - .5) * T; o.cy = o.y; }
    if (L.side === 'E') { o.x = (r.x1 + .5) * T; o.y = (by + L.h / 2) * T; o.cx = (r.x1 + 1.5) * T; o.cy = o.y; }
  }
  if (!freeRect(bx, by, L.w, L.h)) { console.warn('landmark blocked', L.id, bx, by); return; }
  addB(bx, by, L.w, L.h, L.kind, L.c, L.roof || pick(rnd, PAL.roof), rnd, { sign: L.sign, side: L.side, lm: L.id });
  LOC[L.id] = o;
}
const inR = (p, r) => p[0] >= r.x0 && p[0] <= r.x1 && p[1] >= r.y0 && p[1] <= r.y1;

function westCell84(r, R, type, rnd) {
  const W = R.x1 - R.x0 + 1, H = R.y1 - R.y0 + 1;
  function put(x, y, w, h, kind, pal, side, sign = '') {
    if (x < R.x0 || y < R.y0 || x + w - 1 > R.x1 || y + h - 1 > R.y1 || !freeRect(x, y, w, h)) return;
    addB(x, y, w, h, kind, pick(rnd, pal), pick(rnd, PAL.roof), rnd, { side, sign });
  }
  function oak(x, y, rad) {
    if (tileAt(Math.floor(x), Math.floor(y)) === TT.FREE) tree(x * T, y * T, rad, 0);
  }
  if (type === 'oldmetairie' && W === 12 && H >= 12) {
    const facing = r.x0 < 20 ? 'E' : 'W';
    const outer = r.x0 === 6 && r.y0 === 64 ? -1 : facing === 'E' ? 0 : 1;
    for (const side of ['W', 'E']) {
      const left = side === 'W', curb = left ? R.x0 + .55 : R.x1 + .45;
      for (let j = 0; j < 2; j++) {
        const lo = R.y0 + Math.floor(j * H / 2), hi = R.y0 + Math.floor((j + 1) * H / 2);
        const manor = side === facing || j === outer;
        const back = rnd() < .3 ? 3 : 2;
        const bx = left ? R.x0 + back : R.x1 - 1 - back;
        put(bx, Math.floor((lo + hi) / 2) - 1, 2, 2, manor ? 'mansion' : 'ranch', manor ? PAL.mansion : PAL.ranch, side);
        oak(curb, lo + .9, 34 + rnd() * 7);
        if (hi - lo >= 8) oak(curb, hi - 1.8, 32 + rnd() * 6);
      }
    }
  } else if (type === 'oldmetairie' && r.x0 === 44 && r.y0 === 42) {
    put(R.x0, R.y0, 2, 2, 'store', PAL.store, 'N', 'BEAU PRÉ FLORIST');
    put(R.x0, R.y1 - 1, 2, 2, 'store', PAL.store, 'S', 'RIDGE BAKERY');
  } else if (type === 'westwego' && r.x0 === 6 + LLX && r.y0 === 158) {
    put(R.x0, R.y0, 4, 3, 'shed', PAL.shed, 'N', 'SALETTE PACKING');
    put(R.x1 - 1, R.y0, 2, 3, 'shed', PAL.shed, 'N', 'ICE & FUEL');
    fillFree(R, TT.LOT);
  } else if (type === 'westwego' && r.x0 === 18 + LLX && r.y0 === 166) {
    const signs = ['FRESH SHRIMP', 'CRABS & OYSTERS', 'BAIT & TACKLE'];
    signs.forEach((sign, i) => put(R.x0 + 1 + 3 * i, R.y0, 2, 2, 'store', PAL.store, 'S', sign));
    fillFree(R, TT.LOT);
  } else if (type === 'westwego' && r.y1 === 171 && W >= 4 && H >= 4) {
    put(R.x0, R.y1 - 1, 2, 2, 'store', PAL.store, 'S', r.x0 === 6 + LLX ? 'NET & TWINE' : 'LANDING GROCERY');
    if (W >= 7) put(R.x1 - 2, R.y1 - 1, 3, 2, 'shed', PAL.shed, 'S', 'MARINE REPAIR');
    fillFree(R, TT.LOT);
  } else if (type === 'westwego' && r.y0 === 174 && W >= 8 && H >= 6) {
    for (const side of ['N', 'S']) {
      const by = side === 'N' ? R.y0 : R.y1 - 1;
      for (let a = 0; a < W; a += 2) {
        const ranch = a === (side === 'N' ? 2 : W - 4);
        put(R.x0 + a, by, ranch ? 2 : 1, 2, ranch ? 'ranch' : 'shotgun', ranch ? PAL.ranch : PAL.shot, side);
      }
    }
    for (let a = 1; a < W; a += 3) oak(R.x0 + a + .3, R.y0 + H / 2, 22 + rnd() * 7);
  } else {
    for (let y = R.y0; y <= R.y1; y += 4) for (let x = R.x0; x <= R.x1; x += 4) {
      if (rnd() >= .76) continue;
      const dx = Math.min(4, R.x1 - x + 1) - .8, dy = Math.min(4, R.y1 - y + 1) - .8;
      oak(x + .4 + rnd() * dx, y + .4 + rnd() * dy, 24 + rnd() * 12);
    }
  }
  fillFree(r, TT.GRASS);
}
function parkSites84() {
  const sites = G.W.parkSites84 = {posts:[]};
  for (const s of SPECIAL) {
    if (s.type !== 'audubon' && s.type !== 'citypark') continue;
    const zoo = s.type === 'audubon', X = s.r[0]+1, Y = s.r[1]+1;
    const paths = zoo ? [[5,4,13,1],[1,12,17,1],[5,5,1,7],[17,5,1,7]]
      : [[11,8,4,1],[4,9,6,1],[4,10,1,2],[8,10,1,2],[0,12,12,1],[6,13,2,3]];
    const pens = zoo ? [[1,13,7,3],[15,13,7,3],[18,3,4,4]] : [];
    const pads = zoo ? [[9,16,1,1],[13,16,1,1]] : [[2,9,1,1],[11,9,1,1],[13,7,1,1],[2,13,1,1],[11,13,1,1]];
    function each(rects,fn) {
      for (const [u,v,w,h] of rects) for (let j=0;j<h;j++) for (let i=0;i<w;i++)
        if (fn(X+u+i,Y+v+j) === false) {
        const x=X+u+i, y=Y+v+j;
        console.warn('Park tile rejected',s.type,{x,y,tile:tileAt(x,y),rect:[u,v,w,h]});
        return false;
      }
      return true;
    }
    const footprint = [2,4,10,4];
    const fixed = [...pads,...pens,...(zoo ? [] : [footprint])];
    if (!each(fixed,(x,y)=>tileAt(x,y)===TT.GRASS) ||
        !each(paths,(x,y)=>[TT.GRASS,TT.PLAZA].includes(tileAt(x,y))) ||
        (zoo && !each([[9,10,5,2]],(x,y)=>tileAt(x,y)===TT.POND))) {
      continue;
    }
    const site = {X,Y,pens,pads};
    if (zoo) sites.zoo = site;
    else {
      sites.museum = site;
      const [u,v,w,h] = footprint;
      site.b = addB(X+u,Y+v,w,h,'civic','#e8dfc9','#646872',()=>.84,{side:'S',museum84:true,sign:'NEW CRESCENT MUSEUM OF ART'});
    }
    each(paths,(x,y)=>{ tiles[idx(x,y)] = TT.PLAZA; });
    for (const [u,v] of pads) sites.posts.push({x:(X+u+.5)*T,y:(Y+v+.5)*T,r:zoo?10:12});
    for (const [u,v,w,h] of pens) {
      for (let i=0;i<=w*4;i++) for (const j of [0,h]) sites.posts.push({x:(X+u+i/4)*T,y:(Y+v+j)*T,r:4});
      for (let i=1;i<h*4;i++) for (const j of [0,w]) sites.posts.push({x:(X+u+j)*T,y:(Y+v+i/4)*T,r:4});
    }
    const trims = [...fixed,...paths,...(zoo ? [[9,15,5,2],[11,13,1,3]] : [[0,8,11,1]])];
    for (let i=trees.length-1;i>=0;i--) {
      const t=trees[i], a=t.x/T-X, b=t.y/T-Y;
      if (trims.some(([x,y,w,h])=>a>=x-.24 && b>=y-.24 && a<=x+w+.24 && b<=y+h+.24)) trees.splice(i,1);
    }
    decor.push({k:'label',x:(X+(zoo?11.5:7))*T,y:(Y+(zoo?14.8:7))*T,t:zoo?'CYPRESS BEND ZOO':'NEW CRESCENT MUSEUM OF ART'});
  }
}

function genCell(r, type, rnd) {
  const z = DZ[type]; if (z && r.x0 >= SHIFT) setZone(r, z);
  let x, y;
  const w0 = r.x1 - r.x0 + 1, h0 = r.y1 - r.y0 + 1;
  const noWalk = type === 'swamp' || type === 'camp' || type === 'marina' || type === 'circle' || type === 'wharf';
  const kerb = () => { for (y = r.y0; y <= r.y1; y++) for (x = r.x0; x <= r.x1; x++) {
    if (tiles[idx(x, y)] !== TT.FREE) continue;
    let adj = false; for (let b = -1; b <= 1 && !adj; b++) for (let a = -1; a <= 1; a++) { const t = tileAt(x + a, y + b); if (t === TT.ROAD || t === TT.BRIDGE) { adj = true; break; } }
    if (adj) tiles[idx(x, y)] = TT.WALK; } };
  // slivers: kerb or filler only
  if ((w0 < 3 || h0 < 3) && !noWalk) { kerb(); fillFree(r, (type === 'warehouse' || type === 'industrial' || type === 'cbd') ? TT.LOT : (type === 'fair' || type === 'market' || type === 'quarter') ? TT.PLAZA : type === 'wharf' ? TT.WHARF : type === 'swamp' ? TT.SWAMP : TT.GRASS); return; }
  if (!noWalk) kerb();
  const R = { x0: r.x0 + 1, y0: r.y0 + 1, x1: r.x1 - 1, y1: r.y1 - 1 }, W = R.x1 - R.x0 + 1, H = R.y1 - R.y0 + 1;
  for (const L of LM) if (!LOC[L.id] && inR(L.xy || L.at, r)) placeLM(L, r, R, rnd);
  if (SHIFT === 48 && (type === 'westwego' || (r.x1 < SHIFT && ['oldmetairie','lake','carrollton'].includes(type))))
    return westCell84(r, R, type, rnd);
  const dn = dens(R);
  const rowLots = (minW, maxW, dN, dS, fn) => { // two rows of lots facing the N and S streets
    for (const side of ['N', 'S']) { const depth = side === 'N' ? dN : dS; if (depth < 1) continue;
      const by = side === 'N' ? R.y0 : R.y1 - depth + 1;
      let lx = R.x0; while (lx <= R.x1) { let w = minW + ((rnd() * (maxW - minW + 1)) | 0); if (lx + w - 1 > R.x1) w = R.x1 - lx + 1; fn(lx, by, w, depth, side); lx += w; } }
  };
  const park = () => { for (y = r.y0; y <= r.y1; y++) for (x = r.x0; x <= r.x1; x++) if (tiles[idx(x, y)] === TT.FREE) { tiles[idx(x, y)] = TT.GRASS; if (rnd() < .22) tree((x + rnd()) * T, (y + rnd()) * T, 22 + rnd() * 14, 0); } };
  const tombs = () => { for (y = R.y0; y <= R.y1; y++) for (x = R.x0; x <= R.x1; x++) { if (tiles[idx(x, y)] !== TT.FREE) continue; const mid = (x === ((R.x0 + R.x1) >> 1)) || (y === ((R.y0 + R.y1) >> 1)); if (mid) tiles[idx(x, y)] = TT.PLAZA; else if (((x - R.x0) % 2 === 0) && ((y - R.y0) % 2 === 0)) tiles[idx(x, y)] = TT.TOMB; } };
  // what the map data says is a park or a burial ground stays one
  const generic = ['quarter','cbd','warehouse','uptown','carrollton','irish','central','treme','marigny','bywater','algiers','midcity','gentilly'].includes(type);
  if (generic && dn.valid && dn.park > .5) { park(); return; }
  if (generic && dn.valid && dn.cem > .45) { setZone(r, DZ.cemetery); tombs(); return; }
  switch (type) {
    case 'quarter': {
      const dN = Math.max(1, H >> 1), dS = Math.max(1, H >> 1);
      rowLots(1, 2, dN, dS, (lx, by, w, h, side) => { if (!freeRect(lx, by, w, h)) return; if (dn.valid && dn.b < .22 && rnd() < .5) return; const corner = (lx === R.x0 || lx + w - 1 === R.x1); addB(lx, by, w, h, 'townhouse', pick(rnd, PAL.creole), pick(rnd, PAL.roof), rnd, { side, sign: corner && rnd() < .7 ? signFor('quarter', rnd) : '' }); });
      if (H === 3 && rnd() < .5) { const cx = R.x0 + 1 + ((rnd() * Math.max(1, W - 2)) | 0); tree((cx + .5) * T, (R.y0 + 1.5) * T, 14 + rnd() * 5, rnd() < .5 ? 2 : 0); }
      fillFree(r, TT.PLAZA); break; }
    case 'cbd': case 'warehouse': case 'industrial': {
      const big = type === 'cbd';
      if (dn.valid ? dn.b < .1 : rnd() < .18) { fillFree(R, TT.LOT); for (let yy = R.y0; yy <= R.y1; yy += 2) for (let xx = R.x0; xx <= R.x1; xx++) if (tiles[idx(xx, yy)] === TT.LOT && rnd() < .7) lots.push({ x: (xx + .5) * T, y: (yy + .5) * T, a: Math.PI / 2 }); break; }
      const tall = dn.valid ? dn.tall : (big ? .4 : .05), size = dn.valid ? dn.size : 2;
      const mk = (ax, ay, aw, ah, side) => { if (aw < 1 || ah < 1) return; const isT = big ? (tall > .3 || rnd() < tall * 1.6 + .08) : (tall > .5 && rnd() < .5);
        const kind = isT ? 'tower' : big ? (rnd() < .45 ? 'civic' : 'store') : (rnd() < .78 ? 'shed' : 'store');
        const b = addB(ax, ay, aw, ah, kind, pick(rnd, kind === 'tower' ? PAL.tower : kind === 'shed' ? PAL.shed : kind === 'civic' ? PAL.mansion : PAL.store), pick(rnd, PAL.roof), rnd, { side, sign: rnd() < .5 ? signFor(type, rnd) : '' });
        if (kind === 'tower') b.seed = towerSeed(rnd, tall * 1.15 + rnd() * .25 - .1); };
      for (let ax = R.x0; ax <= R.x1;) { let aw = Math.min(R.x1 - ax + 1, (size >= 2.6 ? 6 : 3) + ((rnd() * 3) | 0)); if (R.x1 - (ax + aw) + 1 < 2) aw = R.x1 - ax + 1;
        if (dn.valid && rnd() > dn.b * 2.6 + .3) { ax += aw; continue; }
        if (H >= 4 && rnd() < (size > 2.2 ? .25 : .6)) { for (const [ay, ah] of [[R.y0, H >> 1], [R.y0 + (H >> 1), H - (H >> 1)]]) if (freeRect(ax, ay, aw, ah)) mk(ax, ay, aw, ah, ay === R.y0 ? 'N' : 'S'); }
        else if (freeRect(ax, R.y0, aw, H)) mk(ax, R.y0, aw, H, 'N');
        else { for (let yy = R.y0; yy <= R.y1; yy++) for (let xx = ax; xx < ax + aw; xx++) { if (freeRect(xx, yy, 2, 2) && xx + 1 < ax + aw) mk(xx, yy, 2, 2, yy === R.y0 ? 'N' : 'S'); else if (freeRect(xx, yy, 1, 1) && rnd() < .5) mk(xx, yy, 1, 1, 'N'); } }
        ax += aw; }
      fillFree(r, big ? TT.PLAZA : TT.LOT); break; }
    case 'uptown': case 'carrollton': {
      // Look across up to two road lanes and two grass tiles.
      const facesRail = dir => {
        const edge = dir < 0 ? r.y0 : r.y1;

        for (let tx = R.x0; tx <= R.x1; tx++) {
          if (tileAt(tx, edge + dir) !== TT.ROAD) continue;

          for (let n = 2; n <= 5; n++) {
            const t = tileAt(tx, edge + dir * n);

            if (t === TT.TRACK) return true;
            if (t !== TT.ROAD && t !== TT.GRASS) break;
          }
        }

        return false;
      };

      const railN = facesRail(-1);
      const railS = facesRail(1);

      const sideA = railN ? 'N' : railS ? 'S' :
                    ((r.x0 + r.y0) & 1) ? 'N' : 'S';

      const sides = H >= 6 ? ['N', 'S'] : [sideA];

      if (W >= 2 && H >= 3) {
        const chance = dn.valid ? Math.min(.95, .45 + dn.b * 1.6) : .9;
        const lots = Math.max(1, Math.round(W / 3.5));
        const pitch = W / lots;
        const deep = H >= 3 * sides.length + 2;

        for (const side of sides) {
          const north = side === 'N';
          const phase = rnd();

          for (let i = 0; i < lots; i++) {
            const bx = R.x0 + Math.floor((i + .5) * pitch + phase) - 1;
            const setback = deep && rnd() < .4 ? 2 : 1;
            const by = north ? R.y0 + setback : R.y1 - 1 - setback;
            const top = north ? R.y0 : by;

            // Check the yard and footprint together.
            // Only the house becomes BLD.
            if (!freeRect(bx, top, 2, 2 + setback) || rnd() >= chance) continue;

            const kind84 = churchLot84(bx, by, 2, 2, side) ? 'church' : 'mansion';
            addB(
              bx, by, 2, 2, kind84,
              pick(rnd, PAL.mansion),
              pick(rnd, PAL.roof),
              rnd,
              { side }
            );
          }
        }
      }

      // One oak per available frontage tile.
      // Keep the sidewalk clear.
      const frontage = (ty, north, rail) => {
        for (let tx = R.x0; tx <= R.x1; tx++) {
          if (tiles[idx(tx, ty)] !== TT.FREE) continue;

          const dx = .33 + rnd() * .34;
          const dy = .28 + rnd() * .16;

          tree(
            (tx + dx) * T,
            (ty + (north ? dy : 1 - dy)) * T,
            (rail ? 39 : 35) + rnd() * 8,
            0
          );
        }
      };

      frontage(R.y0, true, railN);

      if (H > 1) {
        frontage(R.y1, false, railS);
      }

      // Smaller oaks on side streets.
      // The frontage rows own the corners.
      for (let ty = R.y0 + 1; ty < R.y1; ty += 2) {
        if (tiles[idx(R.x0, ty)] === TT.FREE) {
          tree(
            (R.x0 + .4) * T,
            (ty + .35 + rnd() * .3) * T,
            27 + rnd() * 8,
            0
          );
        }

        if (W > 1 && tiles[idx(R.x1, ty)] === TT.FREE) {
          tree(
            (R.x1 + .6) * T,
            (ty + .35 + rnd() * .3) * T,
            27 + rnd() * 8,
            0
          );
        }
      }

      fillFree(r, TT.GRASS);
      break; }
    case 'irish': case 'central': case 'treme': case 'marigny': case 'bywater': case 'algiers': case 'gretna': case 'midcity': case 'gentilly': {
      const dS = Math.min(3, Math.max(1, H >> 1)), dN = Math.min(3, Math.max(1, H <= 3 ? H - dS : dS));
      const skip = dn.valid ? Math.max(.04, Math.min(.6, 1 - dn.b * 2.3)) : (type === 'gretna' ? .22 : .1);
      const bigP = dn.valid ? Math.max(0, (dn.size - 1.6) * .35) : .04;
      const first84 = buildings.length;
      rowLots(1, 1, dN, dS, (lx, by, w, h, side) => {
        if (rnd() < skip) { if (rnd() < .6) tree((lx + .5) * T, (by + h / 2) * T, 20 + rnd() * 10, 0); return; }
        const corner = lx === R.x0 || lx === R.x1;
        if (corner && rnd() < .35 && freeRect(lx, by, 1, Math.min(2, h))) { addB(lx, side === 'N' ? by : by + h - Math.min(2, h), 1, Math.min(2, h), 'store', pick(rnd, PAL.store), pick(rnd, PAL.roof), rnd, { side, sign: signFor(type, rnd) }); return; }
        if (rnd() < bigP && lx + 1 <= R.x1 && freeRect(lx, by, 2, h)) { addB(lx, by, 2, h, rnd() < .5 ? 'shed' : 'store', pick(rnd, PAL.shed), pick(rnd, PAL.roof), rnd, { side }); return; }
        if (freeRect(lx, by, w, h)) addB(lx, by, w, h, 'shotgun', pick(rnd, PAL.shot), pick(rnd, PAL.roof), rnd, { side });
      });
      pairChurchLots84(first84, type);
      if (rnd() < .6) tree((R.x0 + rnd() * W) * T, (r.y0 + .5) * T, 22 + rnd() * 10, 0);
      if (type === 'treme' || type === 'central' || type === 'gentilly') { if (rnd() < .4) tree((R.x0 + rnd() * W) * T, (r.y1 + .5) * T, 22 + rnd() * 10, 0); }
      break; }
    case 'lake': case 'metairie': case 'east': {
      for (const side of ['N', 'S']) { const by = side === 'N' ? R.y0 : R.y1 - 1; for (let lx = R.x0; lx + 1 <= R.x1; lx += 3) { if (rnd() < .85 && freeRect(lx, by, 2, 2)) { const tall = rnd() < .5; addB(lx, tall ? by : (side === 'N' ? by : by + 1), 2, tall ? 2 : 1, 'ranch', pick(rnd, PAL.ranch), pick(rnd, PAL.roof), rnd, { side }); if (rnd() < .25) decor.push({ k: 'pool', x: (lx + 1) * T, y: (R.y0 + H / 2) * T }); } } }
      for (let n = 0; n < Math.max(3, W / 2); n++) tree((r.x0 + rnd() * w0) * T, (r.y0 + rnd() * h0) * T, 16 + rnd() * 10, rnd() < .4 ? 2 : 0);
      break; }
    case 'wharf': { // the uptown wharves: long sheds on the dock, a gap left open at the story wharf
      for (x = r.x0 + 1; x + 5 <= r.x1; x += 9) { if (x + 6 > 65 + SHIFT && x < 77 + SHIFT) continue; if (x < 36 + SHIFT) continue; const hh = Math.min(3, h0 - 2); if (freeRect(x, r.y0 + 1, 6, hh)) addB(x, r.y0 + 1, 6, hh, 'shed', pick(rnd, PAL.shed), pick(rnd, PAL.roof), rnd, { side: 'N', sign: rnd() < .4 ? signFor('warehouse', rnd) : '' }); }
      for (y = r.y0; y <= r.y1; y++) for (x = r.x0; x <= r.x1; x++) if (tiles[idx(x, y)] === TT.FREE) tiles[idx(x, y)] = x < 36 + SHIFT ? TT.LEVEE : TT.WHARF;
      break; }
    case 'market': { // the Quarter riverfront: brewery, cafe, the long market sheds, the river walk
      for (const [bx, bw, kind, sign, c] of [[190 + SHIFT, 5, 'civic', NAMES.brewery, '#b0a79a'], [199 + SHIFT, 4, 'store', '', '#c96f5a'], [208 + SHIFT, 4, 'store', '', '#7fa88c'], [241 + SHIFT, 6, 'shed', NAMES.market, '#d9c9a0'], [248 + SHIFT, 6, 'shed', NAMES.market, '#d9c9a0'], [255 + SHIFT, 6, 'shed', NAMES.market2, '#d9c9a0']]) if (bx >= r.x0 && bx + bw - 1 <= r.x1 && freeRect(bx, r.y0 + 1, bw, 2)) addB(bx, r.y0 + 1, bw, 2, kind, c, pick(rnd, PAL.roof), rnd, { side: 'N', sign: (sign || signFor('quarter', rnd)).toUpperCase() });
      for (x = r.x0; x <= r.x1; x += 5) if (tileAt(x, r.y1) === TT.FREE) tree((x + .5) * T, (r.y1 + .5) * T, 16, 2);
      if (221 + SHIFT >= r.x0 && 221 + SHIFT <= r.x1) decor.push({ k: 'steamboat', x: (221 + SHIFT + .5) * T, y: 130.5 * T, a: Math.PI / 2 }); // moored riverboat landmark, hull running east-west per Dylan, clear of the market sheds and the brewery
      fillFree(r, TT.PLAZA); break; }
    case 'citypark': case 'audubon': case 'tambourpark': {
      const cx = (R.x0 + R.x1) / 2, cy = (R.y0 + R.y1) / 2;
      if (type === 'tambourpark') { // the park behind the old wall, with the drum-circle square at its gate
        for (y = R.y1 - 4; y <= R.y1; y++) for (x = Math.round(cx) - 3; x <= Math.round(cx) + 3; x++) if (tiles[idx(x, y)] === TT.FREE) tiles[idx(x, y)] = TT.PLAZA;
        decor.push({ k: 'ring', x: (Math.round(cx) + .5) * T, y: (R.y1 - 1.5) * T });
        if (freeRect(R.x0 + 2, R.y0 + 1, 5, 3)) addB(R.x0 + 2, R.y0 + 1, 5, 3, 'civic', '#e6e2d6', '#6b6f78', rnd, { side: 'S', sign: NAMES.auditorium.toUpperCase() }); }
      for (y = R.y0; y <= R.y1; y++) for (x = R.x0; x <= R.x1; x++) { if (tiles[idx(x, y)] !== TT.FREE) continue; const dx = (x - cx) / (W * (type === 'tambourpark' ? .16 : .22)), dy = (y - (type === 'tambourpark' ? cy - 2 : cy)) / (H * .2); if (dx * dx + dy * dy < 1) tiles[idx(x, y)] = TT.POND; else if (Math.abs(x - Math.round(cx)) > W * .3 && (y === Math.round(cy))) tiles[idx(x, y)] = TT.PLAZA; else if (Math.abs(y - cy) > H * .28 && x === Math.round(cx)) tiles[idx(x, y)] = TT.PLAZA; }
      for (let n = 0; n < W * H / 5; n++) { const tx = R.x0 + rnd() * W, ty = R.y0 + rnd() * H; if (tileAt(tx | 0, ty | 0) === TT.FREE) tree(tx * T, ty * T, 26 + rnd() * 20, 0); }
      decor.push({ k: 'label', x: cx * T, y: (R.y0 + 1) * T, t: (type === 'citypark' ? NAMES.citypark : type === 'audubon' ? NAMES.audubon : NAMES.armstrong).toUpperCase() });
      break; }
    case 'cemetery': tombs(); break;
    case 'woods': park(); break;
    case 'circle': { // the column on its mound, in the middle of the streetcar avenue
      const sx = 117 + SHIFT, sy = 103; for (y = r.y0; y <= r.y1; y++) for (x = r.x0; x <= r.x1; x++) if (tiles[idx(x, y)] === TT.FREE) tiles[idx(x, y)] = (x === r.x0 || x === r.x1 || y === r.y0 || y === r.y1) ? TT.PLAZA : TT.GRASS;
      tiles[idx(sx, sy)] = TT.TOMB; zone[idx(sx, sy)] = DZ.square; decor.push({ k: 'statue', x: (sx + .5) * T, y: (sy + .5) * T });
      break; }
    case 'dome': {
      const cx = (r.x0 + r.x1 + 1) / 2, cy = (r.y0 + r.y1 + 1) / 2, rad = Math.min(W, H) / 2 + .4;
      for (y = R.y0; y <= R.y1; y++) for (x = R.x0; x <= R.x1; x++) { const dx = x + .5 - cx, dy = y + .5 - cy; if (dx * dx + dy * dy < (rad - .3) * (rad - .3) && tiles[idx(x, y)] === TT.FREE) tiles[idx(x, y)] = TT.BLD; }
      buildings.push({ x: R.x0, y: R.y0, w: W, h: H, kind: 'dome', cx: cx * T, cy: cy * T, r: rad * T, c1: '#cfd3cf', c2: '#9aa0a0', seed: 1, sign: '', side: 'S' });
      fillFree(r, TT.PLAZA); break; }
    case 'cathedral': { // the cathedral faces the square and the river; the old council house and the priests' house flank it
      const cw = 4, cx0 = R.x0 + ((W - cw) >> 1);
      if (freeRect(cx0, R.y0, cw, H)) addB(cx0, R.y0, cw, H, 'cathedral', '#efe6d0', '#5a5f6e', rnd, { side: 'S', sign: '' });
      if (freeRect(R.x0, R.y0, cx0 - R.x0 - 1, H)) addB(R.x0, R.y0, cx0 - R.x0 - 1, H, 'civic', '#d9cdb4', '#5a5f6e', rnd, { side: 'S', sign: NAMES.cabildo.toUpperCase() });
      if (freeRect(cx0 + cw + 1, R.y0, R.x1 - cx0 - cw, H)) addB(cx0 + cw + 1, R.y0, R.x1 - cx0 - cw, H, 'civic', '#d9cdb4', '#5a5f6e', rnd, { side: 'S', sign: NAMES.presbytere.toUpperCase() });
      fillFree(r, TT.PLAZA); break; }
    case 'square': {
      const sx = (R.x0 + R.x1) >> 1, sy = (R.y0 + R.y1) >> 1; if (tiles[idx(sx, sy)] === TT.FREE) tiles[idx(sx, sy)] = TT.TOMB;
      decor.push({ k: 'statue', x: (sx + .5) * T, y: (sy + .5) * T });
      for (y = R.y0; y <= R.y1; y++) for (x = R.x0; x <= R.x1; x++) if (tiles[idx(x, y)] === TT.FREE) tiles[idx(x, y)] = (x === sx || x === sx + 1 || y === sy || x === R.x0 || x === R.x1) ? TT.PLAZA : TT.GRASS;
      tree((R.x0 + 1.5) * T, (R.y0 + .6) * T, 20, 0); tree((R.x1 - .5) * T, (R.y0 + .6) * T, 20, 0); tree((R.x0 + 1.5) * T, (R.y1 + .4) * T, 20, 0); tree((R.x1 - .5) * T, (R.y1 + .4) * T, 20, 0);
      fillFree(r, TT.PLAZA); break; }
    case 'fair': fillFree(r, TT.PLAZA); break;
    case 'race': {
      const cx = (R.x0 + R.x1 + 1) / 2, cy = (R.y0 + R.y1 + 1) / 2;
      for (y = R.y0; y <= R.y1; y++) for (x = R.x0; x <= R.x1; x++) { if (tiles[idx(x, y)] !== TT.FREE) continue; const dx = (x + .5 - cx) / (W * .46), dy = (y + .5 - cy) / (H * .42), d2 = dx * dx + dy * dy; if (d2 < 1 && d2 > .48) tiles[idx(x, y)] = TT.DIRT; }
      if (freeRect(R.x0 + 2, R.y0, W - 4, 1)) addB(R.x0 + 2, R.y0, W - 4, 1, 'shed', '#b9b2a2', '#6b6f78', rnd, { sign: (NAMES.track + ' GRANDSTAND').toUpperCase(), side: 'N' });
      break; }
    case 'beach': {
      fillFree(r, TT.PLAZA);

      beach84 = {
        x: (R.x0 + W / 2) * T,
        z: (R.y0 + H / 2) * T,
        w: W * T,
        d: H * T
      };

      decor.push({
        k: 'label',
        x: beach84.x,
        y: (r.y0 + .5) * T,
        t: NAMES.beach.toUpperCase()
      });

      break; }
    case 'pelican': {
      fillFree(R, TT.LOT);
      const bx = R.x1 - 3, by = R.y0 + 1; for (let b = 0; b < 3; b++) for (let a = 0; a < 4; a++) tiles[idx(bx + a, by + b)] = TT.FREE;
      addB(bx, by, 4, 3, 'roadhouse', '#3a2f4a', '#2a2436', rnd, { sign: 'THE PELICAN ROOM', side: 'E', lm: 'pelican' });
      LOC.pelican = { x: (r.x1 + .5) * T, y: (by + 1.5) * T, cx: (r.x1 + 1.5) * T, cy: (by + 1.5) * T, side: 'E' };
      for (let yy = R.y0; yy <= R.y1; yy += 2) for (let xx = R.x0; xx < bx - 1; xx += 1) if (tiles[idx(xx, yy)] === TT.LOT && rnd() < .5) lots.push({ x: (xx + .5) * T, y: (yy + .5) * T, a: Math.PI / 2 });
      break; }
    case 'swamp': {
      for (y = r.y0; y <= r.y1; y++) for (x = r.x0; x <= r.x1; x++) if (tiles[idx(x, y)] === TT.FREE) { tiles[idx(x, y)] = TT.SWAMP; if (rnd() < .16) tree((x + rnd()) * T, (y + rnd()) * T, 18 + rnd() * 12, 1); }
      if (!LOC.camp && r.y0 >= 174 && r.x0 <= CAMP_X - 3 && r.x1 >= CAMP_X + 4) { // the Comeaux camp, south of the shell road
        const cx = CAMP_X;
        for (y = r.y0; y <= r.y0 + 5; y++) for (x = cx - 3; x <= cx + 3; x++) if (inb(x, y)) tiles[idx(x, y)] = TT.DIRT;
        for (let k = trees.length - 1; k >= 0; k--) { const t = trees[k]; if (t.x > (cx - 4) * T && t.x < (cx + 5) * T && t.y > (r.y0 - 1) * T && t.y < (r.y0 + 7) * T) trees.splice(k, 1); }
        tiles[idx(cx - 3, r.y0 + 4)] = TT.FREE; tiles[idx(cx - 2, r.y0 + 4)] = TT.FREE; addB(cx - 3, r.y0 + 4, 2, 1, 'shack', '#8a6a4a', '#9aa0a0', rnd, { sign: '' });
        tiles[idx(cx + 3, r.y0 + 3)] = TT.FREE; addB(cx + 3, r.y0 + 3, 1, 2, 'shack', '#7a5a3e', '#8a9090', rnd, { sign: '' });
        decor.push({ k: 'ring', x: (cx + .5) * T, y: (r.y0 + 2) * T });
        LOC.camp = { x: (cx + .5) * T, y: (r.y0 + 2) * T, cx: (cx + .5) * T, cy: (r.y0 - .5) * T };
      }
      break; }
    case 'marina': { // piers out into the lake
      for (let px = r.x0 + 1; px <= r.x1; px += 3) for (let py = 3; py < 10; py++) { const t = tileAt(px, py); if (t === TT.WATER || t === TT.SAND || t === TT.FREE) tiles[idx(px, py)] = TT.WHARF; }
      for (let px = r.x0; px <= r.x1; px++) for (const py of [8, 9]) if (tileAt(px, py) !== TT.ROAD) tiles[idx(px, py)] = TT.WHARF;
      decor.push({ k: 'label', x: (r.x0 + 6) * T, y: 9.4 * T, t: NAMES.marina.toUpperCase() });
      for (let px = r.x0 + 2; px <= r.x1; px += 3) for (let py = 3; py < 8; py += 2) if (tileAt(px, py) === TT.WATER) decor.push({ k: 'boat', x: (px + .5) * T, y: (py + .5) * T, c: pick(rnd, ['#f2efe6','#d9e6ee','#f5e6c8']) });
      break; }
  }
}

/* ---------- lane helpers for traffic ---------- */
function laneDir(tx, ty) { // returns array of permitted dirs on a road tile (0=E,1=S,2=W,3=N)
  const out = []; if (!isRoad(tx, ty)) return out; const i = idx(tx, ty);
  if (ow[i]) { out.push(ow[i] - 1); return out; }
  const vk = vIdx[tx], hk = hIdx[ty];
  if (vk >= 0 && sV[i] && (isRoad(tx, ty - 1) || isRoad(tx, ty + 1))) out.push(tx === VX[vk] ? 1 : 3);
  if (hk >= 0 && sH[i] && (isRoad(tx - 1, ty) || isRoad(tx + 1, ty))) out.push(ty === HY[hk] ? 2 : 0);
  return out;
}
function laneCoord(dir, tx, ty) { // centre line of the lane for a car heading `dir` near this tile
  if (inb(tx, ty)) { const o = owl[idx(tx, ty)]; if (o && o - 1 === dir) return ((dir === 0 || dir === 2) ? ty + .5 : tx + .5) * T; }
  if (dir === 0 || dir === 2) { let k = hIdx[ty]; if (k < 0) k = hIdx[ty - 1] >= 0 ? hIdx[ty - 1] : hIdx[Math.min(MH - 1, ty + 1)]; if (k < 0) return null; return (HY[k] + (dir === 0 ? 1.5 : .5)) * T; }
  let k = vIdx[tx]; if (k < 0) k = vIdx[tx - 1] >= 0 ? vIdx[tx - 1] : vIdx[Math.min(MW - 1, tx + 1)]; if (k < 0) return null; return (VX[k] + (dir === 3 ? 1.5 : .5)) * T;
}
const edgeMemo = new Map();
function edgeOK(vi, hj, d) { // may a car leave this intersection in direction d? (unbroken street to the next lattice node, not against a one-way)
  const k = vi * 400 + hj * 4 + d; let r = edgeMemo.get(k); if (r !== undefined) return r;
  const ni = vi + (d === 0 ? 1 : d === 2 ? -1 : 0), nj = hj + (d === 1 ? 1 : d === 3 ? -1 : 0); r = false;
  if (ni >= 0 && nj >= 0 && ni < VX.length && nj < HY.length) { r = true;
    if (d === 0 || d === 2) { const a = Math.min(VX[vi], VX[ni]), b = Math.max(VX[vi], VX[ni]) + 1; for (let x = a; x <= b && r; x++) for (let w = 0; w < 2 && r; w++) { const i = idx(x, HY[hj] + w); if (!isRoad(x, HY[hj] + w) || !sH[i] || (ow[i] && ow[i] !== d + 1)) r = false; } }
    else { const a = Math.min(HY[hj], HY[nj]), b = Math.max(HY[hj], HY[nj]) + 1; for (let y = a; y <= b && r; y++) for (let w = 0; w < 2 && r; w++) { const i = idx(VX[vi] + w, y); if (!isRoad(VX[vi] + w, y) || !sV[i] || (ow[i] && ow[i] !== d + 1)) r = false; } } }
  edgeMemo.set(k, r); return r;
}
function goodEdge(tx, ty) { // tile lies on a street segment that connects two intersections
  const vk = vIdx[tx], hk = hIdx[ty]; if (vk >= 0 && hk >= 0) return true;
  if (vk >= 0) { let j = -1; for (let q = 0; q < HY.length; q++) if (HY[q] <= ty) j = q; return j >= 0 && (edgeOK(vk, j, 1) || (j + 1 < HY.length && edgeOK(vk, j + 1, 3))); }
  if (hk >= 0) { let i = -1; for (let q = 0; q < VX.length; q++) if (VX[q] <= tx) i = q; return i >= 0 && (edgeOK(i, hk, 0) || (i + 1 < VX.length && edgeOK(i + 1, hk, 2))); }
  return false;
}
function districtAt(px, py) { const tx = Math.floor(px / T), ty = Math.floor(py / T); return inb(tx, ty) ? zone[idx(tx, ty)] : 0; }
/* street name under a world position: 'Valois Street', or 'Valois Street & Anjou Street' at a corner; '' away from any street */
function streetAt(px, py) { const tx = Math.floor(px / T), ty = Math.floor(py / T); if (!inb(tx, ty)) return ''; let i = idx(tx, ty), a = sH[i], b = sV[i];
  if (!a && !b) { for (let d = 1; d <= 3 && !a && !b; d++) for (const [ox, oy] of [[0, d], [0, -d], [d, 0], [-d, 0]]) { if (!inb(tx + ox, ty + oy)) continue; const j = idx(tx + ox, ty + oy); if (sH[j] || sV[j]) { a = sH[j]; b = sV[j]; break; } } }
  const na = a ? ST[a - 1].n : '', nb = b ? ST[b - 1].n : ''; return na && nb && na !== nb ? na + ' & ' + nb : (na || nb); }
const node = (x, y) => ({ x: (x + 1) * T, y: (y + 1) * T });
const ij = (x, y) => [vIdx[x], hIdx[y]];
/* named points and scripted drives used by the story (lattice nodes, so they follow the streets) */
const NODE = { lake: node(129 + SHIFT, 20), dome: node(129 + SHIFT, 70) };
const ROUTES = {
  bakery: [[261,113],[254,113],[247,113],[240,113],[240,106],[247,106],[254,106],[261,106],[261,113],[254,113],[247,113],[240,113],[233,113],[233,106],[240,106],[247,106],[254,106],[261,106],[268,106],[268,113],[261,113]].map(p => ij(p[0] + SHIFT, p[1])),
  armored: [[129,70],[138,70],[138,78],[138,85],[160,85],[160,92],[169,92],[169,85],[169,78],[160,78],[160,85],[169,85]].map(p => ij(p[0] + SHIFT, p[1]))
};
const SPOTS = {
  attract: { x: 222 * T, y: 100.5 * T },
  vendors: [[227.5, 114.6], [202.5, 107.6], [250.5, 107.6], [176.5, 110.5], [156.5, 100.5], [215.5, 86.5], [238.5, 122.5]],
  buskers: [[224.2, 115.5, 'horn'], [225.4, 115.6, 'box'], [223.0, 115.4, 'gtr'], [208.5, 100.6, 'horn'], [245.5, 93.6, 'gtr'], [194.5, 100.6, 'box']]
};
/* labels for the pause-menu map: [tile x, tile y, text, colour] */
const MAPLABELS = [[184, 4, NAMES.lake.toUpperCase(), '#9fd8ea'], [226, 139, NAMES.river.toUpperCase(), '#e0cfa0'], [228, 97, DN[1]], [150, 92, DN[2]], [70, 111, DN[3]], [70, 126, DN[4]], [240, 56, DN[5]], [286, 90, DN[6]], [334, 96, DN[7]], [70, 36, DN[8]], [236, 26, DN[19], '#b8f0a8'], [60, 16, DN[9]], [232, 166, DN[14]], [108, 177, DN[15]], [-14, 177, DN[16], '#b8f0a8'], [140, 139, DN[18], '#ff9ad0'], [330, 34, DN[12]], [20, 100, DN[20], '#b8f0a8'], [66, 88, DN[13]], [139, 63, 'Pelican Dome', '#ffe9a8'], [287, 36, DN[24], '#ffe9a8'], [146, 126, DN[17]]];
if (SHIFT) {
  SPOTS.attract.x += SHIFT * T;
  for (const p of SPOTS.vendors) p[0] += SHIFT;
  for (const p of SPOTS.buskers) p[0] += SHIFT;
  for (const p of MAPLABELS) p[0] += SHIFT;
}
const CREDIT = 'Street layout derived from OpenStreetMap data \u00a9 OpenStreetMap contributors';

/* ---------- chunk rendering ---------- */
if (SHIFT === 48) {
  if (MAPLABELS[0][0] === 184) for (const p of MAPLABELS) p[0] += SHIFT;
  MAPLABELS.push([24, 51, DN[28]], [(LL_X0 + LL_X1 + 1) / 2, 169, DN[29]], [138, 186, 'Tin Shed Crossing', '#cfe0c8'], [124, 168, 'Sugar Kettle', '#cfe0c8']);
}
const CS = 12 * T, CSC = 2;            // world units per chunk (12 tiles), render scale
/* Ground paint is in real world units (1 canvas unit = 1 world unit; a sedan is 22 x 46, a lane is one T = 48 tile).
   Markings keep their true size whatever T is: only the loose natural scatter (ripples, tufts, mud) spreads with the tile (q). */
const PAINT = { LW: 1.2, DASH: 24, DASH_EVERY: 2, ZW: 4, ZP: 8, ZL: 12, BAY: 24, RAIL_HALF: 7.5, RAIL_W: 2, TIE: 22, TIE_W: 3, TIE_P: 8, SLAB: 16 };
const chunkCache = new Map(); let chunkTick = 0;
const GROUND = { 0:'#1d5a6e', 1:'#3b3d44', 2:'#a8a69c', 3:'#55504a', 4:'#5f8f4e', 5:'#b9ad96', 6:'#7f9a66', 7:'#4b4f58', 8:'#8f7655', 9:'#4c6b45', 10:'#8b7350', 11:'#5f8f4e', 12:'#4a4c52', 13:'#6f9a55', 14:'#d9c9a0', 15:'#3f7f8a' };
function h2(x, y) { let n = x * 374761393 + y * 668265263; n = (n ^ (n >> 13)) * 1274126177; return ((n ^ (n >> 16)) >>> 0) / 4294967296; }
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; } return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')'; }

let lotSet = null; const lotRowMemo = new Map();
function lotRow(tx, ty) {             // paint only: 1 = bay row (parked cars sit nose-in on this row of the car park), 2 = driving aisle
  const key = ty * MW + tx; let r = lotRowMemo.get(key); if (r) return r;
  if (!lotSet) { lotSet = new Set(); for (const l of lots) lotSet.add(Math.floor(l.y / T) * MW + Math.floor(l.x / T)); }
  const has = y => { if (tileAt(tx, y) !== TT.LOT) return false; for (let x = tx; x > tx - 48 && tileAt(x, y) === TT.LOT; x--) if (lotSet.has(y * MW + x)) return true; for (let x = tx + 1; x < tx + 48 && tileAt(x, y) === TT.LOT; x++) if (lotSet.has(y * MW + x)) return true; return false; };
  r = has(ty) ? 1 : (has(ty - 1) || has(ty + 1)) ? 2 : (has(ty - 2) || has(ty + 2)) ? 1 : (ty & 1) ? 2 : 1;
  lotRowMemo.set(key, r); return r;
}
function drawTile(c, tx, ty, flat) {
  const q = T / 32, H = T / 2;
  let t = tileAt(tx, ty); if (flat && t === TT.TOMB) t = (inb(tx, ty) && zone[idx(tx, ty)] === DZ.square) ? TT.PLAZA : TT.GRASS; if (flat && t === TT.BLD) t = TT.PLAZA;
  const  X = tx * T, Y = ty * T, n = h2(tx, ty), z = inb(tx, ty) ? zone[idx(tx, ty)] : 0;
  let col = GROUND[t] || '#444';
  if (t === TT.WATER) { col = z === DZ.lakew ? '#2f6f86' : (n < .5 ? '#7a6a4a' : '#766646'); }
  if (t === TT.WALK && z === DZ.quarter) col = '#8f8a8a';
  if (t === TT.GRASS || t === TT.LEVEE || t === TT.TRACK) col = shade(col, (n - .5) * .12);
  if (t === TT.BLD) col = '#4a4640';
  c.fillStyle = col; c.fillRect(X, Y, T + .5, T + .5);
  if (t === TT.WATER) { c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 1; c.beginPath(); const o = n * 20 * q; c.moveTo(X + 4 * q, Y + 8 * q + o); c.quadraticCurveTo(X + 12 * q, Y + 4 * q + o, X + 22 * q, Y + 8 * q + o); c.stroke(); }
  else if (t === TT.ROAD || t === TT.BRIDGE) {
    const vk = vIdx[tx], hk = hIdx[ty], ti = idx(tx, ty);
    const vr = vk >= 0 && !!sV[ti], hr = hk >= 0 && !!sH[ti];
    const xs = (ax, ay) => inb(ax, ay) && (vr ? sH : sV)[idx(ax, ay)] && isRoad(ax, ay);
    const K = PAINT, d0 = (T - K.DASH) / 2, z0 = (T - K.ZL) / 2, zb = (T - (Math.ceil((T - K.ZW) / K.ZP) - 1) * K.ZP - K.ZW) / 2;
    if (n < .06 && t === TT.ROAD) { c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(X + 12 + n * 300, Y + H, 5, 3.5, n * 9, 0, 7); c.fill(); }   // the potholes, baby
    // centre line: thin dashes, one every other tile, each lane tile painting its own half of the line (a tile's fill covers its neighbour's overhang);
    // the 3D ground paints the business district's double line itself
    const dbl = flat && t === TT.ROAD && districtAt(X + H, Y + H) === DZ.cbd;
    c.fillStyle = 'rgba(235,225,190,.55)';
    if (vr && !hr) { const zeb = xs(tx, ty + 1) || xs(tx, ty - 1); if (ty % K.DASH_EVERY === 0 && !zeb && !dbl) c.fillRect(tx === VX[vk] ? X + T - K.LW / 2 : X, Y + d0, K.LW / 2, K.DASH); if (zeb) { c.fillStyle = 'rgba(240,240,235,.5)'; for (let k = zb; k < T - 1; k += K.ZP) c.fillRect(X + k, Y + z0, K.ZW, K.ZL); } }
    if (hr && !vr) { const zeb = xs(tx + 1, ty) || xs(tx - 1, ty); if (tx % K.DASH_EVERY === 0 && !zeb && !dbl) c.fillRect(X + d0, ty === HY[hk] ? Y + T - K.LW / 2 : Y, K.DASH, K.LW / 2); if (zeb) { c.fillStyle = 'rgba(240,240,235,.5)'; for (let k = zb; k < T - 1; k += K.ZP) c.fillRect(X + z0, Y + k, K.ZL, K.ZW); } }
    if (t === TT.BRIDGE) { c.fillStyle = '#7b8088'; if (tx === BRX) c.fillRect(X, Y, 3, T); else c.fillRect(X + T - 3, Y, 3, T); c.fillStyle = 'rgba(0,0,0,.25)'; if (ty % 2 === 0) c.fillRect(X, Y, T, 1.5); }
  } else if (t === TT.WALK || t === TT.PLAZA) { c.strokeStyle = 'rgba(0,0,0,.10)'; c.lineWidth = 1; c.beginPath(); for (let k = PAINT.SLAB - 1; k < T; k += PAINT.SLAB) { c.moveTo(X + k, Y); c.lineTo(X + k, Y + T); c.moveTo(X, Y + k); c.lineTo(X + T, Y + k); } c.stroke(); }
  else if (t === TT.TOMB) { c.save(); c.translate(X, Y); c.scale(q, q); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(9, 8, 20, 22); c.fillStyle = z === DZ.square ? '#7d8a80' : '#e6e4dc'; c.fillRect(6, 5, 20, 22); c.fillStyle = z === DZ.square ? '#5f6b63' : '#c9c7bd'; c.fillRect(6, 5, 20, 4); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(14, 12, 4, 10); c.fillRect(11, 15, 10, 3); c.restore(); }
  else if (t === TT.WHARF) { c.fillStyle = 'rgba(0,0,0,.18)'; for (let k = 6.5; k < T; k += 8) c.fillRect(X, Y + k, T, 1); }
  else if (t === TT.SWAMP) { c.fillStyle = 'rgba(40,70,60,.5)'; if (n < .5) { c.beginPath(); c.ellipse(X + H, Y + H, 12 * q, 8 * q, n * 6, 0, 7); c.fill(); } c.fillStyle = 'rgba(150,180,90,.35)'; c.fillRect(X + n * 24 * q, Y + (1 - n) * 24 * q, 5 * q, 3 * q); }
  else if (t === TT.DIRT) { c.fillStyle = 'rgba(0,0,0,.10)'; c.fillRect(X + n * 20 * q, Y + 10 * q, 8, 3); c.fillRect(X + 8 * q, Y + n * 22 * q, 3, 7); }
  else if (t === TT.TRACK) {            // streetcar track: rails under the car's wheel trucks (trucks at +-7.5 across a 22-wide car), sleepers a car's width long
    const K = PAINT; c.fillStyle = 'rgba(60,45,30,.6)'; for (let k = (K.TIE_P - K.TIE_W) / 2; k < T; k += K.TIE_P) c.fillRect(X + k, Y + H - K.TIE / 2, K.TIE_W, K.TIE);
    c.fillStyle = '#6b6b6b'; c.fillRect(X, Y + H - K.RAIL_HALF - K.RAIL_W / 2, T, K.RAIL_W); c.fillRect(X, Y + H + K.RAIL_HALF - K.RAIL_W / 2, T, K.RAIL_W); }
  else if (t === TT.LOT) {              // car park: cars are spawned nose-in at the tile centre, so a bay is centred there and the tile holds two
    if (lotRow(tx, ty) === 1) { const K = PAINT; c.fillStyle = 'rgba(243,230,196,.55)'; for (let k = (T / 2 + K.BAY / 2) % K.BAY; k < T; k += K.BAY) c.fillRect(X + k - K.LW / 2, Y + 1, K.LW, T - 2); } }
  else if (t === TT.POND) { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(X + n * 18 * q, Y + 12 * q, 10, 1.5); }
  else if (t === TT.GRASS && n > .93) { c.fillStyle = 'rgba(240,220,120,.5)'; c.fillRect(X + 10 * q, Y + 12 * q, 2, 2); c.fillRect(X + 18 * q, Y + 20 * q, 2, 2); }
  else if (t === TT.SAND) { c.fillStyle = 'rgba(0,0,0,.06)'; c.fillRect(X + n * 22 * q, Y + 6 * q, 3, 2); }
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }
function drawSign(c, b, X, Y, W, H) {
  if (!b.sign) return; const big = !!b.lm; c.font = '700 ' + (big ? 8.5 : 6.5) + 'px "Barlow Condensed", "Arial Narrow", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  let tw = c.measureText(b.sign).width + 8, th = big ? 12 : 9, sx = X + W / 2, sy;
  const vert = (b.side === 'W' || b.side === 'E') && H > W;
  c.save();
  if (vert) { sy = Y + H / 2; sx = b.side === 'W' ? X + th / 2 + 2 : X + W - th / 2 - 2; c.translate(sx, sy); c.rotate(-Math.PI / 2); }
  else { sy = b.side === 'N' ? Y + th / 2 + 2 : Y + H - th / 2 - 2; c.translate(sx, sy); }
  const maxW = (vert ? H : W) - 4; if (tw > maxW) { const k = maxW / tw; c.scale(k, 1); }
  c.fillStyle = big ? '#1a1420' : 'rgba(25,22,28,.85)'; rr(c, -tw / 2, -th / 2, tw, th, 2); c.fill();
  if (big) { c.strokeStyle = '#f2c230'; c.lineWidth = 1; c.stroke(); }
  c.fillStyle = big ? '#ffd95a' : '#f3ead2'; c.fillText(b.sign, 0, .5);
  c.restore();
}
function drawBuilding(c, b) {
  const rnd = mulberry(b.seed), X = b.x * T, Y = b.y * T, W = b.w * T, H = b.h * T, hor = b.w >= b.h;
  switch (b.kind) {
    case 'townhouse': {
      c.fillStyle = b.c1; c.fillRect(X + 1, Y + 1, W - 2, H - 2);
      c.fillStyle = b.c2; c.fillRect(X + 4, Y + 4, W - 8, H - 8);
      c.fillStyle = shade(b.c2, .12); if (hor) c.fillRect(X + 4, Y + 4, W - 8, (H - 8) / 2); else c.fillRect(X + 4, Y + 4, (W - 8) / 2, H - 8);
      c.fillStyle = shade(b.c2, -.25); for (let k = 0; k < Math.max(1, (W / 28) | 0); k++) c.fillRect(X + 9 + k * 24 + rnd() * 4, Y + H / 2 - 3, 6, 6);          // dormers / chimneys
      // wrought-iron gallery over the banquette
      c.fillStyle = 'rgba(20,30,24,.85)'; const g = 5;
      const bal = (bx, by, bw, bh) => { c.fillRect(bx, by, bw, bh); c.fillStyle = 'rgba(120,190,110,.9)'; for (let k = 3; k < Math.max(bw, bh) - 3; k += 9) { if (bw > bh) c.fillRect(bx + k, by + 1, 3, 3); else c.fillRect(bx + 1, by + k, 3, 3); } c.fillStyle = 'rgba(20,30,24,.85)'; };
      if (b.side === 'N') bal(X + 2, Y - g + 1, W - 4, g); else if (b.side === 'S') bal(X + 2, Y + H - 1, W - 4, g); else if (b.side === 'W') bal(X - g + 1, Y + 2, g, H - 4); else bal(X + W - 1, Y + 2, g, H - 4);
      break; }
    case 'shotgun': {
      const m = 3; c.fillStyle = b.c1; c.fillRect(X + m, Y + m, W - 2 * m, H - 2 * m);
      c.fillStyle = b.c2; const rm = 5;
      if (b.h >= b.w) { c.fillRect(X + rm, Y + rm, W - 2 * rm, H - 2 * rm); c.fillStyle = shade(b.c2, .18); c.fillRect(X + rm, Y + rm, (W - 2 * rm) / 2, H - 2 * rm); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(X + W / 2 - .5, Y + rm, 1, H - 2 * rm); }
      else { c.fillRect(X + rm, Y + rm, W - 2 * rm, H - 2 * rm); c.fillStyle = shade(b.c2, .18); c.fillRect(X + rm, Y + rm, W - 2 * rm, (H - 2 * rm) / 2); }
      c.fillStyle = shade(b.c1, .3); if (b.side === 'N') { c.fillRect(X + m, Y + 1, W - 2 * m, 5); c.fillStyle = '#ddd'; c.fillRect(X + W / 2 - 3, Y - 1, 6, 3); } else if (b.side === 'S') { c.fillRect(X + m, Y + H - 6, W - 2 * m, 5); c.fillStyle = '#ddd'; c.fillRect(X + W / 2 - 3, Y + H - 2, 6, 3); } else if (b.side === 'W') c.fillRect(X + 1, Y + m, 5, H - 2 * m); else c.fillRect(X + W - 6, Y + m, 5, H - 2 * m);
      break; }
    case 'mansion': case 'ranch': {
      const m = b.kind === 'mansion' ? 4 : 5; const x0 = X + m, y0 = Y + m, w = W - 2 * m, h = H - 2 * m, k = Math.min(w, h) / 2 - 2;
      c.fillStyle = b.c1; c.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
      const P = [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]], I = [[x0 + k, y0 + k], [x0 + w - k, y0 + k], [x0 + w - k, y0 + h - k], [x0 + k, y0 + h - k]];
      const sh = [.16, -.12, -.24, .04];
      for (let s = 0; s < 4; s++) { c.fillStyle = shade(b.c2, sh[s]); c.beginPath(); c.moveTo(P[s][0], P[s][1]); c.lineTo(P[(s + 1) % 4][0], P[(s + 1) % 4][1]); c.lineTo(I[(s + 1) % 4][0], I[(s + 1) % 4][1]); c.lineTo(I[s][0], I[s][1]); c.closePath(); c.fill(); }
      if (b.kind === 'mansion') { c.fillStyle = '#fff'; const n = 4; for (let q = 0; q < n; q++) { const f = (q + .5) / n; if (b.side === 'N') c.fillRect(x0 + f * w - 1.5, y0 - 4, 3, 3); else c.fillRect(x0 + f * w - 1.5, y0 + h + 1, 3, 3); } }
      else { c.fillStyle = '#8a8478'; c.fillRect(x0 + w * .6, b.side === 'N' ? y0 - 6 : y0 + h, 8, 6); }
      break; }
    case 'tower': case 'civic': {
      c.fillStyle = shade(b.c1, -.3); c.fillRect(X, Y, W, H);
      c.fillStyle = b.c1; c.fillRect(X + 2, Y + 2, W - 4, H - 4);
      c.fillStyle = shade(b.c1, .14); c.fillRect(X + 6, Y + 6, W - 12, H - 12);
      c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 1; c.beginPath(); for (let k = 12; k < W - 6; k += 8) { c.moveTo(X + k, Y + 6); c.lineTo(X + k, Y + H - 6); } for (let k = 12; k < H - 6; k += 8) { c.moveTo(X + 6, Y + k); c.lineTo(X + W - 6, Y + k); } c.stroke();
      if (b.kind === 'tower') { const iw = W * .45, ih = H * .45, ix = X + (W - iw) / 2 + (rnd() - .5) * 8, iy = Y + (H - ih) / 2 + (rnd() - .5) * 8; c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(ix + 3, iy + 3, iw, ih); c.fillStyle = shade(b.c1, .3); c.fillRect(ix, iy, iw, ih); c.fillStyle = '#5b6068'; c.fillRect(ix + 4, iy + 4, 7, 5); c.fillRect(ix + iw - 12, iy + ih - 10, 8, 6); c.fillStyle = '#c33'; c.fillRect(ix + iw / 2 - 1, iy + ih / 2 - 1, 2, 2); }
      else { c.fillStyle = shade(b.c1, .3); c.fillRect(X + W * .25, Y + H * .25, W * .5, H * .5); c.fillStyle = '#b9b4a4'; if (b.side === 'S') c.fillRect(X + W * .3, Y + H - 3, W * .4, 6); else if (b.side === 'E') c.fillRect(X + W - 3, Y + H * .3, 6, H * .4); else if (b.side === 'W') c.fillRect(X - 3, Y + H * .3, 6, H * .4); else c.fillRect(X + W * .3, Y - 3, W * .4, 6); }
      break; }
    case 'shed': case 'shack': {
      c.fillStyle = shade(b.c1, -.25); c.fillRect(X + 1, Y + 1, W - 2, H - 2);
      c.fillStyle = b.kind === 'shack' ? b.c2 : b.c1; c.fillRect(X + 3, Y + 3, W - 6, H - 6);
      c.fillStyle = 'rgba(255,255,255,.10)'; if (hor) { for (let k = 5; k < H - 5; k += 5) c.fillRect(X + 3, Y + k, W - 6, 1.5); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(X + 3, Y + H / 2 - 1, W - 6, 2); } else { for (let k = 5; k < W - 5; k += 5) c.fillRect(X + k, Y + 3, 1.5, H - 6); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(X + W / 2 - 1, Y + 3, 2, H - 6); }
      if (b.kind === 'shed') { c.fillStyle = 'rgba(120,70,40,.25)'; c.fillRect(X + 6 + rnd() * (W - 24), Y + 6 + rnd() * (H - 20), 12, 8); }
      break; }
    case 'store': {
      c.fillStyle = shade(b.c1, -.2); c.fillRect(X + 1, Y + 1, W - 2, H - 2);
      c.fillStyle = '#6f6a62'; c.fillRect(X + 3, Y + 3, W - 6, H - 6); c.fillStyle = '#5f5b55'; c.fillRect(X + 7, Y + 7, 8, 6);
      const aw = 6; const stripes = (ax, ay, w, h, v) => { for (let k = 0; k < (v ? h : w); k += 6) { c.fillStyle = (k / 6) % 2 ? '#f3ead2' : b.c1; if (v) c.fillRect(ax, ay + k, w, Math.min(6, h - k)); else c.fillRect(ax + k, ay, Math.min(6, w - k), h); } };
      if (b.side === 'N') stripes(X + 2, Y - aw + 2, W - 4, aw); else if (b.side === 'S') stripes(X + 2, Y + H - 2, W - 4, aw); else if (b.side === 'W') stripes(X - aw + 2, Y + 2, aw, H - 4, 1); else stripes(X + W - 2, Y + 2, aw, H - 4, 1);
      break; }
    case 'roadhouse': {
      c.fillStyle = b.c2; c.fillRect(X, Y, W, H); c.fillStyle = b.c1; c.fillRect(X + 4, Y + 4, W - 8, H - 8);
      c.strokeStyle = '#ff4fa3'; c.lineWidth = 1.5; c.strokeRect(X + 2, Y + 2, W - 4, H - 4); c.strokeStyle = '#39e0d0'; c.strokeRect(X + 6, Y + 6, W - 12, H - 12);
      break; }
    case 'cathedral': {
      c.fillStyle = b.c1; c.fillRect(X + 2, Y + 2, W - 4, H - 4); c.fillStyle = shade(b.c1, -.12); c.fillRect(X + 6, Y + 6, W - 12, H - 12);
      c.fillStyle = b.c2; for (const f of [.2, .5, .8]) { const sx = X + W * f, sy = Y + H - 9, s = f === .5 ? 9 : 7; c.beginPath(); c.moveTo(sx, sy - s); c.lineTo(sx + s, sy); c.lineTo(sx, sy + s); c.lineTo(sx - s, sy); c.closePath(); c.fill(); }
      c.fillStyle = '#f2c230'; c.fillRect(X + W / 2 - 1, Y + H - 13, 2, 8); c.fillRect(X + W / 2 - 3, Y + H - 11, 6, 2);
      break; }
    case 'pavilion': {
      c.save();
      // By Stage Two (1993) this plaza is the Convention Center's grounds, not the Fair's old wheel hub,
      // so skip baking this rainbow ring into the ground texture on the new map only (matches the
      // equivalent 3D-mesh gate in render3d.js for the same expoPlaza decoration).
      if (b.expoPlaza && !(G.era93 && G.era93())) { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#f5dfac' : '#1a827f'; c.beginPath(); c.moveTo(150.5 * T, 141 * T); c.arc(150.5 * T, 141 * T, .96 * T, i * Math.PI / 8, (i + 1) * Math.PI / 8); c.closePath(); c.fill(); } }
      const r0 = Math.min(W, H) / 2 - 2, k = b.expoRoof | 0, pcol = ['#e95540', '#129787', '#327dc0', '#884f95'][k];
      c.translate(X + W / 2, Y + H / 2); c.rotate(-(b.expoYaw || 0));
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 2 ? pcol : (k === 3 ? b.c1 : '#fff0ca');
        c.beginPath(); c.moveTo(0, 0);
        for (const j of [i, i + 1]) { const a = (j - .5) * Math.PI / 4; const radius = (k === 1 && j % 2) ? .78 * r0 : r0; c.lineTo(radius * Math.sin(a), radius * Math.cos(a)); }
        c.closePath(); c.fill();
      }
      c.fillStyle = k === 2 ? '#193d51' : '#ffbf48'; c.beginPath(); c.arc(0, 0, k === 2 ? .52 * r0 : 4, 0, Math.PI * 2); c.fill();
      if (b.expoTower) { c.fillStyle = '#12254a'; c.fillRect(-6, -6, 12, 12); c.fillStyle = '#ffcb62'; c.fillRect(-4, -4, 8, 8); }
      c.restore();
      break; }
    case 'dome': {
      c.save(); c.translate(b.cx, b.cy); c.scale(b.r, b.r);
      const disc = (radius, color) => { c.fillStyle = color; c.beginPath(); c.arc(0, 0, radius, 0, Math.PI * 2); c.fill(); };
      disc(1, '#283846'); disc(.982, '#c5ae8c');
      for (let i = 0; i < 32; i++) { c.fillStyle = i % 4 ? '#736960' : '#ffe3a0'; c.fillRect(i % 4 ? -.004 : -.045, .87, i % 4 ? .008 : .09, .12); c.rotate(Math.PI / 16); }
      disc(.927, '#514b4d'); disc(.908, '#ffc462');
      const g = c.createRadialGradient(-.22, -.30, .05, 0, 0, .897);
      g.addColorStop(0, '#fffdf2'); g.addColorStop(.77, '#e5dfd3'); g.addColorStop(1, '#aba6a3');
      disc(.897, g);
      c.fillStyle = '#12254a'; c.fillRect(-.42, .52, .84, .16);
      c.fillStyle = '#ffedbd'; c.font = 'bold 20px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.scale(.005, .005); c.fillText('PELICAN DOME', 0, 120, 200);
      c.restore();
      break; }
  }
  if (b.kind !== 'dome') drawSign(c, b, X, Y, W, H);
}
function drawDecor(c, d) {
  if (d.k === 'pool') { c.fillStyle = '#e9e4d6'; rr(c, d.x - 12, d.y - 8, 24, 16, 5); c.fill(); c.fillStyle = '#4ac0d9'; rr(c, d.x - 10, d.y - 6, 20, 12, 4); c.fill(); }
  else if (d.k === 'label') { c.font = '700 9px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const w = c.measureText(d.t).width + 10; c.fillStyle = 'rgba(20,16,26,.8)'; rr(c, d.x - w / 2, d.y - 7, w, 14, 3); c.fill(); c.fillStyle = '#ffd95a'; c.fillText(d.t, d.x, d.y + .5); }
  else if (d.k === 'statue') { c.fillStyle = '#3f5a4c'; c.beginPath(); c.ellipse(d.x, d.y, 7, 4, .4, 0, 7); c.fill(); c.beginPath(); c.arc(d.x + 2, d.y - 3, 3, 0, 7); c.fill(); }
  else if (d.k === 'wheel') { c.strokeStyle = '#f2c230'; c.lineWidth = 2; c.beginPath(); c.arc(d.x, d.y, 34, 0, 7); c.stroke(); c.lineWidth = 1; for (let s = 0; s < 12; s++) { const a = s * Math.PI / 6; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x + Math.cos(a) * 34, d.y + Math.sin(a) * 34); c.stroke(); c.fillStyle = ['#e84a8a','#34b6c9','#8a5fd1'][s % 3]; c.fillRect(d.x + Math.cos(a) * 34 - 3, d.y + Math.sin(a) * 34 - 3, 6, 6); } }
  else if (d.k === 'coaster') { c.strokeStyle = 'rgba(230,225,210,.8)'; c.lineWidth = 3; c.beginPath(); for (let a = 0; a < 6.3; a += .1) { const px = d.x + Math.cos(a) * d.w / 2 * (1 + .12 * Math.sin(a * 3)), py = d.y + Math.sin(a) * d.h / 2 * (1 + .2 * Math.cos(a * 2)); a ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); c.strokeStyle = 'rgba(120,90,60,.6)'; c.lineWidth = 1; for (let a = 0; a < 6.3; a += .35) { const px = d.x + Math.cos(a) * d.w / 2, py = d.y + Math.sin(a) * d.h / 2; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 5, py + 7); c.stroke(); } }
  else if (d.k === 'chair') { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(d.x - 6, d.y - 5, 15, 15); c.fillStyle = '#f07a1a'; rr(c, d.x - 8, d.y - 8, 15, 15, 3); c.fill(); c.fillStyle = '#c85a0a'; c.fillRect(d.x - 8, d.y - 8, 15, 4); }
  else if (d.k === 'ring') { c.strokeStyle = 'rgba(245,240,225,.85)'; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.arc(d.x, d.y, 30, 0, 7); c.stroke(); c.setLineDash([]); }
  else if (d.k === 'boat') { c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(d.x + 2, d.y + 2, 6, 13, 0, 0, 7); c.fill(); c.fillStyle = d.c; c.beginPath(); c.moveTo(d.x, d.y - 14); c.quadraticCurveTo(d.x + 7, d.y - 2, d.x + 5, d.y + 12); c.lineTo(d.x - 5, d.y + 12); c.quadraticCurveTo(d.x - 7, d.y - 2, d.x, d.y - 14); c.fill(); c.fillStyle = '#6fa8c9'; c.fillRect(d.x - 3, d.y - 2, 6, 5); }
}
function renderChunk(cx, cy) {
  const cv = document.createElement('canvas'); cv.width = cv.height = CS * CSC; const c = cv.getContext('2d');
  const tx0 = Math.floor(cx * CS / T), ty0 = Math.floor(cy * CS / T), tx1 = Math.floor(((cx + 1) * CS - 1) / T), ty1 = Math.floor(((cy + 1) * CS - 1) / T);
  c.scale(CSC, CSC); c.translate(-cx * CS, -cy * CS);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) drawTile(c, tx, ty);
  // river bank shading
  const seen = new Set(), list = [];
  for (let by = (ty0 - 8) >> 3; by <= (ty1 + 2) >> 3; by++) for (let bx = (tx0 - 8) >> 3; bx <= (tx1 + 2) >> 3; bx++) { const a = bIndex.get(by * 64 + bx); if (a) for (const n of a) if (!seen.has(n)) { seen.add(n); list.push(buildings[n]); } }
  c.fillStyle = 'rgba(0,0,0,.33)'; for (const b of list) { if (b.kind === 'dome') continue; c.fillRect(b.x * T + 7, b.y * T + 7, b.w * T - 2, b.h * T - 2); }
  const x0 = cx * CS - 80, y0 = cy * CS - 80, x1 = (cx + 1) * CS + 80, y1 = (cy + 1) * CS + 80;
  for (const d of decor) if (d.k !== 'label' && d.x > x0 && d.x < x1 && d.y > y0 && d.y < y1) drawDecor(c, d);
  for (const b of list) drawBuilding(c, b);
  for (const d of decor) if (d.k === 'label' && d.x > x0 - 60 && d.x < x1 + 60 && d.y > y0 && d.y < y1) drawDecor(c, d);
  return cv;
}
function renderGround(cx, cy, px) { // ground only (no roofs): texture for the 3D view
  const cv = document.createElement('canvas'); cv.width = cv.height = px; const c = cv.getContext('2d'), k = px / CS;
  const tx0 = Math.floor(cx * CS / T), ty0 = Math.floor(cy * CS / T), tx1 = Math.floor(((cx + 1) * CS - 1) / T), ty1 = Math.floor(((cy + 1) * CS - 1) / T);
  c.scale(k, k); c.translate(-cx * CS, -cy * CS);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) drawTile(c, tx, ty, true);
  const x0 = cx * CS - 80, y0 = cy * CS - 80, x1 = (cx + 1) * CS + 80, y1 = (cy + 1) * CS + 80;
  for (const d of decor) if ((d.k === 'pool' || d.k === 'ring' || d.k === 'coaster') && d.x > x0 && d.x < x1 && d.y > y0 && d.y < y1) drawDecor(c, d);
  return cv;
}
function getChunk(cx, cy, allowMake) {
  const k = cx + ',' + cy; let e = chunkCache.get(k);
  if (!e) { if (!allowMake) return null; e = { cv: renderChunk(cx, cy), t: ++chunkTick }; chunkCache.set(k, e);
    if (chunkCache.size > 40) { let ok = null, ot = 1e18; for (const [kk, v] of chunkCache) if (v.t < ot) { ot = v.t; ok = kk; } if (ok) { const v = chunkCache.get(ok); v.cv.width = v.cv.height = 0; chunkCache.delete(ok); } } }
  e.t = ++chunkTick; return e.cv;
}
function buildMinimap() {
  const cv = document.createElement('canvas'); cv.width = MW * 2; cv.height = MH * 2; const c = cv.getContext('2d');
  const MC = { 0:'#1f5f78', 1:'#d8d2c2', 2:'#6d6a66', 3:'#3a3640', 4:'#4f7a45', 5:'#857c6c', 6:'#8b947f', 7:'#f2c230', 8:'#7a6548', 9:'#3f7a6b', 10:'#a85f2e', 11:'#4f7a45', 12:'#55565c', 13:'#5b8548', 14:'#c9b98f', 15:'#2f7f8f' };
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const t = tiles[idx(x, y)]; c.fillStyle = (t === 0 && zone[idx(x, y)] === DZ.river) ? '#6a5c42' : MC[t]; c.fillRect(x * 2, y * 2, 2, 2); }
  // Bayou Lanterne (swamp) cypress/foliage speckle, matched to its actual tree placements so the
  // overview map reads as having trees like the rest of the city's green spaces.
  c.fillStyle = '#2c4a30';
  for (const tr of trees) {
    const tx = tr.x / T, ty = tr.y / T, ix = tx | 0, iy = ty | 0;
    if (!inb(ix, iy) || zone[idx(ix, iy)] !== DZ.swamp) continue;
    c.fillRect(tx * 2 - 1, ty * 2 - 1, 2 + (tr.r > 24 ? 1 : 0), 2 + (tr.r > 24 ? 1 : 0));
  }
  return cv;
}

G.W = { renderGround, PAINT, lotRow, PAL, idx, edgeOK, goodEdge, T, MW, MH, VX, HY, TT, tiles, zone, vIdx, hIdx, rc, inRiver, westBank, tileAt, riverCell, isQuay, solidAt, solidPx, isRoad, roadLike, solidT, LOC, LM, buildings, trees, lamps, decor, lots, DN, DZ, generate, laneDir, laneCoord, districtAt, getChunk, CS, CSC, buildMinimap, mulberry, shade, rr, WPX: MW * T, HPX: MH * T, SHIFT,
  get BEACH84() { return beach84; },
  CITY, NAMES, ST, streetAt, NODE, ROUTES, SPOTS, MAPLABELS, CREDIT, RAIL, ELEV, BRX, get BRIDGE84(){return bridge84;}, ij, dist, dens, bnA, bsA };
})();
