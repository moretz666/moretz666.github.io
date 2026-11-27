/* Типограф: короткие слова (предлоги, союзы, частицы) не остаются в конце строки,
   тексты переносятся ровнее. Работает поверх любого контента из CMS. */
(function () {
  var NB = ' ';
  // Слова, которые приклеиваются к следующему слову
  var before = 'в|во|без|для|до|за|из|изо|к|ко|на|над|не|ни|о|об|обо|от|ото|по|под|при|про|с|со|у|и|а|но|да|или|что|как|это|я|мы|вы|он|она|оно|их|его|её|все|так|уже|ещё|чем|где|при|меж|вне|чтобы|если|то|же';
  var reBefore = new RegExp('(^|[\\s\\u00A0(«„"\'—–-])(' + before + ')\\s+(?=\\S)', 'gi');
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
  run(document.body);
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
