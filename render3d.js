/* LAGNIAPPE — render3d.js : the city in three dimensions. Chase camera, extruded New Orleans, day and night. */
(function () {
'use strict';
try { if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false; } catch (e) {}
const G = window.G, W = G.W, T = W.T, S = G.S, P = G.player, U = G.util, TT = W.TT;
const PI = Math.PI, TAU = PI * 2, CS = W.CS;
let renderer, scene, camera, hemi, sun, skyDome, cw = 1, ch = 1;
const chunks = new Map(), wallMats = new Map(), roofMats = new Map();
let brakeMat = null, propMat, propFadeMat, carMat, ironMat, groundDetail, shadowOn = false, glowMat, beamMat, shadowMesh, partBig, partSmall, tracerLines, glowTex, doorTrimMat;
const vehMesh = new Map(), pedMesh = new Map(), pickMesh = new Map(), carGeo = new Map(), markerPool = [], riverCraftMesh = new Map();
let dmgAtlas = null, dmgMat = null;
const wallDecalList = [], WALL_DMG_CAP = 220, CAR_DMG_CAP = 8;
let wallDecalMesh = null;
window.vehMeshDebug84 = vehMesh;   // test rigs only: read-only lookup of live vehicle meshes by id
let playerMesh = null, statics = null, ferris = [], seaTex = null;
G.rebuildPlayerMesh = function () { if (playerMesh) { scene.remove(playerMesh.m); playerMesh.m.geometry.dispose(); playerMesh = null; } };
const cam3 = G.cam3 = { yaw: 0, dist: 120, h: 52, px: 0, py: 0, pz: 0, init: false };
G.camYaw = 0;
const STOREY = 30; // Dylan 2026-12-29: height-doubling was wrong fix for scale complaint; reverted to 30, footprint widened instead (see world.js)
const M4 = new THREE.Matrix4(), V3 = new THREE.Vector3(), V3b = new THREE.Vector3(), V3c = new THREE.Vector3(), COL = new THREE.Color();
const hexInt = h => parseInt(String(h).replace('#', ''), 16);

/* ---------- illustrated look: cel shading, poster sky, lamp streaks, print composite ----------
   Colours come from G3T.PAL when the texture set exports one, else from the constants below.
   Kill switch: window.__NOFX = true (or ?nofx) renders plainly; any shader or GL failure falls back by itself. */
const FX = G.fx3 = { on: false, toon: true, fail: null, low: false, checked: 0, mode: 'plain' };
const PALD = { deepTeal: '#0f3b3a', bottle: '#1f5a45', midnight: '#12254a', cerulean: '#2f7fb8', cream: '#f3e6c4', ochre: '#e0a83a', brick: '#b5432e', salmon: '#f29a8e', lavender: '#5a4b8a' };
const PALA = { deepTeal: ['deepTeal', 'teal', 'deep_teal'], bottle: ['bottle', 'bottleGreen', 'green'], midnight: ['midnight', 'midnightBlue', 'navy'], cerulean: ['cerulean', 'sky', 'blue'], cream: ['cream', 'paper'], ochre: ['ochre', 'gold'], brick: ['brick', 'red'], salmon: ['salmon', 'pink'], lavender: ['lavender', 'shadow', 'lavenderShadow'] };
function pal(n) { try { const Pp = window.G3T && G3T.PAL; if (Pp) for (const k of PALA[n]) { const v = Pp[k]; if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) return v; if (typeof v === 'number') return '#' + ('000000' + v.toString(16)).slice(-6); } } catch (e) {} return PALD[n]; }
const mixC = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
let LOOK = null;
function buildLook() { // hour keys: lit tone, shadow tone, sky top, sky horizon, fog, cloud, bloom, grade shadows, grade highlights
  const C = n => new THREE.Color(pal(n)), teal = C('deepTeal'), mid = C('midnight'), cer = C('cerulean'), cream = C('cream'), och = C('ochre'), sal = C('salmon'), lav = C('lavender'), W1 = new THREE.Color(0xffffff);
  const night = { L: mixC('#5f86ac', cer, .25), S: mixC('#27376a', mid, .35), top: mid.clone().multiplyScalar(.8), hor: mixC(teal, '#2a8a84', .45), fog: mixC(teal, mid, .35).lerp(new THREE.Color('#2f7f86'), .25), cloud: mixC(mid, lav, .45), bloom: .5, gs: new THREE.Color('#bcd0ff'), gh: new THREE.Color('#fff0d0') };
  const dawn = { L: mixC(W1, sal, .28), S: mixC(lav, '#a89ad6', .6), top: mixC(cer, lav, .35), hor: mixC(sal, cream, .35), fog: mixC(sal, cream, .5).lerp(lav, .15), cloud: mixC(sal, W1, .35), bloom: .3, gs: new THREE.Color('#dcd6ff'), gh: new THREE.Color('#fff0e4') };
  const day = { L: mixC(W1, cream, .35), S: mixC(lav, '#a8a2dc', .72), top: cer.clone(), hor: new THREE.Color('#589aaf'), fog: new THREE.Color('#719fa3'), cloud: mixC(cream, W1, .5), bloom: .16, gs: new THREE.Color('#e4e6ff'), gh: new THREE.Color('#fffaf0') };
  const gold = { L: mixC(W1, och, .45).lerp(sal, .12), S: mixC(lav, '#8a6aa8', .6), top: mixC(cer, lav, .3), hor: mixC(och, cream, .25), fog: mixC(och, sal, .35).lerp(cream, .25), cloud: mixC(sal, och, .4), bloom: .35, gs: new THREE.Color('#d8ccff'), gh: new THREE.Color('#ffe9c4') };
  const sunset = { L: mixC(sal, och, .45).lerp(W1, .12), S: mixC(lav, mid, .25), top: mixC(mid, cer, .32), hor: mixC(sal, och, .35), fog: mixC(sal, lav, .45), cloud: mixC(lav, sal, .45), bloom: .46, gs: new THREE.Color('#c8c4ff'), gh: new THREE.Color('#ffe0c0') };
  const dusk = { L: mixC('#86a6b8', cer, .2), S: mixC('#34427e', mid, .3), top: mid.clone(), hor: mixC(teal, '#2f9a8e', .55), fog: mixC(teal, '#2a7a80', .5), cloud: mixC(lav, mid, .35), bloom: .58, gs: new THREE.Color('#bcd0ff'), gh: new THREE.Color('#fff0d0') };
  for (const lk of [night, dawn, day, gold, sunset, dusk]) lk.S.lerp(W1, .12);   // raise shadow-tone luma floor so shadow sides read dark-but-detailed, not crushed black
  LOOK = [[0, night], [5.1, night], [6.1, dawn], [8, day], [16.2, day], [17.6, gold], [18.7, sunset], [19.7, dusk], [21, night], [24, night]];
}
const LK = { L: new THREE.Color(), S: new THREE.Color(), top: new THREE.Color(), hor: new THREE.Color(), fog: new THREE.Color(), cloud: new THREE.Color(), gs: new THREE.Color(), gh: new THREE.Color(), bloom: .2 };
function lookAt(hour) { if (!LOOK) buildLook(); hour = ((hour % 24) + 24) % 24; let i = 1; while (i < LOOK.length - 1 && LOOK[i][0] <= hour) i++; const a = LOOK[i - 1], b = LOOK[i], t = U.clamp((hour - a[0]) / (b[0] - a[0]), 0, 1), s = t * t * (3 - 2 * t); for (const k of ['L', 'S', 'top', 'hor', 'fog', 'cloud', 'gs', 'gh']) LK[k].copy(a[1][k]).lerp(b[1][k], s); LK.bloom = a[1].bloom + (b[1].bloom - a[1].bloom) * s; return LK; }
/* cel shading: two hard steps of sun light with a soft edge; shadow side and cast shadows share one flat violet tone */
const UT = { uTL: { value: new THREE.Color(1, 1, 1) }, uTS: { value: new THREE.Color(.5, .5, .7) }, uSunMax: { value: 1 } };
const toonMats = new Set();
const TOON_COMMON = '#include <common>\nuniform vec3 uTL;\nuniform vec3 uTS;\nuniform float uSunMax;\nfloat toonI = 0.0;\nfloat toonSp = 0.0;';
const toonRE = (matType, spec) => '\nvoid RE_Direct_Toon( const in IncidentLight directLight, const in GeometricContext geometry, const in ' + matType + ' material, inout ReflectedLight reflectedLight ) {\n\tfloat sh = clamp( max( directLight.color.r, max( directLight.color.g, directLight.color.b ) ) / uSunMax, 0.0, 1.0 );\n\ttoonI = max( toonI, saturate( dot( geometry.normal, directLight.direction ) ) * sh );\n' + (spec ? '\tvec3 hv = normalize( directLight.direction + geometry.viewDir );\n\ttoonSp = max( toonSp, smoothstep( 0.962, 0.978, dot( geometry.normal, hv ) ) * sh );\n' : '') + '}\n#undef RE_Direct\n#define RE_Direct RE_Direct_Toon\n';
const TOON_BAND = 'float toonB = 0.5 * smoothstep( 0.02, 0.085, toonI ) + 0.5 * smoothstep( 0.30, 0.365, toonI );\n';
const OUT_L = 'vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;';
const OUT_P = 'vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;';
function toonPatch(sh) {
  let f = sh.fragmentShader; const phong = f.indexOf('#include <lights_phong_pars_fragment>') >= 0, lam = f.indexOf('#include <lights_lambert_pars_fragment>') >= 0;
  if (!(phong || lam) || f.indexOf(phong ? OUT_P : OUT_L) < 0 || f.indexOf('#include <common>') < 0) return;   // unknown material layout: leave it alone
  sh.uniforms.uTL = UT.uTL; sh.uniforms.uTS = UT.uTS; sh.uniforms.uSunMax = UT.uSunMax;
  f = f.replace('#include <common>', TOON_COMMON);
  if (phong) f = f.replace('#include <lights_phong_pars_fragment>', '#include <lights_phong_pars_fragment>' + toonRE('BlinnPhongMaterial', true)).replace(OUT_P, TOON_BAND + 'vec3 outgoingLight = diffuseColor.rgb * mix( uTS, uTL, toonB ) + uTL * toonSp * 0.6 * specularStrength + totalEmissiveRadiance;');
  else f = f.replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>' + toonRE('LambertMaterial', false)).replace(OUT_L, TOON_BAND + 'vec3 outgoingLight = diffuseColor.rgb * mix( uTS, uTL, toonB ) + totalEmissiveRadiance;');
  sh.fragmentShader = f;
}
/* fog that fades to the sky colour along the view ray, stippled far edge (Astra) */
/*FP0*/
function fogPatch(sh) {
  // Shared SKYU uniforms: uHor, uTop, uFogC.
  // uNight is unnecessary because the sky colours already track time.
  sh.uniforms.uHor  = SKYU.uHor;
  sh.uniforms.uTop  = SKYU.uTop;
  sh.uniforms.uFogC = SKYU.uFogC;

  sh.vertexShader = sh.vertexShader
    .replace('#include <fog_pars_vertex>', `
#include <fog_pars_vertex>
#ifdef USE_FOG
  varying vec3 vFogRay;
#endif
`)
    .replace('#include <fog_vertex>', `
#include <fog_vertex>
#ifdef USE_FOG
  // Transpose of the orthonormal view rotation.
  // Scale before interpolation to keep squared lengths mediump-safe.
  vFogRay = (mvPosition.xyz * mat3(viewMatrix)) * 0.0009765625;
#endif
`);

  sh.fragmentShader = sh.fragmentShader
    .replace('#include <fog_pars_fragment>', `
#include <fog_pars_fragment>
#ifdef USE_FOG
  uniform vec3 uHor;
  uniform vec3 uTop;
  uniform vec3 uFogC;
  varying vec3 vFogRay;

  float fogStipple(vec2 frag) {
    vec2 cell = mod(floor(frag * 0.5), 128.0);
    return fract(52.9829189 *
      fract(dot(cell, vec2(0.06711056, 0.00583715))));
  }
#endif
`)
    .replace('#include <fog_fragment>', `
#ifdef USE_FOG
  {
    if (vFogDepth > fogNear) {
      float st = fogStipple(gl_FragCoord.xy);

      // Normalize after interpolation for accurate elevation
      // across large walls, roofs and ground triangles.
      float dy = vFogRay.y *
        inversesqrt(max(dot(vFogRay, vFogRay), 0.0001));
      float e = max(dy, 0.0);

      // Match the seven-band sky gradient exactly.
      float t = pow(smoothstep(0.0, 0.5, e), 0.75);
      float tb = t * 7.0 + (st - 0.5) * 0.95;
      t = clamp(floor(tb + 0.5) / 7.0, 0.0, 1.0);

      vec3 skyFog = mix(uHor, uTop, t);
      skyFog = mix(uFogC, skyFog,
        smoothstep(0.022, 0.065 + 0.012 * st, dy));

      // Linear fog distance, preserving both endpoints.
      float q = clamp(
        (vFogDepth - fogNear) / max(fogFar - fogNear, 1.0),
        0.0, 1.0
      );

      // Let upper storeys retain some colour farther away.
      // The offset vanishes completely at the culling distance.
      float upper = smoothstep(0.035, 0.28, e);
      float lifted = q - 0.26 * upper * q * (1.0 - q);
      float amount = smoothstep(0.0, 1.0, lifted);

      // Stipple the final 15 percent of the fog interval.
      // Stochastic rounding preserves average fog density.
      float printed = min(1.0,
        floor(amount * 6.0 + st) * (1.0 / 6.0));

      amount = mix(amount, printed, smoothstep(0.85, 0.91, q));

      gl_FragColor.rgb = mix(gl_FragColor.rgb, skyFog, amount);
    }
  }
#endif
`);
}
/*FP1*/
function toonify(m) {
  if (!m || m.userData.toon || !(m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return m;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey; m.userData.toon = { prev, prevKey };
  m.onBeforeCompile = function (sh, r) { if (prev) prev.call(m, sh, r); if (FX.toon) toonPatch(sh); try { fogPatch(sh); } catch (e) {} };
  m.customProgramCacheKey = function () { return (FX.toon ? 'toon|' : 'flat|') + (prev ? prev.toString() : ''); };
  toonMats.add(m); m.needsUpdate = true; return m;
}
function toonTree(o) { if (o) o.traverse(k => { if (k.material) { if (Array.isArray(k.material)) k.material.forEach(toonify); else toonify(k.material); } }); return o; }
/* poster sky: flat graded bands with stippled edges, cut-paper clouds, crescent moon, a few large stars */
let skyMatFX = null, skyMatOld = null, seaMatFX = null, seaMatOld = null, seaMesh = null, streakMat = null;
const SKYU = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uFogC: { value: new THREE.Color() }, uCloud: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uMoonCol: { value: new THREE.Color() }, uNight: { value: 0 }, uTime: { value: 0 }, uHdr: { value: 1 } };
const GL_NOISE = 'float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\nfloat vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}\nfloat fb(vec2 p){return .55*vn(p)+.3*vn(p*2.03+7.1)+.15*vn(p*4.1+3.3);}\n';
function makeSkyMat() {
  return new THREE.ShaderMaterial({ uniforms: SKYU, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vDir;\nvoid main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'precision highp float;\nvarying vec3 vDir;\nuniform vec3 uTop,uHor,uFogC,uCloud,uSunDir,uSunCol,uMoonCol;\nuniform float uNight,uTime,uHdr;\n' + GL_NOISE + [
      'float disc(float d,float r){return 1.-smoothstep(r,r+.0035,d);}',
      '// Overlapping, uneven live-oak crowns.\n// Integer cell counts wrap seamlessly around the sky.\nfloat ncOak(float a, float count, float phase) {\n  float p = a*count + phase;\n  float x = 2.0*fract(p)-1.0;\n  float r = h21(vec2(mod(floor(p),count),phase+19.0));\n  return .042 + (.009+.016*r)*(1.0-x*x);\n}',
      'void main(){',
      ' vec3 d=normalize(vDir-vec3(0.,100.,0.)); float e=max(d.y,0.);',
      ' float st=h21(floor(gl_FragCoord.xy*.5));',
      ' float t=pow(smoothstep(0.,.5,e),.75); float tb=t*7.+(st-.5)*.95; t=clamp(floor(tb+.5)/7.,0.,1.);',
      ' vec3 col=mix(uHor,uTop,t);',
      ' vec3 sd=normalize(uSunDir); float ds=distance(d,sd);',
      ' float day=1.-uNight;',
      ' col+=uSunCol*day*(.10*disc(ds,.16+.012*st)+.08*disc(ds,.27+.02*st));',
      ' col=mix(col,uSunCol*mix(1.,1.7,uHdr),disc(ds,.075)*day*step(.0,d.y));',
      ' vec3 rt=normalize(cross(vec3(0.,1.,0.),sd)); vec3 up=cross(sd,rt);',
      ' float cres=disc(ds,.062)*(1.-disc(distance(d,normalize(sd+rt*.034+up*.014)),.056));',
      ' col+=uMoonCol*uNight*(.07*disc(ds,.13+.012*st)+.05*disc(ds,.22+.02*st));',
      ' col=mix(col,uMoonCol*mix(1.,1.9,uHdr),cres*uNight);',
      ' vec2 sp=d.xz/(.45+e)*7.; vec2 ci=floor(sp),cf=fract(sp)-.5; float sh=h21(ci+3.7);',
      ' vec2 so=(vec2(h21(ci+9.1),h21(ci+5.3))-.5)*.5; vec2 q=abs(cf-so);',
      ' float star=(1.-smoothstep(.0,.42+.3*sh,(sqrt(q.x)+sqrt(q.y))*(1.25+.9*fract(sh*7.3))))*step(.86,sh)*smoothstep(.05,.14,e);',
      ' col+=vec3(1.,.95,.78)*star*uNight*mix(.9,1.5,uHdr)*(.8+.2*sin(uTime*1.3+sh*40.));',
      ' vec2 cp=d.xz/(.30+e)*vec2(1.25,1.25)+vec2(uTime*.006,uTime*.002); float n=fb(cp*vec2(1.3,3.1));',
      ' float cm=smoothstep(.02,.07,e)*(1.-smoothstep(.3,.5,e))*(1.-cres*uNight);',
      ' float c1=step(.63,n+(st-.5)*.05)*cm, c2=step(.69,n+(st-.5)*.05)*cm;',
      ' col=mix(col,mix(uCloud,col,.35),c1*.9); col=mix(col,uCloud*1.08,c2*.85);',
      'col = mix(uFogC,col,smoothstep(.022,.065+.012*st,d.y));\n\n// Restrict the expensive work to a narrow angular strip.\nif (d.y > .022 && d.y < .115) {\n\n  // World-direction azimuth, independent of camera yaw and time.\n  float a = fract(.5 + atan(d.z,d.x)*.15915494309);\n  float p = a*96.0;\n  float i = floor(p);\n  float x = abs(fract(p)-.5);\n  float r = h21(vec2(i,7.0));\n\n  // Far city: ordinary blocks, setback towers, civic domes.\n  float top = .051 + .027*r;\n  float shift = floor(12.0*h21(vec2(floor(i/16.0),3.0)));\n  float slot = mod(i+shift,16.0);\n\n  if (slot == 2.0 || slot == 13.0) {\n    top = .088 + .012*r + .007*(1.0-step(.29,x));\n  } else if (slot == 7.0) {\n    top = .073 + .026*sqrt(max(0.0,1.0-6.25*x*x));\n    top += .010*(1.0-step(.035,x));\n  }\n\n  // Near tree line: broad crowns with smaller overlapping lobes.\n  float trees = max(\n    ncOak(a,67.0,.13),\n    ncOak(a,119.0,.61)-.004\n  );\n\n  // Direction-locked screen-print grain along both silhouettes.\n  float grain = h21(floor(vec2(a*4096.0,d.y*720.0)));\n  float y = d.y + (grain-.5)*.003;\n\n  float city = 1.0-smoothstep(top-.0008,top+.0008,y);\n  float oak = 1.0-smoothstep(trees-.0008,trees+.0008,y);\n  float night = clamp(uNight,0.0,1.0);\n\n  // Lavender distance, deep teal foreground.\n  // Sunset inherits the existing animated fog colour.\n  vec3 farC = mix(uFogC,vec3(.353,.294,.541),.49);\n  vec3 nearC = mix(uFogC,vec3(.059,.231,.227),.69);\n\n  // Preserve the two distinct silhouettes after dark.\n  farC = mix(farC,.53*min(uHor,uFogC),night);\n  nearC = mix(nearC,.24*min(uHor,uFogC),night);\n\n  // Sparse amber windows, fixed to the buildings.\n  if (night > .01 && d.y > .061 && d.y < .067 && top > .069) {\n    float w = p*6.0;\n    float lit = step(.82,h21(vec2(floor(w),41.0)));\n    lit *= 1.0-smoothstep(.09,.20,abs(fract(w)-.5));\n    lit *= 1.0-smoothstep(.0008,.0022,abs(d.y-.064));\n    farC = mix(farC,vec3(1.0,.73,.34),lit*night);\n  }\n\n  // Paint back to front. Dissolve the bottom into real scene fog.\n  col = mix(col,farC,city);\n  col = mix(col,mix(uFogC,nearC,smoothstep(.022,.044,d.y)),oak);\n}',
      ' gl_FragColor=vec4(col,1.);',
      '}'].join('\n') });
}
/* night streets: vertical streaks of lamp and neon colour pulled toward the viewer (a drawn reflection, not a mirror) */
const STRU = { uAmt: { value: 0 }, uTime: { value: 0 } };
function makeStreakMat() {
  return new THREE.ShaderMaterial({ uniforms: STRU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 color;\nuniform float uAmt;\nvarying vec2 vC;\nvarying vec3 vCol;\nvarying float vSeed;\nvoid main(){\n vec2 tc=cameraPosition.xz-position.xz; float dist=length(tc); vec2 dir=tc/max(dist,1.); vec2 side=vec2(-dir.y,dir.x);\n float len=clamp(dist*.55,40.,170.); float wd=mix(7.,13.,step(.5,position.y));\n vec3 w=vec3(position.x,.55,position.z); w.xz+=side*uv.x*wd+dir*(5.+uv.y*len);\n vC=uv; vSeed=fract(position.x*.137+position.z*.291)*6.283; vCol=color*uAmt*(1.-smoothstep(520.,860.,dist))*smoothstep(30.,90.,dist);\n gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);\n}',
    fragmentShader: 'precision highp float;\nvarying vec2 vC;\nvarying vec3 vCol;\nvarying float vSeed;\nuniform float uTime;\nvoid main(){\n float y=vC.y; float wob=.55+.35*sin(y*26.+vSeed)+.1*sin(y*61.+vSeed*2.+uTime*1.2);\n float a=smoothstep(wob,wob-.28,abs(vC.x));\n float dash=step(.3,fract(y*7.+.5*sin(vSeed+y*3.)));\n a*=(1.-y)*(1.-y)*smoothstep(0.,.05,y)*mix(.35,1.,dash);\n gl_FragColor=vec4(vCol*a,1.);\n}' });
}
function streakGeo(glow) { // glow: [x, z, kind] triples; kind < 0 is neon
  const n = glow.length / 3, p = new Float32Array(n * 18), c = new Float32Array(n * 18), uv = new Float32Array(n * 12), Q = [-1, 0, 1, 0, 1, 1, -1, 0, 1, 1, -1, 1], col = new THREE.Color();
  for (let i = 0; i < n; i++) { const neon = glow[i * 3 + 2] < 0; col.set(neon ? ((i & 1) ? pal('salmon') : '#ff4fa3') : pal('ochre')).multiplyScalar(neon ? .75 : .62); if (!neon) col.lerp(new THREE.Color('#ffb060'), .4);
    for (let k = 0; k < 6; k++) { const o = i * 18 + k * 3; p[o] = glow[i * 3]; p[o + 1] = neon ? 1 : 0; p[o + 2] = glow[i * 3 + 1]; c[o] = col.r; c[o + 1] = col.g; c[o + 2] = col.b; uv[i * 12 + k * 2] = Q[k * 2]; uv[i * 12 + k * 2 + 1] = Q[k * 2 + 1]; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
/* open water beyond the map: flat colour with drawn wave dashes and a glitter path under the sun or moon */
const SEAU = { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uGl: { value: new THREE.Color() }, uFogC: { value: new THREE.Color() }, uFog: { value: new THREE.Vector2(500, 1200) }, uSunDir: { value: new THREE.Vector3(1, 0, 0) }, uTime: { value: 0 } };
function makeSeaMat() {
  return new THREE.ShaderMaterial({ uniforms: SEAU, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vW;\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: 'precision highp float;\nvarying vec3 vW;\nuniform vec3 uA,uB,uGl,uFogC,uSunDir;\nuniform vec2 uFog;\nuniform float uTime;\n' + GL_NOISE + 'void main(){\n vec2 p=vW.xz; float dist=length(cameraPosition-vW);\n float n=vn(vec2(p.x*.011-uTime*.05,p.y*.085+uTime*.02)); float n2=vn(vec2(p.x*.004+uTime*.015,p.y*.022));\n // Slow cross-current swell: a third, larger-scale ripple layer so the water reads as moving in two directions, not one.\n float n3=vn(vec2(p.x*.0019-uTime*.008,p.y*.0026+uTime*.021));\n vec3 col=mix(uA,uB,step(.66,n)*.55+step(.6,n2)*.18+step(.58,n3)*.12);\n vec2 v=normalize(p-cameraPosition.xz); float al=smoothstep(.93,.995,dot(v,normalize(uSunDir.xz)));\n // Flicker the glint path instead of a flat glow, like broken light on moving water.\n float sparkle=.7+.3*sin(uTime*3.1+p.x*.07+p.y*.05);\n col=mix(col,uGl,al*sparkle*smoothstep(.40,.56,vn(vec2(p.x*.02+uTime*.2,p.y*.16))));\n col=mix(col,uFogC,smoothstep(uFog.x,uFog.y,dist));\n gl_FragColor=vec4(col,1.);\n}' });
}
function fxFail(why) { // anything wrong with the effect chain: go back to the plain renderer for good
  if (FX.fail) return; FX.fail = String(why).slice(0, 200); FX.on = false; FX.toon = false; FX.mode = 'plain';
  try { for (const m of toonMats) m.needsUpdate = true; if (skyDome && skyMatOld) skyDome.material = skyMatOld; if (seaMesh && seaMatOld) seaMesh.material = seaMatOld; if (streakMat) streakMat.visible = false; renderer.setRenderTarget(null); renderer.toneMapping = THREE.ACESFilmicToneMapping; if (window.GPTFX && GPTFX.dispose) GPTFX.dispose(); } catch (e) {}
  try { console.warn('fx off: ' + FX.fail); } catch (e) {}
}
function fxStart(low) {
  if (FX.fail || window.__NOFX || /[?&]nofx/.test(location.search) || !window.GPTFX) return;
  try { GPTFX.init(renderer, scene, camera, { low: !!low, host: true, poster: true, depth: true }); FX.on = true; FX.low = !!low; FX.checked = 0; const inf = GPTFX.info(); FX.mode = (low ? 'low' : 'full') + (inf.hdr ? '+hdr' : '') + (inf.ink ? '+ink' : ''); FX.hdr = inf.hdr; GPTFX.tune.threshold = inf.hdr ? 1.02 : .8; GPTFX.tune.knee = inf.hdr ? .12 : .1; GPTFX.tune.radius = 1.25; }
  catch (e) { FX.on = false; fxFail('init: ' + (e && e.message)); }
}
function fxCheck() { // after the first frames: every program must have linked, GL must be clean, and the picture must not be black
  const gl = renderer.getContext(); let bad = null;
  for (const p of renderer.info.programs || []) if (p.diagnostics && p.diagnostics.runnable === false) { bad = 'shader: ' + (p.name || '') + ' ' + ((p.diagnostics.fragmentShader && p.diagnostics.fragmentShader.log) || p.diagnostics.programLog || '').slice(0, 120); break; }
  if (!bad) { const er = gl.getError(); if (er && er !== gl.CONTEXT_LOST_WEBGL) bad = 'gl error ' + er; }
  if (!bad && FX.checked === 3) { const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(4); let sum = 0; for (const [fx, fy] of [[.5, .5], [.2, .8], [.8, .8], [.3, .3], [.7, .25], [.5, .92]]) { gl.readPixels((w * fx) | 0, (h * fy) | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); sum += px[0] + px[1] + px[2]; } if (sum === 0) bad = 'black frame'; }
  if (bad) fxFail(bad);
}
const sunC = new THREE.Color();
function fxFrame(t, dt, night, sk) { // per-frame palette: tones, sky, fog, composite; returns nothing, drawing happens in fxRender
  const hour = S.time, lk = lookAt(hour), hdr = FX.on && FX.hdr;
  UT.uTL.value.copy(lk.L); UT.uTS.value.copy(lk.S); UT.uSunMax.value = Math.max(1e-4, Math.max(sun.color.r, sun.color.g, sun.color.b) * sun.intensity * (renderer.physicallyCorrectLights ? 1 : PI));
  scene.fog.color.copy(lk.fog); scene.fog.near = 300 - night * 60;
  SKYU.uTop.value.copy(lk.top); SKYU.uHor.value.copy(lk.hor); SKYU.uFogC.value.copy(lk.fog); SKYU.uCloud.value.copy(lk.cloud); SKYU.uNight.value = night; SKYU.uTime.value = t; SKYU.uHdr.value = hdr ? 1 : 0;
  if (sk) { const d = SKYU.uSunDir.value; d.set(sk.dir[0], night > .5 ? .2 : Math.max(.08, Math.min(.3, sk.dir[1])), sk.dir[2]).normalize(); }
  SKYU.uSunCol.value.set(pal('cream')).lerp(sunC.set(pal('ochre')), U.clamp((hour - 15.5) / 3, 0, 1)); SKYU.uMoonCol.value.set(pal('cream'));
  STRU.uAmt.value = Math.max(0, night - .25) * 1.2 * (hdr ? 1.7 : 1.3); STRU.uTime.value = t;
  SEAU.uA.value.set(pal('deepTeal')).lerp(sunC.set(pal('cerulean')), .55 * (1 - night)).multiply(lk.L).multiplyScalar(1.25); SEAU.uB.value.copy(SEAU.uA.value).lerp(lk.hor, .55); SEAU.uGl.value.copy(night > .5 ? SKYU.uMoonCol.value : SKYU.uSunCol.value).multiplyScalar(.9); SEAU.uFogC.value.copy(lk.fog); SEAU.uFog.value.set(scene.fog.near, scene.fog.far); SEAU.uSunDir.value.copy(SKYU.uSunDir.value); SEAU.uTime.value = t;
  if (FX.on) { const Pp = GPTFX.post; Pp.uInk.value.set(pal('deepTeal')).multiplyScalar(.42 - night * .12); Pp.uInkAmt.value = .78; Pp.uInkFar.value = 760; Pp.uTintS.value.copy(lk.gs); Pp.uTintH.value.copy(lk.gh); Pp.uSat.value = 1.06; Pp.uBloomAmt.value = FX.hdr ? lk.bloom : lk.bloom * night * .9; Pp.uVig.value = .3 + night * .14; Pp.uVigCol.value.set(pal('midnight')).lerp(sunC.set(0xffffff), .35); Pp.uGrain.value = FX.low ? .8 : 1; }
}
function fxRender(dt) {
  if (FX.on && window.__NOFX) { FX.on = false; FX.mode = 'plain'; }
  let done = false;
  if (FX.on && !FX.fail) {
    if (!!G.lowSpec !== FX.low) fxStart(G.lowSpec);          // the perf fallback demoted this device: rebuild on the cheap path
    if (FX.on) { try { GPTFX.render(dt); done = true; } catch (e) { fxFail('render: ' + (e && e.message)); } }
  }
  if (!done) { renderer.setRenderTarget(null); renderer.render(scene, camera); }
  if (FX.checked < 4 && !FX.fail) { FX.checked++; fxCheck(); if (FX.fail && done) { renderer.setRenderTarget(null); renderer.render(scene, camera); } }
}

/* ---------- geometry baking: any model group -> one vertex-coloured buffer ---------- */
function newBatch() { return { p: [], n: [], c: [], f: [] }; }
const N3 = new THREE.Matrix3();
function bake(obj, out, mat) { // keeps model normals (smooth where the model is smooth) and the fx (gloss, emissive) pair
  obj.updateMatrixWorld(true); const warp = obj.userData && obj.userData.warp;
  (function walk(o) {
    if (o.visible === false) return;
    if (o.isMesh && o.geometry && o.geometry.attributes.position && !(o.userData && o.userData.noBake)) {
      const m0 = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!(m0 && m0.transparent && m0.opacity < .5)) {
        const g = o.geometry, pa = g.attributes.position, na = g.attributes.normal, fa = g.attributes.fx, ix = g.index, n = ix ? ix.count : pa.count; M4.copy(o.matrixWorld); if (mat && !warp) M4.premultiply(mat); N3.getNormalMatrix(M4);
        const col = m0 && m0.color ? m0.color : COL.set(0xffffff), cr = col.r, cg = col.g, cb = col.b, ca = (m0 && m0.vertexColors && g.attributes.color) ? g.attributes.color : null, em = m0 && m0.isMeshBasicMaterial ? 1 : 0;
        for (let i = 0; i + 2 < n; i += 3) {
          const i0 = ix ? ix.getX(i) : i, i1 = ix ? ix.getX(i + 1) : i + 1, i2 = ix ? ix.getX(i + 2) : i + 2;
          V3.fromBufferAttribute(pa, i0).applyMatrix4(M4); V3b.fromBufferAttribute(pa, i1).applyMatrix4(M4); V3c.fromBufferAttribute(pa, i2).applyMatrix4(M4);
          if (warp) for (const q of [V3, V3b, V3c]) { warp(q); if (mat) q.applyMatrix4(mat); }
          out.p.push(V3.x, V3.y, V3.z, V3b.x, V3b.y, V3b.z, V3c.x, V3c.y, V3c.z);
          if (na) { for (const k of [i0, i1, i2]) { V3.fromBufferAttribute(na, k).applyMatrix3(N3).normalize(); out.n.push(V3.x, V3.y, V3.z); } }
          else { const ux = V3b.x - V3.x, uy = V3b.y - V3.y, uz = V3b.z - V3.z, vx = V3c.x - V3.x, vy = V3c.y - V3.y, vz = V3c.z - V3.z; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; out.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz); }
          for (const k of [i0, i1, i2]) { if (ca) out.c.push(cr * ca.getX(k), cg * ca.getY(k), cb * ca.getZ(k)); else out.c.push(cr, cg, cb); if (fa) out.f.push(fa.getX(k), Math.max(em, fa.getY(k))); else out.f.push(0, em); }
        }
      }
    }
    for (const k of o.children) walk(k);
  })(obj);
}
function batchGeo(b) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); if (b.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); else if (b.f && b.f.length) g.setAttribute('fx', new THREE.Float32BufferAttribute(b.f, 2)); if (b.spans84) for (const r of b.spans84) r.attr = g.attributes.position; return g; }
const shad = (m, cast, recv) => { m.castShadow = cast !== false; m.receiveShadow = recv !== false; return m; };
const at = (x, y, z, ry, s) => { const m = new THREE.Matrix4(); m.makeRotationY(ry || 0); if (s) m.scale(new THREE.Vector3(s, s, s)); m.setPosition(x, y, z); return m; };

/* ---------- materials ---------- */
function wallMat(kind, part) {
  const k = kind + part; let m = wallMats.get(k); if (m) return m;
  let f = null; try { f = window.G3T && G3T.facade(kind); } catch (e) { f = null; }
  m = new THREE.MeshLambertMaterial({ vertexColors: true, map: f ? f[part] : null });
  if (f && f[part + 'Lit']) { m.emissiveMap = f[part + 'Lit']; m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 0; }
  wallMats.set(k, toonify(m)); return m;
}
function roofMat(kind) { let m = roofMats.get(kind); if (m) return m; let t = null; try { t = window.G3T && G3T.roof(kind); } catch (e) {} m = toonify(new THREE.MeshLambertMaterial({ vertexColors: true, map: t })); roofMats.set(kind, m); return m; }
const KIND = { townhouse: { st: [2, 3], roof: 'slate' }, shotgun: { st: [1, 1], roof: 'shingle', pitch: 13 }, mansion: { st: [2, 2], roof: 'slate', pitch: 12, hip: 1 }, ranch: { st: [1, 1], roof: 'shingle', pitch: 8, hip: 1, h: 48 }, tower: { st: [5, 13], roof: 'tar' }, civic: { st: [3, 3], roof: 'tar' }, shed: { st: [1, 2], roof: 'tin', pitch: 9 }, shack: { st: [1, 1], roof: 'tin', pitch: 8, h: 44 }, store: { st: [1, 2], roof: 'tar' }, roadhouse: { st: [1, 1], roof: 'tar', h: 68 }, cathedral: { st: [3, 3], roof: 'slate', pitch: 16 }, pavilion: { st: [1, 1], roof: 'tile' } };
function bHeight(b) { const K = KIND[b.kind] || KIND.store, r = ((b.seed >>> 3) % 1000) / 1000; let st = K.st[0] + Math.floor(r * (K.st[1] - K.st[0] + 1)); if (b.kind === 'tower') { st = Math.min(K.st[1], Math.max(4, Math.round(st * Math.min(1.3, (b.w * b.h) / 9)))); try { if (typeof towerStoreys === 'function') st = towerStoreys(b.seed >>> 0, b.w * b.h); } catch (e) {} } if (b.lm === 'bank') st = 3; return { st, h: K.h ? K.h * STOREY / 30 : st * STOREY, K }; }
G.bHeight = bHeight;

/* ---------- chunk building ---------- */
function pushQuad(B, a, b, c, d, nx, ny, nz, col, u0, v0, u1, v1) { // a,b,c,d counter-clockwise seen from the normal side
  B.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
  for (let i = 0; i < 6; i++) { B.n.push(nx, ny, nz); B.c.push(col.r, col.g, col.b); }
  B.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
}
function quadAuto(B, a, b, c, d, colUp, colDn) { // double-sided quad: the face whose normal points up/out gets colUp
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  const up = ny > .01 || (Math.abs(ny) <= .01);
  pushQuad(B, a, b, c, d, nx, ny, nz, ny >= -.01 ? colUp : colDn, 0, 0, 1, 1); pushQuad(B, b, a, d, c, -nx, -ny, -nz, ny >= -.01 ? colDn : colUp, 0, 0, 1, 1);
}
function pushTri(B, a, b, c, col) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; B.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i++) { B.n.push(nx, ny, nz); B.c.push(col.r, col.g, col.b); } B.uv.push(a[0] / 64, a[2] / 64, b[0] / 64, b[2] / 64, c[0] / 64, c[2] / 64); }
/* walls with baked vertical shading: pavement occlusion, aerial lift, per-face offset (Astra) */
// Preserve the existing pushQuad and its exact vertex/UV ordering.
// Bottom vertices are a,b,a. Top vertices are c,c,d.
function pushQuadV(B,a,b,c,d,nx,ny,nz,low,high,u0,v0,u1,v1) {
  const k=B.c.length;

  pushQuad(B,a,b,c,d,nx,ny,nz,high,u0,v0,u1,v1);

  B.c[k]   = B.c[k+3] = B.c[k+9]  = low.r;
  B.c[k+1] = B.c[k+4] = B.c[k+10] = low.g;
  B.c[k+2] = B.c[k+5] = B.c[k+11] = low.b;
}

function wallsBox(get,kind,x0,z0,x1,z1,y0,y1,st,col,groundToo) {
  if(y1<=y0) return;

  const split=groundToo?Math.min(y1,y0+STOREY):y0;
  const upper=y1>split+1;
  const tier=!groundToo && y0>0;

  // No aerial lift below two storeys.
  // Increase progressively to 11% at twelve storeys.
  const lift=.11*Math.min(1,Math.max(0,(y1/STOREY-2)/10));

  const ground=groundToo?get(kind+'|ground'):null;
  const above=upper?get(kind+'|upper'):null;
  const repeats=Math.max(1,(y1-split)/STOREY);

  // Reused for every face. The caller's colour stays untouched.
  const low=col.clone();
  const mid=col.clone();
  const high=col.clone();

  function face(ax,az,bx,bz,nx,nz) {
    const len=Math.abs(bx-ax)+Math.abs(bz-az);
    const u=Math.max(1,Math.round(len/64));

    // Fixed directional fill, even within one cel-shading band.
    // South +3.4%, west +1.6%, east -1.6%, north -3.4%.
    const f=1+.034*nz-.016*nx;

    // Pavement occlusion is stronger than rooftop contact shadow.
    const base=tier ? .918 : .855;
    const cool=tier ? .012 : .026;

    low.r=col.r*(f*base);
    low.g=col.g*(f*(base+cool*.42));
    low.b=col.b*(f*(base+cool));

    // Identical colours on both sides of the ground-storey seam.
    mid.copy(col).multiplyScalar(f);
    high.copy(col).multiplyScalar(f*(1+lift));

    const left=[ax,split,az];
    const right=[bx,split,bz];

    if(groundToo){
      pushQuadV(
        ground,
        [ax,y0,az],[bx,y0,bz],right,left,
        nx,0,nz,low,mid,
        0,0,u,1
      );
    }

    if(upper){
      pushQuadV(
        above,
        left,right,[bx,y1,bz],[ax,y1,az],
        nx,0,nz,groundToo?mid:low,high,
        0,0,u,repeats
      );
    }
  }

  face(x0,z1,x1,z1, 0, 1);
  face(x1,z1,x1,z0, 1, 0);
  face(x1,z0,x0,z0, 0,-1);
  face(x0,z0,x0,z1,-1, 0);
}
/* downtown tower crowns, piers, belt course and canopy (Astra) */
function towerExtras(get,b,x0,z0,x1,z1,h,st,cA,cB) {
  const B=get('all|plain'), seed=b.seed>>>0, roof=seed%5;
  const [nx,nz]={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]}[b.side];
  const cx=(x0+x1)/2, cz=(z0+z1)/2;
  const W=(nx?z1-z0:x1-x0)/2;
  const D=(nx?x1-x0:z1-z0)/2;

  const cream=new THREE.Color(0xf3e6c4);
  const ink=new THREE.Color(0x12254a);
  const gold=new THREE.Color(0xe0a83a);
  const dark=new THREE.Color(0x1a2430);
  const stone=cA.clone().lerp(cream,.42);
  const shade=cA.clone().lerp(ink,.43);
  const base=cA.clone().lerp(ink,.64);
  const tar=cB.clone().lerp(ink,.28);
  const accent=(seed&32)?gold:stone;

  // Local +Z faces the street. Local +X is the viewer's right.
  const P=(x,y,z)=>[cx+nz*x+nx*z,y,cz-nx*x+nz*z];

  function quad(a,b,c,d,x,y,z,col){
    pushQuad(B,a,b,c,d,nz*x+nx*z,y,-nx*x+nz*z,col,0,0,1,1);
  }

  // Directed bottom edge. Mirroring preserves outward winding.
  function wall(x,z,X,Z,y,t,col,s=1){
    if(s<0){
      const u=x,v=z;
      x=-X; z=Z; X=-u; Z=v;
    }
    const a=Math.sign(z-Z), c=Math.sign(X-x);
    quad(P(x,y,z),P(X,y,Z),P(X,t,Z),P(x,t,z),a,0,c,col);
  }

  function lid(l,r,bk,ft,y,col,down=false){
    const a=P(l,y,ft), b=P(r,y,ft);
    const c=P(r,y,bk), d=P(l,y,bk);
    if(down) quad(d,c,b,a,0,-1,0,col);
    else quad(a,b,c,d,0,1,0,col);
  }

  function shelf(l,r,bk,ft,y,col,s){
    lid(s>0?l:-r,s>0?r:-l,bk,ft,y,col);
  }

  function slab(l,r,bk,ft,y,t,face,side,top,under){
    wall(l,ft,r,ft,y,t,face);
    wall(r,ft,r,bk,y,t,side);
    wall(r,bk,l,bk,y,t,side);
    wall(l,bk,l,ft,y,t,side);
    lid(l,r,bk,ft,t,top);
    if(under) lid(l,r,bk,ft,y,under,true);
  }

  // Dimension the portal against the actual facade repeat.
  const span=2*W/Math.max(1,Math.round(2*W/64));
  const door=Math.min(14,Math.max(9,span*.155),W-16);
  const jamb=door+4;
  const p=4+((seed>>>5)%3)*.5;
  const run=Math.min(39,D*.83);
  const crest=roof===0?h+17:h;

  // ============================================================
  // STREET ARCHITECTURE AND FULL-HEIGHT PIERS — 108 triangles
  // ============================================================

  for(const s of [-1,1]){

    // Rear corner fins. Three exposed faces each.
    wall(W-1,-D,W-1,-D-2,0,h,shade,s);
    wall(W-1,-D-2,W-7,-D-2,0,h,stone,s);
    wall(W-7,-D-2,W-7,-D,0,h,shade,s);

    // Massive front corner piers wrapping onto both flanks.
    // The dark inner returns separate them from the glazing.
    wall(W-6,D,W-6,D+p,0,crest,shade,s);
    wall(W-6,D+p,W+p,D+p,0,crest,stone,s);
    wall(W+p,D+p,W+p,D-6,0,crest,stone,s);
    wall(W+p,D-6,W,D-6,0,crest,shade,s);

    // Wider stepped plinths with an exposed stone shoulder.
    const q=p+1;
    wall(W-8,D,W-8,D+q,0,6,base,s);
    wall(W-8,D+q,W+q,D+q,0,6,shade,s);
    wall(W+q,D+q,W+q,D-8,0,6,shade,s);
    wall(W+q,D-8,W,D-8,0,6,base,s);
    shelf(W-8,W+q,D-8,D+q,6,stone,s);

    // Dark storefront stall riser and projecting cream sill.
    // Leave the entire entrance clear.
    wall(jamb,D+2,W-8,D+2,0,4,base,s);
    shelf(jamb,W-8,D,D+2,4,cream,s);

    // Carry the storefront base around the street corner.
    wall(W+2,D-8,W+2,D-run,0,4,base,s);
    wall(W+2,D-run,W,D-run,0,4,shade,s);
    shelf(W,W+2,D-run,D-8,4,cream,s);

    // Nine-unit-deep entrance portal.
    // Dark inner reveals, bright leading edges, shaded outer faces.
    // The existing textured doorway remains visible at the back.
    wall(door,D,door,D+9,0,25,dark,s);
    wall(door,D+9,jamb,D+9,0,25,stone,s);
    wall(jamb,D+9,jamb,D,0,25,shade,s);
  }

  // Recessed header and raised entrance threshold.
  wall(-door,D+.18,door,D+.18,22.5,25,dark);
  lid(-door,door,D,D+9,.6,base);
  wall(-door,D+9,door,D+9,0,.6,cream);

  // Cantilevered entrance canopy.
  // Important from chase height: dark roof, contrasting fascia,
  // warm underside and three units of overhang past the portal.
  const aw=jamb+3;
  wall(-aw,D+12,aw,D+12,25,28,accent);
  wall(aw,D+12,aw,D,25,28,shade);
  wall(-aw,D,-aw,D+12,25,28,shade);
  lid(-aw,aw,D,D+12,28,tar);
  lid(-aw,aw,D,D+12,25,cream,true);

  // Full perimeter belt course. Projects beyond the corner piers.
  const e=p+1;
  slab(-W-e,W+e,-D-3,D+e,30,33,stone,stone,cream,base);

  // ============================================================
  // ONE ROOFLINE ELEMENT — 10 to 22 additional triangles
  // ============================================================

  if(roof===0){

    // Stepped parapet. Reuse the front piers as corner blocks.
    // 22 additional triangles.
    slab(-W,W,-D,D,h,h+8,shade,shade,stone);

    for(const s of [-1,1]){
      wall(W,D-6,W-6,D-6,h+8,crest,shade,s);
      wall(W-6,D-6,W-6,D,h+8,crest,shade,s);
      shelf(W-6,W+p,D-6,D+p,crest,cream,s);
    }

  }else if(roof===1){

    // Single glazed setback matching the building's facade.
    // 10 additional triangles.
    const w=.68*W,d=.65*D;
    const X=nx?d:w,Z=nx?w:d;
    const n=st>=9?2:1,t=h+30*n;

    wallsBox(get,b.fk||'tower',
      cx-X,cz-Z,cx+X,cz+Z,h,t,n,cA.clone(),false);

    lid(-w,w,-d,d,t,tar);

  }else if(roof===2){

    // Offset plant room with three broad ventilation slots.
    // 16 additional triangles.
    const l=-.59*W,r=.23*W,d=.34*D;
    slab(l,r,-d,d,h,h+19,shade,base,stone);

    for(const y of [5,9,13]){
      wall(l+4,d+.2,r-4,d+.2,h+y,h+y+2,dark);
    }

  }else if(roof===3){

    // Tapered broadcast mast and oversized aviation beacon.
    // 20 additional triangles.
    const a=5,b=1.2,t=h+62;
    const k=(a-b)/62,m=1/Math.sqrt(1+k*k);

    const ring=(r,y)=>[
      P(-r,y,r),P(r,y,r),
      P(r,y,-r),P(-r,y,-r)
    ];

    const lo=ring(a,h),hi=ring(b,t);

    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      quad(lo[i],lo[j],hi[j],hi[i],
        [0,1,0,-1][i]*m,
        k*m,
        [1,0,-1,0][i]*m,
        i%2?shade:cream);
    }

    slab(-2.6,2.6,-2.6,2.6,t,t+6,
      new THREE.Color(0xff5040),gold,gold,base);

  }else{

    // Seven-sided rooftop cistern with pitched metal cap.
    // 21 additional triangles.
    const r=Math.min(18,W*.44,D*.44);
    const z=D-r-5;
    const wood=cA.clone().lerp(gold,.63);

    const pt=(i,y)=>P(
      r*Math.cos(i*2*Math.PI/7),
      y,
      z-r*Math.sin(i*2*Math.PI/7)
    );

    const tip=P(0,h+37,z);

    for(let i=0;i<7;i++){
      const a=pt(i,h),b=pt(i+1,h);
      const c=pt(i+1,h+28),d=pt(i,h+28);
      pushTri(B,a,b,c,wood);
      pushTri(B,a,c,d,wood);
      pushTri(B,d,c,tip,tar);
    }
  }
}
const cA = new THREE.Color(), cB = new THREE.Color(), cC = new THREE.Color();
/* Astra's houses: the front wall lands on the lot line, porch and gallery reach over the banquette */
const HK = { townhouse: { ky: STOREY / 3.39, out: 9 / 1.7 }, shotgun: { ky: 8.6, out: 2.4 }, mansion: { ky: 8, out: 2.6 }, corner: { ky: 9, out: 5 } };
const bldAt = (x, y) => W.tileAt(x, y) === TT.BLD;
function cornerSide(b) { // a shop with a banquette on one flank gets the cut-corner door; returns the flank (-1, 1) or 0
  if (b.kind !== 'store' || b.lm || (b.side !== 'N' && b.side !== 'S') || b.w > 3 || b.h > 3 || b.w > b.h * 1.6) return 0;
  const f = b.side === 'N' ? b.y : b.y + b.h - 1, w = x => { const t = W.tileAt(x, f); return t === TT.WALK || t === TT.PLAZA; }; return w(b.x + b.w) ? 1 : w(b.x - 1) ? -1 : 0;
}
function addHouse(b, props, near) {
  if (!window.G3M || !G3M.house) return false; let kind = b.kind, cs = 0;
  if (kind === 'store') { cs = cornerSide(b); if (!cs) return false; kind = 'corner'; } else if (kind !== 'townhouse' && kind !== 'shotgun' && kind !== 'mansion') return false;
  if (b.w * b.h > 9) return false;
  const along = b.side === 'N' || b.side === 'S', nT = along ? b.w : b.h, pad = kind === 'shotgun' ? 3 : kind === 'mansion' ? 4.5 : 1.5, H = HK[kind], v = (b.seed >>> 4) % (kind === 'mansion' ? 5 : 9); // Dylan 2026-12-29: widened footprints (was 3.5/5/2)
  const x0 = b.x * T + pad, z0 = b.y * T + pad, x1 = (b.x + b.w) * T - pad, z1 = (b.y + b.h) * T - pad, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, D = along ? z1 - z0 : x1 - x0, L = along ? x1 - x0 : z1 - z0;
  const m = G3M.house(kind, v, bHeight(b).st, nT * 5.6), eave = kind === 'shotgun' ? .33 : kind === 'mansion' ? .52 : 0, kz = L / 2 / (m.hw + eave), xf = kind === 'shotgun' ? m.xf + 1.9 : m.xf, kx = D / (xf - m.xb);
  // world axes: forward f and lateral s for each side; the corner shop mirrors so its cut faces the cross street
  const [fx, fz, sx, sz] = b.side === 'N' ? [0, -1, 1, 0] : b.side === 'S' ? [0, 1, -1, 0] : b.side === 'W' ? [-1, 0, 0, -1] : [1, 0, 0, 1];
  let mir = 1; if (cs) mir = sx * cs > 0 ? 1 : -1;
  // flank windows against a party wall are never seen
  const nb = s => { const wx = sx * s, wz = sz * s; for (let i = 0; i < (along ? b.h : b.w); i++) { const tx = along ? (wx > 0 ? b.x + b.w : b.x - 1) : b.x + i, ty = along ? b.y + i : (wz > 0 ? b.y + b.h : b.y - 1); if (!bldAt(tx, ty)) return false; } return true; };
  const hideP = !cs && nb(1), hideM = !cs && nb(-1), nl = [0, 0, 0], lim = m.hw + .005;
  for (const g of m.geos) { const p = g.p, n = g.n, c = g.c;
    for (let i = 0; i + 8 < p.length; i += 9) {
      if ((hideP && p[i + 2] > lim && p[i + 5] > lim && p[i + 8] > lim && n[i + 2] > .9) || (hideM && p[i + 2] < -lim && p[i + 5] < -lim && p[i + 8] < -lim && n[i + 2] < -.9)) continue;
      let em = 0; if (g.glow) { const h = Math.sin((Math.floor(p[i + 1] / 1.6) * 7.1 + Math.floor(p[i + 2] / 1.1) * 3.7 + (b.seed % 97))) * 43758.5; em = h - Math.floor(h) < .62 ? 2 : 1.12; }
      for (let q = 0; q < 3; q++) { const j = i + (mir < 0 ? (q === 1 ? 6 : q === 2 ? 3 : 0) : q * 3), px = p[j], pz = p[j + 2] * mir;
        const f = px <= xf ? (px - m.xb) * kx - D / 2 : D / 2 + (px - xf) * H.out, s = Math.abs(pz) > 5.15 && cs ? Math.sign(pz) * (L / 2 + (Math.abs(pz) - 5.15) * 5) : pz * kz;
        props.p.push(cx + f * fx + s * sx, p[j + 1] * H.ky, cz + f * fz + s * sz);
        nl[0] = n[j] / kx; nl[1] = n[j + 1] / H.ky; nl[2] = n[j + 2] * mir / kz; const l = Math.hypot(nl[0], nl[1], nl[2]) || 1;
        props.n.push((nl[0] * fx + nl[2] * sx) / l, nl[1] / l, (nl[0] * fz + nl[2] * sz) / l); props.c.push(c[j], c[j + 1], c[j + 2]); props.f.push(0, em); } } }
  // azaleas by the mansions and some shotguns, a banana clump at the back fence of a few
  if (kind === 'mansion' || (kind === 'shotgun' && b.seed % 4 === 0)) for (const q of kind === 'mansion' ? [-.42, -.24, .24, .42] : [mir * (b.seed % 8 ? .36 : -.36)]) { const f = D / 2 + (kind === 'mansion' ? 13 : 1.5), s = q * L; bake(G3M.azalea(kind === 'mansion' ? 7 : 5.5, b.seed + (q > 0 ? 1 : 0)), near || props, at(cx + f * fx + s * sx, 0, cz + f * fz + s * sz, q * 9)); }
  return true;
}
function bake84(props, x, z, yaw, build) {
  const bins = new Map();
  function tri(c, a, b, d) { if (!bins.has(c)) bins.set(c, []); bins.get(c).push(...a, ...b, ...d); }
  function quad(c, a, b, d, e) { tri(c, a, b, d); tri(c, a, d, e); }
  function P(a, r, y) { return [r * Math.sin(a), y, r * Math.cos(a)]; }
  function band(n, r, y, R, Y, c, phase = 0) {
    for (let i = 0; i < n; i++) { const a = phase + i * TAU / n, b = phase + (i + 1) * TAU / n, k = Array.isArray(c) ? c[i % c.length] : c;
      if (R === 0) tri(k, P(a, r, y), P(b, r, y), [0, Y, 0]); else quad(k, P(a, r, y), P(b, r, y), P(b, R, Y), P(a, R, Y)); }
  }
  function face(a) {
    const s = Math.sin(a), c = Math.cos(a);
    function p(u, y, d) { return [s * d + c * u, y, c * d - s * u]; }
    return function (color, l, r, y, Y, d) { quad(color, p(l, y, d), p(r, y, d), p(r, Y, d), p(l, Y, d)); };
  }
  function sign(a, text, y, d, k, offset = 0) {
    const font = {
      A:'25755', B:'65756', C:'34443', D:'65556',
      E:'74647', F:'74744', H:'55755', I:'72227',
      L:'44447', M:'57755', N:[17,25,21,19,17],
      O:'75557', P:'75744', R:'75765', S:'74717',
      T:'72222', U:'55557', V:'55552',
      Y:'55222', Z:'71247', 8:'75757', 4:'55711'
    };

    const f = face(a);
    const w = (text.length * 4 - 1) * k / 2;
    const left = offset - w;

    f(0x12254a, left-k, offset+w+k, y-k, y+6*k, d);
    f(-0xffb74e, left-k, offset+w+k, y-k, y-.65*k, d+.09);

    for (let i = 0; i < text.length; i++) {
      const glyph = font[text[i]];
      if (!glyph) continue;

      const cols = Array.isArray(glyph) ? 5 : 3;
      const step = 3*k/cols;
      const x0 = left+4*i*k;

      for (let row = 0; row < 5; row++) {
        const bits = +glyph[row];
        const v = y+(4-row)*k;

        for (let j = 0; j < cols;) {
          if (!(bits & (1<<(cols-1-j)))) {
            j++;
            continue;
          }

          const start = j++;

          while (j<cols && (bits & (1<<(cols-1-j)))) j++;

          f(
            -0xffebba,
            x0+start*step,
            x0+j*step,
            v,
            v+k,
            d+.14
          );
        }
      }
    }
  }
  build({ tri, quad, P, band, face, sign });
  for (const lit of [false, true]) {
    const g = new THREE.Group();
    try {
      for (const [c, p] of bins) { if ((c < 0) !== lit) continue;
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.computeVertexNormals();
        const mat = new THREE.MeshLambertMaterial({ color: Math.abs(c), side: THREE.DoubleSide }); g.add(new THREE.Mesh(geo, mat)); }
      if (!g.children.length) continue;
      const first = props.f.length;
      bake(g, props, at(x, 0, z, yaw));
      if (lit) for (let i = first + 1; i < props.f.length; i += 2) props.f[i] = 2;
    } finally { for (const m of g.children) { m.geometry.dispose(); m.material.dispose(); } }
  }
}

// CHUNK 2A — render3d.js
// Insert immediately after the existing bake84() function.
// Uses the existing day and emissive geometry batches.
// Static architecture only. No collision or simulation changes.

function buildBeauventBeach(x0, z0, x1, z1, grp, props) {
  const b = G.W.BEACH84;
  if (!b || !(b.w > 0 && b.d > 0)) return;

  const s = Math.min(b.w / 416, b.d / 160);
  const X = b.x - 208*s;
  const Z = b.z - 80*s;

  if (
    X >= x1 || X + 416*s <= x0 ||
    Z >= z1 || Z + 160*s <= z0
  ) return;

  const owns = (x,z) =>
    X+x*s >= x0 && X+x*s < x1 &&
    Z+z*s >= z0 && Z+z*s < z1;

  const {sin, cos, PI, hypot} = Math;

  const cream = 0xffedc2;
  const wood = 0xd6b489;
  const red = 0xce3730;
  const gold = 0xf4ad33;
  const sea = 0x168d91;
  const ink = 0x173548;
  const glass = 0x28627a;
  const bulb = -0xffdb87;

  // Carousel spindle is the local bake origin.
  const cx = 338;
  const cz = 132;

  bake84(props, X+cx*s, Z+cz*s, 0,
    ({tri,quad,P,band,sign}) => {

    const V = ([x,y,z]) => [
      (x-cx)*s,
      y*s,
      (z-cz)*s
    ];

    const q = (c,a,b,d,e) =>
      quad(c,V(a),V(b),V(d),V(e));

    const t = (c,a,b,d) =>
      tri(c,V(a),V(b),V(d));

    // Centered X/Z box, bottom at y.
    function box(c,x,y,z,w,h,d) {
      const l=x-w/2;
      const r=x+w/2;
      const n=z-d/2;
      const f=z+d/2;
      const u=y+h;

      const A=[l,y,n], B=[r,y,n];
      const C=[r,y,f], D=[l,y,f];
      const E=[l,u,n], F=[r,u,n];
      const H=[r,u,f], I=[l,u,f];

      q(c,D,C,H,I);
      q(c,B,A,E,F);
      q(c,C,B,F,H);
      q(c,A,D,I,E);
      q(c,E,I,H,F);

      if (y>0) q(c,A,B,C,D);
    }

    // Arbitrarily oriented beams.
    // Thin braces use crossed double-sided strips.
    // Heavy beams receive solid rectangular sections.
    function bar(c,a,b,w) {
      const x=b[0]-a[0];
      const y=b[1]-a[1];
      const z=b[2]-a[2];

      const h=hypot(x,z);
      const l=hypot(h,y);
      const r=w/2;

      if (!l) return;

      const u=h ? x/h : 1;
      const v=h ? z/h : 0;

      const p=(o,i,j)=>[
        o[0]-r*(v*i+u*y*j/l),
        o[1]+r*h*j/l,
        o[2]+r*(u*i-v*y*j/l)
      ];

      if (w<2) {
        q(c,
          p(a,-1,0),p(b,-1,0),
          p(b,1,0),p(a,1,0)
        );

        q(c,
          p(a,0,-1),p(b,0,-1),
          p(b,0,1),p(a,0,1)
        );

        return;
      }

      for (const i of [-1,1]) {
        q(c,
          p(a,i,-1),p(b,i,-1),
          p(b,i,1),p(a,i,1)
        );

        q(c,
          p(a,-1,i),p(b,-1,i),
          p(b,1,i),p(a,1,i)
        );
      }

      for (const o of [a,b]) {
        q(c,
          p(o,-1,-1),p(o,-1,1),
          p(o,1,1),p(o,1,-1)
        );
      }
    }

    // Backed, trimmed and illuminated marquee.
    // dir=1 faces south. dir=-1 faces north.
    function board(text,x,y,z,k,dir=1) {
      const w=(4*text.length+3)*k;

      box(ink,x,y-4*k,z,w,8*k,1.6);

      for (const a of [-1,1]) {
        box(red,x,y+a*3.8*k-.35,z,w+k,.7,2);
      }

      sign(
        dir===1 ? 0 : PI,
        text,
        (y-2.5*k)*s,
        (dir*(z-cz)+.88)*s,
        k*s,
        dir*(x-cx)*s
      );
    }

    // Lake edge. North is decreasing z.
    // Midway border stripes leave the center open.
    for (let i=0;i<16;i++) {
      const x=13+26*i;

      for (const z of [74,106]) {
        if (!owns(x,z)) continue;

        q(sea,
          [x-13,.24,z-1],
          [x-13,.24,z+1],
          [x+13,.24,z+1],
          [x+13,.24,z-1]
        );
      }

      if (!owns(x,3)) continue;

      box(0x998e7e,x,0,3,26,4,4);
      box(cream,x,4,3,26,1.1,5);
      box(sea,x,4.9,3,2,2.4,2);
    }

    // ZEPHYR
    // Closed wooden out-and-back coaster.
    // Each bent has an outward cross-track axis.

    const loop=[];

    const front=[
      14,18,32,48,65,80,88,86,70,45,
      24,17,23,37,44,39,25,16,14
    ];

    const back=[
      14,14,14,14,14,15,20,30,36,32,
      21,18,21,32,48,55,47,27,14
    ];

    function bend(x,y,z,u,v) {
      loop.push((a=0,h=0)=>[
        x+u*a,
        y+h,
        z+v*a
      ]);
    }

    // Two straight runs and two semicircular returns.
    for (const side of [1,-1]) {
      for (let i=0;i<=18;i++) {
        const j=side>0 ? i : 18-i;

        bend(
          29+13*j,
          (side>0 ? front : back)[j],
          43+18*side,
          0,
          side
        );
      }

      for (let i=1;i<7;i++) {
        const a=i*PI/7;
        const u=side*sin(a);
        const v=side*cos(a);

        bend(
          (side>0 ? 263 : 29)+18*u,
          14,
          43+18*v,
          u,
          v
        );
      }
    }

    const level=(p,y)=>[p[0],y,p[2]];

    loop.forEach((A,i)=>{
      const B=loop[(i+1)%loop.length];

      const [x,h,z]=A();
      const [xx,H,zz]=B();

      // A complete track bay belongs to one chunk.
      if (!owns((x+xx)/2,(z+zz)/2)) return;

      // Wooden running deck and transverse sleeper.
      q(wood,A(-6),A(6),B(6),B(-6));

      bar(cream,A(-7,-2),A(7,-2),1.9);

      for (const side of [-1,1]) {
        const a=A(side*5);
        const b=B(side*5);

        // White-painted timber posts.
        box(cream,a[0],0,a[2],1.45,h,1.45);

        // Red track fascia.
        q(red,
          A(side*6,-2),
          B(side*6,-2),
          B(side*6),
          A(side*6)
        );

        // Running rails.
        bar(ink,
          A(side*3.6,.5),
          B(side*3.6,.5),
          1.2
        );

        // Guardrail posts.
        bar(wood,
          A(side*5.6,0),
          A(side*5.6,4),
          .8
        );

        // Warm illuminated outer rail.
        bar(side===1 ? bulb : cream,
          A(side*5.6,4),
          B(side*5.6,4),
          .8
        );

        // Stacked timber bracing follows the hill.
        const n=Math.ceil(Math.max(h,H)/21);

        for (let j=0;j<n;j++) {
          const L=f=>level(a,1+(h-3)*f/n);
          const R=f=>level(b,1+(H-3)*f/n);

          bar(wood,L(j),R(j),1);
          bar(cream,L(j),R(j+1),1.1);

          if (side===1) {
            bar(cream,R(j),L(j+1),1.1);
          }
        }
      }
    });

    // Crest marquee and pennants.
    if (owns(107,61)) {
      board('ZEPHYR',105,70,68,2.2);

      for (const x of [94,120]) {
        bar(ink,[x,70,66],[x,70,68],2);
      }

      for (const x of [94,107,120]) {
        bar(ink,[x,77,56],[x,104,56],1);

        t(red,
          [x,104,56],
          [x,97,56],
          [x+12,101,57]
        );
      }
    }

    // Three-car train over the first crest.
    // Each car follows its own track pitch.
    for (const i of [5,6,7]) {
      const x=35.5+13*i;
      const y=(front[i]+front[i+1])/2;

      if (!owns(x,61)) continue;

      const a=Math.atan2(front[i+1]-front[i],13);

      const car=(u,v,h)=>[
        x+u*cos(a)-h*sin(a),
        y+u*sin(a)+h*cos(a),
        61+v
      ];

      bar(red,car(-6,0,4.4),car(6,0,4.4),7.6);

      // Couplers.
      for (const j of [-1,1]) {
        if ((i===5 && j<0) || (i===7 && j>0)) {
          continue;
        }

        const k=i+(j>0 ? 1 : 0);

        bar(ink,
          car(j*5,0,2),
          [29+13*k,front[k]+1.5,61],
          1.4
        );
      }

      for (const side of [-1,1]) {
        // Gold car stripe.
        bar(gold,
          car(-6,side*3.9,4),
          car(6,side*3.9,4),
          1.2
        );

        // Seated passenger silhouettes.
        bar(ink,
          car(-2,side*1.8,8),
          car(-2,side*1.8,11),
          2.5
        );

        bar(wood,
          car(-2,side*1.8,11),
          car(-2,side*1.8,13.4),
          2.5
        );
      }
    }

    // SKYRIDE
    // Two continuous cable runs with terminal returns.

    const towers=[14,169,281,402];

    for (const x of towers) {
      if (!owns(x,90)) continue;

      for (const a of [-1,1]) {
        bar(sea,
          [x,2,90+a*18],
          [x,60,90+a*13],
          3.2
        );

        box(cream,x,0,90+a*18,5,4,5);
        box(ink,x,57,90+a*9,6,2,3);
      }

      box(sea,x,59,90,4,2,35);
      box(bulb,x,59.5,90,4.4,.8,32);
    }

    for (const dir of [-1,1]) {
      const end=dir<0 ? 14 : 402;

      // Terminal cable turnaround.
      if (owns(end,90)) {
        const arc=a=>[
          end+dir*9*sin(a),
          57,
          90+9*cos(a)
        ];

        for (let j=0;j<8;j++) {
          const a=arc(j*PI/8);
          const b=arc((j+1)*PI/8);

          bar(ink,a,b,.85);

          if (!(j%2)) {
            bar(sea,[end,57,90],a,1.3);
          }
        }
      }

      for (let i=0;i<3;i++) {
        // Parabolic cable sag between supports.
        const rope=u=>[
          towers[i]+(towers[i+1]-towers[i])*u,
          57-18*u*(1-u),
          90+9*dir
        ];

        for (let j=0;j<12;j++) {
          const [x,,z]=rope((j+.5)/12);

          if (owns(x,z)) {
            bar(ink,rope(j/12),rope((j+1)/12),.85);
          }
        }

        // Offset opposing cabins along each span.
        const [x,y,z]=rope(dir<0 ? 1/3 : 2/3);

        if (!owns(x,z)) continue;

        const c=[red,gold,sea][
          (i+(dir>0 ? 1 : 0))%3
        ];

        // Cable grip and suspension.
        box(ink,x,y-.65,z,4,1.3,1.6);

        bar(ink,
          [x,y,z],
          [x,y-6,z],
          1.4
        );

        // Roof, wraparound glass and painted bucket.
        box(cream,x,y-7,z,16,1.4,13);
        box(glass,x,y-13,z,14,6,11);
        box(c,x,y-19,z,15,6,12);

        // Illuminated waist trim.
        box(bulb,x,y-15,z,15.3,.8,12.3);

        for (const dx of [-6.5,0,6.5]) {
          box(c,x+dx,y-13,z,.8,6,11.5);
        }
      }
    }

    // BATHHOUSE AND SWIMMING POOL
    // Pool sits north of the bathhouse, toward the lake.

    if (owns(352,47)) {
      // Pale concrete coping and turquoise water.
      box(cream,352,0,24,108,1,32);
      box(0x39b6c5,352,1,24,101,.22,26);

      // Floating lane separators.
      for (const z of [20,28]) {
        bar(cream,
          [302,1.5,z],
          [402,1.5,z],
          .5
        );

        for (let x=306;x<402;x+=12) {
          box(red,x,1.35,z,3,1,1);
        }
      }

      // Diving board.
      box(sea,309,1,24,3,3,3);
      box(cream,314,4,24,14,.7,4);

      // Long stucco wings.
      box(cream,352,0,56,108,21,24);
      box(sea,352,20,56,112,3,27);

      // Stepped central parapet.
      box(cream,352,0,56,38,30,26);
      box(red,352,29,56,40,2,27);
      box(cream,352,30,56,25,4,25);

      // Doors, transoms and signs on both elevations.
      for (const a of [-1,1]) {
        for (const dx of [-48,-36,-24,24,36,48]) {
          box(sea,352+dx,1,56+12*a,8,15,1);

          box(glass,
            352+dx,12,56+12.6*a,
            6,3,.5
          );
        }

        box(glass,352,0,56+13*a,21,17.5,1.2);
        box(gold,352,0,56+13.6*a,1,17,.6);

        board('BATHS',352,23,56+14*a,1.42,a);
      }
    }

    // CAROUSEL
    // Native bake84 radial primitives share this center.

    if (owns(cx,cz)) {
      const ring=(r,h,R,H,c)=>
        band(20,r*s,h*s,R*s,H*s,c);

      // Raised circular platform.
      ring(24,0,24,2.8,red);
      ring(24,2.8,0,2.8,wood);

      // Central decorated drum.
      ring(6,2.8,6,24,[sea,cream]);

      // Fascia, striped canopy and brass crown.
      ring(25,23,25,26,[gold,red]);
      ring(25,26,6,36,[red,cream]);
      ring(6,36,0,39,gold);

      // Illuminated perimeter.
      ring(25.1,25,25.1,26,bulb);

      // Crown pennant.
      bar(gold,
        [cx,38,cz],
        [cx,48,cz],
        1.2
      );

      t(red,
        [cx,48,cz],
        [cx,42,cz],
        [cx+12,45,cz+1]
      );

      for (let i=0;i<20;i++) {
        const a=i*PI/10;
        const b=(i+1)*PI/10;

        // Scalloped canopy valance.
        tri(
          i%2 ? cream : red,
          P(a,25*s,23*s),
          P((a+b)/2,25*s,20*s),
          P(b,25*s,23*s)
        );

        if (i%2) continue;

        // Ten alternating carousel horses.
        const h=i%4 ? 10 : 12;
        const c=i%4 ? cream : 0xab582e;

        const p=(u,y,r=17)=>[
          cx+sin(a)*r+cos(a)*u,
          y,
          cz+cos(a)*r-sin(a)*u
        ];

        // Brass pole.
        bar(gold,p(0,2.7),p(0,30.25),.85);

        // Body, raised neck and head.
        bar(c,p(-4,h),p(3,h),4.6);
        bar(c,p(2,h),p(4,h+5),3);
        bar(c,p(3,h+5),p(6,h+4),2.5);

        // Tail and saddle.
        bar(ink,p(-4,h+1),p(-6,h-3),1.5);
        bar(red,p(-2,h+2),p(1,h+2),2);

        // Bent legs.
        for (const j of [-1,1]) {
          bar(c,
            p(2*j,h),
            p(4*j,h-2),
            1.4
          );

          bar(c,
            p(4*j,h-2),
            p(3*j,h-5),
            1.1
          );
        }
      }
    }

    // MAIN STREET ENTRANCE
    // Twin ticket booths carry the entrance marquee.

    if (owns(208,145)) {
      for (const x of [157,259]) {
        box(sea,x,0,145,18,12,18);
        box(glass,x,12,145,16,10,16);

        for (const dx of [-7.5,7.5]) {
          box(cream,x+dx,12,145,1,10,16.5);
        }

        box(gold,x,11.5,145,20,1,20);
        box(cream,x,22,145,21,3,21);
        box(red,x,25,145,9,3.5,8);
      }

      board('BEAUVENT BEACH',208,36,145,2.02);

      // Reverse lettering visible when leaving the park.
      sign(
        PI,
        'SEE YOU SOON',
        31*s,
        (cz-145+.88)*s,
        2*s,
        (cx-208)*s
      );
    }

    // SNO-BALL STAND
    // Striped fabric awnings facing street and midway.

    if (owns(60,140)) {
      box(sea,60,0,140,64,20,24);

      for (const a of [-1,1]) {
        box(ink,60,8,140+12*a,58,10,1);
        box(cream,60,8,140+13*a,61,1.2,3);

        for (let j=0;j<12;j++) {
          const x=24+6*j;

          q(j%2 ? cream : red,
            [x,21,140+11*a],
            [x+6,21,140+11*a],
            [x+6,17,140+18*a],
            [x,17,140+18*a]
          );
        }
      }

      box(red,60,20,140,72,2,26);

      board('SNO BALLS',60,27,140,1.36);
    }

  });
}

function buildMonorail84(x0, z0, x1, z1, props) {
  const f = G.W.FAIR84;
  const m = f && f.ok && f.monorail;
  if (!m || x1 <= m.x0 - m.margin || x0 >= m.x1 + m.margin ||
      z1 <= m.z0 - m.margin || z0 >= m.z1 + m.margin) return;
  const owns = (x, z) => x >= x0 && x < x1 && z >= z0 && z < z1;
  const H = m.height, R = m.radius, W = m.x0 + R, E = m.x1 - R;
  const N = m.z0 + R, S = m.z1 - R;

  bake84(props, x0, z0, 0, ({ tri, quad, sign }) => {
    const stone = 0xd9d2bc, pale = 0xffefcf, grey = 0x968f82;
    const blue = 0x215894, navy = 0x142e51, gold = 0xefa834;
    const lamp = -0xffe6ab;
    const p = (x, y, z) => [x - x0, y, z - z0];

    function box(c, x, z, w, d, y, h, sx = 0, sz = 0) {
      const l = x - w/2, r = x + w/2, n = z - d/2, s = z + d/2;
      const a = Math.max(x0,l), b = Math.min(x1,r);
      const u = Math.max(z0,n), v = Math.min(z1,s);
      if (a >= b || u >= v) return;
      const q = (i,j,k) => p(i, y+k+(i-x) * sx+(j-z) * sz, j);
      const A=q(a,u,0), B=q(b,u,0), C=q(b,v,0), D=q(a,v,0);
      const F=q(a,u,h), J=q(b,u,h), K=q(b,v,h), L=q(a,v,h);
      quad(c,A,B,C,D);
      quad(c,F,L,K,J);
      if (u === n) quad(c,B,A,F,J);
      if (v === s) quad(c,D,C,K,L);
      if (a === l) quad(c,A,D,L,F);
      if (b === r) quad(c,C,B,J,K);
    }

    const profile = [
      [-3,0,grey],[3,0,pale],[3,-2,blue],[3,-3,stone],
      [2.5,-3.5,stone],[2.5,-9,grey],[1.7,-10,grey],
      [-1.7,-10,grey],[-2.5,-9,stone],[-2.5,-3.5,stone],
      [-3,-3,blue],[-3,-2,pale]
    ];

    function cut(x,z,nx,nz) {
      return profile.map(([r,y]) => p(x+nx * r,H+y,z+nz * r));
    }

    function span(a,b) {
      for (let i=0; i < a.length; i++) {
        const j=(i+1)%a.length;
        quad(profile[i][2],a[i],b[i],b[j],a[j]);
      }
    }

    for (const k of [-1,1]) {
      const z = k < 0 ? m.z0 : m.z1;
      const a = Math.max(x0,W), b = Math.min(x1,E);
      if (a < b && z >= z0 && z < z1)
        span(cut(k < 0?a:b,z,0,k),cut(k < 0?b:a,z,0,k));
      const x = k < 0 ? m.x0 : m.x1;
      if (!owns(x,N)) continue;
      span(cut(x,k > 0?N:S,k,0),cut(x,k > 0?S:N,k,0));
      for (const j of [-1,1]) {
        const zc = j < 0 ? N : S;
        let last = cut(x,zc,k,0);
        for (let i=1; i<=12; i++) {
          const angle = i * Math.PI/24;
          const nx=k * Math.cos(angle), nz=j * Math.sin(angle);
          const next=cut(x-k * R+nx * R,zc+nz * R,nx,nz);
          if (k === j) span(last,next);
          else span(next,last);
          last=next;
        }
      }
    }

    for (const {x,z} of m.piers) {
      if (!owns(x,z)) continue;
      box(grey,x,z,10.6,10.6,0,2);
      box(blue,x,z,8,8,2,2);
      const rim = (r,y) => [p(x-r,y,z-r),p(x+r,y,z-r),p(x+r,y,z+r),p(x-r,y,z+r)];
      const shaft = [rim(3.9,4),rim(3,H-19),rim(6.5,H-12)];
      for (let i=0; i < 4; i++) {
        const j=(i+1)%4;
        for (let k=0; k < 2; k++) {
          const a=shaft[k], b=shaft[k+1];
          quad(stone,a[j],a[i],b[i],b[j]);
        }
      }
      box(grey,x,z,13.2,13.2,H-12,2);
    }

    for (const s of m.stations) {
      const X=s.x, Z=s.z, D=s.dir, A=m.half, B=m.depth;
      if (x1 <= X-A || x0 >= X+A) continue;
      const Y=H+4, roof=H+27, accent=D > 0?0x119eaa:0xd65346;

      function part(c,u,v,w,d,y,h,du=0,dv=0) {
        box(c,X+D * u,Z+D * v,w,d,y,h,D * du,D * dv);
      }

      for (const i of s.supports) {
        const u=D * (m.piers[i].x-X);
        part(grey,u,9,8,27,H-16,4);
        part(stone,u,17,6,7,H-12,12);
      }

      part(stone,0,11.5,2 * A,5,H,4);
      part(stone,-66,19.4,28,10.8,H,4);
      part(stone,35,19.4,90,10.8,H,4);
      part(gold,0,9.6,2 * A,1.2,Y,.22);
      part(blue,0,B-.4,2 * A,.8,H+.1,3.8);

      const rise=Y/28;
      for (let j=0;j < 2;j++) {
        const k=j?-1:1, v=j?19:0, base=j?Y/2:0;
        part(grey,-31+1.5 * k,v,39,9.6,base+6.5 * rise,rise,k * rise/3);
        for (let i=0;i < 14;i++)
          part(stone,-31+k * (3 * i-19.5),v,3,10,base+i * rise,rise);
        for (const e of [-1,1]) {
          const side=v+e * 4.8;
          part(blue,-31,side,42,.6,base+Y/4,2.6,k * rise/3);
          part(gold,-31,side,42,.6,base+Y/4+8,.65,k * rise/3);
          for (const i of [-18,0,18])
            part(navy,-31+i,side,.65,.65,base+Y/4+i * k * rise/3,8.3);
        }
      }

      part(stone,-4,9.5,12,29,Y/2-2,2);
      part(navy,1,9.5,1,29,Y/2,8);
      for (const v of [-4.8,23.8]) part(gold,-4,v,12,.65,Y/2+8,.65);
      part(gold,1,9.5,1.25,29.3,Y/2+7.9,.75);
      part(blue,1,22,1.2,1.2,Y/2,H-Y/2);

      for (const u of [-79,79]) {
        part(navy,u,10,1,1,Y,8);
        part(navy,u,24,1,1,Y,8);
        part(blue,u,17,1,15,Y+4,.7);
        part(blue,u,17,1,15,Y+8,.8);
      }

      part(blue,0,B-1,2 * A,1,Y+4,.7);
      part(blue,0,B-1,2 * A,1,Y+8,.8);
      for (let u=-72;u<=72;u+=12)
        part(navy,u,B-1,.8,.8,Y,8);

      for (const u of [-76,-56,-4,36,76]) {
        part(pale,u,22,2,2,Y,roof-Y);
        part(blue,u,7,2.4,35,roof-1.5,2);
      }

      for (const u of [-62,-24,20,60])
        part(lamp,u,16,26,1.2,roof-.5,.6);

      part(pale,0,7,2 * A,34,roof,1);
      part(navy,0,B-1,2 * A,2,roof,10);
      part(blue,0,-10,2 * A,2,roof,10);
      part(accent,0,B-1.1,2 * A,2.2,roof+10,1.5);
      part(accent,0,-10,2 * A,2.2,roof+10,1.5);

      for (const e of [-1,1])
        part(blue,0,7+9 * e,2 * A,18,roof+14.5,1,0,-e/3);

      part(pale,0,7,2 * A,1.7,roof+17,1.4);

      for (const e of [-1,1]) {
        const u=e * (A-1);
        part(blue,u,7,1,32,roof+1,10.5);
        const x=X+D * u;
        if (owns(x,Z)) {
          const a=p(x,roof+11.5,Z-11 * D), b=p(x,roof+11.5,Z+25 * D);
          tri(blue,e < 0?a:b,e < 0?b:a,p(x,roof+17.5,Z+7 * D));
        }
      }

      const words=s.name.toUpperCase().split(' ');
      const angle=D > 0?0:Math.PI;
      const rear=X-D * 26;
      if (owns(rear,Z))
        sign(Math.PI-angle,'MONORAIL 84',roof+1.6,-D * (Z-z0)+11.2,1.4,-D * (rear-x0));

      for (let i=0;i < 2;i++) {
        const word=words[i], k=1.4;
        const u=16+(i?1:-1) * ((word.length * 4+1) * k/2+1.5);
        const x=X+D * u, z=Z+D * B;
        if (owns(x,z))
          sign(angle,word,roof+1.6,D * (z-z0)+.12,k,D * (x-x0));
      }
    }
  });
}
function buildWonderwall(x0, z0, x1, z1, grp, props) {
  const f = G.W.FAIR84;
  if (!f || !f.ok || !f.wall) return;

  const t = f.T || G.W.T || 32;
  const wall = f.wall;
  const b = wall.bounds;
  const z = (b.y + .5) * t;

  if (z < z0 || z >= z1 || x1 <= b.x * t || x0 >= (b.x + b.w) * t) return;

  // Number the complete wall before selecting this chunk's bays.
  // Each bay belongs to exactly one chunk, including wide portals.

  const bays = [];
  let count = 0;

  for (const r of wall.parts) {
    for (let i = r.x; i < r.x + r.w;) {

      const g = wall.gates.findIndex(p =>
        Math.abs(p.x - (i + 1) * t) < .01
      );

      const n = g < 0 ? 1 : 2;
      const X = (i + n / 2) * t;

      if (X >= x0 && X < x1) {
        bays.push({ x: X - x0, g, j: count });
      }

      if (g < 0) count++;
      i += n;
    }
  }

  if (!bays.length) return;

  bake84(props, x0, z, 0, ({ tri, quad, P }) => {

    // Exposition palette.
    const cream = 0xffedcc;
    const gold = 0xe7a635;
    const brass = 0xab6327;
    const ink = 0x193455;
    const sea = 0x12b9b4;
    const jade = 0x117878;
    const rose = 0xe96887;
    const lilac = 0x9984cd;

    // Negative colors use bake84's existing night-emission path.
    const lamp = -0xffd183;
    const aqua = -0x60f7ed;
    const milk = -0xfff1c9;

    const colors = [
      sea, lilac, 0xef7753, 0x389fd1, rose, 0x6bbfa3
    ];

    const towers = [
      0,
      Math.round((count - 1) / 3),
      Math.round(2 * (count - 1) / 3),
      count - 1
    ];

    function panel(c, l, r, y, h, d) {
      quad(c, [l,y,d], [r,y,d], [r,h,d], [l,h,d]);
    }

    function block(c, x, w, y, h, d) {
      const l = x - w;
      const r = x + w;

      panel(c, l, r, y, h, d);
      panel(c, l, r, y, h, -d);

      for (const u of [l,r]) {
        quad(c, [u,y,-d], [u,y,d], [u,h,d], [u,h,-d]);
      }

      for (const v of [y,h]) {
        quad(c, [l,v,-d], [r,v,-d], [r,v,d], [l,v,d]);
      }
    }

    // Eight-sided turned architectural profiles.
    // Each row specifies height, radius and preceding band color.

    function turn(x, y, rows) {

      function p(i, r, h) {
        const a = P((i + .5) * Math.PI / 4, r, y + h);
        a[0] += x;
        return a;
      }

      for (let k = 1; k < rows.length; k++) {

        const [a,r] = rows[k - 1];
        const [b,R,c] = rows[k];

        for (let i = 0; i < 8; i++) {

          const A = p(i, r, a);
          const B = p(i + 1, r, a);
          const fill = Array.isArray(c) ? c[i % c.length] : c;

          if (R === 0) {
            tri(fill, A, B, [x,y+b,0]);
          } else {
            quad(fill, A, B, p(i + 1, R, b), p(i, R, b));
          }

        }
      }
    }

    // Four landmark towers.
    // Two illuminated cupolas and two taller lantern spires.

    function crown(x, y, k) {

      const c = k === 1 ? rose : sea;

      if (k === 1 || k === 2) {

        turn(x, y, [
          [0,11],
          [3,10,gold],
          [9,10,[ink,lamp]],
          [11,13,cream],
          [13,13,aqua],
          [19,14,[c,cream]],
          [26,11,[c,gold]],
          [32,4,c],
          [34,2,gold],
          [37,3,milk],
          [44,0,gold]
        ]);

      } else {

        turn(x, y, [
          [0,12],
          [5,8,brass],
          [24,6,[sea,cream]],
          [27,11,gold],
          [29,11,aqua],
          [31,8,ink],
          [42,8,[lamp,gold]],
          [44,11,cream],
          [46,11,lamp],
          [54,3,[rose,brass]],
          [57,2,gold],
          [60,3,milk],
          [66,0,gold]
        ]);

      }
    }

    // Pleated metallic shell ornaments with illuminated edges.
    // Both faces are finished for approaches from either direction.

    function fan(x, y, w, h) {

      for (const s of [-1,1]) {

        const p = i => [
          x + w * Math.cos(i * Math.PI / 12),
          y + h * Math.sin(i * Math.PI / 12),
          s * (i % 2 ? 5 : 2)
        ];

        for (let i = 0; i < 12; i++) {

          const a = p(i);
          const q = p(i + 1);

          tri(i % 2 ? gold : cream, [x,y,s * 6], a, q);

          quad(lamp,
            a,
            q,
            [q[0],q[1]+.9,q[2]],
            [a[0],a[1]+.9,a[2]]
          );

        }
      }
    }

    // Metallic light trees inspired by the 1984 Wonderwall.

    function palm(x, y) {

      turn(x, y, [
        [0,6],
        [4,4,brass],
        [7,6,cream],
        [9,2,gold],
        [18,1.2,jade],
        [21,2,lamp],
        [24,0,gold]
      ]);

      for (let i = 0; i < 9; i++) {

        const a = i * Math.PI * 2 / 9;

        function leaf(r, h, v = 0) {
          const p = P(a + v, r, y + h);
          p[0] += x;
          return p;
        }

        const h = i % 2 ? 30 : 26;
        const A = leaf(0, 19);
        const B = leaf(8, h);
        const C = leaf(14, h - 5);

        for (const s of [-1,1]) {
          const D = leaf(8, h - 3, s * .28);
          tri(s > 0 ? gold : 0x9dcebc, A, B, D);
          tri(s > 0 ? cream : sea, D, B, C);
        }

        tri(lamp, C, leaf(11,h-3,-.09), leaf(11,h-3,.09));

      }
    }

    // Raised central exposition medallion.
    // Three illuminated river waves inside a brass surround.

    function crest(x, y) {

      for (const s of [-1,1]) {

        function p(i, r, d) {
          const a = i * Math.PI / 8;
          return [
            x + r * Math.cos(a),
            y + r * Math.sin(a),
            s * (d + 1.5)
          ];
        }

        for (let i = 0; i < 16; i++) {

          tri(ink,
            [x,y,s * 13.5],
            p(i,9,12),
            p(i+1,9,12)
          );

          quad(gold,
            p(i,9,12),
            p(i+1,9,12),
            p(i+1,10,11),
            p(i,10,11)
          );

          quad(brass,
            p(i,10,11),
            p(i+1,10,11),
            p(i+1,10,1),
            p(i,10,1)
          );

        }

        for (const k of [-1,0,1]) {

          const wave = (i,v) => [
            x - 6 + i * 1.5,
            y + 3.5 * k + Math.sin(i * Math.PI / 4) + v,
            s * 13.75
          ];

          for (let i = 0; i < 8; i++) {
            quad(k ? aqua : milk,
              wave(i,-.7),
              wave(i+1,-.7),
              wave(i+1,.7),
              wave(i,.7)
            );
          }

        }
      }
    }

    // Recessed fountain with a stepped basin and six curved jets.

    function fountain(x) {

      block(jade, x, 9, 0, 4, 12);
      block(cream, x, 10, 4, 5, 13);
      block(aqua, x, 9, 5, 5.4, 11.8);
      block(sea, x, 8, 5.4, 8, 4);

      for (const s of [-1,1]) {
        for (const i of [-1,0,1]) {

          const u = x + i * 4.8;

          function jet(k, w) {
            const a = k / 6;
            return [
              u + w + i * 3 * (a - .5) + 1.6 * a,
              8 - 2.6 * a + (i ? 26 : 44) * a * (1 - a),
              s * (2 + 8 * a)
            ];
          }

          for (let k = 0; k < 6; k++) {

            quad(i ? aqua : milk,
              jet(k,-.55),
              jet(k,.55),
              jet(k+1,.55),
              jet(k+1,-.55)
            );

          }
        }
      }
    }

    // Double-sided concession counter with scalloped canvas awnings.

    function kiosk(x, c) {

      block(ink, x, 9.8, 9, 22, 4);
      block(jade, x, 10, 0, 8, 9);
      block(gold, x, 10.5, 8, 9, 10);

      for (const s of [-1,1]) {

        for (let i = -1; i <= 1; i++) {
          panel(lamp,
            x + 6 * i - 2.6,
            x + 6 * i + 2.6,
            10, 18, s * 4.2
          );
        }

        for (let i = 0; i < 8; i++) {

          const l = x - 10 + i * 2.5;
          const r = l + 2.5;
          const a = i % 2 ? c : cream;

          quad(a,
            [l,22,s * 4],
            [r,22,s * 4],
            [r,18,s * 13],
            [l,18,s * 13]
          );

          tri(a,
            [l,18,s * 13],
            [r,18,s * 13],
            [l+1.25,16,s * 13]
          );

        }
      }
    }

    // Build the architectural bays owned by this chunk.

    for (const {x,g,j} of bays) {

      const gate = g >= 0;
      const main = g === 1;
      const w = (gate ? t : t / 2) - .16;
      const r = w - (gate ? 6 : 5);
      const d = gate ? 10 : 7;
      const h = gate ? (main ? 46 : 41) : 24 + (j % 3) * 2;
      const rise = gate ? 19 : 11;
      const top = h + rise + 5;
      const c = gate ? [lilac,sea,rose][g] : colors[j % colors.length];
      const n = gate ? 16 : 8;

      // Paired fluted piers, contrasting bases and projecting capitals.

      for (const side of [-1,1]) {

        const u = x + side * (w + r) / 2;
        const a = (w - r) / 2;

        block(c, u, a, 0, top, d);
        block(ink, u, a + .12, 0, 4, d + 1.1);
        block(gold, u, a + .12, h - 2, h, d + 1.3);

        for (const s of [-1,1]) {

          panel(cream, u-1.6, u+1.6, 4, h-2, s * (d+.2));

          panel(gate ? lamp : jade,
            u-.45, u+.45, 4, h-2, s * (d+.38)
          );

          if (gate) {
            for (let k = 0; k < 3; k++) {

              const y = top - 4 - k * 3.3;
              const l = u - side * (10 - 2.5 * k);

              panel(k === 0 ? lamp : gold,
                Math.min(u,l),
                Math.max(u,l),
                y, y+1, s * (d+.24)
              );

            }
          }
        }
      }

      // True open arch with a curved soffit.
      // No rectangular face or hidden geometry across the passage.

      function arc(i, e, q) {
        const a = i * Math.PI / n;
        return [
          x + (r + e) * Math.cos(a),
          h + (rise + e) * Math.sin(a),
          q
        ];
      }

      for (let i = 0; i < n; i++) {

        quad(ink,
          arc(i,0,-d),
          arc(i+1,0,-d),
          arc(i+1,0,d),
          arc(i,0,d)
        );

        for (const s of [-1,1]) {

          const A = arc(i,0,s * d);
          const B = arc(i+1,0,s * d);

          quad(c,
            A,
            B,
            [B[0],top,s * d],
            [A[0],top,s * d]
          );

          // Raised ivory molding and inset continuous light strip.

          for (const [a,b,k,m] of [
            [0,3.5,cream,.45],
            [1,2,gate ? aqua : lamp,.65]
          ]) {

            const q = s * (d + m);

            quad(k,
              arc(i,a,q),
              arc(i+1,a,q),
              arc(i+1,b,q),
              arc(i,b,q)
            );

          }
        }
      }

      // Dark cornice, gold coping and individual incandescent bulbs.

      block(ink, x, w, top, top + 2.5, d + 1.2);
      block(gold, x, w, top + 2.5, top + 4, d + 2);

      for (const s of [-1,1]) {

        const q = s * (d + 1.45);
        const nBulbs = gate ? 15 : 7;

        for (let k = 0; k < nBulbs; k++) {
          const u = x + (k - (nBulbs - 1) / 2) * 4;
          panel(milk, u-.61, u+.61, top+.65, top+1.85, q);
        }

      }

      // Finish the gates and the ordinary exhibition bays.

      if (gate) {

        fan(x, top + 4, main ? 23 : 16, main ? 21 : 14);

        if (main) crest(x, top + 8);

        for (const s of [-1,1]) {
          turn(x + s * 26, top + 4, [
            [0,4],
            [4,2,brass],
            [8,4,gold],
            [12,2,milk],
            [16,0,gold]
          ]);
        }

      } else {

        const k = towers.indexOf(j);

        if (k >= 0) {
          crown(x, top + 4, k);
        } else if (j === 1 || j === count - 2) {
          palm(x, top + 4);
        } else {
          fan(x, top + 4, 11, 10);
        }

        if (k === 1 || k === 2) {
          fountain(x);
        } else if (k < 0 && (j === 1 || j === count - 2)) {
          kiosk(x, c);
        }

      }
    }

  });
}
// END CHUNK 2A

function churchKit84(tri, quad, u, dir) {
  const stone = 0xeedbb6;
  const ink = 0x222533;
  const gold = 0xe8ad50;

  function p(x, y, z) {
    const a = [x, z, -x, -z];

    return [
      u * a[dir],
      u * y,
      u * a[(dir + 1) % 4]
    ];
  }

  function block(
    c, x, z, w, r, y, h, flare = 0
  ) {
    const ring = (v, a, b) => [
      p(x - a, v, z + b),
      p(x + a, v, z + b),
      p(x + a, v, z - b),
      p(x - a, v, z - b)
    ];

    const lo = ring(y, w, r);

    const hi = ring(
      h,
      w + flare,
      r + flare
    );

    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;

      quad(
        c,
        lo[i],
        lo[j],
        hi[j],
        hi[i]
      );
    }

    quad(
      c,
      hi[0],
      hi[1],
      hi[2],
      hi[3]
    );
  }

  function arch(
    i, t, n, y, h, r, c, door = false
  ) {
    function a(x, v, e) {
      const z = n + e;
      const j = t + x;
      const q = [j, z, -j, -z];

      return p(
        q[i],
        v,
        q[(i + 1) % 4]
      );
    }

    function pane(col, w, b, e) {
      quad(
        col,
        a(-w, b, e),
        a(w, b, e),
        a(w, h, e),
        a(-w, h, e)
      );

      const arc = j => a(
        w * Math.cos(j * Math.PI / 6),
        h + w * Math.sin(j * Math.PI / 6),
        e
      );

      for (let j = 0; j < 6; j++) {
        tri(
          col,
          a(0, h, e),
          arc(j),
          arc(j + 1)
        );
      }
    }

    pane(stone, r + 2, y - 1.5, 0.35);
    pane(ink, r + 0.6, y, 0.7);

    if (c === ink) {
      for (
        let v = y + 2;
        v < h + 2;
        v += 3.5
      ) {
        quad(
          0x897666,
          a(-5, v, 1),
          a(5, v, 1),
          a(5, v + 1.2, 1.35),
          a(-5, v + 1.2, 1.35)
        );
      }

      return;
    }

    pane(c, r - 1, y + 1, 1.05);

    const bar = door ? gold : ink;

    quad(
      bar,
      a(-0.65, y + 1, 1.4),
      a(0.65, y + 1, 1.4),
      a(0.65, h + r - 1, 1.4),
      a(-0.65, h + r - 1, 1.4)
    );

    quad(
      bar,
      a(-r, h - 1, 1.4),
      a(r, h - 1, 1.4),
      a(r, h + 0.45, 1.4),
      a(-r, h + 0.45, 1.4)
    );
  }

  return {
    p,
    block,
    arch,
    stone,
    ink,
    gold
  };
}
function church84(b, props) {
  const dir =
    ['S', 'E', 'N', 'W'].indexOf(b.side);

  const u =
    ((dir & 1 ? b.h : b.w) * T - 4) / 100;

  const d =
    ((dir & 1 ? b.w : b.h) * T - 4) /
    (2 * u);

  const f = d - 7;
  const tower = d - 17;
  const v = (b.seed >>> 0) % 3;

  const wall = [
    0xa54e39,
    0xe5cfab,
    0x925343
  ][v];

  const metal = [
    0x437873,
    0x3d4b60,
    0x577568
  ][v];

  const glass = [
    -0x628bae,
    -0xc99250,
    -0x7185aa
  ][v];

  const roof = 0x384250;

  bake84(
    props,
    (b.x + b.w / 2) * T,
    (b.y + b.h / 2) * T,
    0,
    ({ tri, quad }) => {
      const {
        p,
        block,
        arch,
        stone,
        ink,
        gold
      } = churchKit84(tri, quad, u, dir);

      // Raised masonry foundation.

      block(
        0x897666,
        0, 0, 49, d,
        0, 6
      );

      // Main nave.

      block(
        wall,
        0, -3.5, 46, d - 3.5,
        6, 61
      );

      // Projecting limestone cornice.

      block(
        stone,
        0, -3.5, 46, d - 3.5,
        60, 64, 2
      );

      // Rear stained glass.

      for (const x of [-26, 0, 26]) {
        arch(
          2, x, d,
          16, 44, 7,
          glass
        );
      }

      // Front and rear gables.

      tri(
        wall,
        p(-46, 64, f),
        p(46, 64, f),
        p(0, 95, f)
      );

      tri(
        wall,
        p(46, 64, -d),
        p(-46, 64, -d),
        p(0, 95, -d)
      );

      // Slate roof, eaves and side bays.

      for (const s of [-1, 1]) {
        const z0 =
          s > 0 ? f + 2 : -d - 1;

        const z1 =
          s > 0 ? -d - 1 : f + 2;

        quad(
          roof,
          p(0, 97, z0),
          p(s * 50, 63, z0),
          p(s * 50, 63, z1),
          p(0, 97, z1)
        );

        for (const z of [f + 2, -d - 1]) {
          const l = p(0, 93, z);
          const r = p(s * 50, 59, z);
          const a = p(0, 97, z);
          const e = p(s * 50, 63, z);

          if (s * z > 0) {
            quad(stone, l, r, e, a);
          } else {
            quad(stone, r, l, a, e);
          }
        }

        quad(
          stone,
          p(s * 50, 59, z0),
          p(s * 50, 59, z1),
          p(s * 50, 63, z1),
          p(s * 50, 63, z0)
        );

        // Front windows.

        arch(
          0, s * 31, f,
          16, 44, 7,
          glass
        );

        // Entrance tower pilasters.

        block(
          stone,
          s * 15,
          tower + 16,
          1.4, 2,
          6, 101
        );

        const count = Math.max(
          3,
          Math.round((2 * d - 16) / 26)
        );

        const step =
          (2 * d - 16) / count;

        for (let k = 0; k < count; k++) {
          const z =
            -d + 5 + (k + 0.5) * step;

          arch(
            s > 0 ? 1 : 3,
            -s * z,
            46,
            15, 44,
            Math.min(7, step * 0.29),
            glass
          );

          if (k) {
            block(
              stone,
              s * 46,
              z - step / 2,
              2, 1.35,
              6, 60
            );
          }
        }
      }

      // Entrance tower.

      block(
        wall,
        0, tower,
        17, 17,
        6, 104
      );

      block(
        stone,
        0, tower,
        17, 17,
        101, 106, 2
      );

      // Belfry.

      block(
        wall,
        0, tower,
        14, 14,
        106, 136
      );

      block(
        stone,
        0, tower,
        14, 14,
        135, 139, 2
      );

      // Entrance steps.

      for (let i = 0; i < 3; i++) {
        block(
          stone,
          0,
          d - 2 - i,
          16 - i,
          4,
          2 * i,
          2 * i + 2
        );
      }

      // Arched double doors.

      arch(
        0, 0, d,
        6, 31, 10,
        0x633925,
        true
      );

      // Stained-glass rose window.

      function rose(r, j, z) {
        const a = j * Math.PI / 8;

        return p(
          r * Math.cos(a),
          73 + r * Math.sin(a),
          d + z
        );
      }

      for (let j = 0; j < 16; j++) {
        quad(
          stone,
          rose(10, j, 1),
          rose(12, j, 0.4),
          rose(12, j + 1, 0.4),
          rose(10, j + 1, 1)
        );

        tri(
          ink,
          rose(0, 0, 0.75),
          rose(10, j, 0.75),
          rose(10, j + 1, 0.75)
        );

        tri(
          -0xffc45b,
          rose(0, 0, 1),
          rose(2, j, 1),
          rose(2, j + 1, 1)
        );

        if (j % 2 === 0) {
          const col =
            j % 4 ? -0x639bba : -0xc96354;

          quad(
            col,
            rose(3, j + 1, 1),
            rose(7, j + 0.15, 1),
            rose(9.6, j + 1, 1),
            rose(7, j + 1.85, 1)
          );
        }
      }

      // Louvered openings on all four
      // sides of the bell tower.

      for (let i = 0; i < 4; i++) {
        arch(
          i,
          [0, -tower, 0, tower][i],
          14 + [tower, 0, -tower, 0][i],
          110, 124, 6,
          ink
        );
      }

      const cap84 = Math.floor((b.seed >>> 0) / 3) % 3;
      if (cap84 === 0) {
      // Octagonal copper steeple.

      function oct(r, h, j) {
        const a =
          (j + 0.5) * Math.PI / 4;

        return p(
          r * Math.cos(a),
          h,
          tower - r * Math.sin(a)
        );
      }

      const tip = [209, 222, 200][v];

      const sections = [
        [17, 139, 12, 148],
        [12, 148, 2, tip - 6],
        [2, tip - 6, 1, tip]
      ];

      for (const [r, y, w, h] of sections) {
        for (let j = 0; j < 8; j++) {
          quad(
            y === tip - 6 ? gold : metal,
            oct(r, y, j),
            oct(r, y, j + 1),
            oct(w, h, j + 1),
            oct(w, h, j)
          );
        }
      }

      // Gold cross.

      block(
        gold,
        0, tower,
        1.25, 1.25,
        tip - 1,
        tip + 16
      );

      block(
        gold,
        0, tower,
        5.5, 1,
        tip + 9,
        tip + 11
      );
      } else if (cap84 === 1) {
        // Copper dome.
        const profile84 = [[13.5, 139], [13.5, 142], [12.5, 147], [9.5, 151], [5, 154]];
        const rings84 = profile84.map(([r, y]) => Array.from({ length: 12 }, (_, j) => {
          const a = (j + 0.5) * Math.PI / 6;
          return p(r * Math.cos(a), y, tower - r * Math.sin(a));
        }));
        const top84 = p(0, 155, tower);
        for (let j = 0; j < 12; j++) {
          const k = (j + 1) % 12;
          let lo = rings84[0];
          for (let i = 1; i < rings84.length; i++) {
            const hi = rings84[i];
            quad(metal, lo[j], lo[k], hi[k], hi[j]);
            lo = hi;
          }
          tri(metal, lo[j], lo[k], top84);
        }
      } else {
        // Flat roof with a stone parapet.
        block(roof, 0, tower, 11.5, 11.5, 139, 139.5);
        for (const side of [-1, 1]) {
          block(stone, 0, tower + side * 12.5, 13.5, 1, 139, 145);
          block(stone, side * 12.5, tower, 1, 11.5, 139, 145);
        }
      }
    }
  );
}

function addBuilding(get, b, props, near) {
  if (b.kind === 'civic' && b.museum84 === true) return;
  if (b.kind === 'church') { church84(b, props); return; }
  try { if (b.kind !== 'dome' && b.kind !== 'pavilion' && addHouse(b, props, near)) return; } catch (e) { console.error('house ' + e.message); }
  const { st, h, K } = bHeight(b); const pad = b.kind === 'shotgun' || b.kind === 'ranch' ? 3 : b.kind === 'mansion' ? 4 : 1; // Dylan 2026-12-29: widened footprints (was 4/5/2) — bulkier read vs peds/cars, height unchanged
  const x0 = b.x * T + pad, z0 = b.y * T + pad, x1 = (b.x + b.w) * T - pad, z1 = (b.y + b.h) * T - pad;
  // Astra: Pelican Dome — sweeping white roof, lit concourse/apron/perimeter, entrance piers, PELICAN DOME marquees. Collision/footprint (b.r, b.cx, b.cy) untouched.
  if (b.kind === 'dome') {
    bake84(props, b.cx, b.cy, 0, ({ quad, P, band, face, sign }) => {
      const r = b.r, top = 2 * r * .385, n = 64;
      const roofY = (a, y) => y <= 87 ? y : top - (top - 87) * (a / .925) ** 2;
      const rows = [
        [.965, 0],
        [.965, 16, 0x173447],
        [1, 18, -0xffbc62],
        [.977, 34, 0xada294],
        [.942, 36, 0x776c68],
        [.874, 55, [0xd1c7b3, 0xbfb7a9]],
        [.873, 59, 0x172e40],
        [.925, 85, [0xa89886, 0xb7a995]],
        [.925, 87, -0xffcf86],
        [.81, 96, 0xe1dcd1],
        [.62, 106, 0xefece1],
        [.34, top - 4, 0xfff9e8],
        [0, top, 0xfffdf0]
      ];
      for (let j = 1; j < rows.length; j++) { const [a, y] = rows[j - 1], [A, Y, c] = rows[j]; band(n, a * r, roofY(a, y), A * r, roofY(A, Y), c); }
      for (let i = 0; i < n; i++) {
        const a = i * TAU / n, u = a + .014, v = a + TAU / n - .014, d = .966 * r;
        quad(i % 3 ? -0xffbf68 : -0xf18b43, P(u, d, 7), P(v, d, 7), P(v, d, 14), P(u, d, 14));
        const f = face(a);
        f(0xd4c7b1, -1.9, 1.9, 0, 16, .968 * r);
        if (i % 4 === 0) { f(0x12254a, -11, 11, 0, 16, .97 * r); for (let j = -2; j < 2; j++) f(-0xffbf68, j * 5 + .5, j * 5 + 4.5, 1, 13, .972 * r); }
      }
      for (const a of [0, PI]) sign(a, 'PELICAN DOME', 66, .929 * r, 2.5);
    });
    return;
  }
  cA.set(b.c1); if (b.kind === 'shack') cA.set(b.c1).lerp(cC.set(0x9a8a70), .4);
  if (b.kind === 'pavilion') {
    const r = Math.min(x1 - x0, z1 - z0) / 2;
    bake84(props, (x0 + x1) / 2, (z0 + z1) / 2, b.expoYaw || 0, ({ tri, quad, P, band, face, sign }) => {
      const k = b.expoRoof | 0, tower = b.expoTower | 0;
      const paint = [0xe95540, 0x129787, 0x327dc0, 0x884f95][k];
      const accent = hexInt(b.c1), cream = 0xffefc9, gold = 0xffb634;
      const phase = -PI / 8, d = r * Math.cos(PI / 8);
      function ring(a, y, A, Y, color) { band(8, a, y, A, Y, color, phase); }
      ring(r, 0, r, 18, 0x15364b); ring(r, 18, r, 22, paint);
      for (let j = 0; j < 8; j++) {
        const a = j * PI / 4, f = face(a);
        f(j % 2 ? -0xffbc67 : -0xe9894a, -.29 * r, .29 * r, 3, 14, d + .1);
        f(cream, -.37 * r, -.30 * r, 0, 18, d + .1);
        f(-0xffdc89, -.33 * r, .33 * r, 16, 17.3, d + .16);
        if (j % 2 === 1) { f(accent, -3, 3, 9, 23, d + .25); tri(gold, P(a - .105, d + .5, 10), P(a, d + .5, 6), P(a + .105, d + .5, 10)); }
      }
      let peak;
      if (k === 0) { ring(r, 22, .44 * r, 28, [paint, cream]); ring(.44 * r, 28, 0, 46, [paint, cream]); peak = 46; }
      else if (k === 1) {
        for (let j = 0; j < 8; j++) { const a = phase + j * PI / 4, A = a + PI / 4; const l = P(a, r, j % 2 ? 24 : 40), m = P(A, r, j % 2 ? 40 : 24);
          quad(paint, P(a, r, 22), P(A, r, 22), m, l); tri(j % 2 ? cream : paint, l, m, [0, 32, 0]); }
        peak = 32;
      } else if (k === 2) { ring(r, 22, .64 * r, 28, [cream, paint]); ring(.64 * r, 28, .64 * r, 34, 0x193d51); ring(.64 * r, 34, 0, 43, [gold, paint]); peak = 43; }
      else { ring(r, 22, .77 * r, 25, gold); ring(.77 * r, 25, .63 * r, 36, [paint, accent]); ring(.63 * r, 36, 0, 41, [cream, paint]); peak = 41; }
      if (tower) {
        const y = peak + 38 - 4 * tower;
        band(6, 4, peak - 7, 2.5, y, 0x17475b); band(6, 2.5, y, 9, y + 7, [paint, gold]); band(6, 9, y + 7, 9, y + 10, -0xffcf77); band(6, 9, y + 10, 0, y + 20, [cream, paint]);
        peak = y + 19;
        if (tower === 1) sign(0, G.era93 && G.era93() ? 'CONVENTION CTR' : 'FAIR 84', 18, d + .55, .65);
      }
      const f = face(0);
      f(cream, -.55, .55, peak - 2, peak + 16, 0);
      quad(tower ? 0xf45847 : gold, [0, peak + 9, 0], [8, peak + 8, 2], [8, peak + 15, 2], [0, peak + 16, 0]);
      tri(accent, [8, peak + 8, 2], [16, peak + 12, 0], [8, peak + 15, 2]);
    });
    if (b.expoPlaza && !(G.era93 && G.era93())) {
      // By Stage Two (1993) this plaza is the Convention Center's grounds, not the Fair's old
      // wheel hub, so skip the baked wheel-base ring on the new map only.
      const expoWheel84 = G.W.decor.find(d => d.k === 'wheel');
      if (expoWheel84) bake84(props, expoWheel84.x, expoWheel84.y, 0, ({ band }) => {
        const R = .96 * T;
        band(16, R, .14, .84 * R, .14, 0xe4ad49);
        band(16, .84 * R, .14, 0, .14, [0x1a827f, 0xf5dfac]);
      });
    }
    return;
  }
  let wk = b.kind; if (wk === 'tower') { const hc = (Math.imul(Math.floor((x0 + x1) / 2 / CS), 73856093) ^ Math.imul(Math.floor((z0 + z1) / 2 / CS), 19349663)) >>> 0; wk = hc % 20 < 7 ? 'tower' : hc % 20 < 15 ? 'tower2' : 'tower3'; }   // one tower style per chunk: no extra draw calls
  wallsBox(get, wk, x0, z0, x1, z1, 0, h, st, cA, true);
  // roof
  cB.set(b.kind === 'tower' || b.kind === 'civic' || b.kind === 'store' || b.kind === 'townhouse' || b.kind === 'roadhouse' ? 0x8a8780 : b.c2).lerp(cC.set(0xffffff), .25); const R = get('roof|' + K.roof);
  const wx = x1 - x0, wz = z1 - z0;
  if (K.pitch && !(b.kind === 'shed' && Math.min(wx, wz) > 100)) { const p = K.pitch * STOREY / 30 + Math.min(wx, wz) * .12 + (b.kind === 'mansion' ? 3.5 * Math.sin((b.seed || 0) * 127.1) : 0), o = 3; const X0 = x0 - o, X1 = x1 + o, Z0 = z0 - o, Z1 = z1 + o;
    if (b.kind === 'mansion' && (Math.imul((b.seed || 0) * 65537, 0x9e3779b1) >>> 16) % 100 < 35 ? 0 : K.hip) { const k = Math.min(wx, wz) / 2 - 2, a = [X0, h, Z0], bb = [X1, h, Z0], c = [X1, h, Z1], d = [X0, h, Z1], long = wx >= wz, r1 = long ? [X0 + k, h + p, (Z0 + Z1) / 2] : [(X0 + X1) / 2, h + p, Z0 + k], r2 = long ? [X1 - k, h + p, (Z0 + Z1) / 2] : [(X0 + X1) / 2, h + p, Z1 - k];
      if (long) { pushTri(R, d, c, r2, cB); pushTri(R, d, r2, r1, cB); pushTri(R, bb, a, r1, cB); pushTri(R, bb, r1, r2, cB); pushTri(R, a, d, r1, cB); pushTri(R, c, bb, r2, cB); }
      else { pushTri(R, a, d, r2, cB); pushTri(R, a, r2, r1, cB); pushTri(R, c, bb, r1, cB); pushTri(R, c, r1, r2, cB); pushTri(R, bb, a, r1, cB); pushTri(R, d, c, r2, cB); } }
    else { const long = wx >= wz; // ridge along the long axis
      if (long) { const zm = (Z0 + Z1) / 2; pushTri(R, [X0, h, Z1], [X1, h, Z1], [X1, h + p, zm], cB); pushTri(R, [X0, h, Z1], [X1, h + p, zm], [X0, h + p, zm], cB); pushTri(R, [X1, h, Z0], [X0, h, Z0], [X0, h + p, zm], cB); pushTri(R, [X1, h, Z0], [X0, h + p, zm], [X1, h + p, zm], cB); const G0 = get('all|plain'); pushTri(G0, [x0, h, z0], [x0, h, z1], [x0, h + p, zm], cA); pushTri(G0, [x1, h, z1], [x1, h, z0], [x1, h + p, zm], cA); }
      else { const xm = (X0 + X1) / 2; pushTri(R, [X1, h, Z1], [X1, h, Z0], [xm, h + p, Z0], cB); pushTri(R, [X1, h, Z1], [xm, h + p, Z0], [xm, h + p, Z1], cB); pushTri(R, [X0, h, Z0], [X0, h, Z1], [xm, h + p, Z1], cB); pushTri(R, [X0, h, Z0], [xm, h + p, Z1], [xm, h + p, Z0], cB); const G0 = get('all|plain'); pushTri(G0, [x1, h, z0], [x0, h, z0], [xm, h + p, z0], cA); pushTri(G0, [x0, h, z1], [x1, h, z1], [xm, h + p, z1], cA); } } }
  else { pushQuad(R, [x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], 0, 1, 0, cB, x0 / 64, z1 / 64, x1 / 64, z0 / 64);
    if (b.kind === 'tower') { try { towerExtras(get, Object.assign({}, b, { side: b.side || 'S', fk: wk }), x0, z0, x1, z1, h, st, cA.clone(), cB.clone()); } catch (e) { console.error('tower ' + e.message); } }
    else { const pl = get('all|plain'), o = b.kind === 'shed' || b.kind === 'shack' ? .5 : 1.2, yb = h - 1.5, yt = h + 2; // projecting cornice / parapet cap
      cC.set(b.c1).lerp(COL.set(0xffffff), .16); const cD = COL.set(b.c1).multiplyScalar(.55).clone();
      const X0 = x0 - o, X1 = x1 + o, Z0 = z0 - o, Z1 = z1 + o;
      for (const f of [[X0, Z1, X1, Z1, 0, 0, 1], [X1, Z1, X1, Z0, 1, 0, 0], [X1, Z0, X0, Z0, 0, 0, -1], [X0, Z0, X0, Z1, -1, 0, 0]]) pushQuad(pl, [f[0], yb, f[1]], [f[2], yb, f[3]], [f[2], yt, f[3]], [f[0], yt, f[1]], f[4], f[5], f[6], cC, 0, 0, 1, 1);
      pushQuad(pl, [X0, yb, Z0], [X1, yb, Z0], [X1, yb, Z1], [X0, yb, Z1], 0, -1, 0, cD, 0, 0, 1, 1);
      { const O = [[X0, Z1], [X1, Z1], [X1, Z0], [X0, Z0]], I = [[x0 + 1.2, z1 - 1.2], [x1 - 1.2, z1 - 1.2], [x1 - 1.2, z0 + 1.2], [x0 + 1.2, z0 + 1.2]]; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; pushQuad(pl, [O[k][0], yt, O[k][1]], [O[k2][0], yt, O[k2][1]], [I[k2][0], yt, I[k2][1]], [I[k][0], yt, I[k][1]], 0, 1, 0, cC, 0, 0, 1, 1); } }
      for (const f of [[x0 + 1.2, z1 - 1.2, x1 - 1.2, z1 - 1.2, 0, 0, -1], [x1 - 1.2, z1 - 1.2, x1 - 1.2, z0 + 1.2, -1, 0, 0], [x1 - 1.2, z0 + 1.2, x0 + 1.2, z0 + 1.2, 0, 0, 1], [x0 + 1.2, z0 + 1.2, x0 + 1.2, z1 - 1.2, 1, 0, 0]]) pushQuad(pl, [f[2], h, f[3]], [f[0], h, f[1]], [f[0], yt, f[1]], [f[2], yt, f[3]], f[4], f[5], f[6], cD, 0, 0, 1, 1);
      if (b.kind === 'store' && b.side && !b.sign && !b.lm) { // striped awning over the shop front
        const dep = 7, ya = STOREY - 1, yl = STOREY - 5.5, along = b.side === 'N' || b.side === 'S', len = along ? x1 - x0 : z1 - z0, n = Math.max(2, Math.round(len / 4.5)), c1 = new THREE.Color(b.c2 || '#b33').lerp(COL.set(0x8a1f1f), ((b.seed >>> 5) % 3) / 3), c2 = new THREE.Color(0xefe6cf), sg = b.side === 'N' || b.side === 'W' ? -1 : 1;
        for (let i = 0; i < n; i++) { const a0 = i / n, a1 = (i + 1) / n, cc = i % 2 ? c2 : c1; let P0, P1, Q0, Q1, V0, V1;
          if (along) { const zz = sg < 0 ? z0 : z1; P0 = [x0 + len * a0, ya, zz]; P1 = [x0 + len * a1, ya, zz]; Q0 = [x0 + len * a0, yl, zz + sg * dep]; Q1 = [x0 + len * a1, yl, zz + sg * dep]; }
          else { const xx = sg < 0 ? x0 : x1; P0 = [xx, ya, z0 + len * a0]; P1 = [xx, ya, z0 + len * a1]; Q0 = [xx + sg * dep, yl, z0 + len * a0]; Q1 = [xx + sg * dep, yl, z0 + len * a1]; }
          V0 = [Q0[0], yl - 2.2, Q0[2]]; V1 = [Q1[0], yl - 2.2, Q1[2]]; cD.copy(cc).multiplyScalar(.5);
          quadAuto(pl, P0, P1, Q1, Q0, cc, cD); quadAuto(pl, Q0, Q1, V1, V0, cc, cD); } } } }
  // cast-iron gallery over the banquette
  if (b.kind === 'townhouse' || (b.kind === 'mansion')) { const dep = 9, y = STOREY, pl = get('all|plain'); cC.set(b.kind === 'mansion' ? 0xf2efe6 : 0x1c2a22); let gx0 = x0, gx1 = x1, gz0 = z0, gz1 = z1; if (b.side === 'N') { gz1 = z0; gz0 = z0 - dep; } else if (b.side === 'S') { gz0 = z1; gz1 = z1 + dep; } else if (b.side === 'W') { gx1 = x0; gx0 = x0 - dep; } else { gx0 = x1; gx1 = x1 + dep; }
    pushQuad(pl, [gx0, y, gz1], [gx1, y, gz1], [gx1, y, gz0], [gx0, y, gz0], 0, 1, 0, cC, 0, 0, 1, 1); pushQuad(pl, [gx0, y - 1.5, gz0], [gx1, y - 1.5, gz0], [gx1, y - 1.5, gz1], [gx0, y - 1.5, gz1], 0, -1, 0, cC, 0, 0, 1, 1);
    const post = (px, pz) => { const w = b.kind === 'mansion' ? 2.2 : .9; for (const f of [[px - w, pz + w, px + w, pz + w, 0, 0, 1], [px + w, pz + w, px + w, pz - w, 1, 0, 0], [px + w, pz - w, px - w, pz - w, 0, 0, -1], [px - w, pz - w, px - w, pz + w, -1, 0, 0]]) pushQuad(pl, [f[0], 0, f[1]], [f[2], 0, f[3]], [f[2], y + (b.kind === 'mansion' ? STOREY : 9), f[3]], [f[0], y + (b.kind === 'mansion' ? STOREY : 9), f[1]], f[4], f[5], f[6], cC, 0, 0, 1, 1); };
    const along = (b.side === 'N' || b.side === 'S'), len = along ? x1 - x0 : z1 - z0, n = Math.max(2, Math.round(len / 30)); for (let i = 0; i <= n; i++) { const f = i / n; if (along) post(x0 + 1 + (len - 2) * f, b.side === 'N' ? z0 - dep + 1 : z1 + dep - 1); else post(b.side === 'W' ? x0 - dep + 1 : x1 + dep - 1, z0 + 1 + (len - 2) * f); }
    // railing
    const ir = get('iron|x'), cI = COL.set(b.kind === 'mansion' ? 0xf2efe6 : 0x26342c).clone();
    const rl = (ax, az, bx, bz, nx, nz) => { const u = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 12)); pushQuad(ir, [ax, y, az], [bx, y, bz], [bx, y + 9.5, bz], [ax, y + 9.5, az], nx, 0, nz, cI, 0, .45, u, 1); if (b.kind === 'townhouse') pushQuad(ir, [ax, y - 8, az], [bx, y - 8, bz], [bx, y - 1.5, bz], [ax, y - 1.5, az], nx, 0, nz, cI, 0, .12, u, .42); };
    if (b.kind === 'mansion') { if (b.side === 'N') rl(x1, z0 - dep, x0, z0 - dep, 0, -1); else if (b.side === 'S') rl(x0, z1 + dep, x1, z1 + dep, 0, 1); else if (b.side === 'W') rl(x0 - dep, z0, x0 - dep, z1, -1, 0); else rl(x1 + dep, z1, x1 + dep, z0, 1, 0); }
    if (b.kind === 'townhouse') { if (b.side === 'N' || b.side === 'S') { const zz = b.side === 'N' ? z0 - dep : z1 + dep, zw = b.side === 'N' ? z0 : z1; rl(x0, zw, x0, zz, -1, 0); rl(x1, zz, x1, zw, 1, 0); } else { const xx = b.side === 'W' ? x0 - dep : x1 + dep, xw = b.side === 'W' ? x0 : x1; rl(xw, z0, xx, z0, 0, -1); rl(xx, z1, xw, z1, 0, 1); } if (b.side === 'N') rl(x1, z0 - dep, x0, z0 - dep, 0, -1); else if (b.side === 'S') rl(x0, z1 + dep, x1, z1 + dep, 0, 1); else if (b.side === 'W') rl(x0 - dep, z0, x0 - dep, z1, -1, 0); else rl(x1 + dep, z1, x1 + dep, z0, 1, 0); } }
  if (b.kind === 'cathedral') { const g = new THREE.Group(); for (const f of [.18, .5, .82]) { const hh = f === .5 ? 70 : 50; const sp = new THREE.Mesh(new THREE.ConeGeometry(8, hh, 4), new THREE.MeshLambertMaterial({ color: 0x4a5060 })); sp.position.set(x0 + wx * f, h + hh / 2 + 6, z1 - 8); sp.rotation.y = PI / 4; g.add(sp); const tw = new THREE.Mesh(new THREE.BoxGeometry(13, h + 12, 13), new THREE.MeshLambertMaterial({ color: 0xefe6d0 })); tw.position.set(x0 + wx * f, (h + 12) / 2, z1 - 8); g.add(tw); } bake(g, props, null); g.traverse(o => o.geometry && o.geometry.dispose()); }
}
const signQueue = [];
/* shared lettering atlas (GPTLABEL, Astra): every chunk draws its lettering in one painted and one lit mesh */
let labelTex = null, labelMat = null, labelLit = null, labelOff = false;
function labelInit() {
  if (labelTex) return true; if (labelOff || !window.GPTLABEL) return false;
  try { const cv = GPTLABEL.init(2048); labelTex = new THREE.CanvasTexture(cv); labelTex.encoding = THREE.sRGBEncoding; labelTex.anisotropy = 4;
    const mk = lit => new THREE.MeshBasicMaterial({ map: labelTex, alphaTest: .5, fog: true, toneMapped: !lit, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); labelMat = mk(0); labelLit = mk(1);
    for (const st of W.ST || []) GPTLABEL.get(st.n, 'street'); GPTLABEL.get('CRESCENT CAB', 'cab'); GPTLABEL.get('N.C.P.D.', 'police'); GPTLABEL.dirty = true; }
  catch (e) { labelOff = true; labelTex = null; console.error('labels ' + e.message); }
  return !!labelTex;
}
function labelQuad(LB, text, style, bl, br, tr, tl, seed) { // corners as the reader sees them; the cell keeps its aspect inside the quad
  let r = null; try { r = GPTLABEL.get(String(text), style, seed); } catch (e) { r = null; } if (!r) return false;
  const B = r.lit ? LB.lit : LB.day, ux = br[0] - bl[0], uy = br[1] - bl[1], uz = br[2] - bl[2], vx = tl[0] - bl[0], vy = tl[1] - bl[1], vz = tl[2] - bl[2], wl = Math.hypot(ux, uy, uz) || 1, hl = Math.hypot(vx, vy, vz) || 1, asp = r.w / r.h;
  let ku = .5, kv = .5; if (wl / hl > asp) ku = hl * asp / wl / 2; else kv = wl / asp / hl / 2;
  const cx = bl[0] + (ux + vx) / 2, cy = bl[1] + (uy + vy) / 2, cz = bl[2] + (uz + vz) / 2; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
  const a = [cx - ux * ku - vx * kv, cy - uy * ku - vy * kv, cz - uz * ku - vz * kv], b = [cx + ux * ku - vx * kv, cy + uy * ku - vy * kv, cz + uz * ku - vz * kv], c = [cx + ux * ku + vx * kv, cy + uy * ku + vy * kv, cz + uz * ku + vz * kv], d = [cx - ux * ku + vx * kv, cy - uy * ku + vy * kv, cz - uz * ku + vz * kv];
  B.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) { B.n.push(nx, ny, nz); B.c.push(1, 1, 1); } B.uv.push(r.u0, r.v0, r.u1, r.v0, r.u1, r.v1, r.u0, r.v0, r.u1, r.v1, r.u0, r.v1); return true;
}
function addLabelSign(LB, b) { // a building's own name: neon for landmarks and the quarter's bars, a painted fascia board elsewhere
  if (!b.sign) return true; const big = !!b.lm, pad = 2, x0 = b.x * T + pad, z0 = b.y * T + pad, x1 = (b.x + b.w) * T - pad, z1 = (b.y + b.h) * T - pad, th = b.kind === 'townhouse', cor = !big && cornerSide(b);
  const neon = big || (th && W.districtAt((x0 + x1) / 2, (z0 + z1) / 2) === 1), hh = th ? STOREY + (big ? 9 : 5) : Math.min(bHeight(b).h, STOREY) + (big ? 6 : cor ? 7.5 : -5);
  const face = ((b.side === 'N' || b.side === 'S') ? (x1 - x0) : (z1 - z0)) * .92, h = big ? 17.5 : neon ? 11 : 9, w = Math.min(face, h * (neon ? 4 : 5.33)) / 2, o = (th ? 9.9 : cor ? 2.6 : 1.2), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = hh - h / 2, y1 = hh + h / 2; let bl, br;
  if (b.side === 'N') { bl = [cx + w, y0, z0 - o]; br = [cx - w, y0, z0 - o]; } else if (b.side === 'S') { bl = [cx - w, y0, z1 + o]; br = [cx + w, y0, z1 + o]; } else if (b.side === 'W') { bl = [x0 - o, y0, cz - w]; br = [x0 - o, y0, cz + w]; } else { bl = [x1 + o, y0, cz + w]; br = [x1 + o, y0, cz - w]; }
  return labelQuad(LB, b.sign, neon ? 'neon' : 'shop', bl, br, [br[0], y1, br[2]], [bl[0], y1, bl[2]], b.seed >>> 0);
}
function momPlate84(text) {
  if (momPlate84.last && momPlate84.last.text === text) return momPlate84.last;
  const a = document.createElement("canvas");
  a.width = 512;
  a.height = 256;
  const c = a.getContext("2d");
  if (!c) return null;
  c.scale(1, 4 / 3);
  const brass = "#e3ba70";
  c.fillStyle = "#0c3028";
  c.fillRect(0, 0, 512, 192);
  c.strokeStyle = brass;
  c.lineWidth = 5;
  c.strokeRect(7, 7, 498, 178);
  c.lineWidth = 2;
  c.strokeRect(16, 16, 480, 160);
  c.textAlign = "center";
  c.fillStyle = brass;
  c.fillRect(54, 59, 126, 4);
  c.fillRect(332, 59, 126, 4);
  c.font = "bold 66px Georgia, serif";
  c.fillText("418", 256, 82, 132);
  c.fillStyle = "#fff2d5";
  c.fillText(text, 256, 151, 444);
  const tex = new THREE.CanvasTexture(a);
  if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  else if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
  return momPlate84.last = {text, tex, w:14, h:5.25};
}

const SIGN93 = { cab: 'CRESCENT CAB CO. (CLOSED)', clotilde: "CLOTILDE'S (SPACE FOR LEASE)", bar: 'THE HALF SHELL — UNDER NEW MGMT' };
function addSign(grp, b) {
  if (!b.sign) return; const big = !!b.lm, mom = b.momHouse84 === true; let s;
  let signText = b.sign;
  if (!mom && G.era93 && G.era93()) {
    if (b.lm && SIGN93[b.lm]) signText = SIGN93[b.lm];
    else { const t93 = window.FLAVOR && FLAVOR.O93 && FLAVOR.O93.signsText; if (t93 && t93[signText]) signText = t93[signText]; }
  }
  if (mom) {
    try { s = momPlate84(b.sign); }
    catch (e) { console.warn("418 plaque", e); }
  }
  if (!s && window.G3T) {
    try { s = G3T.sign(signText, { big }); } catch (e) { return; }
  }
  if (!s) return;
  const pad = 2, x0 = b.x * T + pad, z0 = b.y * T + pad, x1 = (b.x + b.w) * T - pad, z1 = (b.y + b.h) * T - pad, hh = b.kind === 'townhouse' ? STOREY + (big ? 9 : 5) : Math.min(bHeight(b).h, STOREY) + (big ? 6 : cornerSide(b) ? 7.5 : -5), sc = big ? 1.25 : 1;
  const face = ((b.side === 'N' || b.side === 'S') ? (x1 - x0) : (z1 - z0)) * .92, fit = Math.min(1, face / (s.w * sc)); const th = b.kind === 'townhouse', cor = !big && cornerSide(b); const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w * sc * fit, s.h * sc * fit), new THREE.MeshBasicMaterial({ map: s.tex, transparent: true, fog: true, toneMapped: !big })); const o = (th ? 9.9 : cor ? 2.6 : 1.2); 
  if (b.side === 'N') { m.position.set((x0 + x1) / 2, hh, z0 - o); m.rotation.y = PI; } else if (b.side === 'S') m.position.set((x0 + x1) / 2, hh, z1 + o); else if (b.side === 'W') { m.position.set(x0 - o, hh, (z0 + z1) / 2); m.rotation.y = -PI / 2; } else { m.position.set(x1 + o, hh, (z0 + z1) / 2); m.rotation.y = PI / 2; }
  if (mom) {
    m.name = "momHouse84";
    m.material.toneMapped = false;
    m.position.set((x0 + x1) / 2, STOREY - 5, z1 + 1.2);
  }
  m.userData.sign = big; if (big && FX.signNew > 1) m.material.color.setScalar(FX.signNew); grp.add(m); (grp.userData.signs || (grp.userData.signs = [])).push(m);
}
/* rounded curb returns at intersections: repainted corner tiles and curved kerbs (Astra) */
/*GC0*/
function groundCorners(ctx, px, env) {
  const {x0, z0, size, T, R} = env;
  ctx.save();
  ctx.setTransform(px, 0, 0, px, -x0 * px, -z0 * px);
  try {
    const corners = cornerKerbs({
      T, R, tileAt: (i, j) => env.tileAt(i, j),
      i0: Math.floor(x0 / T), j0: Math.floor(z0 / T),
      i1: Math.ceil((x0 + size) / T) - 1,
      j1: Math.ceil((z0 + size) / T) - 1
    });
    const cache = new Map(), q = Math.PI / 2;

    function paths(r) {
      // Local +x,+z quadrant. Both fills stop exactly at the tile edges.
      function cut(d) {
        const p = new Path2D(), a = Math.acos(r / d);
        p.moveTo(r, r);
        p.arc(0, 0, d, a, q - a);
        p.closePath();
        return p;
      }

      function strip(p, lo, hi, a, b) {
        p.moveTo(hi * Math.cos(a), hi * Math.sin(a));
        p.arc(0, 0, hi, a, b);
        p.arc(0, 0, lo, b, a, true);
        p.closePath();
      }

      const band = new Path2D(), joints = new Path2D(), ramp = new Path2D();
      const scuffs = new Path2D(), polish = new Path2D();

      strip(band, r - 2.6, r, 0, q);

      const n = Math.round(q * (r - 1.3) / 6);
      for (let k = 1; k < n; k++) {
        const a = q * k / n, w = 0.33 / (r - 1.3);
        strip(joints, r - 2.6, r, a - w, a + w);
      }

      const m = q / 2;
      ramp.arc(0, 0, r, m - 3.6/r, m + 3.6/r);
      ramp.arc(0, 0, r - 5.8, m + 2/r, m - 2/r, true);
      ramp.closePath();

      strip(scuffs, 1.105*r, 1.135*r, 0.535, 0.69);
      strip(scuffs, 1.25*r, 1.28*r, 0.745, 0.875);

      polish.arc(0, 0, 1.19*r, 0.61, q - 0.61);
      polish.quadraticCurveTo(0.76*r, 0.76*r,
        1.19*r * Math.cos(0.61), 1.19*r * Math.sin(0.61));
      polish.closePath();

      return {gutter: cut(r), road: cut(r + 1), scuffs, polish, band, joints, ramp};
    }

    function paint(p, color) {
      ctx.fillStyle = color;
      ctx.fill(p);
    }

    for (const [i, j, sx, sz, r] of corners) {
      if (!cache.has(r)) cache.set(r, paths(r));
      const p = cache.get(r);
      const ox = (i + (sx > 0 ? 1 : 0))*T - sx*r;
      const oz = (j + (sz > 0 ? 1 : 0))*T - sz*r;

      ctx.setTransform(sx*px, 0, 0, sz*px, (ox-x0)*px, (oz-z0)*px);

      paint(p.gutter, '#191f29');
      paint(p.road, '#2b2f38');
      paint(p.scuffs, 'rgba(13,23,35,0.42)');
      paint(p.polish, 'rgba(158,168,173,0.17)');
      paint(p.band, '#c4beb0');
      paint(p.joints, 'rgba(44,42,41,0.72)');

      const d = env.districtAt((i + 0.5)*T, (j + 0.5)*T);
      if (d === 1 || d === 2) paint(p.ramp, '#e1d6bb');
    }
  } finally {
    ctx.restore();
  }
}

function cornerKerbs(env) {
  const {T, R, i0, j0, i1, j1} = env;
  const out = [], n = env.low ? 3 : 5, step = Math.PI / (2*n);
  const rise = 1.45, run = 2.4 * Math.cos(step/2);
  const len = Math.hypot(rise, run);

  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const t = env.tileAt(i, j);
    if (t !== 2 && t !== 5) continue;

    // Bit 0 selects east, bit 1 selects south. XOR flips one side.
    let mask = 0;
    for (let k = 0; k < 4; k++) {
      const x = i + (k & 1 ? 1 : -1), z = j + (k & 2 ? 1 : -1);
      if (env.tileAt(x,j) === 1 && env.tileAt(i,z) === 1 &&
          env.tileAt(x,z) === 1) mask |= 1 << k;
    }

    for (let k = 0; k < 4; k++) {
      if (!(mask & (1 << k))) continue;

      const sx = k & 1 ? 1 : -1, sz = k & 2 ? 1 : -1;
      const shared = mask & ((1 << (k ^ 1)) | (1 << (k ^ 2)));
      const r = Math.min(R, shared ? Math.min(15, T/2 - 1) : T);

      out.push([i, j, sx, sz, r]);
      if (!env.quad) continue;

      const ox = (i + (sx > 0 ? 1 : 0))*T - sx*r;
      const oz = (j + (sz > 0 ? 1 : 0))*T - sz*r;

      let foot, lip, toe;
      for (let h = 0; h <= n; h++) {
        const s = sx === sz ? h : n - h;
        const x = s === n ? 0 : sx * Math.cos(s*step);
        const z = s === 0 ? 0 : sz * Math.sin(s*step);

        const f = [ox + r*x, 0, oz + r*z];
        const l = [f[0], 1.5, f[2]];
        const b = [ox + (r-2.4)*x, 0.05, oz + (r-2.4)*z];

        if (h) {
          const a = (s - 0.5*sx*sz)*step;
          const nx = sx*Math.cos(a), nz = sz*Math.sin(a);

          env.quad(foot, lip, l, f, nx, 0, nz, false);
          env.quad(lip, toe, b, l, -nx*rise/len, run/len, -nz*rise/len, true);
        }

        foot = f;
        lip = l;
        toe = b;
      }
    }
  }
  return out;
}
/*GC1*/
/* distant skyline silhouettes (one draw call) and front-yard props for small houses (Astra) */
/*SY0*/
// ============================================================
// PART 1 — DISTANT SKYLINE
// ============================================================

function makeSkyline(data) {
  const p = [], c = [], tint = new THREE.Color();
  const tau = 2 * Math.PI;
  const ink = 0x12254a, violet = 0x5a4b8a;
  const blue = 0x2f7fb8, pale = 0xf3e6c4;

  // Color attribute: RGB plus a constant surface code.
  // 0 solid, 1 windows, 2 stadium, 3 beacon,
  // 4 bridge, 5 expressway, 6 cathedral.
  function tri(a,b,d,col,id=0) {
    if(id===3) tint.setRGB(col[0],col[1],0);
    else tint.setHex(col);

    for(const v of [a,b,d]) {
      p.push(v[0],v[1]*1.15,v[2]);
      c.push(tint.r,tint.g,tint.b,id);
    }
  }

  function quad(a,b,d,e,col,id=0) {
    tri(a,b,d,col,id);
    tri(a,d,e,col,id);
  }

  function rect(x,z,w,d,y) {
    return [
      [x-w/2,y,z-d/2],
      [x+w/2,y,z-d/2],
      [x+w/2,y,z+d/2],
      [x-w/2,y,z+d/2]
    ];
  }

  function box(x,z,w,d,h,col,id=0) {
    const a=rect(x,z,w,d,0);
    const b=rect(x,z,w,d,h);

    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      quad(a[i],a[j],b[j],b[i],col,id);
    }

    quad(...b,col,id===1?0:id);
  }

  // Flat structural member in a vertical plane.
  function bar(H,x,y,X,Y,w,col,id=0) {
    const k=w/(2*Math.hypot(X-x,Y-y));
    const u=(Y-y)*k, v=(x-X)*k;

    quad(
      H(x+u,y+v),
      H(X+u,Y+v),
      H(X-u,Y-v),
      H(x-u,y-v),
      col,id
    );
  }

  // Stadium — 50 triangles.
  {
    const {x,z,r}=data.dome;

    const D=(i,s,y)=>[
      x+r*s*Math.cos(tau*i/10),
      y,
      z+r*s*Math.sin(tau*i/10)
    ];

    for(let i=0;i<10;i++) {
      const j=i+1;
      const a=D(i,1,34), b=D(j,1,34);
      const d=D(j,.64,92), e=D(i,.64,92);

      quad(D(i,1,0),D(j,1,0),b,a,violet,2);
      quad(a,b,d,e,pale);
      tri(e,d,[x,120,z],pale);
    }
  }

  // Cathedral — 22 triangles.
  {
    const {x,z,h}=data.cathedral;

    box(x,z,128,64,h,pale,6);

    for(const i of [-1,0,1]) {
      const X=x+43*i, Z=z+15*i;
      const a=rect(X,Z,i?30:38,32,h);

      for(let j=0;j<4;j++) {
        tri(
          a[j],
          a[(j+1)%4],
          [X,i?140:160,Z],
          0xfff9e5,6
        );
      }
    }
  }

  // World's Fair wheel — 50 triangles.
  {
    const {x,z,r}=data.wheel;

    // Diagonal orientation gives both primary approaches a profile.
    const H=(s,y)=>[x+.8*s,y,z+.6*s];

    const R=(i,t)=>H(
      t*Math.cos(tau*i/16),
      110+t*Math.sin(tau*i/16)
    );

    for(let i=0;i<16;i++) {
      quad(
        R(i,r),
        R(i+1,r),
        R(i+1,r-9),
        R(i,r-9),
        ink
      );
    }

    for(let i=0;i<4;i++) {
      const a=tau*i/8;
      const u=(r-5)*Math.cos(a);
      const v=(r-5)*Math.sin(a);

      bar(H,-u,110-v,u,110+v,4,violet);
    }

    for(const s of [-1,1]) {
      bar(H,0,110,s*49,0,11,ink);

      bar(
        (u,y)=>[x-.6*u,y,z+.8*u],
        0,110,s*31,0,9,ink
      );
    }

    bar(H,-10,110,10,110,20,0xb5432e);
  }

  // River bridge — 56 triangles.
  {
    const {x,z0,z1,deck:y}=data.bridge;
    const H=(z,h)=>[x,h,z];

    const a=z0+.25*(z1-z0);
    const b=z1-.25*(z1-z0);

    bar(H,z0,y-8,z1,y-8,16,ink,4);
    quad(...rect(x,(z0+z1)/2,46,z1-z0,y),violet);

    for(const z of [a,b]) box(x,z,48,26,260,ink);

    const zs=[z0,a,(a+b)/2,b,z1];
    const ys=[y,250,109,250,y];

    for(let i=0;i<4;i++) {
      const l=zs[i], r=zs[i+1];
      const m=(l+r)/2;
      const t=(ys[i]+ys[i+1])/2;

      bar(H,l,ys[i],r,ys[i+1],14,ink);
      bar(H,l,y,m,t,9,violet);
      bar(H,m,t,r,y,9,violet);
      bar(H,m,y,m,t,8,ink);
    }
  }

  // Expressway — 4 triangles.
  // The fragment shader cuts openings between the bents.
  {
    const {x0,x1,z,y}=data.expressway;

    quad(
      [x0,0,z],
      [x1,0,z],
      [x1,y,z],
      [x0,y,z],
      violet,5
    );

    quad(...rect((x0+x1)/2,z,x1-x0,32,y),violet);
  }

  // Downtown — tallest first, preserving the skyline if capped.
  const towers=data.towers.slice().sort((a,b)=>b.h-a.h);

  const count=Math.min(
    towers.length,
    Math.floor((700-p.length/9-8)/10)
  );

  for(let i=0;i<count;i++) {
    const {x,z,w,d,h}=towers[i];

    box(x,z,w,d,h,[violet,ink,blue,0x1f5a45][i%4],1);

    if(i<2) {
      // Store roof half extents in the beacon's color channels.
      bar(
        (s,y)=>[x+s,y,z],
        0,h,0,h+12,10,[w/2,d/2],3
      );

      bar(
        (s,y)=>[x,y,z+s],
        0,h,0,h+12,10,[w/2,d/2],3
      );
    }
  }

  const g=new THREE.BufferGeometry();

  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(p,3)
  );

  g.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(c,4)
  );

  const U={
    uCam:{value:new THREE.Vector2()},
    uHaze:{value:new THREE.Color()},
    uSky:{value:new THREE.Color()},
    uNight:{value:0},
    uNear:{value:865},
    uFar:{value:5200},

    uRoad:{
      value:new THREE.Vector3(
        data.expressway.x0,
        data.expressway.y,
        data.bridge.deck
      )
    }
  };

  const mat=new THREE.ShaderMaterial({
    uniforms:U,
    side:THREE.DoubleSide,
    lights:false,
    fog:false,
    toneMapped:false,
    transparent:false,
    blending:THREE.NoBlending,
    depthTest:true,
    depthWrite:true,

    vertexShader:`
      attribute vec4 color;

      uniform float uNear;
      uniform vec2 uCam;

      varying vec4 vTint;
      varying vec3 vP;

      void main(){
        vP=position;
        vTint=color;

        // Keep the beacon visible above the nearest roof edge.
        if(color.a==3.){
          vec2 r=uCam-vP.xz;
          vec2 t=abs(r)/color.rg;

          vP.xz+=r/max(1.,max(t.x,t.y));
          vTint.rgb=vec3(.08,.12,.20);
        }

        vec4 q=projectionMatrix*modelViewMatrix*vec4(vP,1.);

        // Extend a short perspective frustum for this mesh.
        // Preserve XY projection and relative depth ordering.
        float B=projectionMatrix[3][2];
        float invF=(1.+projectionMatrix[2][2])/B;

        if(invF>1./16000.){
          float pivot=.6*uNear;

          float k=max(
            .025,
            (1.-pivot*invF)/(1.-pivot/16000.)
          );

          q.z=q.w+B*k*(1.-q.w/16000.);
        }

        gl_Position=q;
      }
    `,

    fragmentShader:`
      varying vec4 vTint;
      varying vec3 vP;

      uniform vec2 uCam;
      uniform vec3 uRoad;

      uniform vec3 uHaze;
      uniform vec3 uSky;

      uniform float uNight;
      uniform float uNear;
      uniform float uFar;

      void main(){
        float d=length(vP.xz-uCam);

        if(d<uNear) discard;

        float id=floor(vTint.a+.5);
        float y=vP.y/1.15;

        // Expressway deck and twelve-unit bents.
        if(id==5. && y<uRoad.y-8. &&
           abs(mod(vP.x-uRoad.x+100.,200.)-100.)>6.)
          discard;

        // Compressed poster palette.
        vec3 col=mix(
          vTint.rgb,
          vec3(.29,.235,.47),
          .42
        );

        col=mix(
          col,
          col*.32+vec3(.024,.052,.132),
          uNight
        );

        col=mix(
          col,
          uSky,
          .15*clamp(y/410.,0.,1.)
        );

        // Ivory cathedral, including its spires. Fade toward the sky with distance
        // so the thin spire triangles don't read as stark white slivers against it.
        if(id==6.){
          vec3 ivory=mix(
            vec3(1.,.95,.82),
            vec3(.44,.46,.63),
            uNight
          );
          col=mix(
            ivory,
            uSky,
            clamp((d-uNear)/max(1.,uFar-uNear),0.,1.)
          );
        }

        // Stadium rim.
        if(id==2. && y>23.){
          col=mix(
            vec3(1.,.88,.59),
            vec3(.70,.55,.35),
            uNight
          );
        }

        if(uNight>0.){
          float lit=0.;

          // Stable world-space window grid.
          if(id==1. && y>14.){
            vec2 cell=vec2(
              (vP.x+vP.z)/17.,
              y/19.
            );

            vec2 f=abs(fract(cell)-.5);

            vec3 h=fract(
              floor(cell).xyx*
              vec3(.1031,.1030,.0973)
            );

            h+=dot(h,h.yzx+33.33);

            if(f.x<.19 && f.y<.15 &&
               fract((h.x+h.y)*h.z)<.19)
              lit=.88;
          }

          // Bridge deck lamps.
          if(id==4. &&
             abs(mod(vP.z,44.)-22.)<4. &&
             abs(y-uRoad.z+5.)<3.)
            lit=1.;

          col=mix(
            col,
            vec3(1.,.76,.38),
            lit*uNight
          );

          // Aviation lights.
          if(id==3.){
            col=mix(
              col,
              vec3(1.,.042,.018),
              uNight
            );
          }
        }

        // Dissolve into haze at both ends of the distance band.
        float t=clamp(
          (d-uNear)/(uFar-uNear),
          0.,1.
        );

        float strength=
          (.76-.42*smoothstep(0.,1.,t))*
          smoothstep(0.,145.,d-uNear)*
          (1.-smoothstep(.68,1.,t));

        gl_FragColor=vec4(
          mix(uHaze,col,strength),
          1.
        );

        #include <encodings_fragment>
      }
    `
  });

  const mesh=new THREE.Mesh(g,mat);

  mesh.frustumCulled=false;
  mesh.renderOrder=-900;

  function update(camX,camZ,hazeColor,skyColor,night,fogFar) {
    U.uCam.value.set(camX,camZ);
    U.uHaze.value.set(hazeColor);
    U.uSky.value.set(skyColor);
    U.uNight.value=Math.min(1,Math.max(0,+night));
    U.uNear.value=.92*fogFar;
  }

  return {mesh,update};
}


// ============================================================
// PART 2 — RESIDENTIAL YARDS
// ============================================================

function yardDressing(N,env) {
  const {T=32,buildings}=env;
  const end=N.p.length+9*(env.low?700:1100);

  const dirs={
    N:[0,-1],
    S:[0,1],
    E:[1,0],
    W:[-1,0]
  };

  const white=0xe2dac0;
  const iron=0x17262c;
  const green=0x1f5a45;
  const teal=0x0f3b3a;

  const paint=[
    white,
    0x2f7fb8,
    0xb5432e,
    0xe0a83a,
    0xf29a8e,
    0x5a4b8a
  ];

  const colors=new Map();
  const tau=2*Math.PI;

  const lin=v=>Math.pow((v&255)/255,2.2);

  function tri(a,b,c,k) {
    const x=b[0]-a[0];
    const y=b[1]-a[1];
    const z=b[2]-a[2];

    const X=c[0]-a[0];
    const Y=c[1]-a[1];
    const Z=c[2]-a[2];

    const i=y*Z-z*Y;
    const j=z*X-x*Z;
    const l=x*Y-y*X;
    const s=1/Math.hypot(i,j,l);

    let rgb=colors.get(k);

    if(!rgb) {
      colors.set(k,rgb=[
        lin(k>>16),
        lin(k>>8),
        lin(k)
      ]);
    }

    for(const v of [a,b,c]) {
      N.p.push(...v);
      N.n.push(i*s,j*s,l*s);
      N.c.push(...rgb);
      N.f.push(.08,0);
    }
  }

  function q(a,b,c,d,k) {
    tri(a,b,c,k);
    tri(a,c,d,k);
  }

  function strip(H,x,y,X,Y,w,k) {
    const r=w/(2*Math.hypot(X-x,Y-y));
    const a=(Y-y)*r;
    const b=(x-X)*r;

    q(
      H(x+a,y+b),
      H(X+a,Y+b),
      H(X-a,Y-b),
      H(x-a,y-b),
      k
    );
  }

  for(const b of buildings) {
    if(b.kind!=='shotgun' && b.kind!=='ranch') continue;
    if(end-N.p.length<14*9) break;

    const [ax,az]=dirs[b.side];

    const W=(ax?b.h:b.w)*T/2;
    const L=(ax?b.w:b.h)*T/2;

    if(W<16 || L<8) continue;

    const cx=(b.x+b.w/2)*T;
    const cz=(b.y+b.h/2)*T;

    // t=0 is the street edge. Positive t heads toward the road.
    const P=(u,y,t)=>[
      cx+az*u+ax*(L+t),
      y,
      cz-ax*u+az*(L+t)
    ];

    let seed=(b.seed|0)^
      Math.imul(b.x,73856093)^
      Math.imul(b.y,19349663);

    function rand() {
      seed=(seed+0x9e3779b9)|0;

      let x=Math.imul(
        seed^(seed>>>16),
        0x21f0aaad
      );

      x=Math.imul(
        x^(x>>>15),
        0x735a2d97
      );

      return ((x^(x>>>15))>>>0)/4294967296;
    }

    const side=rand()<.5?1:-1;
    const hue=paint[Math.floor(rand()*paint.length)];
    const leaves=3+Math.floor(rand()*3);

    // --------------------------------------------------------
    // Fence — 38 triangles.
    // Side returns and a short center panel leave both possible
    // stair positions open.
    // --------------------------------------------------------

    function fence() {
      const k=rand()<.5?white:iron;
      const w=k===white?.91:.52;

      function panel(H,r,n) {
        strip(H,-r,4.9,r,4.9,.75,k);
        strip(H,-r,1.8,r,1.8,.62,k);

        for(let i=0;i<=n;i++) {
          const u=r*(2*i/n-1);
          const post=i%2===0;

          strip(
            H,
            u,0,
            u,post?7.4:6.5,
            post?1.04:w,
            k
          );
        }
      }

      for(const s of [-1,1]) {
        panel(
          (u,y)=>P(s*(W-.55),y,-7+s*u),
          6.45,4
        );
      }

      panel(
        (u,y)=>P(u,y,.18),
        Math.min(W/3-.55,.46*W-4.65),
        2
      );
    }

    // --------------------------------------------------------
    // Banana plant — 19, 24 or 29 triangles.
    // Folded paddle leaves with raised light-green midribs.
    // --------------------------------------------------------

    function banana(s) {
      const u=s*(W-2.05);
      const t=-4.6;
      const y=10+rand()*2;

      strip(
        (a,h)=>P(u+a,h,t),
        0,0,0,y,1.65,0x807638
      );

      strip(
        (a,h)=>P(u,h,t+a),
        0,0,0,y,1.55,green
      );

      const start=rand()*tau;

      for(let i=0;i<leaves;i++) {
        const a=start+tau*i/leaves;
        const x=Math.cos(a), z=Math.sin(a);

        const H=(r,h,w)=>P(
          u+3.0*(x*r-z*w)*(s*x>0?.48:1),
          h,
          t+6*(z*r+x*w)
        );

        const h=16+rand()*4;

        const A=H(0,y-1,0);
        const B=H(.54,h,0);
        const C=H(1,h-4-rand()*3,0);
        const D=H(.5,h-1.5,.29);
        const E=H(.5,h-1.5,-.29);

        tri(A,D,B,green);
        tri(B,D,C,green);

        tri(A,B,E,0x39784b);
        tri(B,C,E,0x39784b);

        tri(
          H(.05,y+.1,.04),
          H(.05,y+.1,-.04),
          H(.54,h+.2,0),
          0xa5b461
        );
      }
    }

    // --------------------------------------------------------
    // Bicycle — 46 triangles.
    // Two octagonal tire rings, diamond frame, fork and saddle.
    // --------------------------------------------------------

    function bike(s) {
      const H=(x,y)=>P(
        s*(W-2.5+.17*y),
        y,
        x-5.3
      );

      for(const x of [-3.65,3.65]) {
        const R=(i,r)=>H(
          x+r*Math.cos(tau*i/8),
          2.35+r*Math.sin(tau*i/8)
        );

        for(let i=0;i<8;i++) {
          q(
            R(i,2.35),
            R(i+1,2.35),
            R(i+1,1.84),
            R(i,1.84),
            iron
          );
        }
      }

      const A=[-3.65,2.35];
      const B=[-.5,2.35];
      const C=[-1.5,6.65];
      const D=[2.25,6.5];

      for(const [a,b] of [
        [A,B],
        [A,C],
        [B,C],
        [C,D],
        [B,D],
        [[3.65,2.35],[1.65,8.55]]
      ]) {
        strip(H,...a,...b,.52,hue);
      }

      tri(
        H(-2.8,7),
        H(-1.3,6),
        H(-.4,7),
        iron
      );

      tri(
        H(.5,9),
        H(1.65,8),
        H(2.7,8.8),
        iron
      );
    }

    // --------------------------------------------------------
    // Porch rocker — 20 triangles.
    // --------------------------------------------------------

    function chair(u) {
      const H=(x,y,t)=>P(u+x,7.5+y,t-4.8);

      // Seat.
      q(
        H(-2.6,4,2.4),
        H(2.6,4,2.4),
        H(2.6,4,-2),
        H(-2.6,4,-2),
        hue
      );

      // Reclined back.
      q(
        H(-2.6,4,-2),
        H(2.6,4,-2),
        H(2.6,10,-2.9),
        H(-2.6,10,-2.9),
        hue
      );

      for(const s of [-1,1]) {
        const x=s*2.25;

        for(const t of [-1.8,1.85]) {
          strip(
            (a,h)=>H(a,h,t),
            x,0,x,6.3,.65,hue
          );
        }

        // Armrest.
        q(
          H(x-.45,6.3,2.3),
          H(x+.45,6.3,2.3),
          H(x+.45,6.3,-2.4),
          H(x-.45,6.3,-2.4),
          white
        );

        // Rocker runner.
        q(
          H(x,0,-2.1),
          H(x,0,2.1),
          H(x,.8,3),
          H(x,.8,-3),
          iron
        );
      }
    }

    // --------------------------------------------------------
    // Potted fern — 16 triangles.
    // --------------------------------------------------------

    function fern() {
      const H=(i,y,r)=>P(
        r*Math.cos(i*tau/4),
        y,
        -3.12+r*Math.sin(i*tau/4)
      );

      for(let i=0;i<4;i++) {
        q(
          H(i,7.5,1),
          H(i,10.5,1.55),
          H(i+1,10.5,1.55),
          H(i+1,7.5,1),
          0xb5432e
        );
      }

      q(
        H(3,10.5,1.55),
        H(2,10.5,1.55),
        H(1,10.5,1.55),
        H(0,10.5,1.55),
        teal
      );

      for(let i=0;i<6;i++) {
        const a=i*4/6;

        tri(
          H(0,10.4,0),
          H(a-.32,13.5+i%2,1.6),
          H(a,11.8,3.2),
          i%2?green:0x589456
        );
      }
    }

    // --------------------------------------------------------
    // Mailbox — 14 triangles.
    // --------------------------------------------------------

    function mail(s) {
      const H=(x,y,z)=>P(s*(W-2.1)+x,y,z);

      strip(
        (x,y)=>H(x,y,0),
        0,0,0,8,1.15,iron
      );

      for(const a of [-1,1]) {
        const x=1.42*a;
        const z=1.95*a;

        q(
          H(-x,8,z),
          H(x,8,z),
          H(x,11,z),
          H(-x,11,z),
          a===1?hue:iron
        );

        q(
          H(x,8,z),
          H(x,8,-z),
          H(x,11,-z),
          H(x,11,z),
          iron
        );
      }

      q(
        H(-1.42,11,1.95),
        H(1.42,11,1.95),
        H(1.42,11,-1.95),
        H(-1.42,11,-1.95),
        hue
      );

      strip(
        (x,y)=>H(x,y,.65),
        1,11,1,13.1,.75,0xb5432e
      );
    }

    // --------------------------------------------------------
    // Tapered trash can — 18 triangles.
    // --------------------------------------------------------

    function can(s) {
      const H=(i,y,r)=>P(
        s*(W-2.12)+r*Math.cos(i*tau/6),
        y,
        -.12+r*Math.sin(i*tau/6)
      );

      const k=rand()<.5?teal:0x677a79;

      for(let i=0;i<6;i++) {
        q(
          H(i,0,1.55),
          H(i,6,2),
          H(i+1,6,2),
          H(i+1,0,1.55),
          k
        );

        tri(
          H(i,6,2),
          H(0,6.55,0),
          H(i+1,6,2),
          iron
        );
      }
    }

    // --------------------------------------------------------
    // Seeded arrangements. Reserve a whole prop before drawing.
    // --------------------------------------------------------

    let left=Math.min(
      46,
      Math.floor((end-N.p.length)/9)
    );

    function add(cost,fn,arg) {
      if(cost>left) return false;

      const start84=N.p.length;
      fn(arg);
      if (env.yardProp84 && (fn===can || fn===mail)) {
        const kind = fn===can ? 'bin' : 'mailbox';
        env.yardProp84('yard:'+b.x+','+b.y+':'+arg+':'+kind,kind,N,start84);
      }
      left-=cost;

      return true;
    }

    const pick=Math.floor(rand()*10);

    if(pick<2 && add(38,fence)) continue;
    if(pick===2 && add(46,bike,side)) continue;

    // Wider porches can accommodate a matched pair.
    if(pick===3 && W>=24 && left>=40) {
      add(20,chair,-3.4);
      add(20,chair,3.4);
      continue;
    }

    let used=null;

    if(pick<6 && add(4+5*leaves,banana,side)) {
      used=banana;
    }

    if(pick===6 && add(18,can,side)) {
      used=can;
    }

    if(pick===7 && add(14,mail,side)) {
      used=mail;
    }

    // Center porch position.
    if(!used || rand()<.78) {
      if(rand()<.55 && left>=20 && used!==mail) {
        add(20,chair,0);
      } else {
        add(16,fern);
      }
    }

    // Opposite side boundary.
    if(used===mail) {
      if(rand()<.67) add(18,can,-side);
    } else if(used===can || left<18 || rand()<.56) {
      add(14,mail,-side);
    } else {
      add(18,can,-side);
    }
  }
}
/*SY1*/
/* quarter night: warm spill, lit galleries, lanterns; daylight ground occlusion painted into the chunk canvas (Astra) */
/*QN0*/
const NIGHT_GLOW_SKIP = new Set([2, 17, 21, 18, 23, 26, 25, 9, 19, 20, 16]); // cbd(towers have their own glow), warehouse, dome, fair, cemetery, river, beach, lake/lakeshore, citypark, audubon, swamp/camp
function quarterNight(env) {
  const { T, low, buildings, districtAt, D } = env;
  const dirs = { N:[0,-1], S:[0,1], E:[1,0], W:[-1,0] };
  const pools = [], cards = [], rows = [];
  let left = 420;

  function tri(a,b,c,hex,e) {
    const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2];
    const i=c[0]-a[0], j=c[1]-a[1], k=c[2]-a[2];
    const nx=y*k-z*j, ny=z*i-x*k, nz=x*j-y*i;
    const len=Math.hypot(nx,ny,nz);
    const r=Math.pow((hex>>16)/255,2.2);
    const g=Math.pow(((hex>>8)&255)/255,2.2);
    const blue=Math.pow((hex&255)/255,2.2);
    for (const p of [a,b,c]) {
      D.p.push(p[0],p[1],p[2]);
      D.n.push(nx/len,ny/len,nz/len);
      D.c.push(r,g,blue);
      D.f.push(.08,e);
    }
    left--;
  }

  for (const b of buildings) {
    const gallery=b.kind==='townhouse';
    if (!gallery && b.kind!=='store') continue;
    const cx=(b.x+b.w/2)*T, cz=(b.y+b.h/2)*T;
    // Doorway/window glow originally covered only the Quarter (district 1); extend it to
    // the other residential/mixed districts so lit townhouses and storefronts aren't a
    // Quarter-only effect. Downtown towers already get their own glow via towerDressing,
    // and the remaining excluded zones (fair, warehouse, dome, cemetery, river, lake,
    // beach, swamp, park) are non-residential or already lit by other systems.
    const dz = districtAt(cx,cz);
    if (NIGHT_GLOW_SKIP.has(dz)) continue;

    let seed=Number.isFinite(b.seed)
      ? b.seed : (b.x*73856093 ^ b.y*19349663);
    if (!Number.isInteger(seed)) seed=Math.floor(seed*4294967296);

    function rand() {
      seed=(seed+0x9e3779b9)|0;
      let h=Math.imul(seed^(seed>>>16),0x7feb352d);
      h=Math.imul(h^(h>>>15),0x846ca68b);
      return ((h^(h>>>16))>>>0)/4294967296;
    }

    if (rand()>=.55) continue;

    const [ax,az]=dirs[b.side];
    const W=(ax?b.h:b.w)*T/2-2;
    const L=(ax?b.w:b.h)*T/2-2;

    // d is measured outward from the actual wall.
    function P(u,y,d) {
      return [cx+az*u+ax*(L+d), y, cz-ax*u+az*(L+d)];
    }

    const t=rand();
    const warm=t<.5?0xffb060:0xffd08a;
    const tint=t<.045?0x63daa0:t>.955?0xff6046:warm;
    const power=.96+.35*rand();

    // Concentrated doorway spill, falling away before the road.
    const [x,,z]=P(0,0,7+rand()*2);
    pools.push([
      x,z,Math.min(W,14+rand()*8),17+rand()*4,
      tint,power,ax,az
    ]);
    cards.push([...P(0,13,.55),10,13,warm,.56*power,ax,az]);

    // A quieter secondary window on wider frontages.
    if (!low && W>=25) {
      const u=(rand()<.5?-1:1)*Math.min(W-10,28);
      const [wx,,wz]=P(u,0,6);
      pools.push([wx,wz,12,14,warm,.61*power,ax,az]);
      cards.push([
        ...P(u,gallery?21:14,gallery?9.6:.55),
        11,8,tint,.38*power,ax,az
      ]);
    }

    if (!D) continue;

    function panel(u,w,y0,y1,d0,d1,color,e) {
      const a=P(u-w,y0,d0), b=P(u+w,y0,d0);
      const c=P(u+w,y1,d1), d=P(u-w,y1,d1);
      tri(a,b,c,color,e);
      tri(a,c,d,color,e);
    }

    if (left<(gallery?4:2)) continue;

    // Transom and slightly bevelled gallery lip.
    panel(0,gallery?5:7,19.5,23,.19,.19,tint,1.6);
    if (gallery) {
      panel(0,W-1,27.2,28.55,9.5,9.08,warm,1.6);
      rows.push({P,panel,W});
    }
  }

  // Ten triangles per lantern, including its suspension rod.
  function lamp(row,u) {
    const { P, panel }=row;
    panel(u,.42,25.2,28.5,8.9,8.9,0x102837,0);

    const top=P(u,25.4,8.9);
    const bottom=P(u,19.8,8.9);
    const ring=[
      P(u+1.8,22.3,8.9),
      P(u,22.3,7.1),
      P(u-1.8,22.3,8.9),
      P(u,22.3,10.7)
    ];

    for (let i=0;i<4;i++) {
      const a=ring[i], b=ring[(i+1)%4];
      tri(top,a,b,0xffdf9b,2);
      tri(bottom,b,a,0xffac54,2);
    }
  }

  // Give each gallery a pair before spending on extra lanterns.
  for (let i=0;i<rows.length && left>=20;i++) {
    const row=rows[i], W=row.W;
    const bays=Math.max(1,Math.round(W*2/30));
    const u=bays===1?W*.49:W-W/bays;
    lamp(row,-u);
    lamp(row,u);

    if (!low && bays>=3 && left>=20*(rows.length-i-1)+10)
      lamp(row,bays%2?0:W/bays);
  }

  return { neon:{ r:23, k:.74 }, pools, cards };
}


function groundShade(ctx, px, env) {
  const { x0, z0, size, T, buildings, tileAt }=env;
  let feet='', drops='', galleries='', awnings='';

  for (const b of buildings) {
    const x=b.x*T+2, z=b.y*T+2;
    const r=(b.x+b.w)*T-2, s=(b.y+b.h)*T-2;
    const d=Math.min(26,(b.H||30)*.12)*Math.SQRT1_2;

    if (x>x0+size+13 || z>z0+size+13 ||
        r+Math.max(13,d)<x0 || s+Math.max(13,d)<z0)
      continue;

    // Swept footprint, including the two diagonal corners.
    drops+='M'+x+' '+z+'H'+r+'l'+d+' '+d+
           'V'+(s+d)+'H'+(x+d)+'L'+x+' '+s+'Z';

    // Merge exposed tiles into continuous wall runs.
    function edge(horizontal,i,j,n,fixed,start,end) {
      let a=-1;
      for (let k=0;k<=n;k++) {
        const t=k===n?0:tileAt(
          i+(horizontal?k:0),j+(horizontal?0:k)
        );

        if (t===1 || t===2 || t===4 || t===5) {
          if (a<0) a=k;
        } else if (a>=0) {
          const lo=a===0?start:start-2+a*T;
          const hi=k===n?end:start-2+k*T;
          feet+=horizontal
            ? 'M'+lo+' '+fixed+'H'+hi
            : 'M'+fixed+' '+lo+'V'+hi;
          a=-1;
        }
      }
    }

    edge(true,b.x,b.y-1,b.w,z,x,r);
    edge(true,b.x,b.y+b.h,b.w,s,x,r);
    edge(false,b.x-1,b.y,b.h,x,z,s);
    edge(false,b.x+b.w,b.y,b.h,r,z,s);

    const store=b.kind==='store';
    if (!store && b.kind!=='townhouse' && b.kind!=='mansion')
      continue;

    const h=store?3.5:4.5;
    const line=b.side==='N'||b.side==='S'
      ? 'M'+(x+h)+' '+(b.side==='N'?z-h:s+h)+'H'+(r-h)
      : 'M'+(b.side==='W'?x-h:r+h)+' '+(z+h)+'V'+(s-h);

    if (store) awnings+=line;
    else galleries+=line;
  }

  if (!drops) return;

  ctx.save();
  try {
    ctx.setTransform(px,0,0,px,-x0*px,-z0*px);
    ctx.globalCompositeOperation='multiply';
    ctx.shadowColor='transparent';
    ctx.filter='none';
    ctx.setLineDash([]);
    ctx.lineCap=ctx.lineJoin='round';
    ctx.fillStyle=ctx.strokeStyle='rgba(42,37,80,1)';

    ctx.globalAlpha=.16;
    ctx.fill(new Path2D(drops));

    // Nested translucent strokes approximate a soft gradient.
    // Each width is one draw for the entire chunk.
    function shade(data,widths,alpha) {
      if (!data) return;
      const path=new Path2D(data);
      ctx.globalAlpha=alpha;
      for (const width of widths) {
        ctx.lineWidth=width;
        ctx.stroke(path);
      }
    }

    shade(feet,[19,16,13,10,7,4,2],.05);
    shade(galleries,[15,12,10,8,6,4],.054);
    shade(awnings,[13,10,8,6,4,2],.054);
  } finally {
    ctx.restore();
  }
}
/*QN1*/
/* downtown eye-level layer: lit storefront bays, marquees, awnings, blades, A-frames; skyline storeys (Astra) */
/*TS0*/
function towerStreet(D, N, env) {
  const {T,low,buildings,districtAt,tileAt,label,signs,short}=env;
  const dirs={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};
  const ink=0x102837,teal=0x0f3b3a,pine=0x1f5a45,navy=0x12254a;
  const blue=0x2f7fb8,milk=0xf3e6c4,gold=0xe0a83a,red=0xb5432e;
  const pink=0xf29a8e,plum=0x5a4b8a,brass=0x98632b,stone=0xc2b594;
  const cache=Object.create(null);
  const lin=v=>Math.pow(v/255,2.2);

  function hash(x) {
    x=Math.imul(x^(x>>>16),0x7feb352d);
    x=Math.imul(x^(x>>>15),0x846ca68b);
    return (x^(x>>>16))>>>0;
  }

  function tri(B,a,b,c,col,e=0) {
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
    const i=c[0]-a[0],j=c[1]-a[1],k=c[2]-a[2];
    const nx=y*k-z*j,ny=z*i-x*k,nz=x*j-y*i;
    const r=1/Math.sqrt(nx*nx+ny*ny+nz*nz);
    const rgb=cache[col]||(cache[col]=[
      lin(col>>16&255),lin(col>>8&255),lin(col&255)
    ]);
    B.p.push(...a,...b,...c);
    for(let t=0;t<3;t++) {
      B.n.push(nx*r,ny*r,nz*r);
      B.c.push(...rgb);
      B.f.push(.08,e);
    }
  }

  function quad(B,a,b,c,d,col,e=0) {
    tri(B,a,b,c,col,e);
    tri(B,a,c,d,col,e);
  }

  function face(B,F,l,r,y,h,d,c,e=0) {
    quad(B,F(l,y,d),F(r,y,d),F(r,h,d),F(l,h,d),c,e);
  }

  // Descending depth faces upward. Ascending depth faces downward.
  function flat(B,F,l,r,y,a,b,c,e=0) {
    quad(B,F(l,y,a),F(r,y,a),F(r,y,b),F(l,y,b),c,e);
  }

  // Descending depth faces +u. Ascending depth faces -u.
  function side(B,F,x,y,h,a,b,c,e=0) {
    quad(B,F(x,y,a),F(x,y,b),F(x,h,b),F(x,h,a),c,e);
  }

  function restore(B,p) {
    B.p.length=B.n.length=B.c.length=p;
    B.f.length=p/3*2;
  }

  const pool=signs&&signs.cbd&&signs.cbd.length?signs.cbd:[
    'Maison Dufour Dept.','Delta Gulf Trust Bank',
    'The Gravy Boat Lunch','Hotel Castelar'
  ];

  for(const b of buildings) {
    if(b.kind!=='tower') continue;
    const cx=(b.x+b.w/2)*T,cz=(b.y+b.h/2)*T;
    if(districtAt(cx,cz)!==2) continue;

    const [ax,az]=dirs[b.side];
    const W=(ax?b.h:b.w)*T/2-2,L=(ax?b.w:b.h)*T/2-2;
    const span=2*W/Math.max(1,Math.round(2*W/64));
    const door=Math.min(W-16,Math.max(9,Math.min(14,span*.155)));
    const J=door+4,E=W-6.15,gap=E-J;
    if(door<=0||gap<3) continue;

    const dp=D.p.length,np=N.p.length,tags=[];
    const seed=b.seed>>>0,bits=hash(seed^0x26a9c753);
    const name=b.sign||pool[hash(seed^0x679b32d1)%pool.length];

    // Match known businesses to architecture. Hash unfamiliar names.
    const type=/hotel|inn\b|suites|lodge/i.test(name)?3:
      /bank|trust|savings|credit|finance/i.test(name)?1:
      /lunch|grill|diner|cafe|café|coffee|kitchen|gravy|oyster|soda|restaurant/i.test(name)?2:
      /dept|store|wear|maison|cloth|fashion|tailor/i.test(name)?0:
      bits&3;

    const bank=type===1,diner=type===2,hotel=type===3;
    const trim=[bits&4?red:pine,teal,bits&4?red:blue,bits&4?navy:teal][type];
    const glow=[0xffd397,0xffe5ae,0xffcb86,0xffb96a][type];
    const edge=[gold,milk,pink,gold][type];
    const stonework=bank?stone:trim;
    const hand=bits&8?1:-1;
    const bays=Math.min(3,Math.max(1,Math.round(gap/23)));
    const pitch=gap/bays,pier=bank?2.15:1.45;
    const M=Math.min(E,J+(hotel?25+(bits>>>8)%9:bank?8:3.6));
    const nose=hotel?14.88:diner?14.7:14.25;
    const ledge=6.95;

    // d is measured outward from the original wall.
    function P(u,y,d) {
      return [cx+az*u+ax*(L+d),y,cz-ax*u+az*(L+d)];
    }

    // Defer atlas writes until both geometry budgets have passed.
    function tag(txt,style,a,b,c,d) {
      if(label&&tags.length<6)
        tags.push([txt,style,a,b,c,d,hash(seed+tags.length)]);
    }

    function lettering(F,txt,style,l,r,y,h,d) {
      tag(txt,style,F(l,y,d+.1),F(r,y,d+.1),
        F(r,h,d+.1),F(l,h,d+.1));
    }

    // MARQUEE. Enclose the original canopy inside a larger coloured slab.
    // Keep the illuminated underside and the roof silhouette at distance.
    face(D,P,-M,M,22.26,29.92,nose,trim);
    flat(D,P,-M,M,29.92,nose,.2,trim);
    flat(D,P,-M,M,22.26,.2,nose,milk,1.6);

    for(const s of [-1,1]) {
      side(D,P,s*M,22.26,29.92,
        s>0?nose:.2,s>0?.2:nose,trim);
      if(!low)
        side(N,P,s*(M+.08),22.55,23.5,
          s>0?nose:7,s>0?7:nose,edge,2);
    }

    // The roof stripes are deliberately wide for the chase camera.
    face(N,P,-M,M,22.48,23.45,nose+.09,edge,2);
    flat(N,P,-M,M,30.02,nose,nose-1.6,edge,1.6);
    flat(N,P,-M+2,M-2,30.02,nose-3,nose-3.8,edge);
    lettering(P,name,hotel||diner?'neon':'shop',
      -M+.5,M-.5,23.55,29.75,nose);

    // DOUBLE DOORS. Preserve the deep reveal inside the original jambs.
    face(N,P,-door,door,.65,18.3,2.4,bank?brass:ink);
    face(N,P,-door,door,18.3,22.26,2.4,glow,1.6);

    for(const s of [-1,1]) {
      const x=s*door*.51,w=door*.36;
      face(N,P,x-w,x+w,bank?6:3.4,16.9,2.52,
        hotel?gold:glow,1.6);
      face(N,P,s*1.3-.43,s*1.3+.43,6.8,12.7,2.88,
        bank?ink:gold);
    }

    // VERTICAL BLADE. Both faces read correctly along the street.
    const bx=hand*(W-9.7);
    const word=short?short(name,7):name.slice(0,7);

    for(const s of [-1,1]) {
      const x=bx+s*1.1;
      const a=s>0?14.9:.2,b0=s>0?.2:14.9;
      side(D,P,x,33.25,68.25,a,b0,ink);
      const t=x+s*.1,l=s>0?14.8:6.1,r=s>0?6.1:14.8;
      tag(word,'neonv',
        P(t,33.35,l),P(t,33.35,r),
        P(t,68.15,r),P(t,68.15,l));
    }

    face(D,P,bx-1.1,bx+1.1,33.25,68.25,14.9,edge,2);
    flat(hotel?N:D,P,bx-1.1,bx+1.1,68.25,14.9,.2,trim);
    if(!low)
      flat(N,P,bx-1.1,bx+1.1,33.25,.2,14.9,edge,1.6);

    // A-FRAME. Real inclined faces, with lettering offset along the normal.
    const A=-hand*(hotel?M-8:W-10);
    const offer=[
      'NEW/FASHIONS','OPEN/9 TO 5','PLATE/LUNCH','VALET/PARKING'
    ][type];

    for(const s of [-1,1]) {
      const l=s>0?19.8:12.4,r=s>0?12.4:19.8;
      const x=A+s*2.45;
      quad(N,P(x,.25,l),P(x,.25,r),
        P(A,10.1,r),P(A,10.1,l),trim);
      tag(offer,'aframe',
        P(x+s*.097,.274,l),P(x+s*.097,.274,r),
        P(A+s*.097,10.124,r),P(A+s*.097,10.124,l));
    }

    tri(N,P(A-2.45,.25,19.8),P(A+2.45,.25,19.8),
      P(A,10.1,19.8),ink);
    tri(N,P(A+2.45,.25,12.4),P(A-2.45,.25,12.4),
      P(A,10.1,12.4),ink);

    // HOTEL. Twin brass posts, illuminated fluting and a bordered runner.
    if(hotel) {
      const carpet=door*.82;
      flat(N,P,-carpet,carpet,.13,15,9.1,red);

      for(const s of [-1,1]) {
        const x=s*(M-2.7),k=s*(carpet-1);

        // Stepped gold wings on either side of the central neon panel.
        for(let i=0;i<2;i++) {
          const a=s*(13+i*3),z=s*(M-1.2);
          face(N,P,Math.min(a,z),Math.max(a,z),
            24.6+2*i,25.5+2*i,nose+.08,gold,1.6);
        }

        flat(N,P,k-.34,k+.34,.2,15,9.1,gold);

        face(D,P,x-1.25,x+1.25,.1,22.26,16.3,brass);
        side(D,P,x-1.25,.1,22.26,13.4,16.3,trim);
        side(D,P,x+1.25,.1,22.26,16.3,13.4,trim);
        face(N,P,x+1.25,x-1.25,.1,22.26,13.4,trim);
        face(N,P,x-.48,x+.48,3,21,16.41,milk,1.6);
        flat(N,P,x-1.25,x+1.25,22.26,16.3,nose,brass);
      }
    }

    // Department-store dress silhouette, eight triangles on phones.
    function doll(x,d,c) {
      quad(N,P(x,15.6,d),P(x+1.6,17.5,d),
        P(x,19.6,d),P(x-1.6,17.5,d),ink);
      quad(N,P(x-1.35,11.7,d),P(x+1.35,11.7,d),
        P(x+2.7,15.9,d),P(x-2.7,15.9,d),c);
      quad(N,P(x-3.3,7.6,d),P(x+3.3,7.6,d),
        P(x+1.35,11.7,d),P(x-1.35,11.7,d),c);

      for(const s of [-1,1])
        tri(N,P(x+s*1.25,4.45,d),
          P(x+s*1.1+.65,7.6,d),
          P(x+s*1.1-.65,7.6,d),ink);

      if(!low)
        face(N,P,x-2.3,x+2.3,18.1,19,d+.12,red);
    }

    // DISPLAY WINGS. One continuous lightbox behind each row of bays.
    for(const s of [-1,1]) {
      const l=s>0?J:-E,r=s>0?E:-J;

      // Glass, projecting bulkhead, sill, lit soffit and fascia.
      face(D,P,l,r,4.45,22.4,.48,glow,1.6);
      face(D,P,l,r,.1,4.45,ledge,stonework);
      flat(D,P,l,r,4.45,ledge,.48,bank?milk:gold);
      flat(D,P,l,r,22.4,.48,ledge,milk,1.6);
      face(D,P,l,r,22.4,29.8,ledge,stonework);

      // Three-sided structural piers with genuinely deep returns.
      for(let i=1;i<bays;i++) {
        const x=l+pitch*i;
        face(N,P,x-pier,x+pier,4.45,22.4,ledge,stonework);
        side(N,P,x-pier,4.45,22.4,.48,ledge,bank?brass:ink);
        side(N,P,x+pier,4.45,22.4,ledge,.48,bank?brass:ink);

        if(!low)
          face(N,P,x-.48,x+.48,4.45,22.4,7.04,
            edge,hotel?1.6:0);
      }

      if(!low) {
        face(N,P,l,r,3.3,4.42,7.05,edge);
        face(N,P,l,r,20.5,21.5,.65,milk,1.6);
      }

      // FABRIC AWNINGS. Solid silhouette survives the distance switch.
      if(!hotel&&!bank) {
        const a=s>0?M:-E,z=s>0?E:-M;

        function cloth(B,x0,x1,c,off) {
          quad(B,P(x0,21.5,13+off),P(x1,21.5,13+off),
            P(x1,25.8+off,6.8),P(x0,25.8+off,6.8),c);
          face(B,P,x0,x1,18.6,21.5,13+off,c);
        }

        cloth(D,a,z,trim,0);
        tri(N,P(a,21.5,6.8),P(a,21.5,13),
          P(a,25.8,6.8),trim);
        tri(N,P(z,21.5,13),P(z,21.5,6.8),
          P(z,25.8,6.8),trim);

        if(diner) {
          // Broad cream stripes wrap over the front lip.
          const n=Math.min(low?3:5,
            Math.max(1,Math.round((z-a)/11)));
          const w=(z-a)/(2*n+1);
          for(let i=1;i<2*n;i+=2)
            cloth(N,a+i*w,a+(i+1)*w,milk,.12);
        } else {
          face(N,P,a,z,18.6,19.25,13.1,gold);
          if(s===hand&&z-a>18)
            lettering(P,name,'valance',a,z,19.32,21.46,13);
        }
      }

      if(bank) {
        // STONE ARCADE. Faceted shoulders, bronze vaults and keystones.
        for(let i=0;i<bays;i++) {
          const a=l+i*pitch+(i?pier:0);
          const z=l+(i+1)*pitch-(i+1<bays?pier:0);
          const x=(a+z)/2,w=(z-a)*.5;

          for(const t of [-1,1]) {
            const u=x+t*w,v=x+t*w*.66,k=x+t*w*.22;
            const o=P(u,22.4,ledge),f=P(u,15.2,ledge);
            const g=P(v,20.4,ledge),h=P(k,22.4,ledge);

            if(t<0) quad(N,o,f,g,h,stone);
            else quad(N,o,h,g,f,stone);

            const back=P(u,15.2,.48),top=P(v,20.4,.48);
            if(t<0) quad(N,f,back,top,g,brass);
            else quad(N,f,g,top,back,brass);
          }

          face(N,P,x-1.05,x+1.05,20.9,24,7.08,milk);

          if(!low) {
            face(N,P,a,z,14.8,15.7,3.3,brass);
            face(N,P,x-.45,x+.45,4.45,21.9,3.3,brass);
          }
        }
      } else if(diner) {
        // LUNCH COUNTER. Dark counter behind a row of red pedestal seats.
        face(N,P,l,r,8.1,10.4,2.65,ink);
        flat(N,P,l,r,10.4,2.65,.55,milk);

        const n=pitch<15?1:bays*(low&&bays>1?1:2);
        for(let i=0;i<n;i++) {
          const x=l+(i+(n===bays&&pitch>16 ? .32 : .5))*gap/n;
          face(N,P,x-.58,x+.58,4.45,7.6,4.4,ink);
          face(N,P,x-2.25,x+2.25,7.35,8.95,4.55,red);
        }
      } else if(hotel) {
        // LOBBY. Oversized tapered lamps stand forward of the lightboxes.
        for(let i=0;i<bays;i++) {
          const x=l+(i+(pitch>18 ? .31 : .5))*pitch;
          face(N,P,x-.56,x+.56,4.45,14,3.3,ink);
          quad(N,P(x-3.8,13.6,3.4),P(x+3.8,13.6,3.4),
            P(x+2,18,3.4),P(x-2,18,3.4),milk,1.6);
          face(N,P,x-2.2,x+2.2,4.45,5.45,3.4,ink);

          if(!low)
            face(N,P,x-3.8,x+3.8,13.55,14.4,3.5,red);
        }
      } else {
        // Stagger the mannequins in width and depth for moving parallax.
        for(let i=0;i<bays;i++) {
          const shift=pitch<17 ? .5 : (i&1) ? .7 : .3;
          doll(l+(i+shift)*pitch,i&1?2.1:3.9,i&1?plum:navy);
        }
      }
    }

    // CORNER LOTS. Find the longest continuous sidewalk on each flank.
    const tiles=ax?b.w:b.h;
    for(const s of [-1,1]) {
      // Rotate the reader's frame onto this side of the building.
      function F(u,y,d) {
        return P(s*(W+d),y,-s*u-L);
      }

      let run=0,best=0,end=0;
      for(let i=0;i<tiles;i++) {
        const p=F((i+.5-tiles/2)*T,0,T/2+2);
        run=tileAt(Math.floor(p[0]/T),Math.floor(p[2]/T))===2
          ?run+1:0;
        if(run>best) {
          best=run;
          end=i+1;
        }
      }
      if(!best) continue;

      const l=(end-best-tiles/2)*T+9;
      const r=(end-tiles/2)*T-9;

      face(D,F,l,r,4.4,22.4,.48,glow,1.6);
      face(D,F,l,r,.1,4.4,6,stonework);
      face(D,F,l,r,22.4,29.7,6,trim);

      flat(N,F,l,r,4.4,6,.48,edge);
      flat(N,F,l,r,22.4,.48,6,milk,1.6);
      face(N,F,l,l+1.6,4.4,22.4,6,stonework);
      face(N,F,r-1.6,r,4.4,22.4,6,stonework);

      const n=Math.min(low?4:6,best);
      for(let i=1;i<n;i++) {
        const x=l+(r-l)*i/n;
        face(N,F,x-1,x+1,4.4,22.4,5.9,trim);
      }

      if(!low) {
        side(N,F,l+1.6,4.4,22.4,6,.48,ink);
        side(N,F,r-1.6,4.4,22.4,.48,6,ink);
      }

      if(r-l>21)
        lettering(F,name,'shop',l,r,22.55,29.55,6);
    }

    if(tags.length<6)
      lettering(P,name,'window',-door,door,18.4,22.2,2.4);

    // Atomic per-tower commit. No orphaned atlas labels on overflow.
    if(D.p.length-dp>60*9||N.p.length-np>(low?140:220)*9) {
      restore(D,dp);
      restore(N,np);
      continue;
    }

    for(const args of tags) label(...args);
  }
}

function towerStoreys(seed, area) {
  let x=Math.imul(seed^0x3c6ef372,0x7feb352d);
  x=Math.imul(x^(x>>>16),0x846ca68b);
  x=(x^(x>>>16))>>>0;

  const roll=x&255;
  const size=Math.max(0,Math.min(1,(area-4)/26));

  // Small commercial blocks become less common as lots grow.
  if(roll<38-24*size) return 3+((x>>>8)&1);

  // Landmark slabs on approximately 4.7% of sufficiently large lots.
  if(area>=18&&roll>=244) return 15+((x>>>8)%3);

  // Two uniform samples give a broad, centre-weighted distribution.
  const w=6+Math.round(3*size);
  return 5+Math.round(((x>>>8&4095)+(x>>>20))*w/8190);
}
/*TS1*/
/* street furniture, streetcar catenary, neon blades, ferns, awnings (Astra) */
/*SD0*/
function streetDressing(D, env) {
  const {x0,z0,x1,z1,T,low,tileAt,districtAt,RAIL:R,
         lamps=[],buildings=[]}=env;
  const end=D.p.length+9*(low?700:1400),G=1.5;
  const ink=0x102837,teal=0x0f3b3a,green=0x1f5a45,navy=0x12254a,
        blue=0x2f7fb8,cream=0xf3e6c4,gold=0xe0a83a,red=0xb5432e;
  const paint=[blue,red,gold],lights=[0xff4fa3,gold,0x41bfff,0x5effbf];
  const dirs={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};
  const floor=Math.floor,abs=Math.abs,min=Math.min,max=Math.max;
  const jobs=[],taken=[],doors=[],glows=[],colors=new Map();
  let X,Z,A,B;

  function hash(x,z,k=0) {
    let h=Math.imul(x,73856093)^Math.imul(z,19349663)^Math.imul(k,83492791);
    h=Math.imul(h^(h>>>16),0x7feb352d);
    h=Math.imul(h^(h>>>15),0x846ca68b);
    return ((h^(h>>>16))>>>0)/4294967296;
  }

  // Local u runs along the frontage. Local v points toward the street.
  function frame(x,z,a,b) {
    X=x; Z=z; A=a; B=b;
  }

  function P(u,y,v) {
    return [X+B*u+A*v,y,Z-A*u+B*v];
  }

  function tri(a,b,c,col,e=0) {
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],
          i=c[0]-a[0],j=c[1]-a[1],k=c[2]-a[2];
    const nx=y*k-z*j,ny=z*i-x*k,nz=x*j-y*i;
    const s=1/Math.sqrt(nx*nx+ny*ny+nz*nz);

    // Cache the engine's linear colour conversion per chunk.
    let rgb=colors.get(col);
    if(!rgb) {
      rgb=[col>>16,(col>>8)&255,col&255].map(v=>Math.pow(v/255,2.2));
      colors.set(col,rgb);
    }

    D.p.push(...a,...b,...c);
    for(let t=0;t<3;t++) {
      D.n.push(nx*s,ny*s,nz*s);
      D.c.push(rgb[0],rgb[1],rgb[2]);
      D.f.push(.08,e);
    }
  }

  function q(a,b,c,d,col,e) {
    tri(a,b,c,col,e);
    tri(a,c,d,col,e);
  }

  function face(u,y,v,w,h,c,e) {
    q(P(u-w/2,y,v),P(u+w/2,y,v),
      P(u+w/2,y+h,v),P(u-w/2,y+h,v),c,e);
  }

  function flat(u,y,v,w,d,c) {
    q(P(u-w/2,y,v+d/2),P(u+w/2,y,v+d/2),
      P(u+w/2,y,v-d/2),P(u-w/2,y,v-d/2),c);
  }

  function box(u,y,v,w,h,d,c,e=0,base=false) {
    const l=u-w/2,r=u+w/2,f=v+d/2,b=v-d/2,t=y+h;
    const p=P(l,y,f),s=P(r,y,f),m=P(r,y,b),n=P(l,y,b),
          L=P(l,t,f),H=P(r,t,f),M=P(r,t,b),N=P(l,t,b);
    q(p,s,H,L,c,e);
    q(s,m,M,H,c,e);
    q(m,n,N,M,c,e);
    q(n,p,L,N,c,e);
    q(L,H,M,N,c,e);
    if(base) q(n,m,s,p,c,e);
  }

  function post(u,y,v,w,h,c,e=0) {
    face(u,y,v,w,h,c,e);
    q(P(u,y,v+w/2),P(u,y,v-w/2),
      P(u,y+h,v-w/2),P(u,y+h,v+w/2),c,e);
  }

  function drum(y,r,t,s,c,cap=true,m=low?4:5) {
    const top=[];
    for(let i=0;i<m;i++) {
      const a=i*2*Math.PI/m,b=(i+1)*2*Math.PI/m;
      const pt=(v,h,k)=>P(k*Math.cos(v),h,k*Math.sin(v));
      const p=pt(a,t,s);
      q(pt(b,y,r),pt(a,y,r),p,pt(b,t,s),c);
      top.push(p);
    }
    if(cap) for(let i=2;i<m;i++) tri(top[0],top[i],top[i-1],c);
  }

  // An unsuccessful emission rolls back geometry and glow metadata.
  function emit(draw) {
    const n=D.p.length,g=glows.length;
    if(n+18>end) return false;
    draw();
    if(D.p.length<=end) return true;
    D.p.length=D.n.length=D.c.length=n;
    D.f.length=n/3*2;
    glows.length=g;
    return false;
  }

  function queue(priority,run) {
    jobs.push({priority,run,order:jobs.length});
  }

  function rect(x,z,a,b,w,d) {
    return [x,z,abs(b)*w+abs(a)*d,abs(a)*w+abs(b)*d];
  }

  function hits(r,s,gap) {
    return abs(r[0]-s[0])<r[2]+s[2]+gap &&
           abs(r[1]-s[1])<r[3]+s[3]+gap;
  }

  function clear(r,rail=false) {
    const [x,z,w,d]=r,pad=rail?0:5;

    for(const l of lamps) {
      if(max(0,abs(x-l.x)-w)**2+max(0,abs(z-l.y)-d)**2<196)
        return false;
    }

    for(let i=floor((x-w-pad)/T);i<=floor((x+w+pad-.001)/T);i++) {
      for(let j=floor((z-d-pad)/T);j<=floor((z+d+pad-.001)/T);j++) {
        const t=tileAt(i,j);
        const inside=abs((i+.5)*T-x)<T/2+w &&
                     abs((j+.5)*T-z)<T/2+d;
        if(inside && (rail ? t!==4 && t!==11 : t!==2 && t!==5))
          return false;
        if(t===1 || t===7 ||
           (inside && districtAt((i+.5)*T,(j+.5)*T)===16))
          return false;
      }
    }
    return districtAt(x,z)!==16;
  }

  function breakPlace84(id,kind,...args) {
    if (!kind || !env.tryProp84) return place(...args);
    const count = sdCount;
    const ok = env.tryProp84(id,kind,args[0],args[1],()=>place(...args));
    if (!ok) sdCount = count;
    return ok;
  }

  function place(x,z,a,b,w,d,draw,bottom=0,top=16,overDoor=false) {
    const r=rect(x,z,a,b,w,d);

    if((!overDoor && doors.some(s=>hits(r,s,0))) ||
       taken.some(s=>bottom<s[5] && s[4]<top && hits(r,s,.6)) ||
       !clear(r)) return false;

    frame(x,z,a,b);
    if(!emit(draw)) return false;

    r.push(bottom,top);
    taken.push(r);
    return true;
  }

  // INTERSECTION FURNITURE

let sdCount=0;

const sdPools=[
  '',          // 0
  'quarter',   // 1
  'cbd',       // 2
  'uptown',    // 3
  'uptown',    // 4
  'treme',     // 5
  'marigny',   // 6
  'marigny',   // 7
  'midcity',   // 8
  'lakefront', // 9
  '',          // 10
  'uptown',    // 11
  'midcity',   // 12
  'midcity',   // 13
  'westbank',  // 14
  'westbank',  // 15
  '',          // 16
  'warehouse'  // 17
];

const sdColors=[0xff4fa3,0xffc23a,0x41bfff,0x5effbf];

function sdName(b,id,x,z) {
  const own=String(b.sign||'').trim();
  if(own) return own;

  const pool=env.signs && env.signs[sdPools[id]];
  if(!pool || !pool.length) return '';

  const i=Math.min(pool.length-1,floor(hash(x,z,771)*pool.length));
  return String(pool[i]||'').trim();
}

// Match the existing light colour to the atlas neon palette.
function sdHue(c) {
  if(c===gold) return 1;
  if(c===blue) return 2;

  let best=0,dist=Infinity;

  for(let i=0;i<4;i++) {
    const v=sdColors[i];
    const dr=(c>>16&255)-(v>>16&255);
    const dg=(c>>8&255)-(v>>8&255);
    const db=(c&255)-(v&255);
    const d=dr*dr+dg*dg+db*db;

    if(d<dist) {
      dist=d;
      best=i;
    }
  }

  return best;
}

function sdRoom(n) {
  return !!env.label && sdCount+n<=40;
}

function sdPut(text,style,bl,br,tr,tl,seed) {
  if(!text || !sdRoom(1)) return false;
  if(!env.label(text,style,bl,br,tr,tl,seed)) return false;
  sdCount++;
  return true;
}

// Return BL, BR, TR, TL as seen by the reader.
// side=false: normal is s*v, reader-right is s*u.
// side=true:  normal is s*u, reader-right is -s*v.
function sdQuad(side,s,r,y,w,h) {
  const p=(x,t)=>side?P(s*r,t,-s*x):P(s*x,t,s*r);
  return [
    p(-w/2,y),
    p( w/2,y),
    p( w/2,y+h),
    p(-w/2,y+h)
  ];
}

// Rectangular casing with independently optional end caps.
// 8 tris for the walls, 4 more for top and bottom.
function sdCase(w,y,h,d,col,caps=true,v=0) {
  const a=w/2,r=d/2,l=v-r,f=v+r,t=y+h;

  const p=(u,z)=>P(u,y,z);
  const b=(u,z)=>P(u,t,z);

  q(p(-a,f),p( a,f),b( a,f),b(-a,f),col);
  q(p( a,l),p(-a,l),b(-a,l),b( a,l),col);
  q(p( a,f),p( a,l),b( a,l),b( a,f),col);
  q(p(-a,l),p(-a,f),b(-a,f),b(-a,l),col);

  if(caps) {
    q(b(-a,f),b( a,f),b( a,l),b(-a,l),col);
    q(p(-a,l),p( a,l),p( a,f),p(-a,f),col);
  }
}

// Sample road tile centres moving away from an intersection.
// Never put a combined intersection name on an individual blade.
function sdStreet(i,j,di,dj) {
  if(!env.streetAt) return '';

  for(const n of [1,0,2,3]) {
    const a=i+di*n,b=j+dj*n;
    if(tileAt(a,b)!==1) continue;

    const name=String(
      env.streetAt((a+.5)*T,(b+.5)*T)||''
    ).trim();

    if(name && !name.includes('&')) return name;
  }

  return '';
}

// ----------------------------------------------------------------
// CORNER STREET SIGNS
// 32 tris: 8 shaft + 12 per enamel casing.
// Four labels. Each missing label adds 2 green fallback tris.
// ----------------------------------------------------------------

function corner(nameX,nameZ) {
  const y=G+17.8;
  const w=22.5*0.67,h=w/4.8;

  // Terminate the shaft under the lower blade so neither face
  // is obscured by a post running through its lettering.
  sdCase(1.8,G,17.8,1.8,ink,false);

  for(let k=0;k<2;k++) {
    const b=y+k*h;
    const n=k?nameZ:nameX;

    sdCase(k ? .4 : w,b,h,k ? w : .4,ink);

    const label=n && sdRoom(2);

    for(const s of [1,-1]) {
      if(!label ||
         !sdPut(n,'street',...sdQuad(k,s,.28,b,w,h),0)) {
        q(...sdQuad(k,s,.24,b,w,h),green);
      }
    }
  }
}

// ----------------------------------------------------------------
// HORIZONTAL NEON MARQUEE
// 12 tris. Add 2 for the original luminous fallback panel.
// One label.
// ----------------------------------------------------------------

function marquee(c,name) {
  const seed=sdHue(c);

  sdCase(18,17,5,3,ink);

  const ok=sdPut(
    name,'neon',
    ...sdQuad(false,1,1.58,17.3,17.6,4.4),
    seed
  );

  if(!ok) face(0,17.8,1.58,16.4,3.4,c,2);

  glows.push([X,Z,ok?sdColors[seed]:c,90]);
}

// ----------------------------------------------------------------
// PROJECTING NEON BLADE
// 14 tris: 12 casing + 2 luminous leading edge.
// Add 8 for a low-roof mounting bracket.
// Two labels. Fallback adds 6 tris per small face or 8 per large.
// ----------------------------------------------------------------

function blade(c,k,small,H,name) {
  const y=small?22:20;
  const h=small?10:24;
  const w=small?3:7;
  const d=small?7:10;

  const seed=sdHue(c);

  const word=name && env.short && sdRoom(2)
    ?env.short(name,7)
    :'';

  if(H && H<y)
    sdCase(1.8,H-1,y-H+1,1,teal,false,.5-d/2);

  sdCase(w,y,h,d,ink);

  let lit=false;

  for(const s of [1,-1]) {
    // Exact 1:4 cell aspect with a narrow dark reveal.
    const lh=h-.4;
    const lw=lh/4;

    if(word && lw<=d-.4 &&
       sdPut(
         word,'neonv',
         ...sdQuad(true,s,w/2+.08,y+.2,lw,lh),
         seed
       )) {
      lit=true;
      continue;
    }

    // Unlettered fallback for missing hooks or exhausted atlas.
    const band=(v,b,width,height,col)=>{
      const p=(x,t)=>P(s*(w/2+.08),t,v-s*x);

      q(
        p(-width/2,b),
        p( width/2,b),
        p( width/2,b+height),
        p(-width/2,b+height),
        col,2
      );
    };

    if(small) {
      for(let i=-1;i<=1;i++)
        band(0,y+4.5+i*2.4,5-.5*((i+k+1)%3),1,c);
    } else {
      for(const v of [-4.25,4.25])
        band(v,y+.7,.45,h-1.4,c);

      for(const b of [y+.7,y+h-1.15])
        band(0,b,8.5,.45,c);
    }
  }

  const color=lit?sdColors[seed]:c;

  face(0,y+.5,d/2+.08,small ? .45 : .65,h-1,color,2);

  glows.push([X,Z,color,d*h]);
}

// ----------------------------------------------------------------
// STRIPED AWNING AND LETTERED VALANCE
// 14 tris with lettering: 8 roof + 4 scallops + 2 valance.
// Original unlettered version remains 32 tris.
// One label.
// ----------------------------------------------------------------

function awning(w,k,name) {
  const col=[red,gold,teal][k];

  // Even atlas seed selects cream lettering.
  const marked=sdPut(
    name,'valance',
    ...sdQuad(false,1,6.08,12.8,w-.4,2.2),
    0
  );

  if(marked) face(0,12.8,6,w,2.2,col);

  for(let i=0;i<4;i++) {
    const l=w*(i/4-.5),r=l+w/4;
    const c=i%2?cream:col;
    const a=P(l,15,6),b=P(r,15,6);
    const tip=P((l+r)/2,11.8,6);

    q(a,b,P(r,22,-6),P(l,22,-6),c);

    if(marked) {
      // Preserve the striped scallop below the continuous name band.
      tri(P(l,12.8,6),tip,P(r,12.8,6),c);
    } else {
      tri(a,P(l,13,6),tip,c);
      tri(a,tip,b,c);
      tri(b,tip,P(r,13,6),c);
    }
  }
}

// ----------------------------------------------------------------
// SANDWICH BOARD COPY
// ----------------------------------------------------------------

function sdCopy(name,seed) {
  const n=name.toUpperCase();

  if(/LOAN|PAWN|FINANCE|CREDIT|CASHING/.test(n))
    return 'LOANS / CHECKS CASHED';

  if(/SHOE|BOOT|COBBL/.test(n))
    return 'SHOE REPAIR / WHILE-U-WAIT';

  if(/SNO[ -]?BALL|SNOW[ -]?BALL|ICE CREAM/.test(n))
    return 'SNO-BALLS / 25c';

  if(/OYSTER|SEAFOOD|CRAB|SHRIMP/.test(n))
    return 'OYSTERS / COLD BEER';

  if(/HARDWARE|TOOL|LUMBER/.test(n))
    return 'KEYS CUT / PAINT / TOOLS';

  if(/BARBER|SALON|BEAUTY|HAIR/.test(n))
    return 'HAIRCUTS / WALK-INS';

  if(/BAKERY|BREAD|PASTRY|DONUT/.test(n))
    return 'HOT BREAD / COFFEE';

  if(/CAFE|CAFÉ|COFFEE|BEIGNET/.test(n))
    return 'BEIGNETS / CAFÉ AU LAIT';

  if(/DRUG|PHARMACY/.test(n))
    return 'SODA / FOUNTAIN / OPEN';

  if(/RECORD|MUSIC SHOP/.test(n))
    return 'NEW 45s / USED LPs';

  if(/JEWEL|WATCH/.test(n))
    return 'WATCHES / REPAIRED';

  if(/CLEANERS|LAUNDRY|TAILOR/.test(n))
    return 'ALTERATIONS / SAME DAY';

  if(/BANK|TRUST/.test(n))
    return 'CHECKING / SAVINGS';

  if(/GROCERY|MARKET|DELI|DINER|KITCHEN|GRILL|PO.BOY|LUNCH|RESTAURANT/.test(n))
    return 'PO-BOYS / RED BEANS';

  if(/\bBAR\b|JAZZ|LOUNGE|TAVERN|SALOON|CLUB|CORNET|BLUES/.test(n))
    return seed&2?'LIVE JAZZ / TONIGHT':'COLD BEER / LIVE MUSIC';

  return [
    'OPEN / COME IN',
    'TODAY ONLY / SALE',
    'SPECIALS / INSIDE',
    'OPEN / TILL 6'
  ][seed%4];
}

// ----------------------------------------------------------------
// SANDWICH BOARD
// 10 tris: 4 leaning panels + 2 hinge cap + 4 side stays.
// Two outward-facing labels, oriented along the pavement.
// ----------------------------------------------------------------

function aframe(text,seed) {
  const h=7.3;
  const a=1.8;  // half spread at ground
  const b=.16;  // half spread at hinge
  const r=2.8;  // half panel width

  const len=Math.hypot(h,a-b);
  const du=h/len;
  const dy=(a-b)/len;

  // x is reader-right, l is distance up the inclined panel,
  // off is true perpendicular distance from the outer surface.
  const p=(s,x,l,off=0)=>P(
    s*(a-dy*l+du*off),
    G+du*l+dy*off,
    -s*x
  );

  // Printed area 5.34 x 7.12, exactly 3:4.
  const lo=(len-7.12)/2;
  const hi=len-lo;

  for(const s of [1,-1]) {
    const ok=sdPut(
      text,'aframe',
      p(s,-2.67,lo,.08),
      p(s, 2.67,lo,.08),
      p(s, 2.67,hi,.08),
      p(s,-2.67,hi,.08),
      seed
    );

    // Avoid an empty sandwich board if the atlas is full.
    if(!ok && s===1) return;

    q(
      p(s,-r,0),
      p(s, r,0),
      p(s, r,len),
      p(s,-r,len),
      ink
    );
  }

  // Brass hinge along the ridge.
  q(
    P(-b,G+h, r),
    P( b,G+h, r),
    P( b,G+h,-r),
    P(-b,G+h,-r),
    gold
  );

  // Narrow folding stays across the open ends.
  for(const s of [1,-1])
    q(...sdQuad(false,s,r,G+2,2.48,.32),teal);
}


  function hydrant(c) {
    drum(G,2.2,G+5.6,2,c,false);
    drum(G+5.6,2.5,G+7,1.1,c);
    box(0,G+2.3,0,6.8,2.3,2.4,c===red?gold:red);
  }

  function bin() {
    drum(G,3.1,G+8,4,green,false);
    drum(G+8,4.3,G+9,4.3,ink);
    if(!low) for(let i=0;i<5;i++) {
      const a=i*2*Math.PI/5,u=Math.cos(a),v=Math.sin(a);
      const p=(s,r,y)=>P(u*r-v*s,G+y,v*r+u*s);
      q(p(-.5,3.2,0),p(.5,3.2,0),
        p(.5,4.1,8),p(-.5,4.1,8),teal);
    }
  }

  // SIDEWALK FURNITURE

  function news(n,k) {
    for(let i=0;i<n;i++) {
      const u=(i-(n-1)/2)*7.5;
      post(u,G,0,2.5,3,ink);
      box(u,G+3,0,6.6,7,5.6,paint[(k+i)%3]);
      face(u,G+4.5,2.86,4.8,3.7,cream);
      if(!low) face(u,G+8.6,2.86,4.8,1,ink);
    }
  }

  function mail() {
    for(const u of [-3,3]) post(u,G,0,1.6,3,navy);
    box(0,G+3,0,9,7,7,navy);
    let y=G+10,v=3.5;
    const m=low?2:4;

    for(let i=1;i<=m;i++) {
      const a=i*Math.PI/m,
            h=G+10+3.5*Math.sin(a),d=3.5*Math.cos(a);
      q(P(-4.5,y,v),P(4.5,y,v),
        P(4.5,h,d),P(-4.5,h,d),navy);
      tri(P(4.5,G+10,0),P(4.5,h,d),P(4.5,y,v),navy);
      tri(P(-4.5,G+10,0),P(-4.5,y,v),P(-4.5,h,d),navy);
      y=h;
      v=d;
    }

    face(0,G+8,3.56,6.6,1.3,cream);
    face(0,G+4.4,3.56,3,2,blue);
  }

  function bench(v=0,g=G) {
    for(const u of [-8,8]) post(u,g,v-2,2,10,teal);
    if(low) flat(0,g+5,v,22,6,gold);
    else box(0,g+4,v,22,1.5,6,gold);
    face(0,g+6,v-2.8,22,4,red);
  }

  function shelter(median=false,narrow=false) {
    const g=median ? .3 : G,
          front=median?1.5:5,
          back=narrow?3:5;

    // Keep the track-facing edge outside the streetcar body.
    if(median) flat(0,g,narrow?4:0,34,14,cream);

    for(const u of [-14,0,14])
      (low?face:post)(u,g,1.1-back,2,20,ink);

    face(0,g+2,.5-back,28,17,teal);

    if(narrow) {
      for(const u of [-8,8]) post(u,g,-1.9,1.6,10,teal);
      box(0,g+4,-.7,22,1.5,4,gold);
      face(0,g+6,-2.2,22,4,red);
    } else {
      bench(median?-1.65:.6,g);
    }

    if(low) {
      face(0,g+19,front,30,2,gold);
      face(8,g+21,front,11,4,navy);
    } else {
      box(0,g+19,(front-back)/2,30,1.9,front+back,gold,0,true);
      box(8,g+21,front-1.5,11,4,3,navy);
    }

    flat(0,g+21,(front-back)/2,30,front+back,cream);
    face(8,g+21.5,front+.06,9,3,cream,2);
  }

  // STREETCAR CATENARY AND MEDIAN STOPS

  if(R) {
    const left=max(x0,R.x0),right=min(x1,R.x1);

    if(right>left && R.y>=z0 && R.y<z1) {
      frame(0,R.y,0,1);

      q(P(left,36,.35),P(right,36,.35),
        P(right,36,-.35),P(left,36,-.35),ink);
      q(P(left,35.65,0),P(right,35.65,0),
        P(right,36.35,0),P(left,36.35,0),ink);

      for(let k=Math.ceil((left-R.x0-64)/128);
          R.x0+64+128*k<right;k++) {
        const x=R.x0+64+128*k,b=k%2?-1:1;

        for(const dx of [0,16,-16,32,-32]) {
          frame(x+dx,R.y-15*b,0,b);
          if(X<left || X>=right || !clear([X,Z,1,1],true))
            continue;

          emit(()=>{
            if(low) {
              post(0,0,0,1.8,40,teal);
              face(0,25,.15,2,3,cream);
            } else {
              box(0,0,0,1.8,40,1.8,teal);
              box(0,25,0,2,3,2,cream);
            }

            q(P(0,36,0),P(0,36,16),
              P(0,37.6,16),P(0,37.6,0),teal);
            q(P(0,29,0),P(0,35,11),
              P(0,36,11),P(0,30.5,0),teal);
            q(P(-.9,37.6,0),P(.9,37.6,0),
              P(.9,37.6,16),P(-.9,37.6,16),teal);
          });
          break;
        }
      }
    }

    // Station ownership follows the stop centre, independently of the wire.
    // Alternate opposite the catenary pole at each station.
    for(let k=max(0,Math.ceil((left-R.x0-192)/384));;k++) {
      const x=R.x0+192+384*k,
            b=k%2?-1:1,z=R.y-13*b;

      if(x>=right) break;
      if(z<z0 || z>=z1) continue;

      // A one-tile-wide median needs its pad shifted inward four units.
      const narrow=!clear([x,z,17,7],true);
      if(narrow && !clear([x,z+4*b,17,7],true)) continue;

      frame(x,z,0,b);
      emit(()=>shelter(true,narrow));
    }
  }

  // NEON MARQUEES AND BLADE SIGNS





  // HANGING FERN BASKETS
  // 24 triangles high, 12 low.

  function fern(phase) {
    if(low) {
      face(0,16,0,1.15,4,ink);
      post(0,14,0,3.7,2.5,ink);
    } else {
      post(0,16,0,1.1,4,ink);
      drum(14,1.3,16.5,2.1,ink,false,4);
    }

    const n=low?3:6;
    for(let i=0;i<n;i++) {
      const a=phase+i*2*Math.PI/n,
            u=Math.cos(a),v=Math.sin(a);

      const leaf=(r,t,y)=>P(u*r-v*t,y,v*r+u*t);
      const l=leaf(2.55,-1.15,17.45),
            r=leaf(2.55,1.15,17.45);

      const c=i%2?0x68b94f:0x238453;

      tri(leaf(0,0,16.5),r,l,c);
      tri(l,r,leaf(4,0,11.5),c);
    }
  }

  // FOUR-STRIPE FABRIC AWNINGS
  // Local origin is 12 units out, giving a rear edge at v=6.



  // ROOFTOP EQUIPMENT

  function ac(y) {
    box(0,y,0,8,5,6,cream);
    face(0,y+.75,3.06,6.6,3.5,ink);
    if(!low) face(0,y+2.2,3.11,6.6,.7,0x839599);
  }

  function tank(y) {
    // Four steel legs.
    for(const u of [-2.6,2.6])
      for(const v of [-2.6,2.6])
        (low?face:post)(u,y,v,1.15,6,ink);

    // Six-sided wooden barrel.
    drum(y+6,4.5,y+17,4.5,0x995333,false,6);

    // Two proud iron hoops.
    for(const t of [8,14])
      drum(y+t,4.62,y+t+1.1,4.62,ink,false,6);

    // Shallow overhanging conical cap.
    const rim=i=>P(5*Math.cos(i*Math.PI/3),
                   y+17,5*Math.sin(i*Math.PI/3));

    for(let i=0;i<6;i++)
      tri(rim(i+1),rim(i),P(0,y+19,0),teal);
  }

  function mast(y) {
    post(0,y,0,1.2,30,ink);
    face(0,y+17,0,9,1.2,ink);
    face(0,y+23,0,7,1.2,ink);
    post(0,y+29,0,2.8,2.8,0xff3a2a,1);
  }

  function roof(b,id,cx,cz,a,d,rand) {
    // W and L are the usable half-extents after the eight-unit inset.
    const y=b.roofY,
          W=(a?b.h:b.w)*T/2-8,
          L=(a?b.w:b.h)*T/2-8;

    if(!b.flat || !Number.isFinite(y) ||
       id===16 || W<4 || L<4) return;

    function at(u,v,draw) {
      frame(cx+d*u+a*v,cz-a*u+d*v,a,d);
      draw(y);
    }

    const side=rand(50)<.5?-1:1;

    if(b.kind==='tower') {
      // Negative local v is always the rear of the building.
      const water=rand(51)<.45 && W>=5 && L>=5;

      queue(2.1+rand(52)*.5,()=>{
        if(water) {
          emit(()=>at(side*(W-5),-L+5,tank));
        } else {
          emit(()=>{
            for(const s of [-1,1])
              at(s*(W-4),-L+3.2,ac);
          });
        }
      });

      // Keep the mast in the opposite rear corner from the tank.
      if(y>150 && W>=4.5 && L>=5) {
        queue(2+rand(53)*.1,()=>{
          emit(()=>at(-side*(W-5),-L+9,mast));
        });
      }
      return;
    }

    if(![1,2,4,6,8,17].includes(id) ||
       !['store','civic','townhouse'].includes(b.kind)) return;

    const n=W>=8 && rand(54)<.48?2:1;

    for(let i=0;i<n;i++) {
      const type=b.kind==='townhouse' && !i?3:floor(rand(55+i)*3);
      const u=n===2?(i?-side:side)*(W-4):side*(W-4)*rand(57);
      const v=type===3?-L+3.5:(2*rand(58+i)-1)*(L-3.5);

      queue(2.2+rand(60+i)*.8,()=>emit(()=>at(u,v,()=>{
        if(type===0) {
          ac(y);
        } else if(type===1) {
          // Short roof vent.
          drum(y,1.6,y+5,1.6,0x697d80,false,4);
          box(0,y+5,0,4.6,1.4,4.6,ink);
        } else if(type===2) {
          // Low glazed skylight.
          box(0,y,0,8,2.5,6,cream);
          flat(0,y+2.57,0,6.6,4.6,blue);
        } else {
          // Rear-edge brick chimney.
          box(0,y,0,5,9,5,red);
          box(0,y+9,0,6.5,1.4,6.5,cream);
        }
      })));
    }
  }

  // BUILDING FRONTS AND ROOF SCHEDULING

  for(const b of buildings) {
    const dir=dirs[b.side];
    if(!dir) continue;

    const [a,d]=dir,
          cx=(b.x+b.w/2)*T,
          cz=(b.y+b.h/2)*T;

    const x=cx+a*b.w*T/2,z=cz+d*b.h*T/2;
    const half=(a?b.h:b.w)*T/2,id=districtAt(cx,cz);

    const rand=i=>hash(x,z,(b.seed|0)+i),
          side=rand(1)<.5?-1:1;

    doors.push(rect(x+16*a,z+16*d,a,d,6,16));

    if(id===16) continue;

    roof(b,id,cx,cz,a,d,rand);

    function mount(u,v,w,r,draw,bottom,top,over=false) {
      return place(x+d*u+a*v,z-a*u+d*v,a,d,w,r,
                   draw,bottom,top,over);
    }

    const town=b.kind==='townhouse',
          store=b.kind==='store',
          tower=id===2 && b.kind==='tower';

    const furnitureName=sdName(b,id,x,z);


    // Quarter neon coverage of approximately 60 percent.
if(tower ||
   (id===1 && (town||store) && rand(2)<.60) ||
   (id===6 && store && rand(2)<.32)) {

  queue(.05+rand(3)*.39,()=>{
    const c=lights[floor(rand(4)*4)];
    const k=floor(rand(12)*7);
    const marqueeFirst=store && rand(13)<.46;

    const over=()=>mount(
      0,1.5,9,1.5,
      ()=>marquee(
        rand(14)<.5?gold:0xf29a8e,
        furnitureName
      ),
      17,22,true
    );

    if(marqueeFirst && over()) return;

    const w=tower?1.6:3.6;
    const r=tower?3.5:5;
    const y=tower?22:20;

    for(const s of [side,-side]) {
      for(const u of [half-5,half*.55,10]) {
        if(u>=6+w && u<=half-w &&
           mount(
             u*s,r,w,r,
             ()=>blade(c,k,tower,b.H,furnitureName),
             y,tower?32:44
           )) return;
      }
    }

    if(store && !marqueeFirst) over();
  });
}

if(store &&
   furnitureName &&
   env.label &&
   [1,2,4,6,8,17].includes(id) &&
   rand(735)<(low ? .2 : 1/3)) {

  const boardSeed=floor(rand(736)*2147483647);
  const copy=sdCopy(furnitureName,boardSeed);
  const first=rand(737)<.5?1:-1;

  queue(.46+rand(738)*.20,()=>{
    if(!sdRoom(2)) return;

    // Convert frontage-local points back into map tiles.
    const tile=(u,v)=>tileAt(
      floor((x+d*u+a*v)/T),
      floor((z-a*u+d*v)/T)
    );

    // Try both sides of the doorway, with deterministic alternation.
    for(const offset of [9,13,7]) {
      for(const s of [first,-first]) {
        const u=s*offset;

        if(offset+2>half) continue;

        // Locate the road beyond a one- or two-tile banquette.
        let curb=0;

        for(const dist of [T,2*T]) {
          if(tile(u,dist-T/2)!==2) break;

          if(tile(u,dist+T/2)===1) {
            curb=dist;
            break;
          }
        }

        if(!curb) continue;

        // Six units in from the kerb, leaving three clear at the edge.
        const v=curb-6;

        // Reject corner cuts, driveways and partial road placements.
        if(tile(u-2,v-3)!==2 ||
           tile(u+2,v-3)!==2 ||
           tile(u-2,v+3)!==2 ||
           tile(u+2,v+3)!==2) continue;

        if(mount(
          u,v,2,3,
          ()=>aframe(copy,boardSeed),
          G,G+7.3,false
        )) return;
      }
    }
  });
}


    // Evenly spaced balcony baskets.
    if(id===1 && town && half>=13) {
      const n=half>=18 && rand(5)<.65?4:3;
      const step=(2*half-9)/(n-1);
      const priority=.28+rand(6)*.67;

      for(let i=0;i<n;i++) {
        queue(priority+i*.001,()=>{
          const u=(i-(n-1)/2)*step;
          mount(u,10,4,4,()=>fern(rand(20+i)*6.283),11.5,20,true);
        });
      }
    }

    // Two matching awnings flanking the tower entrance.
    if(tower && half>=17 && (low || (b.seed >> 4) % 3 !== 0)) {
      const w=min(28,half-9),k=floor(rand(9)*3);

      for(const s of [-side,side]) {
        queue(.16+rand(11+s)*.53,()=>{
          for(const u of [7+w/2,half-2-w/2]) {
            if(mount(u*s,12,w/2,6,()=>awning(w,k,furnitureName),11.8,22))
              break;
          }
        });
      }
    }
  }

  // KERB SCAN

  const rows=new Map(),stops=new Map();

  function group(map,key,item) {
    if(!map.has(key)) map.set(key,[]);
    map.get(key).push(item);
  }

  for(let i=floor(x0/T);i*T<x1;i++) {
    for(let j=floor(z0/T);j*T<z1;j++) {
      const t=tileAt(i,j);
      if(t!==2 && t!==5) continue;

      const x=(i+.5)*T,z=(j+.5)*T,id=districtAt(x,z);
      if(![1,2,3,4,5,6,7,8,17].includes(id)) continue;

      const road=Object.values(dirs).filter(
        ([a,b])=>tileAt(i+a,j+b)===1
      );

      const rx=road.find(v=>v[0]),
            rz=road.find(v=>v[1]);

      const rand=k=>hash(i,j,k);

      if(t===2 && rx && rz) {
        const u=rx[0],v=rz[1],xx=x+u*T/2,zz=z+v*T/2;

// The road across the Z edge runs along X.
// The road across the X edge runs along Z.
const nameX=sdStreet(i,j+v,-u,0);
const nameZ=sdStreet(i+u,j,0,-v);

queue(rand(21)*.32,()=>{
  for(const r of [13,17,12,19]) {
    if(breakPlace84('sign:'+i+','+j,'sign',
      xx-u*r,zz-v*r,
      0,1,7.5,7.5,
      ()=>corner(nameX,nameZ),
      0,26
    )) break;
  }
});

        const roll=rand(22);

        if(roll<.67 && (!low || rand(23)<.55)) {
          queue(.24+rand(24)*.8,()=>{
            const draw=roll<.335
              ?()=>hydrant(rand(25)<.5?red:gold)
              :bin;

            for(const [m,n] of [[26,10],[10,26],[26,26]]) {
              if(breakPlace84('furniture:'+i+','+j,roll<.335?'hydrant':'bin',xx-u*m,zz-v*n,0,1,4.3,4.3,draw))
                break;
            }
          });
        }
        continue;
      }

      for(const [a,b] of road) {
        const along=a?z:x,
              row=a+','+b+','+(a?i:j);

        const item={
          x:x+a*T/2,z:z+b*T/2,a,b,along,row,
          score:rand(31+a+2*b)
        };

        // Downtown pavement stops retain the existing spacing.
        if(id===2) {
          const k=floor(along/384),mid=k*384+192,
                lo=a?z0:x0,hi=a?z1:x1;

          if(mid>=lo && mid<hi && abs(along-mid)<145) {
            group(stops,row+':'+k,Object.assign({},item,{
              score:abs(along-mid)
            }));
          }
        }

        if([1,2,4,6,8,17].includes(id)) {
          const period=[1,2,17].includes(id)?108:156;
          group(rows,row+':'+floor(along/period),item);
        }
      }
    }
  }

  // SIDEWALK GROUP PLACEMENT

  const filled=[];

  function curb(items,stop) {
    items.sort((a,b)=>a.score-b.score || a.along-b.along);

    const first=items[0],r=k=>hash(first.x,first.z,k);

    if(!stop && low && r(40)<.35) return;

    const type=r(41),n=!low && r(42)<.43?3:2;

    const draw=stop?shelter:
      type<.47?()=>news(n,floor(r(43)*3)):
      type<.71?mail:()=>bench();

    const w=stop?15:type<.47?n*3.75:type<.71?4.5:11;

    queue((stop ? .06 : .18)+r(44)*(stop ? .48 : .85),()=>{
      for(const {x,z,a,b,along,row} of items) {
        if(filled.some(f=>f.row===row &&
           abs(f.along-along)<(stop && f.stop?280:64)))
          continue;

        for(const shift of [0,8,-8,16,-16]) {
          const xx=x+b*shift,
                zz=z-a*shift,
                depth=stop?5:3.6;

          if(xx<x0 || xx>=x1 || zz<z0 || zz>=z1 ||
             tileAt(floor((xx+a)/T),floor((zz+b)/T))!==1)
            continue;

          if(breakPlace84('curb:'+x+','+z+','+a+','+b,stop?'shelter':type<.47?'news':type<.71?'mailbox':'bench',
                   xx-a*(depth+6),zz-b*(depth+6),
                   a,b,w,depth,draw,0,stop?27:14)) {
            filled.push({row,along,stop});
            return;
          }
        }
      }
    });
  }

  stops.forEach(items=>curb(items,true));
  rows.forEach(items=>curb(items,false));

  // Street jobs occupy priorities below 1.1.
  // Roof jobs begin at 2 and consume only the remaining capacity.
  jobs.sort((a,b)=>a.priority-b.priority || a.order-b.order);

  for(const job of jobs) {
    if(D.p.length+36>end) break;
    job.run();
  }

  // Rank successfully emitted neon by board face area.
  // Return original numeric hex colours for the reflection pass.
  glows.sort((a,b)=>b[3]-a[3] || a[0]-b[0] || a[1]-b[1]);

  return {
    neon:glows.slice(0,10).map(g=>g.slice(0,3))
  };
}
/*SD1*/
/* downtown tower relief: fins, ledges, crowns, colonnades, skyline signs, beacons (Astra) */
/*TD0*/
function towerDressing(D, env) {
  const {T,low,buildings=[],districtAt,tileAt}=env;
  const chunkEnd=D.p.length+9*(low?700:1500);
  const towerCap=9*(low?150:300);
  const cream=0xf3e6c4,midnight=0x12254a;
  const steel=0x273c46,roof=0x314450,glass=0x1a2430;
  const rgb=new Map(),jobs=[];
  const {min,max,floor,abs}=Math;

  function hash(x,z,k) {
    let h=Math.imul(x,73856093)^Math.imul(z,19349663)^Math.imul(k,83492791);
    h=Math.imul(h^(h>>>16),0x7feb352d);
    h=Math.imul(h^(h>>>15),0x846ca68b);
    return ((h^(h>>>16))>>>0)/4294967296;
  }

  function wallColor(s) {
    const m=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(s).trim());
    if(m) return parseInt(
      m[1].length===3?m[1].replace(/./g,'$&$&'):m[1],16
    );
    const a=/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s);
    return a?(min(255,+a[1])<<16)|(min(255,+a[2])<<8)|min(255,+a[3])
      :0x897d70;
  }

  function mix(a,b,t) {
    let c=0;
    for(let i=0;i<=16;i+=8)
      c|=Math.round(((a>>i)&255)*(1-t)+((b>>i)&255)*t)<<i;
    return c;
  }

  function tri(a,b,c,col,e=0) {
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],
          i=c[0]-a[0],j=c[1]-a[1],k=c[2]-a[2];
    const nx=y*k-z*j,ny=z*i-x*k,nz=x*j-y*i;
    const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz);

    let color=rgb.get(col);
    if(!color) {
      color=[col>>16,(col>>8)&255,col&255].map(v=>Math.pow(v/255,2.2));
      rgb.set(col,color);
    }

    D.p.push(...a,...b,...c);
    for(let t=0;t<3;t++) {
      D.n.push(nx*inv,ny*inv,nz*inv);
      D.c.push(color[0],color[1],color[2]);
      D.f.push(.08,e);
    }
  }

  function q(a,b,c,d,col,e) {
    tri(a,b,c,col,e);
    tri(a,c,d,col,e);
  }

  const dirs={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};

  for(const b of buildings) {
    if(b.kind!=='tower' || !dirs[b.side]) continue;

    const cx=(b.x+b.w*.5)*T,
          cz=(b.y+b.h*.5)*T;

    if(districtAt(cx,cz)!==2) continue;

    const [ax,az]=dirs[b.side];

    // Half-extents of the actual walls, including the existing inset.
    const W=(ax?b.h:b.w)*T*.5-2,
          L=(ax?b.w:b.h)*T*.5-2;

    const H=b.H,Y=Number.isFinite(b.roofY)?b.roofY:H;
    const seed=b.seed>>>0,type=seed%5;
    const rand=k=>hash(cx,cz,seed+k);

    const wall=wallColor(b.c1),
          light=mix(wall,cream,.35),
          dark=mix(wall,midnight,.35);

    const horizontal=rand(1)<.4;
    const columns=!low && ((seed>>4)%3===0);
    const top=type===0?H:H-4;

    const owner={rank:rand(73),cx,cz,seed,used:0};

    function job(pass,draw) {
      jobs.push({pass,owner,draw,index:jobs.length});
    }

    // Building-local coordinates.
    // +u runs along the frontage. +v points toward the street.
    function P(u,y,v) {
      return [cx+az*u+ax*v,y,cz-ax*u+az*v];
    }

    // Face 0 street, 1 right, 2 rear, 3 left.
    function F(s,u,y,v) {
      if(s===0) return P(u,y,v);
      if(s===1) return P(v,y,-u);
      if(s===2) return P(-u,y,-v);
      return P(-v,y,u);
    }

    function panel(s,l,r,y,t,v,c,e=0) {
      q(F(s,l,y,v),F(s,r,y,v),
        F(s,r,t,v),F(s,l,t,v),c,e);
    }

    function cross(u,y,v,w,h,c,e) {
      const r=w/2;
      panel(0,u-r,u+r,y,y+h,v,c,e);
      q(P(u,y,v+r),P(u,y,v-r),
        P(u,y+h,v-r),P(u,y+h,v+r),c,e);
    }

    // Columns omit their caps.
    // Sconces omit the face flush against the mounting pier.
    function shaft(l,r,y,t,back,front,main,side,mount=0,e=0) {
      const a=P(l,y,front),b=P(r,y,front),
            c=P(r,y,back),d=P(l,y,back),
            A=P(l,t,front),B=P(r,t,front),
            C=P(r,t,back),E=P(l,t,back);

      q(a,b,B,A,main,e);
      if(mount!==1) q(b,c,C,B,side,e);
      q(c,d,E,C,side,e);
      if(mount!==-1) q(d,a,A,E,side,e);

      if(mount) {
        q(A,B,C,E,main,e);
        q(d,c,b,a,side,e);
      }
    }

    // PASS 0 — GROUND LIGHTING AND AVIATION BEACONS

    job(0,()=>{
      let offset=9.3;

      // Limit projection if a neighbouring footprint begins immediately.
      if(tileAt) {
        for(const u of [-10,0,10]) {
          const p=P(u,0,L+9.3);
          if(tileAt(floor(p[0]/T),floor(p[2]/T))===3)
            offset=8;
        }
      }

      // Warm illuminated entrance transom.
      panel(0,-10,10,22.5,24.5,L+offset,cream,2);

      for(const s of [-1,1]) {
        if(!low) {
          const u=s*(W-6.5);

          // Inner face of the existing six-unit corner pier.
          shaft(u-.5,u+.5,14,18,L+1.4,L+2.9,
                0xffd27a,0xffd27a,s,2);
        }

        if(H>=300) {
          cross(s*(W-3),Y,L-3,3,3.6,0xff3a2a,1);
        }
      }
    });

    // VERTICAL FACADE FINS
    // Six triangles each. Light outward face, dark recessed returns.

    function fin(s,u) {
      const v=s%2?W:L,
            l=u-1.1,r=u+1.1,f=v+1.6;

      panel(s,l,r,33,top,f,light);

      q(F(s,l,33,v),F(s,l,33,f),
        F(s,l,top,f),F(s,l,top,v),dark);

      q(F(s,r,33,f),F(s,r,33,v),
        F(s,r,top,v),F(s,r,top,f),dark);
    }

    // HORIZONTAL SPANDRELS AND CORNICES
    // Mitered corners, light upper surface, dark underside.

    function ledge(y,h,d,all) {
      for(const s of all?[0,1,2,3]:[0,1,3]) {
        const w=s%2?L:W,v=s%2?W:L;

        const l=-w-(all||s!==3?d:0),
              r=w+(all||s!==1?d:0);

        const a=F(s,l,y,v+d),b=F(s,r,y,v+d),
              A=F(s,l,y+h,v+d),B=F(s,r,y+h,v+d);

        q(a,b,B,A,light);
        q(A,B,F(s,w,y+h,v),F(s,-w,y+h,v),light);
        q(F(s,-w,y,v),F(s,w,y,v),b,a,dark);
      }
    }

    if(horizontal) {
      // The first projecting band receives street-level priority.
      for(let y=60;y+2.5<=top;y+=low?120:60) {
        job(y===60?1:4,()=>ledge(y,2.5,1.8,false));
      }
    } else {
      for(const s of [0,1,3]) {
        const w=s===0?W:L;
        const slot=[];

        // Match the curtain wall's existing 16-unit bay grid.
        for(let k=-3;k<3;k++) {
          const u=(k+.5)*32;
          if(abs(u)+1.1<=w-(s===0?6:0))
            slot.push(u);
        }

        const parity=rand(9+s)<.5?0:1;
        const use=slot.filter((u,i)=>!low || i%2===parity);

        // Retain the central fins first when the chunk becomes crowded.
        use.sort((a,b)=>abs(a)-abs(b) || a-b);

        use.forEach((u,i)=>{
          job(i<(low?1:2)?1:4,()=>fin(s,u));
        });
      }
    }

    // Existing parapet towers already have a roof termination.
    if(type!==0) job(2,()=>ledge(H-4,4,3,true));

    // PODIUM COLONNADE

    if(columns && W>=28) {
      job(2,()=>{
        const n=max(1,Math.round((W-26)/20));

        for(const s of [-1,1]) {
          const l=s<0?-W+8:18,
                r=s<0?-18:W-8;

          // Recessed dark soffit under the existing belt course.
          q(P(l,29.5,L),P(r,29.5,L),
            P(r,29.5,L+5.5),P(l,29.5,L+5.5),dark);

          // Equal spacing within each clear side of the entrance.
          for(let j=0;j<n;j++) {
            const u=l+(j+.5)*(r-l)/n;

            shaft(u-1.6,u+1.6,6,30,
                  L+3.4,L+6.6,light,dark);
          }
        }
      });
    }

    // STEPPED CROWNS

    function tier(level) {
      // Footprint insets include the existing two-unit wall setback.
      const inset=level===1?14:30;

      const w=W+2-inset,
            front=L+2-inset,
            rear=level===1?-L+18:-L-2+inset;

      const y=level===1?Y:Y+26,
            t=y+(level===1?26:20);

      const n=3;

      for(let s=0;s<4;s++) {
        // Asymmetric depth keeps the rear equipment zones open.
        const l=s===1?-front:s===3?rear:-w;
        const r=s===1?-rear:s===3?front:w;
        const v=s===0?front:s===2?-rear:w;

        panel(s,l,r,y,t,v,wall);

        const pitch=(r-l)/n,
              half=min(7,pitch*.27);

        // One night-lit window slot per face.
        const lit=floor(rand(40+level*5+s)*n);

        for(let j=0;j<n;j++) {
          const u=l+(j+.5)*pitch;
          panel(s,u-half,u+half,y+3,t-3,
                v+.3,glass,j===lit?1.6:0);
        }
      }

      // Dark flat roof slab.
      q(P(-w,t,front),P(w,t,front),
        P(w,t,rear),P(-w,t,rear),roof);
    }

    if(type===3 || type===4) {
      job(2,()=>tier(1));

      if(!low && H>240)
        job(3,()=>tier(2));
    }

    // SKYLINE SIGN
    // Abstract block shapes only, with a dark braced support frame.

    if(H>=240 && rand(2)<.3) {
      job(2,()=>{
        const n=low?3:4+floor(rand(3)*3),
              half=(n-1)*5+4;

        const c=rand(4)<.5?0xf29a8e:0xe0a83a,
              v=L-2;

        // Fourteen-unit uprights.
        for(const s of [-1,1]) {
          panel(0,s*half-.8,s*half+.8,Y,Y+14,v,steel);
        }

        // Horizontal steel rails.
        for(const h of [2,12]) {
          panel(0,-half,half,Y+h,Y+h+1.3,v+.1,steel);
        }

        // Inward-sloping lattice braces.
        if(!low) {
          for(const s of [-1,1]) {
            q(P(s*half-.85,Y,v-.15),
              P(s*half+.85,Y,v-.15),
              P(.85,Y+13,v-.15),
              P(-.85,Y+13,v-.15),steel);
          }
        }

        const ring=floor(rand(6)*n);

        for(let i=0;i<n;i++) {
          const x=(i-(n-1)/2)*10;

          const block=(l,r,b,t)=>{
            panel(0,x+l,x+r,Y+3+b,Y+3+t,v+.4,c,2);
          };

          if(!low && i===ring) {
            // Hollow rectangular character.
            block(-3.5,-1.3,0,10);
            block(1.3,3.5,0,10);
            block(-1.3,1.3,0,2.3);
            block(-1.3,1.3,7.7,10);
          } else {
            const kind=floor(rand(20+i)*3);

            if(kind===0) {
              block(-2.8,2.8,0,10);
            } else if(kind===1) {
              block(-3.5,-.8,0,10);
              block(-.8,3.5,0,2.6);
            } else {
              block(-1.4,1.4,0,7.4);
              block(-3.5,3.5,7.4,10);
            }
          }
        }
      });
    }
  }

  // DETERMINISTIC BUDGET ALLOCATION
  // 0 lighting and beacons
  // 1 primary facade relief
  // 2 cornices, podiums, first crowns and skyline signs
  // 3 second crowns
  // 4 remaining facade relief

  jobs.sort((a,b)=>
    a.pass-b.pass ||
    a.owner.rank-b.owner.rank ||
    a.owner.cx-b.owner.cx ||
    a.owner.cz-b.owner.cz ||
    a.owner.seed-b.owner.seed ||
    a.index-b.index
  );

  for(const job of jobs) {
    const o=job.owner,n=D.p.length;

    if(n+18>chunkEnd) break;
    if(o.used+18>towerCap) continue;

    job.draw();

    const added=D.p.length-n;

    // Roll back complete features only. Preserve the existing batch.
    if(D.p.length>chunkEnd || o.used+added>towerCap) {
      D.p.length=D.n.length=D.c.length=n;
      D.f.length=n/3*2;
    } else {
      o.used+=added;
    }
  }
}
/*TD1*/
function leveeBank(
  bins, x0, z0, dx, dz, T = 32,
  capStart = false, capEnd = false
) {
  const L = Math.hypot(dx, dz);
  if (!(T > 0) || !Number.isFinite(L + T)) {
    throw new RangeError("Invalid levee strip size");
  }
  if (!L) return bins;

  const ux = dx / L, uz = dz / L;
  const count = Math.max(1, Math.round(12 * L / T));
  const paving = [0xa9a293, 0xaba495, 0xada697];
  const grass = [
    0x849151, 0x818e50, 0x7e8b4e, 0x7b884c,
    0x798449, 0x777f48, 0x757a48
  ];
  const stone = [0x827c71, 0x706e68, 0x948c7d, 0x777872, 0x625f59];
  const wet = [0x555652, 0x65635b, 0x4d504d, 0x5b5e59];

  function tri(color, a, b, c) {
    let p = bins.get(color);
    if (!p) bins.set(color, p = []);
    p.push(...a, ...b, ...c);
  }

  function section(i) {
    const x = x0 + i * dx / count, z = z0 + i * dz / count;
    let seed = Math.imul(Math.round(x * 64), 73856093) ^
               Math.imul(Math.round(z * 64), 19349663);

    function rand() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    const jitter = (i === count || i % 12 === 0) ? 0 : 0.13 * L / count;

    function at(u, y, s = 0) {
      return [x + ux * s - uz * u * T, y, z + uz * s + ux * u * T];
    }

    const foot = 0.150 + 0.016 * rand();
    const mid = 0.196 + 0.016 * rand();
    const water = 0.240 + 0.016 * rand();
    const row = [at(-0.25, 0)];

    for (let k = 1; k < 4; k++) {
      const u = -0.25 + (k + 0.32 * (rand() - 0.5)) / 16;
      row.push(at(u, 0, jitter * (2 * rand() - 1)));
    }
    row.push(at(0, 0));

    const bend = 0.60 + 0.30 * rand();
    for (let k = 1; k < 5; k++) {
      const t = (k + 0.36 * (rand() - 0.5)) / 5;
      const y = -0.80 * t * t * (1 + bend * (1 - t));
      row.push(at(foot * t, y, jitter * (2 * rand() - 1)));
    }

    row.push(at(foot, -0.80), at(mid, -1.15),
             at(water, -1.50), at(0.290, -1.72));

    return { row, rand };
  }

  function closeBankEnd(row, start) {
    const crest = row[4];
    const base = [crest[0], -1.72, crest[2]];

    for (let j = 4; j < row.length - 1; j++) {
      const a = row[j], b = row[j + 1];
      const color = a[1] <= -1.15 ? 0x505449 : 0x746f63;

      if (start) {
        tri(color, b, a, base);
      } else {
        tri(color, a, b, base);
      }
    }
  }

  let left = section(0);

  if (capStart) {
    closeBankEnd(left.row, true);
  }

  for (let i = 1; i <= count; i++) {
    const right = section(i);
    const rand = right.rand;

    for (let j = 0; j < left.row.length - 1; j++) {
      const a = left.row[j], b = left.row[j + 1];
      const c = right.row[j + 1], d = right.row[j];

      if (j < 9) {
        const tint = Math.floor(3 * rand());
        const color = j < 4 ? paving[tint] : grass[j - 4 + tint];

        if (rand() < 0.5) {
          tri(color, a, b, c);
          tri(color, a, c, d);
        } else {
          tri(color, a, b, d);
          tri(color, b, c, d);
        }

        continue;
      }

      const palette = j === left.row.length - 4 ? stone : wet;
      const color = palette[Math.floor(rand() * palette.length)];
      const u = 0.28 + 0.44 * rand();
      const v = 0.30 + 0.40 * rand();

      const peak = a.map((value, k) =>
        (1 - u) * ((1 - v) * value + v * b[k]) +
        u * ((1 - v) * d[k] + v * c[k])
      );

      peak[1] += 0.09 + 0.15 * rand();

      tri(color, a, b, peak);
      tri(color, b, c, peak);
      tri(color, c, d, peak);
      tri(color, d, a, peak);
    }

    left = right;
  }

  if (capEnd) {
    closeBankEnd(left.row, false);
  }

  return bins;
}

function quayBank(bins, x0, z0, dx, dz, T = 32) {
  const L = Math.hypot(dx, dz);

  if (!(T > 0) || !Number.isFinite(L + T)) {
    throw new RangeError("Invalid quay size");
  }

  if (!L) return bins;

  const ux = dx / L;
  const uz = dz / L;
  const nx = -uz;
  const nz = ux;

  const count = 2 * Math.max(1, Math.round(5 * L / T));
  const step = L / count;
  const joint = Math.min(0.004 * T, step * 0.2);

  const origin = Math.round(
    (x0 * ux + z0 * uz) / step
  );

  const lane = Math.round(
    (x0 * nx + z0 * nz) / T
  );

  const paving = [
    0x958f81,
    0xa29b8d,
    0x999486,
    0xaaa18f,
    0x9d9586
  ];

  const coping = [
    0xb5ac98,
    0xaba390,
    0xbab19d,
    0xaca695,
    0xb2a692
  ];

  const blocks = [
    0x817b6f,
    0x716f65,
    0x8a8171,
    0x77776c,
    0x7c7567
  ];

  const damp = [
    0x58594e,
    0x606052,
    0x505449,
    0x5b594e
  ];

  function pick(palette, block, course) {
    let h =
      Math.imul(block, 73856093) ^
      Math.imul(lane, 19349663) ^
      Math.imul(course, 83492791);

    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);

    return palette[
      ((h ^ (h >>> 16)) >>> 0) % palette.length
    ];
  }

  function column(s) {
    const x = x0 + s * ux;
    const z = z0 + s * uz;

    const lip = -0.085 * Math.min(
      1,
      s / step,
      (L - s) / step
    );

    const tide =
      -1.30 +
      0.06 * Math.sin(x * 0.41 + z * 0.29);

    function at(u, y) {
      return [
        x + nx * u * T,
        y,
        z + nz * u * T
      ];
    }

    return [
      at(-0.250, 0),
      at(-0.186, 0),
      at(-0.181, 0),
      at(-0.116, 0),
      at(-0.111, 0),
      at(-0.008, 0),
      at(0, lip),
      at(0, -0.36),
      at(0, -0.42),
      at(0, -0.98),
      at(0, -1.04),
      at(0, tide),
      at(0, -1.72)
    ];
  }

  function band(color, a, b, j) {
    let p = bins.get(color);

    if (!p) {
      p = [];
      bins.set(color, p);
    }

    p.push(
      ...a[j],
      ...a[j + 1],
      ...b[j + 1],
      ...a[j],
      ...b[j + 1],
      ...b[j]
    );
  }

  const mortar = 0x706b61;
  const shadow = 0x46473f;

  let a = column(0);

  for (let i = 0; i < count; i++) {
    const b = column(i * step + joint);

    const c = column(
      i === count - 1 ? L : (i + 1) * step
    );

    const k = origin + i;
    const even = Math.floor(k / 2);
    const odd = Math.floor((k + 1) / 2);

    const cap = pick(coping, even, 3);

    const colors = [
      pick(paving, even, 1),
      mortar,
      pick(paving, odd, 2),
      mortar,
      cap,
      cap + 0x0b0a08,
      cap - 0x181712,
      shadow,
      pick(blocks, odd, 4),
      shadow,
      pick(damp, even, 5),
      0x3e473f
    ];

    for (let j = 0; j < colors.length; j++) {
      const stagger = j === 2 || j === 8;
      const seam = (k & 1) === (stagger ? 1 : 0);

      const grout = j < 6 ? mortar : shadow;

      band(
        seam ? grout : colors[j],
        a,
        b,
        j
      );

      band(colors[j], b, c, j);
    }

    a = c;
  }

  return bins;
}

function leveeBollards(bins, x0, z0, dx, dz, T = 32, spacing = 3 * T) {
  const length = Math.hypot(dx, dz);

  if (!(T > 0 && spacing > 0) || !Number.isFinite(length + T + spacing)) {
    throw new RangeError("Invalid bollard run or spacing");
  }

  const unit = T / 32;
  const usable = length / unit - 3.6;

  if (usable < 0) return bins;

  const ux = dx / length, uz = dz / length;

  const spans = Math.min(
    Math.round(usable * unit / spacing),
    Math.floor(usable / 3.6)
  );

  const gap = spans ? usable / spans : 0;
  const start = spans ? 1.8 : length / (2 * unit);

  function point(s, h, w) {
    const v = w - 1.8;

    return [
      x0 + unit * (ux * s - uz * v),
      unit * h,
      z0 + unit * (uz * s + ux * v)
    ];
  }

  function tri(color, a, b, c) {
    let p = bins.get(color);
    if (!p) bins.set(color, p = []);
    p.push(...a, ...b, ...c);
  }

  function quad(color, a, b, c, d) {
    tri(color, a, b, c);
    tri(color, a, c, d);
  }

  const profile = [
    [0.00, 1.50, 0x858174],
    [0.60, 1.50, 0x858174],
    [0.82, 1.30, 0x9a9384],
    [0.82, 0.98, 0xaaa18e],
    [1.15, 0.98, 0x59483c],
    [7.90, 0.80, 0x353b3b],
    [8.23, 1.24, 0x292e2d],
    [8.77, 1.24, 0x424744],
    [8.98, 1.04, 0x6e6051]
  ];

  function post(s) {
    let prev = null;

    for (const [h, r, color] of profile) {
      const ring = [];

      for (let k = 0; k < 8; k++) {
        const angle = k * Math.PI / 4;
        const longitudinal = r * Math.cos(angle);
        const lateral = r * Math.sin(angle);

        ring.push(point(s + longitudinal, h, lateral));
      }

      if (prev) {
        for (let k = 0; k < 8; k++) {
          const n = (k + 1) % 8;
          quad(color, prev[k], ring[k], ring[n], prev[n]);
        }
      }

      prev = ring;
    }

    const top = point(s, profile[profile.length - 1][0], 0);

    for (let k = 0; k < 8; k++) {
      tri(0x525753, top, prev[(k + 1) % 8], prev[k]);
    }
  }

  function rope(s0, s1) {
    const sag = Math.min(2.25, (s1 - s0) * 0.024);
    const steps = Math.max(6, Math.ceil((s1 - s0) / 12));

    let prev = null;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const s = s0 + (s1 - s0) * t;
      const h = 7.45 - 4 * sag * t * (1 - t);

      const ring = [];

      for (let k = 0; k < 6; k++) {
        const angle = k * Math.PI / 3;
        const vertical = 0.21 * Math.cos(angle);
        const lateral = 0.21 * Math.sin(angle);

        ring.push(point(s, h + vertical, lateral));
      }

      if (prev) {
        for (let k = 0; k < 6; k++) {
          const n = (k + 1) % 6;
          quad(0xa08b68, prev[k], prev[n], ring[n], ring[k]);
        }
      }

      prev = ring;
    }
  }

  for (let i = 0; i <= spans; i++) {
    const s = start + i * gap;

    post(s);

    if (i < spans) rope(s, s + gap);
  }

  return bins;
}

function riverfrontGround(x0, z0, grp, disp) {
  const X = x0 / T;
  const Z = z0 / T;
  const N = CS / T;
  const Q = T / 4;

  const cell = (x, z) => W.riverCell(x, z);

  const inside = (x, z) =>
    x >= X && x < X + N &&
    z >= Z && z < Z + N;

  let near = false;

  for (let z = Z - 1; !near && z <= Z + N; z++) {
    for (let x = X - 1; x <= X + N; x++) {
      if (cell(x, z) === -1) {
        near = true;
        break;
      }
    }
  }

  if (!near) {
    const plane = new THREE.PlaneGeometry(CS, CS);
    plane.rotateX(-PI / 2);
    return plane;
  }

  const pos = [];
  const uv = [];
  const indices = [];
  const bins = new Map();

  function rect(l, t, r, b) {
    if (r <= l || b <= t) return;

    const i = pos.length / 3;
    const h = CS / 2;

    l -= x0;
    r -= x0;
    t -= z0;
    b -= z0;

    pos.push(
      l - h, 0, t - h,
      l - h, 0, b - h,
      r - h, 0, b - h,
      r - h, 0, t - h
    );

    uv.push(
      l / CS, 1 - t / CS,
      l / CS, 1 - b / CS,
      r / CS, 1 - b / CS,
      r / CS, 1 - t / CS
    );

    indices.push(
      i, i + 1, i + 2,
      i, i + 2, i + 3
    );
  }

  function edge(tx, tz, px, pz, ux, uz) {
    const nx = -uz;
    const nz = ux;

    const side = k =>
      cell(tx + k * ux, tz + k * uz);

    const across = k =>
      cell(tx + k * ux + nx, tz + k * uz + nz);

    const continues = k =>
      side(k) === 1 && across(k) === -1;

    const strip = new Map();

    function meetsQuay(k) {
      const x = tx + k * ux;
      const z = tz + k * uz;
      const other = across(k);

      if (other === 1) {
        return W.isQuay(x + nx, z + nz);
      }

      return other === -1 && W.isQuay(x, z);
    }

    if (W.isQuay(tx, tz)) {
      quayBank(
        strip,
        px,
        pz,
        ux * T,
        uz * T,
        T
      );
    } else {
      leveeBank(
        strip,
        px,
        pz,
        ux * T,
        uz * T,
        T,
        meetsQuay(-1),
        meetsQuay(1)
      );
    }

    const back = [side(-1), across(-1)];
    const next = [side(1), across(1)];

    for (const [color, p] of strip) {
      let out = bins.get(color);

      if (!out) {
        out = [];
        bins.set(color, out);
      }

      for (let i = 0; i < p.length; i += 3) {
        const dx = p[i] - px;
        const dz = p[i + 2] - pz;

        let s = dx * ux + dz * uz;
        let d = dx * nx + dz * nz;

        const first = s < T / 2;
        const [a, b] = first ? back : next;

        const convex = a === -1;
        const concave = b === 1;

        let turn = 0;
        let round = false;

        if (convex && b === -1) {
          turn = -1;
          round = true;
        } else if (!convex && concave) {
          turn = 1;
          round = true;
        } else if (convex) {
          turn = d < 0 ? -1 : (concave ? 1 : 0);
        }

        if (turn) {
          const w = 1 - 2 * Math.min(s, T - s) / T;
          const m = turn * d;

          const bend = round
            ? (T / 2 - m) * 0.25 *
              Math.max(0, Math.min(1, 1 + d / Q)) *
              w * w
            : 0;

          s += (first ? 1 : -1) * (m * w + bend);
          d += turn * bend;
        }

        out.push(
          px + s * ux + d * nx,
          p[i + 1],
          pz + s * uz + d * nz
        );
      }
    }

    if (inside(tx - ux, tz - uz) && continues(-1)) {
      return;
    }

    let lo = 0;
    let hi = 1;

    while (continues(lo - 1)) lo--;
    while (continues(hi)) hi++;

    if (hi - lo < 2) return;

    const start = (lo + 0.5) * T;
    const len = (hi - lo - 1) * T;

    const posts = new Map();

    leveeBollards(
      posts,
      px + ux * start,
      pz + uz * start,
      ux * len,
      uz * len,
      T
    );

    for (const [color, p] of posts) {
      for (let i = 0; i < p.length; i += 9) {
        const px2 = (
          p[i] +
          p[i + 3] +
          p[i + 6]
        ) / (3 * T);

        const pz2 = (
          p[i + 2] +
          p[i + 5] +
          p[i + 8]
        ) / (3 * T);

        if (!inside(px2, pz2)) continue;

        let out = bins.get(color);

        if (!out) {
          out = [];
          bins.set(color, out);
        }

        out.push(...p.slice(i, i + 9));
      }
    }
  }

  for (let z = Z; z < Z + N; z++) {
    for (let x = X; x < X + N; x++) {
      const type = cell(x, z);

      if (type === -1) continue;

      const l = x * T;
      const t = z * T;
      const r = l + T;
      const b = t + T;

      const n = cell(x, z - 1);
      const s = cell(x, z + 1);
      const w = cell(x - 1, z);
      const e = cell(x + 1, z);

      const north = type === 1 && n === -1;
      const south = type === 1 && s === -1;
      const west = type === 1 && w === -1;
      const east = type === 1 && e === -1;

      if (north) edge(x, z, r, t, -1, 0);
      if (south) edge(x, z, l, b, 1, 0);
      if (west) edge(x, z, l, t, 0, 1);
      if (east) edge(x, z, r, b, 0, -1);

      const nw =
        n === 1 &&
        w === 1 &&
        cell(x - 1, z - 1) === -1;

      const ne =
        n === 1 &&
        e === 1 &&
        cell(x + 1, z - 1) === -1;

      const sw =
        s === 1 &&
        w === 1 &&
        cell(x - 1, z + 1) === -1;

      const se =
        s === 1 &&
        e === 1 &&
        cell(x + 1, z + 1) === -1;

      const a = west ? l + Q : l;
      const c = east ? r - Q : r;

      if (nw || ne || sw || se) {
        if (!north) {
          rect(
            nw ? l + Q : a,
            t,
            ne ? r - Q : c,
            t + Q
          );
        }

        rect(a, t + Q, c, b - Q);

        if (!south) {
          rect(
            sw ? l + Q : a,
            b - Q,
            se ? r - Q : c,
            b
          );
        }
      } else {
        rect(
          a,
          north ? t + Q : t,
          c,
          south ? b - Q : b
        );
      }
    }
  }

  if (bins.size) {
    let size = 0;

    for (const p of bins.values()) {
      size += p.length;
    }

    const xyz = new Float32Array(size);
    const rgb = new Float32Array(size);

    let offset = 0;

    for (const [color, p] of bins) {
      xyz.set(p, offset);

      const c = new THREE.Color(color);

      for (let i = 0; i < p.length; i += 3) {
        rgb[offset++] = c.r;
        rgb[offset++] = c.g;
        rgb[offset++] = c.b;
      }
    }

    const geo = new THREE.BufferGeometry();

    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(xyz, 3)
    );

    geo.setAttribute(
      'color',
      new THREE.BufferAttribute(rgb, 3)
    );

    geo.computeVertexNormals();

    const mat = new THREE.MeshLambertMaterial({
      vertexColors: true
    });

    const mesh = new THREE.Mesh(geo, mat);

    mesh.receiveShadow = true;

    grp.add(mesh);
    disp.push(geo, mat);
  }

  if (!indices.length) return null;

  const gg = new THREE.BufferGeometry();

  gg.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(pos, 3)
  );

  gg.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(uv, 2)
  );

  gg.setIndex(indices);
  gg.computeVertexNormals();

  return gg;
}
function syncProps84(grp) {
  const u = grp.userData;
  if (!u.props84 || u.rev84 === G.propRev84) return;
  for (const v of u.props84) {
    if (v.hidden === v.p.broken) continue;
    const hide = v.p.broken;
    for (const r of v.spans) {
      const {attr,lo,hi} = r, a = attr.array;
      if (hide) {
        r.saved = a.slice(lo,hi);
        if (r.zero) a.fill(0,lo,hi);
        else for (let i=lo+3; i<hi; i++) a[i] = a[i-3];
      } else {
        a.set(r.saved,lo);
        r.saved = null;
      }
      if (attr.addUpdateRange) attr.addUpdateRange(lo,hi-lo);
      attr.needsUpdate = true;
    }
    v.hidden = hide;
  }
  u.rev84 = G.propRev84;
}

function buildChunk(cx, cy) {
  const grp = new THREE.Group(), x0 = cx * CS, z0 = cy * CS, x1 = x0 + CS, z1 = z0 + CS, disp = [];
  const gcv = W.renderGround(cx, cy, Math.round((G.lowSpec ? 384 : G.coarse ? 512 : 768) * T / 32)); try { if (window.G3T && G3T.groundDecor) G3T.groundDecor(gcv, cx, cy, W); } catch (e) { console.error('groundDecor ' + e.message); } try { if (typeof groundCorners === 'function') groundCorners(gcv.getContext('2d'), gcv.width / CS, { x0, z0, size: CS, T, R: KERB_R, tileAt: (a, b) => W.tileAt(a, b), districtAt: (a, b) => W.districtAt(a, b) }); } catch (e) { console.error('groundCorners ' + e.message); } try { if (typeof groundShade === 'function') { const gb = []; for (const b of W.buildings) { if (b.kind === 'dome' || b.kind === 'pavilion') continue; if ((b.x + b.w) * T < x0 - 40 || b.x * T > x1 + 40 || (b.y + b.h) * T < z0 - 40 || b.y * T > z1 + 40) continue; gb.push(Object.assign({}, b, { H: bHeight(b).h })); } groundShade(gcv.getContext('2d'), gcv.width / CS, { x0, z0, size: CS, T, buildings: gb, tileAt: (a, b) => W.tileAt(a, b) }); } } catch (e) { console.error('groundShade ' + e.message); } const gg = riverfrontGround(x0, z0, grp, disp); if (gg) { const tex = new THREE.CanvasTexture(gcv); tex.anisotropy = G.lowSpec ? 4 : 8; tex.encoding = THREE.sRGBEncoding; const gm = groundMat(tex, gcv.width); const ground = new THREE.Mesh(gg, gm); ground.receiveShadow = true; ground.position.set(x0 + CS / 2, 0, z0 + CS / 2); grp.add(ground); disp.push(tex, gg, gm); }
  const LB = labelInit() ? { day: { p: [], n: [], c: [], uv: [] }, lit: { p: [], n: [], c: [], uv: [] } } : null;
  const azN = newBatch();   // garden shrubs: near-only
  const batches = new Map(), get = k => { let b = batches.get(k); if (!b) { b = newBatch(); b.uv = []; batches.set(k, b); } return b; }, props = newBatch();
  for (const b of W.buildings) { const bx = (b.kind === 'dome' ? b.cx : (b.x + b.w / 2) * T), bz = (b.kind === 'dome' ? b.cy : (b.y + b.h / 2) * T); if (bx < x0 || bx >= x1 || bz < z0 || bz >= z1) continue; addBuilding(get, b, props, azN); if (b.lm || b.momHouse84 === true || (b.sign && (b.kind === 'store' || b.kind === 'townhouse' || b.kind === 'tower' || b.kind === 'shed'))) { if (!(LB && addLabelSign(LB, b))) addSign(grp, b); } }
  // By Stage Two (1993) the Fair's perimeter wall and monorail are long gone (the grounds are now
  // the Convention Center), so skip baking this leftover Fair-era structure on the new map only.
  if (!(G.era93 && G.era93())) { buildWonderwall(x0, z0, x1, z1, grp, props); buildMonorail84(x0, z0, x1, z1, props); }
  buildBeauventBeach(x0, z0, x1, z1, grp, props);
  addKerbs(get('all|plain'), cx, cy);
  for (const [k, B] of batches) { if (!B.p.length) continue; const [kind, part] = k.split('|'); const g = batchGeo(B); const mat = kind === 'roof' ? roofMat(part) : kind === 'iron' ? ironMat : part === 'plain' ? propMat : wallMat(kind, part); grp.add(shad(new THREE.Mesh(g, mat))); disp.push(g); }
  // props: trees, lamps, tombs, statue, boats, wheel
  const views84 = [], lamps84 = new Map(), tried84 = new Set();

  function view84(id,kind,x,y) {
    const v = {id,kind,x,y,spans:[],hidden:false};
    views84.push(v);
    return v;
  }

  function span84(v,b,lo) {
    if (b.p.length <= lo) return;
    const r = {lo,hi:b.p.length};
    v.spans.push(r);
    (b.spans84 || (b.spans84 = [])).push(r);
  }

  const M = window.G3M; let qn = null; const glow = [], lodN = azN, lodF = newBatch();   // trees and lamps: a near and a far version, one of them drawn
  if (M) {
    for (const t of W.trees) if (t.x >= x0 && t.x < x1 && t.y >= z0 && t.y < z1) { try { const tr = t.k === 0 ? t.r * .62 : t.r * .8, sd = Math.abs((t.x * 7 + t.y) | 0), tm = at(t.x, 0, t.y, t.k === 0 ? (sd % 2) * PI + ((sd >> 1) % 5 - 2) * .09 : sd % 6); if (t.k === 0) { bake(M.oak(t.r, sd >> 1), lodN, tm); bake(M.oak(t.r, sd >> 1, 1), lodF, tm); } else bake(t.k === 1 ? M.cypress(tr, sd) : M.palm(tr, sd), props, tm); } catch (e) {} }
    for (const l of W.lamps) if (l.x >= x0 && l.x < x1 && l.y >= z0 && l.y < z1 && W.districtAt(l.x + 40, l.y + 40) !== 16 && !W.solidPx(l.x, l.y)) {
      const n84 = lodN.p.length, f84 = lodF.p.length;
      const fn84 = lodN.f.length, ff84 = lodF.f.length;
      try {
        bake(M.lamp(), lodN, at(l.x, 0, l.y));
        bake(M.lamp(1), lodF, at(l.x, 0, l.y));
        if (lodN.p.length <= n84 || lodF.p.length <= f84) throw Error('empty lamp');
      } catch (e) {
        for (const [b,k,m] of [[lodN,n84,fn84],[lodF,f84,ff84]]) {
          b.p.length = b.n.length = b.c.length = k;
          b.f.length = m;
        }
        continue;
      }
      const v84 = view84('lamp:'+l.x+','+l.y,'lamp',l.x,l.y);
      span84(v84,lodN,n84);
      span84(v84,lodF,f84);
      lamps84.set(glow.length,v84);
      glow.push(l.x, l.y, 38);
    }
    const tx0 = Math.floor(x0 / T), ty0 = Math.floor(z0 / T);
    for (let ty = ty0; ty < ty0 + CS / T; ty++) for (let tx = tx0; tx < tx0 + CS / T; tx++) if (W.tileAt(tx, ty) === TT.TOMB) { try { bake(W.zone[W.idx(tx, ty)] === W.DZ.square ? M.statue() : M.tomb(), props, at((tx + .5) * T, 0, (ty + .5) * T, W.zone[W.idx(tx, ty)] === W.DZ.square ? 0 : ((tx + ty) % 2) * PI / 2)); } catch (e) {} }
    for (const d of W.decor) if (d.x >= x0 && d.x < x1 && d.y >= z0 && d.y < z1) { try { if (d.k === 'boat') bake(M.boat(d.c), props, at(d.x, -1, d.y, PI / 2)); else if (d.k === 'steamboat') bake(M.steamboat(), props, at(d.x, -1, d.y, d.a || 0)); else if (d.k === 'chair') bake(M.chair(), props, at(d.x, 0, d.y, .6)); else if (d.k === 'wheel' && !(G.era93 && G.era93())) { const f = M.ferris(); f.position.set(d.x, 0, d.y); f.rotation.y = .5; toonTree(f); grp.add(f); ferris.push(f); grp.userData.ferris = f; } } catch (e) {} }
  }
  try { if (typeof streetDressing === 'function') { const sdEnv = { label: LB ? (text, style, bl, br, tr, tl, seed) => labelQuad(LB, text, style, bl, br, tr, tl, seed) : null, streetAt: (x, z) => W.streetAt(x, z), signs: (window.FLAVOR && FLAVOR.signs) || {}, short: (t, n) => (window.GPTLABEL ? GPTLABEL.short(t, n) : String(t).toUpperCase().slice(0, n || 7)), x0, z0, x1, z1, T, low: !!G.lowSpec, tileAt: (a, b) => W.tileAt(a, b), districtAt: (a, b) => W.districtAt(a, b), RAIL: W.RAIL, lamps: W.lamps.filter(l => l.x >= x0 - 40 && l.x < x1 + 40 && l.y >= z0 - 40 && l.y < z1 + 40), buildings: W.buildings.filter(b => { if (b.kind === 'dome') return false; const bx = (b.x + b.w / 2) * T, bz = (b.y + b.h / 2) * T; return bx >= x0 && bx < x1 && bz >= z0 && bz < z1; }).map(b => { const bh = bHeight(b); return Object.assign({}, b, { H: bh.h, roofY: bh.h + (b.kind === 'tower' && (b.seed >>> 0) % 5 === 0 ? 8 : 0), flat: !bh.K.pitch && b.kind !== 'pavilion' && b.kind !== 'cathedral' }); }) };
sdEnv.tryProp84 = (id,kind,x,y,run) => {
  tried84.add(id);
  const start = props.p.length;
  const labels = LB && kind === 'sign' ? [LB.day,LB.lit] : [];
  const before = labels.map(b=>b.p.length);
  let ok = false;
  try { ok = run(); }
  finally {
    if (!ok) labels.forEach((b,i)=>{
      b.p.length = b.n.length = b.c.length = before[i];
      b.uv.length = before[i] / 3 * 2;
    });
  }
  if (ok && props.p.length > start) {
    const v = view84(id,kind,x,y);
    span84(v,props,start);
    labels.forEach((b,i)=>span84(v,b,before[i]));
  }
  return ok;
};
sdEnv.yardProp84 = (id,kind,N,start) => {
  if (N.p.length <= start) return;
  const p = N.p;
  let x = Infinity, z = Infinity, X = -Infinity, Z = -Infinity;
  for (let i=start; i<p.length; i+=3) {
    x = Math.min(x,p[i]); X = Math.max(X,p[i]);
    z = Math.min(z,p[i+2]); Z = Math.max(Z,p[i+2]);
  }
  span84(view84(id,kind,(x+X)/2,(z+Z)/2),N,start);
};
const sdr = streetDressing(props, sdEnv); if (sdr && sdr.neon) for (const q of sdr.neon.slice(0, 10)) glow.push(q[0], q[1], -(q[2] || 0xff4fa3)); try { if (typeof quarterNight === 'function') qn = quarterNight({ T, low: !!G.lowSpec, buildings: sdEnv.buildings, districtAt: (a, b) => W.districtAt(a, b), D: props }); } catch (e) { qn = null; console.error('quarterNight ' + e.message); } try { if (typeof yardDressing === 'function') yardDressing(lodN, sdEnv); } catch (e) { console.error('yardDressing ' + e.message); }  try { if (typeof towerDressing === 'function') towerDressing(props, sdEnv); } catch (e) { console.error('towerDressing ' + e.message); } try { if (typeof towerStreet === 'function') towerStreet(props, lodN, sdEnv); } catch (e) { console.error('towerStreet ' + e.message); } } } catch (e) { console.error('dressing ' + e.message); }
  for (const b of W.buildings) if (b.lm) { const bx = (b.x + b.w / 2) * T, bz = (b.y + b.h / 2) * T; if (bx >= x0 && bx < x1 && bz >= z0 && bz < z1) { const L = W.LOC[b.lm]; if (L) glow.push(L.x, L.y, -0xff4fa3); } }
  if (lodN.p.length) { const mk = b => { const g = batchGeo(b), m = shad(new THREE.Mesh(g, propFadeMat || propMat)); grp.add(m); disp.push(g); return m; }; grp.userData.lod = [mk(lodN), mk(lodF)]; }
  if (props.p.length) { const g = batchGeo(props); grp.add(shad(new THREE.Mesh(g, propFadeMat || propMat))); disp.push(g); }
  const qp = (qn && qn.pools) || [], qc = (qn && qn.cards) || [];
  if (glow.length || qp.length || qc.length) { const B = newBatch(); B.uv = []; const c = new THREE.Color(), nr = (qn && qn.neon && qn.neon.r) || 70, nk = (qn && qn.neon && qn.neon.k) || 1.1;
    for (const q of qp.slice(0, 60)) { const ux = q[7] * q[2], uz = -q[6] * q[2], vx = q[6] * q[3], vz = q[7] * q[3]; c.set(q[4]).multiplyScalar(q[5] * 1.9); pushQuad(B, [q[0] - ux + vx, .64, q[1] - uz + vz], [q[0] + ux + vx, .64, q[1] + uz + vz], [q[0] + ux - vx, .64, q[1] + uz - vz], [q[0] - ux - vx, .64, q[1] - uz - vz], 0, 1, 0, c, 0, 0, 1, 1); }   // warm window and door spill (Astra's quarterNight)
    for (const q of qc.slice(0, 40)) { const ux = q[8] * q[3], uz = -q[7] * q[3]; c.set(q[5]).multiplyScalar(q[6] * 1.5); pushQuad(B, [q[0] - ux, q[1] - q[4], q[2] - uz], [q[0] + ux, q[1] - q[4], q[2] + uz], [q[0] + ux, q[1] + q[4], q[2] + uz], [q[0] - ux, q[1] + q[4], q[2] - uz], q[7], 0, q[8], c, 0, 0, 1, 1); }
    for (let i = 0; i < glow.length; i += 3) { const start84 = B.p.length; const gx = glow[i], gz = glow[i + 1], neon = glow[i + 2] < 0, r = neon ? nr : 85; c.set(neon ? -glow[i + 2] : 0xff9a3c).multiplyScalar(neon ? nk : 1.15); pushQuad(B, [gx - r, .6, gz + r], [gx + r, .6, gz + r], [gx + r, .6, gz - r], [gx - r, .6, gz - r], 0, 1, 0, c, 0, 0, 1, 1); if (!neon) { const s = 17, y = 33.5; c.set(0xffb060); pushQuad(B, [gx - s, y - s, gz], [gx + s, y - s, gz], [gx + s, y + s, gz], [gx - s, y + s, gz], 0, 0, 1, c, 0, 0, 1, 1); pushQuad(B, [gx, y - s, gz + s], [gx, y - s, gz - s], [gx, y + s, gz - s], [gx, y + s, gz + s], 1, 0, 0, c, 0, 0, 1, 1); if (lamps84.has(i)) span84(lamps84.get(i),B,start84); } } const g = batchGeo(B); const m = new THREE.Mesh(g, glowMat); m.renderOrder = 2; grp.add(m); disp.push(g); if (streakMat) { const sg = streakGeo(glow), sm = new THREE.Mesh(sg, streakMat); sm.frustumCulled = false; sm.renderOrder = 2; grp.add(sm); disp.push(sg); grp.userData.streak = sm; for (const [i84,v84] of lamps84) { v84.spans.push({attr:sg.attributes.uv,lo:i84 * 4,hi:i84 * 4+12,zero:true}); v84.spans.push({attr:sg.attributes.color,lo:i84 * 6,hi:i84 * 6+18,zero:true}); } } }
  if (LB) for (const k of ['day', 'lit']) if (LB[k].p.length) { const g = batchGeo(LB[k]), m = new THREE.Mesh(g, k === 'lit' ? labelLit : labelMat); m.renderOrder = 1; grp.add(m); disp.push(g); (grp.userData.lbl || (grp.userData.lbl = [])).push(m); m.userData.lit = k === 'lit'; }
  grp.userData.disp = disp; grp.userData.cx = x0 + CS / 2; grp.userData.cz = z0 + CS / 2;
  grp.userData.tried84 = tried84;
  grp.userData.props84 = views84.filter(v=>v.spans.length && v.spans.every(r=>r.attr));
  for (const v of grp.userData.props84) v.p = G.bindProp84(v.id,v.kind,v.x,v.y);
  if (G.propTried84) for (const id of tried84) G.propTried84.add(id);
  syncProps84(grp);
  scene.add(grp); return grp;
}
/* ground: sharp-bilinear texel edges near the camera (Astra) */
/*GM0*/
function groundMat(tex, res) {
  const m = new THREE.MeshLambertMaterial({ map: tex });
  const detail = groundDetail;

  // Three r149 requests OES_standard_derivatives on WebGL1.
  m.extensions = Object.assign({}, m.extensions, {
    derivatives: true
  });

  m.onBeforeCompile = function (sh, r) {
    let actualRes = res;

    // WebGL1 resizes NPOT textures requiring mipmaps to POT.
    // Snap against the uploaded texture's texel grid.
    if (r && r.capabilities && !r.capabilities.isWebGL2) {
      const needsPOT =
        tex.wrapS !== THREE.ClampToEdgeWrapping ||
        tex.wrapT !== THREE.ClampToEdgeWrapping ||
        (tex.minFilter !== THREE.LinearFilter &&
         tex.minFilter !== THREE.NearestFilter);

      if (needsPOT && !THREE.MathUtils.isPowerOfTwo(res)) {
        actualRes = THREE.MathUtils.floorPowerOfTwo(res);
      }
    }

    sh.uniforms.uGroundRes = { value: actualRes };

    if (detail) {
      sh.uniforms.uDetail = { value: detail };
    }

    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <common>',
      `
#include <common>
uniform float uGroundRes;
${detail ? 'uniform sampler2D uDetail;' : ''}

vec2 sharpGroundUV(vec2 uv) {
#if defined(GL_OES_standard_derivatives) || __VERSION__ >= 300
  // Screen-pixel footprint measured in source texels.
  vec2 footprint = fwidth(uv) * uGroundRes;
  float width = max(footprint.x, footprint.y);

  // Preserve original UVs and implicit mip derivatives
  // once either axis is minified.
  float w = clamp(width, 0.03125, 1.0);

  vec2 p = uv * uGroundRes;

  // Integer coordinates are texel boundaries.
  // Half-integer coordinates are texel centres.
  vec2 edge = floor(p + 0.5);
  vec2 delta = p - edge;

  // Compress bilinear interpolation into a one-pixel
  // transition centred on each texel boundary.
  vec2 snapped = clamp(delta / w, -0.5, 0.5);

  // At w == 1 the correction is exactly zero.
  return uv + (snapped - delta) / uGroundRes;
#else
  return uv;
#endif
}
`
    );

    // Reuse r149's actual map chunk, changing only the UV.
    // Preserves its colour decoding, video handling and alpha.
    const mapChunk = THREE.ShaderChunk.map_fragment.replace(
      /texture2D\s*\(\s*map\s*,\s*vUv\s*\)/g,
      'texture2D( map, sharpGroundUV( vUv ) )'
    );

    const detailChunk = detail ? `
diffuseColor.rgb *=
  mix(vec3(1.0),
      texture2D(uDetail, vUv * 14.0).rgb * 1.55, 0.85) *
  mix(vec3(1.0),
      texture2D(uDetail, vUv * 2.3 + 0.37).rgb * 1.55, 0.35);
` : '';

    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <map_fragment>',
      mapChunk + '\n' + detailChunk
    );
  };

  const result = toonify(m);

  // Separate shader programs for detail and no-detail variants.
  const previousKey = result.customProgramCacheKey.bind(result);
  result.customProgramCacheKey = function () {
    return previousKey() + '|sharpGround1|' + (detail ? 1 : 0);
  };

  return result;
}
/*GM1*/
const kC = new THREE.Color(), kD = new THREE.Color();
const KERB_R = 24;
function addKerbs(B, cx, cy) { // raised kerb stones wherever a banquette meets the roadway (runs merged)
  const tx0 = Math.floor(cx * CS / T), ty0 = Math.floor(cy * CS / T), n = CS / T, H = 1.5, Wd = 2.4; kC.set(0xc4beb0); kD.set(0x8f897c);
  const isW = (x, y) => { const t = W.tileAt(x, y); return t === TT.WALK || t === TT.PLAZA; }, isR = (x, y) => W.tileAt(x, y) === TT.ROAD;
  const cut = new Map(); try { if (typeof cornerKerbs === 'function') for (const q of cornerKerbs({ T, R: KERB_R, low: !!G.lowSpec, i0: tx0, j0: ty0, i1: tx0 + n - 1, j1: ty0 + n - 1, tileAt: (a, b) => W.tileAt(a, b), quad: (a, b, c, d, nx, ny, nz, top) => pushQuad(B, a, b, c, d, nx, ny, nz, top ? kC : kD, 0, 0, 1, 1) }) || []) cut.set(q[0] + ',' + q[1] + ',' + q[2] + ',' + q[3], q[4]); } catch (e) { console.error('cornerKerbs ' + e.message); }   // curb returns (Astra); straight runs are cut back to meet them
  const cr = (i, j, sx, sz) => cut.get(i + ',' + j + ',' + sx + ',' + sz) || 0;
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const horiz = dy !== 0;
    for (let a = 0; a < n; a++) { let run = -1; for (let b = 0; b <= n; b++) { const tx = horiz ? tx0 + b : tx0 + a, ty = horiz ? ty0 + a : ty0 + b, ok = b < n && isW(tx, ty) && isR(tx + dx, ty + dy);
        if (ok && run < 0) run = b; else if (!ok && run >= 0) { const s0 = run, s1 = b; run = -1;
          if (horiz) { const X0 = (tx0 + s0) * T + cr(tx0 + s0, ty0 + a, -1, dy), X1 = (tx0 + s1) * T - cr(tx0 + s1 - 1, ty0 + a, 1, dy), z = (ty0 + a + (dy > 0 ? 1 : 0)) * T, zi = z - dy * Wd; if (dy < 0) { pushQuad(B, [X1, 0, z], [X0, 0, z], [X0, H, z], [X1, H, z], 0, 0, -1, kD, 0, 0, 1, 1); pushQuad(B, [X0, H, z], [X0, .05, zi + 4 * -dy * 0 ], [X1, .05, zi], [X1, H, z], 0, 1, 0, kC, 0, 0, 1, 1); } else { pushQuad(B, [X0, 0, z], [X1, 0, z], [X1, H, z], [X0, H, z], 0, 0, 1, kD, 0, 0, 1, 1); pushQuad(B, [X0, H, z], [X1, H, z], [X1, .05, zi], [X0, .05, zi], 0, 1, 0, kC, 0, 0, 1, 1); } }
          else { const Z0 = (ty0 + s0) * T + cr(tx0 + a, ty0 + s0, dx, -1), Z1 = (ty0 + s1) * T - cr(tx0 + a, ty0 + s1 - 1, dx, 1), x = (tx0 + a + (dx > 0 ? 1 : 0)) * T, xi = x - dx * Wd; if (dx < 0) { pushQuad(B, [x, 0, Z0], [x, 0, Z1], [x, H, Z1], [x, H, Z0], -1, 0, 0, kD, 0, 0, 1, 1); pushQuad(B, [x, H, Z0], [x, H, Z1], [xi, .05, Z1], [xi, .05, Z0], 0, 1, 0, kC, 0, 0, 1, 1); } else { pushQuad(B, [x, 0, Z1], [x, 0, Z0], [x, H, Z0], [x, H, Z1], 1, 0, 0, kD, 0, 0, 1, 1); pushQuad(B, [x, H, Z1], [x, H, Z0], [xi, .05, Z0], [xi, .05, Z1], 0, 1, 0, kC, 0, 0, 1, 1); } } } } } }
}
function dropChunk(k) { const g = chunks.get(k); if (!g) return; if (g.userData.props84) for (const v of g.userData.props84) G.unbindProp84(v.p); scene.remove(g); for (const d of g.userData.disp) d.dispose(); g.traverse(o => { if (o.userData && o.userData.sign !== undefined) { o.geometry.dispose(); o.material.dispose(); } }); if (g.userData.ferris) { const i = ferris.indexOf(g.userData.ferris); if (i >= 0) ferris.splice(i, 1); } chunks.delete(k); }
function updateChunks(px, pz, budget) {
  const rad = G.lowSpec ? 900 : 1180, c0x = Math.floor((px - rad) / CS), c1x = Math.floor((px + rad) / CS), c0y = Math.floor((pz - rad) / CS), c1y = Math.floor((pz + rad) / CS); const need = [];
  for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) { if (cx < 0 || cy < 0 || cx * CS >= W.WPX || cy * CS >= W.HPX) continue; const k = cx + ',' + cy; if (!chunks.has(k)) { const d = Math.hypot((cx + .5) * CS - px, (cy + .5) * CS - pz); if (d < rad + CS * .7) need.push([d, cx, cy, k]); } }
  need.sort((a, b) => a[0] - b[0]); for (let i = 0; i < need.length && i < budget; i++) chunks.set(need[i][3], buildChunk(need[i][1], need[i][2]));
  if (chunks.size > 20) for (const [k, g] of chunks) { const [cx, cy] = k.split(',').map(Number); if (Math.hypot((cx + .5) * CS - px, (cy + .5) * CS - pz) > rad + CS * 1.6) { dropChunk(k); break; } }
  return need.length;
}

/* ---------- dynamic entities ---------- */
function carDecal(v, g, key) { // "CRESCENT CAB" / "N.C.P.D." from the lettering atlas on both doors and the boot lid, near model only
  if (carGeo.has(key + '|dec')) return carGeo.get(key + '|dec'); let out = null;
  try { if (labelInit() && (v.type === 'taxi' || v.type === 'cop') && !v.dead) { const pa = g.attributes.position.array, L = v.spec.L; let zs = 0, yd = 0;
      for (let i = 0; i < pa.length; i += 3) { const x = pa[i], y = pa[i + 1], z = Math.abs(pa[i + 2]); if (x > -7 && x < 7 && y > 5.5 && y < 9.3 && z > zs) zs = z; if (x > -L / 2 + 1.5 && x < -L / 2 + 7 && z < 10 && y > yd && y < 12.4) yd = y; }
      const LB = { day: { p: [], n: [], c: [], uv: [] }, lit: { p: [], n: [], c: [], uv: [] } }, tx = v.type === 'taxi' ? 'CRESCENT CAB' : 'N.C.P.D.', st = v.type === 'taxi' ? 'cab' : 'police', z = zs + .14, y0 = 5.6, y1 = 8.9, hw = 7.4, xb = -L / 2 + 2.6, xf = -L / 2 + 6.4, y = yd + .14;
      labelQuad(LB, tx, st, [-hw, y0, z], [hw, y0, z], [hw, y1, z], [-hw, y1, z]); labelQuad(LB, tx, st, [hw, y0, -z], [-hw, y0, -z], [-hw, y1, -z], [hw, y1, -z]); labelQuad(LB, tx, st, [xb, y, -8], [xb, y, 8], [xf, y, 8], [xf, y, -8]);
      if (LB.day.p.length) out = batchGeo(LB.day); } } catch (e) { out = null; }
  carGeo.set(key + '|dec', out); return out;
}
function auditCar84(v, key, src, hi, box84, errors84) {
  const lo = carGeo.get(key + '|lo');
  const far = carGeo.get(key + '|far');

  const tris = g =>
    g ? (g.index || g.attributes.position).count / 3 : null;

  const same = (a,b) =>
    a.length === b.length &&
    a.every((n,i) => n === b[i]);

  const identical = lo && !box84
    ? same(
        hi.attributes.position.array,
        lo.attributes.position.array
      ) &&
      same(
        hi.index ? hi.index.array : [],
        lo.index ? lo.index.array : []
      )
    : null;

  const excluded =
    v.dead ||
    v.type === 'float' ||
    v.type === 'streetcar';

  const row = {
    key,
    model: box84
      ? 'BOX'
      : (src.userData && src.userData.type) || '',

    box84,
    hi: tris(hi),
    lo: tris(lo),
    far: tris(far),
    identical,

    hiError: errors84.hi ||
      (box84 ? 'No source returned' : ''),

    loError: errors84.lo || '',

    farStatus: excluded
      ? 'excluded'
      : !window.GPTFAR
        ? 'missing'
        : errors84.far ||
          (far ? 'ok' : 'no geometry'),

    hiUses: '',
    loUses: '',
    farUses: '',
    player: false
  };

  hi.userData.audit84 = row;

  if (!window.carAudit84) {
    window.carAudit84 = [];
  }

  window.carAudit84.push(row);

  if (
    box84 ||
    (row.model && row.model !== v.type)
  ) {
    console.warn('Check car model', row);
  }
}
/* ---------- bullet damage decals (Dylan's gunfire-damage feature): a small textured quad
 * dropped at the impact point, same technique as the lettering atlas above (batched UV quads
 * over a shared CanvasTexture). Car panels get a per-vehicle mesh parented to the car's own
 * group (so it rides along and is cheap to rebuild — a handful of quads); walls/buildings get
 * one capped, shared world-space mesh so an arbitrary number of facades stays O(1) objects. */
function ensureDamageTex() { if (!dmgAtlas) { try { dmgAtlas = window.G3T && G3T.damage(); } catch (e) { dmgAtlas = null; } } return dmgAtlas; }
function dmgMaterial() { if (dmgMat) return dmgMat; const d = ensureDamageTex(); if (!d) return null; dmgMat = new THREE.MeshBasicMaterial({ map: d.tex, transparent: true, alphaTest: .05, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide, fog: true }); return dmgMat; }
function dmgQuad(B, cell, cx, cy, cz, nx, nz, w, h, off) { // (nx,nz) a unit horizontal normal; quad stands upright, nudged off the surface along it
  const tx = -nz, tz = nx, hw = w / 2, hh = h / 2, ox = nx * off, oz = nz * off;
  const bl = [cx - tx * hw + ox, cy - hh, cz - tz * hw + oz], br = [cx + tx * hw + ox, cy - hh, cz + tz * hw + oz];
  const tr = [cx + tx * hw + ox, cy + hh, cz + tz * hw + oz], tl = [cx - tx * hw + ox, cy + hh, cz - tz * hw + oz];
  B.p.push(...bl, ...br, ...tr, ...bl, ...tr, ...tl);
  for (let i = 0; i < 6; i++) { B.n.push(nx, 0, nz); B.c.push(1, 1, 1); }
  const [u0, v0, u1, v1] = cell;
  B.uv.push(u0, v1, u1, v1, u1, v0, u0, v1, u1, v0, u0, v0);
}
function rebuildWallDecals() {
  const mat = dmgMaterial(); if (!mat) return;
  if (wallDecalMesh) { scene.remove(wallDecalMesh); wallDecalMesh.geometry.dispose(); wallDecalMesh = null; }
  if (!wallDecalList.length) return;
  const B = { p: [], n: [], c: [], uv: [] };
  for (const d of wallDecalList) dmgQuad(B, dmgAtlas[d.k], d.x, d.y, d.z, d.nx, d.nz, d.s, d.s, .12);
  const g = batchGeo(B); wallDecalMesh = new THREE.Mesh(g, mat); wallDecalMesh.renderOrder = 2; wallDecalMesh.frustumCulled = false; scene.add(wallDecalMesh);
}
window.wallDecalMeshDebug84 = () => wallDecalMesh;   // test rigs only: read-only lookup of the shared wall-decal mesh
G.wallBulletHit84 = function (x, y, nx, nz) { // x,y: 2D world coords (Three x,z); nx,nz: unit normal facing the shooter
  if (!ensureDamageTex()) return; const nl = Math.hypot(nx, nz) || 1;
  wallDecalList.push({ x, y: 5 + Math.random() * 15, z: y, nx: nx / nl, nz: nz / nl, s: 2.2 + Math.random() * 1.3, k: Math.random() < .5 ? 'hole' : 'crack' });
  if (wallDecalList.length > WALL_DMG_CAP) wallDecalList.shift();
  rebuildWallDecals();
};
function rebuildCarDecalMesh(v, m) {
  if (m.userData.dmgMesh) { m.remove(m.userData.dmgMesh); m.userData.dmgMesh.geometry.dispose(); m.userData.dmgMesh = null; }
  if (!v._dmg || !v._dmg.length) return;
  const mat = dmgMaterial(); if (!mat) return;
  const B = { p: [], n: [], c: [], uv: [] };
  for (const d of v._dmg) dmgQuad(B, dmgAtlas[d.k], d.lx, d.ly, d.lz, d.nx, d.nz, d.s, d.s, 3.5);
  const g = batchGeo(B), dm = new THREE.Mesh(g, mat); dm.renderOrder = 2; dm.frustumCulled = false; m.add(dm); m.userData.dmgMesh = dm;
}
G.carBulletHit84 = function (v, wx, wy) { // wx,wy: world-space impact (2D sim coords)
  if (!ensureDamageTex() || v.type === 'float' || v.type === 'streetcar') return;
  if (!v._dmg) v._dmg = [];
  const c = Math.cos(v.a), s = Math.sin(v.a), dx = wx - v.x, dy = wy - v.y;
  const hl = v.spec.L / 2, hw = v.spec.Wd / 2;
  let lx = dx * c + dy * s, lz = -dx * s + dy * c;
  // snap to whichever face the impact point is actually nearest — a shot taken
  // head-on or from behind must leave its mark on the bumper/hood face (nx:+-1),
  // not always on a flank (nz:+-1), or the decal sits edge-on and invisible
  // from the shooter's own point of view.
  let nx, nz;
  if (hl - Math.abs(lx) < hw - Math.abs(lz)) {
    nx = lx >= 0 ? 1 : -1; nz = 0;
    lx = nx * (hl - 3); lz = Math.max(-hw + .3, Math.min(hw - .3, lz));
  } else {
    nz = lz >= 0 ? 1 : -1; nx = 0;
    lx = Math.max(-hl + 3, Math.min(hl - 3, lx)); lz = nz * Math.max(hw * .55, Math.min(hw - .3, Math.abs(lz)));
  }
  const glass = Math.abs(lx) < hl * .28 && Math.random() < .45;
  const ly = glass ? 8.6 + Math.random() * 1.1 : 3 + Math.random() * 4.4;
  // the chase camera looks down at a steep angle, so a vertical decal on the
  // front/rear bumper face (nx:+-1) is viewed almost edge-on and foreshortens
  // hard; size it up well beyond the flank case (nz:+-1) to compensate.
  const faceSize = nx !== 0 ? (glass ? 9 : 7) : (glass ? 6.2 : 4.2);
  v._dmg.push({ lx, ly, lz, nx, nz, s: faceSize, k: glass ? 'crack' : 'hole' });
  if (v._dmg.length > CAR_DMG_CAP) v._dmg.shift();
  const m = vehMesh.get(v.id); if (m) rebuildCarDecalMesh(v, m);
};
function carMesh(v) {
  const key = v.type + '|' + v.color + (v.dead ? '|x' : ''); let g = carGeo.get(key);
  if (!g) { const b = newBatch(); let src = null;
    const errors84 = {};
    try {
      src = G3M.car(v.type, v.color, v.dead);
    } catch (e) {
      errors84.hi = String(e);
      console.warn('Car hi', key, e);
      src = null;
    }
    const box84 = !src;
    try { const lb = newBatch(), ls = G3M.car(v.type, v.color, v.dead, 1); bake(ls, lb, null); const lg = batchGeo(lb); lg.computeBoundingBox(); carGeo.set(key + '|lo', lg); } catch (e) {
      errors84.lo = String(e);
      console.warn('Car lo', key, e);
    }
    try { if (window.GPTFAR && !v.dead && v.type !== 'float' && v.type !== 'streetcar') { const fb = GPTFAR.car(v.type, v.color); for (let i = 0; i < fb.c.length; i++) fb.c[i] = Math.pow(fb.c[i], 2.2); const fg = batchGeo(fb);   /* the detailed cars carry linear colours */ fg.computeBoundingBox(); carGeo.set(key + '|far', fg); } } catch (e) {
      errors84.far = String(e);
      console.warn('Car far', key, e);
    }
    if (!src) { src = new THREE.Mesh(new THREE.BoxGeometry(v.spec.L, 14, v.spec.Wd), new THREE.MeshLambertMaterial({ color: hexInt(v.color) })); src.position.y = 9; const gp = new THREE.Group(); gp.add(src); src = gp; }
    bake(src, b, null); g = batchGeo(b); g.computeBoundingBox(); g.userData.siren = (src.userData && src.userData.siren) || null; carGeo.set(key, g);
    // Door paint geometry is shared (by type/low/wreck only) across every paint colour, so its
    // vertex-colour buffer is still the raw white/grey shading bake, never multiplied by v.color -
    // tint a clone here, once per type+color key, so it carries the same baked-in paint colour the
    // body mesh's vertex colours do (see bake(): out.c = material.color * geometry vertex colour).
    const tintDoorPaint = bundle => { if (!bundle || !bundle.paint || !bundle.paint.attributes.color) return bundle; const src84 = bundle.paint.attributes.color, col84 = new THREE.Color(v.color), out84 = new Float32Array(src84.count * 3); for (let i = 0; i < src84.count; i++) { out84[i * 3] = src84.getX(i) * col84.r; out84[i * 3 + 1] = src84.getY(i) * col84.g; out84[i * 3 + 2] = src84.getZ(i) * col84.b; } const paint84 = bundle.paint.clone(); paint84.setAttribute('color', new THREE.Float32BufferAttribute(out84, 3)); return Object.assign({}, bundle, { paint: paint84 }); };
    if (src.userData && src.userData.doorNeg && src.userData.doorPos) { carGeo.set(key + '|doorNeg', tintDoorPaint(src.userData.doorNeg)); carGeo.set(key + '|doorPos', tintDoorPaint(src.userData.doorPos)); }
    if (src.userData && src.userData.doorNeg2 && src.userData.doorPos2) { carGeo.set(key + '|doorNeg2', tintDoorPaint(src.userData.doorNeg2)); carGeo.set(key + '|doorPos2', tintDoorPaint(src.userData.doorPos2)); }
    auditCar84(v, key, src, g, box84, errors84); }
  const m = shad(new THREE.Mesh(g, (carMat || propMat).clone())); m.userData.key = key; m.userData.hi = g; m.userData.lo = carGeo.get(key + '|lo') || g; m.userData.far = carGeo.get(key + '|far') || m.userData.lo;
  { const doorNegGeo = carGeo.get(key + '|doorNeg'), doorPosGeo = carGeo.get(key + '|doorPos');
    if (doorNegGeo && doorPosGeo && !v.dead) {
      // Paint color is already baked into the (tinted) vertex colours above, so doors use the same
      // shared carMat (Phong, specular+envMap) as the body paint mesh - matching its shading exactly
      // instead of a separate Lambert material that looked flatter/duller even with the same hue.
      const doorPaintMat = carMat || propMat;
      if (!doorTrimMat) doorTrimMat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide });
      const mkDoor84 = bundle => { const dp = new THREE.Mesh(bundle.paint, doorPaintMat), dt = new THREE.Mesh(bundle.trim, doorTrimMat); dp.castShadow = dt.castShadow = true; dp.receiveShadow = dt.receiveShadow = true; const piv = new THREE.Group(); piv.position.set(bundle.hingeX, 0, bundle.hingeZ); piv.add(dp); piv.add(dt); return piv; };
      const doorNeg = mkDoor84(doorNegGeo), doorPos = mkDoor84(doorPosGeo);
      m.add(doorNeg); m.add(doorPos);
      m.userData.doorNeg = doorNeg; m.userData.doorPos = doorPos; m.userData.doorMat = doorPaintMat;
      const doorNeg2Geo = carGeo.get(key + '|doorNeg2'), doorPos2Geo = carGeo.get(key + '|doorPos2');
      if (doorNeg2Geo && doorPos2Geo) {
        const doorNeg2 = mkDoor84(doorNeg2Geo), doorPos2 = mkDoor84(doorPos2Geo);
        m.add(doorNeg2); m.add(doorPos2);
        m.userData.doorNeg2 = doorNeg2; m.userData.doorPos2 = doorPos2;
      }
    }
  }
  if ((v.type === 'cop' || v.type === 'fed') && !v.dead) { const h = g.boundingBox.max.y, sp = g.userData.siren || [[-1, h + .5, -4.5, 4, 3, 7], [-1, h + .5, 4.5, 4, 3, 7]]; const r = new THREE.Mesh(new THREE.BoxGeometry(sp[0][3], sp[0][4], sp[0][5]), new THREE.MeshBasicMaterial({ color: 0x551111 })), bl = new THREE.Mesh(new THREE.BoxGeometry(sp[1][3], sp[1][4], sp[1][5]), new THREE.MeshBasicMaterial({ color: 0x111155 })); r.position.set(sp[0][0], sp[0][1], sp[0][2]); bl.position.set(sp[1][0], sp[1][1], sp[1][2]); m.add(r); m.add(bl); m.userData.sr = r; m.userData.sb = bl; }
  if (!v.dead && v.type !== 'float' && v.type !== 'streetcar') { if (!brakeMat) { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const x = c.getContext('2d'); for (const u of [22, 106]) { const gr = x.createRadialGradient(u, 16, 1, u, 16, 21); gr.addColorStop(0, 'rgba(255,170,120,1)'); gr.addColorStop(.3, 'rgba(255,60,30,.85)'); gr.addColorStop(1, 'rgba(255,20,10,0)'); x.fillStyle = gr; x.fillRect(u - 22, 0, 44, 32); } brakeMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }); }
    const bk = new THREE.Mesh(new THREE.PlaneGeometry(v.spec.Wd * 1.12, 8.5), brakeMat); bk.rotation.y = -PI / 2; bk.rotation.z = 0; bk.position.set(-v.spec.L / 2 - .9, 7, 0); bk.rotation.order = 'YXZ'; bk.rotation.x = -.5; bk.visible = false; bk.renderOrder = 3; m.add(bk); m.userData.brk = bk; }   // brake lamps: a red bloom on the tail while the car slows
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(130, 70), beamMat); beam.rotation.x = -PI / 2; beam.position.set(v.spec.L / 2 + 62, .8, 0); beam.visible = false; beam.renderOrder = 3; m.add(beam); m.userData.beam = beam;
  { const dg = carDecal(v, g, key); if (dg) { const dm = new THREE.Mesh(dg, labelMat); dm.renderOrder = 1; m.add(dm); m.userData.decal = dm; } }
  if (v._dmg && v._dmg.length) rebuildCarDecalMesh(v, m);
  scene.add(m); return m;
}
const PFRAMES = [{ moving: false }, { moving: true, phase: 0 }, { moving: true, phase: PI / 2 }, { moving: true, phase: PI }, { moving: true, phase: PI * 1.5 }, { moving: false, punch: 1 }, { moving: false, gun: true }, { down: true }];
const HFRAMES = [{ moving: false }]; for (let k = 0; k < 8; k++) HFRAMES.push({ moving: true, phase: k * PI / 4 }); for (let k = 0; k < 8; k++) HFRAMES.push({ moving: true, run: true, phase: k * PI / 4 }); HFRAMES.push({ wind: 1 }, { punch: 1 }, { gun: true }, { down: true });   // hero flip-book: idle, 8 walk, 8 run, wind-up, punch, gun, down
HFRAMES.push({ moving: true, phase: 0, bridge: true }, { moving: true, phase: PI, bridge: true });   // idle<->walk/run transition poses: 21 left-lead, 22 right-lead
HFRAMES.push({ punch: .4 });   // 23: strike recoiling back toward guard, bridges the punch pose back to idle instead of snapping
PFRAMES.push({ moving: true, phase: 0, bridge: true }, { moving: true, phase: PI, bridge: true });   // 8 left-lead, 9 right-lead
PFRAMES.push({ moving: false, punch: .4 });   // 10: same recoil pose for peds, so their punch doesn't pop straight back to idle
function dogGroup(ph, lying) { if (window.G3M && G3M.dog) { try { return G3M.dog(ph, lying, G.lowSpec ? 0 : 1); } catch (e) {} } const g = new THREE.Group(), o = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 6), new THREE.MeshLambertMaterial({ color: 0x8a5a2a })); o.position.y = lying ? 3 : 7; g.add(o); return g; }
function bakeDog() { const fr = []; for (const st of [[0, 0], [.001, 0], [1.57, 0], [3.14, 0], [4.71, 0], [0, 0], [0, 0], [0, 1]]) { const b = newBatch(), g = dogGroup(st[0], st[1]); bake(g, b, null); g.traverse(o => o.geometry && o.geometry.dispose()); fr.push(batchGeo(b)); } /* Dog gait transitions: 8 left lead, 9 right lead */ fr.push(fr[1], fr[3]); return fr; }
function bakePed(look, busk, hero, far) {
  if (look && look.dog) return bakeDog();
  const fr = []; let src; try { src = busk ? G3M.busker(look, busk) : G3M.ped(look, far ? 3 : hero ? 2 : (G.lowSpec ? 0 : 1)); } catch (e) { src = null; }
  if (!src) { const b = newBatch(); const bx = new THREE.Mesh(new THREE.BoxGeometry(6, 26, 9), new THREE.MeshLambertMaterial({ color: hexInt(look.shirt || '#888888') })); bx.position.y = 13; const gp = new THREE.Group(); gp.add(bx); bake(gp, b, null); const g = batchGeo(b); bx.geometry.dispose(); return new Array(hero ? HFRAMES.length : 8).fill(g); }
  let style = 0; if (!hero && look) { if (look.kind === 'cop' || look.kind === 'goon') { style = 1; } else { const ls = '' + look.shirt + look.pants + look.hair + look.skin; let hh = 7; for (let i = 0; i < ls.length; i++) hh = (hh * 33 + ls.charCodeAt(i)) >>> 0; style = (hh >>> 4) & 3; } }
  for (const st of (hero ? HFRAMES : PFRAMES)) { const b = newBatch(); try { G3M.posePed(src, { phase: st.phase || 0, moving: !!st.moving, run: !!st.run, bridge: !!st.bridge, wind: st.wind || 0, style, punch: st.punch || 0, gun: !!st.gun, down: !!st.down, dead: false }); } catch (e) {} bake(src, b, null); fr.push(batchGeo(b));
    if (fr.length === 1 && src.userData.hero && src.userData.gp && src.userData.gp.userData.joints && src.userData.gp.userData.joints.root) {
      fr.daltonRig = src;
      fr.daltonShell = new THREE.BufferGeometry();
      fr.daltonShell.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
      fr.daltonShell.setDrawRange(0, 0);
    }
  }
  return fr;
}
let heroSpd = 0, heroLast = null;
const daltonGaits = new WeakMap();
function poseDaltonLive(rig, p, dt, metres, scale) {
  if (
    p.st === 'dead' ||
    p.st === 'down' ||
    p.punchT > 0
  ) {
    daltonGaits.delete(p);
    return false;
  }

  let s = daltonGaits.get(p);

  const reverse =
    G.input.src === 'kb' && G.input.my > 0;

  const moving =
    !!p.moving && heroSpd > 1;

  const ramp = Math.max(
    0,
    Math.min(1, p.sprintRamp || 0)
  );

  const tired = Math.max(
    0,
    Math.min(1, p.fatigue84 || 0)
  );

  const canRun =
    !reverse &&
    !p.exhausted &&
    ramp > 0;

  const reset =
    !s ||
    !Number.isFinite(dt + metres) ||
    dt < 0 ||
    dt > 0.15 ||
    metres < 0;

  if (reset) {
    const run =
      moving && canRun && heroSpd > 96;

    s = {
      hero: true,
      style: 0,
      a: p.a,
      turn: 0,
      time: 0,
      phase: 0,
      moving: moving,
      run: run,
      moveMix: +moving,
      runMix: +run
    };

    daltonGaits.set(p, s);

  } else if (dt > 0) {
    const da = p.a - s.a;

    const omega =
      Math.atan2(Math.sin(da), Math.cos(da)) / dt;

    s.a = p.a;
    s.time += dt;

    const turn = Math.max(
      -5,
      Math.min(5, omega)
    );

    s.turn +=
      (turn - s.turn) *
      (1 - Math.exp(-dt / 0.08));

    if (moving) {
      s.run =
        canRun &&
        heroSpd > (s.run ? 92 : 96);
    } else if (
      s.moveMix < 0.01 ||
      p.exhausted
    ) {
      s.run = false;
    }

    s.moving = moving;

    s.moveMix +=
      (+moving - s.moveMix) *
      (1 - Math.exp(-dt / 0.055));

    s.runMix +=
      (+s.run - s.runMix) *
      (1 - Math.exp(-dt / 0.09));
  }

  s.phase = PI * (p.footPhase84 || 0);
  s.gun = !p.moving && S.cur !== 'fist';

  const data = rig.userData.gp.userData;

  let feet = s.feet;

  if (!s.moving || !(scale > 0)) {
    feet = null;
  } else {
    if (
      !feet ||
      feet.run !== s.run ||
      feet.rev !== reverse
    ) {
      feet = {
        run: s.run,
        rev: reverse
      };
    }

    feet.x = p.x;
    feet.z = p.y;
    feet.a = p.a;
    feet.unit = scale / 1000;
  }

  s.feet = feet;
  s.poseDt = reset ? 0 : dt;

  const curve = Math.tanh(0.46 * s.turn);

  const speed = Math.min(
    1,
    Math.max(0, heroSpd / 64)
  );

  const dir = reverse ? -1 : 1;

  const gain =
    (0.175 + 0.065 * s.runMix * ramp) *
    (1 - 0.25 * tired);

  const target =
    dir *
    curve *
    speed *
    s.moveMix *
    gain;

  const last = s.bodyBank || 0;

  s.bodyBank =
    last +
    (target - last) *
    (1 - Math.exp(-s.poseDt / 0.09));

  s.lookYaw = -0.245 * curve;

  data.liveFeet = feet;
  data.liveMotion = s;

  try {
    G3M.posePed(rig, s);
  } finally {
    data.liveFeet = null;
    data.liveMotion = null;
  }

  return true;
}
const GAITK = .88;   /* compensates frame cadence for the ~12% shorter stride in the smoothed walk/run cycle, so planted feet don't slide */
const heroGaits = new WeakMap(), pedGaits = new WeakMap();
function gaitFrame(p, hero, moving, now) {
  const cache = hero ? heroGaits : pedGaits;
  const raw = (p.anim || 0) / (PI / 4 * GAITK);
  const bridge = hero ? 21 : 8;
  let v = cache.get(p);
  if (!v) {
    // Characters first seen moving should already be in stride.
    v = { moving, raw, phase: raw, k: Math.floor(raw) & 7, lead: 0, run: hero && moving && heroSpd > 96, brake: false, first: 0, start: -Infinity, stop: -Infinity, pending: null };
    cache.set(p, v);
  }
  if (!moving) {
    if (v.moving) { v.moving = false; v.stop = now; v.lead = (v.k + 2) & 4; v.brake = v.run; v.run = false; v.pending = null; }
    const elapsed = now - v.stop;
    // Run stops first lower the airborne leg.
    const land = v.brake ? 40 : 0;
    if (elapsed < land) return 1 + v.k;
    if (elapsed < land + 76) return bridge + (v.lead >> 2);
    return 0;
  }
  if (!v.moving) {
    const reversing = now - v.stop < (v.brake ? 116 : 76);
    v.moving = true; v.start = now;
    v.phase = 4 * Math.round(raw / 4);
    if (reversing && (v.phase & 4) !== v.lead) v.phase += 4;
    v.lead = v.phase & 4; v.k = v.lead; v.first = v.phase; v.pending = null;
  } else {
    let delta = raw - v.raw;
    if (delta < -4) delta += v.raw > 8 ? 8 / GAITK : 8;
    v.phase += Math.max(0, delta);
  }
  v.raw = raw;
  const age = now - v.start;
  if (age < 58 && v.phase - v.first < .72) return bridge + (v.lead >> 2);
  // Small deterministic variation in successive step durations.
  const seed = hero ? 0 : ((p.style | 0) & 3) * 1.71;
  const u = v.phase;
  const sample = u + .055 * Math.sin(.31 * u + seed) + .030 * Math.sin(.173 * u + .7 * seed);
  const k = Math.floor(Math.max(v.first, sample)) & 7;
  if (hero) {
    // Change banks on an advancing sample where possible.
    const want = heroSpd > (v.run ? 92 : 96);
    if (want === v.run) v.pending = null;
    else { if (v.pending === null) v.pending = now; if ((k !== v.k && (k & 3) !== 0) || now - v.pending >= 120) { v.run = want; v.pending = null; } }
  }
  v.k = k;
  return hero ? (v.run ? 9 : 1) + k : 1 + (k >> 1);
}
function heroFrame(p) {
  if (p.st === 'dead' || p.st === 'down') { heroGaits.delete(p); return 20; }
  if (p.punchT > 0) { heroGaits.delete(p); return p.punchT > .14 ? 17 : p.punchT > .05 ? 18 : 23; }
  if (!p.moving && S.cur !== 'fist') { heroGaits.delete(p); return 19; }
  return gaitFrame(p, true, !!p.moving, performance.now());
}
function pedFrame(p, isPlayer) {
  if (p.st === 'dead' || p.st === 'down') { pedGaits.delete(p); return 7; }
  if (p.punchT > 0) { pedGaits.delete(p); return p.punchT > .08 ? 5 : 10; }
  const moving = isPlayer ? p.moving : (Math.abs(p.vx) + Math.abs(p.vy) > 4);
  if (!moving) { const gun = isPlayer ? S.cur !== 'fist' : (p.wpn && p.wpn !== 'fist' && (p.kind === 'goon' || p.hostile || (p.kind === 'cop' && G.heatLevel() > 1))); if (gun) { pedGaits.delete(p); return 6; } }
  return gaitFrame(p, false, moving, performance.now());
}
/* people are drawn to the cars' scale: an adult is about 1.2 sedan roofs tall */
const PSC = G.PSC = { ped: .72, dog: .56, blob: 5.4 };
let pedBudget = 0; const LODK = G.LODK = { hi: 150, far: 320, park: 235, ped: 160 };
let doorFlashEl = null;
function doorFlash84(v) { // screen-space cue for a car door opening/closing: brief vignette pulse, no 3D mesh needed
  if (!doorFlashEl) {
    doorFlashEl = document.createElement('div');
    doorFlashEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9000;opacity:0;'
      + 'background:radial-gradient(ellipse at center,rgba(255,255,255,0) 55%,rgba(255,255,255,.22) 100%);'
      + 'transition:opacity .12s linear;';
    document.body.appendChild(doorFlashEl);
  }
  const el = performance.now() - v.doorAnimStart, T1 = 380, T2 = 950, T3 = 1450;
  if (el >= T3) { doorFlashEl.style.opacity = 0; return; }
  const frac = el < T1 ? el / T1 : el < T2 ? 1 : 1 - (el - T2) / (T3 - T2);
  doorFlashEl.style.opacity = (frac * .85).toFixed(3);
}
const DOOR_OPEN_MAX84 = 1.15;   // ~66 degrees; matches doorFlash84's T1/T2/T3 envelope
function doorAngle84(v) {
  const el = performance.now() - v.doorAnimStart, T1 = 380, T2 = 950, T3 = 1450;
  if (el >= T3) return 0;
  if (el < T1) { const f = el / T1, g = 1 - f; return DOOR_OPEN_MAX84 * (1 - g * g * g); }   // ease-out swing open
  if (el < T2) return DOOR_OPEN_MAX84;
  const f = (el - T2) / (T3 - T2); return DOOR_OPEN_MAX84 * (1 - f * f * f);   // ease-in swing shut
}
function doorRotate84(v, m) {
  const ud = m.userData;
  if (!ud.doorNeg || !ud.doorPos) return;
  const angle = v.doorAnimStart ? doorAngle84(v) : 0;
  ud.doorNeg.rotation.y = v.doorSide === -1 ? -angle : 0;
  ud.doorPos.rotation.y = v.doorSide === 1 ? angle : 0;
  // Only the driver's own door swings: the rear door on that side has no
  // occupant to open it, so it stays shut regardless of doorSide/angle.
  if (ud.doorNeg2 && ud.doorPos2) {
    ud.doorNeg2.rotation.y = 0;
    ud.doorPos2.rotation.y = 0;
  }
}
const seen84 = new Set(), rseen84 = new Set();   // PERF: reused every frame instead of two fresh Sets
function syncEntities(t, night) {
  // vehicles
  const seen = seen84; seen.clear();
  for (const v of G.vehicles) { const d = Math.hypot(v.x - cam3.px, v.y - cam3.pz); if (d > 1300) continue; seen.add(v.id); let m = vehMesh.get(v.id);
    let kc84 = v._key84; if (!kc84 || kc84.t !== v.type || kc84.c !== v.color || kc84.d !== !!v.dead) kc84 = v._key84 = { t: v.type, c: v.color, d: !!v.dead, k: v.type + '|' + v.color + (v.dead ? '|x' : '') }; const key = kc84.k;   // PERF: mesh key string built only when type/colour/wreck state changes if (m && m.userData.key !== key) { scene.remove(m); m.material.dispose(); m.userData.beam.geometry.dispose(); if (m.userData.brk) m.userData.brk.geometry.dispose(); if (m.userData.sr) { m.userData.sr.geometry.dispose(); m.userData.sr.material.dispose(); m.userData.sb.geometry.dispose(); m.userData.sb.material.dispose(); } if (m.userData.doorMat) m.userData.doorMat.dispose(); if (m.userData.dmgMesh) m.userData.dmgMesh.geometry.dispose(); m = null; }
    if (!m) { m = carMesh(v); vehMesh.set(v.id, m); }
    { const fk = v.flash > 0 ? Math.min(1, v.flash / .15) : 0; const em = m.material.emissive; if (em) em.setRGB(fk * .7, fk * .5, fk * .5); }   // hit-flash: brief emissive tint on this vehicle's own cloned material, decays with v.flash
    m.position.set(v.x, v.z || 0, v.y); m.rotation.y = -v.a; m.castShadow = d < 700; { const still = !v.driver && v.ai === 'parked';
      const hiT84 = (G.lowSpec ? LODK.hi : 300), farT84 = (still ? LODK.park : LODK.far) * (G.lowSpec ? 1 : 1.5), hb84 = hiT84 * .1, fb84 = farT84 * .1;   // hysteresis bands (~10% of each threshold) so a hovering camera distance doesn't flicker between tiers
      const prev84 = m.userData.lvl84;
      const level84 =
        v === P.car
          ? 'hi'
          : prev84 === 'hi'
            ? (d > hiT84 + hb84 ? (d > farT84 + fb84 ? 'far' : 'lo') : 'hi')
            : prev84 === 'far'
              ? (d < farT84 - fb84 ? (d < hiT84 - hb84 ? 'hi' : 'lo') : 'far')
              : d < hiT84 - hb84
                ? 'hi'
                : d > farT84 + fb84
                  ? 'far'
                  : 'lo';
      m.userData.lvl84 = level84;

      const data84 = m.userData;
      const natural84 = data84[level84];

      const row84 =
        data84.hi &&
        data84.hi.userData.audit84;

      if (row84) {
        if (v === P.car) {
          row84.player = true;
        }

        row84[level84 + 'Uses'] =
          !natural84
            ? 'missing'
            : natural84 === data84.hi
              ? 'hi'
              : natural84 === data84.lo
                ? 'lo'
                : 'far';
      }

      const mode84 = window.carTier84;

      const want =
        mode84 === 'hi' ||
        mode84 === 'lo' ||
        mode84 === 'far'
          ? (data84[mode84] || natural84)
          : natural84;
      if (m.geometry !== want) m.geometry = want; if (m.userData.decal) m.userData.decal.visible = want === m.userData.hi; } const lean = U.clamp((v.skid ? 1 : 0) * .04, -.1, .1); m.rotation.x = lean; if (v.tell > 0) { const w = (t * 14 | 0) % 2; m.rotation.z = -.05; if (m.userData.sr) { m.userData.sr.material.color.setHex(w ? 0xffffff : 0xff3030); m.userData.sb.material.color.setHex(w ? 0x3060ff : 0xffffff); } } else if (m.rotation.z) m.rotation.z = 0;   // police car about to ram: nose dips, lights strobe white
    if (m.userData.sr && !(v.tell > 0)) { const on = v.siren && !v.dead, f = (t * 6 | 0) % 2; m.userData.sr.material.color.setHex(on && f ? 0xff3030 : 0x551111); m.userData.sb.material.color.setHex(on && !f ? 0x3060ff : 0x111155); }
    doorRotate84(v, m);
    if (v.doorAnimStart && v === (P.car || G.lastCar)) doorFlash84(v);
    m.userData.beam.visible = beamMat.opacity > .004 && (v.driver || v === P.car) && !v.dead && v.type !== 'float' && d < 700;
    if (m.userData.brk) { const ud = m.userData, f = v.vx * Math.cos(v.a) + v.vy * Math.sin(v.a), now = t, ddt = now - (ud.bt || now); if (ddt > .05) { const dec = (Math.abs(ud.bf || 0) - Math.abs(f)) / ddt; ud.bon = (dec > 55 && Math.abs(f) > 6) || (v === P.car && G.input && G.input.brake) ? .25 : Math.max(0, (ud.bon || 0) - ddt); ud.bf = f; ud.bt = now; } else if (!ud.bt) { ud.bt = now; ud.bf = f; } ud.brk.visible = ud.bon > 0 && d < 520 && !v.dead; } }
  for (const [id, m] of vehMesh) if (!seen.has(id)) { scene.remove(m); m.material.dispose(); if (m.userData.sr) { m.userData.sr.geometry.dispose(); m.userData.sr.material.dispose(); m.userData.sb.geometry.dispose(); m.userData.sb.material.dispose(); } m.userData.beam.geometry.dispose(); if (m.userData.brk) m.userData.brk.geometry.dispose(); if (m.userData.doorMat) m.userData.doorMat.dispose(); if (m.userData.dmgMesh) m.userData.dmgMesh.geometry.dispose(); vehMesh.delete(id); }
  // river traffic: paddlewheelers and barges running the length of the river, decorative only (not baked - they move)
  if (window.G3M && G.riverCraft) { const rseen = rseen84; rseen.clear();
    for (const r of G.riverCraft) { const d = Math.hypot(r.x - cam3.px, r.y - cam3.pz); if (d > 2200) continue; rseen.add(r.id);
      let m = riverCraftMesh.get(r.id);
      if (!m) { try { m = r.kind === 'steamboat' ? G3M.steamboat() : G3M.barge(); } catch (e) { continue; } if (r.kind === 'steamboat' && m.children[1]) m.children[1].name = 'paddle'; toonTree(m); scene.add(m); riverCraftMesh.set(r.id, m); }
      const craftWaterY = seaMesh ? seaMesh.position.y : -1.5; m.position.set(r.x, craftWaterY - 1.2, r.y); m.rotation.y = -r.a; m.visible = d < 2000;
      if (r.kind === 'steamboat') { let w = m.userData.paddle84; if (w === undefined) w = m.userData.paddle84 = m.getObjectByName('paddle') || null; if (w) w.rotation.z = t * r.dir * 2.4; }   // PERF: paddle looked up once, not a tree walk per frame
    }
    for (const [id, m] of riverCraftMesh) if (!rseen.has(id)) { scene.remove(m); riverCraftMesh.delete(id); }
  }
  // pedestrians
  seen.clear(); pedBudget = 5; let si = 0; const sm = shadowMesh, dummy = M4;
  for (const p of G.peds) { if (p.inCar) continue; const d = Math.hypot(p.x - cam3.px, p.y - cam3.pz); if (d > 620) continue; let e = pedMesh.get(p.id);
    if (!e) { if (pedBudget-- <= 0) continue; const fr = bakePed(p.look, p.busk); const m = shad(new THREE.Mesh(fr[0], propMat.clone())); scene.add(m); e = { m, fr }; pedMesh.set(p.id, e); }
    seen.add(p.id); const f = (p.pet && G.dogFrameDbg != null) ? G.dogFrameDbg : (p.pet && p.st === 'idle') ? 7 : pedFrame(p, false); if (e.far === undefined) { e.far = null; try { if (window.GPTPEOPLE && !p.busk && !(p.look && p.look.dog) && !p.pet && p.label !== '???') e.far = (window.GPTPEOPLE && pedBudget > 0) ? bakePed(p.look, null, false, true) : undefined; } catch (er) { e.far = null; } } { const pedT84 = LODK.ped * (G.lowSpec ? 1 : 1.6), pedB84 = pedT84 * .15, wantFar84 = e.far && !(p.tell > 0) && (e.isFar84 ? d > pedT84 - pedB84 : d > pedT84 + pedB84); e.isFar84 = wantFar84;   // hysteresis band around the near/far swap distance to avoid flicker as the camera's distance to a ped oscillates
      const wg = wantFar84 ? e.far[f] : e.fr[f]; if (wg && wg.isBufferGeometry && e.m.geometry !== wg) {
e.m.geometry = wg;
} } const idleStill = p.st !== 'dead' && p.st !== 'down' && !p.pet && !(p.look && p.look.dog) && (Math.abs(p.vx) + Math.abs(p.vy) <= 4); const idleBob = idleStill ? .012 * Math.sin(t * 1.3 + p.id * 2.63) : 0; e.m.position.set(p.x, (p.st === 'dead' ? -.5 : 0) + idleBob, p.y); e.m.rotation.y = -p.a + (idleStill ? .025 * Math.sin(t * .9 + p.id * 1.71) : 0); e.m.scale.setScalar((p.label === '???' ? 1.5 : 1) * ((p.pet || (p.look && p.look.dog)) ? ((window.G3M && G3M.TRUE_DOG && G3M.TRUE_DOG()) ? PSC.ped : PSC.dog) : PSC.ped)); if (p.tell > 0) { const w = .5 + .5 * Math.sin(t * 26), k = e.m.scale.x; e.m.scale.set(k * (1.1 + .06 * w), k * (.9 - .04 * w), k * (1.1 + .06 * w)); }   // wind-up: a coiled crouch that shivers before the attack
  // subtle idle sway: a cheap per-frame sine nudge on the existing transform (no new pose geometry), seeded by ped id so civs aren't in lockstep
    { const fk = p.flash > 0 ? Math.min(1, p.flash / .15) : 0; const em = e.m.material.emissive; if (em) em.setRGB(fk * .7, fk * .5, fk * .5); }   // hit-flash: brief emissive tint on this ped's own cloned material, decays with p.flash
    e.m.castShadow = d < 420;
    if (!shadowOn && si < 120 && p.st !== 'dead') { dummy.makeScale(PSC.blob, 1, PSC.blob); dummy.setPosition(p.x, .35, p.y); sm.setMatrixAt(si++, dummy); } }
  for (const [id, e] of pedMesh) if (!seen.has(id)) { scene.remove(e.m); e.m.material.dispose(); const done = new Set(); for (const g of e.fr.concat(e.far || [])) if (!done.has(g)) { done.add(g); g.dispose(); } pedMesh.delete(id); }
  // the player
  if (!playerMesh) { const fr = bakePed(G.PLOOK, null, true); playerMesh = { m: shad(new THREE.Mesh(fr[0], propMat.clone())), fr }; scene.add(playerMesh.m); }
  { const fk = P.flash > 0 ? Math.min(1, P.flash / .15) : 0; const em = playerMesh.m.material.emissive; if (em) em.setRGB(fk * .7, fk * .5, fk * .5); }   // hit-flash on the player's own cloned material
  if (!G.syncParks84) G.syncParks84 = makeParkRenderer84(G, THREE, T);
  G.syncParks84(scene, P);
  const pv = !P.car && !P.dead && !G.hidePlayer; playerMesh.m.visible = pv || (P.dead && !P.car && !G.hidePlayer);
  if (!playerMesh.m.visible) heroLast = null;
  if (playerMesh.m.visible) {
    const m = playerMesh.m, fr = playerMesh.fr;
    const rig = fr.daltonRig && fr.daltonRig.children.length ? fr.daltonRig : null;
    const now = G.heroClockMs84;
    const prev = heroLast;
    const sec = prev ? (now - prev[2]) / 1000 : 0;
    const dist = prev ? Math.hypot(P.x - prev[0], P.y - prev[1]) : 0;
    heroLast = [P.x, P.y, now];
    const cut = !prev || sec < 0 || sec > .15 || dist > 192 * sec + 3;
    if (cut) { heroSpd = 0; daltonGaits.delete(P); }
    else if (sec > .001) { heroSpd += (dist / sec - heroSpd) * (1 - Math.pow(.75, 60 * sec)); }
    m.position.set(P.x, 0, P.y);
    m.rotation.y = -P.a;
    m.scale.setScalar(PSC.ped);
    if (rig && rig.parent !== m) {
      rig.traverse(part => { if (!part.isMesh) return; part.castShadow = m.castShadow; part.receiveShadow = m.receiveShadow; part.layers.mask = m.layers.mask; });
      m.add(rig);
    }
    let live = false;
    if (rig && G.heroFrameDbg == null && !P.dead) {
      const root = rig.userData.gp.userData.joints.root;
      const scale = Math.abs(PSC.ped * rig.scale.x * rig.userData.gp.scale.x * root.scale.x);
      if (scale > 0) live = poseDaltonLive(rig, P, cut ? 0 : sec, cut ? 0 : dist / scale, scale);
    }
    if (rig) rig.visible = live;
    if (live) { m.geometry = fr.daltonShell; }
    else {
      daltonGaits.delete(P);
      const f = G.heroFrameDbg != null ? G.heroFrameDbg : P.dead ? 20 : heroFrame(P);
      m.geometry = fr[f] || fr[0];
    }
    if (!shadowOn && si < 120) { dummy.makeScale(PSC.blob, 1, PSC.blob); dummy.setPosition(P.x, .35, P.y); sm.setMatrixAt(si++, dummy); }
  } else { heroLast = null; heroSpd = 0; daltonGaits.delete(P); }
  if (!shadowOn) for (const v of G.vehicles) { if (si >= 120) break; if (Math.hypot(v.x - cam3.px, v.y - cam3.pz) > 700) continue; dummy.makeRotationY(-v.a); dummy.scale(V3.set(v.spec.L * .62, 1, v.spec.Wd * .7)); dummy.setPosition(v.x, .3, v.y); sm.setMatrixAt(si++, dummy); }
  sm.count = si; sm.instanceMatrix.needsUpdate = true;
  // pickups
  seen.clear();
  for (const k of G.pickups) { const d = Math.hypot(k.x - cam3.px, k.y - cam3.pz); if (d > 700) continue; let m = pickMesh.get(k); if (!m) { try { m = G3M.pickup(k.k === 'dbl' ? 'dbl' + (k.id % 3) : (k.k === 'cash' || k.k === 'health' || k.k === 'item') ? k.k : 'gun'); } catch (e) { m = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff5aaa })); m.position.y = 10; const gp = new THREE.Group(); gp.add(m); m = gp; } toonTree(m); scene.add(m); pickMesh.set(k, m); } m.position.set(k.x, Math.sin(t * 3 + k.x) * 2, k.y); m.rotation.y = t * 2; m.userData.keep = true; }
  for (const [k, m] of pickMesh) { if (G.pickups.indexOf(k) < 0 || Math.hypot(k.x - cam3.px, k.y - cam3.pz) > 760) { scene.remove(m); pickMesh.delete(k); } }
  // mission markers
  const mk = G.R.markers; let mi = 0;
  for (const o of mk) { const dd84 = Math.hypot(o.x - cam3.px, o.y - cam3.pz); if (dd84 > 1100) continue; let m = markerPool[mi]; if (!m) { m = new THREE.Group(); const ring = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .95, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -PI / 2; ring.position.y = 1; const beam = new THREE.Mesh(new THREE.CylinderGeometry(.82, .82, 1, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = .5; m.add(ring); m.add(beam); m.userData = { ring, beam }; m.renderOrder = 4; scene.add(m); markerPool[mi] = m; }
    mi++; m.visible = true; const r = o.r || 22, col = o.col ? (o.col.match(/\d+/g) || [255, 217, 90]) : [255, 217, 90]; const c = (col[0] << 16) | (col[1] << 8) | (+col[2]); m.userData.ring.material.color.setHex(c); m.userData.beam.material.color.setHex(c); const svc = o.glyph === 'E' || o.glyph === 'P' || o.glyph === 'H' || o.glyph === 'F'; m.position.set(o.x, 0, o.y); const pul = 1 + .06 * Math.sin(t * 4); m.userData.ring.scale.set(r * pul, r * pul, 1); m.userData.beam.scale.set(r, svc ? 26 : 150, r); const closeFade84 = U.clamp(dd84 / (r * 2.2), .3, 1);   // fade the beacon cylinder when the camera is close/inside it so it doesn't wash out the screen, while staying fully visible as a beacon from a distance
    m.userData.beam.material.opacity = (svc ? .12 : .22) * closeFade84; }
  for (let i = mi; i < markerPool.length; i++) markerPool[i].visible = false;
  partBig.userData.syncTires84();
  // particles and tracers
  if (partBig.userData.syncDebris84) partBig.userData.syncDebris84();
  let nb = 0, ns = 0; const pb = partBig.geometry.attributes.position.array, cb = partBig.geometry.attributes.color.array, ps = partSmall.geometry.attributes.position.array, cs = partSmall.geometry.attributes.color.array;
  for (const q of G.parts) { const f = 1 - q.t / q.life; if (q.k === 'smoke' || q.k === 'fire' || q.k === 'dust' || q.k === 'flash') { if (nb >= 200) continue; const o = nb * 3; pb[o] = q.x; pb[o + 1] = (q.k === 'smoke' ? 14 + q.t * 34 : q.k === 'fire' ? 12 + q.t * 18 : q.k === 'flash' ? 18 : 4 + q.t * 8); pb[o + 2] = q.y; if (q.k === 'smoke') { cb[o] = cb[o + 1] = cb[o + 2] = .25 * f + .1; } else if (q.k === 'fire') { cb[o] = 1; cb[o + 1] = .45 + .4 * f; cb[o + 2] = .1; } else if (q.k === 'flash') { cb[o] = 1; cb[o + 1] = .95; cb[o + 2] = .6; } else { COL.set(q.c || '#c8beaa'); cb[o] = COL.r * f; cb[o + 1] = COL.g * f; cb[o + 2] = COL.b * f; } nb++; }
    else { if (ns >= 200) continue; const o = ns * 3; ps[o] = q.x; ps[o + 1] = q.k === 'note' ? 26 + q.t * 16 : q.k === 'bead' ? Math.max(1, 30 + q.t * 40 - q.t * q.t * 60) : 10 + q.t * 10; ps[o + 2] = q.y; COL.set(q.c || '#ffd98a'); cs[o] = COL.r; cs[o + 1] = COL.g; cs[o + 2] = COL.b; ns++; } }
  partBig.geometry.setDrawRange(0, nb); partBig.geometry.attributes.position.needsUpdate = true; partBig.geometry.attributes.color.needsUpdate = true; partSmall.geometry.setDrawRange(0, ns); partSmall.geometry.attributes.position.needsUpdate = true; partSmall.geometry.attributes.color.needsUpdate = true;
  const tp = tracerLines.geometry.attributes.position.array; let nt = 0; for (const tr of G.tracers) { if (nt >= 40) break; const o = nt * 6; tp[o] = tr.x0; tp[o + 1] = 15; tp[o + 2] = tr.y0; tp[o + 3] = tr.x1; tp[o + 4] = 13; tp[o + 5] = tr.y1; nt++; } tracerLines.geometry.setDrawRange(0, nt * 2); tracerLines.geometry.attributes.position.needsUpdate = true;
}

/* ---------- camera ---------- */
let treeGrid = null;
function treesNear(x, z) { if (!treeGrid) { treeGrid = new Map(); for (const t of W.trees) { const k = (t.x >> 7) + ',' + (t.y >> 7); if (!treeGrid.has(k)) treeGrid.set(k, []); treeGrid.get(k).push(t); } } const out = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = treeGrid.get(((x >> 7) + a) + ',' + ((z >> 7) + b)); if (l) for (const t of l) out.push(t); } return out; }
let signGrid = null;
// building-mounted signs (shop fascias, neon landmarks) can jut out past the wall/corner they're
// mounted on, so a line that only grazes the building's own BLD tile can still pass straight
// through the signboard. Anchor each sign at roughly where its board sits (same face+offset math
// as addSign/addLabelSign) so camBlocked can treat it as a point occluder, same pattern as vehicles below.
function signAnchor(b) { const pad = 2, x0 = b.x * T + pad, z0 = b.y * T + pad, x1 = (b.x + b.w) * T - pad, z1 = (b.y + b.h) * T - pad, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, th = b.kind === 'townhouse', big = !!b.lm, o = (th ? 9.9 : big ? 2.6 : 1.2) + 6;
  if (b.side === 'N') return { x: cx, z: z0 - o }; if (b.side === 'S') return { x: cx, z: z1 + o }; if (b.side === 'W') return { x: x0 - o, z: cz }; return { x: x1 + o, z: cz }; }
function signsNear(x, z) { if (!signGrid) { signGrid = new Map(); for (const b of W.buildings) { if (!b.sign) continue; const a = signAnchor(b), k = (a.x >> 7) + ',' + (a.z >> 7); if (!signGrid.has(k)) signGrid.set(k, []); signGrid.get(k).push(b); } } const out = []; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const l = signGrid.get(((x >> 7) + a) + ',' + ((z >> 7) + c)); if (l) for (const b of l) out.push(b); } return out; }
function camBlocked(x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 4); let lim = d; for (let i = 2; i <= n; i++) { const f = i / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f, tx = Math.floor(x / T), ty = Math.floor(z / T), tt = W.tileAt(tx, ty); if (tt === TT.BLD || tt === TT.TOMB) { lim = Math.max(30, d * (i - 1.6) / n); break; } }
  for (const b of signsNear(x0 | 0, z0 | 0)) { const a = signAnchor(b), r = b.lm ? 34 : 20, dx0 = a.x - x0, dz0 = a.z - z0; if (dx0 * dx0 + dz0 * dz0 > (lim + r) * (lim + r)) continue;
    for (const f of [.25, .5, .75, .95]) { const x = x0 + (x1 - x0) * f * (lim / d), z = z0 + (z1 - z0) * f * (lim / d); if ((a.x - x) * (a.x - x) + (a.z - z) * (a.z - z) < r * r) { lim = Math.max(30, lim * (f - .15)); break; } } }
  cam3.tree = 0; for (const t of treesNear(x0 | 0, z0 | 0)) { if (t.k !== 0) continue; const r = 15;   // only the trunk blocks; the leaves are overhead
    for (const f of [.35, .7, 1]) { const x = x0 + (x1 - x0) * f * (lim / d), z = z0 + (z1 - z0) * f * (lim / d); if ((t.x - x) * (t.x - x) + (t.y - z) * (t.y - z) < r * r) { cam3.tree = 1; break; } } if (cam3.tree) break; }
  if (G.vehicles) { const r = 34; for (const v of G.vehicles) { if (v.dead) continue; const dx0 = v.x - x0, dz0 = v.y - z0; if (dx0 * dx0 + dz0 * dz0 > (lim + r) * (lim + r)) continue;
    for (const f of [.2, .45, .7, .92]) { const x = x0 + (x1 - x0) * f * (lim / d), z = z0 + (z1 - z0) * f * (lim / d); if ((v.x - x) * (v.x - x) + (v.y - z) * (v.y - z) < r * r) { lim = Math.max(34, lim * (f - .15)); break; } } } }
  return lim; }
function updateCamera(dt, t) {
  const car = P.car; let tx = P.x, tz = P.y, wantYaw = cam3.yaw, wantDist, wantH, lookH = 16;
  if (G.camDebug) { const o = G.camDebug; camera.position.set(o[0], o[1], o[2]); camera.lookAt(o[3], o[4], o[5]); if (camera.fov !== (o[6] || 40)) { camera.fov = o[6] || 40; camera.updateProjectionMatrix(); } cam3.px = P.x; cam3.pz = P.y; return; }   // test rigs only
  if (G.camOverride) { const o = G.camOverride; const a = t * .08; camera.position.set(o.x + Math.cos(a) * 230, 150, o.y + Math.sin(a) * 230); camera.lookAt(o.x, 20, o.y); cam3.px = o.x; cam3.pz = o.y; cam3.yaw = a + PI; G.camYaw = cam3.yaw; return; }
  if (G.riverFx) G.riverFx.tick(dt, G.input.steerV);
  if (car) { const spd = Math.hypot(car.vx, car.vy), vf = car.vx * Math.cos(car.a) + car.vy * Math.sin(car.a); wantYaw = car.a; cam3.revT = vf < -30 ? (cam3.revT || 0) + dt : 0; if (cam3.revT > .8) wantYaw = car.a + PI; wantDist = 75 + car.spec.L * .5; wantH = 68 + (car.spec.L > 60 ? 16 : 0); lookH = 14; const k = Math.min(1, dt * (4.5 + spd * .012)); cam3.yaw += U.angd(wantYaw, cam3.yaw) * k; }
  else { wantDist = 58; wantH = 34; lookH = 16.5;   /* closer and lower now that people are true to scale, eased back out per owner feedback */ const I = G.input; if (I.src === 'kb') cam3.yaw += U.angd(P.a, cam3.yaw) * Math.min(1, dt * 5); else if (P.moving) { const df = U.angd(P.a, cam3.yaw); if (Math.abs(df) < 1.75) cam3.yaw += U.clamp(df, -1, 1) * Math.min(1, dt * 1.6); } }
  if (car && G.DRIVE && G.DRIVE.cam === 'close') { wantDist *= .72; wantH *= .8; } /* TOUCH */
  if (G.riverFx) G.riverFx.camera(camera);
  if (!cam3.init) { cam3.init = true; cam3.yaw = car ? car.a : P.a; cam3.dist = wantDist; cam3.h = wantH; }
  let dd = wantDist, hh = wantH;
  if (!car) {
    const bx = tx - Math.cos(cam3.yaw) * wantDist, bz = tz - Math.sin(cam3.yaw) * wantDist; const free = camBlocked(tx, tz, bx, bz); dd = Math.min(wantDist, free); hh = wantH + Math.min(10, (wantDist - dd) * .15); if (cam3.tree) { dd = Math.min(dd, 46); hh = Math.min(hh, 24); lookH = 14; }
    { const ex = tx - Math.cos(cam3.yaw) * dd, ez = tz - Math.sin(cam3.yaw) * dd; if (window.G3M && G3M.OAK_R) for (const t of treesNear(ex | 0, ez | 0)) { if (t.k !== 0) continue; const R = G3M.OAK_R(t.r) + 14; if ((t.x - ex) * (t.x - ex) + (t.y - ez) * (t.y - ez) < R * R) hh = Math.min(hh, G3M.OAK_Y(t.r) - 15); } }   // stay under the oaks
  }
  cam3.dist += (dd - cam3.dist) * Math.min(1, dt * (dd < cam3.dist ? 12 : 3)); cam3.h += (hh - cam3.h) * Math.min(1, dt * 6);
  let sx = 0, sy = 0; if (G.cam.shake > 0) { const shk84 = G.DRIVE && G.DRIVE.shake === 'off' ? 0 : G.DRIVE && G.DRIVE.shake === 'reduced' ? .4 : 1; /* screen shake setting */ sx = U.rand(-1, 1) * G.cam.shake * .5 * shk84; sy = U.rand(-1, 1) * G.cam.shake * .5 * shk84; G.cam.shake *= .86; if (G.cam.shake < .3) G.cam.shake = 0; }
  // Dialogue/cutscene camera: a slow, barely-there drift + gentle push-in while a non-driving
  // dialog box is up, so the shot doesn't feel frozen. Purely cosmetic — it only nudges the
  // yaw/distance used for this frame's position+lookAt, never cam3.yaw/cam3.dist themselves,
  // so normal gameplay (driving, combat, free-roam) and the post-cutscene camera are untouched.
  if (G.state === 'dialog' && !car) cam3.dlgT = (cam3.dlgT || 0) + dt; else cam3.dlgT = Math.max(0, (cam3.dlgT || 0) - dt * 2.5);
  const dlgK = Math.min(1, (cam3.dlgT || 0) / 3), yawUse = cam3.yaw + (dlgK ? Math.sin((cam3.dlgT || 0) * .18) * .045 * dlgK : 0), distUse = cam3.dist * (1 - dlgK * .05);
  camera.position.set(tx - Math.cos(yawUse) * distUse + sx, cam3.h + sy, tz - Math.sin(yawUse) * distUse);
  const la = car ? 40 : 24; camera.lookAt(tx + Math.cos(yawUse) * la, lookH, tz + Math.sin(yawUse) * la);
  const fov = 58 + (cw < ch ? 12 : 0); if (Math.abs(camera.fov - fov) > .2) { camera.fov += (fov - camera.fov) * .1; camera.updateProjectionMatrix(); }
  cam3.px = tx; cam3.pz = tz; G.camYaw = cam3.yaw;
}
G.project = function (x, y, h) { V3.set(x, h || 0, y).project(camera); return { x: (V3.x * .5 + .5) * cw, y: (-V3.y * .5 + .5) * ch, vis: V3.z < 1 && V3.z > -1 && Math.abs(V3.x) < 1.15 && Math.abs(V3.y) < 1.15 }; };
G.onScreen = function (x, y, m) { const dx = x - P.x, dy = y - P.y, d = Math.hypot(dx, dy); if (d < 170) return true; if (d > 900) return false; return Math.abs(U.angd(Math.atan2(dy, dx), cam3.yaw)) < 1.15; };

/* ---------- init & frame ---------- */
function resize() { const cv = renderer.domElement; cw = cv.clientWidth || innerWidth; ch = cv.clientHeight || innerHeight; renderer.setPixelRatio(perfPR || Math.min(window.devicePixelRatio || 1, G.lowSpec ? 1.25 : G.coarse ? 1.75 : 2)); renderer.setSize(cw, ch, false); camera.aspect = cw / ch; camera.updateProjectionMatrix(); }
G.init3D = function (canvas) {
  const coarse = (() => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } })(); G.lowSpec = coarse && Math.min(screen.width, screen.height) < 500 && (navigator.hardwareConcurrency || 4) <= 4;
  G.coarse = coarse;
  // PERF: quality overrides. ?low forces the cheap path; ?hq (or window.__HQ) pins full quality and forgets a remembered demotion.
  // A device the frame-time fallback demoted before starts demoted (remembered 7 days), so it skips the stutter and the mid-game rebuild.
  { const qs = location.search; if (/[?&]hq\b/.test(qs)) { window.__HQ = true; try { localStorage.removeItem('ng_gfx84'); } catch (e) {} }
    if (/[?&]low\b/.test(qs)) G.lowSpec = true;
    else if (!window.__HQ) { try { const q = JSON.parse(localStorage.getItem('ng_gfx84') || 'null'); if (q && Date.now() - q.t < 7 * 864e5) { gfxMem84 = q; if (q.low) G.lowSpec = true; if (q.pr > 0) perfPR = q.pr; } else if (q) localStorage.removeItem('ng_gfx84'); } catch (e) {} } }
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; if (FX.toon) renderer.toneMapping = THREE.NoToneMapping;   // cel tones are authored display-ready; the composite adds its own soft shoulder
  shadowOn = !G.lowSpec && !/[?&]noshadow/.test(location.search) && !(gfxMem84 && gfxMem84.ns);
  renderer.shadowMap.enabled = shadowOn; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xbdd4e6, 520, 1300); camera = new THREE.PerspectiveCamera(60, 1, 4, 3200);
  hemi = new THREE.HemisphereLight(0xcfe2f5, 0x9f8c75, .7); scene.add(hemi); G.amb3 = new THREE.AmbientLight(0x6a70b0, 0); scene.add(G.amb3); sun = new THREE.DirectionalLight(0xfff0d4, 1.6); scene.add(sun); scene.add(sun.target);
  sun.castShadow = shadowOn; { const sc = sun.shadow.camera, ms = coarse ? 1536 : 2048; sun.shadow.mapSize.set(ms, ms); sc.left = -SHW; sc.right = SHW; sc.top = SHW; sc.bottom = -SHW; sc.near = 20; sc.far = 1700; sun.shadow.bias = -.0005; sun.shadow.normalBias = 1.1; }
  try { propMat = G3M.matLit(); carMat = G3M.matCar(); } catch (e) { propMat = new THREE.MeshLambertMaterial({ vertexColors: true }); carMat = null; }
  toonify(propMat); toonify(carMat);
  if (carMat) carMat.side = THREE.DoubleSide;   // doors reuse carMat so their open/inner face still renders
  { const base = propMat.onBeforeCompile; propFadeMat = propMat.clone(); propFadeMat.onBeforeCompile = function (sh, r) { if (base) base.call(this, sh, r);   // chunk props (trees, lamps): Astra's Bayer screen-door fade near the camera
      sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{ float dist2 = dot(vViewPosition,vViewPosition);\n if (dist2 < 4900.0) { vec2 pixel = mod(floor(gl_FragCoord.xy),4.0); vec2 lo = mod(pixel,2.0); vec2 hi = floor(pixel*.5);\n float rank = 4.0*(2.0*abs(lo.x-lo.y)+lo.y)+2.0*abs(hi.x-hi.y)+hi.y;\n float cutoff = 28.0 + (42.0/16.0)*(rank+.5);\n if (dist2 < cutoff*cutoff) discard; } }'); }; propFadeMat.customProgramCacheKey = () => 'fade'; toonify(propFadeMat); }

  try { const it = G3T.iron(); ironMat = new THREE.MeshLambertMaterial({ map: it, vertexColors: true, alphaTest: .45, side: THREE.DoubleSide }); } catch (e) { ironMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); }
  toonify(ironMat);
  try { groundDetail = G3T.detail(); } catch (e) { groundDetail = null; }
  const gc = document.createElement('canvas'); gc.width = gc.height = 64; const g2 = gc.getContext('2d'), gr = g2.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64); glowTex = new THREE.CanvasTexture(gc);
  glowMat = new THREE.MeshBasicMaterial({ map: glowTex, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const bc = document.createElement('canvas'); bc.width = 128; bc.height = 64; const b2 = bc.getContext('2d'), bg = b2.createLinearGradient(0, 0, 128, 0); bg.addColorStop(0, 'rgba(255,240,190,.6)'); bg.addColorStop(1, 'rgba(255,240,190,0)'); b2.fillStyle = bg; b2.filter = 'blur(7px)'; b2.beginPath(); b2.moveTo(0, 24); b2.lineTo(128, 0); b2.lineTo(128, 64); b2.lineTo(0, 40); b2.closePath(); b2.fill(); b2.filter = 'none';   // blurred wedge: soft edges so lane markings show through instead of a hard-edged grey slab
  beamMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .34, fog: false });
  const sg = new THREE.PlaneGeometry(2.5, 2.5); sg.rotateX(-PI / 2); const sc0 = document.createElement('canvas'); sc0.width = sc0.height = 64; { const x = sc0.getContext('2d'), im = x.createImageData(64, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const u = (i - 31.5) / 25.6, w = (j - 31.5) / 25.6, r = Math.pow(Math.pow(Math.abs(u), 3.2) + Math.pow(Math.abs(w), 3.2), 1 / 3.2), a = 1 - U.clamp((r - .62) / .58, 0, 1); im.data[(j * 64 + i) * 4 + 3] = 255 * a * a * (3 - 2 * a); } x.putImageData(im, 0, 0); }   // soft rounded contact shadow
  shadowMesh = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ color: 0x0a0c1c, map: new THREE.CanvasTexture(sc0), transparent: true, opacity: .46, depthWrite: false }), 120); shadowMesh.frustumCulled = false; shadowMesh.renderOrder = 1; scene.add(shadowMesh);
  const mkPts = (size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(600), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(600), 3)); g.setDrawRange(0, 0); const p = new THREE.Points(g, new THREE.PointsMaterial({ size, vertexColors: true, map: glowTex, transparent: true, depthWrite: false, sizeAttenuation: true })); p.frustumCulled = false; scene.add(p); return p; };
  partBig = mkPts(26); partSmall = mkPts(7);
  {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
      new THREE.MeshLambertMaterial(),96);
    const obj = new THREE.Object3D(), color = new THREE.Color();
    const metal = 0x394754, brass = 0xe0a83a, paper = 0xf5dfb0;
    const shapes = {
      lamp:[[31,1.8,1.8,metal],[9,1,1,metal],[4,3,3,brass],[4,3,3,brass],[3,2,2,metal],[2,1,2,paper]],
      sign:[[17,1.4,1.4,metal],[15,.7,3,0x185844],[15,.7,3,0x185844],[3,1,1,metal],[2,.7,2,paper],[2,.7,2,paper]],
      bin:[[7,1,6,metal],[7,2,3,0x647c73],[6,2,3,metal],[3,.6,3,paper],[3,.6,2,paper],[2,1,2,brass]],
      mailbox:[[8,3,5,0x235594],[6,2,5,0x3871ac],[5,1,2,metal],[4,.5,3,paper],[3,.5,2,paper],[3,.5,2,paper]],
      bench:[[13,1.5,6,0xc79a43],[9,1.5,6,0xc79a43],[12,.7,4,0xa74435],[10,.7,4,0xa74435],[10,2,2,0x28635e],[10,2,2,0x28635e]],
      news:[[6.6,5,5.6,0xb84c39],[6.6,4,5.6,0x386994],[5,.7,4,metal],[3,2.5,2.5,metal],[4.8,.4,3.7,paper],[4,.4,3,paper]],
      shelter:[[20,2,2,metal],[20,2,2,metal],[14,2,2,metal],[14,.7,9,0x326c67],[14,.7,8,0x508c83],[12,.7,7,0x326c67]],
      hydrant:[[6,4,4,0xac3b2d],[4,2,4,0xcd4738],[2,2,3,metal],[2,2,3,brass],[2,1,1,metal],[2,1,1,metal]]
    };
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.name = 'Debris84';
    scene.add(mesh);
    partBig.userData.syncDebris84 = function () {
      let n = 0;
      for (const q of G.debris84 || []) {
        const parts = shapes[q.kind];
        if (!parts) continue;
        const t = q.t, k = Math.min(1,6-t);
        const high = q.kind === 'lamp' ? 32 : q.kind === 'sign' ? 18 : 0;
        for (let i=0; i<parts.length && n<96; i++) {
          const [l,h,w,col] = parts[i], pole = i===0 && high;
          const jitter = Math.sin(q.x * .371+q.y * .57+i * 1.7);
          const a = q.a + (pole ? 0 : (i-2.5) * .54+jitter * .22);
          let d, y, tilt;
          if (pole) {
            const f = Math.min(1,t/.62);
            tilt = Math.PI/2 * (1-f * f);
            d = k * l/2 * Math.cos(tilt);
            y = k * l/2 * Math.sin(tilt);
          } else {
            const z = high || 5, up = 12+i * 4;
            const hit = Math.sqrt(up * up + 360 * z), land = (up+hit)/180;
            const dt = t-land;
            y = dt<0 ? z+up * t-90 * t * t : Math.max(0,dt * (hit * .29-90 * dt));
            d = (10+Math.min(q.speed,280) * .085+i * 2+jitter * 7) * (1-Math.exp(-3 * t));
            tilt = Math.min(1,t/(land+hit * .29/90)) * Math.PI * (i%2 ? -2 : 2);
          }
          obj.position.set(q.x+d * Math.cos(a),.18+k * h/2+y,q.y+d * Math.sin(a));
          obj.rotation.set(0,-a,tilt,'YXZ');
          obj.scale.set(l * k,h * k,w * k);
          obj.updateMatrix();
          mesh.setMatrixAt(n,obj.matrix);
          mesh.setColorAt(n++,color.setHex(col));
        }
      }
      mesh.count = n;
      mesh.visible = n>0;
      if (n) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
      }
    };
  }
  {
    const cap = 2048, g = new THREE.BufferGeometry();
    const buf = new THREE.InterleavedBuffer(new Float32Array(cap * 24),6);
    buf.setUsage(THREE.DynamicDrawUsage);
    if (buf.clearUpdateRanges && buf.onUpload) buf.onUpload(() => buf.clearUpdateRanges());
    g.setAttribute('position',new THREE.InterleavedBufferAttribute(buf,3,0));
    g.setAttribute('rubber',new THREE.InterleavedBufferAttribute(buf,3,3));
    const index = new Uint16Array(cap * 12);
    for (let i=0; i < cap; i++) {
      const a = i * 4, j = i * 6;
      index[j]=a; index[j+1]=a+2; index[j+2]=a+1;
      index[j+3]=a+1; index[j+4]=a+2; index[j+5]=a+3;
    }
    index.copyWithin(cap * 6,0,cap * 6);
    g.setIndex(new THREE.BufferAttribute(index,1));
    g.setDrawRange(0,0);
    const clock = { value: 0 };
    const mat = new THREE.ShaderMaterial({
      uniforms: { simTime: clock },
      transparent: true, depthWrite: false, depthTest: true,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      vertexShader: [
        'uniform float simTime;',
        'attribute vec3 rubber;',
        'varying vec2 tread;',
        'void main() {',
        'vec4 eye = modelViewMatrix * vec4(position,1.0);',
        // v3: dropped the extra camera-distance fade (550-900) — it was killing
        // marks within a couple seconds at normal driving speed, long before the
        // age fade below ever got a chance to run. Age (and the scene's own fog,
        // 520-1300 world units) already handle visibility at range.
        'float fade = 1.0 - smoothstep(70.0,90.0,simTime-rubber.x);',
        'tread = vec2(rubber.y * fade,rubber.z);',
        'gl_Position = projectionMatrix * eye;',
        '}'
      ].join(' '),
      fragmentShader: [
        'varying vec2 tread;',
        'void main() {',
        // v4: against this art style's muted, already-dark asphalt, the old near-black
        // fill at the old alpha blended to a difference too small to read (marks were
        // effectively invisible even though the data/geometry were correct) — boost
        // the alpha so the mark reliably contrasts with the road.
        'float a = clamp(tread.x * 1.6, 0.0, 0.85) * (1.0-smoothstep(0.62,1.0,abs(tread.y)));',
        'gl_FragColor = vec4(0.03,0.027,0.024,a);',
        '}'
      ].join(' ')
    });
    const mesh = new THREE.Mesh(g,mat);
    mesh.name = 'TireMarks84';
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.renderOrder = 1;
    scene.add(mesh);
    let session = null, written = 0;

    partBig.userData.syncTires84 = function () {
      const q = G.tire84;
      if (session !== q) { session = q; written = 0; }
      mesh.visible = !!q && q.first < q.next;
      if (!mesh.visible) { g.setDrawRange(0,0); return; }
      clock.value = q.now;
      g.setDrawRange((q.first % cap) * 6,(q.next-q.first) * 6);
      if (written === q.next) return;
      const first = Math.max(written,q.first);
      const a = q.data, b = buf.array;
      for (let i=first; i < q.next; i++) {
        const slot = i % cap, k = slot * 10;
        for (let v=0; v < 4; v++) {
          const p = slot * 24 + v * 6;
          b[p] = a[k+2 * v]; b[p+1] = .12; b[p+2] = a[k+2 * v+1];
          b[p+3] = a[k+8]; b[p+4] = a[k+9]; b[p+5] = v%2 ? -1 : 1;
        }
      }
      const from = first % cap, n = q.next-first;
      if (buf.addUpdateRange) {
        const len = Math.min(n,cap-from);
        buf.addUpdateRange(from * 24,len * 24);
        if (n > len) buf.addUpdateRange(0,(n-len) * 24);
      } else {
        buf.updateRange.offset = from+n > cap ? 0 : from * 24;
        buf.updateRange.count = from+n > cap ? -1 : n * 24;
      }
      buf.needsUpdate = true;
      written = q.next;
    };
  }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(240), 3)); tg.setDrawRange(0, 0); tracerLines = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: 0xfff0b4 })); tracerLines.frustumCulled = false; scene.add(tracerLines);
  // sky dome and the water beyond the map
  let st = null; try { st = G3T.skyTexture(G3T.sky(S.time)); } catch (e) {}
  skyDome = new THREE.Mesh(new THREE.SphereGeometry(2200, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ map: st, color: st ? 0xffffff : 0x9fc4dd, side: THREE.BackSide, fog: false, depthWrite: false })); skyDome.renderOrder = -1; scene.add(skyDome); skyMatOld = skyDome.material; try { skyMatFX = makeSkyMat(); skyDome.material = skyMatFX; streakMat = makeStreakMat(); } catch (e) { skyMatFX = null; }
  const SEA = Math.max(16000, W.WPX + 2688);   // the water plane must reach past both ends of the map (it was 16000 for a 13312-wide map)
  let wt = null; try { wt = G3T.water('river'); wt.repeat.set(90 * SEA / 16000, 90 * SEA / 16000); } catch (e) {} seaTex = wt; const sea = new THREE.Mesh(new THREE.PlaneGeometry(SEA, SEA), new THREE.MeshLambertMaterial({ color: wt ? 0xb8c4c8 : 0x2f6f86, map: wt })); sea.rotation.x = -PI / 2; sea.position.set(W.WPX / 2, -1.5, W.HPX / 2); scene.add(sea); seaMesh = sea; try { G.riverFx = River84.create(G, scene, sea.position.y, 0); } catch (e) { G.riverFx = null; console.warn('river84: ' + e.message); } seaMatOld = sea.material; try { seaMatFX = makeSeaMat(); sea.material = seaMatFX; } catch (e) { seaMatFX = null; }
  G._r3 = { scene, renderer, sun };
  buildStatics(); resize(); renderer.info.autoReset = false; fxStart(G.lowSpec); addEventListener('resize', resize); if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
};
let skyline = null, skylineOff = false;
function skylineData() { // true positions of the landmarks for Astra's far silhouette layer
  const towers = []; let dome = null, cathedral = null, wheel = null, bridge = null, expressway = null;
  for (const b of W.buildings) { if (b.kind === 'tower') towers.push({ x: (b.x + b.w / 2) * T, z: (b.y + b.h / 2) * T, w: b.w * T - 4, d: b.h * T - 4, h: bHeight(b).h }); else if (b.kind === 'dome') dome = { x: b.cx, z: b.cy, r: b.r }; else if (b.kind === 'cathedral') cathedral = { x: (b.x + b.w / 2) * T, z: (b.y + b.h / 2) * T, h: bHeight(b).h }; }
  for (const d of W.decor) if (d.k === 'wheel') wheel = { x: d.x, z: d.y, r: 95 };
  let y0 = 1e9, y1 = -1e9; for (let ty = 0; ty < W.MH; ty++) if (W.tileAt(W.BRX, ty) === TT.BRIDGE) { y0 = Math.min(y0, ty); y1 = Math.max(y1, ty); } if (y1 > y0) bridge = { x: (W.BRX + 1) * T, z0: y0 * T, z1: (y1 + 1) * T, deck: 58 };
  if (W.ELEV) expressway = { x0: W.ELEV.x0 * T, x1: (W.ELEV.x1 + 1) * T, z: (W.ELEV.y0 + W.ELEV.y1 + 1) / 2 * T, y: 80 };
  return { towers, dome, cathedral, wheel, bridge, expressway };
}
function buildStatics() { // the bridge, the ferries, the sausage carts
  const b = newBatch(), g = new THREE.Group(), steel = new THREE.MeshLambertMaterial({ color: 0x8d96a0 });
  const mats84 = new Map();
  if (W.BRIDGE84) {
    const B = W.BRIDGE84;
    function material84(color) {
      if (!mats84.has(color))
        mats84.set(color, new THREE.MeshLambertMaterial({color}));
      return mats84.get(color);
    }
    const up = new THREE.Vector3(0, 1, 0);
    for (const p of B.bars) {
      const v = new THREE.Vector3(p.X - p.x, p.Y - p.y, p.Z - p.z);
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(p.d, v.length(), p.d),
        material84(p.color)
      );
      beam.position.set((p.x + p.X) / 2, (p.y + p.Y) / 2, (p.z + p.Z) / 2);
      beam.quaternion.setFromUnitVectors(up, v.normalize());
      g.add(beam);
    }
    const w = B.walk;
    if (w) {
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(T, 1.2, w.hi - w.lo),
        material84(0xb5b5ac)
      );
      slab.position.set((w.x + .5) * T, -.65, (w.lo + w.hi) / 2);
      g.add(slab);
    }
  }
  if (W.ELEV) { // the elevated expressway over the avenue's neutral ground: deck, parapets and bents
    const E = W.ELEV, conc = new THREE.MeshLambertMaterial({ color: 0x9a968c });
    const ex0 = E.x0 * T, ex1 = (E.x1 + 1) * T;
    const ez0 = E.y0 * T, ez1 = (E.y1 + 1) * T;
    const wd = ez1 - ez0, zc = (ez0 + ez1) / 2, hY = 46, hY2 = hY + 34; // hY2: upper deck centerline — real-world double-deck I-10-style clearance between decks
    const mid = W.WPX / 2, pad = 96 * T, len = W.WPX + 2 * pad;
    const boxes = [];

    function i10Box(x, y, z, w, h, d) {
      boxes.push(new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z));
    }

    // Single deck at the upper (hY2) level only — the lower-level full deck slab
    // and parapets were removed per Dylan: two full decks read as two separate
    // overpasses stacked on top of each other; keep just the higher one.
    i10Box(mid, hY2, zc, len, 5, wd + 10);
    for (const zz of [ez0 - 5, ez1 + 5]) i10Box(mid, hY2 + 6, zz, len, 7, 2.5);

    // New bents only, aligned to the existing 160-unit grid.
    const first = ex0 + 48, row = zc / T, bld = W.TT?.BLD ?? 3;

    function i10Clear(x) {
      if (x < 0 || x >= W.WPX) return true;
      const u = Math.floor(x / T);
      for (let v = row - 1; v <= row; v++) {
        if (W.isRoad(u, v) || W.tileAt(u, v) === bld) return false;
      }
      return true;
    }

    for (let x = first - Math.floor((first + pad) / 160) * 160; x < W.WPX + pad; x += 160) {
      if (x >= ex0 && x < ex1) continue;
      const bx = [x, x - T, x + T].find(i10Clear);
      if (bx === undefined) continue;
      i10Box(bx, 37.75, zc, 10, 79.5, 12); // single continuous column, ground to the upper-deck cap
      i10Box(bx, hY2 - 5.5, zc, 12, 3.5, wd - 8); // upper-deck cap
    }

    const spanGeo = new THREE.BoxGeometry(1, 1, 1);
    for (const m of boxes) {
      const bx84 = new THREE.Mesh(spanGeo, conc);
      bx84.matrix.copy(m);
      bx84.matrixAutoUpdate = false;
      g.add(bx84);
    }

    for (let x = ex0 + 48; x < ex1; x += 160) { const tx = Math.floor(x / T); if (W.isRoad(tx, E.y0) || W.isRoad(tx - 1, E.y0) || W.isRoad(tx + 1, E.y0)) continue; const capU = new THREE.Mesh(new THREE.BoxGeometry(9, 6, wd + 4), conc); capU.position.set(x, hY2 - 5.5, zc); g.add(capU); for (const zz of [ez0 + 22, ez1 - 22]) { const col = new THREE.Mesh(new THREE.BoxGeometry(8, hY - 8, 8), conc); col.position.set(x, (hY - 8) / 2, zz); g.add(col); const riserH = 77.5 - (hY - 8); const riser = new THREE.Mesh(new THREE.BoxGeometry(8, riserH, 8), conc); riser.position.set(x, (hY - 8) + riserH / 2, zz); g.add(riser); } } }
  bake(g, b, null); g.traverse(o => o.geometry && o.geometry.dispose());
  if (window.G3M) { try { const L = W.LOC; bake(G3M.ferry(), b, at(L.ferryE.x, -1, L.ferryE.y + 64, PI / 2)); bake(G3M.ferry(), b, at(L.ferryW.x, -1, L.ferryW.y - 64, -PI / 2)); bake(G3M.ferry(), b, at(L.ferryJackson.x, -1, L.ferryJackson.y + 64, PI / 2)); bake(G3M.ferry(), b, at(L.ferryGretna.x, -1, L.ferryGretna.y - 64, -PI / 2)); } catch (e) {} }
  for (const m of mats84.values()) m.dispose();
  statics = shad(new THREE.Mesh(batchGeo(b), propMat)); statics.frustumCulled = false; scene.add(statics);
}
const SHW = 330;
let cartMesh = null, cartN = -1, cartRev84 = -1, skyT = -1;
let perfAcc = 0, perfN = 0, perfPR = 0, perfSlow = 0, gfxMem84 = null;
function gfxSave84() { try { localStorage.setItem('ng_gfx84', JSON.stringify({ t: Date.now(), ns: !shadowOn, pr: perfPR < (window.devicePixelRatio || 1) ? perfPR : 0, low: !!G.lowSpec })); } catch (e) {} }

/* On-foot dialogue only. Keep all shot state private. Never write back to the
 follow rig or its lens, and never call camBlocked (it writes cam3.tree). */
let footShot84 = null;
function stageFootDialogue84(dt, t) {
 const intro = !!G.camOverride, m = G.M && G.M.cur;
 const ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
 let s = footShot84;
 const continuous = s && Math.abs(t - dt - s.last) < .00001;
 // The game clock advances by dt. A skipped frame means we left this scene.
 // No teardown, timer or additional camera work runs during gameplay.
 if (!continuous || s.intro !== intro ||
 s.x !== P.x || s.z !== P.y || s.w !== cw || s.h !== ch ||
 (!intro && s.state !== G.state)) {
 const covered = G.state === 'card' || (continuous && s.state === 'card');
 s = footShot84 = { last: t, start: t, intro, x: P.x, z: P.y, w: cw, h: ch, state: G.state,
 reduced: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) };
 if (!intro && !s.reduced) s.shot = compose(covered);
 }
 s.last = t;
 if (s.reduced) return;
 const elapsed = t - s.start;
 if (intro) {
 // Clotilde's faces north. Stay in the open street, aim at the fascia
 // and carry the same slow approach across the opening poster and lines.
 const door = W.LOC.clotilde;
 if (!door) return;
 const k = ease(elapsed / 11), wide = cw >= ch;
 camera.position.set(door.x - 47 + 28 * k, 51 - 21 * k, door.y - (wide ? 105 : 142) + 30 * k);
 camera.lookAt(door.x, wide ? 15 : 19, door.y + T * .5);
 return;
 }
 const q = s.shot;
 if (!q || (!q.cut && elapsed === 0)) return;
 // Travel around the actor, never through the actor. Ease into a hold so
 // long lines and repeated taps do not restart a pan or produce orbit drift.
 const k = ease(elapsed / q.duration), a = q.from + q.turn * k;
 const r = q.radius + (q.end - q.radius) * k;
 camera.position.set(P.x + r * Math.cos(a), q.eye + (q.height - q.eye) * k, P.y + r * Math.sin(a));
 const weight = q.cut ? 1 : k;
 camera.lookAt(P.x + q.dx * weight, q.aim + (q.focus - q.aim) * k, P.y + q.dz * weight);

 function compose(covered) {
 const eye = camera.position, from = Math.atan2(eye.z - P.y, eye.x - P.x);
 const radius = Math.hypot(eye.x - P.x, eye.z - P.y);
 const dir = camera.getWorldDirection(new THREE.Vector3());
 const aim = eye.y + dir.y * radius / Math.max(.01, Math.hypot(dir.x, dir.z));
 // Vertical field of view at rest, used only for estimating subject margins.
 const half = Math.tan((cw < ch ? 35 : 29) * PI / 180), span = half * cw / ch;
 const trees = treesNear(P.x, P.y), signs = signsNear(P.x, P.y).map(signAnchor);
 const props = (W.destructibles || []).filter(p => p.refs && !p.broken && Math.hypot(p.x-P.x, p.y-P.y) < 135);
 const cars = (G.vehicles || []).filter(v => !v.dead && !v.gone && Math.hypot(v.x - P.x, v.y - P.y) < 165);
 // The simulation is stationary under cards/dialogue. Check the travel
 // path and both sightlines only once, when selecting the composition.
 function clear(x, z, subject, final) {
 const n = Math.ceil(Math.hypot(x - subject.x, z - subject.y) / 4);
 for (let i = n; i > 0; --i) {
 const u = subject.x + (x - subject.x) * i / n, v = subject.y + (z - subject.y) * i / n;
 const tile = W.tileAt(Math.floor(u / T), Math.floor(v / T));
 if (tile === TT.BLD || tile === TT.TOMB) return false;
 for (const tree of trees) if (tree.k === 0 && (tree.x-u)**2 + (tree.y-v)**2 < 100) return false;
 for (const b of signs) if ((b.x-u)**2 + (b.z-v)**2 < 64) return false;
 if (final) for (const p of props) {
 const pad = p.kind === 'shelter' ? 18 : p.kind === 'lamp' ? 5 : 9;
 if ((p.x-u)**2 + (p.y-v)**2 < pad*pad) return false;
 }
 for (const car of cars) {
 const c = Math.cos(car.a || 0), d = Math.sin(car.a || 0), spec = car.spec || {};
 if (Math.abs((u-car.x)*c + (v-car.y)*d) < (spec.L || 48)/2 + 4 &&
 Math.abs((v-car.y)*c - (u-car.x)*d) < (spec.Wd || 22)/2 + 4) return false;
 }
 }
 return true;
 }
 // Only people actually placed by the mission are eligible. No bystanders,
 // foes, off-screen passengers or invented doubles for portrait-only lines.
 let partner, near = 66;
 for (const p of Object.values((m && m.p) || {})) {
 if (!p || !p.label || p.gone || p.inCar || p.hostile || p.kind !== 'civ' ||
 p.st === 'dead' || p.st === 'down' || !G.peds.includes(p)) continue;
 const d = Math.hypot(p.x - P.x, p.y - P.y);
 if (d > 10 && d < near) { near = d; partner = p; }
 }
 let door, distance = T * 1.5;
 for (const l of Object.values(W.LOC || {})) {
 if (!l || !l.side) continue;
 const d = Math.hypot(l.x - P.x, l.y - P.y);
 if (d < distance) { distance = d; door = l; }
 }
 // A poster hides a change of angle. An obstructed starting eye also
 // needs a clear starting point rather than an arc through a wall.
 const cut = covered || !clear(eye.x, eye.z, P);
 function choose(angles, range, dx, dz, other, landmark) {
 // Try the shortest arc first. Keep both actors inside the narrow
 // phone frustum, with faces above the dialogue panel on short screens.
 const prefer = cut ? P.a : from;
 angles.sort((a,b) => Math.abs(U.angd(a,prefer)) - Math.abs(U.angd(b,prefer)));
 for (const a of angles) {
 const x = dx + Math.cos(a) * range, z = dz + Math.sin(a) * range;
 const end = Math.hypot(x, z), turn = U.angd(Math.atan2(z, x), from);
 if (!clear(P.x+x, P.y+z, P, true) || (other && !clear(P.x+x, P.y+z, other, true))) continue;
 const focus = landmark && ch >= 500 ? 10 : 10 - (ch < 500 ? .28 : .14) * range * half;
 const height = 18 + Math.max(0, range-40) * .12;
 if (cut) {
 // Start slightly wider if the street has room, then push in
 // along the same clear line. Never move the player or a prop.
 const room = clear(P.x+x*1.16, P.y+z*1.16, P, true) &&
 (!other || clear(P.x+x*1.16, P.y+z*1.16, other, true));
 return { cut, from: from+turn, radius: room ? end*1.16 : end,
 eye: height+7, aim: focus+2, turn: 0, end, dx, dz, focus, height, duration: 2.5 };
 }
 const steps = Math.ceil((Math.abs(turn) * Math.max(radius, end) + Math.abs(end-radius)) / 5);
 let blocked = false;
 for (let i = 1; i < steps; ++i) {
 const f = i / steps, yaw = from + turn * f, r = radius + (end - radius) * f;
 if (!clear(P.x + Math.cos(yaw)*r, P.y + Math.sin(yaw)*r, P)) { blocked = true; break; }
 }
 if (blocked) continue;
 return { from, radius, eye: eye.y, aim, turn, end, dx, dz, focus,
 height, duration: .95 + Math.abs(turn)*.42 };
 }
 }
 if (partner) {
 const dx = (partner.x-P.x)/2, dz = (partner.y-P.y)/2, axis = Math.atan2(dz, dx);
 const range = Math.max(41, (near/2 + 7) / span + near*.12);
 const pair = choose([axis+1.32, axis-1.32, axis+1.82, axis-1.82], range, dx, dz, partner);
 if (pair) return pair;
 // A news box or car can block a broadside view. Try a steeper angle.
 const oblique = choose([axis+.84, axis-.84, axis+2.3, axis-2.3], range, dx, dz, partner);
 if (oblique) return oblique;
 }
 if (door) {
 const outward = {N:-PI/2, S:PI/2, W:PI, E:0}[door.side];
 if (outward != null) {
 const portrait = cw < ch, angle = portrait ? .38 : .48;
 const bias = Math.min(.8, (portrait ? 17 : 12) / Math.max(1, distance));
 const shop = choose([outward+angle, outward-angle, outward], portrait ? 82 : 64,
 (door.x-P.x)*bias, (door.y-P.y)*bias, null, true);
 if (shop) return shop;
 }
 }
 return choose([P.a+.88, P.a-.88], 38, 0, 0) ||
 choose([from+.42, from-.42, from], 36, 0, 0);
 }
}

G.draw3D = function (t, dt) {
  if (!renderer) return;
  G.heroClockMs84 = t * 1000;
  // dynamic resolution: if frames run long, trade sharpness for smoothness
  if (G.state === 'play' && !G.booting) { perfAcc += dt; perfN++; if (perfN >= 150) { const avg = perfAcc / perfN; perfAcc = 0; perfN = 0; if (!perfPR) perfPR = renderer.getPixelRatio(); perfSlow = avg > .03 ? perfSlow + 1 : 0; if (!window.__HQ && perfSlow >= 2) { perfSlow = 0; if (shadowOn) { shadowOn = false; sun.castShadow = false; renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; }); gfxSave84(); } else if (perfPR > .8) { perfPR = Math.max(.8, perfPR - .25); renderer.setPixelRatio(perfPR); renderer.setSize(cw, ch, false); if (perfPR <= 1) G.lowSpec = true; gfxSave84(); } } } }   // PERF: a step down needs two slow windows in a row (~5 s), so one chunk-load or shader-compile burst cannot cost a fast machine its shadows
  if ((G.vendors.length !== cartN || G.propRev84 !== cartRev84) && window.G3M) { cartN = G.vendors.length; cartRev84 = G.propRev84; if (cartMesh) { scene.remove(cartMesh); cartMesh.geometry.dispose(); } const b = newBatch(); for (const d of G.vendors) if (!d.prop84 || !d.prop84.broken) { try { bake(G3M.cart(), b, at(d.x, 0, d.y)); } catch (e) {} } cartMesh = shad(new THREE.Mesh(batchGeo(b), propMat)); scene.add(cartMesh); }
  renderer.info.reset();
  updateCamera(dt, t);
  G.cam.x = cam3.px; G.cam.y = cam3.pz; G.cam.vw = G.cam.vh = 1100; G.cam.zoom = 1;
  updateChunks(cam3.px, cam3.pz, G.booting ? 40 : 1);
  // Stage after streaming so newly loaded street props are available for sightline checks.
  if (!P.car && (G.state === 'dialog' || G.state === 'card') && !P.dead && !G.camDebug &&
  !G.streetcarRide84 && !G.ferry && !(G.M && G.M.cur && G.M.cur.mailRide) &&
  ((!G.hidePlayer && !G.camOverride) ||
  (G.hidePlayer && G.camOverride && G.M && G.M.cur && G.M.cur.def && G.M.cur.def.id === 'intro'))) {
  stageFootDialogue84(dt, t);
  }
  // sky, light, night
  let sk = null; try { sk = G3T.sky(S.time); } catch (e) {}
  const night = sk ? sk.night : G.darkness() / .56;
  if (sk) {
    scene.fog.color.set(sk.fog);
    // Baseline sync so the procedural skydome/sea shaders never sit frozen at their
    // black init colour when toon FX is off or has failed (FX.toon gates fxFrame,
    // which is the only other place these uniforms are written).
    SKYU.uTop.value.set(sk.top); SKYU.uHor.value.set(sk.horizon); SKYU.uFogC.value.set(sk.fog); SKYU.uCloud.value.set(sk.horizon); SKYU.uNight.value = night; SKYU.uTime.value = t; SKYU.uSunCol.value.set(sk.sun); SKYU.uMoonCol.value.set(sk.sun);
    SEAU.uFogC.value.set(sk.fog); SEAU.uTime.value = t;
    hemi.color.set(sk.top).lerp(COL.set(0xdfeaff), .5); hemi.groundColor.set(sk.horizon).lerp(COL.set(0x8a6f58), .55).multiplyScalar(.75 + .25 * (1 - night)); hemi.intensity = (.33 + sk.ambI * .62) * (1 - night * .46);
    sun.color.set(sk.sun); sun.intensity = sk.sunI * (.92 + night * .2);
    // keep the sun high enough that shadows stay readable, and snap the shadow frustum to whole texels so edges do not crawl
    let dx = sk.dir[0], dy = Math.max(.42, sk.dir[1]), dz = sk.dir[2]; const dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
    let fx = cam3.px + Math.cos(cam3.yaw) * SHW * .55, fz = cam3.pz + Math.sin(cam3.yaw) * SHW * .55;
    if (shadowOn) { const tex = 2 * SHW / sun.shadow.mapSize.x, rl = Math.hypot(dz, dx) || 1, rx = dz / rl, rz = -dx / rl, ux = dy * rz, uy = dz * rx - dx * rz, uz = -dy * rx; const a = fx * rx + fz * rz, b = fx * ux + fz * uz, a2 = Math.round(a / tex) * tex, b2 = Math.round(b / tex) * tex; fx += rx * (a2 - a) + ux * (b2 - b); fz += rz * (a2 - a) + uz * (b2 - b); var fy = uy * (b2 - b); }
    sun.position.set(fx + dx * 800, (fy || 0) + dy * 800, fz + dz * 800); sun.target.position.set(fx, fy || 0, fz);
    if (Math.abs(S.time - skyT) > .04) { skyT = S.time; try { const tx = G3T.skyTexture(sk); if (skyDome.material.map !== tx) { skyDome.material.map = tx; skyDome.material.needsUpdate = true; } } catch (e) {} } }
  scene.fog.near = (S.parade ? 620 : 560) - night * 220; scene.fog.far = (G.lowSpec ? 940 : 1190) - night * 120;
  SEAU.uFog.value.set(scene.fog.near, scene.fog.far);
  skyDome.position.set(cam3.px, -60, cam3.pz);
  for (const g of chunks.values()) { syncProps84(g); const d = Math.hypot(g.userData.cx - cam3.px, g.userData.cz - cam3.pz); g.visible = d < scene.fog.far + CS * .75; if (g.userData.lod) { /* near detail by distance to the chunk's edge, not its centre: 385 / 760 to the centre of a 384-unit chunk kept undetailed chunks at least 114 / 489 units away, and a 576-unit chunk's centre is too far from its own corners for that */ const ex = Math.max(0, Math.abs(g.userData.cx - cam3.px) - CS / 2), ez = Math.max(0, Math.abs(g.userData.cz - cam3.pz) - CS / 2), nr = Math.hypot(ex, ez) < (G.lowSpec ? 114 : 489); g.userData.lod[0].visible = nr; g.userData.lod[1].visible = !nr; } if (g.userData.streak) g.userData.streak.visible = d < 780 && ((g.userData.cx - cam3.px) * Math.cos(cam3.yaw) + (g.userData.cz - cam3.pz) * Math.sin(cam3.yaw)) > -CS * .8;   // reflection streaks only where they can be seen
    const sv = d < (G.lowSpec ? 560 : 760); if (g.userData.lbl) for (const m of g.userData.lbl) m.visible = m.userData.lit ? d < 900 : sv; if (g.userData.signs && g.userData.sv !== sv) { g.userData.sv = sv; for (const m of g.userData.signs) m.visible = sv || !!m.userData.sign; } }
  const hot = FX.on && FX.hdr && !FX.fail;
  for (const m of wallMats.values()) if (m.emissiveMap) m.emissiveIntensity = night * (hot ? 1.9 : FX.toon ? 1.25 : 1.05);
  G.amb3.intensity = night * .34; glowMat.opacity = Math.min(1, night * 1.1) * (FX.toon ? .48 : .85); beamMat.opacity = .26 * night; glowMat.visible = glowMat.opacity > .004; if (streakMat) streakMat.visible = STRU.uAmt.value > .004;   // lamp glow and street streaks are invisible by day: skip their draw calls
  if (window.G3M && G3M.uEmi) { G3M.uEmi.value = .75 + night * 1.6; if (G3M.uNight) G3M.uNight.value = night; } if (carMat) carMat.reflectivity = FX.toon ? .06 : .3 - night * .2;
  if (seaTex) { seaTex.offset.x = t * .004; seaTex.offset.y = t * .0025; }
  if (S.mi < 7) for (const f of ferris) if (f.userData.wheel) f.userData.wheel.rotation.z = t * .15;   // the wheel stops turning when the Fair closes
  if (FX.toon && !FX.fail) fxFrame(t, dt, night, sk);
  { const sb = hot ? 1 + night * .7 : 1; if (sb !== FX.signB) { FX.signB = sb; for (const g of chunks.values()) if (g.userData.signs) for (const m of g.userData.signs) if (m.userData.sign) m.material.color.setScalar(sb); } FX.signNew = sb; }
  if (labelTex) { if (GPTLABEL.dirty) { GPTLABEL.dirty = false; labelTex.needsUpdate = true; } labelMat.color.setScalar(1 - night * .5); labelLit.color.setScalar((FX.signNew || 1) * (.8 + night * .25)); }
  if (!skyline && !skylineOff && typeof makeSkyline === 'function') { try { skyline = makeSkyline(skylineData()); skyline.mesh.frustumCulled = false; scene.add(skyline.mesh); } catch (e) { skylineOff = true; skyline = null; console.error('skyline ' + e.message); } }
  if (skyline) { try { const lk = FX.toon ? lookAt(S.time) : null; skyline.update(cam3.px, cam3.pz, scene.fog.color, lk ? lk.hor : scene.fog.color, night, scene.fog.far); } catch (e) { scene.remove(skyline.mesh); skyline = null; skylineOff = true; } }
  syncEntities(t, night);
  fxRender(dt);
};
G._sd = (D, env) => streetDressing(D, env); G._sdSrc = () => streetDressing.toString();
G._dbg3 = () => ({ scene, camera, renderer, chunks, vehMesh, pedMesh });
G.info3D = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, chunks: chunks.size, fx: FX.mode, fxFail: FX.fail, toon: FX.toon });
})();

function makeParkRenderer84(G,THREE,T) {

function parkKit84() {
  const root = new THREE.Group(), mats = new Map(), geo = new Map();
  function part(k, make, color, x, h, z, w, y, d) {
    if (!geo.has(k)) geo.set(k, make());
    if (!mats.has(color)) mats.set(color, new THREE.MeshBasicMaterial({color}));
    const m = new THREE.Mesh(geo.get(k), mats.get(color));
    m.position.set(x,h,z); m.scale.set(w,y,d); root.add(m); return m;
  }
  const box = (x,h,z,w,y,d,c) => part('b',()=>new THREE.BoxGeometry(),c,x,h,z,w,y,d);
  const oval = (x,h,z,w,y,d,c) => part('o',()=>new THREE.SphereGeometry(1,8,5),c,x,h,z,w,y,d);
  function rod(x,h,z,X,H,Z,r,c) {
    const v = new THREE.Vector3(X-x,H-h,Z-z);
    const m = part('r',()=>new THREE.CylinderGeometry(1,1,1,8),c,(x+X)/2,(h+H)/2,(z+Z)/2,r,v.length(),r);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
    return m;
  }
  function release() { mats.forEach(m=>m.dispose()); }
  return {root,box,oval,rod,release};
}

function parkBatch84(k, group, x, z) {
  const byGeo=new Map();
  for (const m of k.root.children) {
    if (!byGeo.has(m.geometry)) byGeo.set(m.geometry,[]);
    byGeo.get(m.geometry).push(m);
  }
  const mat=new THREE.MeshLambertMaterial();
  for (const [geo,ms] of byGeo) {
    const out=new THREE.InstancedMesh(geo,mat,ms.length);
    out.position.set(x,0,z); out.frustumCulled=false;
    ms.forEach((m,j)=>{m.updateMatrix();out.setMatrixAt(j,m.matrix);out.setColorAt(j,m.material.color);});
    group.add(out);
  }
  k.release();
}

function parkPlate84(g,text,x,h,z,w,d,bg,turn=0) {
  const el=document.createElement('canvas'); el.width=1024; el.height=128;
  const c=el.getContext('2d');
  c.fillStyle=bg;c.fillRect(0,0,1024,128);
  c.fillStyle='#ffe3a0';c.textAlign='center';c.textBaseline='middle';
  c.font='bold 88px Georgia, serif';c.fillText(text,512,68,978);
  const tex=new THREE.CanvasTexture(el);
  if ('colorSpace' in tex) tex.colorSpace=THREE.SRGBColorSpace;
  else if (THREE.sRGBEncoding) tex.encoding=THREE.sRGBEncoding;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
  m.position.set(x,h,z);m.rotation.y=turn;g.add(m);
}

function museum84(b, props) {
  const k=parkKit84(), {box,rod,oval}=k;
  const stone=b.c1, trim='#fff0cf', base='#ad9776', bronze='#ae8245';
  const glass='#213e49', slate='#344450', gold='#ffd584';
  const cut=(5-b.h)*T;
  box(0,4,-92+cut/2,316,8,132-cut,base);
  box(0,45,-96+cut/2,316,74,124-cut,stone);
  box(0,83,-96+cut/2,318,4,126-cut,trim);
  box(0,86,-96+cut/2,308,3,117-cut,slate);
  for (const s of [-1,1]) {
    const x=116*s;
    box(x,39,-18,84,78,32,stone);
    for(const [y,h,w,c] of [[5,10,85,base],[13,2,86,trim],[40,2,85,trim],[71,2,85,base],[78,6,87,trim],[82,2,84,slate]]) box(x,y,-18,w,h,34,c);
    for(const j of [-1,0,1]) for(const y of [26,55]) {
      const u=x+j*25;
      box(u,y,-1,15,22,1,base);
      box(u,y,-.3,12,19,.6,glass);
      box(u,y,.2,1,19,.5,bronze);
      box(u,y+4,.2,12,1,.5,bronze);
    }
    box(x,44,.7,19,48,1,s<0?'#155858':'#883847');
    oval(x,49,1.5,6,6,.5,gold);
    box(x,32,1.5,12,1,.5,trim);
    for(let j=0;j<6;j++) {
      const z=-47-j*(19-cut/5);
      box(158*s,41,z,2,45,11,glass);
      box(159*s,42,z,1,2,12,bronze);
    }
  }
  for(let i=0;i<6;i++) box(0,.8+i*1.5,-2-i*4,145,1.6,4.2,i%2?stone:trim);
  box(0,6,-29,147,12,10,stone);
  for(const x of [-26,0,26]) {
    box(x,28,-33,22,36,2,bronze);
    box(x,28,-31.5,19,33,1,glass);
    box(x,28,-30.8,1,33,1,bronze);
    box(x,37,-30.8,20,1,1,bronze);
  }
  for(const x of [-60,-36,-12,12,36,60]) {
    box(x,8,-16,13,14,13,base);
    rod(x,15,-16,x,18,-16,5.8,trim);
    rod(x,18,-16,x,66,-16,4.1,trim);
    rod(x,65,-16,x,68,-16,5.5,base);
    box(x,69,-16,13,3,13,trim);
  }
  box(0,76,-18,148,12,32,slate);
  box(0,83,-18,154,3,35,trim);
  const face=new THREE.Shape();
  face.moveTo(-76,0); face.lineTo(76,0); face.lineTo(0,23); face.closePath();
  const ped=new THREE.Mesh(new THREE.ExtrudeGeometry(face,{depth:31,bevelEnabled:false}),new THREE.MeshBasicMaterial({color:stone}));
  ped.position.set(0,84,-33); k.root.add(ped);
  for(const s of [-1,1]) rod(0,107,-1,77*s,84,-1,2.1,trim);
  oval(0,94,-1,5,5,1.3,bronze);

  const site=G.W.parkSites84.museum;
  site.pads.forEach(([u,v],i)=>{
    const x=(site.X+u+.5-site.b.x-site.b.w/2)*T, z=(site.Y+v+.5-site.b.y-site.b.h)*T;
    const color=['#367a71','#ae4b32','#d39b35','#264958','#47705a'][i];
    box(x,3,z,23,6,23,base);
    box(x,7,z,20,2,20,trim);
    if(i===0) {
      for(let j=0;j<10;j++) {
        const a=j*Math.PI/5, d=a+Math.PI/5;
        rod(x+11*Math.cos(a),19+11*Math.sin(a),z,x+11*Math.cos(d),19+11*Math.sin(d),z,2.4,color);
      }
    } else if(i===1) {
      for(const s of [-1,1]) rod(x+s*6,8,z,x-s*6,31,z+s*3,3,color);
    } else if(i===2) {
      for(let j=0;j<3;j++) oval(x,12+j*8,z,9-j*2,4.5,8-j,color);
    } else if(i===3) {
      for(let j=0;j<8;j++) box(x,10+j*3,z,20,3,5,color).rotation.y=.34*j;
    } else {
      rod(x,8,z,x,32,z,2,bronze);
      for(const s of [-1,1]) oval(x+s*5,22,z,4,11,3,color).rotation.z=-s*.45;
    }
  });
  const X=(b.x+b.w/2)*T,Z=(b.y+b.h)*T;
  parkBatch84(k,props,X,Z);ped.material.dispose();
  parkPlate84(props,b.sign,X,76,Z-1.6,141,10,'#273842');
}

function zooShell84(site,props) {
  const k=parkKit84(), {box,rod,oval}=k;
  const pine='#164b40', oak='#86522f', cap='#ecc878', wall='#e8d2ac', wire='#304941';
  const z=16.5*T, cx=11.5*T;
  for (const [u,v] of site.pads) {
    const x=(u+.5)*T;
    box(x,19,z,17,38,17,wall);
    box(x,3,z,20,6,20,oak);
    box(x,37,z,21,4,21,cap);
    oval(x,42,z,5,5,5,pine);
  }
  box(cx,39,z,4*T,13,8,pine);
  for(const y of [32,46]) box(cx,y,z,4*T,1.5,9,cap);
  for(let i=-6;i<6;i++) {
    const h=j=>46+15*(1-j*j/36);
    rod(cx+i*T/3,h(i),z,cx+(i+1)*T/3,h(i+1),z,1.4,pine);
    if(i>-6) rod(cx+i*T/3,46,z,cx+i*T/3,h(i),z,.5,cap);
  }
  site.pens.forEach(([u,v,w,h],i)=>{
    const x=u*T,a=v*T,Wd=w*T,D=h*T,X=x+Wd,Z=a+D;
    const mx=x+Wd/2,mz=a+D/2;
    const avi=i===2, wood=avi?wire:oak, top=avi?43:i?14:25;
    box(mx,.35,mz,Wd,.7,D,['#b99354','#65814f','#8b9751'][i]);
    if(i===1) oval(mx,.8,mz,83,.35,32,'#396e69');
    for(const zz of [a,Z]) for(let j=0;j<=w*2;j++) box(x+j*T/2,top/2,zz,2.5,top,2.5,wood);
    for(const xx of [x,X]) for(let j=1;j<h*2;j++) box(xx,top/2,a+j*T/2,2.5,top,2.5,wood);
    for(const y of [4,top*.56,top-1]) {
      for(const zz of [a,Z]) box(mx,y,zz,Wd,1.25,1.3,wood);
      for(const xx of [x,X]) box(xx,y,mz,1.3,1.25,D,wood);
    }
    if(avi) {
      for(let j=0;j<16;j++) {
        const ang=j*Math.PI/8, c=Math.cos(ang), s=Math.sin(ang);
        const r=Wd/2/Math.max(Math.abs(c),Math.abs(s));
        const p=mx+41*c,q=mz+41*s;
        rod(mx+r*c,top,mz+r*s,p,64,q,.9,wire);
        rod(p,64,q,mx,72,mz,.9,wire);
        rod(p,64,q,mx+41*Math.cos(ang+Math.PI/8),64,mz+41*Math.sin(ang+Math.PI/8),.8,wire);
      }
      rod(mx,0,mz,mx,39,mz,2.5,oak);
      for(const yy of [18,32]) rod(mx-45,yy,mz,mx+45,yy,mz,1.5,oak);
    } else {
      for(const s of [-1,1]) {
        const tx=mx+86*s;
        rod(tx,0,mz-26,tx,33,mz-26,3,oak);
        oval(tx,34,mz-26,18,16,16,pine);
        oval(tx-9,4,mz+17,13,6,10,'#857965');
      }
    }
  });
  const X=site.X*T,Z=site.Y*T;
  parkBatch84(k,props,X,Z);
  for(const s of [-1,1]) parkPlate84(props,'CYPRESS BEND ZOO',X+cx,39,Z+z+s*4.2,121,12,pine,s<0?Math.PI:0);
  for(const [u,v,txt] of [[4.5,13,'JAGUAR'],[16.5,13,'ALLIGATORS']])
    parkPlate84(props,txt,X+u*T,8,Z+v*T-1.6,47,8,pine,Math.PI);
  parkPlate84(props,'AVIARY',X+20*T,13,Z+7*T+1.6,44,8,pine);
}

function parkAnimals84(site) {
  const m=new THREE.InstancedMesh(new THREE.SphereGeometry(1,7,5),new THREE.MeshLambertMaterial(),256);
  m.position.set(site.X*T,0,site.Y*T);
  m.frustumCulled=false;
  const obj=new THREE.Object3D(), color=new THREE.Color();
  const black='#282323', pink='#fc8779', ivory='#ffe5c3', russet='#bd7640', olive='#46593b', amber='#eaa535';
  let init=true;
  function tick(t) {
    let n=0;
    function e(x,y,z,a,b,c,tint,roll=0,yaw=0) {
      obj.position.set(x,y,z);obj.scale.set(a,b,c);
      obj.rotation.set(0,yaw,roll,'YXZ');
      obj.updateMatrix();
      m.setMatrixAt(n,obj.matrix);
      if(init) m.setColorAt(n,color.set(tint));
      n++;
    }

    for(let i=0;i<8;i++) {
      const x=(9.4+i%4*1.21+Math.floor(i/4)*.3)*T;
      const z=(10.38+Math.floor(i/4)*.96+.19*Math.sin(i*5))*T;
      const s=i%3===0?-1:1, a=.32+.68*Math.pow(.5+.5*Math.cos(t*.94+i*2),4);
      e(x,3,z,.33,6,.33,russet);
      e(x,9,z,4.8,2.8,2.7,pink);
      e(x-s,10,z,3.5,2.2,2.85,'#e55665');
      const nx=x+s*3, ex=nx+s*10*Math.sin(a), ey=10+10*Math.cos(a);
      e((nx+ex)/2,(10+ey)/2,z,.9,5.9,.85,pink,-s*a);
      e(ex,ey,z,1.95,1.7,1.6,pink);
      e(ex+s*2.2,ey-.7,z,1.7,.85,.8,black,-s*.5);
    }

    for(let i=0;i<3;i++) {
      const x=18.5*T+(i-1)*48,z=14.5*T+(i-1)*14,s=i===1?-1:1;
      const y=3+.38*Math.sin(t*.97+i*2);
      e(x,y,z,15,3.6,5.5,olive);
      e(x-s*17,y,z,13,2,3,olive,0,.15*Math.sin(t+i));
      e(x+s*16,y,z,8.5,2.2,4,olive);
      for(const d of [-1,1]) {
        e(x+s*12,y+2,z+d*2.6,1.2,1,1,amber);
        for(const j of [-1,1]) e(x+j*7,y-1,z+d*5,3,1.4,3,olive);
      }
      for(let j=-2;j<=2;j++) e(x+j*4,y+3,z,1.5,1.5,1.5,'#34442d');
    }

    for(let i=0;i<6;i++) {
      const x=20*T+(i%3-1)*28,y=(i<3?18:32)+4,z=5*T;
      const c=['#b82e30','#18836a','#2566ab'][i%3],d=.65*Math.sin(t*3+i);
      e(x,y,z,3,4,2.9,c);
      e(x+1,y+4+d,z,2.6,2.4,2.5,c);
      e(x+3.5,y+3.5+d,z,1.8,1.2,1,amber);
      e(x-2,y-3,z,1.3,5,1.4,c,-.55);
      for(const s of [-1,1]) e(x-.7,y,z+s*2.3,2,3.2,1.2,'#173e49',-.32);
    }

    const u=t*.39, x=4.5*T+60*Math.sin(u), z=14.5*T+13*Math.cos(u);
    const yaw=Math.atan2(13*Math.sin(u),60*Math.cos(u)), cs=Math.cos(yaw), sn=Math.sin(yaw);
    function cat(a,h,b,l,r,d,c,roll=0) {
      e(x+cs*a+sn*b,h,z-sn*a+cs*b,l,r,d,c,roll,yaw);
    }
    cat(0,12,0,13,5.5,5,amber);
    cat(12,15,0,5.6,5.2,5.3,amber);
    cat(16,13,0,3,2.5,3.5,ivory);
    cat(19,14,0,1,1,1.6,black);
    for(const s of [-1,1]) {
      cat(10,19,s*3,1.6,2,1.4,black);
      cat(15.8,16,s*3.1,.7,.65,.7,black);
      for(const j of [-1,1]) {
        const q=s*j*Math.sin(6*t);
        cat(j*8+q*1.7,6.6+Math.max(0,q),s*3,2.4,6.3,1.9,amber,q*.32);
      }
      for(let j=-3;j<=3;j++) cat(j*3,13+j%2,s*4.5,.93,1.1,.85,black);
    }
    for(let j=0;j<7;j++) cat(-11-2*j,13-j*.6,2.5*Math.sin(t+j*.45),1.85,1.1,1.1,j%2?amber:black);
    m.count=n; m.instanceMatrix.needsUpdate=true; init=false;
  }
  tick(0);
  m.userData.parkTick84=tick; return m;
}

function syncParks84(scene,P) {
  const s=G.W.parkSites84, ud=scene.userData;
  if (!s && !ud.parks84) return;
  const state=ud.parks84 || (ud.parks84={});
  for (const id of ['museum','zoo']) {
    const p=s && s[id], zoo=id==='zoo';
    let live=state[id];
    const dist=p ? Math.hypot(P.x-(p.X+(zoo?11.5:7))*T,P.y-(p.Y+(zoo?8.5:8))*T) : Infinity;
    if (live && (p!==live.site || dist>1750)) {
      scene.remove(live.group);
      const mats=new Set();
      live.group.traverse(m=>{
        if (!m.isMesh) return;
        if(m.isInstancedMesh && m.dispose) m.dispose();
        m.geometry.dispose(); mats.add(m.material);
      });
      for(const m of mats) { if(m.map)m.map.dispose();m.dispose(); }
      live=state[id]=null;
    }
    if (!p || (!live && dist>1450)) continue;
    if (!live) {
      const g=new THREE.Group();
      g.name=zoo?'Cypress Bend Zoo':'New Crescent Museum';
      live=state[id]={site:p,group:g,t:0,last:0};
      if (zoo) {
        zooShell84(p,g);
        const animals=parkAnimals84(p);
        g.add(animals);live.animals=animals;
      } else museum84(p.b,g);
      scene.add(g);
    }
    if(zoo) {
      live.animals.visible=dist<900;
      const now=performance.now()/1000;
      if (live.animals.visible && G.state==='play' && now-live.last>=1/30) {
        live.t+=Math.min(.1,now-live.last);
        live.last=now;live.animals.userData.parkTick84(live.t);
      }
    }
  }
}

return syncParks84;
}
