/* persistent profile */
var Save = (function () {
  var KEY = 'voidline.web.save.v1';
  var d = {
    best: 0, bestCombo: 0, coins: 0, runs: 0, totalScore: 0, totalNodes: 0,
    skin: 'pulse', owned: ['pulse'], sound: 1, music: 1, shake: 1, haptics: 1, lang: '',
    seenTut: 0, missions: null, missionDay: '', dailyStreak: 0, lastDay: '',
    deaths: 0, adFreeUntil: 0, lifetimeRuns: null, nextAdRun: 5, adRunInterval: 2,
    maxBiome: 0, perfects: 0
  };
  var data = d;
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) { var p = JSON.parse(raw); for (var k in d) if (p[k] !== undefined) d[k] = p[k]; }
  } catch (e) { }
  if (!Number.isInteger(data.lifetimeRuns)) data.lifetimeRuns = data.runs;
  var dirty = false, timer = 0;
  function flush() {
    if (!dirty) return; dirty = false;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { }
  }
  function save() {
    dirty = true;
    clearTimeout(timer); timer = setTimeout(flush, 300);
  }
  function resetProgress() {
    dirty = false;
    clearTimeout(timer);
    try {
      localStorage.setItem(KEY, JSON.stringify({
        lifetimeRuns: data.lifetimeRuns, nextAdRun: data.nextAdRun, adRunInterval: data.adRunInterval
      }));
    } catch (e) { }
  }
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
  return { d: data, save: save, flush: flush, resetProgress: resetProgress };
})();
