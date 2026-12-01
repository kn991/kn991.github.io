/* DOM UI: menu, HUD, pause, game over, shop, dailies, options. */
var UI = (function () {
  var root, layers = {}, hud = {}, T = I18N.t;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  var isTouch = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  function btn(label, cls, fn, sub) {
    var b = el('button', 'btn ' + (cls || ''), label + (sub ? '<span class="sub">' + sub + '</span>' : ''));
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      Audio2.unlock();
      Audio2.ui();
      if (e.detail > 0) b.blur();
      fn(e);
    });
    return b;
  }
  function coinsHtml(n) { return '<span class="coin"></span>' + n; }

  function mkLayer(id, dim) {
    var l = el('div', 'layer hidden' + (dim ? ' dim' : ''));
    l.id = id; root.appendChild(l); layers[id] = l;
    return l;
  }
  var visible = null;
  function show(id) {
    Ads.setMenuVisible(id === 'menu');
    for (var k in layers) {
      if (k === id) continue;
      layers[k].classList.remove('show');
      layers[k].classList.add('hidden');
    }
    if (id && layers[id]) {
      var l = layers[id];
      l.classList.remove('hidden');
      requestAnimationFrame(function () { l.classList.add('show'); });
    }
    visible = id;
  }
  function hideAll() { show(null); }

  /* ---------------- HUD ---------------- */
  function buildHud() {
    var h = el('div'); h.id = 'hud'; root.appendChild(h);
    var top = el('div', 'hud-top');
    hud.score = el('div'); hud.score.id = 'score'; hud.score.textContent = '0';
    hud.combo = el('div'); hud.combo.id = 'combo';
    top.appendChild(hud.score); top.appendChild(hud.combo);
    h.appendChild(top);

    hud.left = el('div', 'hud-left');
    h.appendChild(hud.left);
    hud.biome = el('div'); hud.biome.id = 'biomeTag';
    h.appendChild(hud.biome);

    var od = el('div'); od.id = 'odWrap';
    od.innerHTML = '<div id="odBar"><div id="odFill"></div></div><div id="odLabel">' + T('od') + '</div>';
    h.appendChild(od);
    hud.odWrap = od; hud.odFill = od.querySelector('#odFill'); hud.odLabel = od.querySelector('#odLabel');

    var ob = el('button'); ob.id = 'odBtn'; ob.innerHTML = 'OD';
    ob.addEventListener('click', function (e) {
      e.stopPropagation();
      Audio2.unlock();
      if (e.detail > 0) ob.blur();
      Game.activateOD();
    });
    h.appendChild(ob); hud.odBtn = ob;
    Input.addBlocker(ob);

    var pb = el('button'); pb.id = 'pauseBtn'; pb.innerHTML = '&#10073;&#10073;';
    pb.addEventListener('click', function (e) {
      e.stopPropagation();
      Audio2.unlock();
      Audio2.ui();
      if (e.detail > 0) pb.blur();
      pauseGame();
    });
    h.appendChild(pb); hud.pause = pb;
    Input.addBlocker(pb);

    hud.toast = el('div'); hud.toast.id = 'toast'; h.appendChild(hud.toast);

    var tut = el('div'); tut.id = 'tut';
    tut.innerHTML = '<div class="tut-hand"></div><div class="tut-txt"></div>';
    h.appendChild(tut); hud.tut = tut; hud.tutTxt = tut.querySelector('.tut-txt');

    hud.root = h;
  }

  var toastT = 0;
  function toast(text, hue) {
    hud.toast.textContent = text;
    hud.toast.style.color = U.hsl(hue === undefined ? 190 : hue, 100, 78, 1);
    hud.toast.style.textShadow = '0 0 26px ' + U.hsl(hue === undefined ? 190 : hue, 100, 62, .9);
    hud.toast.classList.remove('pop');
    void hud.toast.offsetWidth;
    hud.toast.classList.add('pop');
  }

  function updateHud(st) {
    if (st.mode === 'play' || st.mode === 'pause') hud.root.classList.add('show');
    else hud.root.classList.remove('show');
    hud.score.textContent = Math.round(st.displayScore);
    if (st.combo >= 3) {
      hud.combo.textContent = 'x' + st.mult + '  ·  ' + st.combo;
      hud.combo.style.opacity = 1;
    } else hud.combo.style.opacity = 0;

    hud.left.innerHTML = '<div>' + T('best') + ' <b>' + U.fmt(Save.d.best) + '</b></div>' +
      '<div class="coinline" style="font-size:13px;justify-content:flex-start">' + coinsHtml(st.coinsRun) + '</div>';
    hud.biome.innerHTML = st.biome.name + '<br><span style="opacity:.55">' + T('sector') + ' ' + (st.biomeIdx + 1) + '</span>';

    var pct = st.odActive ? (st.odT / CFG.OD_DURATION * 100) : (st.od / CFG.OD_MAX * 100);
    hud.odFill.style.width = pct + '%';
    var ready = st.od >= CFG.OD_MAX && !st.odActive;
    hud.odWrap.classList.toggle('ready', ready || !!st.odActive);
    hud.odBtn.classList.toggle('ready', ready);
    hud.odBtn.style.display = (st.odActive ? 'none' : 'flex');
    hud.odLabel.textContent = st.odActive ? T('od') + ' ' + st.odT.toFixed(1) : (ready ? T('odReady') : T('od'));
    if (st.odActive) hud.odFill.style.background = 'linear-gradient(90deg,#ff6ec7,#a78bfa,#3df5ff)';
    else hud.odFill.style.background = 'linear-gradient(90deg,#3df5ff,#a78bfa,#ff6ec7)';

    // tutorial
    if (st.tutorial) {
      hud.tut.classList.add('show');
      var t1 = isTouch ? T('tut1') : T('tut1Desk');
      var msg = st.nodesHit === 0 ? t1 : (st.nodesHit === 1 ? T('tut2') : T('tut3'));
      if (hud.tutTxt.textContent !== msg) hud.tutTxt.textContent = msg;
    } else hud.tut.classList.remove('show');
  }

  /* ---------------- menu ---------------- */
  function buildMenu() {
    var l = mkLayer('menu');
    var top = el('div', 'col');
    var t = el('div', 'title', 'VOIDLINE');
    var s = el('div', 'subtitle', T('subtitle'));
    top.appendChild(t); top.appendChild(s);

    var stats = el('div');
    stats.style.cssText = 'margin:22px 0 6px;text-align:center';
    stats.innerHTML = '<div style="font-size:11px;letter-spacing:.32em;color:#5a6f9c;font-weight:700">' + T('best') + '</div>' +
      '<div style="font-size:46px;font-weight:800;color:#fff;text-shadow:0 0 22px rgba(120,220,255,.6)" id="mBest">0</div>' +
      '<div class="coinline" style="margin-top:4px" id="mCoins"></div>';

    var play = btn(T('play'), 'primary', function () { startRun(); });
    var row = el('div', 'row');
    row.style.marginTop = '8px';
    row.appendChild(btn(T('shop'), 'ghost', function () { openShop(); }));
    row.appendChild(btn(T('missions'), 'ghost', function () { openMissions(); }));
    row.appendChild(btn(T('settings'), 'ghost', function () { openSettings(); }));

    var badge = el('div');
    badge.id = 'dailyBadge';
    badge.style.cssText = 'margin-top:14px;font-size:11px;letter-spacing:.2em;color:#ffd166;font-weight:700;height:14px';

    var foot = el('div', 'foot', (Ads.isNative || isTouch) ? T('mobileControls') : 'SPACE / CLICK &nbsp;·&nbsp; SHIFT = OVERDRIVE');

    l.appendChild(top); l.appendChild(stats);
    l.appendChild(el('div', 'spacer'));
    l.appendChild(play); l.appendChild(row); l.appendChild(badge); l.appendChild(foot);
    layers.menu.refresh = function () {
      stats.querySelector('#mBest').textContent = U.fmt(Save.d.best);
      stats.querySelector('#mCoins').innerHTML = coinsHtml(Save.d.coins);
      var ms = Missions.ensure(), n = 0;
      for (var i = 0; i < ms.length; i++) if (!ms[i].done) n++;
      badge.textContent = n ? ('◆ ' + n + ' ' + T('missions')) : T('allDone');
    };
  }

  /* ---------------- pause ---------------- */
  function buildPause() {
    var l = mkLayer('pause', true);
    var p = el('div', 'panel');
    p.innerHTML = '<h2>' + T('paused') + '</h2>';
    var c = el('div', 'col');
    c.appendChild(btn(T('resume'), 'primary', function () { Game.resume(); hideAll(); }));
    c.appendChild(btn(T('quit'), 'ghost', function () { Game.die('quit'); }));
    p.appendChild(c);
    l.appendChild(p);
  }
  function pauseGame() {
    if (Game.st.mode !== 'play') return;
    Game.pause(); show('pause');
  }

  /* ---------------- game over ---------------- */
  var goPanel;
  function buildGameOver() {
    var l = mkLayer('over', true);
    goPanel = el('div', 'panel');
    l.appendChild(goPanel);
  }

  function renderGameOver() {
    var st = Game.st, d = Save.d;
    var causeKey = { void: 'deathVoid', spike: 'deathSpike', mine: 'deathMine', saw: 'deathSaw', beam: 'deathBeam' }[st.deathCause];
    goPanel.innerHTML = '';
    var cause = el('div');
    cause.style.cssText = 'text-align:center;font-size:11px;letter-spacing:.3em;color:#ff5c8a;font-weight:800;margin-bottom:6px';
    cause.textContent = causeKey ? T(causeKey) : '';
    goPanel.appendChild(cause);

    var big = el('div', 'big-num', '' + st.score);
    goPanel.appendChild(big);
    if (st.newBest) goPanel.appendChild(el('div', 'newbest', '★ ' + T('newbest') + ' ★'));
    else {
      var b = el('div');
      b.style.cssText = 'text-align:center;font-size:12px;letter-spacing:.24em;color:#5a6f9c;font-weight:700;margin-top:6px';
      b.textContent = T('best') + ' ' + U.fmt(d.best);
      goPanel.appendChild(b);
    }
    goPanel.appendChild(el('div', 'spacer'));

    var rows = [
      [T('combo'), 'x' + Math.min(CFG.COMBO_MAX_MULT, 1 + Math.floor(st.bestCombo / CFG.COMBO_STEP)) + ' · ' + st.bestCombo],
      [T('nodes'), st.nodesHit],
      [T('orbs'), st.orbsGot],
      [T('perfect'), st.perfects],
      [T('sector'), (st.biomeIdx + 1) + ' · ' + st.biome.name]
    ];
    for (var i = 0; i < rows.length; i++) {
      var r = el('div', 'stat-row');
      r.innerHTML = '<span>' + rows[i][0] + '</span><b>' + rows[i][1] + '</b>';
      goPanel.appendChild(r);
    }
    var cr = el('div', 'stat-row');
    cr.innerHTML = '<span>' + T('coins') + '</span><b class="coinline">' + coinsHtml(st.coinsRun) + '</b>';
    goPanel.appendChild(cr);
    if (st.missionCoins > 0) {
      var mr = el('div', 'stat-row');
      mr.innerHTML = '<span style="color:#ffd166">DAILY BONUS</span><b class="coinline">' + coinsHtml('+' + st.missionCoins) + '</b>';
      goPanel.appendChild(mr);
    }
    goPanel.appendChild(el('div', 'spacer'));

    var c = el('div', 'col');
    // revive offer (once per run, only if the run was worth saving)
    if (Ads.canShowRevive() && st.canRevive && st.score > 250 && st.deathCause !== 'quit') {
      var adStatus = el('p', 'ad-status');
      adStatus.setAttribute('role', 'status');
      c.appendChild(btn('▶ ' + T('revive'), 'gold', async function () {
        if (Ads.busy) return;
        goPanel.inert = true;
        adStatus.textContent = T('adLoading');
        var result = await Ads.showRevive();
        goPanel.inert = false;
        adStatus.textContent = '';
        if (visible !== 'over' || Game.st.mode !== 'dead') return;
        if (result === 'rewarded') Game.revive();
        if (result === 'unavailable') adStatus.textContent = T('adUnavailable');
      }, T('reviveSub')));
      c.appendChild(adStatus);
    }
    c.appendChild(btn(T('again'), 'primary', function () { leaveResults(startRun); }));

    var row2 = el('div', 'row');
    if (Ads.canShowRevive() && st.coinsRun > 0 && !st.doubled) {
      row2.appendChild(btn('×2 ' + T('double'), 'ghost', async function () {
        if (await Ads.showRewarded() === 'rewarded' && visible === 'over') {
          Save.d.coins += st.coinsRun; st.coinsRun *= 2; st.paid.coins = st.coinsRun;
          st.doubled = 1; Save.save();
          Audio2.buy(); renderGameOver();
        }
      }));
    }
    row2.appendChild(btn(T('menu'), 'ghost', function () { leaveResults(toMenu); }));
    c.appendChild(row2);
    if (Ads.isBreakDue()) c.appendChild(el('p', 'ad-status', T('adBreakNote')));
    goPanel.appendChild(c);
  }

  async function leaveResults(next) {
    if (Ads.busy) return;
    if (Ads.isBreakDue()) {
      goPanel.inert = true;
      await Ads.showBreak();
      goPanel.inert = false;
    }
    if (visible === 'over') next();
  }

  /* ---------------- shop ---------------- */
  function skinPreview(canvas, s) {
    var c = canvas.getContext('2d');
    var d = 2; canvas.width = 46 * d; canvas.height = 46 * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, 46, 46);
    c.globalCompositeOperation = 'lighter';
    Gfx.glow(c, 23, 23, 20, s.hue, .85, 68);
    var r = 9;
    c.fillStyle = U.hsl(s.hue, 100, 74, 1);
    if (s.shape === 'poly') { Gfx.poly(c, 23, 23, r * 1.25, s.sides || 5, -.5); c.fill(); }
    else if (s.shape === 'star') { Gfx.star(c, 23, 23, r * 1.5, r * .7, 5, -.5); c.fill(); }
    else { c.beginPath(); c.arc(23, 23, r, 0, U.TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.95)';
    c.beginPath(); c.arc(23, 23, r * .45, 0, U.TAU); c.fill();
    // trail hint
    for (var i = 0; i < 5; i++) {
      c.globalAlpha = .5 - i * .09;
      Gfx.glow(c, 23 - 5 - i * 3.4, 23 + 7 + i * 2, 7 - i, s.hue2 !== undefined ? s.hue2 : s.hue, .8, 66);
    }
    c.globalAlpha = 1;
  }

  var shopPanel;
  function buildShop() {
    var l = mkLayer('shop', true);
    shopPanel = el('div', 'panel');
    l.appendChild(shopPanel);
  }
  function renderShop() {
    shopPanel.innerHTML = '';
    shopPanel.appendChild(el('h2', '', T('shop')));
    var cl = el('div', 'coinline'); cl.innerHTML = coinsHtml(Save.d.coins);
    cl.style.marginBottom = '12px';
    shopPanel.appendChild(cl);

    var g = el('div', 'grid');
    Skins.list.forEach(function (s) {
      var owned = Skins.owned(s.id);
      var active = Save.d.skin === s.id;
      var reqOk = Skins.reqMet(s);
      var cls = 'skin' + (owned ? ' owned' : '') + (active ? ' active' : '');
      if (!owned && s.req && !reqOk) cls += ' locked';
      else if (!owned && !s.req && Save.d.coins < s.price) cls += ' cant';
      var d = el('div', cls);
      var cv = el('canvas'); d.appendChild(cv);
      d.appendChild(el('div', 'nm', s.name));
      if (owned) {
        d.appendChild(el('div', 'pr', active ? '✓' : T('equip')));
      } else if (s.req && !reqOk) {
        var txt = s.req.type === 'best' ? T('needBest', U.fmt(s.req.v))
          : s.req.type === 'combo' ? T('needCombo', s.req.v) : T('needBiome', s.req.v);
        d.appendChild(el('div', 'lockreq', '🔒 ' + txt));
      } else if (s.req) {
        d.appendChild(el('div', 'pr', '★ ' + T('buy')));
      } else {
        var p = el('div', 'pr'); p.innerHTML = coinsHtml(s.price); d.appendChild(p);
      }
      d.addEventListener('click', function () {
        var res = Skins.buy(s.id);
        if (res === 'poor' || res === 'locked') { Audio2.warn(); return; }
        if (res === 'bought' || res === 'unlocked') { Audio2.buy(); FX.flashAdd(.2, s.hue); }
        else Audio2.ui();
        Player.p.hue = Skins.current().hue;
        renderShop();
      });
      g.appendChild(d);
      skinPreview(cv, s);
    });
    shopPanel.appendChild(g);
    shopPanel.appendChild(el('div', 'spacer'));

    var row = el('div', 'row');
    if (Ads.canShowRevive()) {
      row.appendChild(btn('▶ +50', 'gold', async function () {
        if (await Ads.showRewarded() === 'rewarded') {
          Save.d.coins += 50; Save.save(); Audio2.buy(); renderShop();
        }
      }, T('freeCoins')));
    }
    row.appendChild(btn(T('back'), 'ghost', function () { toMenu(); }));
    shopPanel.appendChild(row);
  }

  /* ---------------- missions ---------------- */
  var misPanel;
  function buildMissions() {
    var l = mkLayer('missions', true);
    misPanel = el('div', 'panel');
    l.appendChild(misPanel);
  }
  function renderMissions() {
    var ms = Missions.ensure();
    misPanel.innerHTML = '';
    misPanel.appendChild(el('h2', '', T('missions')));
    var sub = el('div');
    sub.style.cssText = 'text-align:center;font-size:11px;letter-spacing:.22em;color:#ffd166;font-weight:800;margin-bottom:14px';
    sub.textContent = '🔥 ' + Save.d.dailyStreak + ' ' + T('streak');
    misPanel.appendChild(sub);

    ms.forEach(function (m) {
      var d = el('div', 'mission' + (m.done ? ' done' : ''));
      var pct = Math.min(100, m.prog / m.target * 100);
      d.innerHTML = '<div class="mt"><div>' + (m.done ? '✓ ' : '') + Missions.text(m) + '</div>' +
        '<span class="coinline" style="font-size:12px">' + coinsHtml(m.reward) + '</span></div>' +
        '<div class="mbar"><i style="width:' + pct + '%"></i></div>' +
        '<div style="font-size:10px;color:#6d86b8;margin-top:5px;letter-spacing:.1em;font-weight:700">' +
        Math.min(m.prog, m.target) + ' / ' + m.target + '</div>';
      misPanel.appendChild(d);
    });
    misPanel.appendChild(el('div', 'spacer'));
    misPanel.appendChild(btn(T('back'), 'ghost', function () { toMenu(); }));
  }

  /* ---------------- settings ---------------- */
  var setPanel, resetArmed = 0;
  function buildSettings() {
    var l = mkLayer('settings', true);
    setPanel = el('div', 'panel');
    l.appendChild(setPanel);
  }
  function toggleRow(label, val, fn) {
    var r = el('div', 'tg');
    var s = el('div', 'sw' + (val ? ' on' : ''), '<i></i>');
    r.innerHTML = '<span>' + label + '</span>';
    r.appendChild(s);
    s.addEventListener('click', function () {
      Audio2.unlock();
      var on = !s.classList.contains('on');
      s.classList.toggle('on', on); Audio2.ui(); fn(on);
    });
    return r;
  }
  function renderSettings() {
    var d = Save.d;
    setPanel.innerHTML = '';
    setPanel.appendChild(el('h2', '', T('settings')));
    setPanel.appendChild(toggleRow(T('sound'), d.sound, function (v) { d.sound = v ? 1 : 0; Audio2.setSfx(v); Save.save(); }));
    setPanel.appendChild(toggleRow(T('music'), d.music, function (v) { d.music = v ? 1 : 0; Audio2.setMusic(v); Save.save(); }));
    setPanel.appendChild(toggleRow(T('shake'), d.shake, function (v) { d.shake = v ? 1 : 0; Save.save(); }));
    if (Haptics.available)
      setPanel.appendChild(toggleRow(T('haptics'), d.haptics, function (v) {
        d.haptics = v ? 1 : 0; Haptics.enabled = v; if (v) Haptics.grab(); Save.save();
      }));

    if (!I18N.locked) {
      var lr = el('div', 'tg');
      lr.appendChild(el('span', '', T('language')));
      var lb = el('button', 'btn ghost', I18N.lang === 'ru' ? 'РУССКИЙ' : 'ENGLISH');
      lb.style.minWidth = '110px';
      lb.addEventListener('click', function () {
        I18N.set(I18N.lang === 'ru' ? 'en' : 'ru');
        Save.flush();
        Audio2.ui(); location.reload();
      });
      lr.appendChild(lb);
      setPanel.appendChild(lr);
    }

    if (Ads.isNative) {
      var privacyRow = el('div', 'row privacy-actions');
      privacyRow.appendChild(btn(T('privacy'), 'ghost', openPrivacy));
      if (Ads.canChangeConsent) {
        var consentButton = btn(T(Ads.consentAllowed ? 'adDisable' : 'adEnable'), 'ghost', async function () {
          consentButton.disabled = true;
          try { await Ads.changeConsent(); } finally { renderSettings(); }
        });
        privacyRow.appendChild(consentButton);
      }
      setPanel.appendChild(privacyRow);
    }

    setPanel.appendChild(el('div', 'spacer'));
    var stats = [
      [T('totalRuns'), d.runs], [T('best'), U.fmt(d.best)],
      [T('combo'), d.bestCombo], [T('nodes'), U.fmt(d.totalNodes)],
      [T('perfect'), U.fmt(d.perfects)], [T('totalScore'), U.fmt(d.totalScore)]
    ];
    stats.forEach(function (s) {
      var r = el('div', 'stat-row');
      r.innerHTML = '<span>' + s[0] + '</span><b>' + s[1] + '</b>';
      setPanel.appendChild(r);
    });
    setPanel.appendChild(el('div', 'spacer'));
    var rb = btn(resetArmed ? T('confirm') : T('reset'), 'ghost', function () {
      if (!resetArmed) { resetArmed = 1; renderSettings(); setTimeout(function () { resetArmed = 0; }, 4000); return; }
      Save.resetProgress();
      location.reload();
    });
    if (resetArmed) rb.style.borderColor = '#ff5c8a', rb.style.color = '#ff9db8';
    setPanel.appendChild(rb);
    setPanel.appendChild(el('div', 'spacer'));
    setPanel.appendChild(btn(T('back'), 'ghost', function () { toMenu(); }));

    var cap = window.Capacitor;
    var plat = (Ads.isNative && cap && cap.getPlatform) ? cap.getPlatform().toUpperCase() : (Ads.isNative ? 'NATIVE' : 'WEB');
    var v = el('div', 'foot', 'VOIDLINE v1.0 · ' + plat);
    setPanel.appendChild(v);
  }

  function openPrivacy() {
    var dialog = el('dialog', 'choice-dialog privacy-dialog');
    dialog.setAttribute('aria-label', T('privacy'));
    var frame = el('iframe');
    frame.src = 'privacy.html#' + I18N.lang;
    frame.title = T('privacy');
    dialog.append(frame, btn(T('back'), 'ghost', function () { dialog.close(); }));
    dialog.addEventListener('close', function () { dialog.remove(); });
    document.body.appendChild(dialog);
    dialog.showModal();
  }

  /* ---------------- flow ---------------- */
  function startRun() {
    hideAll();
    Ads.preloadBreak(1);
    Audio2.unlock();
    Input.flush();
    Game.start();
  }
  function toMenu() {
    Game.toMenu();
    layers.menu.refresh();
    show('menu');
  }
  function openShop() { renderShop(); show('shop'); }
  function openMissions() { renderMissions(); show('missions'); }
  function openSettings() { renderSettings(); show('settings'); }

  function onDeath() {
    Missions.ensure();
    Ads.preloadBreak(0);
    if (Game.st.deathCause === 'quit') {
      renderGameOver(); show('over');
      return;
    }
    setTimeout(function () {
      if (Game.st.mode !== 'dead') return;
      renderGameOver(); show('over');
    }, 850);
  }

  function init(rootEl) {
    root = rootEl;
    buildHud();
    buildMenu(); buildPause(); buildGameOver(); buildShop(); buildMissions(); buildSettings();

    Game.on('death', onDeath);
    Game.on('toast', toast);
    Game.on('od', function (on) { if (on) Missions.countOD(); });
    Game.on('biome', function (b) { toast(b.name, b.h); });
    Game.on('revive', function () { hideAll(); });

    Input.emitPause = function () {
      if (Game.st.mode === 'play') pauseGame();
      else if (Game.st.mode === 'pause') { Game.resume(); hideAll(); }
      else if (visible && visible !== 'menu' && visible !== 'over') toMenu();
    };
    Input.emitAction = function () { Game.activateOD(); };
    Input.emitMenuPrimary = function () {
      if (visible === 'menu' || visible === 'over') { startRun(); return true; }
      if (visible === 'pause') { Game.resume(); hideAll(); return true; }
      return false;
    };
    Input.emitRetry = function () {
      if (visible === 'over' || visible === 'pause') { startRun(); return true; }
      return false;
    };

    Haptics.enabled = !!Save.d.haptics;
    Audio2.setSfx(!!Save.d.sound);
    Audio2.setMusic(!!Save.d.music);

    layers.menu.refresh();
    show('menu');
  }

  return { init: init, updateHud: updateHud, toast: toast, toMenu: toMenu, get visible() { return visible; } };
})();
