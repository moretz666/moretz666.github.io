/* ===== Архив v2 - два прототипа (2026-11-28) =====
   ?arc=grid (по умолчанию) - бесконечный холст: ровная кладка, тянется во все стороны, «линза» к центру.
   ?arc=cols - колонки-ленты: бегут в разные стороны, ускоряются и наклоняются от прокрутки страницы.
   ?arc=float - старый вариант (archive.js). Данные - <script id="arc-data">. */
(function () {
  var mode = (new URLSearchParams(location.search).get('arc') || 'grid').toLowerCase();
  if (mode === 'float') return;
  var host = document.getElementById('arc-field'), data = document.getElementById('arc-data');
  if (!host || !data) return;
  var items = []; try { items = JSON.parse(data.textContent); } catch (e) { return; }
  if (!items.length) return;
  var sec = host.closest('.arc') || host;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touchOnly = matchMedia('(hover: none)').matches;

  // поле v2 вместо старого
  var field = document.createElement('div'); field.className = 'arc2 ' + (mode === 'cols' ? 'cols' : 'grid');
  host.parentNode.replaceChild(field, host); field.id = 'arc-field';

  // перемешиваем проекты, чтобы рядом стояли разные (детерминированно)
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var R = rng(28112026), list = items.slice();
  for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), tmp = list[i]; list[i] = list[j]; list[j] = tmp; }

  var vids = [];
  function card(it) {
    var el = document.createElement('figure'); el.className = 'c';
    if (it.kind === 'video' && it.media) {                          // видео: само играет без звука по кругу (2026-11-28)
      el.innerHTML = '<span class="in-c"><video muted loop playsinline autoplay preload="metadata"></video></span>';
      var v = el.querySelector('video'); v.muted = true; v.poster = it.s; v.setAttribute('aria-label', it.p);
      v.addEventListener('loadeddata', function () { v.classList.add('ok'); });
      v.src = it.media; vids.push(v);
    } else {
      el.innerHTML = '<span class="in-c"><img alt="" loading="lazy" decoding="async"></span>';
      var img = el.querySelector('img'); img.alt = it.p;
      img.onload = function () { img.classList.add('ok'); };
      img.src = (it.media && /\.gif$/i.test(it.media)) ? it.media : it.s;   // gif - живой
    }
    el._it = it; return el;
  }
  function playVids(on) { vids.forEach(function (v) { if (on) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }); }

  // ---- подпись у курсора, наведение, просмотр ----
  var tip = document.createElement('div'); tip.className = 'arc-tip'; field.appendChild(tip);
  var hint = document.createElement('div'); hint.className = 'arc-hint';
  hint.innerHTML = mode === 'cols' ? '<span data-l="ru">Наведите на работу</span><span data-l="en">Hover a piece</span>'
                                   : '<span data-l="ru">Тяните холст в любую сторону</span><span data-l="en">Drag the canvas any way</span>';
  field.appendChild(hint);
  var hovered = null;
  function setHover(el) {
    if (hovered === el) return;
    if (hovered) hovered.classList.remove('on');
    hovered = el;
    if (el) { el.classList.add('on'); field.classList.add('hov'); tip.textContent = el._it.p; tip.classList.add('on'); }
    else { field.classList.remove('hov'); tip.classList.remove('on'); }
  }
  var view = document.querySelector('.arc-view');
  if (!view) {
    view = document.createElement('div'); view.className = 'arc-view'; view.setAttribute('role', 'dialog');
    view.innerHTML = '<span class="cap"></span><span class="x"><span data-l="ru">Закрыть · Esc</span><span data-l="en">Close · Esc</span></span><img alt="">';
    document.body.appendChild(view);
    view.addEventListener('click', function () { view.classList.remove('open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') view.classList.remove('open'); });
  }
  function open(el) { var it = el._it;
    if (window.openArchiveMedia) { window.openArchiveMedia(it.media || it.l || it.s, it.kind || 'image', it.p); setHover(null); return; }
    view.querySelector('img').src = it.l || it.s; view.querySelector('.cap').textContent = it.p; view.classList.add('open'); setHover(null); }
  function tipMove(e) { var r = field.getBoundingClientRect(); tip.style.transform = 'translate3d(' + (e.clientX - r.left + 16) + 'px,' + (e.clientY - r.top + 18) + 'px,0)'; }

  var visible = false, raf = 0, last = 0;
  function loop(fn) {
    function f(now) { raf = 0; var dt = Math.min(.05, (now - (last || now)) / 1000); last = now; fn(dt, now / 1000); if (visible) raf = requestAnimationFrame(f); }
    return function () { if (!raf) { last = 0; raf = requestAnimationFrame(f); } };
  }
  function watch(start) {
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { visible = e.isIntersecting; playVids(visible); if (visible) { sec.classList.add('in'); start(); } }); }, { rootMargin: '150px 0px' }).observe(field);
    else { visible = true; start(); }
  }

  /* =========================== 1. ХОЛСТ =========================== */
  if (mode !== 'cols') {
    var cards = list.map(card); cards.forEach(function (c) { field.appendChild(c); });
    var W, H, CW, G, C, TW, TH, pos = [];
    function layout() {
      W = field.clientWidth; H = field.clientHeight;
      CW = Math.round(Math.max(150, Math.min(300, W / 6.2))); G = Math.round(CW * .1);
      C = Math.max(4, Math.ceil((W * 1.25) / (CW + G)));                 // плитка шире экрана -> бесшовный повтор
      var colH = []; for (var i = 0; i < C; i++) colH.push(0);
      pos = list.map(function (it) {
        var h = Math.round(CW * it.h / it.w);
        var k = colH.indexOf(Math.min.apply(null, colH));
        var p = { x: k * (CW + G), y: colH[k], w: CW, h: h }; colH[k] += h + G; return p;
      });
      var maxH = Math.max.apply(null, colH);
      TW = C * (CW + G); TH = Math.max(maxH, H * 1.3);
      // выравниваем низ колонок, чтобы стык по вертикали был ровным
      pos.forEach(function (p, i) { var k = Math.round(p.x / (CW + G)); p.y *= TH / colH[k]; p.y = Math.round(p.y); });
      cards.forEach(function (c, i) { c.style.width = pos[i].w + 'px'; c.style.height = pos[i].h + 'px'; });
    }
    var px = 0, py = 0, vx = reduce ? 0 : 16, vy = 0, bx = vx, by = 0, drag = null, hs = [], near = [];
    var pointer = null, nextHit = 0, emptySince = null;
    function updateHover(now) {
      nextHit = now + 90;
      var target = document.elementFromPoint(pointer.clientX, pointer.clientY);
      var card = target && field.contains(target) && target.closest('.c');
      if (card) { emptySince = null; setHover(card); }
      else {
        if (emptySince === null) emptySince = now;
        if (now - emptySince >= 150) setHover(null);
      }
    }
    var tick = loop(function (dt, now) {
      if (!drag) {
        var tx = bx, ty = by;                                    // плывёт всегда, даже при наведении
        vx += (tx - vx) * Math.min(1, dt * 1.6); vy += (ty - vy) * Math.min(1, dt * 1.6);
        px += vx * dt; py += vy * dt;
      }
      var cx = W / 2, cy = H / 2, R2 = (W * W + H * H) / 4;
      for (var i = 0; i < cards.length; i++) {
        var p = pos[i];
        var x = ((p.x - px) % TW + TW) % TW, y = ((p.y - py) % TH + TH) % TH;
        if (x > W + CW) x -= TW; if (y > H + p.h) y -= TH;
        if (x < -TW + W) x += TW;
        // «линза»: к краям мельче, в центре крупнее
        var dx = x + p.w / 2 - cx, dy = y + p.h / 2 - cy, d = (dx * dx + dy * dy) / R2;
        var s = reduce ? 1 : Math.max(.72, 1.06 - .5 * d);
        var on = cards[i] === hovered; hs[i] = (hs[i] || 1) + ((on ? 1.045 : 1) - (hs[i] || 1)) * Math.min(1, dt * 7);
        x += -dx * (1 - s) * .5; y += -dy * (1 - s) * .5;               // подтягиваем к центру, чтобы сетка «дышала» линзой
        cards[i].style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + (s * hs[i]).toFixed(3) + ')';
        cards[i]._cx = x + p.w / 2; cards[i]._cy = y + p.h / 2; cards[i].style.zIndex = on ? 3 : '';
      }
      if (pointer && !drag && now * 1000 >= nextHit) updateHover(now * 1000);
      // лёгкое размытие только вокруг выбранной карточки
      for (var q = 0; q < cards.length; q++) {
        var nb = false;
        if (hovered && cards[q] !== hovered) { var ddx = cards[q]._cx - hovered._cx, ddy = cards[q]._cy - hovered._cy; nb = ddx * ddx + ddy * ddy < Math.pow(CW * 2.4, 2); }
        if (nb !== !!near[q]) { near[q] = nb; cards[q].classList.toggle('near', nb); }
      }
    });
    field.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, t: e.timeStamp, vx: 0, vy: 0, moved: false, target: e.target };
      field.classList.add('drag'); try { field.setPointerCapture(e.pointerId); } catch (_) {}
    });
    field.addEventListener('pointermove', function (e) {
      if (drag) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y, dt = Math.max(.008, (e.timeStamp - drag.t) / 1000);
        if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
        px -= dx; py -= dy; drag.vx = -dx / dt; drag.vy = -dy / dt; drag.x = e.clientX; drag.y = e.clientY; drag.t = e.timeStamp;
        if (drag.moved) setHover(null);
        return;
      }
      if (e.pointerType === 'mouse') {
        pointer = { clientX: e.clientX, clientY: e.clientY };
        updateHover(performance.now());
        tipMove(e);
      }
    });
    field.addEventListener('pointerleave', function () {
      pointer = null; emptySince = null;
      if (!drag) setHover(null);
    });
    field.addEventListener('pointerup', function () {
      if (!drag) return; var d = drag; drag = null; field.classList.remove('drag');
      if (d.moved) { vx = Math.max(-2400, Math.min(2400, d.vx)); vy = Math.max(-2400, Math.min(2400, d.vy)); return; }
      var c = d.target.closest && d.target.closest('.c'); if (c) open(c);
    });
    field.addEventListener('pointercancel', function () { drag = null; field.classList.remove('drag'); });
    layout(); tick(); watch(tick);
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 150); });
    return;
  }

  /* =========================== 2. КОЛОНКИ =========================== */
  var N = 0, cols = [];
  function buildCols() {
    var W = field.clientWidth;
    var n = W < 560 ? 3 : W < 900 ? 4 : W < 1500 ? 6 : 7;
    if (n === N) return; N = n;
    cols.forEach(function (c) { c.el.remove(); }); cols = [];
    field.style.setProperty('--g', Math.round(Math.max(10, W / 80)) + 'px');
    for (var k = 0; k < N; k++) {
      var col = document.createElement('div'); col.className = 'col';
      var strip = document.createElement('div'); strip.className = 'strip'; col.appendChild(strip);
      var mine = list.filter(function (_, i) { return i % N === k; });
      // дважды подряд - для бесшовной петли
      [0, 1].forEach(function () { mine.forEach(function (it) { var c = card(it); c.querySelector('.in-c').style.aspectRatio = Math.max(.62, Math.min(1.7, it.w / it.h)).toFixed(3); strip.appendChild(c); }); });
      field.insertBefore(col, tip);
      cols.push({ el: col, strip: strip, y: R() * 400, dir: k % 2 ? 1 : -1, sp: 22 + (k % 3) * 9, v: 0, hold: false, h: 0 });
    }
    measure();
  }
  function measure() { cols.forEach(function (c) { c.h = c.strip.scrollHeight / 2; }); }
  var lastY = scrollY, sv = 0;
  addEventListener('scroll', function () { var y = scrollY; sv += (y - lastY); lastY = y; }, { passive: true });
  var boost = 0, skew = 0;
  var tickC = loop(function (dt) {
    // скорость прокрутки страницы -> ускорение и наклон
    var inst = sv / Math.max(dt, .016); sv = 0;
    boost += (Math.max(-1600, Math.min(1600, inst)) - boost) * Math.min(1, dt * 6);
    skew += ((reduce ? 0 : Math.max(-6, Math.min(6, boost * .006))) - skew) * Math.min(1, dt * 5);
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i];
      var target = c.hold ? 0 : (reduce ? 0 : c.sp + Math.abs(boost) * .35);
      c.v += (target - c.v) * Math.min(1, dt * (c.hold ? 6 : 2.5));
      c.y += c.v * dt * c.dir;
      if (!c.h) continue;
      var y = ((c.y % c.h) + c.h) % c.h;
      c.strip.style.transform = 'translate3d(0,' + (-y).toFixed(1) + 'px,0) skewY(' + (skew * c.dir * -.6).toFixed(2) + 'deg)';
    }
  });
  field.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var c = e.target.closest && e.target.closest('.c');
    setHover(c || null); tipMove(e);
    cols.forEach(function (col) { col.hold = !!(c && col.el.contains(c)); });
  });
  field.addEventListener('pointerleave', function () { setHover(null); cols.forEach(function (col) { col.hold = false; }); });
  field.addEventListener('click', function (e) { var c = e.target.closest && e.target.closest('.c'); if (c) open(c); });
  field.addEventListener('load', measure, true);                     // картинки догрузились - пересчёт высоты лент
  buildCols(); tickC(); watch(tickC);
  var rt2; addEventListener('resize', function () { clearTimeout(rt2); rt2 = setTimeout(function () { buildCols(); measure(); }, 150); });
})();
