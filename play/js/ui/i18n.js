var I18N = (function () {
  var S = {
    en: {
      tap: 'TAP', play: 'PLAY', shop: 'SKINS', missions: 'DAILY', settings: 'OPTIONS',
      best: 'BEST', score: 'SCORE', combo: 'MAX COMBO', nodes: 'NODES', orbs: 'ORBS',
      perfect: 'PERFECT', sector: 'SECTOR', coins: 'EARNED', again: 'RETRY',
      menu: 'MENU', revive: 'CONTINUE', reviveSub: 'WATCH AD',
      ageTitle: 'Age check', agePrompt: 'Enter your birth month and year.',
      ageSave: 'Confirm', ageSkip: 'Skip', ageInvalid: 'Enter a valid month and year.',
      privacy: 'Privacy policy', adEnable: 'Allow ads', adDisable: 'Turn off ads',
      adConsentTitle: 'Advertising',
      adConsentText: 'If you allow ads, Yandex may use device and connection information and ad interactions to serve and measure ads. You may see a banner in the menu and ads between runs. You can decline or turn ads off in Options and keep playing.',
      adConsentAllow: 'Allow', adConsentDecline: 'Decline', adLoading: 'Loading ad…',
      adUnavailable: 'The ad is unavailable. Try again later or start a new run.',
      adBreakNote: 'An ad may play after you leave these results.',
      adSimulation: 'Ad preview', adSimulationText: 'This browser preview simulates a rewarded ad.',
      doubleSub: 'WATCH AD', double: 'DOUBLE COINS', newbest: 'NEW RECORD',
      paused: 'PAUSED', resume: 'RESUME', quit: 'QUIT RUN',
      tut1: 'TAP TO RELEASE FROM THE ORBIT',
      tut1Desk: 'SPACE OR CLICK TO RELEASE',
      tut2: 'YOU RE-ATTACH AUTOMATICALLY',
      tut3: 'THE VOID RISES — NEVER STOP CLIMBING',
      sound: 'SOUND FX', music: 'MUSIC', shake: 'SCREEN SHAKE', haptics: 'VIBRATION',
      language: 'LANGUAGE', mobileControls: 'TAP TO LAUNCH · OD FOR OVERDRIVE',
      equipped: 'EQUIPPED', equip: 'EQUIP', locked: 'LOCKED', buy: 'BUY',
      needBest: 'BEST {v}', needCombo: 'COMBO {v}', needBiome: 'SECTOR {v}',
      streak: 'DAY STREAK', allDone: 'ALL DONE — COME BACK TOMORROW',
      totalRuns: 'RUNS', totalScore: 'TOTAL', reset: 'RESET PROGRESS',
      confirm: 'TAP AGAIN TO CONFIRM', back: 'BACK', freeCoins: 'FREE COINS',
      subtitle: 'ORBITAL ESCAPE', deathVoid: 'CONSUMED BY THE VOID',
      deathSpike: 'IMPALED', deathMine: 'DETONATED', deathSaw: 'SHREDDED',
      deathBeam: 'VAPORIZED', od: 'OVERDRIVE', odReady: 'READY'
    },
    ru: {
      tap: 'ТАП', play: 'ИГРАТЬ', shop: 'СКИНЫ', missions: 'ЗАДАНИЯ', settings: 'НАСТРОЙКИ',
      best: 'РЕКОРД', score: 'ОЧКИ', combo: 'МАКС КОМБО', nodes: 'УЗЛЫ', orbs: 'СФЕРЫ',
      perfect: 'ИДЕАЛЬНЫХ', sector: 'СЕКТОР', coins: 'ПОЛУЧЕНО', again: 'ЗАНОВО',
      menu: 'МЕНЮ', revive: 'ПРОДОЛЖИТЬ', reviveSub: 'СМОТРЕТЬ РЕКЛАМУ',
      ageTitle: 'Проверка возраста', agePrompt: 'Укажите месяц и год рождения.',
      ageSave: 'Подтвердить', ageSkip: 'Пропустить', ageInvalid: 'Укажите действительные месяц и год.',
      privacy: 'Конфиденциальность', adEnable: 'Разрешить рекламу', adDisable: 'Отключить рекламу',
      adConsentTitle: 'Реклама',
      adConsentText: 'Если вы разрешите рекламу, Яндекс может использовать сведения об устройстве и подключении и данные о взаимодействии с объявлениями для показа и измерения рекламы. Может появиться баннер в меню и реклама между забегами. Можно отказаться или отключить рекламу в настройках и продолжить играть.',
      adConsentAllow: 'Разрешить', adConsentDecline: 'Отказаться', adLoading: 'Загружаем рекламу…',
      adUnavailable: 'Реклама недоступна. Попробуйте позже или начните новый забег.',
      adBreakNote: 'После выхода с экрана результатов может показаться реклама.',
      adSimulation: 'Пробный показ', adSimulationText: 'Браузер имитирует рекламу с вознаграждением.',
      doubleSub: 'СМОТРЕТЬ РЕКЛАМУ', double: 'УДВОИТЬ МОНЕТЫ', newbest: 'НОВЫЙ РЕКОРД',
      paused: 'ПАУЗА', resume: 'ПРОДОЛЖИТЬ', quit: 'ВЫЙТИ',
      tut1: 'ТАП — ОТРЫВ ОТ ОРБИТЫ',
      tut2: 'ЗАХВАТ УЗЛА ПРОИСХОДИТ САМ',
      tut3: 'ПУСТОТА ПОДНИМАЕТСЯ — НЕ ОСТАНАВЛИВАЙСЯ',
      sound: 'ЗВУКИ', music: 'МУЗЫКА', shake: 'ТРЯСКА ЭКРАНА', haptics: 'ВИБРАЦИЯ',
      language: 'ЯЗЫК', mobileControls: 'ТАП — ОТРЫВ · OD — ОВЕРДРАЙВ',
      equipped: 'НАДЕТО', equip: 'НАДЕТЬ', locked: 'ЗАКРЫТО', buy: 'КУПИТЬ',
      needBest: 'РЕКОРД {v}', needCombo: 'КОМБО {v}', needBiome: 'СЕКТОР {v}',
      streak: 'ДНЕЙ ПОДРЯД', allDone: 'ВСЁ ВЫПОЛНЕНО — ЗАХОДИ ЗАВТРА',
      totalRuns: 'ЗАБЕГОВ', totalScore: 'ВСЕГО', reset: 'СБРОСИТЬ ПРОГРЕСС',
      confirm: 'НАЖМИ ЕЩЁ РАЗ', back: 'НАЗАД', freeCoins: 'МОНЕТЫ БЕСПЛАТНО',
      subtitle: 'ОРБИТАЛЬНЫЙ ПОБЕГ', deathVoid: 'ПОГЛОЩЁН ПУСТОТОЙ',
      deathSpike: 'ПРОНЗЁН', deathMine: 'ПОДОРВАН', deathSaw: 'РАЗРЕЗАН',
      deathBeam: 'ИСПАРЁН', od: 'ОВЕРДРАЙВ', odReady: 'ГОТОВ'
    }
  };
  var lang = Save.d.lang;
  if (!lang) {
    lang = (navigator.language || 'en').toLowerCase().indexOf('ru') === 0 ? 'ru' : 'en';
    var l2 = (navigator.language || '').toLowerCase();
    if (/^(uk|be|kk|ky|hy|az|uz|tg|mo)/.test(l2)) lang = 'ru';
  }
  function t(k, v) {
    var s = (S[lang] && S[lang][k]) || S.en[k] || k;
    return v === undefined ? s : s.replace('{v}', v);
  }
  var locked = false;
  return {
    t: t,
    get lang() { return lang; },
    get locked() { return locked; },
    set locked(v) { locked = !!v; },
    set: function (l) { lang = l; Save.d.lang = l; Save.save(); }
  };
})();
