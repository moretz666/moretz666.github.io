/* CV: шапка с часами и статусом, портрет, логотип места работы, раскрытие, ровные строки. Тема и язык — в site.js. */
(function () {
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var lang = function () { return root.getAttribute('data-lang') === 'en' ? 'en' : 'ru'; };

  /* ---------- Часы и статус: Самара, на связи с 9 до 21 ---------- */
  var timeEl = $('#cv-time'), dot = $('#cv-dot'), clock = $('#cv-clock');
  function samaraHour(d) { return +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Samara', hour: '2-digit', hour12: false }).format(d); }
  function tick() {
    if (!timeEl || !window.Intl) return;
    var d = new Date(), en = lang() === 'en';
    var t = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Samara', hour: '2-digit', minute: '2-digit' }).format(d);
    timeEl.innerHTML = '<span class="city">' + (en ? 'Samara' : 'Самара') + '</span> ' + t;
    var h = samaraHour(d), on = h >= 9 && h < 21;
    if (dot) dot.classList.toggle('on', on);
    var note = on ? (en ? 'Online: usually reply within an hour' : 'На связи: обычно отвечаю в течение часа')
                  : (en ? 'Night in Samara: I’ll reply in the morning' : 'В Самаре ночь: отвечу утром');
    if (clock) { clock.title = note; clock.setAttribute('aria-label', (en ? 'Samara ' : 'Самара ') + t + ', GMT+4. ' + note); }
  }
  function placeDot() {
    if (!dot || !clock) return;
    var r = clock.getBoundingClientRect();
    dot.style.left = (r.left + 2) + 'px';
  }
  tick(); placeDot(); setInterval(tick, 15000);
  window.addEventListener('resize', placeDot);

  /* ---------- Портрет: мягкое появление ---------- */
  var photo = $('.cv-photo');
  if (photo) {
    var imgs = $$('img', photo), done = function () { photo.classList.add('ok'); };
    imgs.forEach(function (im) { if (im.complete && im.naturalWidth) done(); else im.addEventListener('load', done); });
    setTimeout(done, 2500);
  }

  /* ---------- Логотип места работы ---------- */
  var LG = { lea: [533, 320, 210], oceaniq: [450, 67, 280], noyou: [500, 123, 250], academy: [294, 160, 170], studio: [450, 61, 280] };
  var ID = { lea: 'lea', oceaniq: 'oceaniq', noyou: 'uhod', academy: 'academy', studio: 'studio' };
  var pv = $('#ab-pv'), panes = {}, jobs = $$('#ab-jobs .ab-job'), list = $('#ab-jobs');
  function pane(k, i, yrs) {
    var s = LG[k], w = s[2], h = Math.round(w * s[1] / s[0]);
    return '<span class="c tl num">0' + (i + 1) + '/0' + jobs.length + '</span><span class="c tr num">' + yrs + '</span>' +
      '<svg class="lg" width="' + w + '" height="' + h + '" aria-hidden="true"><use href="#lg-' + ID[k] + '"/></svg>';
  }
  jobs.forEach(function (j, i) {
    var k = j.getAttribute('data-k'), yrs = $('.ab-yrs', j).innerHTML;
    if (pv) { var d = document.createElement('div'); d.className = 'ab-pane'; d.innerHTML = pane(k, i, yrs); pv.appendChild(d); panes[k] = d; }
    var m = $('.ab-mpv', j); if (m) { var q = document.createElement('div'); q.className = 'ab-pane'; q.innerHTML = pane(k, i, yrs); m.appendChild(q); }
  });
  function show(k) {
    Object.keys(panes).forEach(function (n) { panes[n].classList.toggle('on', n === k); });
    jobs.forEach(function (j) { j.classList.toggle('act', j.getAttribute('data-k') === k); });
  }

  /* ---------- Раскрытие ---------- */
  var allBtn = $('#ab-all');
  function setOpen(j, o) {
    j.classList.toggle('open', o);
    $('.ab-head', j).setAttribute('aria-expanded', o ? 'true' : 'false');
  }
  function syncAll() {
    if (!allBtn) return;
    var every = jobs.every(function (j) { return j.classList.contains('open'); });
    allBtn.classList.toggle('on', every); allBtn.setAttribute('aria-expanded', every ? 'true' : 'false');
  }
  if (list && jobs.length) {
    show(jobs[0].getAttribute('data-k'));
    jobs.forEach(function (j) {
      var b = $('.ab-head', j), k = j.getAttribute('data-k');
      j.addEventListener('mouseenter', function () { list.classList.add('hov'); show(k); });
      b.addEventListener('focus', function () { show(k); });
      b.addEventListener('click', function () {
        var o = !j.classList.contains('open'); setOpen(j, o); show(k); syncAll();
        if (o) setTimeout(balanceAll, 60);
      });
      setOpen(j, false);
    });
    list.addEventListener('mouseleave', function () { list.classList.remove('hov'); });
    setOpen(jobs[0], true); syncAll();
    if (allBtn) allBtn.addEventListener('click', function () {
      var o = !allBtn.classList.contains('on'); jobs.forEach(function (j) { setOpen(j, o); }); syncAll();
      if (o) setTimeout(balanceAll, 60);
    });
    window.addEventListener('beforeprint', function () { jobs.forEach(function (j) { setOpen(j, true); }); });
  }

  /* ---------- Услуги: аккордеон + крупный номер слева ---------- */
  var svList = $('#sv-list'), svs = $$('#sv-list .sv-it'), svAll = $('#sv-all'), svNum = $('#sv-pv .d'), svCur = 0;
  function svShow(i) {
    svs.forEach(function (s, n) { s.classList.toggle('act', n === i); });
    if (!svNum || i === svCur) return;
    svCur = i; svNum.classList.add('sw');
    setTimeout(function () { svNum.textContent = (i < 9 ? '0' : '') + (i + 1); svNum.classList.remove('sw'); }, 180);
  }
  function svSync() {
    if (!svAll) return;
    var every = svs.every(function (s) { return s.classList.contains('open'); });
    svAll.classList.toggle('on', every); svAll.setAttribute('aria-expanded', every ? 'true' : 'false');
  }
  if (svList && svs.length) {
    svs.forEach(function (s, i) {
      var b = $('.ab-head', s);
      s.addEventListener('mouseenter', function () { svList.classList.add('hov'); svShow(i); });
      b.addEventListener('focus', function () { svShow(i); });
      b.addEventListener('click', function () {
        var o = !s.classList.contains('open'); setOpen(s, o); svShow(i); svSync();
        if (o) setTimeout(balanceAll, 60);
      });
      setOpen(s, false);
    });
    svList.addEventListener('mouseleave', function () { svList.classList.remove('hov'); });
    if (svAll) svAll.addEventListener('click', function () {
      var o = !svAll.classList.contains('on'); svs.forEach(function (s) { setOpen(s, o); }); svSync();
      if (o) setTimeout(balanceAll, 60);
    });
    window.addEventListener('beforeprint', function () { svs.forEach(function (s) { setOpen(s, true); }); });
  }

  /* ---------- Инструменты: сфера ----------
     Плашки равномерно лежат на сфере (спираль Фибоначчи). Сфера медленно вращается вокруг наклонной оси,
     поворачивается вслед за курсором, крутится перетаскиванием с инерцией. При появлении раскрывается
     из точки с быстрым разгоном. Глубина: масштаб, прозрачность и порядок слоёв. Наведение на плашку
     почти останавливает сферу и инвертирует плашку. Орбиты - три большие окружности, сзади пунктиром. */
  var stage = $('#tl-stage'), still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (stage && window.requestAnimationFrame) {
    var els = $$('.tl', stage), N = els.length, NS = 'http://www.w3.org/2000/svg';
    var B = els.map(function (el, i) {                                        // точки на сфере
      var y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963;
      return { el: el, p: [Math.cos(th) * r, y, Math.sin(th) * r], w: 0, h: 0, hot: false };
    });
    var M = [1, 0, 0, 0, 1, 0, 0, 0, 1];                                       // ориентация сферы
    var IDLE = [.07, .2], w = still ? IDLE.slice() : [.9, 3.2], tgt = IDLE.slice();                  // угловая скорость, рад/с
    var W = 0, H = 0, cx = 0, cy = 0, R = 0, RX = 0, grow = still ? 1 : 0, t0 = 0, run = false, seen = false, raf = 0, last = 0;
    var ptr = { on: false, x: 0, y: 0 }, drag = null, hover = null;

    stage.classList.add('live');
    var orb = document.createElementNS(NS, 'svg'); orb.setAttribute('class', 'tl-orb'); orb.setAttribute('aria-hidden', 'true');
    var RINGS = [[0, 1, 0], [.94, 0, .34]].map(function (ax) {          // три большие окружности
      var bk = document.createElementNS(NS, 'path'), fr = document.createElementNS(NS, 'path');
      bk.setAttribute('class', 'bk'); fr.setAttribute('class', 'fr'); orb.appendChild(bk); orb.appendChild(fr);
      return { ax: ax, bk: bk, fr: fr };
    });
    stage.insertBefore(orb, stage.firstChild);
    var hint = document.createElement('div'); hint.className = 'tl-hint';
    hint.innerHTML = '<span data-l="ru">Потяните, чтобы раскрутить</span><span data-l="en">Drag to spin</span>';
    stage.appendChild(hint);
    var cnt = document.createElement('div'); cnt.className = 'tl-count num';
    cnt.innerHTML = N + ' <span data-l="ru">инструмент' + (N % 10 === 1 && N % 100 !== 11 ? '' : (N % 10 >= 2 && N % 10 <= 4 && (N % 100 < 10 || N % 100 >= 20)) ? 'а' : 'ов') + '</span><span data-l="en">tools</span>';
    stage.appendChild(cnt);

    function rot(M, ax, ay, a) {                                               // M = R(ось, угол) * M
      var c = Math.cos(a), s = Math.sin(a), t = 1 - c;
      var r = [t * ax * ax + c, t * ax * ay, s * ay, t * ax * ay, t * ay * ay + c, -s * ax, -s * ay, s * ax, c];
      var o = [];
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) o[i * 3 + j] = r[i * 3] * M[j] + r[i * 3 + 1] * M[3 + j] + r[i * 3 + 2] * M[6 + j];
      return o;
    }
    function ortho(M) {                                                        // без накопления ошибки
      var a = [M[0], M[3], M[6]], b = [M[1], M[4], M[7]], la = Math.hypot(a[0], a[1], a[2]);
      a = a.map(function (v) { return v / la; });
      var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; b = [b[0] - d * a[0], b[1] - d * a[1], b[2] - d * a[2]];
      var lb = Math.hypot(b[0], b[1], b[2]); b = b.map(function (v) { return v / lb; });
      var c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      return [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]];
    }
    function tr(p) { return [M[0] * p[0] + M[1] * p[1] + M[2] * p[2], M[3] * p[0] + M[4] * p[1] + M[5] * p[2], M[6] * p[0] + M[7] * p[1] + M[8] * p[2]]; }
    var D = 5;
    function proj(q) { var k = D / (D - q[2]); return [cx + q[0] * RX * grow * k, cy + q[1] * R * grow * k, k]; }

    function measure() {
      var r = stage.getBoundingClientRect(); W = r.width; H = r.height; cx = W / 2; cy = H / 2;
      B.forEach(function (b) { b.w = b.el.offsetWidth; b.h = b.el.offsetHeight; });
      var aw = B.reduce(function (s, b) { return s + b.w; }, 0) / N;
      R = Math.min(H * .38, W * .4); RX = Math.min(R * (W > 900 ? 1.18 : 1), (W / 2 - aw * .45) / 1.15);
      orb.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    }
    function rings() {
      RINGS.forEach(function (g) {
        var a = g.ax, u = Math.abs(a[0]) < .9 ? [1, 0, 0] : [0, 1, 0];
        var v1 = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]], l = Math.hypot(v1[0], v1[1], v1[2]);
        v1 = v1.map(function (x) { return x / l; });
        var v2 = [a[1] * v1[2] - a[2] * v1[1], a[2] * v1[0] - a[0] * v1[2], a[0] * v1[1] - a[1] * v1[0]];
        var df = '', db = '', pf = false, pb = false;
        for (var i = 0; i <= 72; i++) {
          var t = i / 72 * 6.2832, p = [v1[0] * Math.cos(t) + v2[0] * Math.sin(t), v1[1] * Math.cos(t) + v2[1] * Math.sin(t), v1[2] * Math.cos(t) + v2[2] * Math.sin(t)];
          var q = tr(p), s = proj(q), xy = s[0].toFixed(1) + ',' + s[1].toFixed(1);
          if (q[2] >= 0) { df += (pf ? 'L' : 'M') + xy; pf = true; pb = false; } else { db += (pb ? 'L' : 'M') + xy; pb = true; pf = false; }
        }
        g.fr.setAttribute('d', df); g.bk.setAttribute('d', db);
      });
    }
    function draw() {
      rings();
      B.forEach(function (b, i) {
        var q = tr(b.p), s = proj(q), z = (q[2] + 1) / 2;                      // 0 - сзади, 1 - спереди
        var sc = (.52 + .55 * z) * (.6 + .4 * grow);
        var op = (.12 + .88 * Math.pow(z, 1.6)) * Math.min(1, Math.max(0, grow * 1.6 - i / N * .6));
        if (b.hot) { sc *= 1.08; op = 1; }
        b.el.style.transform = 'translate3d(' + (s[0] - b.w / 2).toFixed(1) + 'px,' + (s[1] - b.h / 2).toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
        b.el.style.opacity = op.toFixed(3);
        b.el.style.zIndex = b.hot ? 500 : Math.round(z * 200) + 10;
      });
    }
    function step(dt, now) {
      if (grow < 1) { var e = Math.min(1, (now - t0) / 1700); grow = 1 - Math.pow(1 - e, 4); }
      if (!drag) {
        tgt = IDLE.slice();
        if (!still && ptr.on) { var nx = (ptr.x - cx) / (W / 2), ny = (ptr.y - cy) / (H / 2); tgt = [IDLE[0] - ny * .55, IDLE[1] + nx * .8]; }
        if (hover) tgt = [tgt[0] * .08, tgt[1] * .08];
        var k = 1 - Math.pow(hover ? .02 : .25, dt);                          // после броска - плавное затухание
        w[0] += (tgt[0] - w[0]) * k; w[1] += (tgt[1] - w[1]) * k;
      }
      var sp = Math.hypot(w[0], w[1]);
      if (sp > 1e-5) { M = rot(M, w[0] / sp, w[1] / sp, sp * dt); M = ortho(M); }
      draw();
    }
    function loop(ts) {
      if (!run) return;
      var dt = Math.min(.05, ((ts - last) || 16) / 1000); last = ts;
      // В режиме уменьшенного движения перетаскивание рисует кадры напрямую.
      if (!still || !drag) step(dt, ts);
      raf = requestAnimationFrame(loop);
    }
    function start() { if (run) return; run = true; last = performance.now(); raf = requestAnimationFrame(loop); }
    function stop() { run = false; cancelAnimationFrame(raf); }

    function local(e) { var r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    stage.addEventListener('pointermove', function (e) {
      var p = local(e); ptr.x = p[0]; ptr.y = p[1]; ptr.on = e.pointerType === 'mouse';
      if (drag) {
        var now = performance.now(), dt = Math.max(8, now - drag.t) / 1000, dx = p[0] - drag.x, dy = p[1] - drag.y;
        var vy = dx / (RX || 1) / dt, vx = -dy / (R || 1) / dt;
        if (still) {
          w[0] = vx; w[1] = vy;
          step(dt, now);
        } else {
          w[0] = w[0] * .5 + vx * .5; w[1] = w[1] * .5 + vy * .5;
        }
        drag.x = p[0]; drag.y = p[1]; drag.t = now;
      }
    });
    stage.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var p = local(e); drag = { x: p[0], y: p[1], t: performance.now() };
      stage.classList.add('drag', 'touched');
      if (e.pointerType === 'mouse') try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    });
    function up() {
      if (!drag) return; drag = null; stage.classList.remove('drag');
      if (still) { w = IDLE.slice(); return; }
      var sp = Math.hypot(w[0], w[1]), max = 9; if (sp > max) { w[0] *= max / sp; w[1] *= max / sp; }
    }
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.addEventListener('pointerleave', function () { ptr.on = false; up(); });
    B.forEach(function (b) {
      b.el.addEventListener('mouseenter', function () { if (drag) return; hover = b; b.hot = true; b.el.classList.add('hot'); });
      b.el.addEventListener('mouseleave', function () { b.hot = false; b.el.classList.remove('hot'); if (hover === b) hover = null; });
    });

    function init() {
      measure(); draw();
      var go = function () { if (!seen) { seen = true; t0 = performance.now(); stage.classList.add('in'); } start(); };
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) go(); else stop(); }); }, { threshold: .1 }).observe(stage);
      } else go();
    }
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); draw(); }, 120); });
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(init);
  }

  /* ---------- Ровные строки для текстов этой страницы (дополняет rag.js) ---------- */
  var SEL = '.ab-big, .ab-sub, .ab-in .lead2, .ab-in li, .ab-edu .m2, .flow li>span:last-child, .ab-cta .alt, .ch-body p';
  function widths(el) {
    var r = document.createRange(); r.selectNodeContents(el);
    var left = el.getBoundingClientRect().left, rows = {};
    [].forEach.call(r.getClientRects(), function (x) { if (!x.width) return; var k = Math.round(x.top); rows[k] = Math.max(rows[k] || 0, x.right - left); });
    return Object.keys(rows).sort(function (a, b) { return a - b; }).map(function (k) { return rows[k]; });
  }
  function score(ws) {
    var n = ws.length, max = Math.max.apply(null, ws), s = 0;
    for (var i = 0; i < n - 1; i++) s += Math.pow(max - ws[i], 2);
    var last = ws[n - 1] / max; if (last < .45) s += Math.pow((.45 - last) * max, 2) * 4;
    return s;
  }
  function balance(el) {
    el.style.maxWidth = '';
    var full = el.getBoundingClientRect().width; if (!full) return;
    var base = widths(el), lines = base.length; if (lines < 2) return;
    var best = full, bestS = score(base);
    for (var w = full - 4; w >= full * .7; w -= 4) {
      el.style.maxWidth = w + 'px';
      var ws = widths(el); if (ws.length > lines) break;
      var s = score(ws); if (s < bestS) { bestS = s; best = w; }
    }
    el.style.maxWidth = best === full ? '' : best + 'px';
  }
  function balanceAll() { $$(SEL).forEach(function (el) { if (el.offsetParent !== null && el.getClientRects().length) balance(el); }); }
  var t;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(balanceAll, 160); });
  $$('[data-set-lang]').forEach(function (b) { b.addEventListener('click', function () { setTimeout(function () { tick(); placeDot(); balanceAll(); }, 280); }); });
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { placeDot(); setTimeout(balanceAll, 30); });
})();
