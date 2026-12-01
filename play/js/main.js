/* Bootstrap + main loop. */
(function () {
  var cv = document.getElementById('game');
  var ctx = Gfx.setup(cv);
  Draw.initField();
  World.setSize(Gfx.W, Gfx.H);

  Gfx.onResize = function (w, h) {
    World.setSize(w, h);
    Draw.initField();
    if (Game.st.mode === 'menu') menuScene();
  };

  Input.attach(document.getElementById('stage'));
  Input.onTap(function () {
    Audio2.unlock();
    if (Game.st.mode === 'play') Game.tap();
  });

  UI.init(document.getElementById('ui'));
  Ads.init();

  /* an idle attract scene running behind the menu */
  function menuScene() {
    World.setSize(Gfx.W, Gfx.H);
    var n0 = World.reset(Gfx.W, Gfx.H);
    Player.reset(n0);
    Game.st.camY = Player.p.y - Gfx.H * CFG.CAM_ANCHOR;
    World.voidY = Player.p.y + Gfx.H * 4;
    Game.st.biome = BIOMES[0]; Game.st.biomeIdx = 0;
    Game.st.score = 0; Game.st.displayScore = 0;
  }
  Player.p.hue = Skins.current().hue;
  menuScene();

  var menuTimer = 0;
  function menuAutoplay(dt) {
    // the demo ship plays itself so the title screen is alive
    menuTimer -= dt;
    Player.update(dt);
    if (Player.p.state === 'fly') {
      var got = Player.tryCapture();
      if (got) { World.nodes.forEach(function (n) { }); Player.p.node.pulse = 1; }
      if (Math.random() < .8) FX.trail(Player.p.x, Player.p.y, -Player.p.vx, -Player.p.vy, Player.p.hue, 3 * World.S);
      if (Player.p.flyT > 2.4) { menuScene(); }
    } else if (Player.p.state === 'orbit') {
      if (menuTimer <= 0) {
        // release when the tangent points upward-ish
        var t = Player.tangent();
        if (t.y < -.55) { Player.launch(1); menuTimer = .15; }
      }
      if (Math.random() < .4) FX.trail(Player.p.x, Player.p.y, 0, 0, Player.p.hue, 2.2 * World.S);
    }
    World.update(dt, Game.st.camY, Game.st.t, Player.p.y);
    World.voidY = Player.p.y + Gfx.H * 4;
    Game.st.camY = U.damp(Game.st.camY, Player.p.y - Gfx.H * CFG.CAM_ANCHOR, 5, dt);
    Game.st.t += dt;
    FX.update(dt);
    if (Player.p.y > Game.st.camY + Gfx.H * 1.2) menuScene();
  }

  var last = performance.now(), acc = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    var dt = (now - last) / 1000; last = now;
    if (dt > .06) dt = .06;          // tab-switch guard
    if (dt <= 0) return;
    Gfx.sampleFps(dt);
    Input.update(dt);

    var st = Game.st;
    if (st.mode === 'menu') menuAutoplay(dt);
    else Game.update(dt);

    Draw.frame(ctx, st);
    UI.updateHud(st);
  }
  requestAnimationFrame(loop);

  function autoPause() {
    // must go through the UI so the resume panel is actually reachable
    if (Game.st.mode === 'play' && Input.emitPause) Input.emitPause();
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { autoPause(); Audio2.suspend(); }
    else Audio2.resume();
  });
  window.addEventListener('blur', autoPause);

  // Native app lifecycle + Android hardware back button
  var nativeApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  function handleBack() {
    var dialog = document.querySelector('dialog[open]');
    if (dialog) {
      if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close();
      return;
    }
    if (Ads.busy) return;
    if (Game.st.mode === 'play') { Input.emitPause(); }
    else if (Game.st.mode === 'pause') { Input.emitPause(); }
    else if (UI.visible && UI.visible !== 'menu') UI.toMenu();
    else if (nativeApp) nativeApp.exitApp();
  }
  if (nativeApp) {
    nativeApp.addListener('backButton', handleBack);
    nativeApp.addListener('appStateChange', function (state) {
      if (!state.isActive) { autoPause(); Audio2.suspend(); }
      else Audio2.resume();
    });
  }
})();
