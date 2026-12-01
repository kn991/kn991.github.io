/* Procedural world: orbital nodes, energy orbs, hazards, and the rising Void.
   Everything is generated upward (decreasing y) and culled below the camera. */
var World = (function () {
  var W = 420, H = 800, S = 1;   // S = scale factor from reference width

  var nodes = [], orbs = [], hazards = [], shards = [];
  var count = 0;          // total nodes generated (drives difficulty + biome)
  var topY = 0;           // highest generated y
  var last = null;        // last generated node
  var voidY = 0, voidSpeed = 0, voidT = 0;
  var diff = 0;           // 0..1 difficulty ramp

  function setSize(w, h) { W = w; H = h; S = w / CFG.REF_W; }

  function mkNode(x, y, type, biome) {
    var r = U.rand(CFG.NODE_R_MIN, CFG.NODE_R_MAX) * S;
    var n = {
      x: x, y: y, r: r, type: type, alive: true, born: 0, visited: false,
      captureR: CFG.CAPTURE_R * S * (type === 'heavy' ? 1.15 : 1),
      hue: biome.h, phase: Math.random() * U.TAU, spin: U.rand(.5, 1.4) * (U.chance(.5) ? 1 : -1),
      bi: 0, idx: 0,
      // moving
      x0: x, amp: 0, freq: 0,
      // decay
      decay: -1, decayMax: 1.15,
      // spike
      spikeRot: Math.random() * U.TAU, spikeSpin: U.rand(1.0, 2.1) * (U.chance(.5) ? 1 : -1),
      spikeN: 3, spikeIn: 34 * S, spikeOut: 78 * S,
      // phantom
      vis: 1,
      pulse: 0
    };
    if (type === 'moving') {
      n.amp = U.rand(38, 78) * S * (.6 + diff * .7);
      n.freq = U.rand(.5, 1.0);
      n.x0 = x;
    }
    if (type === 'spike') {
      n.spikeN = U.randInt(2, 3 + (diff > .55 ? 1 : 0));
      n.spikeOut = U.rand(66, 88) * S;
      n.spikeSpin *= .8 + diff * .9;
    }
    if (type === 'phantom') n.vis = 0;
    if (type === 'boost') n.hue = biome.h2;
    if (type === 'decay') n.hue = 28;
    if (type === 'reverse') n.hue = 288;
    if (type === 'spike') n.hue = 350;
    if (type === 'phantom') n.hue = (biome.h + 40) % 360;
    if (type === 'moving') n.hue = (biome.h2 + 20) % 360;
    return n;
  }

  function mkOrb(x, y, big) {
    return { x: x, y: y, r: (big ? 12 : 8.5) * S, taken: 0, phase: Math.random() * U.TAU, big: !!big, pop: 0 };
  }

  function mkHazard(kind, y, biome) {
    var h = { kind: kind, y: y, y0: y, x: 0, r: 0, t: Math.random() * 10, dead: 0, warn: 0, active: 1 };
    if (kind === 'mine') {
      h.x = U.rand(W * .12, W * .88); h.r = U.rand(11, 16) * S;
      h.vx = U.rand(-42, 42) * S; h.vy = U.rand(-16, 16) * S;
    } else if (kind === 'saw') {
      h.x = U.chance(.5) ? -30 : W + 30; h.r = U.rand(20, 27) * S;
      h.vx = (h.x < 0 ? 1 : -1) * U.rand(78, 132) * S * (.75 + diff * .8);
    } else if (kind === 'beam') {
      h.period = U.rand(2.0, 2.9); h.duty = .34; h.r = 5 * S;
      h.side = U.chance(.5); h.len = W;
    }
    return h;
  }

  function reset(w, h) {
    setSize(w, h);
    nodes.length = 0; orbs.length = 0; hazards.length = 0; shards.length = 0;
    count = 0; diff = 0;
    var startY = h * 0.66;
    topY = startY;
    var start = mkNode(w * .5, startY, 'std', BIOMES[0]);
    start.born = 1; start.idx = 0; start.bi = 0;
    nodes.push(start);
    last = start;
    count = 1;                       // start node owns index 0
    voidY = startY + h * .95;
    voidSpeed = 0; voidT = 0;
    generate(startY - h * 1.6);
    return start;                    // the player must begin on THIS node
  }

  function pickType(biome) {
    var pool = biome.nodes;
    var t = U.pick(pool);
    // early game is forgiving
    if (count < 8) t = 'std';
    else if (count < 16 && (t === 'spike' || t === 'phantom')) t = 'std';
    return t;
  }

  function generate(untilY) {
    var guard = 0;
    while (topY > untilY && guard++ < 400) {
      var biome = biomeAt(count);
      diff = U.clamp(count / CFG.DIFF_NODES, 0, 1);

      var gap = U.lerp(CFG.GAP_MIN, CFG.GAP_MAX, Math.pow(Math.random(), .8)) * S;
      gap *= (.86 + diff * .30);
      var maxDx = U.lerp(88, 176, diff) * S;
      var dx = U.rand(-maxDx, maxDx);
      // bias away from walls
      var nx = last.x + dx;
      var margin = 46 * S;
      if (nx < margin) nx = margin + Math.abs(dx) * .5;
      if (nx > W - margin) nx = W - margin - Math.abs(dx) * .5;
      nx = U.clamp(nx, margin, W - margin);
      var ny = last.y - gap;

      var type = pickType(biome);
      var n = mkNode(nx, ny, type, biome);
      n.bi = biomeIndexAt(count); n.idx = count;
      // moving nodes must not swing into walls
      if (n.amp) n.amp = Math.min(n.amp, Math.min(nx - margin * .7, W - margin * .7 - nx));
      nodes.push(n);
      count++;

      // orbs along the arc between the two nodes
      if (U.chance(biome.orbRate + .1)) {
        var cnt = U.randInt(1, 3);
        var mx = (last.x + nx) * .5 + U.rand(-30, 30) * S;
        var my = (last.y + ny) * .5;
        var arcH = U.rand(16, 44) * S;
        for (var i = 0; i < cnt; i++) {
          var t = (i - (cnt - 1) / 2) / Math.max(1, cnt);
          orbs.push(mkOrb(
            mx + t * 62 * S,
            my - arcH * (1 - Math.abs(t * 2) * .55) + U.rand(-8, 8) * S
          ));
        }
      }
      // rare big shard = coin reward
      if (count > 20 && count % 37 === 0) {
        shards.push({ x: U.rand(W * .2, W * .8), y: ny - gap * .5, r: 15 * S, taken: 0, phase: 0, rot: 0 });
      }

      // free-floating hazards
      var hz = biome.haz * (.45 + diff * .85);
      if (count > 14 && Math.random() < hz * .55) {
        var mh = mkHazard('mine', ny - gap * .42, biome);
        // keep clear of neighboring node centers on spawn
        if (Math.hypot(mh.x - nx, mh.y - ny) < 64 * S) mh.x = nx < W * .5 ? W * .78 : W * .22;
        hazards.push(mh);
      }
      if (count > 46 && Math.random() < hz * .3) hazards.push(mkHazard('saw', ny - gap * .5, biome));
      if (count > 76 && Math.random() < hz * .22) hazards.push(mkHazard('beam', ny - gap * .6, biome));

      last = n; topY = ny;
    }
  }

  function update(dt, camY, gameT, playerY) {
    // node behaviours
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.born < 1) n.born = Math.min(1, n.born + dt * 3.4);
      n.phase += dt * n.spin;
      if (n.pulse > 0) n.pulse = Math.max(0, n.pulse - dt * 2.6);
      if (n.type === 'moving') n.x = n.x0 + Math.sin(gameT * n.freq * 2 + n.phase) * n.amp;
      if (n.type === 'spike') n.spikeRot += dt * n.spikeSpin;
      if (n.type === 'decay' && n.decay >= 0) {
        n.decay += dt;
        if (n.decay > n.decayMax) { n.alive = false; n.dying = 1; }
      }
      if (n.type === 'phantom') {
        var d = Math.abs(n.y - playerY);
        var target = d < 300 * S ? 1 : (d < 520 * S ? .28 : .06);
        n.vis = U.damp(n.vis, target, 6, dt);
      }
      if (n.dying) { n.dying -= dt * 2.2; if (n.dying <= 0) n.dying = 0; }
    }
    // orbs bob
    for (var j = 0; j < orbs.length; j++) {
      var o = orbs[j]; o.phase += dt * 2.4;
      if (o.taken) o.pop += dt * 4;
    }
    for (var k = 0; k < shards.length; k++) { shards[k].rot += dt * 1.6; shards[k].phase += dt * 3; }

    // hazards
    for (var m = 0; m < hazards.length; m++) {
      var h = hazards[m]; h.t += dt;
      if (h.kind === 'mine') {
        h.x += h.vx * dt; h.y += h.vy * dt;
        if (h.x < h.r + 8 * S || h.x > W - h.r - 8 * S) h.vx *= -1;
        h.x = U.clamp(h.x, h.r + 8 * S, W - h.r - 8 * S);
        if (h.y < h.y0 - 22 * S || h.y > h.y0 + 22 * S) h.vy *= -1;
        h.y = U.clamp(h.y, h.y0 - 22 * S, h.y0 + 22 * S);
      } else if (h.kind === 'saw') {
        h.x += h.vx * dt;
        if (h.x < -60 * S || h.x > W + 60 * S) h.vx *= -1;
      } else if (h.kind === 'beam') {
        var ph = (h.t % h.period) / h.period;
        h.active = ph > (1 - h.duty) ? 1 : 0;
        h.warn = ph > (1 - h.duty - .28) && !h.active ? (ph - (1 - h.duty - .28)) / .28 : 0;
      }
    }

    // void rises, accelerating, and catches up if the player runs far ahead
    voidT += dt;
    if (voidT > CFG.VOID_START_DELAY) {
      voidSpeed = Math.min(CFG.VOID_SPEED_MAX, CFG.VOID_SPEED0 + (voidT - CFG.VOID_START_DELAY) * CFG.VOID_ACCEL);
      var v = voidSpeed * S;
      var gapToPlayer = voidY - playerY;
      if (gapToPlayer > CFG.VOID_MAX_GAP * S) v += (gapToPlayer - CFG.VOID_MAX_GAP * S) * CFG.VOID_CATCHUP;
      voidY -= v * dt;
    }

    generate(camY - CFG.AHEAD * S);
    cull(camY);
  }

  function cull(camY) {
    var limit = camY + H + CFG.BEHIND * S;
    var vl = voidY + 220 * S;
    var lim = Math.min(limit, vl);
    while (nodes.length && nodes[0].y > lim) nodes.shift();
    while (orbs.length && orbs[0].y > lim) orbs.shift();
    while (shards.length && shards[0].y > lim) shards.shift();
    for (var i = hazards.length - 1; i >= 0; i--) if (hazards[i].y > lim) hazards.splice(i, 1);
  }

  function nodesNear(y, range) {
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.alive && Math.abs(n.y - y) < range) out.push(n);
    }
    return out;
  }

  return {
    get nodes() { return nodes; }, get orbs() { return orbs; },
    get hazards() { return hazards; }, get shards() { return shards; },
    get count() { return count; }, get diff() { return diff; },
    get voidY() { return voidY; }, get voidSpeed() { return voidSpeed; },
    set voidY(v) { voidY = v; },
    setSize: setSize, reset: reset, update: update, nodesNear: nodesNear,
    get W() { return W; }, get H() { return H; }, get S() { return S; }
  };
})();
