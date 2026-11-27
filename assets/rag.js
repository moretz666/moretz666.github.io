/* Rag balancer: even line lengths, no lone sentence-start words. */
(function () {
  var NB = ' ';
  var SEL = '.ch-body p, .lead, .home-intro .lead, .case-card p, .mdb p, .mdb li, .stat p';
  var reStart = /([.!?…]["»”)]?)\s+([А-ЯЁA-Z«"„][^\s]{0,11})\s+(?=\S)/g;

  function glueStarts(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (t) {
      var v = t.nodeValue.replace(reStart, function (m, end, word) { return end + ' ' + word + NB; });
      if (v !== t.nodeValue) t.nodeValue = v;
    });
  }

  function lineWidths(el) {
    var r = document.createRange(); r.selectNodeContents(el);
    var left = el.getBoundingClientRect().left, rows = {};
    [].forEach.call(r.getClientRects(), function (x) {
      if (!x.width) return;
      var k = Math.round(x.top);
      rows[k] = Math.max(rows[k] || 0, x.right - left);
    });
    return Object.keys(rows).sort(function (a, b) { return a - b; }).map(function (k) { return rows[k]; });
  }

  function score(ws) {
    var n = ws.length, max = Math.max.apply(null, ws), s = 0;
    for (var i = 0; i < n - 1; i++) s += Math.pow(max - ws[i], 2);
    var last = ws[n - 1] / max;
    if (last < 0.4) s += Math.pow((0.4 - last) * max, 2) * 4;
    return s;
  }

  function balance(el) {
    el.style.maxWidth = '';
    el.style.textWrap = 'wrap';
    var full = el.getBoundingClientRect().width;
    if (!full) return;
    var base = lineWidths(el), lines = base.length;
    if (lines < 2) return;
    var best = full, bestScore = score(base);
    for (var w = full - 4; w >= full * 0.72; w -= 4) {
      el.style.maxWidth = w + 'px';
      var ws = lineWidths(el);
      if (ws.length > lines) break;
      var sc = score(ws);
      if (sc < bestScore) { bestScore = sc; best = w; }
    }
    el.style.maxWidth = best === full ? '' : best + 'px';
  }

  function run() {
    document.querySelectorAll(SEL).forEach(function (el) {
      if (el.offsetParent === null) return;
      balance(el);
    });
  }

  var st = document.createElement('style');
  st.textContent = SEL.split(',').map(function (s) { return s.trim(); }).join(',') + '{hyphens:manual;-webkit-hyphens:manual}';
  document.head.appendChild(st);

  function start() {
    glueStarts(document.body);
    run();
  }
  var t;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(run, 150); });
  document.addEventListener('click', function (e) { if (e.target.closest('[data-set-lang]')) setTimeout(run, 260); });
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
    setTimeout(start, 0);
  });
})();
