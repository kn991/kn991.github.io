/* Daily missions: 3 per day, regenerated at local midnight. Retention driver. */
var Missions = (function () {
  var POOL = [
    { id: 'score', t: 'Score {v} in one run', v: [900, 1600, 2600, 4200], r: 60, stat: 'score' },
    { id: 'nodes', t: 'Grab {v} nodes total', v: [60, 110, 180, 260], r: 55, stat: 'nodes', cum: 1 },
    { id: 'orbs', t: 'Collect {v} energy orbs', v: [45, 80, 130, 200], r: 55, stat: 'orbs', cum: 1 },
    { id: 'combo', t: 'Reach a x{v} combo chain', v: [20, 32, 46, 60], r: 70, stat: 'combo' },
    { id: 'perfect', t: 'Land {v} perfect grabs', v: [12, 22, 36, 52], r: 75, stat: 'perfects', cum: 1 },
    { id: 'runs', t: 'Complete {v} runs', v: [4, 7, 11, 15], r: 45, stat: 'runs', cum: 1 },
    { id: 'od', t: 'Trigger Overdrive {v} times', v: [2, 4, 6, 9], r: 65, stat: 'ods', cum: 1 },
    { id: 'biome', t: 'Reach the {v} sector', v: [2, 3, 4, 5], r: 80, stat: 'biome' }
  ];
  var SECTOR = ['', 'EMBER', 'VERDANT', 'VIOLET', 'SOLAR', 'ABYSS', 'PRISM', 'NULL'];

  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  function gen() {
    var tier = Math.min(3, Math.floor(Save.d.best / 2200));
    var idx = [], out = [];
    while (idx.length < 3) {
      var i = Math.floor(Math.random() * POOL.length);
      if (idx.indexOf(i) < 0) idx.push(i);
    }
    for (var k = 0; k < 3; k++) {
      var p = POOL[idx[k]];
      var tgt = p.v[Math.min(tier + (k === 2 ? 1 : 0), p.v.length - 1)];
      out.push({ id: p.id, target: tgt, prog: 0, done: 0, claimed: 0, reward: p.r * (1 + tier * .35) | 0 });
    }
    return out;
  }
  function ensure() {
    var d = Save.d;
    if (d.missionDay !== today() || !d.missions || d.missions.length !== 3) {
      d.missions = gen(); d.missionDay = today();
      // streak
      var y = new Date(Date.now() - 864e5);
      var ys = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
      d.dailyStreak = (d.lastDay === ys) ? (d.dailyStreak + 1) : 1;
      d.lastDay = today();
      Save.save();
    }
    return d.missions;
  }
  function text(m) {
    for (var i = 0; i < POOL.length; i++) {
      if (POOL[i].id === m.id) {
        var v = m.target;
        if (m.id === 'biome') return POOL[i].t.replace('{v}', SECTOR[Math.min(v, 7)] || ('#' + v));
        return POOL[i].t.replace('{v}', v);
      }
    }
    return '';
  }
  var runOds = 0;
  function report(st, earned) {
    var ms = ensure(), changed = false, reward = 0;
    var vals = {
      score: st.score, nodes: earned.nodes, orbs: earned.orbs,
      combo: st.bestCombo, perfects: earned.perfects, runs: earned.runs,
      ods: runOds, biome: st.biomeIdx + 1
    };
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i]; if (m.done) continue;
      var p = null;
      for (var j = 0; j < POOL.length; j++) if (POOL[j].id === m.id) p = POOL[j];
      if (!p) continue;
      var v = vals[p.stat] || 0;
      m.prog = p.cum ? m.prog + v : Math.max(m.prog, v);
      if (m.prog >= m.target) { m.prog = m.target; m.done = 1; reward += m.reward; changed = true; }
      else changed = true;
    }
    if (reward) { Save.d.coins += reward; }
    runOds = 0;
    if (changed) Save.save();
    return reward;
  }
  return {
    ensure: ensure, text: text, report: report,
    countOD: function () { runOds++; },
    allDone: function () {
      var m = ensure();
      return m[0].done && m[1].done && m[2].done;
    }
  };
})();
