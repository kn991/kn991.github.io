/* VOIDLINE - core utilities */
var U = (function () {
  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  // frame-rate independent smoothing
  function damp(a, b, lambda, dt) { return lerp(a, b, 1 - Math.exp(-lambda * dt)); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randInt(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
  function chance(p) { return Math.random() < p; }
  function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
  function angLerp(a, b, t) {
    var d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
    return a + d * t;
  }
  // deterministic hash noise, used for background field
  function hash(n) { var s = Math.sin(n) * 43758.5453; return s - Math.floor(s); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function noise1(x) {
    var i = Math.floor(x), f = x - i;
    return lerp(hash(i), hash(i + 1), smooth(f));
  }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function outCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function outBack(t) { var c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  function fmt(n) { return n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : '' + n; }
  // hsl -> css, cached-ish
  function hsl(h, s, l, a) { return 'hsla(' + h + ',' + s + '%,' + l + '%,' + (a === undefined ? 1 : a) + ')'; }
  function now() { return performance.now(); }
  return {
    TAU: TAU, clamp: clamp, lerp: lerp, damp: damp, rand: rand, randInt: randInt,
    pick: pick, chance: chance, dist2: dist2, angLerp: angLerp, noise1: noise1,
    ease: ease, outCubic: outCubic, outBack: outBack, fmt: fmt, hsl: hsl, now: now
  };
})();
