/* Fully procedural audio: no asset files, everything synthesised at runtime. */
var Audio2 = (function () {
  var ctx = null, master, musBus, sfxBus, comp, ready = false, unlocked = false;
  var musicOn = true, sfxOn = true;

  function init() {
    if (ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 22; comp.ratio.value = 5;
    comp.attack.value = .004; comp.release.value = .22;
    master = ctx.createGain(); master.gain.value = .85;
    musBus = ctx.createGain(); musBus.gain.value = .32;
    sfxBus = ctx.createGain(); sfxBus.gain.value = .62;
    // gentle stereo width + air on the music bus
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 42;
    musBus.connect(hp); hp.connect(comp);
    sfxBus.connect(comp);
    comp.connect(master); master.connect(ctx.destination);
    buildReverb();
    ready = true;
  }

  var conv, revGain;
  function buildReverb() {
    var len = Math.floor(ctx.sampleRate * 1.9), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var ch = buf.getChannelData(c);
      for (var i = 0; i < len; i++) {
        var t = i / len;
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.1) * (i < 380 ? i / 380 : 1);
      }
    }
    conv = ctx.createConvolver(); conv.buffer = buf;
    revGain = ctx.createGain(); revGain.gain.value = .5;
    conv.connect(revGain); revGain.connect(comp);
  }

  function unlock() {
    init();
    if (!ctx) return;
    if (ctx.state !== 'running') ctx.resume();
    if (!unlocked) {
      unlocked = true;
      var o = ctx.createOscillator(), g = ctx.createGain();
      g.gain.value = .0001; o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + .02);
    }
  }

  /* ---------------- SFX ---------------- */
  function env(g, t, a, d, peak) {
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(.0001, t + a + d);
  }
  function tone(o) {
    if (!ready || !sfxOn) return;
    var t = ctx.currentTime + (o.delay || 0);
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.slide || o.d));
    var out = g;
    if (o.filter) {
      var bf = ctx.createBiquadFilter(); bf.type = o.filter; bf.frequency.value = o.cut || 1400;
      bf.Q.value = o.q || 1; g.connect(bf); out = bf;
    }
    env(g, t, o.a || .004, o.d, (o.v || .3));
    osc.connect(g);
    out.connect(sfxBus);
    if (o.rev && conv) { var rg = ctx.createGain(); rg.gain.value = o.rev; out.connect(rg); rg.connect(conv); }
    osc.start(t); osc.stop(t + (o.a || .004) + o.d + .04);
  }
  function noise(dur, cut, vol, type, sweepTo) {
    if (!ready || !sfxOn) return;
    var t = ctx.currentTime, n = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, n, ctx.sampleRate), ch = buf.getChannelData(0);
    for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = type || 'lowpass';
    f.frequency.setValueAtTime(cut, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    f.Q.value = 1.2;
    var g = ctx.createGain(); env(g, t, .006, dur, vol);
    src.connect(f); f.connect(g); g.connect(sfxBus);
    if (conv) { var rg = ctx.createGain(); rg.gain.value = .25; g.connect(rg); rg.connect(conv); }
    src.start(t);
  }

  // pitch ladder makes consecutive grabs feel musical (combo -> rising scale)
  var LADDER = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
  function grab(combo) {
    var st = LADDER[Math.min(combo, LADDER.length - 1)];
    var f = 330 * Math.pow(2, st / 12);
    tone({ f: f, f2: f * 1.5, type: 'triangle', d: .16, v: .26, slide: .05, rev: .28 });
    tone({ f: f * 2, type: 'sine', d: .09, v: .1, delay: .012 });
  }
  var A = {
    unlock: unlock, init: init,
    grab: grab,
    perfect: function (combo) {
      grab(combo);
      var f = 1200;
      tone({ f: f, f2: f * 2.4, type: 'sine', d: .22, v: .18, slide: .16, rev: .5 });
    },
    launch: function () { noise(.16, 2600, .11, 'bandpass', 700); },
    coin: function (n) {
      var f = 880 * Math.pow(2, Math.min(n || 0, 12) / 24);
      tone({ f: f, type: 'square', d: .05, v: .1 });
      tone({ f: f * 1.5, type: 'square', d: .1, v: .09, delay: .045, rev: .3 });
    },
    die: function () {
      noise(.7, 1800, .34, 'lowpass', 90);
      tone({ f: 180, f2: 32, type: 'sawtooth', d: .8, v: .28, slide: .7, filter: 'lowpass', cut: 900 });
    },
    overdrive: function () {
      tone({ f: 160, f2: 900, type: 'sawtooth', d: .5, v: .22, slide: .45, filter: 'lowpass', cut: 2400, rev: .6 });
      tone({ f: 320, f2: 1800, type: 'square', d: .45, v: .12, slide: .4 });
      noise(.5, 400, .16, 'highpass', 5000);
    },
    odEnd: function () { tone({ f: 700, f2: 220, type: 'sine', d: .35, v: .16, slide: .3 }); },
    biome: function () {
      [0, 4, 7, 11, 14].forEach(function (s, i) {
        tone({ f: 220 * Math.pow(2, s / 12), type: 'triangle', d: .9, v: .1, delay: i * .07, rev: .7 });
      });
    },
    ui: function () { tone({ f: 620, type: 'square', d: .04, v: .08 }); },
    buy: function () {
      [0, 5, 9, 12].forEach(function (s, i) {
        tone({ f: 440 * Math.pow(2, s / 12), type: 'triangle', d: .3, v: .13, delay: i * .06, rev: .4 });
      });
    },
    warn: function () { tone({ f: 140, type: 'sawtooth', d: .18, v: .13, filter: 'lowpass', cut: 700 }); },
    near: function () { tone({ f: 1800, type: 'sine', d: .05, v: .05 }); }
  };

  /* ---------------- generative music ---------------- */
  // Scales per mood. Sequencer schedules ~16th notes with a lookahead window.
  var SCALES = [
    [0, 2, 3, 5, 7, 8, 10],   // aeolian
    [0, 2, 3, 5, 7, 9, 10],   // dorian
    [0, 1, 3, 5, 7, 8, 10],   // phrygian
    [0, 3, 5, 6, 7, 10],      // blues-ish
    [0, 2, 4, 7, 9]           // pentatonic major
  ];
  var mus = {
    on: false, bpm: 96, step: 0, next: 0, root: 45, scale: 0,
    timer: 0, intensity: 0, targetInt: 0, chord: 0
  };
  var CHORDS = [0, 5, 3, 7];

  function nfreq(semi) { return 440 * Math.pow(2, (semi - 69) / 12); }
  function degree(scale, deg) {
    var s = SCALES[scale], oct = Math.floor(deg / s.length);
    return s[((deg % s.length) + s.length) % s.length] + oct * 12;
  }

  function voice(freq, t, dur, type, vol, cut, rev) {
    var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .35), t + dur);
    f.Q.value = 3;
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + .012);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(musBus);
    if (rev && conv) { var rg = ctx.createGain(); rg.gain.value = rev; g.connect(rg); rg.connect(conv); }
    o.start(t); o.stop(t + dur + .05);
  }
  function hat(t, vol) {
    var n = Math.floor(ctx.sampleRate * .05), b = ctx.createBuffer(1, n, ctx.sampleRate), c = b.getChannelData(0);
    for (var i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
    var s = ctx.createBufferSource(); s.buffer = b;
    var f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7200;
    var g = ctx.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(musBus); s.start(t);
  }
  function kick(t, vol) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(42, t + .12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .3);
    o.connect(g); g.connect(musBus); o.start(t); o.stop(t + .34);
  }

  function scheduleStep(step, t) {
    var I = mus.intensity;                 // 0..1 drives arrangement density
    var bar = Math.floor(step / 16) % 4;
    if (step % 16 === 0) mus.chord = CHORDS[bar];
    var ch = mus.chord;

    // bass on 1 and 3(+syncopation when intense)
    if (step % 8 === 0 || (I > .45 && step % 8 === 6)) {
      voice(nfreq(mus.root + ch - 12), t, .34, 'sawtooth', .16 + I * .07, 320 + I * 500, 0);
    }
    // kick pattern
    if (step % 8 === 0) kick(t, .34);
    else if (I > .3 && step % 16 === 11) kick(t, .2);
    // hats
    if (I > .18 && step % 4 === 2) hat(t, .1 + I * .1);
    if (I > .62 && step % 2 === 1) hat(t, .045);

    // arpeggio: the main hook, density scales with intensity
    var arpOn = (I > .1) && (step % 2 === 0 || (I > .55 && step % 1 === 0));
    if (arpOn) {
      var pat = [0, 2, 4, 6, 4, 2, 7, 4];
      var deg = pat[(step / 1 | 0) % pat.length] + (bar === 3 ? 1 : 0);
      var semi = mus.root + 12 + ch + degree(mus.scale, deg);
      voice(nfreq(semi), t, .22, 'triangle', .085 + I * .05, 2600, .34);
      if (I > .7 && step % 8 === 4) voice(nfreq(semi + 12), t, .16, 'square', .03, 3400, .4);
    }
    // pad every 2 bars
    if (step % 32 === 0) {
      [0, 2, 4].forEach(function (d, i) {
        var s = mus.root + ch + degree(mus.scale, d);
        voice(nfreq(s), t, 2.6, 'sine', .05, 900, .8);
        voice(nfreq(s + 12), t + .01, 2.4, 'triangle', .022, 1200, .7);
      });
    }
  }

  function tick() {
    if (!ready || !mus.on) return;
    mus.intensity = mus.intensity + (mus.targetInt - mus.intensity) * .06;
    var spb = 60 / mus.bpm / 4; // 16th
    var horizon = ctx.currentTime + .18;
    while (mus.next < horizon) {
      if (mus.next < ctx.currentTime) mus.next = ctx.currentTime + .02;
      scheduleStep(mus.step, mus.next);
      mus.step++; mus.next += spb;
    }
  }

  A.music = {
    start: function (bpm, root, scale) {
      init(); if (!ready) return;
      mus.bpm = bpm || 96; mus.root = root || 45; mus.scale = scale || 0;
      mus.step = 0; mus.next = ctx.currentTime + .06; mus.on = true;
      mus.intensity = 0;
      if (!mus.timer) mus.timer = setInterval(tick, 45);
      musBus.gain.cancelScheduledValues(ctx.currentTime);
      musBus.gain.setValueAtTime(musBus.gain.value, ctx.currentTime);
      musBus.gain.linearRampToValueAtTime(musicOn ? .32 : 0, ctx.currentTime + 1.2);
    },
    stop: function (fade) {
      if (!ready) return;
      musBus.gain.cancelScheduledValues(ctx.currentTime);
      musBus.gain.setValueAtTime(musBus.gain.value, ctx.currentTime);
      musBus.gain.linearRampToValueAtTime(0, ctx.currentTime + (fade === undefined ? .5 : fade));
      setTimeout(function () { mus.on = false; }, (fade === undefined ? .5 : fade) * 1000);
    },
    set: function (bpm, root, scale) {
      if (!ready) return;
      mus.bpm = bpm; mus.root = root;
      if (scale !== undefined) mus.scale = scale;
    },
    intensity: function (v) { mus.targetInt = U.clamp(v, 0, 1); },
    duck: function (amt, time) {
      if (!ready || !musicOn) return;
      var t = ctx.currentTime;
      musBus.gain.cancelScheduledValues(t);
      musBus.gain.setValueAtTime(musBus.gain.value, t);
      musBus.gain.linearRampToValueAtTime(.32 * amt, t + .05);
      musBus.gain.linearRampToValueAtTime(.32, t + (time || .6));
    },
    beat: function () { return mus.step; }
  };
  A.setMusic = function (on) {
    musicOn = !!on; if (!ready) return;
    var t = ctx.currentTime;
    musBus.gain.cancelScheduledValues(t);
    musBus.gain.setValueAtTime(musBus.gain.value, t);
    musBus.gain.linearRampToValueAtTime(on ? .32 : 0, t + .25);
  };
  A.setSfx = function (on) { sfxOn = !!on; };
  A.suspend = function () { if (ctx && ctx.state === 'running') ctx.suspend(); };
  A.resume = function () { if (ctx && ctx.state !== 'running') ctx.resume(); };
  return A;
})();
