/* Player: alternates between ORBIT (circular, constant tangential speed)
   and FLY (ballistic arc). One tap releases; capture is automatic. */
var Player = (function () {
  var P = {
    x: 0, y: 0, vx: 0, vy: 0,
    state: 'orbit',           // orbit | fly | dead
    node: null, r: 60, rTarget: 60, a: 0, dir: 1, omega: 4,
    speed: CFG.FLY_SPEED,
    flyT: 0, lockT: 0, lastNode: null,
    trail: [], trailN: 26,
    hue: 190, alive: true,
    squash: 0, spawnAnim: 0,
    wallHit: 0
  };

  function S() { return World.S; }

  function reset(node) {
    P.trail.length = 0;
    P.state = 'orbit'; P.node = node; P.lastNode = null;
    // Born at the node, then spirals out to the real orbit. Without this the
    // player reads as a dot floating in space instead of orbiting THAT node.
    P.rTarget = 62 * S();
    P.r = 6 * S();
    // Upper-left of the node, travelling clockwise over the top. Both the spiral-out
    // and the first quarter turn carry the player UPWARD, so an early tap is a sane
    // move instead of a trap that drops them into the Void.
    P.a = -Math.PI * 0.75; P.dir = 1;
    P.speed = CFG.FLY_SPEED * S();
    P.omega = U.clamp(CFG.ORBIT_BASE_SPEED * S() / P.r, CFG.OMEGA_MIN, CFG.OMEGA_MAX);
    P.flyT = 0; P.lockT = 0; P.alive = true; P.squash = 0; P.spawnAnim = 1; P.wallHit = 0;
    syncPos();
  }

  function syncPos() {
    if (!P.node) return;
    P.x = P.node.x + Math.cos(P.a) * P.r;
    P.y = P.node.y + Math.sin(P.a) * P.r;
  }

  function tangent() {
    return { x: -Math.sin(P.a) * P.dir, y: Math.cos(P.a) * P.dir };
  }

  // returns launch info for FX, or null
  function launch(boostMul) {
    if (P.state !== 'orbit' || !P.node) return null;
    var t = tangent();
    var sp = P.speed * (boostMul || 1);
    P.vx = t.x * sp; P.vy = t.y * sp;
    P.lastNode = P.node;
    if (P.node.type === 'decay') { P.node.alive = false; P.node.dying = 1; }
    P.node = null;
    P.state = 'fly'; P.flyT = 0; P.lockT = CFG.RELEASE_LOCK;
    P.squash = 1;
    return { x: P.x, y: P.y, vx: P.vx, vy: P.vy };
  }

  // attempt capture; returns {node, dist, perfect} or null
  function tryCapture() {
    if (P.state !== 'fly') return null;
    var best = null, bestD = 1e9;
    var ns = World.nodes;
    for (var i = 0; i < ns.length; i++) {
      var n = ns[i];
      if (!n.alive) continue;
      if (n === P.lastNode && P.lockT > 0) continue;
      var dx = P.x - n.x, dy = P.y - n.y;
      var d2 = dx * dx + dy * dy;
      var cr = n.captureR + CFG.GRAB_PAD * S();
      if (d2 < cr * cr && d2 < bestD) { bestD = d2; best = n; }
    }
    if (!best) return null;
    var d = Math.sqrt(bestD);
    var dx2 = P.x - best.x, dy2 = P.y - best.y;
    P.a = Math.atan2(dy2, dx2);
    // preserve angular direction from incoming velocity (cross product sign)
    var cross = dx2 * P.vy - dy2 * P.vx;
    P.dir = cross >= 0 ? 1 : -1;
    if (best.type === 'reverse') P.dir *= -1;

    P.r = d;
    P.rTarget = U.clamp(d, CFG.ORBIT_MIN * S(), CFG.ORBIT_MAX * S());
    P.omega = U.clamp(CFG.ORBIT_BASE_SPEED * S() / P.rTarget, CFG.OMEGA_MIN, CFG.OMEGA_MAX);
    P.node = best; P.state = 'orbit'; P.squash = 1;
    best.visited = true; best.pulse = 1;
    if (best.type === 'decay' && best.decay < 0) best.decay = 0;
    if (best.type === 'boost') P.speed = Math.min(CFG.FLY_SPEED_MAX * S(), P.speed * 1.11);

    // "perfect" rewards aim: how close the flight line passed to the node centre
    var vl = Math.sqrt(P.vx * P.vx + P.vy * P.vy) || 1;
    var impact = Math.abs(dx2 * P.vy - dy2 * P.vx) / vl;
    var acc = impact / best.captureR;          // 0 = dead centre, 1 = grazed the edge
    var perfect = acc < CFG.PERFECT_BAND;
    return { node: best, dist: d, perfect: perfect, acc: acc };
  }

  function update(dt) {
    if (P.spawnAnim > 0) P.spawnAnim = Math.max(0, P.spawnAnim - dt * 0.95);
    if (P.squash > 0) P.squash = Math.max(0, P.squash - dt * 5.2);
    if (P.wallHit > 0) P.wallHit = Math.max(0, P.wallHit - dt * 4);
    if (P.lockT > 0) P.lockT -= dt;

    if (P.state === 'orbit') {
      var n = P.node;
      if (!n || !n.alive) { // node vanished under us
        if (n) { P.vx = -Math.sin(P.a) * P.dir * P.speed; P.vy = Math.cos(P.a) * P.dir * P.speed; }
        P.node = null; P.state = 'fly'; P.flyT = 0;
      } else {
        P.r = U.damp(P.r, P.rTarget, P.spawnAnim > 0 ? 6.5 : 11, dt);
        // While spawning, derive omega from the TARGET radius. Using the tiny
        // current radius would spin the player wildly for the first half second.
        var ro = P.spawnAnim > 0 ? P.rTarget : Math.max(8, P.r);
        P.omega = U.clamp(CFG.ORBIT_BASE_SPEED * S() / ro, CFG.OMEGA_MIN, CFG.OMEGA_MAX);
        P.a += P.omega * P.dir * dt;
        syncPos();
      }
    } else if (P.state === 'fly') {
      P.flyT += dt;
      P.vy += CFG.GRAVITY * S() * dt;
      P.x += P.vx * dt; P.y += P.vy * dt;
      // walls bounce
      var pr = CFG.PLAYER_R * S();
      if (P.x < pr) { P.x = pr; P.vx = Math.abs(P.vx) * .92; P.wallHit = 1; }
      else if (P.x > World.W - pr) { P.x = World.W - pr; P.vx = -Math.abs(P.vx) * .92; P.wallHit = 1; }
    }

    // trail
    P.trail.push(P.x, P.y);
    var maxLen = P.trailN * 2;
    while (P.trail.length > maxLen) { P.trail.shift(); P.trail.shift(); }
  }

  function velAngle() { return Math.atan2(P.vy, P.vx); }

  return {
    p: P, reset: reset, launch: launch, tryCapture: tryCapture,
    update: update, tangent: tangent, velAngle: velAngle, syncPos: syncPos
  };
})();
