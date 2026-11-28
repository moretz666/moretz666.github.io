/* Open archive media in a native modal, with the original link as a fallback. */
(function () {
  var dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return;
  dialog.className = 'gallery-view';
  var close = document.createElement('button');
  close.type = 'button';
  close.className = 'gallery-close';
  close.textContent = '×';
  close.addEventListener('click', function () { dialog.close(); });
  dialog.appendChild(close);
  document.body.appendChild(dialog);

  var media;
  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', function () {
    if (!media) return;
    media.remove();
    media = null;
  });

  window.openArchiveMedia = function (src, kind, label) {
    var en = document.documentElement.lang === 'en';
    close.setAttribute('aria-label', en ? 'Close' : 'Закрыть');
    dialog.setAttribute('aria-label', label);
    if (media) media.remove();
    media = document.createElement(kind === 'video' ? 'video' : 'img');
    if (kind === 'video') {
      media.controls = true;
      media.playsInline = true;
      media.setAttribute('aria-label', label);
    } else {
      media.alt = label;
    }
    media.src = src;
    dialog.appendChild(media);
    dialog.showModal();
  };

  var grid = document.querySelector('.gallery-grid');
  if (!grid) return;
  grid.addEventListener('click', function (event) {
    var tile = event.target.closest('.gallery-tile');
    if (!tile || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.openArchiveMedia(tile.href, tile.dataset.kind, tile.dataset.project);
  });
})();
