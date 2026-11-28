/* Типограф: короткие слова (предлоги, союзы, частицы) не остаются в конце строки,
   тексты переносятся ровнее. Работает поверх любого контента из CMS. */
(function () {
  var NB = ' ';
  // Слова, которые приклеиваются к следующему слову
  var before = 'в|во|без|для|до|за|из|изо|к|ко|на|над|не|ни|о|об|обо|от|ото|по|под|при|про|с|со|у|и|а|но|да|или|что|как|это|я|мы|вы|он|она|оно|их|его|её|все|так|уже|ещё|чем|где|при|меж|вне|чтобы|если|то|же';
  // после слова - только обычный пробел: иначе уже приклеенное «и⍽» съедает разделитель и «его» не клеится (2026-11-28)
  var reBefore = new RegExp('(^|[\\s\\u00A0(«„"\'—–-])(' + before + ')[ \\t\\n\\r]+(?=\\S)', 'gi');
  // Частицы, которые приклеиваются к предыдущему слову
  var reAfter = /(\S)\s+(ли|же|бы|ль|ж|б)(?=[\s.,!?;:»)]|$)/gi;
  // Тире не начинает строку; числа не отрываются от единиц и знаков
  var reDash = /\s+([—–])/g;
  var reNum = /(\d)\s+(?=\S)/g;
  var reNo = /(№|§)\s+/g;
  var reInit = /(\b[А-ЯA-Z]\.)\s+(?=[А-ЯA-Z])/g;

  function fix(s) {
    var prev;
    do { prev = s; s = s.replace(reBefore, function (m, p, w) { return p + w + NB; }); } while (s !== prev);
    return s.replace(reAfter, '$1' + NB + '$2')
            .replace(reDash, NB + '$1')
            .replace(reNum, '$1' + NB)
            .replace(reNo, '$1' + NB)
            .replace(reInit, '$1' + NB);
  }

  function run(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode && n.parentNode.nodeName;
        if (/^(SCRIPT|STYLE|CODE|PRE|TEXTAREA)$/.test(p)) return NodeFilter.FILTER_REJECT;
        return /\s/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    var n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (t) { var v = fix(t.nodeValue); if (v !== t.nodeValue) t.nodeValue = v; });
  }

  var st = document.createElement('style');
  st.textContent = 'p,dd,li,.lead,.mdb p,.case-card p,.stat p,.ai-meta b{text-wrap:pretty}h1,h2,h3{text-wrap:balance}';
  document.head.appendChild(st);
  // «Вдова»: последнее слово абзаца не остаётся одно на строке - склеиваем его с предыдущим (2026-11-28)
  var BLOCKS = 'p,li,dd,dt,.lead,.ab-sub b,.sv-it,.ftr span';
  function widows(root) {
    var els = root.querySelectorAll ? root.querySelectorAll(BLOCKS) : [];
    [].forEach.call(els, function (el) {
      if (el.querySelector('p,li,ul,ol,div')) return;
      var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, last = null;
      while ((n = w.nextNode())) if (/\S/.test(n.nodeValue) && n.parentNode.offsetParent !== null) last = n;
      if (!last) return;
      var v = last.nodeValue.replace(/\s+$/, '');
      var tail = v.match(/\S+$/)[0], i = v.length - tail.length - 1;
      if (i < 1 || v[i] !== ' ') return;
      var previous = v.slice(0, i).match(/\S+$/);
      if (previous && v[previous.index - 1] === NB) return;
      if (tail.length > 14 || (el.textContent.trim().split(/\s+/).length < 4)) return;
      last.nodeValue = v.slice(0, i) + NB + tail + last.nodeValue.slice(v.length);
    });
  }
  // Слова через дефис («арт-директор», «бренд-менеджер») не рвутся по дефису (2026-11-28)
  var reHy = /[A-Za-zА-Яа-яЁё]{2,}-[A-Za-zА-Яа-яЁё]{2,}/g;
  function hyphens(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      var p = n.parentNode; if (!p || /^(SCRIPT|STYLE|CODE|PRE|TEXTAREA)$/.test(p.nodeName) || (p.classList && p.classList.contains('nw'))) return NodeFilter.FILTER_REJECT;
      reHy.lastIndex = 0; return reHy.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP; } });
    var n, list = []; while ((n = w.nextNode())) list.push(n);
    list.forEach(function (t) {
      var v = t.nodeValue, frag = document.createDocumentFragment(), last = 0, m; reHy.lastIndex = 0;
      while ((m = reHy.exec(v))) {
        if (m[0].length > 22) continue;
        frag.appendChild(document.createTextNode(v.slice(last, m.index)));
        var sp = document.createElement('span'); sp.className = 'nw'; sp.style.whiteSpace = 'nowrap'; sp.textContent = m[0]; frag.appendChild(sp);
        last = m.index + m[0].length;
      }
      if (!last) return;
      frag.appendChild(document.createTextNode(v.slice(last)));
      t.parentNode.replaceChild(frag, t);
    });
  }
  run(document.body);
  widows(document.body);
  hyphens(document.body);
  window.addEventListener('load', function () { run(document.body); widows(document.body); });
  // Оглавление и шапка дописываются скриптом сайта позже
  if (window.MutationObserver) {
    var busy = false;
    new MutationObserver(function (ms) {
      if (busy) return; busy = true;
      ms.forEach(function (m) { m.addedNodes.forEach(function (a) { if (a.nodeType === 1) run(a); else if (a.nodeType === 3 && a.parentNode) run(a.parentNode); }); });
      busy = false;
    }).observe(document.body, { childList: true, subtree: true });
  }
})();
