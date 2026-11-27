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
  var pv = $('#ab-pv'), panes = {}, jobs = $$('.ab-job'), list = $('#ab-jobs');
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
