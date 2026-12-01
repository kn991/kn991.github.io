/* Vibration feedback: navigator.vibrate on Android/Web, Capacitor Taptic Engine on iOS. */
var Haptics = (function () {
  var cap = typeof window !== 'undefined' && window.Capacitor;
  var vib = typeof navigator !== 'undefined' && !!navigator.vibrate;
  var nativePlugin = cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.Haptics;
  var ok = !!(vib || nativePlugin);
  var on = true;
  function go(pattern, fn) {
    if (!ok || !on) return;
    if (vib) {
      try { navigator.vibrate(pattern); } catch (e) { }
      return;
    }
    if (nativePlugin && fn) {
      try { Promise.resolve(fn(nativePlugin)).catch(function () {}); } catch (e) { }
    }
  }
  return {
    get available() { return ok; },
    set enabled(v) { on = !!v; },
    get enabled() { return on; },
    grab: function () { go(8, function (h) { return h.impact({ style: 'LIGHT' }); }); },
    perfect: function () { go([0, 12, 22, 10], function (h) { return h.notification({ type: 'SUCCESS' }); }); },
    coin: function () { go(4, function (h) { return h.selectionChanged(); }); },
    overdrive: function () { go([0, 26, 34, 26, 34, 50], function (h) { return h.impact({ style: 'HEAVY' }); }); },
    die: function () { go([0, 45, 55, 90], function (h) { return h.notification({ type: 'ERROR' }); }); },
    milestone: function () { go([0, 14, 26, 14], function (h) { return h.impact({ style: 'MEDIUM' }); }); }
  };
})();
