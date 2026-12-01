/* Particle system + screen effects. Pooled, no allocation during play. */
var FX = (function () {
  var MAX = 1400;
  var p = [];
  for (var i = 0; i < MAX; i++) {
    p.push({ a: 0, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 1, h: 200, s: 90, l: 60, drag: .98, g: 0, kind: 0, rot: 0, vr: 0 });
  }
  var head = 0;
  function alloc() {
    for (var n = 0; n < MAX; n++) {
      var q = p[head]; head = (head + 1) % MAX;
      if (!q.a) return q;
    }
    return p[head];
  }

  var shake = 0, shakeT = 0, flash = 0, flashH = 200, slowmo = 1, chroma = 0;
  var ripples = [];

  function burst(x, y, n, opt) {
    opt = opt || {};
    var spd = opt.speed || 300, spread = opt.spread || U.TAU, base = opt.dir || 0;
    for (var i = 0; i < n; i++) {
      var q = alloc();
      var a = base + (Math.random() - .5) * spread;
      var s = spd * (.35 + Math.random() * .95);
      q.a = 1; q.x = x + (opt.jitter ? U.rand(-opt.jitter, opt.jitter) : 0);
      q.y = y + (opt.jitter ? U.rand(-opt.jitter, opt.jitter) : 0);
      q.vx = Math.cos(a) * s; q.vy = Math.sin(a) * s;
      q.max = q.life = (opt.life || .55) * U.rand(.6, 1.35);
      q.size = (opt.size || 3) * U.rand(.55, 1.5);
      q.h = (opt.h || 190) + U.rand(-(opt.hv || 18), (opt.hv || 18));
      q.s = opt.sat === undefined ? 95 : opt.sat;
      q.l = opt.lum === undefined ? 62 : opt.lum;
      q.drag = opt.drag || .965; q.g = opt.g || 0; q.kind = opt.kind || 0;
      q.rot = Math.random() * U.TAU; q.vr = U.rand(-7, 7);
    }
  }
  function trail(x, y, vx, vy, h, size) {
    var q = alloc();
    q.a = 1; q.x = x; q.y = y; q.vx = vx * .12 + U.rand(-14, 14); q.vy = vy * .12 + U.rand(-14, 14);
    q.max = q.life = U.rand(.22, .46); q.size = size || 3.2; q.h = h + U.rand(-14, 14);
    q.s = 95; q.l = 66; q.drag = .93; q.g = 0; q.kind = 0;
  }
  function spark(x, y, h) {
    var q = alloc();
    q.a = 1; q.x = x; q.y = y; q.vx = U.rand(-40, 40); q.vy = U.rand(-70, -10);
    q.max = q.life = U.rand(.5, 1.1); q.size = U.rand(1, 2.4); q.h = h; q.s = 90; q.l = 72;
    q.drag = .99; q.g = 0; q.kind = 1;
  }
  function ripple(x, y, r, h, w) {
    ripples.push({ x: x, y: y, r: 8, max: r, life: 1, h: h, w: w || 3 });
  }

  function update(dt) {
    for (var i = 0; i < MAX; i++) {
      var q = p[i]; if (!q.a) continue;
      q.life -= dt;
      if (q.life <= 0) { q.a = 0; continue; }
      q.x += q.vx * dt; q.y += q.vy * dt;
      q.vy += q.g * dt;
      var d = Math.pow(q.drag, dt * 60);
      q.vx *= d; q.vy *= d;
      q.rot += q.vr * dt;
    }
    for (var j = ripples.length - 1; j >= 0; j--) {
      var r = ripples[j];
      r.life -= dt * 1.9;
      r.r = U.lerp(r.r, r.max, 1 - Math.pow(.001, dt));
      if (r.life <= 0) ripples.splice(j, 1);
    }
    if (shake > 0) { shake = Math.max(0, shake - dt * (2.6 + shake * 3)); }
    if (flash > 0) flash = Math.max(0, flash - dt * 3.4);
    if (chroma > 0) chroma = Math.max(0, chroma - dt * 2.6);
    shakeT += dt;
  }

  function reset() {
    for (var i = 0; i < MAX; i++) p[i].a = 0;
    ripples.length = 0; shake = 0; flash = 0; chroma = 0;
  }

  return {
    p: p, MAX: MAX, ripples: ripples,
    burst: burst, trail: trail, spark: spark, ripple: ripple,
    update: update, reset: reset,
    shakeAdd: function (v) { shake = Math.min(1.6, shake + v); },
    shakeVal: function () { return shake; },
    shakeTime: function () { return shakeT; },
    flashAdd: function (v, h) { flash = Math.min(1, flash + v); flashH = h === undefined ? 200 : h; },
    flashVal: function () { return flash; },
    flashHue: function () { return flashH; },
    chromaAdd: function (v) { chroma = Math.min(1, chroma + v); },
    chromaVal: function () { return chroma; }
  };
})();
