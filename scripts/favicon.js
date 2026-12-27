(function () {
  var el = document.getElementById('wireflowFavicon');
  if (!el) return;

  var isLocal =
    location.protocol === 'file:' ||
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1' ||
    location.hostname === '[::1]';

  function buildIcon(fill, stroke, coreOpacity) {
    return (
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E" +
      "%3Crect width='32' height='32' rx='6' fill='" + fill + "'/%3E" +
      "%3Cpath d='M8 4H24L28 8V24L24 28H8L4 24V8Z' fill='none' stroke='" + stroke + "' stroke-width='2'/%3E" +
      "%3Crect x='12.5' y='12.5' width='7' height='7' rx='1' fill='%2338bdf8' fill-opacity='" + coreOpacity + "'/%3E" +
      "%3C/svg%3E"
    );
  }

  if (isLocal) {
    el.href = buildIcon('%23000000', '%23334155', '1');
    return;
  }

  var liveOn = buildIcon('%23ffffff', '%23cbd5e1', '1');
  var liveOff = buildIcon('%23ffffff', '%23cbd5e1', '0');
  var visible = true;
  el.href = liveOn;

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  setInterval(function () {
    visible = !visible;
    el.href = visible ? liveOn : liveOff;
  }, 1000);
})();
