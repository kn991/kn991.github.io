/* Cosmetics. Unlocks are the coin sink that gives ad-watching a purpose. */
var Skins = (function () {
  var LIST = [
    { id: 'pulse', name: 'PULSE', hue: 190, hue2: 220, shape: 'dot', price: 0 },
    { id: 'ember', name: 'EMBER', hue: 20, hue2: 45, shape: 'dot', price: 150 },
    { id: 'toxin', name: 'TOXIN', hue: 120, hue2: 80, shape: 'poly', sides: 5, price: 250 },
    { id: 'nova', name: 'NOVA', hue: 285, hue2: 320, shape: 'star', price: 400 },
    { id: 'gold', name: 'BULLION', hue: 45, hue2: 30, shape: 'poly', sides: 6, price: 700 },
    { id: 'frost', name: 'FROST', hue: 200, hue2: 165, shape: 'poly', sides: 3, price: 900 },
    { id: 'blood', name: 'CRIMSON', hue: 352, hue2: 15, shape: 'star', price: 1200 },
    { id: 'phase', name: 'PHASE', hue: 300, hue2: 190, shape: 'poly', sides: 8, price: 1800 },
    { id: 'apex', name: 'APEX', hue: 55, hue2: 300, shape: 'star', price: 0, req: { type: 'best', v: 5000 } },
    { id: 'ghost', name: 'REVENANT', hue: 175, hue2: 275, shape: 'poly', sides: 4, price: 0, req: { type: 'combo', v: 60 } },
    { id: 'deep', name: 'DEEP ONE', hue: 240, hue2: 200, shape: 'dot', price: 0, req: { type: 'biome', v: 5 } },
    { id: 'void', name: 'VOIDBORN', hue: 0, hue2: 285, shape: 'star', price: 3000 }
  ];
  function byId(id) { for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return LIST[i]; return LIST[0]; }
  function reqMet(s) {
    if (!s.req) return true;
    var d = Save.d;
    if (s.req.type === 'best') return d.best >= s.req.v;
    if (s.req.type === 'combo') return d.bestCombo >= s.req.v;
    if (s.req.type === 'biome') return d.best > 0 && (d.maxBiome + 1) >= s.req.v;
    return false;
  }
  function owned(id) { return Save.d.owned.indexOf(id) >= 0; }
  function unlockable(s) {
    if (owned(s.id)) return false;
    if (s.req) return reqMet(s);
    return Save.d.coins >= s.price;
  }
  function buy(id) {
    var s = byId(id);
    if (owned(id)) { Save.d.skin = id; Save.save(); return 'equipped'; }
    if (s.req) {
      if (!reqMet(s)) return 'locked';
      Save.d.owned.push(id); Save.d.skin = id; Save.save(); return 'unlocked';
    }
    if (Save.d.coins < s.price) return 'poor';
    Save.d.coins -= s.price; Save.d.owned.push(id); Save.d.skin = id; Save.save();
    return 'bought';
  }
  return {
    list: LIST, byId: byId, owned: owned, buy: buy, reqMet: reqMet, unlockable: unlockable,
    current: function () { return byId(Save.d.skin); }
  };
})();
