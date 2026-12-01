/* Unified pointer/keyboard input. Taps are edge-triggered and consumed by the game loop. */
var Input = (function () {
  var tapQueue = 0, held = false, holdT = 0;
  var blockers = [];   // rects (css px) that must not trigger game taps
  var listeners = { tap: [] };

  function inBlocker(x, y) {
    for (var i = 0; i < blockers.length; i++) {
      var el = blockers[i];
      if (!el || !el.offsetParent) continue;
      var r = el.getBoundingClientRect();
      if (x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 6 && y <= r.bottom + 6) return true;
    }
    return false;
  }
  function fire(x, y) {
    if (inBlocker(x, y)) return;
    tapQueue++;
    for (var i = 0; i < listeners.tap.length; i++) listeners.tap[i](x, y);
  }

  function attach(el) {
    var canvas = el.querySelector('canvas');
    function isGameSurface(target) { return target === el || target === canvas; }

    el.addEventListener('touchstart', function (e) {
      if (!isGameSurface(e.target)) return;
      if (e.cancelable) e.preventDefault();
      held = true; holdT = 0;
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i]; fire(t.clientX, t.clientY);
      }
    }, { passive: false });
    el.addEventListener('touchend', function (e) {
      if (isGameSurface(e.target) && e.cancelable) e.preventDefault();
      if (e.touches.length === 0) held = false;
    }, { passive: false });
    el.addEventListener('touchcancel', function () { held = false; });

    var lastTouchT = 0;
    el.addEventListener('touchstart', function () { lastTouchT = Date.now(); }, { passive: true });
    el.addEventListener('mousedown', function (e) {
      if (Date.now() - lastTouchT < 700 || !isGameSurface(e.target)) return;
      held = true; holdT = 0; fire(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', function () { held = false; });

    window.addEventListener('keydown', function (e) {
      if (e.repeat || document.querySelector('dialog[open]')) return;
      var k = e.key;
      var onBtn = e.target instanceof Element && e.target.closest('button, input, select, a');
      if (k === 'r' || k === 'R') {
        if (onBtn && e.target.tagName === 'INPUT') return;
        if (Input.emitRetry && Input.emitRetry()) { e.preventDefault(); return; }
      }
      if (k === 'Escape' || k === 'p' || k === 'P') {
        Input.emitPause && Input.emitPause();
        return;
      }
      if (onBtn) return;
      if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'Enter') {
        e.preventDefault();
        if (Input.emitMenuPrimary && Input.emitMenuPrimary()) return;
        held = true; holdT = 0; fire(-1, -1);
      }
      if (k === 'Shift' || k === 'e' || k === 'E') { Input.emitAction && Input.emitAction(); }
    });
    window.addEventListener('keyup', function (e) {
      var k = e.key;
      if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W' || k === 'Enter') held = false;
    });
  }

  return {
    attach: attach,
    addBlocker: function (el) { blockers.push(el); },
    clearBlockers: function () { blockers.length = 0; },
    onTap: function (fn) { listeners.tap.push(fn); },
    consumeTap: function () { if (tapQueue > 0) { tapQueue = 0; return true; } return false; },
    flush: function () { tapQueue = 0; held = false; },
    isHeld: function () { return held; },
    update: function (dt) { if (held) holdT += dt; },
    holdTime: function () { return holdT; }
  };
})();
