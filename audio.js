/* audio.js - New Crescent, Louisiana, 1984.
 * Local recordings with live Web Audio fallback.
 * All music is original procedural composition: every radio station plays full songs
 * (intro / verse / pre-chorus / chorus / verse 2 / solo / final chorus / outro) written as
 * data below and rendered live by a small lookahead sequencer. Exposes window.AudioSys.
 */
(function () {
  'use strict';

  // ------------------------------------------------------------------ state
  var ctx = null, master, comp, outGain, musicBus, duckG, radioG, sfxBus, ambBus, ambDuckG, ambFar, stingBus, chapterBus, revSend;
  var mSend, tSend, themeVol, distCurve = null;
  var noiseBuf = null, waves = {};
  var OUT = null;                       // current destination for instrument helpers
  var chapterVol = .8, chapterLevel, s1, s2, scene = 0, card = 0;
  var muted = false, musicVol = 0.5, sfxVol = 0.8, duckAmt = 0, hidden = false;
  var voices = 0, MAX_VOICES = 28, LOOK = 0.15, LEAD = 1.5, timer = null, lastResume = 0, visGen = 0;
  var station = 0, radioOn = false, stBus = null;
  var themeOn = false, thBus = null, themeEnd = 0, live = null;
  var ambKind = 'none', ambBed = null, ambNext = 0, streetNext = 0;
  var eng = null, sir = null, sirOff = null, lastSfx = {};

  var stations = [
    { id: 'wbrz', name: 'WBAS "Brass 98"', freq: '98.1 FM', dj: 'Sweet Lou Fontenette', genre: 'second-line brass band' },
    { id: 'funk', name: 'WYAT "Funky 13"', freq: '1300 AM', dj: 'Dr. Feelright', genre: 'New Crescent funk' },
    { id: 'zyde', name: 'KZYD "Bayou Country"', freq: '102.9 FM', dj: 'T-Claude Broussard', genre: 'zydeco / cajun two-step' },
    { id: 'neon', name: 'N-97 "Neon Nights"', freq: '97.5 FM', dj: 'Roxy Lamarque', genre: '1984 synth-pop' },
    { id: 'blue', name: 'WLUZ "Delta Midnight"', freq: '89.3 FM', dj: 'Miss Odessa Vale', genre: 'slow blues / R&B piano' },
    { id: 'rock', name: 'KRAW "The Gator 101"', freq: '101.1 FM', dj: 'Rex "Mudbug" Melan\u00e7on', genre: 'arena rock / power ballad' },
    { id: 'elec', name: 'WHIP "Electric Boulevard"', freq: '94.7 FM', dj: 'DJ Lady Volt', genre: 'electro-funk / freestyle' },
    { id: 'smooth', name: 'WQET "Quiet Storm 96"', freq: '96.3 FM', dj: 'Marcel "Midnight" Devereaux', genre: 'late-night R&B / sophisti-pop' },
    { id: 'talk', name: 'WDOC "Dock Street 620"', freq: '620 AM', dj: 'Harlan Bezue', genre: 'news / talk / sports call-in' },
    { id: 'lot', name: 'WLOT "The Lot"', freq: '860 AM', dj: 'Dorothy "Dot" Borel', genre: 'classifieds / Louisiana soul, funk & swamp pop' }
  ];

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function clamp01(v) { v = +v; return v !== v ? 0 : v < 0 ? 0 : v > 1 ? 1 : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // --------------------------------------------------------- voice helpers
  function track(src, endNode) {
    voices++;
    src.onended = function () { voices--; try { endNode.disconnect(); } catch (e) {} };
  }

  /* One oscillator voice. o = { t, f, dur, v, type|wave, a, r, dec, f2, st, det,
   * lp|bp, lp2, lt, q, vib:[rate, cents, delay], lo (low priority), d (dest) } */
  function tone(o) {
    if (voices >= (o.lo ? MAX_VOICES - 6 : MAX_VOICES)) return;
    var t = o.t, dur = o.dur, osc = ctx.createOscillator(), g = ctx.createGain(), last = osc, end;
    if (o.wave) osc.setPeriodicWave(o.wave); else osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + (o.st || dur));
    if (o.det) osc.detune.value = o.det;
    var a = o.a || 0.004, r = o.r || 0.04;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.v, t + a);
    if (o.dec) { end = t + Math.max(dur, a + 0.01); g.gain.exponentialRampToValueAtTime(0.0006, end); }
    else { end = t + Math.max(dur, a) + r; g.gain.setValueAtTime(o.v, end - r); g.gain.linearRampToValueAtTime(0, end); }
    var lfo = null;
    if (o.vib) {
      lfo = ctx.createOscillator(); var lg = ctx.createGain();
      lfo.frequency.value = o.vib[0];
      lg.gain.setValueAtTime(0, t + (o.vib[2] || 0));
      lg.gain.linearRampToValueAtTime(o.vib[1], t + (o.vib[2] || 0) + 0.12);
      lfo.connect(lg); lg.connect(osc.detune); lfo.start(t); lfo.stop(end + 0.02);
    }
    if (o.lp || o.bp) {
      var f = ctx.createBiquadFilter();
      f.type = o.bp ? 'bandpass' : 'lowpass';
      f.frequency.setValueAtTime(o.lp || o.bp, t);
      if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + (o.lt || dur));
      f.Q.value = o.q || 0.7;
      last.connect(f); last = f;
    }
    last.connect(g); g.connect(o.d || OUT);
    osc.start(t); osc.stop(end + 0.02);
    track(osc, g);
  }

  /* Filtered noise burst. o = { t, dur, v, type, fc, fc2, q, a, gate, rate, lo, d } */
  function noise(o) {
    if (voices >= (o.lo ? MAX_VOICES - 6 : MAX_VOICES)) return;
    var t = o.t, dur = o.dur, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; src.loop = true;
    if (o.rate) src.playbackRate.value = o.rate;
    f.type = o.type || 'lowpass';
    f.frequency.setValueAtTime(o.fc, t);
    if (o.fc2) f.frequency.exponentialRampToValueAtTime(o.fc2, t + dur);
    f.Q.value = o.q || 0.7;
    var a = Math.min(o.a || 0.002, dur * 0.5);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.v, t + a);
    if (o.gate) { g.gain.setValueAtTime(o.v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.02); }
    else g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    src.connect(f); f.connect(g); g.connect(o.d || OUT);
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
    track(src, g);
  }

  // ------------------------------------------------------------ instruments
  function kick(t, v) { tone({ t: t, f: 150, f2: 46, st: 0.09, dur: 0.24, v: v, dec: 1 }); }
  function snare(t, v, len) {
    noise({ t: t, dur: len || 0.13, v: v, type: 'bandpass', fc: 2300, q: 0.7 });
    tone({ t: t, f: 210, f2: 150, dur: 0.07, v: v * 0.5, type: 'triangle', dec: 1 });
  }
  function gatedSnare(t, v) {
    noise({ t: t, dur: 0.17, v: v * 0.8, type: 'lowpass', fc: 5200, gate: 1 });
    tone({ t: t, f: 230, f2: 140, dur: 0.12, v: v * 0.6, type: 'triangle', dec: 1 });
  }
  function hat(t, v, open) { if (v > 0) noise({ t: t, dur: open ? 0.28 : 0.04, v: v, type: 'highpass', fc: 8000, lo: 1 }); }
  function tom(t, f, v) { tone({ t: t, f: f, f2: f * 0.6, dur: 0.28, v: v, dec: 1 }); }
  function bass(t, m, dur, v, lp, lp2) {
    tone({ t: t, f: mtof(m), dur: dur, v: v, type: 'sawtooth', lp: lp || 500, lp2: lp2, lt: 0.12, q: 1.5, a: 0.008, r: 0.05 });
  }
  /* Lead helper: one tone() voice at MIDI note m; bend scoops up into the note (guitar bend / horn scoop). */
  function ld(t, m, dur, v, bend, o) {
    var f = mtof(m);
    o.t = t; o.dur = dur; o.v = v;
    if (bend) { o.f = f * (o.bd || 0.891); o.f2 = f; o.st = Math.min(0.16, dur * 0.5); } else o.f = f;
    tone(o);
  }
  function brass(t, m, dur, v, bright, bend) {
    ld(t, m, dur, v, bend, { type: 'sawtooth', lp: 450, lp2: bright || 2300, lt: 0.045, q: 1.2, a: 0.012, r: 0.06, vib: [5.6, bend ? 22 : 14, 0.14] });
  }
  function section(t, notes, dur, v) {
    for (var i = 0; i < notes.length; i++)
      tone({ t: t, f: mtof(notes[i]), dur: dur, v: v, type: 'sawtooth', lp: 400, lp2: 1700, lt: 0.04, a: 0.01, r: 0.05, lo: 1, det: i * 5 - 5 });
  }
  function mutedTrumpet(t, m, dur, v, bend) {
    ld(t, m, dur, v, bend, { type: 'sawtooth', bp: 1750, q: 3, a: 0.02, r: 0.08, vib: [5.2, 18, 0.18], bd: 0.944 });
  }
  function clav(t, notes, v) {
    for (var i = 0; i < notes.length; i++)
      tone({ t: t, f: mtof(notes[i]), dur: 0.13, v: v, type: 'square', bp: 1500, q: 1.1, dec: 1, lo: 1 });
  }
  function organ(t, notes, dur, v) {
    for (var i = 0; i < notes.length; i++)
      tone({ t: t, f: mtof(notes[i]), dur: dur, v: v, wave: waves.organ, a: 0.03, r: 0.1, lo: 1 });
  }
  function organLead(t, m, dur, v, bend) {          // drawbar organ through a fast "Leslie" wobble
    ld(t, m, dur, v, bend, { wave: waves.organ, a: 0.008, r: 0.05, vib: [6.7, 11, 0], bd: 0.944 });
    tone({ t: t, f: mtof(m) * 2, dur: Math.min(dur, 0.05), v: v * 0.5, dec: 1, lo: 1 });   // key click / percussion
  }
  function piano(t, m, dur, v) {
    tone({ t: t, f: mtof(m), dur: dur, v: v, wave: waves.piano, lp: 4200, lp2: 900, dec: 1, a: 0.003, lo: 1 });
  }
  function pianoLead(t, m, dur, v, grace) {         // right-hand solo voice; "bend" becomes a crushed grace note
    if (grace) { piano(t, m - 1, 0.07, v * 0.7); t += 0.04; }
    tone({ t: t, f: mtof(m), dur: Math.max(dur, 0.3), v: v, wave: waves.piano, lp: 5200, lp2: 1100, dec: 1, a: 0.003 });
  }
  function accordion(t, m, dur, v, grace) {
    var f = mtof(m);
    if (grace) { tone({ t: t, f: mtof(m + 2), dur: 0.035, v: v * 0.5, type: 'square', lp: 2600, a: 0.006, r: 0.02 }); t += 0.045; dur = Math.max(0.05, dur - 0.045); }
    tone({ t: t, f: f, dur: dur, v: v * 0.5, type: 'square', det: -9, lp: 2600, a: 0.02, r: 0.05 });
    tone({ t: t, f: f, dur: dur, v: v * 0.5, type: 'sawtooth', det: 9, lp: 2600, a: 0.02, r: 0.05 });
  }
  function fiddle(t, m, dur, v, bend) {
    ld(t, m, dur, v, bend, { type: 'sawtooth', lp: 3200, a: 0.03, r: 0.06, vib: [6.2, 20, 0.06], bd: 0.944 });
  }
  function pad(t, notes, dur, v) {
    for (var i = 0; i < notes.length; i++) {
      var f = mtof(notes[i]);
      tone({ t: t, f: f, dur: dur, v: v, type: 'sawtooth', det: -8, lp: 1100, a: 0.18, r: 0.3, lo: 1 });
      tone({ t: t, f: f, dur: dur, v: v, type: 'sawtooth', det: 8, lp: 1100, a: 0.18, r: 0.3, lo: 1 });
    }
  }
  function fmBell(t, m, dur, v) {
    if (voices >= MAX_VOICES - 1) return;
    var f = mtof(m), car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
    car.frequency.value = f; mod.frequency.value = f * 3;
    mg.gain.setValueAtTime(f * 1.4, t); mg.gain.exponentialRampToValueAtTime(f * 0.08, t + dur * 0.8 + 0.05);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur + 0.3);
    mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(OUT);
    car.start(t); mod.start(t); car.stop(t + dur + 0.32); mod.stop(t + dur + 0.32);
    track(car, g);
  }
  function ping(t, f, dur, v, type) { tone({ t: t, f: f, dur: dur, v: v, type: type || 'sine', dec: 1 }); }

  // ------------------------------------------------- 1980s instrument rack
  /* FM electric piano: sine carrier, a 1:14 "tine" modulator that dies in ~0.1 s, a 1:1 "body" modulator. */
  function ep(t, m, dur, v, d) {
    if (voices >= MAX_VOICES - 3) return;
    var f = mtof(m), car = ctx.createOscillator(), tine = ctx.createOscillator(), tg = ctx.createGain();
    var body = ctx.createOscillator(), bg = ctx.createGain(), g = ctx.createGain(), end = t + dur + 0.45;
    car.frequency.value = f; tine.frequency.value = f * 14; body.frequency.value = f;
    tg.gain.setValueAtTime(f * 4.5, t); tg.gain.exponentialRampToValueAtTime(f * 0.04, t + 0.11);
    bg.gain.setValueAtTime(f * 0.95, t); bg.gain.exponentialRampToValueAtTime(f * 0.18, t + dur + 0.2);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(v * 0.3, t + dur); g.gain.linearRampToValueAtTime(0, end);
    tine.connect(tg); tg.connect(car.frequency); body.connect(bg); bg.connect(car.frequency); car.connect(g); g.connect(d || OUT);
    car.start(t); tine.start(t); body.start(t); car.stop(end + 0.02); tine.stop(end + 0.02); body.stop(end + 0.02);
    track(car, g);
  }
  function kick808(t, v) { tone({ t: t, f: 135, f2: 44, st: 0.07, dur: 0.46, v: v, dec: 1 }); }
  function clap(t, v) {
    for (var i = 0; i < 3; i++)
      noise({ t: t + i * 0.011, dur: i === 2 ? 0.17 : 0.012, v: v, type: 'bandpass', fc: 1250, q: 1.1, lo: i < 2 });
  }
  function cowbell(t, v) {
    tone({ t: t, f: 540, dur: 0.1, v: v, type: 'square', bp: 800, q: 2.5, dec: 1, lo: 1 });
    tone({ t: t, f: 800, dur: 0.1, v: v, type: 'square', bp: 800, q: 2.5, dec: 1, lo: 1 });
  }
  function rim(t, v) {
    tone({ t: t, f: 1750, dur: 0.035, v: v, type: 'triangle', dec: 1 });
    noise({ t: t, dur: 0.02, v: v * 0.6, type: 'bandpass', fc: 3200, q: 1.5, lo: 1 });
  }
  function crash(t, v) { noise({ t: t, dur: 1.1, v: v, type: 'highpass', fc: 5200, lo: 1 }); }
  /* Rhythm guitar: root + fifth (+ octave when open) sawtooths into the station's distortion bus d. */
  function chug(d, t, m, dur, v, open) {
    for (var i = 0; i < (open ? 3 : 2); i++)
      tone({ t: t, f: mtof(m + [0, 7, 12][i]), dur: dur, v: v, type: 'sawtooth', lp: open ? 2600 : 750, dec: open ? 0 : 1, a: 0.004, r: 0.05, d: d, lo: i === 2 });
  }
  function gtrLead(d, t, m, dur, v, bend) {
    ld(t, m, dur, v, bend, { type: 'sawtooth', lp: 3800, a: 0.012, r: 0.1, vib: [5.8, 30, 0.2], d: d });
  }
  function synLead(t, m, dur, v, bend) {
    ld(t, m, dur, v, bend, { type: 'sawtooth', det: -8, lp: 3000, a: 0.012, r: 0.09, vib: [5.6, 13, 0.16] });
    ld(t, m, dur, v * 0.7, bend, { type: 'square', det: 8, lp: 2200, a: 0.012, r: 0.09, vib: [5.6, 13, 0.16] });
  }
  function vox(t, m, dur, v, bend) {                // plain "singer" voice for verses
    ld(t, m, dur, v, bend, { type: 'triangle', a: 0.03, r: 0.09, vib: [5.2, 16, 0.2], bd: 0.944 });
    ld(t, m, dur, v * 0.5, bend, { type: 'sawtooth', lp: 1700, a: 0.03, r: 0.09, vib: [5.2, 16, 0.2], bd: 0.944 });
  }
  function sax(t, m, dur, v, bend) {                // sawtooth through a formant-ish bandpass + breath noise
    ld(t, m, dur, v, bend, { type: 'sawtooth', bp: 1100, q: 1.4, a: 0.04, r: 0.1, vib: [5, 24, 0.22], bd: 0.944 });
    ld(t, m, dur, v * 0.4, bend, { type: 'square', lp: 1500, a: 0.05, r: 0.1, vib: [5, 24, 0.22], bd: 0.944 });
    noise({ t: t, dur: Math.min(dur, 0.5), v: v * 0.1, type: 'bandpass', fc: 2600, q: 1.2, a: 0.03, lo: 1 });
  }
  function fretless(t, m, from, dur, v) {           // gliding bass: slides in from the previous note
    var f = mtof(m), f0 = from && from !== m ? mtof(from) : f * 0.944;
    tone({ t: t, f: f0, f2: f, st: 0.09, dur: dur, v: v * 0.6, type: 'triangle', lp: 900, a: 0.02, r: 0.08, vib: [4.6, 12, 0.3] });
    tone({ t: t, f: f0, f2: f, st: 0.09, dur: dur, v: v * 0.45, type: 'sawtooth', lp: 750, lp2: 420, lt: 0.2, a: 0.02, r: 0.08 });
  }
  function orchHit(t, m, v) {                        // "orchestra hit": stacked detuned saws, fast decay
    var iv = [-12, 0, 7, 12], i;
    for (i = 0; i < 4; i++)
      tone({ t: t, f: mtof(m + iv[i]), dur: 0.3, v: v, type: 'sawtooth', det: i * 10 - 15, lp: 3600, lp2: 700, lt: 0.25, dec: 1, a: 0.002, lo: i > 2 });
    noise({ t: t, dur: 0.08, v: v * 1.2, type: 'bandpass', fc: 1800, q: 0.6, lo: 1 });
  }
  function vpad(t, notes, dur, v) {                  // vocoder-ish chord: saws through a sweeping formant
    for (var i = 0; i < notes.length; i++)
      tone({ t: t, f: mtof(notes[i]), dur: dur, v: v, type: 'sawtooth', bp: 650, lp2: 2200, lt: dur * 0.7, q: 4.5, a: 0.02, r: 0.08, lo: 1 });
  }

  // ------------------------------------------------------- per-player buses
  /* A bus is one station (or the title theme): d = dry input (song gain), w = input that also feeds the
   * shared reverb, l = lead-melody input (into w, with its own level so the tune always sits on top),
   * eq = low shelf that keeps kick and bass from swallowing small speakers, o / sf = dry and send faders.
   * Effect chains are created lazily and die with the bus. */
  function makeBus(dest, sendDest, send) {
    var b = { o: ctx.createGain(), sf: ctx.createGain(), d: ctx.createGain(), w: ctx.createGain(), l: ctx.createGain(), s: ctx.createGain(),
      eq: ctx.createBiquadFilter(), n: [], lfo: [], send: send, pb: 0 };
    b.o.gain.value = 0; b.sf.gain.value = 0; b.s.gain.value = send; b.l.gain.value = LEAD;
    b.eq.type = 'lowshelf'; b.eq.frequency.value = 170; b.eq.gain.value = -4;
    b.d.connect(b.eq); b.eq.connect(b.o); b.o.connect(dest); b.l.connect(b.w); b.w.connect(b.d); b.w.connect(b.s); b.s.connect(b.sf); b.sf.connect(sendDest);
    return b;
  }
  function fadeBus(b, to, time) {
    var now = ctx.currentTime, p = [b.o.gain, b.sf.gain], i;
    for (i = 0; i < 2; i++) { p[i].cancelScheduledValues(now); p[i].setValueAtTime(p[i].value, now); p[i].linearRampToValueAtTime(to, now + time); }
  }
  function killBus(b, ms) {
    setTimeout(function () {
      var i, all = [b.o, b.sf, b.d, b.w, b.l, b.s, b.eq].concat(b.n);
      for (i = 0; i < b.lfo.length; i++) { try { b.lfo[i].stop(); } catch (e) {} }
      for (i = 0; i < all.length; i++) { try { all[i].disconnect(); } catch (e) {} }
    }, ms);
  }
  function distBus(b, key, lp, level, dest) {         // waveshaper distortion + lowpass "cabinet"
    if (b[key]) return b[key];
    var i = ctx.createGain(), sh = ctx.createWaveShaper(), f = ctx.createBiquadFilter(), o = ctx.createGain();
    sh.curve = distCurve; f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.8; o.gain.value = level;
    i.connect(sh); sh.connect(f); f.connect(o); o.connect(dest);
    b.n.push(i, sh, f, o);
    return (b[key] = i);
  }
  function chorusBus(b) {                            // one modulated delay shared by the electric piano
    if (b.cho) return b.cho;
    var i = ctx.createGain(), dl = ctx.createDelay(0.05), l = ctx.createOscillator(), lg = ctx.createGain(), m = ctx.createGain();
    dl.delayTime.value = 0.017; l.frequency.value = 0.8; lg.gain.value = 0.004; m.gain.value = 0.7;
    l.connect(lg); lg.connect(dl.delayTime); i.connect(b.d); i.connect(dl); dl.connect(m); m.connect(b.d); l.start();
    b.n.push(i, dl, lg, m); b.lfo.push(l);
    return (b.cho = i);
  }

  // ------------------------------------------------------------ song engine
  /* A song is data: tempo, key, a form string ("I4 V8 P4 C8 v4 S8 X8 O4" = section letter + bar count) and,
   * per section, a chord line and a melody line. Chords are "<semitones above the tonic><quality>" per bar
   * (a comma splits a bar in two). Melodies are "<semitones above the tonic>[b]:<length in steps>" tokens,
   * "-" is a rest, "b" bends/scoops into the note, "|" is a bar line (checked at load).
   * Sections: I intro, V verse, P pre-chorus, C chorus, v verse 2, S solo, X final chorus (lift), O outro. */
  var QUAL = { '': [0, 4, 7], m: [0, 3, 7], x: [0, 4, 7, 10], n: [0, 3, 7, 10], M: [0, 4, 7, 11], s: [0, 5, 7], d: [0, 3, 6, 9] };
  var SEC_NAME = { I: 'Intro', V: 'Verse', P: 'Pre-chorus', C: 'Chorus', v: 'Verse 2', S: 'Solo', X: 'Final chorus', O: 'Outro' };
  var ALT = { v: 'V', X: 'C', I: 'C', O: 'C', S: 'C' };
  var KEYS = ['C', 'D\u266d', 'D', 'E\u266d', 'E', 'F', 'F\u266f', 'G', 'A\u266d', 'A', 'B\u266d', 'B'];

  function parseCh(str, S, tag) {
    var bars = str.split(' '), out = [], i, j, p, m;
    for (i = 0; i < bars.length; i++) {
      p = bars[i].split(',');
      for (j = 0; j < p.length; j++) {
        m = /^(-?\d+)(\D?)$/.exec(p[j]);
        if (!m) { if (S) S.warn.push(tag + ' bar ' + (i + 1) + ': bad chord "' + p[j] + '"'); p[j] = [0, QUAL['']]; continue; }
        p[j] = [+m[1], QUAL[m[2]]];
      }
      out.push(p);
    }
    return out;
  }
  function parseMel(str, S, tag) {
    if (!str) return null;
    var bars = str.split('|'), at = [], pos = 0, i, j, tk, m, sum;
    for (i = 0; i < bars.length; i++) {
      tk = bars[i].replace(/^\s+|\s+$/g, '').split(/\s+/); sum = 0;
      for (j = 0; j < tk.length; j++) {
        m = /^(-?\d+|-)(b?):(\d+)$/.exec(tk[j]);
        if (!m) { S.warn.push(tag + ' bar ' + (i + 1) + ': bad token "' + tk[j] + '"'); continue; }
        if (m[1] !== '-') at[pos + sum] = [+m[1], +m[3], m[2] ? 1 : 0];
        sum += +m[3];
      }
      if (sum !== S.spb) S.warn.push(tag + ' bar ' + (i + 1) + ': ' + sum + ' steps, expected ' + S.spb);
      pos += sum;
    }
    return { len: pos, at: at };
  }
  function compile(S, style) {
    var f = S.form.split(' '), i, b, id, n, own, alt, sec, lifted = false;
    S.style = style; S.div = S.div || 4; S.spb = S.spb || 16; S.swing = S.swing || 0; S.gain = S.gain || 1; S.lift = S.lift || 0;
    S.sd = 60 / S.bpm / S.div; S.warn = []; S.secs = []; S.barSec = []; S.bars = 0;
    S.tonic = (S.key > 6 ? S.key - 12 : S.key) + (S.oct || 0);
    S.endCh = [[0, QUAL[S.end !== undefined ? S.end : S.mode === 'minor' ? 'm' : '']]];   // every song lands on its tonic
    for (i = 0; i < f.length; i++) {
      id = f[i].charAt(0); n = +f[i].slice(1); own = S.sec[id]; alt = S.sec[ALT[id]];
      if (id === 'X') lifted = true;
      sec = { id: id, k: id === 'v' ? 'V' : id === 'X' ? 'C' : id, name: SEC_NAME[id], bars: n, start: S.bars, v2: id === 'v', lift: lifted, tr: lifted ? S.lift : 0 };
      sec.ch = parseCh((own && own[0]) || alt[0], S, id);
      sec.mel = parseMel(own ? own[1] : id === 'S' ? '' : alt[1], S, id);
      for (b = 0; b < n; b++) S.barSec.push(i);
      S.secs.push(sec); S.bars += n;
    }
    S.steps = S.bars * S.spb; S.dur = S.steps * S.sd;
    return S;
  }

  // chord helpers for the styles
  function voic(c, base, shell) {                    // chord tones folded into the octave starting at base
    var o = [], pc = c.r % 12, q = c.q, i;
    for (i = shell && q.length > 3 ? 1 : 0; i < q.length; i++) o.push(base + ((pc + q[i] - base) % 12 + 12) % 12);
    return o;
  }
  function harm(c, m) {                              // nearest chord tone a third or more above m
    var pc = c.r % 12, q = c.q, n, i;
    for (n = m + 3; n < m + 10; n++) for (i = 0; i < q.length; i++) if ((n - pc - q[i]) % 12 === 0) return n;
    return m + 4;
  }
  function low(r) { return r > 45 ? r - 12 : r; }
  var TOMF = [235, 235, 185, 185, 140, 140, 105, 105];
  /* Drum fill across the second half of the last bar of a section. Returns true while it owns the kit. */
  function fill(c, kind, v) {
    if (!c.fill || c.st < c.half) return false;
    var i = c.st - c.half, n = c.half, x = i / n, t = c.t;
    if (kind === 't') { if (n === 6 || (i !== 1 && i !== 5)) tom(t, TOMF[Math.floor(x * 8)], v); if (i === 0) kick(t, v * 1.6); }
    else if (kind === 'r') { if (i === 0 || i >= n - 3) rim(t, v * (0.5 + 0.5 * x)); }
    else { snare(t, v * (0.4 + 0.6 * x) * (i % 3 === 0 ? 1.3 : 1), 0.08); if (i === n - 2) kick(t, 0.7); }
    return true;
  }

  var C = { note: null, _n: [0, 0, 0] };             // one reusable step context
  function playStep(S, step, t, bus) {
    var bar = Math.floor(step / S.spb), st = step % S.spb, sec = S.secs[S.barSec[bar]], sb = bar - sec.start, c = C;
    var fin = bar === S.bars - 1 && !S.loop, chs = fin ? S.endCh : sec.ch[sb % sec.ch.length], cur = chs.length > 1 && st >= S.spb / 2 ? chs[1] : chs[0], tr = S.tonic + sec.tr, ns, e;
    c.S = S; c.t = t; c.sd = S.sd; c.st = st; c.spb = S.spb; c.half = S.spb >> 1; c.bar = sb; c.n = sec.bars; c.g = bar;
    c.k = sec.k; c.id = sec.id; c.v2 = sec.v2; c.lift = sec.lift; c.tr = tr;
    c.first = sb === 0 && st === 0; c.fin = fin; c.fill = sb === sec.bars - 1 && !fin;
    c.dual = chs.length > 1; c.chg = st === 0 || (c.dual && st === c.half);
    c.r = 40 + ((cur[0] + tr - 40) % 12 + 12) % 12; c.q = cur[1];
    if (c.dual && st < c.half) c.nr = 40 + ((chs[1][0] + tr - 40) % 12 + 12) % 12;
    else if (bar === S.bars - 1 || (!S.loop && bar === S.bars - 2)) c.nr = 40 + ((tr - 40) % 12 + 12) % 12;
    else { ns = S.secs[S.barSec[bar + 1]]; c.nr = 40 + ((ns.ch[(bar + 1 - ns.start) % ns.ch.length][0][0] + S.tonic + ns.tr - 40) % 12 + 12) % 12; }
    e = sec.mel && sec.mel.at[(sb * S.spb + st) % sec.mel.len];
    if (e) { c.note = c._n; c._n[0] = 60 + tr + e[0] + (sec.id === 'S' ? (S.so || 0) : 0); c._n[1] = e[1] * S.sd * 0.92; c._n[2] = e[2]; }
    else c.note = null;
    c.x = bus; c.d = bus.d; c.w = bus.w; c.l = bus.l; OUT = bus.d;
    S.style(c);
  }

  // ------------------------------------------- station 0: second-line brass
  var B_SNA = [0.25, 0, 0.5, 0.2, 0.8, 0, 0.25, 0.5, 0.2, 0.3, 0.8, 0, 0.5, 0.2, 0.8, 0.35];
  var B_SNB = [0.5, 0.2, 0, 0.5, 0.8, 0.2, 0.5, 0, 0.25, 0.5, 0.8, 0.2, 0, 0.5, 0.8, 0.5];
  function brassStyle(c) {
    var t = c.t, st = c.st, sd = c.sd, k = c.k, r = c.r, n = c.note, odd = c.bar & 1, strut = c.S.feel === 'strut';
    var quiet = k === 'I' && c.bar < 2, big = k === 'C', ch = voic(c, 58), fifth = r <= 46 ? r + 7 : r - 5, hit, sv;
    if (c.fin) {
      if (!st) { kick(t, 0.9); snare(t, 0.3); hat(t, 0.18, true); bass(t, r, sd * 6, 0.42, 420); section(t, ch, sd * 6, 0.08); OUT = c.w; brass(t, ch[0] + 12, sd * 6, 0.16); }
      return;
    }
    // street beat: bass drum with the "big four" accent, busy syncopated snare, press rolls
    if (!fill(c, 's', 0.34)) {
      if (st === 0) kick(t, 0.75);
      if (strut ? st === 7 || st === 10 : st === 6 || (st === 10 && !odd)) kick(t, 0.5);
      if (st === 12) { kick(t, odd ? 0.95 : 0.55); if (odd) hat(t, 0.16, true); }
      if (!quiet) {
        sv = (odd !== strut ? B_SNB : B_SNA)[st];
        if (sv) snare(t, sv * 0.36, 0.1);
        if (c.bar % 4 === 3 && st >= 12) snare(t + sd * 0.5, 0.1 + (st - 12) * 0.04, 0.07);
      }
    }
    if (st % 4 === 2) hat(t, 0.07);
    if (c.first && (big || k === 'S')) crash(t, 0.12);
    // tuba
    if (st === 0) bass(t, r, sd * 2.6, 0.42, 420);
    if (st === 6) bass(t, r, sd * 1.3, 0.34, 420);
    if (st === 8) bass(t, c.dual ? r : fifth, sd * 2.6, 0.4, 420);
    if (st === 12) bass(t, r, sd * 1.6, 0.38, 420);
    if (st === 14) bass(t, c.nr > r ? c.nr - 1 : c.nr + 1, sd * 1.4, 0.34, 420);
    // horn section stabs
    hit = big ? (st === 0 || st === 3 || st === 14) : k === 'S' ? (st === 6 || st === 10) : odd ? (st === 3 || st === 14) : (st === 6 || st === 10);
    if (c.v2 && st === 8) hit = true;
    if (hit && !quiet && !(c.fill && st >= 8)) section(t, ch, sd * (st === 14 ? 1.8 : 1.1), k === 'S' ? 0.05 : 0.075);
    if (!n) return;
    OUT = c.l;
    if (k === 'S') brass(t, n[0], n[1], 0.2, 2700, n[2]);                 // trumpet solo
    else if (c.v2) brass(t, n[0] - 12, n[1], 0.21, 1300, n[2]);           // trombone takes verse 2
    else if (k === 'I' || k === 'O') brass(t, n[0] - 12, n[1], 0.14, 1100);
    else {
      brass(t, n[0], n[1], 0.17, 0, n[2]);
      if (big || k === 'P') brass(t, n[0] - 12, n[1], 0.1, 1300);
      if (c.lift) brass(t, harm(c, n[0]), n[1], 0.085);
    }
  }

  // ----------------------------------------------------- station 1: funk
  var F_BA = [[0, 0, 2], [3, 0, 1], [6, 3, 1], [7, 5, 1], [10, 10, 1], [11, 12, 1], [14, 7, 1]];
  var F_BB = [[0, 0, 2], [3, 0, 1], [6, 12, 1], [8, 10, 1], [10, 7, 2], [13, 5, 1], [14, 3, 1], [15, 4, 1]];
  var F_BF = [[0, 0, 2], [4, 12, 1], [6, 10, 1], [8, 7, 1], [10, 5, 1], [12, 3, 1], [13, 4, 1], [14, 7, 1], [15, 11, 1]];
  var T_BA = [[0, 0, 2], [2, 0, 1], [3, 12, 1], [6, 10, 1], [7, 0, 1], [10, 0, 2], [12, 7, 1], [14, 10, 1], [15, 11, 1]];
  var T_BB = [[0, 0, 2], [3, 0, 1], [4, 12, 1], [6, 7, 1], [8, 10, 2], [11, 12, 1], [12, 7, 1], [14, 5, 1], [15, 6, 1]];
  function funkStyle(c) {
    var t = c.t, st = c.st, sd = c.sd, k = c.k, r = c.r, n = c.note, odd = c.bar & 1, two = c.S.feel === 'two';
    var quiet = k === 'I' && c.bar < 2, big = k === 'C', third = c.q[1], rr = r + 12, pat, iv, i, cl;
    if (c.fin) {
      if (!st) { kick(t, 0.85); snare(t, 0.3, 0.15); hat(t, 0.14, true); bass(t, r, sd * 5, 0.42, 1500, 380); organ(t, [rr + 7, rr + 10, rr + 12 + third], sd * 6, 0.05); clav(t, [rr + 10, rr + 12 + third, rr + 19], 0.16); }
      return;
    }
    if (!fill(c, 's', 0.26)) {
      if (two ? (st === 0 || st === 6 || st === 10 || (odd && st === 15)) : odd ? (st === 0 || st === 3 || st === 10 || st === 13) : (st === 0 || st === 7 || st === 10)) kick(t, st === 0 ? 0.8 : 0.6);
      if (!quiet) { if (st === 4 || st === 12) snare(t, 0.38, 0.15); else if (st === 9 || st === 15) snare(t, 0.09, 0.06); }
    }
    if (st === 14 && odd) hat(t, 0.12, true); else hat(t, [0.11, 0.04, 0.08, 0.04][st % 4]);
    if (c.first && (big || k === 'S')) crash(t, 0.12);
    // slap-ish bass: snappy filter envelope, octave "pops"
    pat = c.fill ? F_BF : two ? (odd ? T_BB : T_BA) : odd ? F_BB : F_BA;
    for (i = 0; i < pat.length; i++) if (pat[i][0] === st) {
      iv = pat[i][1];
      if (iv === 3 && pat === F_BA) iv = third; else if (iv === 4 && third === 3) iv = 5; else if (iv === 11 && c.nr !== r) iv = 12;
      bass(t, r + iv, pat[i][2] * sd * 0.85, iv >= 10 ? 0.3 : 0.4, iv >= 10 ? 2600 : 1800, 380);
    }
    // clavinet-ish stabs + organ pad
    if (!quiet) {
      cl = c.v2 || big ? (st === 1 || st === 4 || st === 7 || st === 10 || st === 14) : odd ? (st === 0 || st === 3 || st === 6 || st === 11 || st === 14) : (st === 2 || st === 5 || st === 11 || st === 13);
      if (cl) clav(t, [rr + 10, rr + 12 + third, rr + 19], 0.16);
    }
    if (c.chg && k !== 'S') organ(t, [rr + 7, rr + 10, rr + 12 + third], sd * (c.dual ? 7 : 15), 0.035);
    if (!n) return;
    OUT = c.l;
    if (k === 'S') organLead(t, n[0], n[1], 0.15, n[2]);                   // organ solo
    else if (k === 'I' || k === 'O') organLead(t, n[0] - 12, n[1], 0.09);
    else {
      brass(t, n[0], n[1], 0.15, 1700, n[2]);
      if (big || c.v2) brass(t, n[0] - 12, n[1], 0.09, 1300);
      if (c.lift) brass(t, harm(c, n[0]), n[1], 0.08, 1700);
    }
  }

  // --------------------------------------------------- station 2: zydeco
  function zydecoStyle(c) {
    var t = c.t, st = c.st, sd = c.sd, k = c.k, r = c.r, n = c.note, waltz = c.spb === 12, big = k === 'C';
    var quiet = k === 'I' && c.bar < 2, ch = voic(c, 60), i, chank;
    if (c.fin) {
      if (!st) { kick(t, 0.8); snare(t, 0.25); bass(t, r, sd * 6, 0.44, 520); OUT = c.w; accordion(t, ch[0] + 12, sd * 6, 0.14); accordion(t, ch[1] + 12, sd * 6, 0.09); fiddle(t, ch[2] + 12, sd * 6, 0.08); }
      return;
    }
    if (waltz) {                                     // oom-pah-pah
      if (st === 0) { kick(t, 0.72); bass(t, r, sd * 3.4, 0.44, 520); }
      if (st === 8 && (c.bar & 1)) bass(t, c.nr !== r ? (c.nr > r ? c.nr - 1 : c.nr + 2) : r + 7, sd * 3, 0.36, 520);
      if (!fill(c, 's', 0.2) && !quiet && (st === 4 || st === 8)) snare(t, 0.15, 0.08);
      if (st % 2 === 0) noise({ t: t, dur: 0.05, v: st % 4 === 0 ? 0.085 : 0.045, type: 'bandpass', fc: 5400, q: 2.2, lo: 1 });
      chank = st === 4 || st === 8;
    } else {                                         // two-step
      if (st === 0 || st === 8) kick(t, 0.75);
      if (st === 7 && (c.bar & 1)) kick(t, 0.4);
      if (!fill(c, 's', 0.24) && !quiet && (st === 4 || st === 12)) snare(t, 0.3, 0.11);
      noise({ t: t, dur: 0.05, v: [0.1, 0.04, 0.075, 0.05][st % 4], type: 'bandpass', fc: 5400, q: 2.2, lo: 1 });  // rubboard
      if (st === 0) bass(t, r, sd * 3, 0.44, 520);
      if (st === 8) bass(t, r + 7, sd * 3, 0.4, 520);
      if (st === 14 && c.nr !== r) bass(t, c.nr > r ? c.nr - 1 : c.nr + 2, sd * 1.5, 0.36, 520);
      chank = st % 4 === 2;
    }
    if (big && (st % 4 === 0 || st === 6)) ping(t, 4700, st % 4 === 0 ? 0.16 : 0.05, 0.03);        // cajun triangle
    if (c.first && big) crash(t, 0.1);
    if (chank) for (i = 0; i < 3; i++)
      tone({ t: t, f: mtof(ch[i]), dur: sd * 1.1, v: 0.04, type: 'square', lp: 1900, a: 0.012, lo: 1 });
    if (!n) return;
    OUT = c.l;
    if (k === 'S') accordion(t, n[0], n[1], 0.17, n[2]);                   // accordion solo
    else if (c.v2 || k === 'P' || k === 'I' || k === 'O') {                // fiddle takes verse 2 and the pre-chorus
      fiddle(t, n[0], n[1], k === 'I' || k === 'O' ? 0.1 : 0.13, n[2]);
      if (k === 'P') accordion(t, n[0] - 12, n[1], 0.07);
    } else {
      accordion(t, n[0], n[1], 0.15, n[2]);
      if (big) fiddle(t, c.lift ? harm(c, n[0]) : n[0] + 12, n[1], 0.07);
    }
  }

  // --------------------------------------------------- station 3: synth-pop
  var N_ARP = [0, 1, 2, 3, 2, 1, 3, 2], N_ARP2 = [3, 2, 1, 0, 1, 2, 3, 1];
  function neonStyle(c) {
    var t = c.t, st = c.st, sd = c.sd, k = c.k, r = c.r, n = c.note, pop = c.S.feel === 'pop';
    var big = k === 'C' || k === 'S', thin = k === 'I' || k === 'O', quiet = k === 'I' && c.bar < 2, ch = voic(c, 57), a;
    if (c.fin) {
      if (!st) { kick(t, 0.8); crash(t, 0.16); bass(t, r, sd * 8, 0.36, 900, 300); OUT = c.w; gatedSnare(t, 0.4); pad(t, ch, sd * 10, 0.03); fmBell(t, ch[0] + 24, 1.5, 0.12); }
      return;
    }
    if (!quiet) {
      if (!fill(c, 't', 0.4)) {
        if (big || k === 'P' ? st % 4 === 0 : (st === 0 || st === 8 || (st === 10 && (c.bar & 1)))) kick(t, 0.8);
        if (st === 4 || st === 12) { OUT = c.w; gatedSnare(t, big ? 0.46 : 0.38); OUT = c.d; }
        if (k === 'P' && c.bar === c.n - 1 && st % 2 === 0) snare(t, 0.08 + st * 0.012, 0.07);     // build
      }
      if (big && st % 4 === 2) hat(t, 0.07, true); else hat(t, st % 4 === 2 ? 0.1 : 0.035);
    } else hat(t, st % 4 === 2 ? 0.08 : 0.03);
    if (c.first && (big || k === 'V')) crash(t, big ? 0.2 : 0.1);
    // bass: eighth-note octave bounce in the big sections, syncopated root line in the verses
    if (big || k === 'P') { if (st % 2 === 0) bass(t, r + (!pop && st % 4 === 2 ? 12 : st === 14 ? 12 : 0), sd * 1.5, 0.36, 1300, 320); }
    else if (!quiet && (st === 0 || st === 3 || st === 6 || st === 8 || st === 11 || st === 14)) bass(t, r + (st === 14 ? 12 : 0), sd * 1.6, 0.36, 1100, 320);
    // arpeggiator (rests in verse 1 so the second verse can lift)
    if (k !== 'V' || c.v2) {
      a = [ch[0], ch[1], ch[2], ch[0] + 12];
      tone({ t: t, f: mtof(a[(pop ? N_ARP2 : N_ARP)[st % 8]] + 12), dur: 0.13, v: big ? 0.05 : 0.04, type: 'square', lp: 2200, lp2: 700, dec: 1, lo: 1 });
    }
    if (c.chg) { OUT = c.w; pad(t, ch, sd * (c.dual ? 6.5 : 13), big ? 0.024 : 0.018); OUT = c.d; }
    if (!n) return;
    OUT = c.l;
    if (k === 'S') synLead(t, n[0], n[1], 0.1, n[2]);                      // synth solo with pitch-wheel bends
    else if (big) { synLead(t, n[0], n[1], 0.1); fmBell(t, n[0] + 12, n[1], 0.05); if (c.lift) synLead(t, harm(c, n[0]), n[1], 0.05); }
    else if (thin) { fmBell(t, n[0], n[1], 0.14); vox(t, n[0], n[1], 0.05); }
    else { vox(t, n[0], n[1], 0.13, n[2]); fmBell(t, n[0] + 12, n[1], 0.09); if (c.v2 || k === 'P') vox(t, n[0] - 12, n[1], 0.06); }
  }

  // ------------------------------------------------ station 4: blues piano
  var L_RUN = [24, 22, 19, 18, 17, 15, 12, 10, 7, 6, 5, 4];
  function bluesStyle(c) {
    var t = c.t, st = c.st, sd = c.sd, k = c.k, r = c.r, n = c.note, shuf = c.S.feel === 'shuf', beat = st / 3, tri = st % 3;
    var big = k === 'C', solo = k === 'S', ch = voic(c, 62, 1), walk, iv, m, i, pv;
    if (c.fin) {
      if (!st) { kick(t, 0.7); hat(t, 0.14, true); bass(t, r, sd * 8, 0.42, 480); for (i = 0; i < ch.length; i++) piano(t + i * 0.03, ch[i], 2.5, 0.12); piano(t, r, 2.5, 0.16); OUT = c.w; mutedTrumpet(t, ch[ch.length - 1] + 12, sd * 8, 0.2); }
      return;
    }
    // 12/8 kit
    if (!fill(c, 's', shuf ? 0.3 : 0.2)) {
      if (st === 0) kick(t, 0.65);
      if (st === 6 || (st === 11 && (c.bar & 1))) kick(t, shuf ? 0.55 : 0.4);
      if (st === 3 || st === 9) { OUT = c.w; snare(t, shuf ? 0.3 : 0.2, 0.2); OUT = c.d; }
    }
    hat(t, shuf ? [0.1, 0, 0.07][tri] : [0.09, 0.03, 0.06][tri]);
    if (c.first && (big || solo)) crash(t, 0.1);
    // walking bass, one note per beat with a chromatic approach into chord changes
    if (tri === 0) {
      walk = (c.bar & 1) ? [12, 10, 9, 7] : [0, 4, 7, 9]; iv = walk[beat]; if (iv === 4) iv = c.q[1];
      m = r + iv; if (beat === 3 && c.nr !== r) m = c.nr + (c.nr > r ? -1 : 1);
      bass(t, m, sd * 2.6, 0.42, 480);
    }
    // piano: rolling triplets (slow) or boogie left hand + off-beat chords (shuffle); it lays out under its own solo
    pv = 0.11 * [1, 0.55, 0.7][tri];
    if (k === 'I' && c.bar === c.n - 1) piano(t, 60 + c.tr + L_RUN[st], 0.5, 0.17);            // turnaround run
    else if (solo) { if (c.chg) organ(t, ch, sd * 11, 0.03); if (tri === 0 && beat % 2) for (i = 0; i < ch.length; i++) piano(t, ch[i] - 12, 0.3, 0.06); }
    else if (shuf) {
      if (tri !== 1) piano(t, r + 12 + [0, 0, c.q[1], c.q[1], 7, 7, 9, 9][beat * 2 + (tri ? 1 : 0)], 0.28, 0.1);
      if (tri === 2 && (beat === 1 || beat === 3 || big)) for (i = 0; i < ch.length; i++) piano(t, ch[i], 0.3, 0.085);
    } else if (!big) { if (k !== 'I' || tri === 0) for (i = 0; i < ch.length; i++) piano(t, ch[i], 0.4, pv); }
    else if (tri === 0) for (i = 0; i < ch.length; i++) piano(t, ch[i] + 12, 0.45, pv);
    else if (tri === 1) piano(t, ch[ch.length - 1] + 12, 0.35, pv * 1.3);
    else { piano(t, ch[0] + 12, 0.35, pv); piano(t, ch[1] + 12, 0.35, pv); }
    if (st === 0 && !shuf) piano(t, r, 1.4, 0.16);
    if (big && c.chg) { organ(t, ch, sd * 11, 0.028); section(t, ch, sd * 2.2, 0.05); }
    if (!n) return;
    OUT = c.l;
    if (solo) pianoLead(t, n[0], n[1], 0.24, n[2]);                         // piano solo
    else if (c.v2) { mutedTrumpet(t, n[0], n[1], 0.36, n[2]); brass(t, n[0] - 12, n[1], 0.08, 1100); }
    else if (k === 'O') mutedTrumpet(t, n[0], n[1], 0.3);
    else { mutedTrumpet(t, n[0], n[1], 0.4, n[2]); if (c.lift) mutedTrumpet(t, harm(c, n[0]), n[1], 0.2); }
  }

  // ------------------------------------------------- station 5: arena rock
  function rockStyle(c) {
    var t = c.t, st = c.st, sd = c.sd, k = c.k, r = c.r, n = c.note, ballad = c.S.feel === 'ballad', odd = c.bar & 1;
    var big = k === 'C' || k === 'S', G = distBus(c.x, 'gt', 2500, 0.2, c.d), L = distBus(c.x, 'ld', 3300, 0.14, c.x.l), ch, drums;
    if (c.fin) {
      if (!st) { kick(t, 0.9); crash(t, 0.22); chug(G, t, r, sd * (ballad ? 12 : 10), 0.3, 1); bass(t, low(r), sd * 10, 0.4, 700, 300); OUT = c.w; gatedSnare(t, 0.5); if (ballad) piano(t, r + 24, 3, 0.14); }
      return;
    }
    if (ballad) {
      // piano arpeggios all the way through; the band comes in by degrees and the chorus is huge
      ch = voic(c, 55);
      if (st % 2 === 0) piano(t, [ch[0], ch[1], ch[2], ch[1], ch[0] + 12, ch[1], ch[2], ch[1]][st / 2] + (big ? 12 : 0), sd * 5, big ? 0.12 : k === 'I' ? 0.3 : 0.2);
      if (c.chg) { piano(t, r, sd * 8, k === 'I' ? 0.3 : 0.2); if (!big) { OUT = c.w; organ(t, voic(c, 60), sd * (c.dual ? 7 : 15), k === 'I' ? 0.035 : 0.022); OUT = c.d; } }
      drums = big ? 2 : c.v2 || k === 'O' || (k === 'P' && c.bar > 0) ? 1 : 0;
      if (drums && !fill(c, 't', 0.42)) {
        if (st === 0 || (drums > 1 && (st === 10 || (odd && st === 7)))) kick(t, drums > 1 ? 0.85 : 0.6);
        if (st === 8) { OUT = c.w; if (drums > 1) gatedSnare(t, 0.55); else rim(t, 0.2); OUT = c.d; }
        if (st % 2 === 0) hat(t, drums > 1 ? 0.08 : 0.05);
      }
      if (big) {
        if (c.first) crash(t, 0.22);
        if (c.chg) { chug(G, t, r, sd * (c.dual ? 7.6 : 15.6), 0.3, 1); OUT = c.w; pad(t, voic(c, 60), sd * (c.dual ? 7 : 15), 0.016); OUT = c.d; }
        if (st % 2 === 0) bass(t, low(r), sd * 1.8, 0.36, 700, 300);
      } else if (c.chg && k !== 'I') bass(t, low(r), sd * (c.dual ? 7 : 14), 0.34, 500);
    } else {
      // rocker: big gated snare on 2 and 4, palm-muted eighths, open power chords in the chorus
      if ((k !== 'I' || c.bar >= 2) && !fill(c, 't', 0.42)) {
        if (st === 0 || st === 8 || (st === 10 && odd) || (big && st === 6 && !odd)) kick(t, 0.85);
        if (st === 4 || st === 12) { OUT = c.w; gatedSnare(t, 0.55); OUT = c.d; }
      }
      if (st % 2 === 0) hat(t, big ? 0.1 : 0.08, big && st % 4 === 0);
      if (c.first && k !== 'P') crash(t, 0.22);
      if (big) { if (st === 0 || st === 6 || st === 12) chug(G, t, r, sd * (st === 12 ? 3.6 : 5.6), 0.3, 1); else if (st % 2 === 0) chug(G, t, r, sd * 1.1, 0.24, 0); }
      else if (k === 'P') { if (c.chg) chug(G, t, r, sd * 15.5, 0.3, 1); if (c.bar === c.n - 1 && st % 2 === 0 && st) chug(G, t, r, sd * 1.1, 0.26, 0); }
      else if (st % 2 === 0) chug(G, t, r, sd * (st === 0 || (odd && st === 12) ? 1.9 : 1.1), 0.3, st === 0 || (odd && st === 12));
      if (st % 2 === 0 && (k !== 'I' || c.bar >= 2)) bass(t, low(r), sd * 1.7, 0.4, 700, 300);
    }
    if (!n || k === 'I') return;
    OUT = c.l;
    if (k === 'S') gtrLead(L, t, n[0], n[1], 0.4, n[2]);                   // guitar solo: bends and wide vibrato
    else if (big || k === 'O') { gtrLead(L, t, n[0], n[1], 0.32, n[2]); vox(t, n[0] - 12, n[1], 0.07); if (c.lift) gtrLead(L, t, harm(c, n[0]), n[1], 0.2); }
    else { vox(t, n[0], n[1], 0.15, n[2]); if (c.v2) vox(t, n[0] + 12, n[1], 0.04); }
  }

  // ---------------------------------------- station 6: electro-funk / freestyle
  var EK_F = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], EK_L = [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0];
  var E_COW = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0];
  var EB_A = [[0, 0, 2], [3, 0, 1], [4, 12, 1], [6, 0, 2], [10, 0, 1], [11, 10, 1], [12, 12, 1], [14, 7, 2]];
  var EB_B = [[0, 0, 2], [3, 12, 1], [6, 0, 1], [7, 0, 1], [8, 10, 2], [11, 7, 1], [12, 0, 2], [14, 12, 1], [15, 10, 1]];
  var EB_L = [[0, 0, 2], [2, 12, 1], [3, 0, 1], [4, 12, 2], [6, 0, 1], [7, 0, 1], [8, 12, 2], [10, 0, 2], [12, 12, 1], [13, 0, 1], [14, 12, 2]];
  function elecStyle(c) {
    var t = c.t, st = c.st, sd = c.sd, k = c.k, r = c.r, n = c.note, free = c.S.feel === 'free', odd = c.bar & 1;
    var big = k === 'C' || k === 'S', thin = k === 'I' || k === 'O', quiet = k === 'I' && c.bar < 2, ch = voic(c, 60), lr = low(r), pat, iv, i;
    if (c.fin) {
      if (!st) { kick808(t, 0.85); bass(t, lr, sd * 6, 0.4, 1200, 300); OUT = c.w; clap(t, 0.3); orchHit(t, r + 24, 0.09); }
      return;
    }
    if (!fill(c, 't', 0.42)) {
      if ((free ? EK_L : EK_F)[st] || (!free && odd && st === 13)) kick808(t, 0.85);
      if (!quiet && (st === 4 || st === 12)) { OUT = c.w; clap(t, 0.3); OUT = c.d; }
      if (free && odd && st === 15 && !quiet) clap(t, 0.15);
    }
    hat(t, [0.1, 0.045, 0.075, 0.045][st % 4]);
    if (st === 14 || (big && st % 4 === 2)) hat(t, 0.08, true);
    if (!quiet && k !== 'P' && E_COW[st] && (big || odd)) cowbell(t, 0.07);
    if (c.first && big) crash(t, 0.16);
    if (!quiet) {                                    // syncopated synth bass
      pat = free ? EB_L : odd ? EB_B : EB_A;
      for (i = 0; i < pat.length; i++) if (pat[i][0] === st) {
        iv = pat[i][1];
        bass(t, lr + iv, pat[i][2] * sd * 0.85, iv >= 10 ? 0.3 : 0.4, iv >= 10 ? 2400 : 1700, 340);
      }
    }
    if (big ? (st === 0 || (!odd && (st === 3 || st === 6)) || (odd && st === 14)) : (k === 'P' && c.bar === c.n - 1 && st < 8 && st % 4 === 0)) {
      OUT = c.w; orchHit(t, r + 24, 0.085); OUT = c.d;
    }
    if (!quiet && (st === 0 || st === 6 || (k !== 'V' && st === 10))) { OUT = c.w; vpad(t, ch, sd * (st === 0 ? 4.5 : 2.6), 0.13); OUT = c.d; }
    if (free && (big || c.v2 || thin))
      tone({ t: t, f: mtof([ch[0], ch[1], ch[2], ch[0] + 12][N_ARP[st % 8]] + 12), dur: 0.12, v: 0.045, type: 'square', lp: 2400, lp2: 800, dec: 1, lo: 1 });
    if (!n) return;
    OUT = c.l;
    if (k === 'S') synLead(t, n[0], n[1], 0.1, n[2]);
    else if (big) { synLead(t, n[0], n[1], 0.11); fmBell(t, n[0] + 12, n[1], 0.05); if (c.lift) synLead(t, harm(c, n[0]), n[1], 0.055); }
    else if (thin) { fmBell(t, n[0] + 12, n[1], 0.13); ld(t, n[0], n[1], 0.06, 0, { type: 'square', lp: 1900, a: 0.01, r: 0.06 }); }
    else { ld(t, n[0], n[1], 0.13, n[2], { type: 'square', lp: 2100, a: 0.01, r: 0.06, vib: [5.5, 12, 0.15] }); if (c.v2) fmBell(t, n[0] + 12, n[1], 0.06); }
  }

  // ------------------------------------------- station 7: late-night R&B
  function smoothStyle(c) {
    var t = c.t, st = c.st, sd = c.sd, k = c.k, r = c.r, n = c.note, odd = c.bar & 1, E = chorusBus(c.x);
    var big = k === 'C' || k === 'S', thin = k === 'I' || k === 'O', quiet = k === 'I' && c.bar < 2, ch = voic(c, 53), lr = low(r), ln = low(c.nr), i, m = 0, len = 0;
    if (c.fin) {
      if (!st) { kick(t, 0.5); for (i = 0; i < ch.length; i++) ep(t + i * 0.04, ch[i], sd * 10, 0.07, E); fretless(t, lr, c.x.pb, sd * 8, 0.42); c.x.pb = lr; OUT = c.w; rim(t, 0.2); ep(t + 0.2, ch[0] + 24, sd * 8, 0.05); }
      return;
    }
    if (!quiet) {
      if (!fill(c, 'r', 0.22)) {
        if (st === 0 || st === 10 || (odd && st === 7)) kick(t, 0.5);
        if (st === 4 || st === 12) { OUT = c.w; rim(t, 0.24); OUT = c.d; }
      }
      hat(t, st % 2 === 0 ? (st % 4 === 2 ? 0.08 : 0.05) : (big ? 0.03 : 0));
      if (big && st === 14) hat(t, 0.045, true);
    }
    // electric piano: rolled chord on the change, soft pushes, a high answer note in the chorus
    if (c.chg) for (i = 0; i < ch.length; i++) ep(t + i * 0.012, ch[i], sd * 5.5, 0.085, E);
    else if (st === 6 || st === 11) for (i = 1; i < ch.length; i++) ep(t, ch[i], sd * 2, 0.055, E);
    if (big && st === 14) ep(t, ch[ch.length - 1] + 12, sd * 2, 0.05, E);
    // fretless bass
    if (!quiet) {
      if (c.chg) { m = lr; len = 5; } else if (st === 6) { m = lr + 7; len = 2; } else if (st === 8) { m = lr + 12; len = 3.5; }
      else if (st === 12) { m = lr + 7; len = 2; } else if (st === 14) { m = ln !== lr ? ln + (ln > lr ? -1 : 1) : lr + 10; len = 2; }
      if (m) { fretless(t, m, c.x.pb, len * sd * 0.95, 0.42); c.x.pb = m; }
    }
    if (big && c.chg) { OUT = c.w; organ(t, voic(c, 60, 1), sd * (c.dual ? 7 : 15), 0.022); OUT = c.d; }
    if (!n) return;
    OUT = c.l;
    if (thin) ep(t, n[0], n[1], 0.09);
    else {
      sax(t, n[0], n[1], k === 'S' ? 0.2 : 0.17, n[2]);
      if (k === 'C') fmBell(t, n[0] + 12, n[1], 0.03);
      if (c.lift && k === 'C') sax(t, harm(c, n[0]), n[1], 0.07);
      if (c.v2) ep(t, n[0] + 12, n[1], 0.035);
    }
  }

  // --------------------------------------------------------- title theme
  function themeStyle(c) {
    var t = c.t, st = c.st, sd = c.sd, k = c.k, r = c.r, n = c.note, E = chorusBus(c.x), build = k === 'C';
    var ch = voic(c, 53), lr = low(r), pv = k === 'I' ? 0.1 : 0.06, i;
    if (!st) noise({ t: t, dur: sd * 16, v: 0.012, type: 'bandpass', fc: 700, fc2: 1100, q: 0.6, a: sd * 6, gate: 1, lo: 1 });   // humid air
    if (k !== 'I' || c.bar >= 2) {                   // slow drum machine, half-time, long reverb on the snare
      if (st === 0 || st === 10 || (build && st === 7)) kick808(t, k === 'I' ? 0.4 : 0.5);
      if (st === 8) { OUT = c.w; snare(t, build ? 0.32 : 0.22, 0.22); rim(t, 0.1); OUT = c.d; }
      hat(t, st % 4 === 2 ? 0.05 : st % 2 === 0 ? 0.025 : st >= 14 ? 0.02 : 0);
      if (build && c.bar === c.n - 1 && st >= 8 && st % 2 === 0) tom(t, TOMF[st - 8], 0.3);
    }
    if (c.chg) for (i = 0; i < ch.length; i++) ep(t + i * 0.04, ch[i], sd * 10, k === 'I' ? 0.14 : 0.09, E);
    if (st === 6) ep(t, ch[2] + 12, sd * 4, pv, E);
    if (st === 10) ep(t, ch[1] + 12, sd * 3, pv * 0.9, E);
    if (st === 13) ep(t, ch[ch.length - 1] + 12, sd * 3, pv * 0.8, E);
    if (k !== 'I') {
      if (st === 0) { fretless(t, lr, c.x.pb, sd * 9, 0.32); c.x.pb = lr; }
      if (st === 10) { fretless(t, lr + 7, c.x.pb, sd * 5, 0.26); c.x.pb = lr + 7; }
    }
    if ((k === 'P' || build) && st === 0) { OUT = c.w; pad(t, voic(c, 60), sd * 15, build ? 0.02 : 0.014); OUT = c.d; }
    if (build) {                                     // the brass gathers bar by bar
      if (c.first) crash(t, 0.12);
      if (st === 0) { OUT = c.w; section(t, voic(c, 58), sd * 14, 0.035 + 0.012 * c.bar); OUT = c.d; }
    }
    if (!n) return;
    OUT = c.l;
    if (k === 'I') ep(t, n[0] + 12, n[1], 0.12);
    else if (build) { brass(t, n[0], n[1], 0.15 + 0.012 * c.bar, 2000); brass(t, n[0] - 12, n[1], 0.1, 1200); brass(t, harm(c, n[0] - 12), n[1], 0.06, 1500); }
    else { mutedTrumpet(t, n[0], n[1], 0.46, n[2]); brass(t, n[0], n[1], 0.035, 900); }    // the lonely horn
  }

  // ---------------------------------------------------------------- songs
  /* All titles, artists and tunes are invented for this game. sec.<letter> = [chords, melody];
   * sections not listed borrow from another (v<-V, X/I/O/S<-C). lift = key change at the final chorus. */
  var SONGS = {
    wbrz: [brassStyle, {
      title: 'Sunday on the Neutral Ground', by: 'The Lafourche Street Thunder Brass', bpm: 108, key: 10, swing: 0.2, lift: 2, gain: 1.03,
      form: 'I4 V8 P4 C8 v4 S4 X8 O2',
      sec: {
        V: ['0 0 5 0 7 5 0 7', '-:4 16:2 19:2 16:3 12:3 14:2 | 16:4 12:4 -:8 | -:4 17:2 21:2 17:3 12:3 14:2 | 16:6 19:2 16:8 | -:4 19:2 21:2 19:3 14:3 17:2 | 17:4 21:4 24:6 21:2 | 19:3 16:3 12:2 14:3 16:3 12:2 | 14:8 -:8'],
        P: ['5 5 0 7', '21:2 21:2 -:2 21:2 24:4 21:4 | 21:2 21:2 -:2 21:2 24:2 21:2 17:4 | 19:2 19:2 -:2 19:2 24:4 19:4 | 19:3 21:3 23:2 26:8'],
        C: ['0 5 0 7 0 5 0,7 0', '24:4 24:2 22:2 19:4 16:4 | 21:4 21:2 19:2 17:8 | 24:4 24:2 22:2 19:4 24:4 | 26:6 23:2 19:8 | 24:4 24:2 22:2 19:4 16:4 | 21:4 21:2 19:2 17:4 21:4 | 24:3 22:3 19:2 21:3 19:3 17:2 | 16:2 19:2 24:12'],
        S: ['0x 5x 0x 7x', '12:2 15b:2 16:2 19:2 22:3 19:3 16:2 | 24b:6 22:2 21:2 17:2 15:2 17:2 | 19:1 22:1 24:2 27b:6 24:2 22:2 19:2 | 19:2 23:2 26:2 31b:10']
      }
    }, {
      title: 'Lock Street Strut', by: 'Press End Benevolent Horns', bpm: 96, key: 7, mode: 'minor', swing: 0.22, feel: 'strut', gain: 1.03,
      form: 'I4 V8 P4 C8 v4 S4 X4 O2',
      sec: {
        V: ['0m 0m 5m 0m 0m 8 7 7', '12:4 15:2 14:2 12:4 10:2 12:2 | 15:6 14:2 12:8 | 17:4 20:2 19:2 17:4 15:2 17:2 | 19:6 17:2 15:8 | 12:4 15:2 14:2 12:4 15:2 19:2 | 20:6 19:2 15:8 | 18:4 18:2 21:2 18:4 14:4 | 14:2 18:2 21:12'],
        P: ['5m 5m 8 7', '-:2 17:2 17:2 20:2 17:4 12:4 | -:2 17:2 17:2 20:2 24:4 20:4 | -:2 20:2 20:2 22:2 20:4 15:4 | 21:4 21:2 18:2 21:8'],
        C: ['0m 3 8 7', '19:3 19:3 19:2 22:4 19:4 | 22:3 22:3 22:2 24:2 22:2 19:4 | 20:3 20:3 20:2 24:4 20:4 | 21:6 18:2 14:8'],
        S: ['0m 5m 0m 7', '12:2 15:2 17:2 18b:2 19:4 22:4 | 24b:6 22:2 20:2 17:2 15:2 12:2 | 19:1 22:1 24:2 27b:8 24:2 22:2 | 21:2 18:2 21:2 26b:10']
      }
    }],
    funk: [funkStyle, {
      title: 'Greasy Dime', by: "Li'l Augie & the Sidemeat", bpm: 96, key: 4, swing: 0.1, lift: 1, so: -12, end: 'x', gain: 1.23,
      form: 'I4 V8 P4 C8 v4 S4 X4 O2',
      sec: {
        V: ['0x 0x 0x 5x 0x 0x 5x 0x', '-:8 -:2 10:1 11:1 12:2 -:2 | -:2 12:2 10:2 7:2 10:3 7:3 4:2 | -:8 -:2 10:1 11:1 12:2 -:2 | -:2 12:2 9:2 7:2 9:8 | -:8 -:2 14:1 15:1 16:2 -:2 | -:2 16:2 14:2 12:2 10:3 7:3 10:2 | 9:3 12:3 15:2 14:4 12:4 | 10:2 11:2 12:12'],
        P: ['5x 5x 7x 7x', '12:2 -:1 12:2 -:1 12:2 15:4 12:4 | 12:2 -:1 12:2 -:1 12:2 15:2 17:2 15:4 | 14:2 -:1 14:2 -:1 14:2 17:4 14:4 | 14:2 15:2 17:2 19:2 21:8'],
        C: ['0x 3 5x 0x 0x 3 5x 7x', '16:3 16:3 14:2 12:4 10:4 | 15:3 15:3 14:2 10:8 | 12:3 12:3 14:2 15:4 12:4 | 10:2 11:2 12:12 | 16:3 16:3 14:2 12:4 10:4 | 15:3 15:3 14:2 10:4 15:4 | 12:3 12:3 14:2 15:4 12:4 | 14:4 17:4 19:8'],
        S: ['0x 0x 5x 0x', '12:1 15:1 16:2 19:2 22:2 19:1 22:1 24b:6 | 22:2 19:2 17:2 15:1 16:1 12:4 10:2 12:2 | 21:1 24:1 21:1 24:1 21:1 24:1 21:2 19:2 17:2 15:4 | 16:2 19:2 22:2 24:2 28b:8']
      }
    }, {
      title: 'Red Beans Monday', by: 'The Bellefleur Groove Commission', bpm: 104, key: 2, mode: 'minor', swing: 0.1, feel: 'two', so: -12, end: 'n', gain: 1.12,
      form: 'I4 V8 P4 C8 v4 S8 X4 O2',
      sec: {
        V: ['0n 0n 5x 5x', '12:2 -:2 12:1 10:1 12:2 15:3 12:3 10:2 | 7:2 10:2 12:4 -:8 | 12:2 -:2 12:1 9:1 12:2 15:3 12:3 9:2 | 5:2 9:2 12:4 -:8 | 12:2 -:2 12:1 10:1 12:2 15:3 17:3 19:2 | 17:2 15:2 12:4 -:8 | 17:2 -:2 17:1 15:1 17:2 21:3 17:3 15:2 | 14:2 12:2 9:4 -:8'],
        P: ['8M 8M 7x 7x', '15:4 15:2 12:2 15:4 19:4 | 15:4 15:2 12:2 15:2 19:2 22:4 | 14:4 14:2 11:2 14:4 19:4 | 19:2 19:2 19:2 19:2 23b:8'],
        C: ['0n 5x 8M 7x', '12:3 10:3 7:2 10:4 7:4 | 9:3 7:3 5:2 9:8 | 12:3 10:3 8:2 10:4 8:4 | 7:4 11:4 14:8'],
        S: ['0n 0n 5x 5x', '12:1 15:1 17:2 19:2 22:2 24b:8 | 24:2 22:2 19:2 17:2 15:1 17:1 15:2 12:4 | 21:1 24:1 21:1 24:1 21:1 24:1 21:1 24:1 27b:8 | 27:2 24:2 21:2 19:2 17:4 19:4 | 24:1 27:1 29:2 31b:6 29:2 27:2 24:2 | 27:2 24:2 22:2 19:2 22:1 24:1 22:2 19:4 | 17:2 19:2 21:2 24:2 27:2 29:2 31:4 | 33b:12 -:4']
      }
    }],
    zyde: [zydecoStyle, {
      title: 'Bayou Lanterne Two-Step', by: 'Nonc Alcide & the Mudbug Ramblers', bpm: 126, key: 0, swing: 0.08, lift: 2, so: -12, gain: 1.21,
      form: 'I4 V8 P4 C8 v8 S8 X8 O2',
      sec: {
        V: ['0 0 5 0 0 0 7 0', '4:2 7:2 12:2 9:2 7:2 4:2 7:4 | 4:2 2:2 0:2 2:2 4:4 7:4 | 5:2 9:2 12:2 9:2 5:2 9:2 12:4 | 7:2 4:2 0:2 4:2 7:8 | 4:2 7:2 12:2 9:2 7:2 4:2 7:2 12:2 | 16:2 14:2 12:2 9:2 7:4 4:4 | 11:2 14:2 11:2 7:2 5:2 7:2 11:2 14:2 | 12:4 7:4 12:8'],
        P: ['5 5 7 7', '9:4 12:4 17:4 12:4 | 9:2 9:2 12:2 12:2 17:4 12:4 | 11:4 14:4 19:4 14:4 | 11:2 11:2 14:2 14:2 19:2 17:2 14:2 11:2'],
        C: ['5 0 7 0', '17:4 17:2 16:2 14:2 12:2 9:4 | 12:4 16:4 19:8 | 19:4 19:2 17:2 14:2 11:2 14:4 | 16:4 12:4 12:8 | 17:4 17:2 16:2 14:2 12:2 9:4 | 12:4 16:4 19:4 24:4 | 23:4 19:2 17:2 14:2 11:2 14:4 | 12:12 -:4'],
        S: ['0 0 5 0 0 7 7 0', '12:1 14:1 16:1 14:1 12:1 14:1 16:1 19:1 24b:4 19:2 16:2 | 12:2 16:2 19:2 16:2 12:1 14:1 16:1 14:1 12:4 | 17:1 19:1 21:1 19:1 17:1 19:1 21:1 24:1 29b:4 24:2 21:2 | 24:2 19:2 16:2 19:2 24:4 28b:4 | 28:1 26:1 24:1 26:1 28:1 26:1 24:1 19:1 24:1 19:1 16:1 19:1 24:2 28:2 | 26:2 23:2 19:2 23:2 26:1 28:1 26:1 23:1 19:4 | 17:1 19:1 23:1 26:1 29:2 26:2 23:1 26:1 29:1 31:1 35b:4 | 24:2 28:2 31:2 28:2 24:8']
      }
    }, {
      title: 'La Valse du Dernier Tramway', by: 'Les Fr\u00e8res Tonnerre', bpm: 144, key: 7, spb: 12, gain: 1.29,
      form: 'I4 V16 P4 C16 v8 S8 X16 O4',
      sec: {
        V: ['0 0 5 5 0 0 7 7 0 0 5 5 0 7 0 0', '16:4 14:4 12:4 | 16:8 19:4 | 21:4 19:4 17:4 | 21:12 | 19:4 16:4 12:4 | 14:4 16:4 19:4 | 18:4 21:4 18:4 | 14:12 | 16:4 14:4 12:4 | 16:8 19:4 | 21:4 24:4 21:4 | 19:8 17:4 | 16:4 19:4 16:4 | 14:4 18:4 14:4 | 12:12 | 12:8 -:4'],
        P: ['5 5 7 7', '17:4 21:4 24:4 | 21:8 17:4 | 18:4 21:4 26:4 | 26:8 21:2 23:2'],
        C: ['5 5 0 0 7 7 0 0', '24:8 21:4 | 24:4 21:4 17:4 | 19:8 16:4 | 19:12 | 26:8 21:4 | 26:4 21:4 18:4 | 19:8 23:4 | 24:12 | 24:8 21:4 | 24:4 29:4 24:4 | 28:8 24:4 | 19:12 | 26:8 21:4 | 18:4 21:4 26:4 | 24:12 | 24:8 -:4'],
        S: ['0 0 5 5 7 7 0 0', '12:2 16:2 19:2 24:2 19:2 16:2 | 12:2 14:2 16:2 19:2 24b:4 | 17:2 21:2 24:2 29:2 24:2 21:2 | 17:2 19:2 21:2 24:2 29b:4 | 26:2 21:2 18:2 21:2 26:2 30:2 | 33b:4 30:2 26:2 21:2 18:2 | 19:2 24:2 28:2 31:2 28:2 24:2 | 24b:12']
      }
    }],
    neon: [neonStyle, {
      title: 'Chrome Heart Avenue', by: 'Glass Pelican', bpm: 122, key: 9, mode: 'minor', lift: 2, gain: 1,
      form: 'I4 V8 P4 C8 v4 S8 X8 O4',
      sec: {
        V: ['0m 8 3 10', '-:2 7:2 7:2 5:2 7:4 3:4 | -:2 8:2 8:2 7:2 5:4 3:4 | -:2 7:2 7:2 5:2 7:4 10:4 | 7:6 5:2 2:8 | -:2 7:2 7:2 5:2 7:4 12:4 | -:2 12:2 12:2 10:2 8:4 7:4 | -:2 10:2 10:2 7:2 10:4 15:4 | 14:6 12:2 14:8'],
        P: ['5m 10 5m 7', '5:2 5:2 8:2 5:2 12:4 8:4 | 5:2 5:2 10:2 5:2 14:4 10:4 | 5:2 5:2 8:2 5:2 12:4 17:4 | 14:8 11:4 14:4'],
        C: ['8 10 0m 0m 8 10 3 7', '12:6 12:2 15:4 12:4 | 14:6 14:2 17:4 14:4 | 19:8 15:4 12:4 | 15:6 14:2 12:8 | 12:6 12:2 15:4 12:4 | 14:6 14:2 17:4 14:4 | 19:8 22:4 19:4 | 19:4 14:4 11:8'],
        S: [null, '12b:4 15:2 17:2 19b:6 17:2 | 14:2 17:2 19:2 22b:6 19:2 17:2 | 24b:8 22:2 19:2 15:2 12:2 | 15:2 12:2 10:2 12:2 7:4 12b:4 | 8:2 12:2 15:2 20:2 19:4 15:4 | 10:2 14:2 17:2 22:2 24b:4 22:4 | 27b:6 24:2 22:2 19:2 15:2 19:2 | 23b:8 26:8']
      }
    }, {
      title: 'Polaroid Summer', by: 'The Lakeshore Arcade', bpm: 108, key: 2, feel: 'pop', lift: 2, gain: 1,
      form: 'I4 V8 P4 C8 v4 S4 X8 O2',
      sec: {
        V: ['0 9m 5 7 0 9m 2m 7', '4:2 4:2 7:2 4:2 9:4 7:4 | 4:2 4:2 7:2 4:2 12:4 9:4 | 5:2 5:2 9:2 5:2 12:4 9:4 | 11:6 9:2 7:8 | 4:2 4:2 7:2 4:2 9:4 12:4 | 14:2 14:2 12:2 9:2 12:4 9:4 | 5:2 5:2 9:2 5:2 14:4 12:4 | 11:4 12:4 14:8'],
        P: ['2m 4m 5 7', '9:4 9:2 7:2 9:4 5:4 | 11:4 11:2 9:2 11:4 7:4 | 12:4 12:2 11:2 12:4 9:4 | 14:6 14:2 16:4 14:4'],
        C: ['5 7 0 9m 5 7 0 0', '-:2 12:2 12:2 14:2 12:4 9:4 | -:2 14:2 14:2 16:2 14:4 11:4 | 16:6 14:2 12:4 9:4 | 9:6 11:2 12:8 | -:2 12:2 12:2 14:2 12:4 9:4 | -:2 14:2 14:2 16:2 14:4 11:4 | 16:6 19:2 16:4 14:4 | 12:12 -:4'],
        S: ['5 7 0 9m', '12:2 14:2 16b:4 19:4 16:2 14:2 | 14:2 16:2 19b:4 23:4 21:2 19:2 | 24b:8 21:2 19:2 16:2 12:2 | 14b:6 12:2 9:4 11:4']
      }
    }],
    blue: [bluesStyle, {
      title: 'Three A.M. on Sidemen', by: 'Big Tante Rose', bpm: 72, key: 0, div: 3, spb: 12, end: 'x', gain: 1,
      form: 'I4 V4 P2 C4 v4 S4 X4 O2',
      sec: {
        I: ['0x 5x 0x 7x', ''],
        V: ['0x 5x 0x 0x', '-:3 12:2 10:1 12:3 15b:3 | 15:2 12:1 9:3 5:6 | -:3 12:2 10:1 12:3 16:3 | 15:2 12:1 10:3 7:6'],
        P: ['5x 6d', '17:3 17:2 15:1 17:3 21:3 | 18:3 18:2 15:1 18:3 21:3'],
        C: ['5x 0x 2x 7x', '24:6 21:2 17:1 21:3 | 19:6 16:3 12:3 | 21:6 18:2 14:1 18:3 | 19:3 17:3 14:6'],
        S: ['0x 5x 0x 7x', '12:1 15:1 16:1 19:1 22:1 24:1 27b:3 24:2 22:1 | 24:1 21:1 17:1 21:1 24:1 27:1 29:3 27:2 24:1 | 28:1 24:1 19:1 28:1 24:1 19:1 27:1 24:1 19:1 22:2 19:1 | 23:1 26:1 29:1 31:3 29:1 26:1 23:1 19:3']
      }
    }, {
      title: 'Pawnshop Shuffle', by: 'Slim Guidroz & His Late Fees', bpm: 116, key: 7, div: 3, spb: 12, feel: 'shuf', end: 'x', gain: 1,
      form: 'I4 V8 P4 C8 v4 S8 X8 O2',
      sec: {
        I: ['0x 5x 0x 7x', ''],
        V: ['0x 0x 0x 0x 5x 5x 0x 0x', '-:3 19:2 19:1 22:2 19:1 16:3 | 15:1 16:2 12:3 -:6 | -:3 19:2 19:1 22:2 19:1 24:3 | 22:2 19:1 16:3 12:6 | -:3 21:2 21:1 24:2 21:1 17:3 | 15:2 17:1 21:3 -:6 | -:3 19:2 19:1 22:2 19:1 16:3 | 15:1 16:2 12:9'],
        P: ['7x 5x 0x 7x', '26:3 23:2 21:1 18:3 21:3 | 24:3 21:2 19:1 17:3 21:3 | 19:2 16:1 12:3 15:1 16:2 12:3 | -:3 14:2 18:1 21:6'],
        C: ['5x 5x 0x 0x 5x 5x 7x 7x', '24:3 24:2 21:1 24:3 27b:3 | 24:6 -:6 | 24:3 24:2 22:1 24:3 28:3 | 24:6 -:6 | 24:3 24:2 21:1 24:3 27b:3 | 24:3 21:3 17:6 | 26:3 26:2 24:1 26:3 30:3 | 26:6 21:3 18:3'],
        S: ['0x 5x 0x 0x 5x 5x 0x 7x', '19:1 22:1 24:1 27b:3 24:2 22:1 19:3 | 21:2 24:1 27:2 24:1 21:2 17:1 15:3 | 28:1 31:1 28:1 31:1 28:1 31:1 28:2 24:1 22:3 | 19:2 22:1 24:2 27:1 28:6 | 33:2 29:1 27:2 24:1 21:2 24:1 27:3 | 29:1 27:1 24:1 21:1 17:1 15:1 17:3 21:3 | 24:2 22:1 19:2 16:1 15:1 16:2 12:3 | 14:1 18:1 21:1 24:3 26:6']
      }
    }],
    rock: [rockStyle, {
      title: 'Levee Lightning', by: 'Gatorhide', bpm: 132, key: 4, lift: 2, gain: 0.76,
      form: 'I4 V8 P4 C8 v8 S8 X8 O4',
      sec: {
        I: ['0 0 10 5', ''],
        V: ['0 0 10 5', '-:4 7:2 7:2 10:2 7:2 5:2 7:2 | 7:2 5:2 3:2 0:2 3b:4 0:4 | -:4 5:2 5:2 10:2 5:2 2:2 5:2 | 5:2 5:2 0:2 -2:2 0:8 | -:4 7:2 7:2 10:2 7:2 12:2 10:2 | 12:4 10:2 7:2 10b:4 7:4 | -:4 10:2 10:2 14:2 10:2 5:2 10:2 | 9:4 12:4 12:8'],
        P: ['5 5 7 7', '12:2 12:2 12:2 9:2 12:4 9:4 | 12:2 12:2 12:2 9:2 12:4 17:4 | 14:2 14:2 14:2 11:2 14:4 11:4 | 14:4 15:4 18:8'],
        C: ['0 3 5 0 0 3 10 7', '19:8 16:4 12:4 | 15:6 14:2 10:8 | 9:4 12:4 17:8 | 16:12 -:4 | 19:8 16:4 12:4 | 15:6 19:2 22:8 | 22:6 17:2 14:8 | 14:4 11:4 14b:8'],
        S: [null, '12:2 15:2 17b:4 19:2 17:2 15:2 12:2 | 15:2 17:2 19:2 22:2 24b:8 | 24:2 22:2 21:2 17:2 21b:4 24:4 | 28b:8 24:2 22:2 19:2 16:2 | 19:1 22:1 24:1 22:1 19:1 22:1 24:1 22:1 19:2 24:2 27b:4 | 27:4 22:2 19:2 22b:8 | 26:2 22:2 26:2 29b:6 26:4 | 23:4 26b:12']
      }
    }, {
      title: 'Rain on Harbor Gate', by: 'Night Ferry', bpm: 72, key: 7, feel: 'ballad', lift: 2, gain: 0.87,
      form: 'I4 V4 P2 C4 v4 S4 X4 O2',
      sec: {
        I: ['0,7 9m,5 0,7 5,7', ''],
        V: ['0,7 9m,5 0,7 5,7', '-:2 16:2 16:2 14:2 16:4 14:4 | 16:2 19:2 19:4 17:2 16:2 12:4 | -:2 16:2 16:2 14:2 16:4 21:4 | 19:6 17:2 14:8'],
        P: ['9m 5,7', '16:2 16:2 19:2 16:2 24:4 19:4 | 17:2 17:2 21:2 24:2 26:8'],
        C: ['5,7 0,9m 5,7 0', '24:6 24:2 26:6 21:2 | 28:8 24:4 21:4 | 24:6 24:2 26:6 28:2 | 31:4 28:4 24:8'],
        S: [null, '24:2 26:2 28b:4 26:2 24:2 21:4 | 19:2 24:2 28:2 31b:6 28:2 24:2 | 33b:6 31:2 30b:4 26:4 | 28:2 26:2 24:2 21:2 24b:8']
      }
    }],
    elec: [elecStyle, {
      title: 'Circuit Breaker Boogie', by: 'Voltage Krewe', bpm: 116, key: 5, mode: 'minor', lift: 1, oct: -12, gain: 1.05,
      form: 'I4 V8 P4 C8 v4 S8 X8 O2',
      sec: {
        V: ['0n 0n 10 5', '-:2 12:1 12:1 -:1 10:1 12:2 15:2 12:2 -:4 | -:2 12:1 12:1 -:1 10:1 12:2 7:2 10:2 -:4 | -:2 10:1 10:1 -:1 7:1 10:2 14:2 10:2 -:4 | 9:3 12:3 14:2 12:8 | -:2 12:1 12:1 -:1 10:1 12:2 15:2 12:2 -:4 | -:2 12:1 12:1 -:1 10:1 12:2 15:2 17:2 -:4 | -:2 14:1 14:1 -:1 10:1 14:2 17:2 14:2 -:4 | 17:3 14:3 12:2 12:8'],
        P: ['8 8 10 10', '15:4 15:2 12:2 15:4 12:4 | 15:4 15:2 12:2 15:2 17:2 15:4 | 17:4 17:2 14:2 17:4 14:4 | 17:2 17:2 19:2 17:2 19:2 20:2 22:4'],
        C: ['0m 10 8 10 0m 10 8 7', '19:3 19:3 15:2 19:4 -:4 | 17:3 17:3 14:2 17:4 -:4 | 15:3 15:3 12:2 15:2 17:2 20:4 | 22:6 19:2 17:8 | 19:3 19:3 15:2 19:4 -:4 | 17:3 17:3 14:2 17:4 -:4 | 15:3 15:3 12:2 15:2 17:2 20:4 | 19:8 23:4 19:4'],
        S: [null, '12:1 15:1 17:1 19:1 22b:4 19:2 17:2 15:2 12:2 | 14:2 17:2 22:2 26b:6 22:2 19:2 | 24:2 20:2 17:2 15:2 20b:4 24:4 | 26:1 24:1 22:1 19:1 22:1 19:1 17:1 14:1 17b:8 | 24b:6 27:2 24:2 22:2 19:4 | 22:3 26:3 29:2 26:8 | 27:2 24:2 20:2 24:2 27:2 29:2 32b:4 | 31b:8 26:4 23:4']
      }
    }, {
      title: 'Midnight on Crown Street', by: 'Sugar Static', bpm: 118, key: 11, mode: 'minor', feel: 'free', lift: 2, gain: 0.9,
      form: 'I4 V8 P4 C8 v4 S4 X8 O4',
      sec: {
        V: ['0m 0m 8 10', '12:2 14:2 15:4 14:2 12:2 10:2 12:2 | -:4 12:2 14:2 15:2 19:2 15:4 | 12:2 14:2 15:4 14:2 12:2 8:2 12:2 | 14:6 12:2 10:8 | 12:2 14:2 15:4 14:2 12:2 10:2 12:2 | -:4 12:2 14:2 15:2 19:2 22:4 | 20:2 19:2 15:4 19:2 15:2 12:4 | 14:4 17:4 22:8'],
        P: ['5m 5m 7 7', '17:2 17:2 20:2 17:2 24:4 20:4 | 17:2 17:2 20:2 17:2 24:2 22:2 20:4 | 19:2 19:2 23:2 19:2 26:4 23:4 | 26:8 23:4 26:4'],
        C: ['0m 5m 10 3 0m 5m 7 7', '19:3 19:3 19:2 22:2 19:2 15:4 | 20:3 20:3 20:2 24:2 20:2 17:4 | 22:3 22:3 22:2 26:2 22:2 17:4 | 19:6 15:2 19:8 | 19:3 19:3 19:2 22:2 19:2 15:4 | 20:3 20:3 20:2 24:2 20:2 17:4 | 23:3 23:3 23:2 26:2 23:2 19:4 | 19:4 23:4 26:8'],
        S: ['0m 5m 10 7', '12:1 14:1 15:1 19:1 24b:4 22:2 19:2 15:2 19:2 | 20:2 24:2 29b:4 27:2 24:2 20:4 | 26:1 22:1 17:1 22:1 26:1 22:1 17:1 22:1 29b:4 26:4 | 23:2 26:2 31b:12']
      }
    }],
    smooth: [smoothStyle, {
      title: 'Velvet After Hours', by: 'Odile Fontaine', bpm: 84, key: 3, swing: 0.1, lift: 1, end: 'M', gain: 1,
      form: 'I4 V4 P2 C4 v4 S4 X4 O4',
      sec: {
        V: ['0M 9n 2n 7', '-:4 7:2 9:2 11:6 7:2 | 9:4 7:2 4:2 7:8 | -:4 9:2 12:2 14:6 12:2 | 11:3 9:3 7:2 -:8'],
        P: ['5M,4n 2n,7', '12:4 12:2 14:2 14:4 11:4 | 12:2 14:2 16:4 17:6 14:2'],
        C: ['5M 4n 2n,7 0M', '19:6 17:2 16:4 12:4 | 14:6 16:2 14:8 | 12:2 14:2 17:4 19:6 17:2 | 16:12 -:4'],
        S: [null, '12:1 14:1 16:2 19b:4 21:2 19:2 16:4 | 23b:6 21:2 19:2 16:2 14:4 | 12:1 14:1 17:1 21:1 24b:4 23:2 21:2 19:2 17:2 | 19b:10 16:2 14:2 12:2']
      }
    }, {
      title: 'Satin Streetcar', by: 'The Bastion Quartet', bpm: 78, key: 6, mode: 'minor', swing: 0.12, lift: 1, oct: -12, end: 'n', gain: 1,
      form: 'I4 V4 P2 C4 v4 S4 X4 O2',
      sec: {
        V: ['0n 5n 8M 7x', '-:2 12:2 10:2 7:2 10:4 7:4 | 8:2 7:2 5:2 3:2 5:8 | -:2 12:2 10:2 7:2 12:4 15:4 | 14:6 11:2 7:8'],
        P: ['5n,7n 8M,10', '12:2 12:2 15:4 14:2 14:2 17:4 | 15:2 15:2 19:4 17:2 19:2 22:4'],
        C: ['3M 10 0n 8M,7x', '22:4 19:2 15:2 19:8 | 22:4 17:2 14:2 17:8 | 19:4 15:2 12:2 15:4 19:4 | 20:6 19:2 17:8'],
        S: [null, '15:2 19:2 22b:4 24:2 22:2 19:4 | 26b:6 22:2 17:2 14:2 17:4 | 12:1 15:1 19:1 22:1 24:2 27b:6 24:2 22:2 | 20:2 24:2 27:4 23b:8']
      }
    }],
    // talk-radio bed: reuses smoothStyle's quiet comping but with a very short, sparse loop and
    // low gain -- it is meant to sit under constant spoken banter, not to be listened to for itself.
    talk: [smoothStyle, {
      title: 'Dock Street Hold Music', by: 'House Rhythm Section', bpm: 72, key: 0, mode: 'minor', swing: 0.05, end: 'n', gain: 0.52,
      form: 'I4 V4 O2',
      sec: {
        I: ['0n 5n 7x 0n', '-:4 7:4 5:4 3:8 | -:4 7:4 10:4 7:8'],
        V: ['0n 5n 7x 0n', '-:4 7:4 5:4 3:8 | -:4 7:4 10:4 7:8'],
        O: ['0n 5n', '-:8 -:8']
      }
    }],
    // swap-shop hold music bed, same idea as "talk" above -- quiet comping under Dot's
    // classifieds, not a song meant to be listened to for itself.
    lot: [smoothStyle, {
      title: 'Gretna Exchange', by: 'House Rhythm Section', bpm: 76, key: 5, mode: 'major', swing: 0.08, end: 'n', gain: 0.5,
      form: 'I4 V4 O2',
      sec: {
        I: ['0 5 7x 0', '-:4 7:4 5:4 3:8 | -:4 7:4 10:4 7:8'],
        V: ['0 5 7x 0', '-:4 7:4 5:4 3:8 | -:4 7:4 10:4 7:8'],
        O: ['0 5', '-:8 -:8']
      }
    }]
  };
  var THEME = {
    title: 'Neutral Ground (Main Title)', by: 'Original score', bpm: 66, key: 2, mode: 'minor', swing: 0.06, oct: -12, gain: 1.2,
    form: 'I4 V4 P4 C4',
    sec: {
      I: ['0n 8M 5n 7x', '-:8 19:4 17:4 | 15:12 -:4 | -:8 20:4 19:4 | 17:8 16:8'],
      V: ['0n 8M 3M 7x', '-:4 19:6 17:2 15:4 | 15:8 12:4 -:4 | -:4 15:2 17:2 19:6 22:2 | 23b:8 19:4 -:4'],
      P: ['5n 0n 8M 7x', '-:2 22:2 24b:4 22:2 20:2 17:4 | 19:10 17:2 15:4 | -:2 20:2 22:4 24:4 27b:4 | 26:8 23:8'],
      C: ['8M 10 5n 7x', '27:6 26:2 24:4 20:4 | 26:6 24:2 22:8 | 24:4 22:4 20:4 22:4 | 23:4 21:4 19:8']
    }
  };

  function mkPlayer(songs, clock) {
    var P = { songs: songs, cyc: 0, i: 0, step: -1, t0: 0, last: 0, clock: clock, g: null }, i;
    for (i = 0; i < songs.length; i++) P.cyc += songs[i].dur;
    return P;
  }
  var PLAYERS = [], themeP;
  (function () {
    for (var i = 0; i < stations.length; i++) {
      var def = SONGS[stations[i].id], list = [], j;
      for (j = 1; j < def.length; j++) list.push(compile(def[j], def[0]));
      PLAYERS.push(mkPlayer(list, true));
    }
    THEME.loop = true;
    themeP = mkPlayer([compile(THEME, themeStyle)], false);
  })();
  function songInfo(S, id) {
    var form = [], i;
    for (i = 0; i < S.secs.length; i++) form.push({ id: S.secs[i].id, name: S.secs[i].name, bars: S.secs[i].bars });
    return { station: id, title: S.title, artist: S.by, bpm: S.bpm, key: KEYS[S.key] + ' ' + (S.mode || 'major'), lift: S.lift,
      meter: S.spb === 16 ? '4/4' : S.div === 3 ? '12/8' : '3/4', bars: S.bars, duration: S.dur, form: form, warnings: S.warn };
  }

var recordings84 = (function () {
    // One transport. The original synth covers loading, blocked play and failed slots.
    var MUSIC = {"blue":[{"f":"blue1.mp3","title":"Three A.M. on Sidemen","by":"Big Tante Rose","dur":146.8,"bpm":66,"key":"C","secs":[["After hours",0.0],["The long way home",7.3],["Six strings",50.9],["Last call",94.5],["Lights out",138.2]],"g":1},{"f":"blue2.mp3","title":"Pawnshop Shuffle","by":"Slim Guidroz & His Late Fees","dur":141.6,"bpm":116,"key":"G","secs":[["Open for business",0.0],["The ticket",8.3],["Ivories",33.1],["Wire and wood",57.9],["Cash only",82.8],["Everybody in",107.6],["Paid in full",132.4]],"g":1}],"wbrz":[{"f":"brass1.mp3","title":"Sunday on the Neutral Ground","by":"The Lafourche Street Thunder Brass","dur":143.7,"bpm":108,"key":"Bb major","secs":[["Call the block",0.0],["Sunday shoes",8.9],["Up the avenue",26.7],["Neutral ground",35.6],["Parasol verse",53.3],["Gather round",71.1],["Slide feature",80.0],["Everybody in",97.8],["Shout chorus",115.6],["Home again",133.3]],"g":1},{"f":"brass2.mp3","title":"Lock Street Strut","by":"Press End Benevolent Horns","dur":141.6,"bpm":96,"key":"G minor","secs":[["Down by the lock",0.0],["Low slide",10.0],["Draw the crowd",30.0],["Stop and strut",40.0],["Tenor on the corner",60.0],["Across the canal",80.0],["Whole block stops",100.0],["Horn chase",120.0],["Last word",130.0]],"g":1}],"chase":[{"f":"chase.mp3","title":"Blue Lights on the Causeway","by":"Original score","dur":119.7,"bpm":138,"key":"D minor","secs":[["Contact",0.0],["Blue lights",7.0],["On ramp",20.9],["Causeway",34.8],["Blackout",48.7],["Overtake",62.6],["Blind bend",76.5],["Two lanes",90.4],["Redline",111.3]],"g":1}],"elec":[{"f":"elec1.mp3","title":"Midnight on Crown Street","by":"Sugar Static","dur":139.4,"bpm":118,"key":"B minor","secs":[["Streetlights",0.0],["Verse",8.1],["Climb",24.4],["Crown Street",40.7],["Second verse",56.9],["Percussion break",73.2],["Voltage",89.5],["Shout chorus",105.8],["Last train",130.2]],"g":1}],"funk":[{"f":"funk1.mp3","title":"Greasy Dime","by":"Li'l Augie & the Sidemeat","dur":139.8,"bpm":96,"key":"E7","secs":[["Hook",0.0],["Verse",10.0],["Climb",30.0],["Dime",40.0],["Reply",60.0],["Leslie",80.0],["Shout",110.0],["Button",130.0]],"g":1},{"f":"funk2.mp3","title":"Red Beans Monday","by":"The Bellefleur Groove Commission","dur":147.7,"bpm":104,"key":"D Dorian","secs":[["Call",0.0],["Verse",9.2],["Lift",27.7],["Monday",36.9],["Kitchen",55.4],["Hands",73.8],["Trades",92.3],["Parade",120.0],["Cut",138.5]],"g":1}],"neon":[{"f":"neon1.mp3","title":"Chrome Heart Avenue","by":"Glass Pelican","dur":143.3,"bpm":122,"key":"A minor","secs":[["Ignition",0.0],["Verse",7.9],["Build",23.6],["Avenue",31.5],["Second verse",55.1],["Underpass",70.8],["Guitar solo",78.7],["Climb",102.3],["Key lift",110.2],["Tail lights",133.8]],"g":1},{"f":"neon2.mp3","title":"Polaroid Summer","by":"The Lakeshore Arcade","dur":144.1,"bpm":108,"key":"D major","secs":[["Flashbulb",0.0],["Lakeside",8.9],["Build",26.7],["Summer",35.6],["Second verse",53.3],["Afterimage",71.1],["Tenor feature",80.0],["Return",106.7],["Last summer",115.6],["Photograph",133.3]],"g":1}],"rock":[{"f":"rock1.mp3","title":"Levee Lightning","by":"Gatorhide","dur":139.8,"bpm":132,"key":"E","secs":[["Wire",0.0],["Verse",7.3],["Climb",29.1],["Lightning",36.4],["Reply",50.9],["Hands",72.7],["Duel",80.0],["Fuse",101.8],["Shout",109.1],["Tag",123.6],["Strike",130.9]],"g":1},{"f":"rock2.mp3","title":"Rain on Harbor Gate","by":"Night Ferry","dur":149.2,"bpm":72,"key":"G","secs":[["Glass",0.0],["Lights",13.3],["Rise",33.3],["Harbor",40.0],["Letters",66.7],["Crossing",86.7],["Flood",106.7],["Dawn",133.3]],"g":1}],"smooth":[{"f":"smooth1.mp3","title":"Velvet After Hours","by":"Odile Fontaine","dur":144.5,"bpm":84,"key":"Eb major","secs":[["Blue glass",0.0],["First verse",11.4],["Invitation",34.3],["Velvet",45.7],["Second verse",68.6],["After hours",91.4],["Lift",114.3],["Goodnight",137.1]],"g":1}],"theme":[{"f":"theme.mp3","title":"Neutral Ground (Main Title)","by":"Original score","dur":103.6,"bpm":66,"key":"D minor","secs":[["Rain on the rail",0.0],["Last ferry",14.5],["The levee",29.1],["Neutral Ground",43.6],["Wake",72.7],["Rain again",87.3]],"g":1}],"zyde":[{"f":"zyde1.mp3","title":"Bayou Lanterne Two-Step","by":"Nonc Alcide & the Mudbug Ramblers","dur":138.2,"bpm":126,"key":"C major","secs":[["Strike",0.0],["Match",7.6],["Rise",30.5],["Lantern",38.1],["Alley",53.3],["Reeds",68.6],["Bow",83.8],["Lift",99.0],["Shout",114.3],["Button",129.5]],"g":1},{"f":"zyde2.mp3","title":"La Valse du Dernier Tramway","by":"Les Fr\u00e8res Tonnerre","dur":138.4,"bpm":144,"key":"G major","secs":[["Bell",0.0],["Passage",5.0],["Climb",25.0],["Tram",35.0],["Silence",55.0],["Detour",75.0],["Return",95.0],["Skyline",105.0],["Terminus",125.0]],"g":1}]};
    var musicRoot = (function () {
      var s = document.currentScript, u;
      try {
        u = new URL('music/', (s && s.src) || location.href);
        if (u.protocol === location.protocol && u.host === location.host &&
            /^(https?:|file:)$/.test(u.protocol) && !u.username && !u.password) return u.href;
      } catch (e) {}
      return '';
    }());
    var primer = 'data:audio/wav;base64,UklGRkQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YSAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
    var media, trim, cueFilter, air, primed = false, offline = location.protocol === 'file:';
    var epoch = Date.now(), gone = false, retryWake = 0, missed = Object.create(null);
    var nearSince = 0, chaseUntil = 0, tapes = [], tapeIndex = 0, tapeStation = -1, previousStation = 0;

    function signalSiren(on, distance, hardStop) {
      // hardStop: the player was just busted/wasted/respawned — cut the chase timer
      // dead instead of running the normal "siren just went off" branch below, which
      // arms one more 4s stretch of chase music (chaseUntil = now + 4000) whenever the
      // player had already been pursued 3+ seconds, so the busted/wasted sting was
      // immediately followed by the chase track starting up again under it.
      if (hardStop) { nearSince = 0; chaseUntil = 0; return; }
      var now = Date.now();
      if (on && (distance === undefined || distance > 0.15)) {
        if (!nearSince) nearSince = now;
        if (now - nearSince >= 3000) chaseUntil = now + 4000;
      } else {
        if (nearSince && now - nearSince >= 3000) chaseUntil = now + 4000;
        nearSince = 0;
      }
    }

    // Failed tracks still occupy their original slot. Never rebase a playlist on errors.
    function broadcast(i, role, now) {
      var id = stations[i] && stations[i].id, list = MUSIC[id], len = 0, j, pos, cycle;
      if (!Array.isArray(list) || !list.length) return null;
      for (j = 0; j < list.length; j++) len += list[j].dur;
      pos = (now - epoch) / 1000 + i * 53.7;
      cycle = Math.floor(pos / len);
      pos -= cycle * len;
      for (j = 0; j < list.length - 1 && pos >= list[j].dur; j++) pos -= list[j].dur;
      return { role: role, id: id, track: list[j], slot: id + '/' + cycle + '/' + j, at: pos };
    }

    function selection(now) {
      var k, t;
      if (themeOn) k = 'theme';
      else if (radioOn) {
        if (station < 0) return null;
        if (station !== tapeStation) {
          previousStation = station;
          return broadcast(station, 'radio', now);
        }
        t = tapes[tapeIndex];
        return t ? { role: 'tape', id: 'tapes', track: t, at: t.pos } : null;
      } else if (now < chaseUntil || (nearSince && now - nearSince >= 3000)) k = 'chase';
      else if (ambKind === 'parade') return broadcast(0, 'parade', now);
      t = k && MUSIC[k] && MUSIC[k][0];
      return t ? { role: k, id: k, track: t, slot: k, at: 0 } : null;
    }

    function quiet() { return gone || hidden || document.hidden || muted; }
    function front(role) { return !!(air && air.live && air.role === role); }

    // Called in place of the scheduler's runPlayer, never in place of the SFX scheduler.
    function deckPlayer() {
      if (!front('radio') && !front('theme') && !front('tape')) return runPlayer.apply(this, arguments);
    }

    function mixMedia(r) {
      var cue = r.role !== 'radio' && r.role !== 'tape';
      var v = r.live && !quiet() ? r.track.g : 0;
      if (cue) v *= (1 - 0.7 * duckAmt) * (r.role === 'parade' ? 0.55 : r.role === 'chase' ? 0.8 : 1);
      if (offline) {
        v *= musicVol * 0.8 * 0.72 * (cue ? 1 : 1 - 0.88 * duckAmt);
        try { media.volume = clamp01(v); } catch (e) {}
        media.muted = !(v > 0);
      } else if (v !== r.level) {
        trim.gain.setTargetAtTime(v, ctx.currentTime, 0.025);
        r.level = v;
      }
    }

    function detach(remember) {
      var r = air;
      if (!r) return;
      air = null;                       // invalidate every outstanding play() before pause/load
      if (remember && r.role === 'tape' && r.played && !media.ended) r.track.pos = media.currentTime || 0;
      if (trim) {
        trim.gain.cancelScheduledValues(ctx.currentTime);
        trim.gain.setValueAtTime(0, ctx.currentTime);
        trim.disconnect();
      } else media.muted = true;
      media.pause();
      media.removeAttribute('src');
      media.load();
      if (r.blob) URL.revokeObjectURL(r.blob);
    }

    function advanceTape(broken) {
      if (air && air.role === 'tape') detach(false);
      if (!tapes.length) return;
      tapes[tapeIndex].pos = 0;
      if (broken) tapes.splice(tapeIndex, 1);
      else tapeIndex++;
      tapeIndex %= tapes.length || 1;
      if (!tapes.length) window.AudioSys.setStation(previousStation);
    }

    function failed(r, now) {
      if (r !== air) return;
      if (r.role === 'tape') { advanceTape(true); return; }
      if (r.track) missed[r.track.f] = { slot: r.slot, until: now + 60000 };
      detach(false);
    }

    function attempt(r, now) {
      var serial = ++r.serial, p;
      r.pending = true;
      r.blocked = false;
      r.retry = now + 1200;
      function settle(err) {
        if (air !== r || serial !== r.serial) return;
        r.pending = false;
        if (!err) primed = true;
        if (r.role === 'prime') { detach(false); return; }
        if (!err) return;
        if (err.name === 'NotAllowedError') { r.blocked = true; r.live = false; }
        else if (err.name !== 'AbortError') r.fatal = true;
      }
      try {
        p = media.play();
        if (p && p.then) p.then(function () { settle(null); }, settle);
        else r.pending = false;
      } catch (e) { settle(e); }
    }

    function attach(r, now, fromStart) {
      var src;
      air = r;
      r.serial = 0;
      r.last = 0;
      r.progress = now;
      r.positioned = fromStart || r.at < 0.2;
      r.live = false;
      try {
        if (r.role === 'prime') src = primer;
        else if (r.role === 'tape') src = r.blob = URL.createObjectURL(r.track.file);
        else src = musicRoot + r.track.f;
        if (trim) {
          if (r.role === 'radio' || r.role === 'tape') trim.connect(musicBus);
          else {
            cueFilter.frequency.value = r.role === 'parade' ? 1500 : 20000;
            trim.connect(cueFilter);
          }
        } else media.muted = r.role !== 'prime';
        media.loop = r.role === 'theme' || r.role === 'chase';
        media.src = src;
        r.url = media.src;
        attempt(r, now);
      } catch (e) { r.fatal = true; }
    }

    function positionMedia(r, at, now) {
      var ranges, i;
      if (r.positioned || media.readyState < 1) return;
      if (!r.meta) r.meta = now;
      try {
        ranges = media.seekable;
        for (i = 0; i < ranges.length; i++) {
          if (at >= ranges.start(i) && at < ranges.end(i)) {
            r.positioned = true;
            r.sought = now;
            media.currentTime = at;
            r.last = media.currentTime;
            return;
          }
        }
        if (now - r.meta < 150 && media.readyState < 3) return; // ranges may arrive after metadata
      } catch (e) { r.sought = 0; }
      r.positioned = true;              // sequential playback still works
    }

    // Poll actual element state. Queued DOM events from an old src cannot own a new one.
    function deckSync(gesture) {
      var now = Date.now(), want, r, miss, pos, stopped;
      if (!media) return;
      gesture = gesture || !!(deckInput && deckInput.eventPhase);
      if (quiet() || ctx.state === 'closed') { detach(true); return; }
      if (ctx.state !== 'running' && !gesture) return;
      want = selection(now);
      if (want && want.track.f) {
        miss = missed[want.track.f];
        if (!musicRoot || (miss && miss.slot === want.slot && miss.until > now)) want = null;
      }
      r = air;
      if (r && r.role === 'prime' && !want) {
        if (media.ended) primed = true;
        if (media.ended || media.error || r.fatal || now - r.progress > 2000) detach(false);
        return;
      }
      if (r && (!want || r.role !== want.role || r.track !== want.track || r.slot !== want.slot)) detach(true);
      if (!air) {
        if (want) attach(want, now, false);
        else if (gesture && !primed) attach({ role: 'prime', at: 0 }, now, true);
        return;
      }
      r = air;
      if (r.blocked && !gesture) { mixMedia(r); return; }
      if (r.blocked) r.progress = now;
      if (r.fatal || (media.error && media.error.code !== 1) ||
          (r.sought && !r.live && now - r.sought > 3000) || now - r.progress > 12000) {
        if (r.sought && !r.live) { detach(false); attach(want, now, true); }
        else failed(r, now);
        return;
      }
      if (media.src !== r.url || (media.currentSrc && media.currentSrc !== r.url)) return;
      if (media.ended) {
        if (r.role === 'tape') advanceTape(false);
        else if (media.loop) detach(false);
        else failed(r, now);           // short file: wait for the next scheduled slot
        return;
      }
      // Rejoin the broadcast after a substantial stall, without chasing small clock errors.
      if (r.played && !r.live && !media.paused && media.readyState >= 3 &&
          (r.role === 'radio' || r.role === 'parade') && Math.abs(want.at - media.currentTime) > 1.5) {
        r.positioned = false;
        r.played = false;
        r.meta = now;
      }
      positionMedia(r, want.at, now);
      pos = media.currentTime;
      stopped = media.paused || media.seeking || media.readyState < 2;
      if (!stopped && r.positioned && pos > r.last) {
        r.progress = now;
        r.sought = 0;
        r.live = r.played = primed = true;
      } else if (stopped || now - r.progress > 1300) r.live = false;
      r.last = pos;
      mixMedia(r);
      if (gesture && (r.blocked || media.paused || (!primed && !r.pending && !r.live))) attempt(r, now);
      else if (!r.pending && media.paused && now >= r.retry) attempt(r, now);
    }

    function recover(gesture) {
      var p, now = Date.now();
      if (!ctx || !media || quiet() || ctx.state === 'closed') return;
      gesture = gesture || !!(deckInput && deckInput.eventPhase);
      if (ctx.state !== 'running' && (gesture || now >= retryWake)) {
        retryWake = now + 1500;
        try {
          p = ctx.resume();
          if (p && p.then) p.then(function () { deckSync(false); }, function () {});
        } catch (e) {}
      }
      deckSync(gesture);
    }

    // The first input can create the context in a later listener on this same event.
    var deckInput;
    ['touchend', 'pointerup', 'click', 'keydown'].forEach(function (name) {
      document.addEventListener(name, function (e) {
        if (!e.isTrusted || e.repeat) return;
        deckInput = e;
        recover(true);
      }, true);
    });

    function deckInit() {
      var api = window.AudioSys;
      if (media) return;
      loadSamples();
      try {
        media = document.createElement('audio');
        media.preload = 'none';
        media.setAttribute('playsinline', '');
        if (!offline) {
          trim = ctx.createGain();
          trim.gain.value = 0;
          cueFilter = ctx.createBiquadFilter();
          cueFilter.type = 'lowpass';
          cueFilter.connect(themeVol);
          ctx.createMediaElementSource(media).connect(trim);
        }
      } catch (e) { media = null; return; }
      // The game's timer can stop inside setMuted. Apply transport changes synchronously.
      ['setMuted', 'setMusicVolume', 'duck'].forEach(function (key) {
        var original = api[key];
        api[key] = function () {
          var value = original.apply(this, arguments);
          if (key === 'setMuted' && !muted) recover(false);
          else deckSync(false);
          return value;
        };
      });
      ctx.addEventListener('statechange', function () {
        if (ctx.state !== 'running') detach(true);
        recover(false);
      });
      window.addEventListener('pagehide', function () { gone = true; detach(true); });
      window.addEventListener('pageshow', function () { gone = false; recover(false); });
      window.addEventListener('focus', function () { recover(false); });
    }

    function addTapes(files) {
      var i, f, added = 0;
      if (!files || !window.URL || !URL.createObjectURL) return 0;
      for (i = 0; i < files.length; i++) {
        f = files[i];
        if (!f || !(f instanceof Blob) || !f.size || !f.name) continue;
        if (!/\.(mp3|m4a|aac|wav|ogg|oga|flac|aif|aiff|opus|webm|caf|mp4)$/i.test(f.name) ||
            (f.type && !/^audio\//i.test(f.type)) || /mpegurl|playlist/i.test(f.type)) continue;
        tapes.push({ file: f, title: f.name.replace(/\.[^.]+$/, ''), by: 'Your Tapes', pos: 0, g: 0.8 });
        added++;
      }
      if (added) {
        if (station >= 0 && station !== tapeStation) previousStation = station;
        if (tapeStation < 0) {
          tapeStation = stations.length;
          stations.push({ id: 'tapes', name: 'Your Tapes', label: 'Your Tapes' });
        }
        window.AudioSys.setStation(tapeStation);
        deckSync(false);
      }
      return added;
    }

    function nextTape() {
      if (station !== tapeStation || tapes.length < 2) return false;
      advanceTape(false);
      deckSync(false);
      return true;
    }

    function recordedSongs(out) {
      Object.keys(MUSIC).forEach(function (id) {
        MUSIC[id].forEach(function (t) {
          out.push({ station: id, title: t.title, artist: t.by, bpm: t.bpm, key: t.key,
            duration: t.dur, file: t.f, form: t.secs.map(function (x) { return x.slice(); }), warnings: [] });
        });
      });
    }

    function recordedNow() {
      var t, time, dur, section = '', rate;
      if (!air || !air.live) return null;
      t = air.track;
      time = media.currentTime || 0;
      dur = t.dur || (isFinite(media.duration) ? media.duration : 0);
      (t.secs || []).forEach(function (x) { if (time >= x[1]) section = x[0]; });
      rate = (t.bpm || 0) / 240; // estimate in 4/4, no meter in the manifest
      return { station: air.role === 'parade' ? 'parade' : air.id, title: t.title, artist: t.by,
        section: section, time: time, duration: dur, bar: Math.floor(time * rate), bars: Math.ceil(dur * rate) };
    }

    // Request samples on first use. One decoder, 10 MiB retained PCM including live loops.
    var bank, pcm = Object.create(null), requests = [], decoding = false, pcmBytes = 0;
    var pcmLimit = 10 * 1024 * 1024, stepAlt = false;
    var jitter = { step: 0.12, step2: 0.12, punch: 0.1, hit: 0.1, shot: 0.04, smg: 0.05,
      shotgun: 0.04, crash: 0.1, glass: 0.12, skid: 0.08, door: 0.05, whoosh: 0.1, splash: 0.08, crowd: 0.08 };

    function loadSamples() {
      var s;
      function ready() {
        bank = window.NC_SFX || {};
        window.NC_SFX = null;
        if (ambKind) sample(ambKind);
        sample('step');
        sample('shot');
        // Predecode the rest of the weapon/impact samples at startup too: sample()/clip()
        // return null for anything not yet in the decoded pcm cache, which silently fell
        // back to the (noticeably weaker) synthesized SFX for whichever of these happened
        // to be hit first in a session — reproducibly the first shotgun/SMG shot after
        // every reload, since only 'shot' (pistol) was being warmed here.
        sample('shotgun');
        sample('smg');
        sample('punch');
        sample('hit');
      }
      if (window.NC_SFX) { ready(); return; }
      if (!musicRoot) return;
      s = document.createElement('script');
      s.src = musicRoot + 'sfx.js';
      s.onload = ready;
      s.onerror = function () { if (s.parentNode) s.parentNode.removeChild(s); };
      document.head.appendChild(s);
    }

    function reservePCM(n) {
      var k, victim;
      if (n > pcmLimit) return false;
      while (pcmBytes + n > pcmLimit) {
        victim = null;
        for (k in pcm) if (!/^(shot|shotgun|smg|punch|hit)$/.test(k) && !pcm[k].refs && (!victim || pcm[k].used < pcm[victim].used)) victim = k;
        if (!victim) return false;
        pcmBytes -= pcm[victim].bytes;
        delete pcm[victim];
      }
      return true;
    }

    function decodeNext() {
      var k, entry, raw, u, i, p, done = false;
      if (decoding || !requests.length || quiet() || ctx.state !== 'running') return;
      decoding = true;
      k = requests[0];
      entry = bank[k];
      function finish(b) {
        var n, len;
        if (done) return;
        done = true;
        requests.shift();
        decoding = false;
        n = b && b.length * b.numberOfChannels * 4;
        len = +entry[1] || 0;
        if (n && reservePCM(n)) {
          pcmBytes += n;
          pcm[k] = { buf: b, bytes: n, refs: 0, used: Date.now(),
            loop: len > 0 && len + 0.15 <= b.duration + 0.001 ? len : 0 };
        } else if (!n || n > pcmLimit) delete bank[k];
        if (k === ambKind && ambBed && !quiet() && pcm[k] && pcm[k].loop) startBed(k);
        decodeNext();
      }
      try {
        if (typeof entry[0] !== 'string' || entry[0].length > 2097152) return finish(null);
        raw = atob(entry[0]);
        u = new Uint8Array(raw.length);
        for (i = 0; i < u.length; i++) u[i] = raw.charCodeAt(i);
        p = ctx.decodeAudioData(u.buffer, finish, function () { finish(null); });
        if (p && p.then) p.then(finish, function () { finish(null); });
      } catch (e) { finish(null); }
    }

    function sample(k) {
      if (pcm[k]) { pcm[k].used = Date.now(); return pcm[k]; }
      if (bank && Object.prototype.hasOwnProperty.call(bank, k) && bank[k] &&
          requests.length < 24 && requests.indexOf(k) < 0) requests.push(k);
      decodeNext();
      return null;
    }

    function clip(k, dest, loop, time, rate, volume) {
      var a = sample(k), s, g, active = false;
      if (!a || (loop && !a.loop)) return null;
      function release() {
        if (active) { active = false; a.refs--; if (!loop) voices--; }
        if (s) { s.onended = null; s.disconnect(); }
        if (g) g.disconnect();
      }
      try {
        s = ctx.createBufferSource();
        s.buffer = a.buf;
        if (loop) {
          s.loop = true;
          s.loopStart = 0.15;
          s.loopEnd = Math.min(a.buf.duration, 0.15 + a.loop);
          s.connect(dest);
        } else {
          g = ctx.createGain();
          g.gain.value = volume;
          s.playbackRate.value = rate;
          s.connect(g);
          g.connect(dest);
        }
        s.onended = release;
        s.start(time, loop ? 0.15 : 0);
        active = true;
        a.refs++;
        if (!loop) voices++;
        return s;
      } catch (e) { release(); return null; }
    }

    function shot1(k, time, volume, rate, dest) {
      var s, w;
      if (k === 'step' && (stepAlt = !stepAlt) && sample('step2')) k = 'step2';
      w = jitter[k] || 0;
      rate = (rate || 1) * (w ? rnd(1 - w, 1 + w) : 1);
      s = clip(k, dest, false, time, rate, volume);
      return s ? s.buffer.duration / rate : 0;
    }

    function sampleBed(kind, bed) {
      var v = { day: 0.3, night: 0.3, parade: 0.42, river: 0.4 }[kind], g, s;
      var a = v && sample(kind);
      if (!a || !a.loop) return false;
      g = ctx.createGain();
      s = clip(kind, g, true, 0);
      if (!s) return false;
      g.gain.value = v;
      g.connect(bed.g);
      bed.src.push(s);
      return true;
    }

    function sampleEvent(t) {
      if (ambKind === 'day' && shot1('streetcar', t, 1.1, rnd(0.95, 1.05), ambFar)) ambNext = t + rnd(14, 28);
      else if (ambKind === 'river' && shot1('shiphorn', t, 1, rnd(0.85, 1), ambFar)) ambNext = t + rnd(20, 40);
      else if (ambKind === 'night' && shot1(Math.random() < 0.5 ? 'farhorn1' : 'farhorn2', t, 1, 1, ambFar)) ambNext = t + rnd(18, 34);
      else if (ambKind === 'parade' && front('parade')) {
        if (Math.random() < 0.6) shot1('crowd', t, 0.8, rnd(0.9, 1.1), ambFar);
        ambNext = t + rnd(3, 8);
      } else return false;
      return true;
    }

    function motorLoop(k) {
      var a = sample(k), g, s, f;
      if (!a || !a.loop) return null;
      g = ctx.createGain();
      g.gain.value = 0;
      if (k === 'engine') {
        f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.Q.value = 0.6;
        f.connect(g);
      }
      s = clip(k, f || g, true, 0);
      if (!s) return null;
      g.connect(sfxBus);
      return f ? { smp: true, a: s, f: f, g: g, gear: 0 } : { smp: true, o: s, g: g };
    }

    function stopMotor(old) {
      [old.a, old.b, old.s, old.o, old.l].forEach(function (s) {
        if (s && s.stop) try { s.stop(); } catch (e) {}
      });
      old.g.disconnect();
    }

    function driveLoop(m, speed, player, now) {
      var sp = clamp01(speed), gear = m.gear, cuts = [0, 0.27, 0.56, 1.01], lo, rev;
      while (gear < 2 && sp > cuts[gear + 1]) gear++;
      while (gear > 0 && sp < cuts[gear] - 0.05) gear--;
      lo = gear ? cuts[gear] - 0.12 : 0;
      rev = clamp01((sp - lo) / (cuts[gear + 1] - lo));
      m.gear = gear;
      m.on = true;
      m.a.playbackRate.setTargetAtTime(0.78 + gear * 0.1 + rev * (0.95 - gear * 0.08), now, 0.16);
      m.f.frequency.setTargetAtTime(900 + 3600 * (0.35 * sp + 0.65 * rev), now, 0.12);
      m.g.gain.setTargetAtTime((0.26 + 0.2 * rev + 0.1 * sp) * (player === false ? 0.5 : 1) * (1 - 0.6 * duckAmt), now, 0.1);
    }

    function tickMedia() {
      if (!ctx || quiet()) return false;
      recover(false);
      if (ctx.state !== 'running') return false;
      decodeNext();
      return true;
    }

    return {
      init: deckInit, sync: deckSync, recover: recover, detach: detach, tick: tickMedia,
      player: deckPlayer, songs: recordedSongs, now: recordedNow,
      onTapes: function () { return station === tapeStation && tapeStation >= 0 && radioOn && !themeOn; },
      addTapes: addTapes, nextTape: nextTape, shot: shot1, bed: sampleBed, event: sampleEvent,
      signal: signalSiren, motor: motorLoop, stop: stopMotor, drive: driveLoop
    };
  }());

  // ------------------------------------------------------------- scheduler
  /* Radio players derive their position from the audio clock, so a station "keeps playing" while you are
   * tuned elsewhere and its songs alternate back to back. The theme player always starts from bar 1. */
  function runPlayer(P, now, bus) {
    var S, t, tc, off, n = P.songs.length;
    if (P.step < 0 || P.last < now - 0.3) {
      if (P.clock) {
        tc = now % P.cyc; off = 0; P.i = 0;
        while (P.i < n - 1 && tc >= off + P.songs[P.i].dur) { off += P.songs[P.i].dur; P.i++; }
        P.t0 = now - tc + off; P.step = Math.ceil((tc - off + 0.05) / P.songs[P.i].sd);
      } else if (P.step < 0) { P.i = 0; P.step = 0; P.t0 = now + 0.08; }
      else P.t0 = now + 0.08 - P.step * P.songs[P.i].sd;
      P.g = null;
    }
    for (;;) {
      S = P.songs[P.i];
      if (P.step >= S.steps) { P.t0 += S.dur; P.i = (P.i + 1) % n; P.step = 0; continue; }
      t = P.t0 + P.step * S.sd + ((P.step & 1) ? S.swing * S.sd : 0);
      if (t > now + LOOK) break;
      if (t >= now - 0.01) {
        if (P.g !== S) { P.g = S; bus.d.gain.setValueAtTime(S.gain, Math.max(now, t - 0.02)); bus.s.gain.setValueAtTime(S.gain * bus.send, Math.max(now, t - 0.02)); }
        playStep(S, P.step, t, bus);
      }
      P.last = t; P.step++;
    }
    live = P;
  }
  function tick() {
    if (!recordings84.tick()) return;
    var now = ctx.currentTime, runPlayer = recordings84.player;
    try {
      // only one piece of music is ever rendered: the title theme takes priority over the radio
      if ((themeOn || now < themeEnd) && thBus) runPlayer(themeP, now, thBus);
      else if (radioOn && station >= 0 && stBus && PLAYERS[station]) runPlayer(PLAYERS[station], now, stBus);
      else live = null;
      if (ambKind !== 'none' && now >= ambNext - 0.1) ambientEvent(Math.max(now + 0.02, ambNext));
      if ((ambKind === 'day' || ambKind === 'night') && now >= streetNext - 0.1) streetLifeEvent(Math.max(now + 0.02, streetNext));
    } catch (e) { /* never let a scheduling hiccup kill the timer */ }
  }
  function startTimer() { if (!timer) timer = setInterval(tick, 50); }
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

  // ----------------------------------------------------------------- radio
  function staticBurst(t) {
    // The tuning whistle/crackle used to feed duckG directly — downstream of the radio's
    // on/off fader but never the Music or Effects volume sliders themselves — so with both
    // of those sliders at zero (but master Sound still on) it kept playing at full volume.
    // Routed through sfxBus like any other sound effect, it is now silenced along with
    // Effects volume as expected.
    noise({ t: t, dur: 0.38, v: 0.09, type: 'bandpass', fc: 1500, fc2: 4600, q: 0.8, a: 0.02, d: sfxBus });
    tone({ t: t, f: rnd(700, 1100), f2: rnd(2200, 3200), dur: 0.26, v: 0.012, d: sfxBus, a: 0.03 });
  }
  function retune() {
    var old = stBus;
    if (old) { fadeBus(old, 0, 0.25); killBus(old, 1500); }
    stBus = null;
    if (!radioOn) return;
    staticBurst(ctx.currentTime + 0.01);
    recordings84.sync(false);
    if (station < 0 || !PLAYERS[station]) return;
    PLAYERS[station].step = -1;
    stBus = makeBus(musicBus, mSend, 0.3);
    fadeBus(stBus, 1, 0.4);
  }
  function themeSet() {
    var b = thBus;
    recordings84.sync(false);
    if (themeOn) {
      if (b) { fadeBus(b, 0, 0.2); killBus(b, 1500); }
      themeEnd = 0; themeP.step = -1;
      thBus = makeBus(themeVol, tSend, 0.5);
      fadeBus(thBus, 1, 0.6);
    } else if (b) {                                  // 1.5 s fade; the piece keeps playing underneath it
      themeEnd = ctx.currentTime + 1.5;
      fadeBus(b, 0, 1.5);
      setTimeout(function () { if (thBus === b) thBus = null; }, 1600);
      killBus(b, 3500);
    }
  }

  // ------------------------------------------------------------------- sfx
  function bellStrike(t, f, v, dur) {
    ping(t, f, dur, v); ping(t, f * 2.41, dur * 0.7, v * 0.45); ping(t, f * 3.9, dur * 0.4, v * 0.25); ping(t, f * 5.3, dur * 0.2, v * 0.12);
  }
  var SFX = {
    shot: function (t, r) {
      noise({ t: t, dur: 0.14, v: 0.7, fc: 3600 * r, fc2: 500 }); tone({ t: t, f: 190 * r, f2: 55, dur: 0.1, v: 0.6, dec: 1 }); return 0.2;
    },
    shotgun: function (t, r) {
      noise({ t: t, dur: 0.34, v: 0.85, fc: 2400 * r, fc2: 250 }); tone({ t: t, f: 130 * r, f2: 38, dur: 0.22, v: 0.8, dec: 1 });
      noise({ t: t + 0.02, dur: 0.1, v: 0.3, type: 'highpass', fc: 4000 }); return 0.45;
    },
    smg: function (t, r) {
      noise({ t: t, dur: 0.07, v: 0.5, type: 'bandpass', fc: 2600 * r, q: 0.6 }); tone({ t: t, f: 240 * r, f2: 90, dur: 0.05, v: 0.4, type: 'square', lp: 900, dec: 1 }); return 0.12;
    },
    pant84: function (t, r) {
      noise({ t: t, dur: 0.10, v: 0.13, fc: 1050 * r });
      noise({ t: t + 0.06, dur: 0.14, v: 0.22, fc: 880 * r });
      noise({ t: t + 0.26, dur: 0.17, v: 0.30, fc: 630 * r });
      noise({ t: t + 0.34, dur: 0.22, v: 0.20, fc: 490 * r });
      noise({ t: t + 0.47, dur: 0.18, v: 0.09, fc: 380 * r });
      return 0.66;
    },
    punch: function (t, r) {
      noise({ t: t, dur: 0.08, v: 0.6, fc: 650 * r }); tone({ t: t, f: 150 * r, f2: 60, dur: 0.1, v: 0.6, dec: 1 }); return 0.15;
    },
    /* Gunfire hit-confirmation cues — restrained and quieter than the weapon reports above
     * (0.14-0.22 here vs. 0.5-0.85 for shot/shotgun/smg) so they read as feedback, not
     * competing noise. Each takes a small pitch-varied "kind" (0-2, picked by the caller) so
     * a burst of hits doesn't sound like the exact same sample repeating. */
    hitFlesh: function (t, r) {
      var k = (Math.random() * 3 | 0);
      noise({ t: t, dur: 0.05, v: 0.22, type: 'bandpass', fc: (1100 + k * 220) * r, fc2: (2000 + k * 200) * r, q: 1.1, a: 0.002 });
      tone({ t: t, f: (170 + k * 20) * r, f2: 70, dur: 0.07, v: 0.16, type: 'sine', a: 0.002, r: 0.05 });
      return 0.09;
    },
    hitMetal: function (t, r) {
      var k = (Math.random() * 3 | 0);
      tone({ t: t, f: (1600 + k * 260) * r, f2: (500 - k * 60), dur: 0.08, v: 0.18, type: 'square', a: 0.001, r: 0.06 });
      noise({ t: t, dur: 0.05, v: 0.14, type: 'highpass', fc: (2400 + k * 300) * r, a: 0.001 });
      return 0.1;
    },
    armorHit: function (t, r) {
      var k = (Math.random() * 3 | 0);
      noise({ t: t, dur: 0.08, v: 0.2, type: 'bandpass', fc: (450 + k * 60) * r, fc2: (850 + k * 80) * r, q: 0.9, a: 0.002 });
      tone({ t: t, f: (110 + k * 12) * r, dur: 0.11, v: 0.16, type: 'sine', a: 0.002, r: 0.09 });
      return 0.13;
    },
    playerHurt: function (t, r) {
      var k = (Math.random() * 3 | 0);
      tone({ t: t, f: (280 - k * 18) * r, f2: (150 - k * 10), dur: 0.16, v: 0.2, type: 'sawtooth', lp: 1200, a: 0.004, r: 0.12 });
      return 0.18;
    },
    enemyDown: function (t, r) {
      var k = (Math.random() * 3 | 0);
      tone({ t: t, f: (230 - k * 14) * r, f2: (85 - k * 6), dur: 0.22, v: 0.18, type: 'sawtooth', lp: 900, a: 0.006, r: 0.18 });
      noise({ t: t, dur: 0.12, v: 0.1, fc: 380, fc2: 110, a: 0.01 });
      return 0.25;
    },
    whoosh: function (t, r) {
      noise({ t: t, dur: 0.2, v: 0.7, type: 'bandpass', fc: 500 * r, fc2: 2100 * r, q: 1.5, a: 0.07 }); return 0.25;
    },
    hit: function (t, r) {
      noise({ t: t, dur: 0.04, v: 0.4, type: 'bandpass', fc: 3200 * r, q: 1 }); tone({ t: t, f: 950 * r, f2: 280, dur: 0.06, v: 0.3, type: 'triangle', dec: 1 }); return 0.1;
    },
    crash: function (t, r) {
      noise({ t: t, dur: 0.45, v: 0.8, fc: 2200 * r, fc2: 180 }); tone({ t: t, f: 95 * r, f2: 34, dur: 0.3, v: 0.7, dec: 1 });
      tone({ t: t, f: 410 * r, dur: 0.18, v: 0.14, type: 'square', bp: 1200, q: 3, dec: 1 });
      tone({ t: t + 0.01, f: 627 * r, dur: 0.14, v: 0.1, type: 'square', bp: 1900, q: 3, dec: 1 }); return 0.55;
    },
    skid: function (t, r) {
      noise({ t: t, dur: 0.36, v: 0.9, type: 'bandpass', fc: 1150 * r, fc2: 950 * r, q: 7, a: 0.03 });
      noise({ t: t, dur: 0.3, v: 0.5, type: 'bandpass', fc: 1700 * r, fc2: 1450 * r, q: 9, a: 0.03 }); return 0.42;
    },
    pickup: function (t, r) { ping(t, 880 * r, 0.09, 0.3, 'triangle'); ping(t + 0.07, 1320 * r, 0.16, 0.3, 'triangle'); return 0.3; },
    cash: function (t, r) {
      noise({ t: t, dur: 0.05, v: 0.3, type: 'bandpass', fc: 1800, q: 2 }); noise({ t: t + 0.07, dur: 0.04, v: 0.25, type: 'bandpass', fc: 2600, q: 2 });
      bellStrike(t + 0.13, 2093 * r, 0.22, 0.7); ping(t + 0.13, 2637 * r, 0.6, 0.14); return 0.9;
    },
    door: function (t, r) {
      noise({ t: t, dur: 0.07, v: 0.5, fc: 480 * r }); tone({ t: t, f: 100 * r, f2: 55, dur: 0.1, v: 0.5, dec: 1 });
      noise({ t: t + 0.03, dur: 0.025, v: 0.2, type: 'bandpass', fc: 2400, q: 2 }); return 0.16;
    },
    horn: function (t, r) {
      tone({ t: t, f: 392 * r, dur: 0.34, v: 0.2, type: 'square', lp: 2200, a: 0.015 });
      tone({ t: t, f: 494 * r, dur: 0.34, v: 0.18, type: 'square', lp: 2200, a: 0.015 }); return 0.45;
    },
    star: function (t, r) { ping(t, 660 * r, 0.07, 0.22, 'square'); ping(t + 0.07, 990 * r, 0.14, 0.22, 'square'); return 0.25; },
    step: function (t, r) { noise({ t: t, dur: 0.04, v: 0.4, fc: rnd(700, 1000) * r }); return 0.06; },
    splash: function (t, r) {
      noise({ t: t, dur: 0.55, v: 0.5, type: 'bandpass', fc: 1100 * r, fc2: 320, q: 0.7, a: 0.015 });
      noise({ t: t + 0.04, dur: 0.4, v: 0.14, type: 'highpass', fc: 3800, a: 0.05 }); return 0.65;
    },
    bell: function (t, r) { bellStrike(t, 560 * r, 0.4, 1.5); return 1.6; },
    crowd: function (t, r) {
      noise({ t: t, dur: 1.3, v: 0.3, type: 'bandpass', fc: 850 * r, fc2: 1250 * r, q: 0.7, a: 0.3 });
      noise({ t: t, dur: 1.2, v: 0.1, type: 'bandpass', fc: 2300 * r, q: 0.9, a: 0.4 }); return 1.4;
    },
    blip: function (t, r) { ping(t, 880 * r, 0.045, 0.16, 'square'); return 0.08; },
    select: function (t, r) { ping(t, 660 * r, 0.06, 0.18, 'square'); ping(t + 0.06, 990 * r, 0.1, 0.18, 'square'); return 0.2; },
    engineStart: function (t, r) {
      for (var i = 0; i < 5; i++) tone({ t: t + i * 0.085, f: (48 + i * 3) * r, dur: 0.05, v: 0.4, type: 'sawtooth', lp: 500, a: 0.01, r: 0.02 });
      tone({ t: t + 0.43, f: 60 * r, f2: 135 * r, st: 0.22, dur: 0.5, v: 0.4, type: 'sawtooth', lp: 700, a: 0.03, r: 0.15 });
      noise({ t: t + 0.43, dur: 0.5, v: 0.12, fc: 900, a: 0.05 }); return 1.1;
    },
    explode: function (t, r) {
      noise({ t: t, dur: 1.3, v: 0.95, fc: 1500 * r, fc2: 70 }); tone({ t: t, f: 75 * r, f2: 24, dur: 0.9, v: 0.9, dec: 1 });
      noise({ t: t + 0.05, dur: 0.5, v: 0.3, type: 'bandpass', fc: 2600, fc2: 500, q: 0.6 }); return 1.5;
    },
    glass: function (t, r) {
      noise({ t: t, dur: 0.09, v: 0.4, type: 'highpass', fc: 4500 });
      for (var i = 0; i < 6; i++) ping(t + i * 0.035 + rnd(0, 0.02), rnd(2400, 6200) * r, rnd(0.08, 0.25), 0.09, 'triangle'); return 0.5;
    },
    whistle: function (t, r) {
      tone({ t: t, f: 2250 * r, f2: 2500 * r, dur: 0.42, v: 0.16, a: 0.015, vib: [28, 70, 0] });
      noise({ t: t, dur: 0.42, v: 0.03, type: 'bandpass', fc: 2400 * r, q: 6, a: 0.02 }); return 0.55;
    },
    doubloon: function (t, r) {
      ping(t, 2637 * r, 0.25, 0.16, 'triangle'); ping(t + 0.06, 3136 * r, 0.25, 0.15, 'triangle');
      ping(t + 0.12, 3951 * r, 0.4, 0.14, 'triangle'); ping(t + 0.12, 5274 * r, 0.3, 0.05); return 0.6;
    },
    streetcar: function (t, r) { bellStrike(t, 1180 * r, 0.25, 0.6); bellStrike(t + 0.27, 1180 * r, 0.25, 0.9); return 1.3; },
    shiphorn: function (t, r) {
      tone({ t: t, f: 98 * r, dur: 1.7, v: 0.32, type: 'sawtooth', lp: 520, a: 0.25, r: 0.4 });
      tone({ t: t, f: 147.5 * r, dur: 1.7, v: 0.2, type: 'sawtooth', lp: 620, a: 0.3, r: 0.4 }); return 2.3;
    },
    gull: function (t, r) {   // a pair of wheeling cries over the dock
      tone({ t: t, f: 1800 * r, f2: 2600 * r, dur: 0.18, v: 0.14, type: 'sawtooth', lp: 3400, a: 0.01, r: 0.08, vib: [38, 60, 0] });
      tone({ t: t + 0.22, f: 2000 * r, f2: 1500 * r, dur: 0.16, v: 0.11, type: 'sawtooth', lp: 3200, a: 0.01, r: 0.07, vib: [45, 70, 0] });
      noise({ t: t, dur: 0.3, v: 0.02, type: 'bandpass', fc: 2600 * r, q: 5, a: 0.01 }); return 0.45;
    },
    trafficpass: function (t, r, night) {   // a car swelling past a block or two over
      var v = night ? 0.07 : 0.12, v2 = night ? 0.03 : 0.05, lp = (night ? 500 : 900) * r, lp2 = night ? 220 : 350;
      noise({ t: t, dur: 1.6, v: v, type: 'lowpass', fc: lp, fc2: lp2, q: 0.6, a: 0.5 });
      noise({ t: t + 0.1, dur: 1.2, v: v2, type: 'bandpass', fc: lp + 500, q: 0.8, a: 0.4 }); return 1.8;
    },
    murmur: function (t, r, night) {        // distant foot traffic / chatter
      var v1 = night ? 0.14 : 0.22, v2 = night ? 0.04 : 0.08;
      noise({ t: t, dur: 1.0, v: v1, type: 'bandpass', fc: 800 * r, fc2: 1100 * r, q: 0.7, a: 0.25 });
      noise({ t: t, dur: 0.9, v: v2, type: 'bandpass', fc: 2200 * r, q: 0.9, a: 0.3 }); return 1.1;
    },
    carhonk: function (t, r) {               // distant, muffled honk (day only)
      tone({ t: t, f: 370 * r, dur: 0.22, v: 0.14, type: 'square', lp: 1400, a: 0.01 });
      tone({ t: t + 0.26, f: 370 * r, dur: 0.16, v: 0.11, type: 'square', lp: 1400, a: 0.01 }); return 0.45;
    },
    dogbark: function (t, r, night) {
      var v = night ? 0.09 : 0.15, lp = night ? 1200 : 1800;
      tone({ t: t, f: 320 * r, f2: 220 * r, st: 0.08, dur: 0.1, v: v, type: 'sawtooth', lp: lp, a: 0.004, r: 0.03 });
      tone({ t: t + 0.16, f: 300 * r, f2: 200 * r, st: 0.07, dur: 0.09, v: v * 0.85, type: 'sawtooth', lp: lp - 100, a: 0.004, r: 0.03 }); return 0.3;
    }
  };
  var SFX_GAP = { step: 0.07, skid: 0.14, crash: 0.07, crowd: 0.3, shiphorn: 0.5 };

  function playSfx(name, vol, pan, rate, dest) {
    var now = ctx.currentTime, g = ctx.createGain(), tail = g;
    g.gain.value = vol;
    if (pan && ctx.createStereoPanner) { tail = ctx.createStereoPanner(); tail.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(tail); }
    tail.connect(dest);
    OUT = g;
    var dur = recordings84.shot(name, now + 0.003, name === 'step' ? 0.8 : 1, rate, g) ||
      SFX[name](now + 0.005, rate);
    setTimeout(function () { try { g.disconnect(); tail.disconnect(); } catch (e) {} }, dur * 1000 + 400);
  }

  // ---------------------------------------------------------------- stings
  var STING = {
    pass: function (t) {            // bright rising brass fanfare
      var mel = [[0, 65, 0.11], [0.14, 70, 0.11], [0.28, 74, 0.11], [0.42, 77, 0.36], [0.86, 75, 0.11], [1.0, 77, 0.11], [1.15, 82, 1.2]];
      for (var i = 0; i < mel.length; i++) brass(t + mel[i][0], mel[i][1], mel[i][2], 0.26);
      section(t + 0.42, [58, 62, 65], 0.36, 0.1); section(t + 1.15, [58, 65, 70, 74], 1.2, 0.09);
      bass(t + 0.42, 46, 0.4, 0.4, 450); bass(t + 1.15, 34 + 12, 1.2, 0.45, 450);
      kick(t + 0.42, 0.7); kick(t + 1.15, 0.9); snare(t + 1.0, 0.3); hat(t + 1.15, 0.2, true);
    },
    fail: function (t) {            // slow sinking low-brass line
      var mel = [[0, 67, 0.36], [0.45, 63, 0.36], [0.9, 60, 0.36]];
      for (var i = 0; i < mel.length; i++) brass(t + mel[i][0], mel[i][1] - 12, mel[i][2], 0.3, 1000);
      tone({ t: t + 1.35, f: mtof(56), f2: mtof(53), st: 0.7, dur: 0.75, v: 0.3, type: 'sawtooth', lp: 900, a: 0.02, r: 0.15, vib: [4.5, 30, 0.2] });
      bass(t + 1.35, 41, 0.8, 0.3, 300);
    },
    chapter: function (t) {         // low piano octaves + dark brass swell
      piano(t, 36, 3, 0.5); piano(t, 48, 3, 0.4); piano(t, 24 + 31, 2.6, 0.2);
      noise({ t: t, dur: 1.6, v: 0.35, fc: 300, fc2: 60 });
      for (var i = 0; i < 4; i++)
        tone({ t: t + 0.05, f: mtof([48, 55, 63, 67][i]), dur: 2.2, v: 0.085, type: 'sawtooth', lp: 300, lp2: 1500, lt: 1.4, a: 0.5, r: 0.6, det: i * 4 - 6 });
      kick(t, 0.9);
    },
    wasted: function (t) {
      tone({ t: t, f: mtof(55), f2: mtof(43), st: 1.8, dur: 2.0, v: 0.2, type: 'sawtooth', det: -12, lp: 900, lp2: 250, a: 0.03, r: 0.3 });
      tone({ t: t, f: mtof(58), f2: mtof(46), st: 1.8, dur: 2.0, v: 0.18, type: 'sawtooth', det: 12, lp: 900, lp2: 250, a: 0.03, r: 0.3 });
      piano(t, 31, 2.2, 0.45); noise({ t: t, dur: 0.8, v: 0.25, fc: 400, fc2: 80 });
    },
    busted: function (t) {
      brass(t, 70, 0.22, 0.26); brass(t + 0.3, 64, 0.9, 0.26, 1500);
      section(t, [58, 62, 65], 0.22, 0.09); section(t + 0.3, [52, 58, 61], 0.9, 0.09);
      snare(t, 0.35); snare(t + 0.3, 0.4, 0.2); kick(t + 0.3, 0.8);
    },
    unlock: function (t) {
      var n = [84, 88, 91, 96];
      for (var i = 0; i < 4; i++) fmBell(t + i * 0.09, n[i], i === 3 ? 0.7 : 0.2, 0.2);
    }
  };

  // --------------------------------------------------------------- ambient
  function loopNoise(bed, type, fc, q, vol, lfoRate, lfoDepth) {
    var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; src.loop = true; f.type = type; f.frequency.value = fc; f.Q.value = q; g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(bed.g); src.start(0, Math.random() * 1.5); bed.src.push(src);
    if (lfoRate) addLfo(bed, g.gain, lfoRate, vol * lfoDepth, 'sine');
  }
  function addLfo(bed, param, rate, depth, type) {
    var l = ctx.createOscillator(), lg = ctx.createGain();
    l.type = type; l.frequency.value = rate; lg.gain.value = depth; l.connect(lg); lg.connect(param); l.start(); bed.src.push(l);
  }
  function stopBed() {
    var bed = ambBed; ambBed = null;
    if (!bed) return;
    bed.g.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    setTimeout(function () {
      for (var i = 0; i < bed.src.length; i++) { try { bed.src[i].stop(); } catch (e) {} }
      try { bed.g.disconnect(); } catch (e) {}
    }, 1200);
  }
  function startBed(kind) {
    stopBed();
    if (kind === 'none') return;
    var now = ctx.currentTime, bed = { g: ctx.createGain(), src: [] };
    bed.g.gain.setValueAtTime(0, now); bed.g.gain.linearRampToValueAtTime(1, now + 1.0); bed.g.connect(ambBus);
    if (recordings84.bed(kind, bed)) {
      ambNext = now + rnd(5, 11);
    } else if (kind === 'day') {
      loopNoise(bed, 'lowpass', 260, 0.5, 0.1); loopNoise(bed, 'bandpass', 1100, 0.4, 0.012, 0.07, 0.6);
      ambNext = now + rnd(4, 9); streetNext = now + rnd(3, 8);
    } else if (kind === 'night') {
      var o = ctx.createOscillator(), g1 = ctx.createGain(), g2 = ctx.createGain();   // crickets
      o.frequency.value = 4350; g1.gain.value = 0.5; g2.gain.value = 0.006;
      o.connect(g1); g1.connect(g2); g2.connect(bed.g); o.start(); bed.src.push(o);
      addLfo(bed, g1.gain, 31, 0.5, 'square'); addLfo(bed, g2.gain, 0.9, 0.005, 'sine');
      loopNoise(bed, 'bandpass', 6400, 9, 0.02, 0.13, 0.8);                            // cicadas
      loopNoise(bed, 'lowpass', 200, 0.5, 0.04);
      ambNext = now + rnd(5, 10); streetNext = now + rnd(6, 14);
    } else if (kind === 'parade') {
      loopNoise(bed, 'bandpass', 900, 0.6, 0.11, 0.21, 0.5); loopNoise(bed, 'bandpass', 2400, 0.8, 0.03, 0.33, 0.6);
      ambNext = now + 0.5;
    } else if (kind === 'river') {
      loopNoise(bed, 'lowpass', 600, 0.5, 0.08, 0.31, 0.8); loopNoise(bed, 'bandpass', 1600, 1, 0.015, 0.47, 0.9);
      loopNoise(bed, 'lowpass', 150, 0.5, 0.06);
      ambNext = now + rnd(6, 12);
    }
    ambBed = bed;
  }
  var NIGHT_SCALE = [62, 65, 67, 69, 72, 74, 77];
  function ambientEvent(t) {
    OUT = ambFar;
    if (recordings84.event(t)) return;
    if (ambKind === 'day') { SFX.streetcar(t, rnd(0.95, 1.05)); ambNext = t + rnd(14, 28); }
    else if (ambKind === 'river') { if (Math.random() < 0.55) SFX.shiphorn(t, rnd(0.85, 1.0)); else SFX.gull(t, rnd(0.9, 1.1)); ambNext = t + rnd(14, 30); }
    else if (ambKind === 'night') {       // a lonely horn somewhere down the block, improvised each time
      var i = Math.floor(rnd(2, 6)), n = 3 + Math.floor(rnd(0, 3)), tt = t;
      for (var k = 0; k < n; k++) {
        var d = k === n - 1 ? rnd(0.9, 1.5) : rnd(0.22, 0.5);
        tone({ t: tt, f: mtof(NIGHT_SCALE[i]), dur: d, v: 0.22, type: 'sawtooth', lp: 500, lp2: 1300, lt: 0.08, a: 0.04, r: 0.15, vib: [5, 22, 0.2] });
        tt += d + 0.03; i = Math.max(0, Math.min(6, i + (Math.random() < 0.6 ? -1 : 1) * (Math.random() < 0.3 ? 2 : 1)));
      }
      ambNext = t + rnd(15, 30);
    } else if (ambKind === 'parade') {    // one bar of a marching band a few blocks away
      var sd = 60 / 104 / 4;
      for (var s = 0; s < 16; s++) {
        var st = t + s * sd + ((s & 1) ? 0.2 * sd : 0);
        if (s === 0 || s === 6 || s === 12) tone({ t: st, f: 110, f2: 50, dur: 0.25, v: 0.6, dec: 1 });
        if (B_SNA[s]) noise({ t: st, dur: 0.08, v: B_SNA[s] * 0.3, type: 'bandpass', fc: 1800, q: 0.8, lo: 1 });
        if (s === 0 || s === 8) tone({ t: st, f: mtof(s ? 53 : 46), dur: sd * 3, v: 0.3, type: 'sawtooth', lp: 350, a: 0.02, lo: 1 });
      }
      ambNext = t + 16 * sd;
    }
  }
  /* A second, independent layer of street life (day/night only): traffic pass-bys,
   * distant chatter, an occasional honk or dog bark — on its own clock from the
   * streetcar/lonely-horn stream above so the two don't line up or compete. */
  function streetLifeEvent(t) {
    OUT = ambFar;
    var night = ambKind === 'night', pick = Math.random();
    if (night) {
      if (pick < 0.5) SFX.trafficpass(t, rnd(0.75, 0.95), true);
      else if (pick < 0.8) SFX.murmur(t, rnd(0.85, 1.05), true);
      else SFX.dogbark(t, rnd(0.85, 1.05), true);
      streetNext = t + rnd(11, 22);
    } else {
      if (pick < 0.4) SFX.trafficpass(t, rnd(0.9, 1.15), false);
      else if (pick < 0.65) SFX.murmur(t, rnd(0.9, 1.1), false);
      else if (pick < 0.85) { if (duckAmt < .5) SFX.carhonk(t, rnd(0.92, 1.08)); }
      else SFX.dogbark(t, rnd(0.9, 1.1), false);
      streetNext = t + rnd(6, 13);
    }
  }


  // ---------------------------------------------------------- setup / misc
  function applyLevels() {
    if (!ctx) return;
    var now = ctx.currentTime, mv = musicVol * 0.8, dk = 1 - 0.88 * duckAmt, ambDk = 1 - 0.55 * duckAmt;
    master.gain.setTargetAtTime(muted ? 0 : 0.8, now, 0.03);
    musicBus.gain.setTargetAtTime(mv, now, 0.05);
    sfxBus.gain.setTargetAtTime(sfxVol * 0.75, now, 0.05);
    duckG.gain.setTargetAtTime(dk, now, 0.12);
    ambDuckG.gain.setTargetAtTime(ambDk, now, 0.12);
    radioG.gain.setTargetAtTime(radioOn ? 1 : 0, now, 0.13);
    mSend.gain.setTargetAtTime(radioOn ? mv * dk : 0, now, 0.12);   // music reverb send follows the radio faders
    themeVol.gain.setTargetAtTime(mv, now, 0.05);
    tSend.gain.setTargetAtTime(mv, now, 0.05);
    s1.gain.setTargetAtTime(.3*sfxVol, now, .05);
    s2.gain.setTargetAtTime(.5*sfxVol*ambDk, now, .05);
    chapterLevel.gain.setTargetAtTime(chapterVol*(duckAmt >= .5 ? .25 : 1), now, .035);
  }
  function wake() {
    if (!ctx) return false;
    if (ctx.state !== 'running' && !hidden) {
      var n = Date.now();
      if (n - lastResume > 400) { lastResume = n; try { var p = ctx.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    }
    return true;
  }
  /* Shared reverb send, created once: a convolver with a generated 1.6 s noise-decay impulse.
   * If the convolver cannot be built, a damped feedback delay stands in for it. */
  function makeReverb(dest) {
    var sr = ctx.sampleRate, len = Math.floor(sr * 1.6), c, i, d, x;
    revSend = ctx.createGain();
    var revOut = ctx.createGain(); revOut.gain.value = 0.35; revOut.connect(dest);
    try {
      var conv = ctx.createConvolver(), imp = ctx.createBuffer(2, len, sr);
      for (c = 0; c < 2; c++) {
        d = imp.getChannelData(c);
        for (i = 0; i < len; i++) { x = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - x, 2) * Math.exp(-3.2 * x); }
      }
      conv.buffer = imp; revSend.connect(conv); conv.connect(revOut);
    } catch (e) {
      var dl = ctx.createDelay(0.5), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
      dl.delayTime.value = 0.137; fb.gain.value = 0.55; lp.type = 'lowpass'; lp.frequency.value = 2600; revOut.gain.value = 0.5;
      revSend.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(revOut);
    }
  }
  function build() {
    var i, d, x, sr = ctx.sampleRate;
    noiseBuf = ctx.createBuffer(1, sr * 2, sr); d = noiseBuf.getChannelData(0);
    for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    waves.organ = ctx.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, 0.6, 0.35, 0.2, 0, 0.12, 0, 0.08]));
    waves.piano = ctx.createPeriodicWave(new Float32Array(8), new Float32Array([0, 1, 0.45, 0.25, 0.12, 0.08, 0.05, 0.03]));
    distCurve = new Float32Array(1025);
    for (i = 0; i < 1025; i++) distCurve[i] = Math.tanh(5 * (i / 512 - 1));

    // output: master -> compressor -> trim -> safety soft-clip (transparent below 0.7, can never exceed 0.87)
    var clip = ctx.createWaveShaper(), cv = new Float32Array(2049);
    for (i = 0; i < 2049; i++) { x = i / 1024 - 1; d = Math.abs(x); cv[i] = d < 0.7 ? x : (x < 0 ? -1 : 1) * (0.7 + 0.18 * Math.tanh((d - 0.7) / 0.18)); }
    clip.curve = cv; clip.connect(ctx.destination);
    outGain = ctx.createGain(); outGain.gain.value = 0.9; outGain.connect(clip);
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.2;
    comp.connect(outGain);
    master = ctx.createGain(); master.gain.value = 0; master.connect(comp);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    radioG = ctx.createGain(); radioG.gain.value = 0; radioG.connect(master);
    duckG = ctx.createGain(); duckG.connect(radioG);
    musicBus = ctx.createGain(); musicBus.connect(duckG);
    themeVol = ctx.createGain(); themeVol.connect(master);          // the title theme bypasses the radio faders
    ambDuckG = ctx.createGain(); ambDuckG.connect(sfxBus);
    ambBus = ctx.createGain(); ambBus.gain.value = 0.9; ambBus.connect(ambDuckG);
    ambFar = ctx.createBiquadFilter(); ambFar.type = 'lowpass'; ambFar.frequency.value = 1400;
    var farG = ctx.createGain(); farG.gain.value = 0.22; ambFar.connect(farG); farG.connect(ambBus);
    stingBus = ctx.createGain(); stingBus.gain.value = 0.85; stingBus.connect(sfxBus);
    // The chapter sting (piano + brass swell, ~4s long) gets its own sub-bus so a mission
    // card's dismissal and the dialogue that follows it can fade/duck it independently of
    // every other one-shot sting — see sting()/duckChapterSting()/fadeChapterSting() below.
    chapterLevel = ctx.createGain(); chapterLevel.gain.value = chapterVol; chapterLevel.connect(stingBus);

    makeReverb(master);
    mSend = ctx.createGain(); mSend.gain.value = 0; mSend.connect(revSend);
    tSend = ctx.createGain(); tSend.connect(revSend);
    s1 = ctx.createGain(); s1.gain.value = .3*sfxVol; stingBus.connect(s1); s1.connect(revSend);
    s2 = ctx.createGain(); s2.gain.value = .5*sfxVol; farG.connect(s2); s2.connect(revSend);
  }
  function onVisibility() {
    if (!ctx) return;
    hidden = !!document.hidden;
    var myGen = ++visGen;
    // A quick blur->focus->blur flicker can fire suspend() and resume() close enough together that
    // their promises settle out of order, leaving ctx stuck in whichever state lost the race. Once
    // each promise settles, re-assert the *current* hidden state (if this visibility change is still
    // the latest one) rather than trusting the state it originally asked for.
    try { if (hidden) recordings84.detach(true); else recordings84.recover(false); } catch (e) {}
    try {
      if (hidden) {
        stopTimer();
        var p = ctx.suspend();
        if (p && p.then) p.then(function () { if (myGen === visGen && !hidden) { try { ctx.resume(); } catch (e) {} } }, function () {});
      } else {
        lastResume = 0; wake(); startTimer();
        var q = ctx.resume();
        if (q && q.then) q.then(function () { if (myGen === visGen && hidden) { try { ctx.suspend(); } catch (e) {} } }, function () {});
      }
    } catch (e) {}
  }

  // ------------------------------------------------------------ public API
  var API = {
    stations: stations,

    init: function () {
      try {
        if (!ctx) {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return false;
          ctx = new AC();
          station = Math.floor(Math.random() * stations.length); // randomize starting station; plain Math.random(), not world-gen rnd()
          build(); applyLevels();
          hidden = typeof document !== 'undefined' && !!document.hidden;
          if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);
          var b = ctx.createBufferSource(); b.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); b.connect(ctx.destination); b.start(0); // iOS unlock
          recordings84.init();
          if (radioOn) retune();
          if (themeOn) themeSet();
          if (ambKind !== 'none') startBed(ambKind);
          if (!hidden) startTimer();
        }
        lastResume = 0; wake();
        recordings84.recover(false);
        return true;
      } catch (e) { return !!ctx; }
    },

    setMuted: function (m) { muted = !!m; try { if (wake()) applyLevels(); } catch (e) {} },
    isMuted: function () { return muted; },
    context: function () { return ctx; }, /* VOICE */
    setMusicVolume: function (v) { musicVol = clamp01(v); try { applyLevels(); } catch (e) {} },
    setSfxVolume: function (v) { sfxVol = clamp01(v); try { applyLevels(); } catch (e) {} },
    setChapterVolume: function (v) { chapterVol = clamp01(v); applyLevels(); },
    speechActive: function () { return duckAmt >= .5; },
    radioActive: function () {
      return radioOn && !themeOn && !muted && station >= 0 && !recordings84.onTapes();
    },

    setStation: function (index) {
      index = Math.round(+index);
      if (index !== index || index < -1 || index >= stations.length || index === station) return;
      if (index === -1 && window.G?.M) G.M.news = null;
      station = index;
      try { if (wake()) retune(); } catch (e) {}
      window.VoiceSys?.cancelRadio();
      live = null;
    },
    getStation: function () { return station; },
    nextStation: function () {
      API.setStation(station + 1 >= stations.length ? -1 : station + 1);
      return station < 0 ? null : stations[station];
    },
    radio: function (on) {
      on = !!on;
      if (on === radioOn) return;
      try {
        if (!wake()) { console.log('[DEBUG audio] radio(' + on + ') wake() failed (no ctx yet) — radioOn NOT updated so this call will be retried next time'); return; }
        radioOn = on;
        applyLevels();
        if (on) retune(); else recordings84.sync(false);   // fresh fade-in with a tuning crackle; off just fades radioG
        if (!on) { window.VoiceSys?.cancelRadio(); live = null; }
      } catch (e) {}
    },

    /* Title theme: theme(true) starts the looping main-title piece from the top, theme(false) fades it
     * out over 1.5 s. Independent of the radio; safe before init() (remembered and started by init). */
    theme: function (on) {
      on = !!on;
      if (on === themeOn) return;
      themeOn = on;
      try { if (wake()) themeSet(); } catch (e) {}
    },
    /* Song catalogue for UI / tests: [{ station, title, artist, bpm, key, meter, bars, duration, form }]. */
    songs: function () {
      var out = [], i, j;
      recordings84.songs(out);
      if (out.length) return out;
      for (i = 0; i < PLAYERS.length; i++) for (j = 0; j < PLAYERS[i].songs.length; j++) out.push(songInfo(PLAYERS[i].songs[j], stations[i].id));
      out.push(songInfo(THEME, 'theme'));
      return out;
    },
    /* What is on right now: { station, title, artist, section, bar, bars } or null. */
    nowPlaying: function () {
      var P = live, S, bar, recording = recordings84.now();
      if (recording) return recording;
      if (recordings84.onTapes()) return null;
      if (!P || !ctx || P.step < 0) return null;
      S = P.songs[P.i]; bar = Math.floor(Math.max(0, Math.min(S.steps - 1, P.step - 1)) / S.spb);
      return { station: P === themeP ? 'theme' : stations[station].id, title: S.title, artist: S.by, section: S.secs[S.barSec[bar]].name, bar: bar + 1, bars: S.bars };
    },

    sfx: function (name, opts) {
      try {
        if (!SFX.hasOwnProperty(name) || !wake() || muted) return;
        // ctx.resume() (just requested by wake()) resolves after this tick, so the very first
        // sfx call on a cold context (e.g. the title screen's first click) would otherwise be
        // dropped silently here before the context ever reaches 'running'. Retry once it does.
        if (ctx.state !== 'running') {
          var self = this, p = ctx.resume(), gen = scene, token = card;
          if (p && p.then) p.then(function () { if (!muted && gen === scene) self.sfx(name, opts); }, function () {});
          return;
        }
        var now = ctx.currentTime, gap = SFX_GAP[name] || 0.03;
        if (lastSfx[name] !== undefined && now - lastSfx[name] < gap && now >= lastSfx[name]) return;
        lastSfx[name] = now;
        opts = opts || {};
        var vol = opts.vol === undefined ? 1 : clamp01(opts.vol), rate = +opts.rate > 0 ? Math.min(4, Math.max(0.25, +opts.rate)) : 1;
        if (vol > 0) playSfx(name, vol, +opts.pan || 0, rate, sfxBus);
      } catch (e) {}
    },

    engine: function (on, speed01, isPlayer) {
      try {
        if (!ctx) return;
        var now = ctx.currentTime;
        if (!on) { if (eng && eng.on) { eng.on = false; eng.g.gain.setTargetAtTime(0, now, 0.08); } return; }
        if (ctx.state !== 'running') { wake(); return; }
        if (!eng || !eng.smp) {
          var motor = recordings84.motor('engine');
          if (motor) { if (eng) recordings84.stop(eng); eng = motor; }
        }
        if (eng && eng.smp) { recordings84.drive(eng, speed01, isPlayer, now); return; }
        if (!eng) {
          eng = { a: ctx.createOscillator(), b: ctx.createOscillator(), s: ctx.createOscillator(), f: ctx.createBiquadFilter(), g: ctx.createGain(), on: false };
          eng.a.type = eng.b.type = 'sawtooth'; eng.b.detune.value = 14; eng.s.type = 'triangle';
          eng.f.type = 'lowpass'; eng.f.Q.value = 1.2; eng.g.gain.value = 0;
          var sg = ctx.createGain(); sg.gain.value = 0.9;
          eng.a.connect(eng.f); eng.b.connect(eng.f); eng.s.connect(sg); sg.connect(eng.f); eng.f.connect(eng.g); eng.g.connect(sfxBus);
          eng.a.start(); eng.b.start(); eng.s.start();
        }
        var s = clamp01(speed01), f = 55 + 105 * s;
        eng.on = true;
        eng.a.frequency.setTargetAtTime(f, now, 0.08); eng.b.frequency.setTargetAtTime(f, now, 0.08);
        eng.s.frequency.setTargetAtTime(f * 0.5, now, 0.08);
        eng.f.frequency.setTargetAtTime(260 + 620 * s, now, 0.1);
        eng.g.gain.setTargetAtTime((0.055 + 0.055 * s) * (isPlayer === false ? 0.5 : 1) * (1 - 0.6 * duckAmt), now, 0.1);
      } catch (e) {}
    },

    siren: function (on, dist01, hardStop, manual) {
      try {
        if (!ctx) return;
        var now = ctx.currentTime;
        if (manual) { on = true; dist01 = 1; }
        recordings84.signal(on, dist01, hardStop);
        if (!on) {
          if (sir && !sirOff) {
            sir.g.gain.setTargetAtTime(0, now, 0.12);
            sirOff = setTimeout(function () {
              try { sir.o.stop(); if (sir.l) sir.l.stop(); sir.g.disconnect(); } catch (e) {}
              sir = null; sirOff = null;
            }, 700);
          }
          return;
        }
        if (ctx.state !== 'running') { wake(); return; }
        if (sirOff) { clearTimeout(sirOff); sirOff = null; }
        if (!sir) {                 // 80s American wail: slow triangle sweep between ~600 and ~1350 Hz
          sir = { o: ctx.createOscillator(), l: ctx.createOscillator(), g: ctx.createGain() };
          var lg = ctx.createGain(), f = ctx.createBiquadFilter();
          sir.o.type = 'sawtooth'; sir.o.frequency.value = 975; sir.l.type = 'triangle'; sir.l.frequency.value = 0.23; lg.gain.value = 375;
          f.type = 'bandpass'; f.frequency.value = 1150; f.Q.value = 0.9; sir.g.gain.value = 0;
          sir.l.connect(lg); lg.connect(sir.o.frequency); sir.o.connect(f); f.connect(sir.g); sir.g.connect(sfxBus);
          sir.o.start(); sir.l.start();
        }
        var d = dist01 === undefined ? 1 : clamp01(dist01);
        sir.g.gain.setTargetAtTime((0.015 + 0.2 * d * Math.sqrt(d)) * (sir.smp ? 1.25 : 1) * (1 - 0.6 * duckAmt), now, 0.15);
      } catch (e) {}
    },

    ambient: function (kind) {
      if (kind !== 'day' && kind !== 'night' && kind !== 'parade' && kind !== 'river' && kind !== 'none') return;
      // Nudge a suspended context every time this is called (every ~1.5s on foot), not only on a
      // kind change: engine() does this every frame while driving, which is why sound recovers as
      // soon as you get in a car but not while walking/idle/in dialogue with the same ambient kind.
      try { wake(); } catch (e) {}
      if (kind === ambKind) return;
      var awake = false;
      try { awake = wake(); if (awake) { ambKind = kind; startBed(kind); } } catch (e) {}
      if (!awake) console.log('[DEBUG audio] ambient("' + kind + '") wake() failed (no ctx yet) — ambKind NOT updated so this kind will be retried next time');
    },

    sting: function (name) {
      try {
        if (!STING.hasOwnProperty(name) || !wake() || muted) return;
        if (ctx.state !== 'running') {
          var self = this, p = ctx.resume(), gen = scene, token = card;
          if (p && p.then) p.then(function () { if (!muted && gen === scene && (name !== 'chapter' || token === card)) self.sting(name); }, function () {});
          return;
        }
        if (name === 'chapter') {
          this.fadeChapterSting(40);
          chapterBus = ctx.createGain();
          chapterBus.connect(chapterLevel);
        }
        if (recordings84.shot('sting_' + name, ctx.currentTime + 0.02, 1, 1, name === 'chapter' && chapterBus ? chapterBus : stingBus)) return;
        OUT = name === 'chapter' && chapterBus ? chapterBus : stingBus;
        STING[name](ctx.currentTime + 0.02);
      } catch (e) {}
    },

    addTapes: recordings84.addTapes,
    nextTape: recordings84.nextTape,
    duck: function (amount01) { duckAmt = clamp01(amount01); try { applyLevels(); } catch (e) {} },

    /* Ramps the chapter sting's own bus to silence over `ms` (default 250) — used right as a
     * mission card is dismissed, so the brass swell doesn't ring on indefinitely into the
     * scene instead of cutting off with the card. */
    fadeChapterSting: function (ms) {
      try {
        card++;
        var tail = chapterBus;
        chapterBus = null;
        if (!tail) return;
        var t = ctx.currentTime;
        tail.gain.setValueAtTime(tail.gain.value, t);
        tail.gain.linearRampToValueAtTime(0, t + (ms || 250) / 1000);
        setTimeout(function () { tail.disconnect(); }, (ms || 250) + 60);
      } catch (e) {}
    },
    duckChapterSting: function (on) {
      try {
        if (chapterLevel) chapterLevel.gain.setTargetAtTime(chapterVol * (on ? .25 : 1), ctx.currentTime, .035);
      } catch (e) {}
    },

    /* Kills the pursuit music timer outright — used right as a busted/wasted sting plays and
     * on respawn, so the normal siren(false) "grace period" logic (which re-arms ~4s of chase
     * music if the player had already been pursued a while) can't restart the chase track
     * underneath the sting or carry it into the respawn location. */
    stopChase: function () { this.siren(false, 0, true); recordings84.sync(false); },

    /* Single entry point for "start completely fresh" (new game / Act Three dev-skip): stops
     * every standing audio/voice system so nothing from the previous save — a car radio
     * station, engine note, siren, chase cue or a still-queued voice line — survives into the
     * rebuilt game state. */
    resetForNewGame: function () {
      try { this.engine(false); } catch (e) {}
      try { this.siren(false, 0, true); } catch (e) {}
      try { this.radio(false); } catch (e) {}
      try { this.theme(false); } catch (e) {}
      try { this.duck(0); } catch (e) {}
      try { if (window.VoiceSys && VoiceSys.stop) VoiceSys.stop(); } catch (e) {}
      scene++;
      this.fadeChapterSting(40);
      this.ambient('none');
      lastSfx = {};
    }
  };

  window.AudioSys = API;
})();
