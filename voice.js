/* RAP SHEET: NEUTRAL GROUND — voice.js : spoken dialogue, radio and street voices. Written by GPT-6.3 Astra to our brief.
   Clips come from voice/*.mp3, built by tools/build_voices.py; a line without a clip is simply silent. */
(function (w, d) {
  'use strict';

  // stats.last holds the most recently requested dialogue key.
  const index = w.VOICE_INDEX || {};
  const stats = {asked: 0, started: 0, missing: 0, errors: 0, otherStarted: 0, last: ''};
  const packs = new Map(), clips = new Map();
  const fetching = new Map(), decoding = new Map();
  const downloads = new Set();
  const seen = new WeakSet(), recent = new Map(), wrapped = new WeakSet();
  const local = w.location.protocol === 'file:';
  const now = () => w.performance.now();
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const noop = () => {};
  let on = true, touched = false, tapped = false, primed = false;
  let ctx, audio, current, mission, djTimer;
  let generation = 0, lastBark = -Infinity, fading = Promise.resolve();
  let duckPending = false;

  try { on = w.localStorage.getItem('ng_voice') !== '0'; } catch (_) {}

  function safe(fn) {
    return function () {
      try { return fn.apply(this, arguments); } catch (_) { stats.errors++; }
    };
  }

  function muted() {
    try {
      const a = w.AudioSys;
      return !!(a && a.isMuted && a.isMuted());
    } catch (_) { return true; }
  }

  function duck(amount) {
    try { if (w.AudioSys && w.AudioSys.duck) w.AudioSys.duck(amount); } catch (_) {}
  }

  function key(speaker, text) {
    const s = speaker + '|' + text;
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    }
    return h.toString(36);
  }

  function lookup(speaker, text) {
    const id = key(speaker, text);
    const c = index.clips && index.clips[id];
    if (!Array.isArray(c)) return null;
    const [pack, start, count] = c;
    const p = index.packs && index.packs[pack];
    if (!p || !Number.isInteger(start) || start < 0 ||
        !Number.isInteger(count) || count < 1 || (start + count) * 96 > p.b) return null;
    return {id, pack, start, count, speaker};
  }

  function duration(speaker, text) {
    const c = lookup(speaker, text);
    return c ? c.count * 0.024 : null;
  }

  function voicePlayback(r) {
    const sp = r.clip.speaker || '';
    const dry = w.NG_VOICE_DRY === true || sp === 'GUMBO';
    const filtered = /^(?:DJ_|NEWS$|RADIO$|STL$)/.test(sp);
    const bark = /^BARK_/.test(sp);

    // Dialogue +/-1.2%, barks +/-1.8%, broadcast/phone +/-0.6%.
    // Triangular distribution favors smaller deviations.
    const width = filtered ? 0.006 : bark ? 0.018 : 0.012;

    return {
      rate: dry ? 1 : 1 + width * (Math.random() - Math.random()),
      eq: !dry && !filtered
    };
  }

  function url(i) {
    const f = index.packs[i].f;
    if (!/^[a-z0-9_-][a-z0-9_.-]*\.mp3(?:\?v=[a-z0-9_.-]+)?$/i.test(f)) return null;
    return new URL('voice/' + f, d.baseURI || w.location.href).href;
  }

  function remember(map, id, value, limit) {
    map.delete(id);
    map.set(id, value);
    if (map.size > limit) map.delete(map.keys().next().value);
    return value;
  }

  // Pending work is shared separately from the completed LRU entries.
  function shared(cache, pending, id, limit, load) {
    if (cache.has(id)) return Promise.resolve(remember(cache, id, cache.get(id), limit));
    if (pending.has(id)) return pending.get(id);
    const g = generation;
    const task = load().catch(() => {
      if (g === generation) stats.errors++;
      return null;
    }).then(value => {
      if (g !== generation) return null;
      pending.delete(id);
      return value && value !== MEDIA ? remember(cache, id, value, limit) : value;
    });
    pending.set(id, task);
    return task;
  }

  const MEDIA = {};

  function pack(i) {
    if (local || !w.fetch) return Promise.resolve(MEDIA);
    return shared(packs, fetching, i, 3, async () => {
      const src = url(i);
      if (!src) return null;
      const options = {credentials: 'same-origin', mode: 'same-origin'};
      const controller = w.AbortController && new w.AbortController();
      if (controller) {
        options.signal = controller.signal;
        downloads.add(controller);
      }
      let bytes;
      try {
        const response = await w.fetch(src, options);
        if (!response.ok) { stats.errors++; return null; }
        bytes = await response.arrayBuffer();
      } catch (e) {
        if (e && e.name === 'TypeError') return MEDIA;
        throw e;
      } finally {
        downloads.delete(controller);
      }
      if (bytes.byteLength !== index.packs[i].b) { stats.errors++; return null; }
      return bytes;
    });
  }

  function decode(c) {
    if (!ctx || local) return Promise.resolve(MEDIA);
    return shared(clips, decoding, c.id, 4, async () => {
      const bytes = await pack(c.pack);
      if (!bytes || bytes === MEDIA) return bytes;

      const part = bytes.slice(c.start * 96, (c.start + c.count) * 96);

      return new Promise((resolve, reject) => {
        const result = ctx.decodeAudioData(part, resolve, reject);
        if (result && result.catch) result.catch(reject);
      });
    });
  }

  function scene(lines) {
    if (!on || !Array.isArray(lines)) return;
    const ids = new Set();
    lines.forEach(pair => {
      const c = pair && lookup(pair[0], pair[1]);
      if (c) ids.add(c.pack);
    });
    ids.forEach(i => pack(i));
  }

  function resume() {
    try {
      if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') {
        return Promise.resolve(ctx.resume()).catch(noop);
      }
    } catch (_) {}
    return Promise.resolve();
  }

  function unlock() {
    if (!on || muted()) return;

    if (!ctx || ctx.state === 'closed') {
      ctx = null;
      try { ctx = w.AudioSys && w.AudioSys.context && w.AudioSys.context(); } catch (_) {}
      // The game makes its context on Start; wait for it so the phone runs one, not two.
      if (!ctx && w.AudioSys && w.AudioSys.context) return;
      if (!ctx) {
        try { ctx = new (w.AudioContext || w.webkitAudioContext)(); } catch (_) {}
      }
      if (ctx && ctx.addEventListener) {
        ctx.addEventListener('statechange', safe(() => {
          if (ctx.state === 'interrupted') resume();
        }));
      }
    }

    resume();

    if (!primed && !(current && current.media)) {
      // Five milliseconds of local silence unlock the same element used for MP3s.
      try {
        if (!audio) audio = d.createElement('audio');
        audio.preload = 'auto';
        audio.src = 'data:audio/wav;base64,UklGRkwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSgAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
        const promise = audio.play();
        primed = true;
        Promise.resolve(promise).catch(() => { primed = false; });
      } catch (_) {}
    }

    if (!tapped) {
      tapped = true;
      if (current) begin(current);
    }
  }

  function blocked() {
    const g = w.G;
    return g && (g.state === 'pause' || g.state === 'title');
  }

  let quietUntil = 0;
  const quiet = () => w.G?.downing || w.G?.player?.dead || now() < quietUntil;
  const dialogue = () => d.getElementById('dialog')?.classList?.contains('on');
  function tuned() {
    const a = w.AudioSys, g = w.G;
    return g?.player?.car && a?.radioActive() && a.stations[a.getStation()]?.id;
  }
  function cancelRadio() {
    clearTimeout(djTimer);
    programStation = null;
    if (current?.station) finish(current, true);
    const g = w.G;
    if (!g) return;
    g.radioFx = null;
    const q = g.toasts || [];
    for (let i = q.length - 1; i >= 0; i--)
      if (q[i].text.startsWith('RADIO NEWS: ')) q.splice(i, 1);
    g.UI?.clearRadio?.();
  }

  // Object identity is the token for every asynchronous continuation.
  function valid(r) {
    return current === r && on && tapped && !muted() && !r._frozen &&
      (!r.station || (tuned() === r.station && !dialogue() && w.G.state === 'play')) &&
      (r.dialog || (!blocked() && (r.started || now() < r.deadline)));
  }

  function finish(r, fade) {
    if (!r || current !== r) return;
    current = null;
    clearTimeout(r.timeout);

    if (r.started) {
      if (r.dialog) duck(0.6);
      // Only clear the duck once the screen itself is unducked ('play'); any overlay
      // state (dialog, pause, box, menu, card) owns its own duck level and must not have
      // it stomped by an unrelated bark/voice clip finishing underneath it. If the
      // screen isn't back to 'play' yet, remember to flush the duck later (tick())
      // once it is, so a bark/radio line that outlasts its overlay doesn't leave the
      // duck stuck forever.
      else if (!w.G || w.G.state === 'play') duck(dialogue() ? .6 : 0);
      else duckPending = true;
    }

    if (r.release) safe(r.release)(fade);
  }

  function stop() {
    clearTimeout(djTimer);
    finish(current, true);
  }

  function fail(r) {
    if (current === r) {
      stats.errors++;
      finish(r, false);
    }
  }

  function pause(onPause) {
    const r = current;
    if (!r) return;
    if (onPause) {
      if (!r.dialog) return finish(r, false);
      if (r._frozen) return;
      if (!r.started) {
        // Retire the token before the pending decoder or media promise returns.
        finish(r, false);
        const { dialog, clip, next, prio, vol, pan, duck } = r;
        current = { dialog, clip, next, prio, vol, pan, duck, _frozen: true };
      } else {
        r._frozen = true;
        r.pauseFn();
      }
    } else if (r._frozen) {
      if (!on || muted()) return finish(r, false);
      r._frozen = false;
      if (!r.started) return begin(r);
      r.resumeFn();
      if (current === r) duck(r.duck);
    }
  }

  function started(r) {
    if (!valid(r)) return finish(r, false);
    if (r.started) return;

    clearTimeout(r.timeout);
    r.started = true;

    if (r.dialog) stats.started++;
    else stats.otherStarted++;

    if (!r.prio) lastBark = now();
    if (r.duck) { duckPending = false; duck(r.duck); }
  }

  // Web Audio playback. offset (seconds into the clip) lets pauseDialog/resumeDialog below
  // restart a paused dialogue line from where it left off instead of from the top.
  function playBuffer(r, buffer, offset) {
    offset = offset || 0;
    const ac = ctx;
    const source = ac.createBufferSource();
    const gain = ac.createGain();
    const take = r._take || (r._take = voicePlayback(r));
    const nodes = [source, gain];

    source.buffer = buffer;
    source.playbackRate.value = take.rate;

    let input = gain;
    let output = gain;
    let level = r.vol;

    // source -> low shelf -> presence -> gain -> optional pan -> destination
    if (take.eq && ac.createBiquadFilter) {
      try {
        const low = ac.createBiquadFilter();
        const mid = ac.createBiquadFilter();

        low.type = 'lowshelf';
        low.frequency.value = 180;
        low.gain.value = 0.9;

        mid.type = 'peaking';
        mid.frequency.value = 2700;
        mid.Q.value = 0.85;
        mid.gain.value = 0.6;

        low.connect(mid);
        mid.connect(gain);

        nodes.push(low, mid);
        input = low;
        level *= 0.90;
      } catch (_) {}
    }

    source.connect(input);
    gain.gain.value = level;

    if (r.pan && ac.createStereoPanner) {
      try {
        const pan = ac.createStereoPanner();
        pan.pan.value = r.pan;
        gain.connect(pan);
        nodes.push(pan);
        output = pan;
      } catch (_) {}
    }

    output.connect(ac.destination);

    source.onended = safe(() => {
      r.release = null;
      if (r._pausing) return;   // stopped by pauseDialog(), not actually finished
      finish(r, false);
      nodes.forEach(node => node.disconnect());
    });

    r.release = fade => {
      const t = ac.currentTime;
      if (fade) {
        gain.gain.setValueAtTime(level, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.04);
      }
      source.stop(t + (fade ? 0.04 : 0));
    };

    // Buffer sources have no native pause/resume, so pausing one means stopping it and, on
    // resume, starting a fresh source at the elapsed offset — same object identity (r), same
    // nodes/levels, just picking the clip back up where it left off instead of replaying it
    // from the top or letting it run on silently underneath the pause screen.
    r._segStart = ac.currentTime;
    r._offset = offset;
    r.pauseFn = () => {
      if (!r.started || r._pausing) return;
      r._pausing = true;
      try {
        r._offset += (ac.currentTime - r._segStart) * take.rate;
        source.onended = null;
        source.stop();
      } catch (_) {}
      nodes.forEach(node => { try { node.disconnect(); } catch (_) {} });
    };
    r.resumeFn = () => {
      if (current !== r || r._frozen) return;
      r._pausing = false;
      if (r._offset >= buffer.duration - 0.01) return finish(r, false);
      playBuffer(r, buffer, r._offset);
    };

    source.start(0, offset);
    started(r);
  }

  // Native fallback is centered. iOS may reserve volume control for hardware.
  function playMedia(r) {
    const a = audio, c = r.clip, src = url(c.pack);
    if (!a || !src) return fail(r);

    r.media = true;

    const take = voicePlayback(r);
    const start = c.start * 0.024;
    const end = (c.start + c.count) * 0.024;
    const leftSeconds = () => (end - a.currentTime) / (a.playbackRate || 1);
    let timer;

    function check() {
      if (current !== r) return;
      clearTimeout(timer);

      const left = leftSeconds();
      if (!valid(r) || left <= 0.005) return finish(r, false);

      if (r.started) {
        timer = setTimeout(safe(check), Math.max(4, left * 1000 - 5));
      }
    }

    // The single shared <audio> element supports real pause/resume, so freezing this fallback
    // path just means stopping check()'s polling timer along with the element itself.
    r.pauseFn = () => {
      if (!r.started) return;
      clearTimeout(timer);
      try { a.pause(); } catch (_) {}
    };
    r.resumeFn = () => {
      if (current !== r) return;
      Promise.resolve(a.play()).then(check).catch(() => fail(r));
    };

    r.release = fade => {
      clearTimeout(timer);
      a.onloadedmetadata = a.ontimeupdate = a.onplaying = a.onended = a.onerror = null;

      if (!fade || !r.started || !on || leftSeconds() <= 0.05) {
        return a.pause();
      }

      // Serialize fades so an old timer cannot pause a newer clip.
      fading = new Promise(resolve => {
        let step = 4;
        const id = setInterval(() => {
          try { a.volume = r.vol * (--step / 4); } catch (_) { step = 0; }
          if (!step) {
            clearInterval(id);
            resolve();
            try { a.pause(); } catch (_) {}
          }
        }, 10);
      });
    };

    a.onerror = safe(() => fail(r));
    a.onended = safe(() => finish(r, false));

    a.onloadedmetadata = safe(() => {
      if (!valid(r)) return finish(r, false);
      a.onloadedmetadata = null;

      try {
        if ('preservesPitch' in a) a.preservesPitch = false;
        else if ('webkitPreservesPitch' in a) a.webkitPreservesPitch = false;
      } catch (_) {}

      try { a.playbackRate = take.rate; } catch (_) { try { a.playbackRate = 1; } catch (_) {} }

      try {
        a.currentTime = start;
        a.ontimeupdate = safe(check);
        a.onplaying = safe(() => {
          started(r);
          check();
        });
        Promise.resolve(a.play()).catch(() => fail(r));
      } catch (_) {
        fail(r);
      }
    });

    try { a.volume = r.vol; } catch (_) {}
    a.src = src;
    a.load();
  }

  async function run(r) {
    const buffer = await decode(r.clip);

    if (!buffer || !valid(r)) return finish(r, false);

    if (buffer === MEDIA) {
      await fading;
      if (valid(r)) playMedia(r);
      else finish(r, false);
    } else {
      await resume();
      // ctx.resume()'s promise can settle a tick before ctx.state actually flips to
      // 'running' in some browsers (most often right after a tab regains focus, which
      // is exactly when a radio/dialogue line is likely to fire). A single synchronous
      // check here would silently drop the line with no retry. Give it a brief, bounded
      // window to catch up before giving up for real.
      for (let tries = 0; ctx && ctx.state !== 'running' && ctx.state !== 'closed' && tries < 5; tries++) {
        await new Promise(res => setTimeout(res, 40));
        await resume();
      }
      if (valid(r) && ctx && ctx.state === 'running') playBuffer(r, buffer);
      else finish(r, false);
    }
  }

  function begin(r) {
    if (r.clip) run(r).catch(safe(() => fail(r)));
    else finish(r, false);

    // Warm the next dialogue clip without starting playback.
    if (r.next) decode(r.next).catch(noop);
  }

  function line(speaker, text, nextLine) {
    const clip = lookup(speaker, text);

    stats.asked++;
    stats.last = key(speaker, text);
    if (!clip) stats.missing++;

    stop();

    if (!on || muted() || (!clip && !nextLine)) return;

    const next = nextLine && lookup(nextLine[0], nextLine[1]);

    current = {
      dialog: true,
      prio: 3,
      clip,
      next,
      vol: 1,
      pan: 0,
      duck: 0.85
    };

    if (tapped) begin(current);
  }

  function say(speaker, text, opts) {
    // Returns true if a request was actually queued, false if this call was
    // silently dropped (muted/blocked/out-prioritized/no clip). Callers that
    // can't afford a silent, unretried drop (see radio()'s djTimer) use this
    // to know whether they need to try again.
    if (!on || !tapped || muted() || blocked()) return false;

    opts = opts || {};

    const prio = opts.prio === 0 || opts.prio === 1 ? opts.prio : 2;

    // Pending requests also hold their priority.
    if (current && (current.prio > prio || !prio)) return false;

    const broadcast = speaker === 'NEWS' || speaker.startsWith('DJ_');
    const station = broadcast && tuned();
    if (broadcast && (!station || w.G.state !== 'play' || dialogue() ||
        (speaker !== 'NEWS' && speaker !== 'DJ_' + station))) return false;
    if (quiet() || (dialogue() && !broadcast)) return false;

    const clip = lookup(speaker, text);
    if (!clip) return false;

    finish(current, true);

    const r = current = {
      clip,
      prio,
      station, deadline: now() + 2500,
      vol: Number.isFinite(opts.vol) ? clamp(opts.vol, 0, 1) : 1,
      pan: Number.isFinite(opts.pan) ? clamp(opts.pan, -1, 1) : 0,
      duck: !prio ? 0 : Number.isFinite(opts.duck) ? clamp(opts.duck, 0, 1) : 0.6
    };

    r.timeout = setTimeout(safe(() => {
      if (!r.started) finish(r, false);
    }), 2500);

    begin(r);
    return true;
  }

  // Screen watcher.
  function fresh(obj) {
    if (!obj || typeof obj !== 'object' || seen.has(obj)) return false;
    seen.add(obj);
    return true;
  }

  function toasts(g, time) {
    recent.forEach((until, text) => {
      if (until <= time) recent.delete(text);
    });

    for (const t of g.toasts || []) {
      if (!fresh(t) || !t.text || recent.has(t.text)) continue;

      const s = t.text;
      let who, text;

      if (s.startsWith('RADIO NEWS: ')) {
        who = 'NEWS';
        text = s.slice(12);
      } else if (s.startsWith('DALTON: ')) {
        who = 'VO';
        text = s.slice(8);
      } else if (s[0] === '"' && s.lastIndexOf('"') > 1) {
        who = 'TOAST';
        text = s.slice(1, s.lastIndexOf('"'));
      } else continue;

      recent.set(s, time + 20000);
      say(who, text, {prio: 2});
    }
  }

  // Per-station shuffled play history (DJ repetition fix): excludes the last 10-15 clips
  // used on that station before a repeat is allowed, reset once the pool is exhausted.
  const stationHistory = new Map();
  function pickLine(stId, pool) {
    if (!Array.isArray(pool) || !pool.length) return '';
    const voiced = api.has ? pool.filter(t => api.has('DJ_' + stId, t)) : [];
    const candidates = voiced.length ? voiced : pool;
    let hist = stationHistory.get(stId);
    if (!hist) { hist = []; stationHistory.set(stId, hist); }
    let fresh2 = candidates.filter(t => hist.indexOf(t) < 0);
    if (!fresh2.length) { hist.length = 0; fresh2 = candidates; }
    const choice = fresh2[(Math.random() * fresh2.length) | 0];
    hist.push(choice);
    const cap = 12;
    if (hist.length > cap) hist.splice(0, hist.length - cap);
    return choice;
  }

  // Automatic DJ programming: talk radio used to go quiet between the single line played on
  // station-change and the next manual retune — one host intro in ~72s, then nothing, even
  // though plenty of recorded DJ/talk clips sit unused. Schedules a fresh line on a timer for
  // as long as the relevant station stays tuned in, roughly matching a real talk/classifieds
  // format: one host segment every 8-15s on the news/talk station, one classifieds-style
  // segment every 12-20s on the other, and an occasional DJ intro/transition on music
  // stations between tracks.
  const PROGRAM = { talk: [8000, 15000], lot: [12000, 20000] };
  let programDue = 0, programStation = null;
  function scheduleProgram(stId) {
    const range = PROGRAM[stId] || [20000, 34000];   // music stations: sparser DJ intros/transitions
    programDue = now() + range[0] + Math.random() * (range[1] - range[0]);
    programStation = stId;
  }
  function autoProgram(g) {
    const st = tuned() ? AudioSys.getStation() : -1;
    const stId = st >= 0 && AudioSys.stations && AudioSys.stations[st] && AudioSys.stations[st].id;
    if (!stId || g.state !== 'play') { programStation = null; return; }
    if (stId !== programStation) { scheduleProgram(stId); return; }
    if (now() < programDue || current || (!g.M?.cur && g.M?.news)) return;
    scheduleProgram(stId);
    const pool = w.FLAVOR && w.FLAVOR.radio && w.FLAVOR.radio[stId];
    const line = pool && pickLine(stId, w.FLAVOR.pick93 ? w.FLAVOR.pick93('radio', stId, pool) : pool);
    if (line) say('DJ_' + stId, line, { prio: 1, duck: 0.5 });
  }

  function radio(g) {
    const fx = g.radioFx;
    if (!fx || !fx.line || !fx.st || !fresh(fx)) return;

    clearTimeout(djTimer);

    // fresh(fx) only fires once per station-change, so a dropped say() here
    // used to mean that keypress's DJ line was lost for good. Two defenses:
    // (1) prio bumped to match toasts (2) instead of sitting below them (was
    // 1) — toasts fire constantly during normal driving (ammo, speed, pickup
    // messages), and the player explicitly asking for a station change is a
    // stronger signal than an ambient toast, so on a tie the DJ line should
    // win, not lose. (2) retry over most of the 5s display window in case a
    // toast's own request is mid-flight (started, not yet finished) at the
    // exact instant we try, which a same-priority request can't preempt.
    let tries = 0;
    const attempt = () => {
      if (d.hidden || w.G !== g || g.radioFx !== fx || !fx.line ||
          tuned() !== fx.st.id || dialogue() || quiet()) return;
      if (!say('DJ_' + fx.st.id, fx.line, {prio: 2, duck: 0.7}) && ++tries < 10) {
        djTimer = setTimeout(safe(attempt), 350);
      }
    };

    djTimer = setTimeout(safe(attempt), 450);
  }

  function barkVoice(L) {
    if (L.shirt === '#3a5fa8' && L.hat === '#1f2f5a') return 'BARK_C';

    if (L.beads || L.jacket ||
        L.pants === '#2b2b33' || L.pants === '#2a1a0e') {
      return 'BARK_M';
    }

    const s = '' + L.shirt + L.pants + L.hair + L.skin;
    let h = 0;

    for (let i = 0; i < s.length; i++) {
      h = (h * 31 + s.charCodeAt(i)) >>> 0;
    }

    return ((h >> 5) % 10) < 3 ? 'BARK_F' : 'BARK_M';
  }

  function barks(g, time) {
    // Suppressed during the busted/wasted resolve-and-respawn window (g.downing): an
    // unrelated pedestrian bark talking over the defeat sting/music was part of the
    // same bug family as the chase-music restart, and the player isn't meaningfully
    // "at" the old scene anymore for this to matter.
    if (g.state !== 'play' || !g.player || g.downing) return;

    const yaw = g.camYaw || 0;

    for (const b of g.bubbles || []) {
      // current/cooldown are checked before fresh(b) so a bubble silenced only
      // because something else is talking still gets re-examined on a later
      // tick instead of burning its one-shot "seen" permit for nothing.
      if (current || time - lastBark < 5000 || !b.e || !b.text || !fresh(b)) continue;

      const dx = b.e.x - g.player.x;
      const dy = b.e.y - g.player.y;
      const dist = Math.hypot(dx, dy);

      if (!(dist <= 260)) continue;

      const first = barkVoice(b.e.look || {});
      const who = [first, 'BARK_M', 'BARK_F', 'BARK_C'].find(s => lookup(s, b.text));

      if (who) {
        say(who, b.text, {
          prio: 0,
          vol: 0.8 * (1 - dist / 320),
          pan: clamp((-Math.sin(yaw) * dx + Math.cos(yaw) * dy) / 220, -1, 1)
        });
      }
    }
  }

  const wrapChoice = safe(function (ui) {
    if (!ui || typeof ui.choice !== 'function' || wrapped.has(ui.choice)) return;

    const original = ui.choice;

    ui.choice = function (title, text, opts, cb) {
      const args = Array.from(arguments);
      let done = false;

      if (typeof cb === 'function') {
        args[3] = function () {
          done = true;
          api.stop();
          return cb.apply(this, arguments);
        };
      }

      const result = original.apply(this, args);
      if (!done) api.say('ENC', text, {prio: 2});
      return result;
    };

    wrapped.add(ui.choice);
  });

  function preload(g) {
    const cur = g.M && g.M.cur;
    const def = cur ? cur.def : g.S && g.MISSIONS && g.MISSIONS[g.S.mi];
    const id = def && def.id;
    const tag = def && (cur ? 'running:' : 'next:') + id;

    if (tag === mission) return;
    mission = tag;

    const group = def && index.groups && index.groups[id];
    if (Array.isArray(group)) group.forEach(i => pack(i));
  }

  function tick() {
    const g = w.G;
    if (!g || d.hidden) return;

    // Watchdog: audio.js suspends the shared AudioContext on tab-hide and
    // resumes it on tab-show (see its onVisibility/visGen handling) — fragile
    // under rapid hide/show flicker (alt-tabbing), where overlapping
    // suspend()/resume() promises can settle out of order and leave the
    // context stuck suspended with nothing left to retry it. Since this
    // whole function already only runs while the tab is visible, nudge
    // resume() every tick as a cheap, safe backstop (a no-op once running)
    // instead of relying on that one event-driven resume to have stuck.
    resume();

    wrapChoice(g.UI);

    if (muted()) {
      clearTimeout(djTimer);
      finish(current, false);
      return;
    }

    if (!on || !tapped) return;

    preload(g);

    if (blocked()) {
      clearTimeout(djTimer);
      pause(true);
      return;
    }

    // Coming back from pause/title: pick a frozen dialogue line back up from where it left off.
    pause(false);

    // Flush a duck that got stuck because its owning clip finished underneath an
    // overlay (see finish()). Only once the screen is truly 'play' again, and only
    // once nothing is current, so an active request's own duck level - or another
    // overlay's - is never stomped.
    if (duckPending && !current && !dialogue() && g.state === 'play') {
      duckPending = false;
      duck(0);
    }

    if (quiet()) {
      clearTimeout(djTimer);
      if (current) finish(current, true);
      return;
    }
    if (dialogue()) return;

    const time = now();
    toasts(g, time);
    radio(g);
    barks(g, time);
    autoProgram(g);
  }

  // Settings.
  function settings() {
    let btn = d.getElementById('pVoice');

    if (!btn) {
      const sound = d.getElementById('pSound');
      if (!sound || !sound.parentNode) return;

      btn = d.createElement('button');
      btn.id = 'pVoice';
      btn.type = 'button';
      btn.className = 'btn alt';
      btn.onclick = () => api.setEnabled(!on);

      sound.parentNode.insertBefore(btn, sound.nextSibling);
    }

    btn.textContent = on ? 'Voices: on' : 'Voices: off';
  }

  function setEnabled(value) {
    on = !!value;

    try { w.localStorage.setItem('ng_voice', on ? '1' : '0'); } catch (_) {}

    if (on && touched && !tapped) unlock();

    if (!on) {
      // Prevent old downloads and decodes from repopulating the caches.
      generation++;
      mission = undefined;

      downloads.forEach(c => c.abort());
      downloads.clear();
      packs.clear();
      clips.clear();
      fetching.clear();
      decoding.clear();

      stop();

      if (audio) {
        try {
          audio.pause();
          audio.removeAttribute('src');
          audio.load();
        } catch (_) {}
      }
    }

    settings();
  }

  const api = w.VoiceSys = {
    scene: safe(scene),
    line: safe(line),
    say: safe(say),
    stop: safe(stop),
    /* Picks a DJ/station line from `pool`, preferring a recorded clip and excluding the
     * station's own recent plays (see stationHistory above) — exposed so core.js's
     * station-change handler can share the same repetition-prevention as the automatic
     * programming timer instead of a plain unweighted pick(). */
    pickLine: safe(pickLine),
    kick: safe(unlock),
    duration: safe(duration),
    /* true if this exact line has a recorded clip, so callers can prefer voiced lines (radio DJ picks) */
    has: (speaker, text) => { try { return !!lookup(speaker, text); } catch (_) { return false; } },
    enabled: () => on,
    pause: safe(pause),
    cancelRadio: safe(cancelRadio),
    busy: () => !!current || dialogue() || quiet(),
    reset: safe(seconds => {
      quietUntil = now() + (seconds || 0) * 1000;
      clearTimeout(djTimer);
      if (current) finish(current, true);
    }),
    /* true only while a dialogue line's clip is audibly playing (subtitles-off setting in ui.js) */
    speaking: () => !!(current && current.dialog && current.clip && current.started && !current._frozen && on && !muted()),
    setEnabled: safe(setEnabled),
    stats
  };

  // Keep gesture listeners available for Safari interruption recovery.
  ['pointerdown', 'touchend', 'keydown', 'click'].forEach(type => {
    d.addEventListener(type, safe(() => {
      touched = true;
      if (!tapped || !primed || !ctx || ctx.state !== 'running') unlock();
    }), true);
  });

  d.addEventListener('visibilitychange', safe(() => {
    if (!d.hidden && tapped && on) resume();
  }));

  if (d.readyState === 'loading') {
    d.addEventListener('DOMContentLoaded', safe(settings));
  } else {
    safe(settings)();
  }

  setInterval(safe(tick), 150);

})(window, document);
