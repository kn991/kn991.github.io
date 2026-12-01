/* Game state machine, scoring, combo, overdrive, collisions, camera. */
var Game = (function () {
  var st = {
    mode: 'menu',           // menu | play | pause | dead
    t: 0, runT: 0,
    score: 0, displayScore: 0, combo: 0, bestCombo: 0, mult: 1,
    nodesHit: 0, orbsGot: 0, perfects: 0, coinsRun: 0,
    od: 0, odActive: 0, odT: 0,
    camY: 0, camTarget: 0, camX: 0,
    timeScale: 1, hitStop: 0,
    biome: BIOMES[0], biomeIdx: 0, biomeFlash: 0,
    revived: 0, canRevive: 1,
    maxY: 0, deathCause: '',
    firstRun: 0, tutorial: 0, tutStep: 0,
    pendingDeath: 0,
    nearCd: 0, toastCd: 0, missionCoins: 0, odReadyNotified: 0
  };

  var cb = {};   // event hooks assigned by main/ui

  function emit(n, a, b) { if (cb[n]) cb[n](a, b); }

  function start() {
    var W = Gfx.W, H = Gfx.H;
    World.setSize(W, H);
    var n0 = World.reset(W, H);
    Player.reset(n0);
    FX.reset();
    st.mode = 'play'; st.t = 0; st.runT = 0;
    st.score = 0; st.displayScore = 0; st.combo = 0; st.bestCombo = 0; st.mult = 1;
    st.nodesHit = 0; st.orbsGot = 0; st.perfects = 0; st.coinsRun = 0;
    st.od = 0; st.odActive = 0; st.odT = 0;
    st.camY = Player.p.y - H * CFG.CAM_ANCHOR; st.camTarget = st.camY; st.camX = 0;
    st.timeScale = 1; st.hitStop = 0;
    st.biomeIdx = 0; st.biome = BIOMES[0]; st.biomeFlash = 0;
    st.revived = 0; st.canRevive = 1; st.maxY = Player.p.y; st.deathCause = '';
    st.maxNodeIdx = 0;   // the start node counts as already cleared
    st.pendingDeath = 0; st.doubled = 0; st.newBest = 0;
    st.nearCd = 0; st.toastCd = 0; st.missionCoins = 0; st.odReadyNotified = 0;
    st.paid = { bonus: 0, coins: 0, score: 0, nodes: 0, orbs: 0, perfects: 0 };
    st.tutorial = Save.d.seenTut ? 0 : 1; st.tutStep = 0;
    Player.p.hue = Skins.current().hue;

    // Announce where the player is: the start node pulses, rings expand from it,
    // and sparks spiral out with the player.
    var sn = Player.p.node;
    if (sn) {
      sn.pulse = 1;
      FX.ripple(sn.x, sn.y, 130 * World.S, Player.p.hue, 2.5);
      FX.burst(sn.x, sn.y, 24, { speed: 210, h: Player.p.hue, hv: 26, size: 3.2, life: .7, drag: .93 });
    }
    FX.flashAdd(.22, Player.p.hue);

    Audio2.music.start(st.biome.bpm, st.biome.root, st.biome.scale);
    Audio2.music.intensity(.15);
    emit('start');
  }

  function reviveNow() {
    if (st.mode !== 'dead' || !st.canRevive) return;
    // clear space around the player and push the void back
    var P = Player.p;
    st.mode = 'play';
    st.revived = 1; st.canRevive = 0;
    st.combo = 0; st.mult = 1;
    World.voidY = P.y + Gfx.H * .85;
    // remove nearby hazards
    var hz = World.hazards;
    for (var i = hz.length - 1; i >= 0; i--) {
      if (Math.abs(hz[i].y - P.y) < Gfx.H * .8) hz.splice(i, 1);
    }
    // find a safe node to attach to
    var best = null, bd = 1e9;
    for (var j = 0; j < World.nodes.length; j++) {
      var n = World.nodes[j];
      if (!n.alive || n.type === 'spike') continue;
      var d = Math.abs(n.y - P.y) + Math.abs(n.x - P.x) * .4;
      if (n.y < P.y + 120 * World.S && d < bd) { bd = d; best = n; }
    }
    if (!best) { best = World.nodes[World.nodes.length - 1]; }
    if (best) {
      Player.p.node = best; Player.p.state = 'orbit';
      Player.p.r = Player.p.rTarget = 62 * World.S;
      Player.p.a = -Math.PI / 2; Player.p.dir = 1;
      Player.syncPos();
    }
    Player.p.alive = true;
    st.od = CFG.OD_MAX; // gift: full overdrive
    FX.flashAdd(.8, 190); FX.shakeAdd(.5);
    FX.burst(P.x, P.y, 46, { speed: 420, h: 190, size: 4, life: .8 });
    Audio2.overdrive();
    Audio2.music.start(st.biome.bpm, st.biome.root, st.biome.scale);
    emit('revive');
  }

  function die(cause) {
    if (st.mode !== 'play' && !(cause === 'quit' && st.mode === 'pause')) return;
    st.deathCause = cause;
    st.mode = 'dead';
    Player.p.alive = false;
    var P = Player.p;
    if (cause === 'quit') {
      FX.burst(P.x, P.y, 24, { speed: 240, h: P.hue, hv: 30, size: 3.2, life: .65, drag: .95 });
      Audio2.music.stop(.22);
    } else {
      FX.burst(P.x, P.y, 90, { speed: 560, h: P.hue, hv: 50, size: 5, life: 1.15, drag: .955 });
      FX.burst(P.x, P.y, 40, { speed: 260, h: 0, sat: 0, lum: 100, size: 3, life: .7 });
      FX.ripple(P.x, P.y, 340 * World.S, P.hue, 5);
      FX.shakeAdd(1.15); FX.flashAdd(.85, 0); FX.chromaAdd(1);
      Audio2.die(); Haptics.die(); Audio2.music.stop(.35);
    }

    // payout
    var bonus = Math.floor(st.score / CFG.COIN_SCORE_DIV);
    st.coinsRun += bonus - st.paid.bonus;
    var d = Save.d;
    var earned = {
      runs: st.revived ? 0 : 1,
      nodes: st.nodesHit - st.paid.nodes,
      orbs: st.orbsGot - st.paid.orbs,
      perfects: st.perfects - st.paid.perfects
    };
    d.runs += earned.runs; d.deaths++;
    d.lifetimeRuns += earned.runs;
    d.totalScore += st.score - st.paid.score;
    d.totalNodes += earned.nodes;
    d.perfects += earned.perfects;
    if (st.score > d.best) { d.best = st.score; st.newBest = 1; } else st.newBest = 0;
    if (st.bestCombo > d.bestCombo) d.bestCombo = st.bestCombo;
    if (st.biomeIdx > d.maxBiome) d.maxBiome = st.biomeIdx;
    d.coins += st.coinsRun - st.paid.coins;
    st.paid = { bonus: bonus, coins: st.coinsRun, score: st.score, nodes: st.nodesHit,
      orbs: st.orbsGot, perfects: st.perfects };
    st.missionCoins = Missions.report(st, earned);
    Save.save();
    emit('death');
  }

  function addScore(v) {
    st.score += Math.round(v);
  }

  function onGrab(info) {
    var P = Player.p, n = info.node;
    var idx = n.idx || 0;
    // Only forward progress scores. Re-grabbing a node you already cleared is a
    // legitimate recovery move, but it must not farm combo.
    if (idx <= st.maxNodeIdx) {
      FX.burst(P.x, P.y, 5, { speed: 130, h: n.hue, size: 2.2, life: .3 });
      FX.ripple(n.x, n.y, n.r * 3, n.hue, 1.5);
      n.pulse = .6;
      Audio2.grab(0);
      if (n.type === 'decay' && n.decay < 0) n.decay = 0;
      return;
    }
    st.maxNodeIdx = idx;
    st.nodesHit++;
    st.combo++;
    if (st.combo > st.bestCombo) st.bestCombo = st.combo;
    st.mult = Math.min(CFG.COMBO_MAX_MULT, 1 + Math.floor(st.combo / CFG.COMBO_STEP));
    var gain = CFG.SCORE_PER_NODE * st.mult * (st.odActive ? 2 : 1);
    if (info.perfect) {
      st.perfects++;
      gain += CFG.PERFECT_BONUS * st.mult;
      if (!st.odActive) st.od = Math.min(CFG.OD_MAX, st.od + CFG.OD_PER_PERFECT);
      if (st.od >= CFG.OD_MAX) st.odReadyNotified = 1;
      World.voidY += CFG.PERFECT_VOID_PUSH * World.S;   // precision buys breathing room
      FX.ripple(n.x, n.y, n.captureR * 1.15, 48, 3);
      FX.burst(P.x, P.y, 16, { speed: 240, h: 48, size: 3.4, life: .55 });
      Audio2.perfect(st.combo); Haptics.perfect();
      st.toastCd = .5;
      emit('toast', 'PERFECT', 48);
    } else {
      Audio2.grab(st.combo); Haptics.grab();
    }
    addScore(gain);
    FX.burst(P.x, P.y, info.perfect ? 14 : 9, { speed: 190, h: n.hue, size: 2.8, life: .42 });
    FX.ripple(n.x, n.y, n.r * 4.2, n.hue, 2);
    FX.shakeAdd(info.perfect ? .17 : .08);
    if (st.combo > 0 && st.combo % 10 === 0) {
      emit('toast', 'x' + st.mult + ' COMBO', 190); Haptics.milestone();
      FX.flashAdd(.16, n.hue);
      FX.burst(P.x, P.y, 26, { speed: 320, h: n.hue, size: 3.6, life: .7 });
    }
    // biome transition follows the player, not the generator
    var bi = n.bi || 0;
    if (bi !== st.biomeIdx) {
      st.biomeIdx = bi;
      st.biome = BIOMES[bi % BIOMES.length];
      st.biomeFlash = 1;
      Audio2.biome();
      Audio2.music.set(st.biome.bpm, st.biome.root, st.biome.scale);
      FX.flashAdd(.34, st.biome.h);
      emit('biome', st.biome);
    }
    Audio2.music.intensity(U.clamp(.12 + st.combo / 40 + World.diff * .4, 0, 1));
  }

  function collide(dt) {
    var P = Player.p, pr = CFG.PLAYER_R * World.S;
    if (!P.alive) return;

    // void
    if (P.y > World.voidY) { die('void'); return; }

    // orbs
    var orbs = World.orbs, magnet = st.odActive ? 130 * World.S : 30 * World.S;
    for (var i = 0; i < orbs.length; i++) {
      var o = orbs[i]; if (o.taken) continue;
      var dx = o.x - P.x, dy = o.y - P.y, d2 = dx * dx + dy * dy;
      var rr = o.r + pr + magnet;
      if (d2 < rr * rr) {
        if (st.odActive && d2 > (o.r + pr) * (o.r + pr)) {
          // magnet pull
          var d = Math.sqrt(d2) || 1;
          o.x -= dx / d * 640 * World.S * dt; o.y -= dy / d * 640 * World.S * dt;
          continue;
        }
        if (d2 < (o.r + pr + 6 * World.S) * (o.r + pr + 6 * World.S)) {
          o.taken = 1; st.orbsGot++;
          st.coinsRun += CFG.COIN_PER_ORB;
          addScore(CFG.SCORE_PER_ORB * st.mult * (st.odActive ? 2 : 1));
          if (!st.odActive) {
            st.od = Math.min(CFG.OD_MAX, st.od + CFG.OD_PER_ORB);
            if (st.od >= CFG.OD_MAX && !st.odReadyNotified) {
              st.odReadyNotified = 1;
              if (st.toastCd <= 0) { st.toastCd = .65; emit('toast', 'OVERDRIVE READY', 285); }
            }
          }
          FX.burst(o.x, o.y, 10, { speed: 170, h: 48, size: 2.6, life: .4, lum: 70 });
          Audio2.coin(st.orbsGot % 13); Haptics.coin();
        }
      }
    }
    // shards
    var sh = World.shards;
    for (var s = 0; s < sh.length; s++) {
      var q = sh[s]; if (q.taken) continue;
      if (U.dist2(q.x, q.y, P.x, P.y) < Math.pow(q.r + pr + 16 * World.S, 2)) {
        q.taken = 1; st.coinsRun += 25;
        addScore(120 * st.mult);
        FX.burst(q.x, q.y, 40, { speed: 380, h: 48, hv: 30, size: 4, life: .9 });
        FX.ripple(q.x, q.y, 220 * World.S, 48, 4);
        FX.flashAdd(.3, 48); FX.shakeAdd(.35);
        Audio2.buy();
        emit('toast', '+25', 48);
      }
    }

    if (st.odActive) return;   // invulnerable during overdrive

    // node spikes
    var ns = World.nodes;
    for (var j = 0; j < ns.length; j++) {
      var n = ns[j];
      if (!n.alive || n.type !== 'spike') continue;
      if (Math.abs(n.y - P.y) > 140 * World.S) continue;
      var ddx = P.x - n.x, ddy = P.y - n.y;
      var d = Math.sqrt(ddx * ddx + ddy * ddy);
      if (d < n.spikeIn - 2 * World.S || d > n.spikeOut + 2 * World.S) continue;
      var ang = Math.atan2(ddy, ddx);
      for (var k = 0; k < n.spikeN; k++) {
        var sa = n.spikeRot + k / n.spikeN * U.TAU;
        var diff = Math.abs(((ang - sa + Math.PI) % U.TAU + U.TAU) % U.TAU - Math.PI);
        var halfW = Math.atan2(5.5 * World.S + pr, Math.max(12, d));
        if (diff < halfW) { die('spike'); return; }
      }
    }

    // free hazards + close call reward
    var hz = World.hazards;
    var nearCandidate = null;
    for (var m = 0; m < hz.length; m++) {
      var h = hz[m];
      if (h.kind === 'beam') {
        if (!h.active) continue;
        var bd = Math.abs(P.y - h.y);
        if (bd < h.r + pr) { die('beam'); return; }
        if (!h._neared && P.state === 'fly' && bd < h.r + pr + 20 * World.S) nearCandidate = h;
      } else {
        if (Math.abs(h.y - P.y) > 120 * World.S) continue;
        var hd2 = U.dist2(h.x, h.y, P.x, P.y);
        if (hd2 < Math.pow(h.r + pr * .85, 2)) { die(h.kind); return; }
        if (!h._neared && P.state === 'fly' && hd2 < Math.pow(h.r + pr + 18 * World.S, 2)) nearCandidate = h;
      }
    }
    if (nearCandidate && st.nearCd <= 0) {
      nearCandidate._neared = 1;
      st.nearCd = .65;
      addScore(15 * st.mult);
      FX.burst(P.x, P.y, 8, { speed: 150, h: 48, size: 2.2, life: .35 });
      Audio2.near();
      if (st.toastCd <= 0) { st.toastCd = .55; emit('toast', 'CLOSE CALL', 48); }
    }
  }

  function activateOD() {
    if (st.mode !== 'play' || st.od < CFG.OD_MAX || st.odActive) return;
    st.odActive = 1; st.odT = CFG.OD_DURATION; st.od = 0;
    FX.flashAdd(.55, 285); FX.shakeAdd(.6); FX.chromaAdd(.7);
    FX.burst(Player.p.x, Player.p.y, 60, { speed: 480, h: 285, hv: 60, size: 4.5, life: 1 });
    FX.ripple(Player.p.x, Player.p.y, 420 * World.S, 285, 6);
    Audio2.overdrive(); Haptics.overdrive(); Audio2.music.duck(.5, 1.1);
    emit('toast', 'OVERDRIVE', 285);
    emit('od', 1);
  }

  function tap() {
    if (st.mode !== 'play') return;
    if (st.tutorial && st.tutStep === 0) { st.tutStep = 1; }
    var P = Player.p;
    if (P.state === 'orbit') {
      var boost = P.node && P.node.type === 'boost' ? 1.18 : 1;
      var info = Player.launch(boost);
      if (info) {
        Audio2.launch();
        var ang = Math.atan2(info.vy, info.vx);
        FX.burst(info.x, info.y, 12, { speed: 210, dir: ang + Math.PI, spread: 1.1, h: P.hue, size: 3, life: .4 });
        FX.shakeAdd(.05);
      }
    }
  }

  function update(rawDt) {
    st.t += rawDt;
    if (st.mode !== 'play') {
      FX.update(rawDt);
      if (st.mode === 'dead') { st.camY = U.damp(st.camY, st.camTarget, 3, rawDt); }
      st.displayScore = U.damp(st.displayScore, st.score, 12, rawDt);
      return;
    }

    // time scaling: hitstop + overdrive slow-mo
    var ts = 1;
    if (st.hitStop > 0) { st.hitStop -= rawDt; ts = .06; }
    if (st.odActive) ts *= CFG.OD_TIMESCALE;
    st.timeScale = U.damp(st.timeScale, ts, 16, rawDt);
    var dt = Math.min(rawDt * st.timeScale, .05);

    st.runT += dt;
    if (st.nearCd > 0) st.nearCd = Math.max(0, st.nearCd - rawDt);
    if (st.toastCd > 0) st.toastCd = Math.max(0, st.toastCd - rawDt);
    if (st.biomeFlash > 0) st.biomeFlash = Math.max(0, st.biomeFlash - rawDt * 1.2);

    if (st.odActive) {
      st.odT -= rawDt;
      if (st.odT <= 0) { st.odActive = 0; st.odReadyNotified = 0; Audio2.odEnd(); emit('od', 0); }
    }

    var P = Player.p;
    // speed creep keeps late runs escalating after the hazard ramp maxes out
    var creep = 1 + CFG.SPEED_CREEP * U.clamp(st.nodesHit / CFG.SPEED_CREEP_NODES, 0, 1);
    var baseSpeed = CFG.FLY_SPEED * World.S * creep;
    if (P.speed < baseSpeed) P.speed = U.damp(P.speed, baseSpeed, 2, dt);
    P.speed = Math.min(P.speed, CFG.FLY_SPEED_MAX * World.S * creep);
    Player.update(dt);

    if (P.state === 'fly') {
      var got = Player.tryCapture();
      if (got) { onGrab(got); }
      else if (P.flyT > CFG.MAX_FLIGHT) { /* void will get them */ }
      // flight trail
      var q = Gfx.quality;
      if (Math.random() < .9 * q) FX.trail(P.x, P.y, -P.vx, -P.vy, P.hue, 3.4 * World.S);
    } else if (P.state === 'orbit') {
      if (Math.random() < .5 * Gfx.quality) FX.trail(P.x, P.y, -P.vx * .2, 0, P.hue, 2.6 * World.S);
    }

    World.update(dt, st.camY, st.runT, P.y);
    collide(dt);
    FX.update(rawDt);

    // score from altitude
    if (P.y < st.maxY) {
      var climbed = st.maxY - P.y;
      st.maxY = P.y;
      addScore(climbed * 0.016 * st.mult * (st.odActive ? 2 : 1));
    }
    st.displayScore = U.damp(st.displayScore, st.score, 14, rawDt);

    // camera
    st.camTarget = P.y - Gfx.H * CFG.CAM_ANCHOR;
    st.camY = U.damp(st.camY, st.camTarget, CFG.CAM_LAMBDA, rawDt);

    // danger feedback: void close to player
    var dz = (World.voidY - P.y) / (Gfx.H * .55);
    if (dz < 1 && dz > 0) {
      var urgency = 1 - dz;
      if (Math.random() < urgency * .3) FX.shakeAdd(urgency * .02);
      Audio2.music.intensity(U.clamp(.35 + urgency * .65, 0, 1));
    }
    if (st.tutorial && st.nodesHit >= 3) { st.tutorial = 0; Save.d.seenTut = 1; Save.save(); }
  }

  return {
    st: st, on: function (n, f) { cb[n] = f; },
    start: start, tap: tap, update: update, die: die, revive: reviveNow,
    activateOD: activateOD,
    pause: function () { if (st.mode === 'play') { st.mode = 'pause'; Audio2.music.duck(.25, 3); } },
    resume: function () { if (st.mode === 'pause') { st.mode = 'play'; Audio2.music.duck(1, .4); } },
    toMenu: function () { st.mode = 'menu'; Audio2.music.stop(.4); }
  };
})();
