/* All rendering. Additive glow sprites everywhere; no shadowBlur (too slow on mobile). */
var Draw = (function () {
  var stars = [], dust = [], initDone = false;

  function initField() {
    stars.length = 0; dust.length = 0;
    for (var i = 0; i < 150; i++) {
      stars.push({
        x: Math.random(), y: Math.random() * 2200, z: U.rand(.12, .62),
        s: U.rand(.6, 2.1), tw: Math.random() * U.TAU, tws: U.rand(.6, 2.4)
      });
    }
    for (var j = 0; j < 46; j++) {
      dust.push({ x: Math.random(), y: Math.random() * 2200, z: U.rand(.28, .9), s: U.rand(8, 34), a: U.rand(.03, .1) });
    }
    initDone = true;
  }

  function bg(c, W, H, st) {
    var b = st.biome;
    // base vertical gradient
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, U.hsl(b.bg, 48, b.bgL + 3, 1));
    g.addColorStop(.48, U.hsl(b.bg, 44, Math.max(2, b.bgL - 1), 1));
    g.addColorStop(1, U.hsl((b.bg + 20) % 360, 40, 2, 1));
    c.fillStyle = g; c.fillRect(0, 0, W, H);

    if (!initDone) initField();
    var cam = st.camY, q = Gfx.quality;

    // soft nebula blobs (parallax, slow) - kept dim so foreground stays readable
    c.globalCompositeOperation = 'lighter';
    var nb = 3;
    for (var i = 0; i < nb; i++) {
      var py = ((-cam * (.06 + i * .05) + i * 900) % (H + 900)) - 450;
      var px = W * (.2 + .3 * i) + Math.sin(st.t * .1 + i) * W * .12;
      Gfx.glow(c, px, py, W * (.62 + i * .16), i % 2 ? b.h2 : b.h, .085 + .03 * i, 40, true);
    }

    // starfield
    var span = 2200;
    for (var s = 0; s < stars.length; s++) {
      var t = stars[s];
      var yy = ((t.y - cam * t.z) % span + span) % span - 100;
      if (yy < -60 || yy > H + 60) continue;
      var tw = .45 + .55 * (0.5 + 0.5 * Math.sin(st.t * t.tws + t.tw));
      var a = tw * (.25 + t.z * .55);
      c.globalAlpha = a;
      c.fillStyle = U.hsl(b.star, 60, 88, 1);
      var sz = t.s * (.7 + t.z);
      c.fillRect(t.x * W - sz / 2, yy - sz / 2, sz, sz);
      if (t.s > 1.6 && q > .5) Gfx.glow(c, t.x * W, yy, sz * 3.4, b.star, a * .5, 74, true);
    }
    c.globalAlpha = 1;

    // biome grid / structure layer
    var style = b.grid;
    if (style === 'ring') {
      c.strokeStyle = U.hsl(b.h, 80, 55, .07); c.lineWidth = 1;
      for (var r = 0; r < 5; r++) {
        var ry = ((-cam * .22 + r * 420) % (H + 500)) - 250;
        c.beginPath(); c.arc(W * .5, ry, W * (.42 + r * .09), 0, U.TAU); c.stroke();
      }
    } else if (style === 'beam') {
      c.globalCompositeOperation = 'lighter';
      for (var k = 0; k < 4; k++) {
        var by = ((-cam * .3 + k * 520) % (H + 700)) - 300;
        var gg = c.createLinearGradient(0, by - 60, 0, by + 60);
        gg.addColorStop(0, U.hsl(b.h2, 90, 60, 0));
        gg.addColorStop(.5, U.hsl(b.h2, 90, 60, .07));
        gg.addColorStop(1, U.hsl(b.h2, 90, 60, 0));
        c.fillStyle = gg; c.fillRect(0, by - 60, W, 120);
      }
    } else if (style === 'void') {
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = U.hsl(b.h, 40, 40, .05); c.lineWidth = 1;
      var step = 74;
      var off = (-cam * .35) % step;
      for (var y2 = off - step; y2 < H + step; y2 += step) {
        c.beginPath(); c.moveTo(0, y2); c.lineTo(W, y2); c.stroke();
      }
    }
    c.globalCompositeOperation = 'lighter';
    for (var d = 0; d < dust.length; d++) {
      var u = dust[d];
      var dy = ((u.y - cam * u.z) % span + span) % span - 100;
      if (dy < -80 || dy > H + 80) continue;
      Gfx.glow(c, u.x * W, dy, u.s * 2.4, b.h2, u.a * .85, 54, true);
    }
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = b.fog; c.fillRect(0, 0, W, H);
  }

  /* ---------------- nodes ---------------- */
  function node(c, n, st, S) {
    var y = n.y - st.camY;
    if (y < -160 || y > Gfx.H + 160) return;
    var x = n.x;
    var a = n.born * (n.dying ? n.dying : 1);
    if (n.type === 'phantom') a *= (.12 + n.vis * .88);
    if (a <= .01) return;
    var pop = n.born < 1 ? U.outBack(n.born) : 1;
    var r = n.r * pop;
    var hue = n.hue;
    var pulse = n.pulse;

    c.globalCompositeOperation = 'lighter';

    // capture-radius hint ring (subtle, fades with distance to player)
    var pd = Math.abs(Player.p.y - n.y);
    var near = U.clamp(1 - pd / (Gfx.H * .62), 0, 1);
    if (near > .02 && !n.visited) {
      c.globalAlpha = near * .12 * a;
      c.strokeStyle = U.hsl(hue, 90, 62, 1); c.lineWidth = 1;
      c.setLineDash([4, 9]);
      c.lineDashOffset = -st.t * 22;
      c.beginPath(); c.arc(x, y, n.captureR, 0, U.TAU); c.stroke();
      c.setLineDash([]); c.globalAlpha = 1;
    }

    // glow halo
    Gfx.glow(c, x, y, r * (4.3 + pulse * 2.6), hue, (.30 + pulse * .45) * a, 60);

    // type-specific body
    if (n.type === 'spike') {
      for (var k = 0; k < n.spikeN; k++) {
        var sa = n.spikeRot + k / n.spikeN * U.TAU;
        var x1 = x + Math.cos(sa) * n.spikeIn, y1 = y + Math.sin(sa) * n.spikeIn;
        var x2 = x + Math.cos(sa) * n.spikeOut, y2 = y + Math.sin(sa) * n.spikeOut;
        var lg = c.createLinearGradient(x1, y1, x2, y2);
        lg.addColorStop(0, U.hsl(350, 100, 70, .9 * a));
        lg.addColorStop(1, U.hsl(350, 100, 55, 0));
        c.strokeStyle = lg; c.lineWidth = 4.6 * World.S; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        Gfx.glow(c, x2, y2, 15 * World.S, 350, .5 * a, 60);
      }
      c.lineCap = 'butt';
    }
    if (n.type === 'moving') {
      c.globalAlpha = .18 * a;
      c.strokeStyle = U.hsl(hue, 90, 60, 1); c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(n.x0 - n.amp, y); c.lineTo(n.x0 + n.amp, y); c.stroke();
      c.globalAlpha = 1;
    }
    if (n.type === 'decay' && n.decay >= 0) {
      var frac = 1 - n.decay / n.decayMax;
      c.strokeStyle = U.hsl(28, 100, 62, .95 * a); c.lineWidth = 3.4;
      c.beginPath(); c.arc(x, y, r * 2.5, -Math.PI / 2, -Math.PI / 2 + U.TAU * frac); c.stroke();
    }

    // core
    var rot = n.phase;
    if (n.type === 'boost') {
      c.fillStyle = U.hsl(hue, 100, 72, a);
      Gfx.star(c, x, y, r * 1.5, r * .62, 3, rot); c.fill();
      Gfx.glow(c, x, y, r * 3.2, hue, .7 * a, 78);
    } else if (n.type === 'reverse') {
      c.strokeStyle = U.hsl(hue, 100, 74, a); c.lineWidth = 3 * World.S;
      c.beginPath(); c.arc(x, y, r * 1.05, rot, rot + Math.PI * 1.35); c.stroke();
      c.beginPath(); c.arc(x, y, r * 1.05, rot + Math.PI, rot + Math.PI * 2.35); c.stroke();
      c.fillStyle = U.hsl(hue, 100, 88, a * .9);
      c.beginPath(); c.arc(x, y, r * .38, 0, U.TAU); c.fill();
    } else if (n.type === 'phantom') {
      c.strokeStyle = U.hsl(hue, 90, 76, a * .9); c.lineWidth = 2 * World.S;
      Gfx.poly(c, x, y, r * 1.25, 6, rot); c.stroke();
      c.fillStyle = U.hsl(hue, 90, 70, a * .3);
      Gfx.poly(c, x, y, r * .7, 6, -rot); c.fill();
    } else if (n.type === 'moving') {
      c.fillStyle = U.hsl(hue, 100, 74, a);
      Gfx.poly(c, x, y, r * 1.2, 4, rot); c.fill();
      c.strokeStyle = U.hsl(hue, 100, 88, a * .8); c.lineWidth = 1.4;
      Gfx.poly(c, x, y, r * 1.75, 4, -rot * .6); c.stroke();
    } else if (n.type === 'decay') {
      c.fillStyle = U.hsl(hue, 100, 68, a);
      Gfx.poly(c, x, y, r * 1.25, 3, rot); c.fill();
    } else if (n.type === 'spike') {
      c.fillStyle = U.hsl(hue, 90, 66, a);
      c.beginPath(); c.arc(x, y, r * .9, 0, U.TAU); c.fill();
    } else {
      // standard: crystalline hexagon + inner core
      c.fillStyle = U.hsl(hue, 95, 66, a * .55);
      Gfx.poly(c, x, y, r * 1.18 + pulse * r * .5, 6, rot); c.fill();
      c.strokeStyle = U.hsl(hue, 100, 82, a); c.lineWidth = 1.8 * World.S;
      Gfx.poly(c, x, y, r * 1.18 + pulse * r * .5, 6, rot); c.stroke();
    }
    // white-hot centre
    c.fillStyle = 'rgba(255,255,255,' + (.85 * a) + ')';
    c.beginPath(); c.arc(x, y, r * (.34 + pulse * .3), 0, U.TAU); c.fill();

    // grab pulse ring
    if (pulse > 0) {
      c.strokeStyle = U.hsl(hue, 100, 80, pulse * .7);
      c.lineWidth = 2.5 * pulse;
      c.beginPath(); c.arc(x, y, r * (1.4 + (1 - pulse) * 4.6), 0, U.TAU); c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
  }

  function links(c, ns, st) {
    if (ns.length < 2) return;
    c.globalCompositeOperation = 'lighter';
    c.lineWidth = 1;
    for (var i = 0; i < ns.length - 1; i++) {
      var a = ns[i], b = ns[i + 1];
      if (!a.alive || !b.alive) continue;
      var ay = a.y - st.camY, by = b.y - st.camY;
      if ((ay < -60 && by < -60) || (ay > Gfx.H + 60 && by > Gfx.H + 60)) continue;
      var done = (b.idx || 0) <= st.maxNodeIdx;
      c.strokeStyle = U.hsl(done ? 190 : a.hue, 80, 60, done ? .055 : .10);
      c.beginPath(); c.moveTo(a.x, ay); c.lineTo(b.x, by); c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
  }

  /* ---------------- orbs / shards ---------------- */
  function orbs(c, st) {
    c.globalCompositeOperation = 'lighter';
    var list = World.orbs;
    for (var i = 0; i < list.length; i++) {
      var o = list[i], y = o.y - st.camY;
      if (y < -60 || y > Gfx.H + 60) continue;
      if (o.taken) {
        if (o.pop > 1) continue;
        var p = o.pop;
        c.strokeStyle = U.hsl(48, 100, 76, 1 - p); c.lineWidth = 2 * (1 - p);
        c.beginPath(); c.arc(o.x, y, o.r + p * 28 * World.S, 0, U.TAU); c.stroke();
        continue;
      }
      var bob = Math.sin(o.phase) * 2.6 * World.S;
      var sc = 1 + Math.sin(o.phase * 1.6) * .14;
      Gfx.glow(c, o.x, y + bob, o.r * 8.5 * sc, 44, .85, 66);
      c.strokeStyle = U.hsl(45, 100, 90, .9); c.lineWidth = 1.6 * World.S;
      Gfx.poly(c, o.x, y + bob, o.r * 1.55 * sc, 4, o.phase * .7); c.stroke();
      c.fillStyle = U.hsl(48, 100, 78, .95);
      Gfx.poly(c, o.x, y + bob, o.r * sc, 4, o.phase * .7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.98)';
      c.beginPath(); c.arc(o.x, y + bob, o.r * .42, 0, U.TAU); c.fill();
    }
    var sh = World.shards;
    for (var j = 0; j < sh.length; j++) {
      var q = sh[j], sy = q.y - st.camY;
      if (q.taken || sy < -80 || sy > Gfx.H + 80) continue;
      var pulse = .5 + .5 * Math.sin(q.phase);
      Gfx.glow(c, q.x, sy, q.r * (7 + pulse * 2), 48, .7, 74);
      c.strokeStyle = U.hsl(45, 100, 88, 1); c.lineWidth = 2.4 * World.S;
      Gfx.star(c, q.x, sy, q.r * (1.15 + pulse * .12), q.r * .48, 6, q.rot); c.stroke();
      c.fillStyle = U.hsl(48, 100, 74, .55);
      Gfx.star(c, q.x, sy, q.r * .9, q.r * .38, 6, q.rot); c.fill();
      c.fillStyle = 'rgba(255,255,255,.95)';
      c.beginPath(); c.arc(q.x, sy, q.r * .3, 0, U.TAU); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  }

  /* ---------------- hazards ---------------- */
  function hazards(c, st) {
    var list = World.hazards, W = Gfx.W;
    c.globalCompositeOperation = 'lighter';
    for (var i = 0; i < list.length; i++) {
      var h = list[i], y = h.y - st.camY;
      if (h.kind === 'beam') {
        if (y < -40 || y > Gfx.H + 40) continue;
        if (h.active) {
          var g = c.createLinearGradient(0, y - 22, 0, y + 22);
          g.addColorStop(0, 'hsla(350,100%,60%,0)');
          g.addColorStop(.5, 'hsla(350,100%,66%,.55)');
          g.addColorStop(1, 'hsla(350,100%,60%,0)');
          c.fillStyle = g; c.fillRect(0, y - 22, W, 44);
          c.fillStyle = 'rgba(255,235,240,.95)';
          c.fillRect(0, y - 2.2 * World.S, W, 4.4 * World.S);
        } else if (h.warn > 0) {
          c.strokeStyle = 'hsla(350,100%,64%,' + (h.warn * .55) + ')';
          c.lineWidth = 1.4; c.setLineDash([10, 8]); c.lineDashOffset = -st.t * 40;
          c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.setLineDash([]);
        }
        continue;
      }
      if (y < -80 || y > Gfx.H + 80) continue;
      if (h.kind === 'mine') {
        var pu = .5 + .5 * Math.sin(h.t * 3.4);
        Gfx.glow(c, h.x, y, h.r * (4 + pu), 350, .55, 58);
        c.strokeStyle = 'hsla(350,100%,72%,.95)'; c.lineWidth = 2 * World.S;
        for (var k = 0; k < 8; k++) {
          var a = h.t * .8 + k / 8 * U.TAU;
          c.beginPath();
          c.moveTo(h.x + Math.cos(a) * h.r * .7, y + Math.sin(a) * h.r * .7);
          c.lineTo(h.x + Math.cos(a) * h.r * (1.5 + pu * .25), y + Math.sin(a) * h.r * (1.5 + pu * .25));
          c.stroke();
        }
        c.fillStyle = 'hsla(350,90%,' + (52 + pu * 18) + '%,1)';
        c.beginPath(); c.arc(h.x, y, h.r * .78, 0, U.TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,.8)';
        c.beginPath(); c.arc(h.x, y, h.r * .26, 0, U.TAU); c.fill();
      } else if (h.kind === 'saw') {
        Gfx.glow(c, h.x, y, h.r * 3.4, 20, .45, 60);
        c.strokeStyle = 'hsla(20,100%,68%,.95)'; c.lineWidth = 2.6 * World.S;
        Gfx.star(c, h.x, y, h.r * 1.25, h.r * .62, 9, h.t * 5.5); c.stroke();
        c.fillStyle = 'hsla(20,90%,54%,.6)';
        Gfx.star(c, h.x, y, h.r, h.r * .5, 9, h.t * 5.5); c.fill();
        c.fillStyle = 'rgba(255,255,255,.85)';
        c.beginPath(); c.arc(h.x, y, h.r * .22, 0, U.TAU); c.fill();
      }
    }
    c.globalCompositeOperation = 'source-over';
  }

  /* ---------------- the void ---------------- */
  function voidWave(c, st, W, H) {
    var y = World.voidY - st.camY;
    if (y > H + 260) return;
    var amp = 12 * World.S, t = st.t;
    c.save();
    c.beginPath();
    c.moveTo(0, H + 200);
    c.lineTo(0, y);
    var steps = 26;
    for (var i = 0; i <= steps; i++) {
      var px = i / steps * W;
      var py = y + Math.sin(i * .55 + t * 2.4) * amp + Math.sin(i * 1.31 - t * 1.5) * amp * .55;
      c.lineTo(px, py);
    }
    c.lineTo(W, H + 200); c.closePath();
    var g = c.createLinearGradient(0, y - 40, 0, y + H * .5);
    g.addColorStop(0, 'rgba(255,60,110,0.55)');
    g.addColorStop(.06, 'rgba(120,10,60,0.85)');
    g.addColorStop(.4, 'rgba(24,2,18,0.97)');
    g.addColorStop(1, 'rgba(6,0,8,1)');
    c.fillStyle = g; c.fill();
    c.restore();

    // hot rim
    c.globalCompositeOperation = 'lighter';
    c.beginPath();
    for (var j = 0; j <= steps; j++) {
      var qx = j / steps * W;
      var qy = y + Math.sin(j * .55 + t * 2.4) * amp + Math.sin(j * 1.31 - t * 1.5) * amp * .55;
      if (j === 0) c.moveTo(qx, qy); else c.lineTo(qx, qy);
    }
    c.strokeStyle = 'hsla(340,100%,72%,.9)'; c.lineWidth = 2.6 * World.S; c.stroke();
    Gfx.glow(c, W * .5, y, W * .95, 340, .3, 55, true);
    // embers
    if (Math.random() < .55 * Gfx.quality) {
      FX.spark(Math.random() * W, World.voidY - U.rand(0, 20), U.rand(330, 355));
    }
    c.globalCompositeOperation = 'source-over';
  }

  /* ---------------- player ---------------- */
  function predict(c, st) {
    var P = Player.p;
    if (P.state !== 'orbit' || !P.node) return;
    var t = Player.tangent();
    var sp = P.speed * (P.node.type === 'boost' ? 1.18 : 1);
    var vx = t.x * sp, vy = t.y * sp;
    var x = P.x, y = P.y, dt = 1 / 34;
    var g = CFG.GRAVITY * World.S, pr = CFG.PLAYER_R * World.S;
    var ns = World.nodes, hitNode = null, hitPerf = false, pts = [];
    for (var i = 0; i < 26; i++) {
      vy += g * dt; x += vx * dt; y += vy * dt;
      if (x < pr) { x = pr; vx = Math.abs(vx) * .92; }
      else if (x > Gfx.W - pr) { x = Gfx.W - pr; vx = -Math.abs(vx) * .92; }
      pts.push(x, y);
      if (!hitNode) {
        for (var j = 0; j < ns.length; j++) {
          var n = ns[j];
          if (!n.alive || n === P.node) continue;
          var dx = x - n.x, dy = y - n.y, cr = n.captureR + CFG.GRAB_PAD * World.S;
          if (dx * dx + dy * dy < cr * cr) {
            hitNode = n;
            var vl = Math.sqrt(vx * vx + vy * vy) || 1;
            hitPerf = (Math.abs(dx * vy - dy * vx) / vl) / n.captureR < CFG.PERFECT_BAND;
            break;
          }
        }
        if (hitNode) break;
      }
    }
    var dotHue = hitNode ? (hitPerf ? 48 : hitNode.hue) : P.hue;
    c.globalCompositeOperation = 'lighter';
    for (var k = 0; k < pts.length; k += 2) {
      var step = k >> 1;
      var a = (1 - step / 28) * (hitNode ? .46 : .34);
      var sz = 2.6 - step * .06;
      c.fillStyle = U.hsl(dotHue, 100, 84, a);
      c.beginPath(); c.arc(pts[k], pts[k + 1] - st.camY, Math.max(.6, sz * World.S), 0, U.TAU); c.fill();
    }
    if (hitNode) {
      var hy = hitNode.y - st.camY;
      if (hy > -160 && hy < Gfx.H + 160) {
        c.strokeStyle = U.hsl(dotHue, 100, 78, hitPerf ? .5 : .28);
        c.lineWidth = (hitPerf ? 2 : 1.3) * World.S;
        c.beginPath(); c.arc(hitNode.x, hy, hitNode.captureR, 0, U.TAU); c.stroke();
      }
    }
    c.globalCompositeOperation = 'source-over';
  }

  function player(c, st) {
    var P = Player.p;
    if (!P.alive) return;
    var sk = Skins.current();
    var hue = P.hue, y = P.y - st.camY;
    var r = CFG.PLAYER_R * World.S;
    var sq = P.squash;

    c.globalCompositeOperation = 'lighter';

    // orbit tether (much brighter during spawn so the link to the node reads)
    if (P.state === 'orbit' && P.node) {
      var nx = P.node.x, ny = P.node.y - st.camY;
      var sp = P.spawnAnim;
      var lg = c.createLinearGradient(nx, ny, P.x, y);
      lg.addColorStop(0, U.hsl(P.node.hue, 100, 70, .05 + sp * .55));
      lg.addColorStop(1, U.hsl(hue, 100, 80, .42 + sp * .5));
      c.strokeStyle = lg; c.lineWidth = (1.6 + sp * 2.2) * World.S;
      c.beginPath(); c.moveTo(nx, ny); c.lineTo(P.x, y); c.stroke();
      // orbit circle
      c.strokeStyle = U.hsl(hue, 100, 72, .16);
      c.lineWidth = 1.2; c.setLineDash([3, 7]); c.lineDashOffset = -st.t * 30 * P.dir;
      c.beginPath(); c.arc(nx, ny, P.r, 0, U.TAU); c.stroke();
      c.setLineDash([]);
    }

    // trail ribbon
    var tr = P.trail, n = tr.length / 2;
    if (n > 2) {
      for (var i = 1; i < n; i++) {
        var f = i / n;
        var x0 = tr[(i - 1) * 2], y0 = tr[(i - 1) * 2 + 1] - st.camY;
        var x1 = tr[i * 2], y1 = tr[i * 2 + 1] - st.camY;
        if (Math.abs(x1 - x0) > Gfx.W * .5) continue;
        c.strokeStyle = U.hsl(hue + (1 - f) * (sk.hue2 !== undefined ? (sk.hue2 - hue) : 0), 100, 60 + f * 26, f * f * .75);
        c.lineWidth = f * r * 1.7; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      }
      c.lineCap = 'butt';
    }

    // overdrive aura
    if (st.odActive) {
      var ap = .5 + .5 * Math.sin(st.t * 12);
      Gfx.glow(c, P.x, y, r * (11 + ap * 3), 285, .5, 70);
      c.strokeStyle = U.hsl(285, 100, 82, .55);
      c.lineWidth = 2;
      c.beginPath(); c.arc(P.x, y, r * (3.4 + ap * .5), 0, U.TAU); c.stroke();
      for (var k = 0; k < 3; k++) {
        var aa = st.t * 4 + k / 3 * U.TAU;
        var ox = P.x + Math.cos(aa) * r * 4.2, oy = y + Math.sin(aa) * r * 4.2;
        Gfx.glow(c, ox, oy, r * 2, 300, .6, 76);
      }
    }

    // core
    Gfx.glow(c, P.x, y, r * (5.4 + sq * 3), hue, .8, 70);
    var stretch = 1 + sq * .26;
    c.save();
    c.translate(P.x, y);
    if (P.state === 'fly') c.rotate(Math.atan2(P.vy, P.vx));
    c.scale(stretch, 1 / stretch);
    if (sk.shape === 'poly') {
      c.fillStyle = U.hsl(hue, 100, 74, 1);
      Gfx.poly(c, 0, 0, r * 1.25, sk.sides || 5, st.t * 2.4); c.fill();
    } else if (sk.shape === 'star') {
      c.fillStyle = U.hsl(hue, 100, 76, 1);
      Gfx.star(c, 0, 0, r * 1.5, r * .7, 5, st.t * 2); c.fill();
    } else {
      c.fillStyle = U.hsl(hue, 100, 72, 1);
      c.beginPath(); c.arc(0, 0, r, 0, U.TAU); c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,.96)';
    c.beginPath(); c.arc(0, 0, r * .46, 0, U.TAU); c.fill();
    c.restore();

    if (P.wallHit > 0) {
      var wx = P.x < Gfx.W * .5 ? 0 : Gfx.W;
      Gfx.glow(c, wx, y, 70 * World.S * P.wallHit, hue, P.wallHit * .5, 70);
    }

    // spawn locator: two rings closing in on the player, so the eye finds it instantly
    if (P.spawnAnim > 0) {
      var sa = P.spawnAnim;                 // 1 -> 0
      var ease = 1 - Math.pow(1 - sa, 2);
      for (var li = 0; li < 2; li++) {
        var rr = r * (2.0 + ease * (5.5 + li * 3.5));
        c.strokeStyle = U.hsl(hue, 100, 84, sa * sa * (li ? .18 : .34));
        c.lineWidth = (0.9 + sa * 1.1) * World.S;
        c.beginPath(); c.arc(P.x, y, rr, 0, U.TAU); c.stroke();
      }
      Gfx.glow(c, P.x, y, r * (5 + sa * 4), hue, sa * .4, 76);
    }
    c.globalCompositeOperation = 'source-over';
  }

  /* ---------------- particles ---------------- */
  function particles(c, st) {
    c.globalCompositeOperation = 'lighter';
    var p = FX.p, cam = st.camY, H = Gfx.H;
    for (var i = 0; i < FX.MAX; i++) {
      var q = p[i]; if (!q.a) continue;
      var y = q.y - cam;
      if (y < -50 || y > H + 50) continue;
      var f = q.life / q.max;
      if (q.kind === 1) {
        c.fillStyle = U.hsl(q.h, q.s, q.l, f * .8);
        c.fillRect(q.x - q.size * .5, y - q.size * .5, q.size, q.size);
      } else {
        Gfx.glow(c, q.x, y, q.size * (2.6 + (1 - f) * 2.4), q.h, f * .75, q.l);
      }
    }
    var rp = FX.ripples;
    for (var j = 0; j < rp.length; j++) {
      var rr = rp[j];
      var ry = rr.y - cam;
      c.strokeStyle = U.hsl(rr.h, 100, 76, rr.life * .55);
      c.lineWidth = rr.w * rr.life;
      c.beginPath(); c.arc(rr.x, ry, rr.r, 0, U.TAU); c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
  }

  /* ---------------- post ---------------- */
  function post(c, W, H, st) {
    // scrims keep HUD text readable over bright sectors
    var tg = c.createLinearGradient(0, 0, 0, H * .19);
    tg.addColorStop(0, 'rgba(2,4,12,.62)');
    tg.addColorStop(1, 'rgba(2,4,12,0)');
    c.fillStyle = tg; c.fillRect(0, 0, W, H * .19);
    var bgd = c.createLinearGradient(0, H, 0, H * .86);
    bgd.addColorStop(0, 'rgba(2,4,12,.5)');
    bgd.addColorStop(1, 'rgba(2,4,12,0)');
    c.fillStyle = bgd; c.fillRect(0, H * .86, W, H * .14);

    // vignette
    var g = c.createRadialGradient(W * .5, H * .5, Math.min(W, H) * .32, W * .5, H * .5, Math.max(W, H) * .78);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,.62)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);

    // danger tint when void is near
    var dz = (World.voidY - Player.p.y) / (H * .6);
    if (st.mode === 'play' && dz < 1 && dz > -1) {
      var u = U.clamp(1 - dz, 0, 1) * .3;
      var vg = c.createLinearGradient(0, H, 0, H * .25);
      vg.addColorStop(0, 'rgba(255,30,90,' + (u * .55) + ')');
      vg.addColorStop(1, 'rgba(255,30,90,0)');
      c.fillStyle = vg; c.fillRect(0, 0, W, H);
    }

    var fl = FX.flashVal();
    if (fl > 0.001) {
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = U.hsl(FX.flashHue(), 95, 68, fl * .55);
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'source-over';
    }
    // overdrive edge glow
    if (st.odActive) {
      c.globalCompositeOperation = 'lighter';
      var og = c.createLinearGradient(0, 0, 0, H);
      og.addColorStop(0, 'hsla(285,100%,60%,.14)');
      og.addColorStop(.5, 'hsla(285,100%,60%,0)');
      og.addColorStop(1, 'hsla(310,100%,60%,.14)');
      c.fillStyle = og; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'source-over';
    }
    if (st.biomeFlash > 0) {
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = U.hsl(st.biome.h, 90, 62, st.biomeFlash * .12);
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'source-over';
    }
    var ch = FX.chromaVal();
    if (ch > .01) {
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = 'hsla(185,100%,65%,' + (ch * .26) + ')';
      c.lineWidth = 4 * World.S;
      c.strokeRect(2 + ch * 6, 2, W - 4, H - 4);
      c.strokeStyle = 'hsla(325,100%,65%,' + (ch * .24) + ')';
      c.strokeRect(2 - ch * 6, 2, W - 4, H - 4);
      c.globalCompositeOperation = 'source-over';
    }
  }

  function frame(c, st) {
    var W = Gfx.W, H = Gfx.H;
    c.setTransform(Gfx.dpr, 0, 0, Gfx.dpr, 0, 0);

    var sh = FX.shakeVal();
    var ox = 0, oy = 0;
    if (sh > .002 && Save.d.shake) {
      var t = FX.shakeTime() * 60;
      ox = (Math.sin(t * 1.7) + Math.sin(t * 3.1) * .5) * sh * 13;
      oy = (Math.cos(t * 2.3) + Math.sin(t * 4.7) * .5) * sh * 13;
    }

    bg(c, W, H, st);
    c.save();
    c.translate(ox, oy);

    var ns = World.nodes;
    links(c, ns, st);
    for (var i = 0; i < ns.length; i++) node(c, ns[i], st, World.S);
    orbs(c, st);
    hazards(c, st);
    if (st.mode === 'play' || st.mode === 'pause') predict(c, st);
    particles(c, st);
    player(c, st);
    voidWave(c, st, W, H);

    c.restore();
    post(c, W, H, st);
  }

  return { frame: frame, initField: initField };
})();
