(function () {
  var v = document.getElementById('gameplay-preview');
  var b = document.querySelector('.preview-toggle');
  var film = document.querySelector('.film');
  var label = document.querySelector('.film-label');

  if (v && b) {
    function sync() {
      var paused = v.paused;
      b.textContent = paused ? 'Play preview' : 'Pause preview';
      b.setAttribute('aria-label', paused ? 'Play gameplay preview' : 'Pause gameplay preview');
      if (film) film.classList.toggle('paused', paused);
      if (label) {
        label.innerHTML = '<span class="film-dot" aria-hidden="true"></span>' + (paused ? 'PAUSED' : 'IN MOTION');
      }
    }
    function toggle() {
      if (v.paused) v.play().catch(function () {});
      else v.pause();
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) v.pause();
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      toggle();
    });
    if (film) {
      film.addEventListener('click', toggle);
    }
    v.addEventListener('play', sync);
    v.addEventListener('pause', sync);
    sync();
  }

  var meta = document.getElementById('hero-meta');
  if (meta) {
    try {
      var raw = localStorage.getItem('voidline.web.save.v1');
      if (raw) {
        var save = JSON.parse(raw);
        if (save && Number(save.best) > 0) {
          meta.innerHTML = 'Your best in this browser: <strong>' + Number(save.best).toLocaleString('en-US') + '</strong> · Instant resume.';
        }
      }
    } catch (e) {}
  }
})();
