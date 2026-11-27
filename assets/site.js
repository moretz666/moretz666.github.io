/* Общий скрипт сайта: тема, язык, шапка, появление при прокрутке, медиа, просмотр, архив. */
(function () {
  var root = document.documentElement;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var lang = function () { return root.getAttribute('data-lang') || 'ru'; };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  function pad(i) { return (i < 10 ? '0' : '') + i; }

  /* ---------- Тема: авто по времени (день 7:00–19:00), день или ночь ---------- */
  var tb = $('#theme-btn');
  var ICON = {
    auto: '<svg viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.2"/><path d="M7 1.5a5.5 5.5 0 0 1 0 11z" fill="currentColor"/></svg>',
    light: '<svg viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="2.6" stroke="currentColor" stroke-width="1.2"/><path d="M7 .8v1.8M7 11.4v1.8M.8 7h1.8M11.4 7h1.8M2.6 2.6l1.3 1.3M10.1 10.1l1.3 1.3M2.6 11.4l1.3-1.3M10.1 3.9l1.3-1.3" stroke="currentColor" stroke-width="1.2"/></svg>',
    dark: '<svg viewBox="0 0 14 14" fill="none"><path d="M11.8 8.6A5.2 5.2 0 0 1 5.4 2.2 5.2 5.2 0 1 0 11.8 8.6z" stroke="currentColor" stroke-width="1.2"/></svg>'
  };
  var LABEL = { ru: { auto: 'Авто', light: 'День', dark: 'Ночь' }, en: { auto: 'Auto', light: 'Day', dark: 'Night' } };
  var TITLE = { ru: 'Тема: авто включает тёмную с 19:00 до 7:00', en: 'Theme: auto turns dark from 7 pm to 7 am' };
  function timeTheme() { var h = new Date().getHours(); return (h >= 7 && h < 19) ? 'light' : 'dark'; }
  function applyTheme() {
    var mode = root.getAttribute('data-mode') || 'auto';
    root.setAttribute('data-theme', mode === 'auto' ? timeTheme() : mode);
    if (!tb) return;
    tb.innerHTML = ICON[mode] + '<span>' + LABEL[lang()][mode] + '</span>';
    tb.title = TITLE[lang()];
    tb.setAttribute('aria-label', TITLE[lang()] + '. ' + LABEL[lang()][mode]);
  }
  if (tb) tb.addEventListener('click', function () {
    var order = ['auto', 'light', 'dark'], m = root.getAttribute('data-mode') || 'auto';
    var n = order[(order.indexOf(m) + 1) % 3];
    root.setAttribute('data-mode', n); store.set('site-theme', n); applyTheme();
  });
  setInterval(function () { if ((root.getAttribute('data-mode') || 'auto') === 'auto') applyTheme(); }, 60000);

  /* ---------- Язык ---------- */
  var langBtns = $$('[data-set-lang]');
  function applyLang() {
    var l = lang();
    langBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-set-lang') === l ? 'true' : 'false'); });
    var t = root.getAttribute('data-title-' + l); if (t) document.title = t;
    root.lang = l;
    buildToc(); applyTheme(); updateNow(true);
  }
  langBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var l = b.getAttribute('data-set-lang'); if (l === lang()) return;
      var main = $('main'); main.style.transition = 'opacity .18s ease'; main.style.opacity = '0';
      setTimeout(function () { root.setAttribute('data-lang', l); store.set('site-lang', l); applyLang(); main.style.opacity = '1'; }, 180);
    });
  });

  /* ---------- Оглавление кейса ---------- */
  var chapters = $$('.ch[data-ru]');
  function buildToc() {
    var ol = $('#toc-list'); if (!ol) return;
    ol.innerHTML = '';
    chapters.forEach(function (c, i) {
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = '#' + c.id;
      a.innerHTML = '<span class="num">' + pad(i + 1) + '</span><span></span>';
      a.lastChild.textContent = c.getAttribute('data-' + lang()) || c.getAttribute('data-ru');
      li.appendChild(a); ol.appendChild(li);
    });
  }

  /* ---------- Медиа ---------- */
  function markLoaded(f) { f.classList.add('loaded'); }
  $$('.m img').forEach(function (img) {
    var f = img.closest('.m');
    if (img.complete && img.naturalWidth) markLoaded(f);
    else { img.addEventListener('load', function () { markLoaded(f); }); img.addEventListener('error', function () { img.remove(); }); }
  });
  // Видео и Vimeo грузятся, только когда подходят к экрану, и играют, только пока видны
  var lazy = $$('.m video[data-src], .m iframe[data-src]');
  function startMedia(el) {
    if (el.getAttribute('src')) return;
    var f = el.closest('.m');
    if (el.tagName === 'IFRAME') { el.addEventListener('load', function () { markLoaded(f); }); }
    else { el.addEventListener('loadeddata', function () { markLoaded(f); }); }
    el.src = el.getAttribute('data-src');
  }
  if ('IntersectionObserver' in window) {
    var lio = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        var el = en.target;
        if (en.isIntersecting) { startMedia(el); if (el.tagName === 'VIDEO' && !reduce) { var p = el.play(); if (p && p.catch) p.catch(function () {}); } }
        else if (el.tagName === 'VIDEO') el.pause();
      });
    }, { rootMargin: '300px 0px', threshold: 0 });
    lazy.forEach(function (el) { lio.observe(el); });
  } else lazy.forEach(startMedia);

  /* ---------- Просмотр изображений ---------- */
  var lb = $('#lb'), lbImg = $('#lb-img'), lbN = $('#lb-n'), cur = -1, lastFocus = null;
  function zoomable() { return $$('.m.loaded img').filter(function (i) { return !i.closest('a'); }); }
  function show(i) {
    var list = zoomable(); if (!list.length) return;
    cur = (i + list.length) % list.length;
    var im = list[cur];
    lbImg.src = im.getAttribute('data-full') || im.currentSrc || im.src; lbImg.alt = im.alt;
    lbN.textContent = (cur + 1) + ' / ' + list.length;
  }
  function closeLb() { lb.classList.remove('open'); if (lastFocus) lastFocus.focus(); }
  if (lb) {
    document.addEventListener('click', function (e) {
      var img = e.target.closest('.m.loaded img'); if (!img || img.closest('a')) return;
      lastFocus = document.activeElement; show(zoomable().indexOf(img)); lb.classList.add('open'); $('#lb-x').focus();
    });
    $('#lb-x').addEventListener('click', closeLb);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    lbImg.addEventListener('click', function () { show(cur + 1); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLb(); if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1);
    });
  }

  /* ---------- Появление при прокрутке (по положению: элемент под clip-path наблюдатель не видит) ---------- */
  var pending = $$('.rv-m,.rv-t');
  if (reduce) pending.forEach(function (e) { e.classList.add('in'); });
  else {
    var revealCheck = function () {
      var lim = window.innerHeight * 0.92;
      pending = pending.filter(function (e) {
        if (e.offsetParent === null && !e.closest('.ai')) return true;
        if (e.getBoundingClientRect().top < lim) { e.classList.add('in'); return false; }
        return true;
      });
    };
    var rvT = false, onRv = function () { if (!rvT) { rvT = true; requestAnimationFrame(function () { rvT = false; revealCheck(); }); } };
    window.addEventListener('scroll', onRv, { passive: true }); window.addEventListener('resize', onRv);
    window.__reveal = revealCheck;
    revealCheck();
  }

  /* ---------- Шапка: прячется при прокрутке вниз, текущая глава по центру, тёмный тон главы ---------- */
  var hdr = $('#hdr'), now = $('#now'), nowN = $('#now-n'), nowT = $('#now-t');
  var toneSecs = $$('[data-tone="dark"]');
  var lastY = window.scrollY, ticking = false, curIdx = -2;
  function updateNow(force) {
    if (now && chapters.length) {
      var y = window.innerHeight * 0.35, idx = -1;
      chapters.forEach(function (c, i) { if (c.getBoundingClientRect().top < y) idx = i; });
      if (idx !== curIdx || force) {
        curIdx = idx;
        if (idx < 0) now.classList.remove('on');
        else { nowN.textContent = pad(idx + 1); nowT.textContent = chapters[idx].getAttribute('data-' + lang()) || chapters[idx].getAttribute('data-ru'); now.classList.add('on'); }
      }
    }
    var mid = window.innerHeight * 0.5, dark = false;
    toneSecs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top < mid && r.bottom > mid) dark = true; });
    root.classList.toggle('tone-dark', dark);
  }
  function onScroll() {
    var y = window.scrollY;
    if (hdr && !(lb && lb.classList.contains('open'))) hdr.classList.toggle('is-hidden', y > lastY && y > 240);
    lastY = y; updateNow(false); ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  if (hdr) hdr.addEventListener('focusin', function () { hdr.classList.remove('is-hidden'); });

  /* ---------- Счётчики в итогах ---------- */
  if ('IntersectionObserver' in window && !reduce) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return; cio.unobserve(en.target);
        var el = en.target, to = +el.getAttribute('data-count'), t0 = null;
        function tick(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); }
        el.textContent = '0'; requestAnimationFrame(tick);
      });
    }, { threshold: 0.4 });
    $$('[data-count]').forEach(function (c) { if (c.getBoundingClientRect().top > window.innerHeight) cio.observe(c); });
  }

  /* ---------- Фильтр архива ---------- */
  var fbtns = $$('[data-filter]');
  if (fbtns.length) {
    var items = $$('.ai');
    function setFilter(tag) {
      fbtns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filter') === tag ? 'true' : 'false'); });
      items.forEach(function (it) {
        var tags = (it.getAttribute('data-tags') || '').split('|');
        it.hidden = !(tag === '*' || tags.indexOf(tag) > -1);
      });
      if (window.__reveal) window.__reveal();
      if (history.replaceState) history.replaceState(null, '', tag === '*' ? location.pathname : '#' + encodeURIComponent(tag));
    }
    fbtns.forEach(function (b) { b.addEventListener('click', function () { setFilter(b.getAttribute('data-filter')); }); });
    var h = decodeURIComponent((location.hash || '').slice(1));
    if (h && fbtns.some(function (b) { return b.getAttribute('data-filter') === h; })) setFilter(h);
  }

  applyLang(); updateNow(true);
})();
