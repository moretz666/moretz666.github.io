/* «Ещё из этого проекта» - два прототипа просмотра (2026-11-28)
   ?pv=strip (по умолчанию) - работа крупно + лента превью проекта снизу.
   ?pv=drawer - шторка проекта: название, год, строка о проекте, крупно выбранная работа и сетка всех работ.
   Перехватывает window.openArchiveMedia (её вызывают холст на главной и страница /archive/). */
(function () {
  var MODE = (new URLSearchParams(location.search).get('pv') || 'drawer').toLowerCase() === 'strip' ? 'strip' : 'drawer';   // выбрана шторка (Никита, 2026-11-28)
  // Строка о проекте - только то, что уже есть на сайте. Пусто = Никита допишет.
  var META = {
    'OceaniQ': { y: '2025-2026', ru: 'Премиальный девелопер на Бали', en: 'Premium developer in Bali' },
    'MARSO.STUDIO': { y: '2021-2025', ru: 'Студия дизайна интерьера', en: 'Interior design studio' },
    'Чайный цех': { y: '2026', ru: 'Айдентика и материалы для B2B-производителя чая', en: 'Identity and materials for a B2B tea producer' }
  };
  var lang = function () { return document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'ru'; };

  var ALL = null;
  function collect() {
    if (ALL) return ALL;
    var d = document.getElementById('arc-data');
    if (d) { try { ALL = JSON.parse(d.textContent).map(function (it) { return { src: it.media || it.l || it.s, thumb: it.s, kind: it.kind || 'image', p: it.p }; }); return ALL; } catch (e) {} }
    ALL = [].map.call(document.querySelectorAll('.gallery-tile'), function (a) {
      var m = a.querySelector('img,video');
      return { src: a.getAttribute('href'), thumb: m ? (m.getAttribute('poster') || m.getAttribute('src')) : '', kind: a.dataset.kind || 'image', p: a.dataset.project };
    });
    return ALL;
  }

  // ---------- разметка ----------
  var box = document.createElement('div');
  box.className = 'pv pv--' + MODE; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
  box.innerHTML = MODE === 'strip'
    ? '<div class="pv-top"><span class="pv-name"></span><span class="pv-cnt"></span><button class="pv-x" type="button" aria-label="Закрыть"><span data-l="ru">Закрыть</span><span data-l="en">Close</span></button></div>' +
      '<div class="pv-stage"><button class="pv-arr pv-prev" type="button" aria-label="Назад">←</button><div class="pv-media"></div><button class="pv-arr pv-next" type="button" aria-label="Вперёд">→</button></div>' +
      '<div class="pv-strip"></div>'
    : '<div class="pv-back"></div><aside class="pv-panel"><div class="pv-head"><div><div class="pv-name"></div><div class="pv-sub"></div></div>' +
      '<button class="pv-x" type="button" aria-label="Закрыть"><span data-l="ru">Закрыть</span><span data-l="en">Close</span></button></div>' +
      '<div class="pv-stage"><button class="pv-arr pv-prev" type="button" aria-label="Назад">←</button><div class="pv-media"></div><button class="pv-arr pv-next" type="button" aria-label="Вперёд">→</button></div>' +
      '<div class="pv-meta"><span class="pv-cnt"></span><span class="pv-more"><span data-l="ru">Ещё из проекта</span><span data-l="en">More from the project</span></span></div>' +
      '<div class="pv-grid"></div></aside>';
  document.body.appendChild(box);
  var $ = function (s) { return box.querySelector(s); };
  var media = $('.pv-media'), list = MODE === 'strip' ? $('.pv-strip') : $('.pv-grid');

  var items = [], cur = 0, lastFocus = null;
  function el(it, big) {
    if (it.kind === 'video') { var v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', ''); if (it.thumb) v.poster = it.thumb; v.src = big ? it.src : it.src; return v; }
    var i = document.createElement('img'); i.alt = it.p; i.decoding = 'async'; i.src = big ? it.src : it.thumb; return i;
  }
  function show(i, dir) {
    cur = (i + items.length) % items.length;
    var it = items[cur], node = el(it, true);
    node.className = 'pv-m in' + (dir ? (dir > 0 ? ' from-r' : ' from-l') : '');
    var old = media.firstChild;
    if (old) { old.className = 'pv-m out' + (dir ? (dir > 0 ? ' to-l' : ' to-r') : ''); setTimeout(function () { if (old.parentNode) old.remove(); }, 450); }
    media.appendChild(node); requestAnimationFrame(function () { node.classList.remove('from-r', 'from-l'); });
    $('.pv-cnt').textContent = String(cur + 1).padStart(2, '0') + ' / ' + String(items.length).padStart(2, '0');
    [].forEach.call(list.children, function (t, k) { t.classList.toggle('on', k === cur); if (k === cur && t.scrollIntoView && MODE === 'strip') t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: dir ? 'smooth' : 'auto' }); });
    box.classList.toggle('single', items.length < 2);
  }
  function open(src, kind, label) {
    var all = collect();
    items = all.filter(function (x) { return x.p === label; });
    if (!items.length) items = [{ src: src, thumb: src, kind: kind, p: label }];
    var k = items.findIndex(function (x) { return x.src === src || x.thumb === src; });
    $('.pv-name').textContent = label;
    var sub = $('.pv-sub'), m = META[label];
    if (sub) sub.textContent = m ? (m[lang()] + (m.y ? ' · ' + m.y : '')) : '';
    list.innerHTML = '';
    items.forEach(function (it, n) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pv-t'; b.setAttribute('aria-label', label + ' ' + (n + 1));
      var t = el(it, false); if (t.tagName === 'VIDEO') { t.removeAttribute('autoplay'); t.autoplay = false; t.preload = 'metadata'; }
      b.appendChild(t); b.addEventListener('click', function () { show(n, n > cur ? 1 : -1); }); list.appendChild(b);
    });
    media.innerHTML = '';
    lastFocus = document.activeElement;
    box.classList.add('open'); document.documentElement.classList.add('pv-lock');
    show(k < 0 ? 0 : k, 0);
    setTimeout(function () { $('.pv-x').focus({ preventScroll: true }); }, 50);
  }
  function close() {
    box.classList.remove('open'); document.documentElement.classList.remove('pv-lock');
    setTimeout(function () { media.innerHTML = ''; }, 400);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  $('.pv-x').addEventListener('click', close);
  $('.pv-prev').addEventListener('click', function () { show(cur - 1, -1); });
  $('.pv-next').addEventListener('click', function () { show(cur + 1, 1); });
  if (MODE === 'drawer') $('.pv-back').addEventListener('click', close);
  else box.addEventListener('click', function (e) { if (e.target === box || e.target === $('.pv-stage')) close(); });
  document.addEventListener('keydown', function (e) {
    if (!box.classList.contains('open')) return;
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') show(cur + 1, 1); else if (e.key === 'ArrowLeft') show(cur - 1, -1);
  });
  // свайп по работе
  var sx = null;
  $('.pv-stage').addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  $('.pv-stage').addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); });

  window.openArchiveMedia = open;
})();
