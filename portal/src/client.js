/* Portal client script: filters, tabs, tier switch, layer toggles, copy. No dependencies. */
(function () {
  'use strict';
  // ---- copy buttons ----
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]'); if (!b) return;
    var code = b.closest('figure').querySelector('code'); if (!code) return;
    var text = code.textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1200); }, function () { b.textContent = 'Select text'; });
  });
  // ---- tabs (WAI-ARIA tabs pattern) ----
  document.querySelectorAll('[data-tabs]').forEach(function (root) {
    var tabs = [].slice.call(root.querySelectorAll('[role=tab]')); var panels = [].slice.call(root.querySelectorAll('[role=tabpanel]'));
    function select(i, focus) { tabs.forEach(function (t, j) { t.setAttribute('aria-selected', j === i); t.tabIndex = j === i ? 0 : -1; panels[j].hidden = j !== i; }); if (focus) tabs[i].focus(); }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) { var k = e.key; if (k === 'ArrowRight') { e.preventDefault(); select((i + 1) % tabs.length, true); } else if (k === 'ArrowLeft') { e.preventDefault(); select((i - 1 + tabs.length) % tabs.length, true); } else if (k === 'Home') { e.preventDefault(); select(0, true); } else if (k === 'End') { e.preventDefault(); select(tabs.length - 1, true); } });
    });
  });
  // ---- generic filter lists (agent directory, verdict table) ----
  document.querySelectorAll('[data-filter-for]').forEach(function (bar) {
    var target = document.getElementById(bar.getAttribute('data-filter-for')); if (!target) return;
    var items = [].slice.call(target.querySelectorAll('[data-item]')); var count = bar.querySelector('[data-count]'); var search = bar.querySelector('[data-search]');
    function apply() {
      var q = search ? search.value.trim().toLowerCase() : ''; var groups = {};
      bar.querySelectorAll('[data-filter]').forEach(function (c) { if (c.checked) { (groups[c.getAttribute('data-filter')] = groups[c.getAttribute('data-filter')] || []).push(c.value); } });
      var shown = 0;
      items.forEach(function (it) {
        var ok = true;
        Object.keys(groups).forEach(function (k) { if (groups[k].indexOf(it.getAttribute('data-' + k)) === -1) ok = false; });
        if (q && (it.getAttribute('data-text') || '').indexOf(q) === -1) ok = false;
        it.classList.toggle('hidden-by-filter', !ok); if (ok) shown++;
      });
      if (count) count.textContent = shown + ' of ' + items.length + ' shown';
    }
    bar.addEventListener('input', apply); bar.addEventListener('change', apply); apply();
  });
  // ---- demo: tier switch, layer toggles, takeoff filter, price cards ----
  var sw = document.querySelector('[data-tierswitch]');
  if (sw) {
    var order = ['good', 'better', 'best']; var svg = document.querySelector('[data-plan="proposed"] svg');
    function setTier(t) {
      sw.querySelectorAll('.tier-btn').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tier') === t); });
      if (svg) svg.setAttribute('class', 'tier-' + t);
      var idx = order.indexOf(t);
      document.querySelectorAll('[data-tier-row]').forEach(function (r) { r.classList.toggle('dim', order.indexOf(r.getAttribute('data-tier-row')) > idx); });
      document.querySelectorAll('[data-tier-show]').forEach(function (r) { r.hidden = r.getAttribute('data-tier-show') !== t; });
      document.querySelectorAll('[data-price-card]').forEach(function (c) { c.setAttribute('aria-current', c.getAttribute('data-price-card') === t ? 'true' : 'false'); });
    }
    sw.addEventListener('click', function (e) { var b = e.target.closest('.tier-btn'); if (b) setTier(b.getAttribute('data-tier')); });
    setTier('best');
  }
  var lt = document.querySelector('[data-layertoggles]');
  if (lt) lt.addEventListener('change', function (e) {
    var l = e.target.getAttribute('data-layer'); if (!l) return;
    document.querySelectorAll('[data-plan="proposed"] [data-layer="' + l + '"]').forEach(function (n) { n.style.display = e.target.checked ? '' : 'none'; });
  });
})();
