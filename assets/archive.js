/* ===== 07 Архив: свободное поле работ (v1, 2026-11-28) =====
   Карточки на трёх глубинах медленно плывут влево по кругу, каждая со своим покачиванием.
   Курсор даёт параллакс, поле можно тянуть мышью или пальцем (с инерцией).
   Наведение: карточка выходит вперёд, остальные отступают, у курсора - название проекта.
   Клик - просмотр крупно. Данные - <script id="arc-data"> (собирает build.py из Исходники/Архив). */
(function () {
  if ((new URLSearchParams(location.search).get('arc') || 'grid').toLowerCase() !== 'float') return;  // прототипы v2 - archive2.js
  var field = document.getElementById('arc-field'), data = document.getElementById('arc-data');
  if (!field || !data) return;
  var items = []; try { items = JSON.parse(data.textContent); } catch (e) { return; }
  if (!items.length) return;
  var sec = field.closest('.arc') || field;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = window.matchMedia('(hover: none)').matches;
  var lang = function () { return document.documentElement.getAttribute('data-lang') || 'ru'; };

  // детерминированный «случай», чтобы раскладка не прыгала между загрузками
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  var DEPTH = { 1: { w: [220, 280], sp: 1, amp: 12, par: 34 }, 2: { w: [155, 195], sp: .62, amp: 9, par: 20 }, 3: { w: [105, 135], sp: .36, amp: 6, par: 10 } };
  var tip = document.createElement('div'); tip.className = 'arc-tip'; field.appendChild(tip);
  var hint = document.createElement('div'); hint.className = 'arc-hint';
  hint.innerHTML = '<span data-l="ru">Тяните поле · наведите на работу</span><span data-l="en">Drag the field · hover a piece</span>';
  field.appendChild(hint);

  var cards = items.map(function (it, i) {
    var el = document.createElement('figure'); el.className = 'arc-card';
    var d = i % 10 < 3 ? 1 : (i % 10 < 7 ? 2 : 3);           // 30 % близко, 40 % середина, 30 % далеко
    el.setAttribute('data-d', d);
    el.innerHTML = '<span class="in-c"><img alt="" loading="lazy" decoding="async"></span>';
    var img = el.querySelector('img'); img.src = it.s; img.alt = it.p;
    el.style.transitionDelay = (0.04 * (i % 12)).toFixed(2) + 's';
    return { el: el, it: it, d: d, r: rng(i * 7919 + 17), x: 0, y: 0, w: 0, h: 0, ph: 0, fq: 0 };
  });
  cards.sort(function (a, b) { return b.d - a.d; }).forEach(function (c) { field.appendChild(c.el); }); // дальние ниже в DOM

  var W = 0, H = 0, WW = 0, k = 1;
  function layout() {
    W = field.clientWidth; H = field.clientHeight;
    k = Math.max(.55, Math.min(1.2, W / 1440));
    WW = Math.max(W + 600 * k, cards.length * 62 * k * H / 900);   // ширина мира растёт с числом работ
    var placed = [], R = rng(20261128);
    cards.forEach(function (c) {
      var D = DEPTH[c.d], ratio = c.it.h / c.it.w;
      c.w = Math.round((D.w[0] + c.r() * (D.w[1] - D.w[0])) * k * (ratio > 1.3 ? .86 : 1));
      c.h = Math.round(c.w * ratio);
      if (c.h > H * .55) { c.h = Math.round(H * .55); c.w = Math.round(c.h / ratio); }
      // лучший из кандидатов: дальше всего от уже поставленных (своя глубина важнее)
      var best = null, bestD = -Infinity;
      for (var t = 0; t < 90; t++) {
        var x = R() * WW, y = H * .06 + R() * (H * .88 - c.h), md = 1e9;
        for (var j = 0; j < placed.length; j++) {
          var p = placed[j], dx = Math.abs(x + c.w / 2 - p.cx); dx = Math.min(dx, WW - dx);
          var dy = y + c.h / 2 - p.cy, dist = Math.sqrt(dx * dx + dy * dy) - (c.w + p.w) * .55;
          if (p.d !== c.d) dist = dist * 1.4 + 20;
          if (dist < md) md = dist;
        }
        if (md > bestD) { bestD = md; best = [x, y]; }
      }
      c.x = best[0]; c.y = best[1];
      placed.push({ cx: c.x + c.w / 2, cy: c.y + c.h / 2, w: c.w, d: c.d });
      c.ph = c.r() * Math.PI * 2; c.fq = .7 + c.r() * .6;
      c.el.style.width = c.w + 'px'; c.el.querySelector('.in-c').style.height = c.h + 'px';
    });
  }

  // ---- состояние движения ----
  var off = 0, vel = 0, base = reduce ? 0 : 16, mx = 0, my = 0, cx = 0, cy = 0, hovered = null, last = 0, raf = 0, visible = false;
  var drag = null;

  function frame(now) {
    raf = 0;
    var dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    var target = hovered ? 0 : base;                                   // при наведении поле замирает
    if (!drag) { vel += (target - vel) * Math.min(1, dt * 2.2); off += vel * dt * k; }
    cx += (mx - cx) * Math.min(1, dt * 3); cy += (my - cy) * Math.min(1, dt * 3);
    var tt = now / 1000;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], D = DEPTH[c.d];
      var x = c.x - off * D.sp; x = ((x % WW) + WW) % WW; if (x > W + 40) x -= WW; // по кругу, за краем не видно
      x -= cx * D.par * k;
      var y = c.y - cy * D.par * .6 * k + (reduce ? 0 : Math.sin(tt * .55 * c.fq + c.ph) * D.amp * k);
      var rot = reduce ? 0 : Math.sin(tt * .32 * c.fq + c.ph * 1.7) * (c.d === 1 ? 1.6 : 1.1);
      c.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + (c === hovered ? 0 : rot).toFixed(2) + 'deg)';
    }
    if (visible) raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

  // ---- курсор, наведение, перетаскивание ----
  function local(e) { var r = field.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, r: r }; }
  function setHover(c) {
    if (hovered === c) return;
    if (hovered) hovered.el.classList.remove('on');
    hovered = c;
    if (c) { c.el.classList.add('on'); field.classList.add('hov'); tip.textContent = c.it.p; tip.classList.add('on'); }
    else { field.classList.remove('hov'); tip.classList.remove('on'); }
  }
  field.addEventListener('pointermove', function (e) {
    var p = local(e);
    mx = (p.x / p.r.width - .5) * 2; my = (p.y / p.r.height - .5) * 2;
    if (drag) {
      var dx = e.clientX - drag.x; drag.moved = drag.moved || Math.abs(dx) > 5;
      off -= dx / k * 1.1; drag.v = -dx / Math.max(.008, (e.timeStamp - drag.t) / 1000) / k; drag.x = e.clientX; drag.t = e.timeStamp;
      if (drag.moved) setHover(null);
      return;
    }
    if (e.pointerType === 'mouse') {
      var card = e.target.closest && e.target.closest('.arc-card');
      setHover(card ? cards.filter(function (c) { return c.el === card; })[0] : null);
      tip.style.transform = 'translate3d(' + (p.x + 16) + 'px,' + (p.y + 18) + 'px,0)';
    }
  });
  field.addEventListener('pointerleave', function () { mx = my = 0; if (!drag) setHover(null); });
  field.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    drag = { x: e.clientX, t: e.timeStamp, v: 0, moved: false, target: e.target };
    field.classList.add('drag');
    try { field.setPointerCapture(e.pointerId); } catch (_) {}
  });
  function end(e) {
    if (!drag) return;
    var d = drag; drag = null; field.classList.remove('drag');
    if (d.moved) { vel = Math.max(-1800, Math.min(1800, d.v)); return; }   // инерция
    var card = d.target.closest && d.target.closest('.arc-card');
    if (card) open(cards.filter(function (c) { return c.el === card; })[0]);
  }
  field.addEventListener('pointerup', end);
  field.addEventListener('pointercancel', function () { drag = null; field.classList.remove('drag'); });

  // ---- просмотр крупно ----
  var view = document.createElement('div'); view.className = 'arc-view'; view.setAttribute('role', 'dialog'); view.setAttribute('aria-modal', 'true');
  view.innerHTML = '<span class="cap"></span><span class="x"><span data-l="ru">Закрыть · Esc</span><span data-l="en">Close · Esc</span></span><img alt="">';
  document.body.appendChild(view);
  var vImg = view.querySelector('img'), vCap = view.querySelector('.cap');
  function open(c) { if (!c) return;
    if (c.it.media && window.openArchiveMedia) { window.openArchiveMedia(c.it.media, c.it.kind, c.it.p); setHover(null); return; }
    vImg.src = c.it.l || c.it.s; vImg.alt = c.it.p; vCap.textContent = c.it.p; view.classList.add('open'); setHover(null); }
  function close() { view.classList.remove('open'); }
  view.addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  // ---- запуск ----
  layout(); start();
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 150); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { visible = e.isIntersecting; if (visible) { sec.classList.add('in'); start(); } });
    }, { rootMargin: '120px 0px' }).observe(field);
  } else { visible = true; sec.classList.add('in'); start(); }
  if (touch) base = reduce ? 0 : 12;
})();
