/* Canvas setup, DPR handling, cached glow sprites, adaptive quality. */
var Gfx = (function () {
  var cv, ctx, W = 0, H = 0, dpr = 1;
  var quality = 1;            // 1 = full, .6 = reduced, .35 = minimal
  var fpsAvg = 60, frames = 0, acc = 0;

  function setup(canvas) {
    cv = canvas; ctx = cv.getContext('2d', { alpha: false, desynchronized: true });
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () { setTimeout(resize, 220); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
    return ctx;
  }

  function resize() {
    var vw = window.innerWidth, vh = window.innerHeight;
    // Keep a portrait play-field. On wide screens we letterbox to a phone-like column.
    var w = vw, h = vh;
    var maxW = Math.min(vw, Math.round(vh * 0.58));
    if (vw > maxW) w = maxW;
    dpr = Math.min(window.devicePixelRatio || 1, 2.25);
    W = w; H = h;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var ui = document.getElementById('ui');
    if (ui) { ui.style.width = w + 'px'; ui.style.height = h + 'px'; ui.style.left = ((vw - w) / 2) + 'px'; ui.style.top = '0px'; }
    ctx = cv.getContext('2d', { alpha: false, desynchronized: true });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    if (Gfx.onResize) Gfx.onResize(W, H);
  }

  /* --- glow sprite cache: radial gradients pre-rendered once per hue bucket --- */
  var cache = {};
  var SP = 96;
  function glowSprite(hue, lum, soft) {
    var key = ((hue / 6) | 0) + '_' + ((lum / 8) | 0) + '_' + (soft ? 1 : 0);
    var c = cache[key];
    if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = SP;
    var g = c.getContext('2d');
    var grd = g.createRadialGradient(SP / 2, SP / 2, 0, SP / 2, SP / 2, SP / 2);
    var h = ((hue / 6) | 0) * 6, l = ((lum / 8) | 0) * 8;
    if (soft) {
      grd.addColorStop(0, 'hsla(' + h + ',95%,' + Math.min(96, l + 20) + '%,0.55)');
      grd.addColorStop(.28, 'hsla(' + h + ',95%,' + l + '%,0.26)');
      grd.addColorStop(.62, 'hsla(' + h + ',92%,' + l + '%,0.07)');
      grd.addColorStop(1, 'hsla(' + h + ',90%,' + l + '%,0)');
    } else {
      grd.addColorStop(0, 'hsla(' + h + ',100%,' + Math.min(99, l + 32) + '%,1)');
      grd.addColorStop(.13, 'hsla(' + h + ',98%,' + Math.min(92, l + 16) + '%,0.85)');
      grd.addColorStop(.34, 'hsla(' + h + ',95%,' + l + '%,0.32)');
      grd.addColorStop(.7, 'hsla(' + h + ',92%,' + l + '%,0.06)');
      grd.addColorStop(1, 'hsla(' + h + ',90%,' + l + '%,0)');
    }
    g.fillStyle = grd; g.fillRect(0, 0, SP, SP);
    cache[key] = c;
    return c;
  }
  function glow(c, x, y, r, hue, alpha, lum, soft) {
    var s = glowSprite(hue, lum === undefined ? 60 : lum, soft);
    c.globalAlpha = alpha === undefined ? 1 : alpha;
    c.drawImage(s, x - r, y - r, r * 2, r * 2);
    c.globalAlpha = 1;
  }

  /* --- ring sprite cache (crisp neon circles) --- */
  var ringCache = {};
  function ring(c, x, y, r, hue, alpha, width, lum) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = 'hsla(' + hue + ',100%,' + (lum || 70) + '%,' + (alpha || 1) + ')';
    c.lineWidth = width || 2;
    c.beginPath(); c.arc(x, y, r, 0, U.TAU); c.stroke();
    c.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function poly(c, x, y, r, n, rot) {
    c.beginPath();
    for (var i = 0; i < n; i++) {
      var a = rot + i / n * U.TAU;
      var px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  }

  function star(c, x, y, r1, r2, n, rot) {
    c.beginPath();
    for (var i = 0; i < n * 2; i++) {
      var a = rot + i / (n * 2) * U.TAU, rr = i % 2 ? r2 : r1;
      var px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  }

  function sampleFps(dt) {
    acc += dt; frames++;
    if (acc >= .6) {
      var f = frames / acc; frames = 0; acc = 0;
      fpsAvg = fpsAvg * .55 + f * .45;
      if (fpsAvg < 42 && quality > .4) quality = .6;
      else if (fpsAvg < 30 && quality > .3) quality = .35;
      else if (fpsAvg > 55 && quality < 1) quality = Math.min(1, quality + .3);
    }
  }

  return {
    setup: setup, resize: resize,
    get ctx() { return ctx; }, get W() { return W; }, get H() { return H; }, get dpr() { return dpr; },
    glow: glow, glowSprite: glowSprite, ring: ring, roundRect: roundRect, poly: poly, star: star,
    sampleFps: sampleFps,
    get quality() { return quality; },
    get fps() { return fpsAvg; },
    onResize: null
  };
})();
