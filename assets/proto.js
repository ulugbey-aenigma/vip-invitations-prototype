/* Prototype runtime for captured screens: hotspots, flow navigation, hints. Not part of the product. */
(function () {
  var metaEl = document.getElementById('proto-meta');
  var meta = {};
  try {
    meta = JSON.parse(metaEl ? metaEl.textContent : '{}');
  } catch (e) {
    meta = {};
  }
  var html = document.documentElement;
  if (meta.frame) html.setAttribute('data-proto-frame', meta.frame);
  if (/[?&]thumb\b/.test(location.search)) html.classList.add('proto-thumb');

  function go(href) {
    if (href) window.location.href = href;
  }

  var toastTimer;
  function toast(text) {
    var t = document.querySelector('.proto-toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'proto-toast';
      t.setAttribute('role', 'status');
      html.appendChild(t);
    }
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.hidden = true;
    }, 2200);
  }

  var pinned = false;
  try {
    pinned = sessionStorage.getItem('proto-show') === '1';
  } catch (e) {
    pinned = false;
  }
  if (pinned) html.classList.add('proto-show');
  var flashTimer;
  function flash(text) {
    if (!pinned) {
      html.classList.add('proto-show');
      clearTimeout(flashTimer);
      flashTimer = setTimeout(function () {
        html.classList.remove('proto-show');
      }, 1100);
    }
    toast(text || 'Not clickable in this prototype. Highlighted areas are.');
  }

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text) n.textContent = text;
    return n;
  }

  // Navigation pill: previous, step, next, all screens, hotspots toggle.
  var pill = el('nav', { class: 'proto-pill', 'aria-label': 'Prototype navigation', 'data-pos': meta.pos || 'bl' });
  var prev = el('a', meta.prev ? { href: meta.prev + '.html', title: 'Previous screen' } : { 'aria-disabled': 'true', href: '#' }, '‹ Prev');
  var step = el('span', { class: 'proto-step', title: (meta.flow || '') + ': ' + (meta.title || '') }, (meta.step ? meta.step + '/' + meta.total + ' · ' : '') + (meta.title || ''));
  var next = el('a', meta.next ? { href: meta.next + '.html', title: 'Next screen' } : { 'aria-disabled': 'true', href: '#' }, 'Next ›');
  var all = el('a', { href: '../index.html', title: 'All screens' }, 'All screens');
  var hint = el('button', { type: 'button', 'aria-pressed': pinned ? 'true' : 'false', title: 'Show what is clickable' }, pinned ? 'Hide hotspots' : 'Hotspots');
  hint.addEventListener('click', function () {
    pinned = !pinned;
    html.classList.toggle('proto-show', pinned);
    hint.textContent = pinned ? 'Hide hotspots' : 'Hotspots';
    hint.setAttribute('aria-pressed', pinned ? 'true' : 'false');
    try {
      sessionStorage.setItem('proto-show', pinned ? '1' : '0');
    } catch (e) {
      /* ignore */
    }
  });
  [prev, step, next, el('span', { class: 'proto-sep' }), all, hint].forEach(function (n) {
    pill.appendChild(n);
  });
  // On the html element, so a phone frame on the body (door app) does not contain it.
  html.appendChild(pill);

  var TEXT_INPUT = /^(text|email|tel|search|password|number|url|date|time|datetime-local)$/;

  document.addEventListener(
    'click',
    function (e) {
      var target = e.target;
      if (!(target instanceof Element) || target.closest('.proto-pill')) return;
      var hot = target.closest('[data-proto-href]');
      if (hot) {
        e.preventDefault();
        e.stopPropagation();
        go(hot.getAttribute('data-proto-href'));
        return;
      }
      var a = target.closest('a[href]');
      if (a) {
        var href = a.getAttribute('href');
        if (href && href !== '#' && !a.hasAttribute('data-proto-missing')) return; // a real link to another screen
        e.preventDefault();
        flash('That screen is not part of this prototype. Highlighted areas are clickable.');
        return;
      }
      if (target.closest('.proto-screen')) {
        // Image-based screens: anywhere that is not a hotspot.
        e.preventDefault();
        flash('Highlighted areas are clickable.');
        return;
      }
      var field = target.closest('input, textarea, select');
      if (field && (field.tagName !== 'INPUT' || TEXT_INPUT.test(field.type))) return; // let people type
      var interactive = target.closest('button, [role=button], [role=tab], [role=menuitem], [role=switch], [role=option], [role=checkbox], label, summary, tr, input');
      if (interactive) {
        e.preventDefault();
        e.stopPropagation();
        flash();
      }
    },
    true,
  );

  document.addEventListener(
    'submit',
    function (e) {
      e.preventDefault();
      var btn = e.submitter || (e.target && e.target.querySelector('[data-proto-href]'));
      if (btn && btn.getAttribute && btn.getAttribute('data-proto-href')) go(btn.getAttribute('data-proto-href'));
      else flash();
    },
    true,
  );

  document.addEventListener('keydown', function (e) {
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'ArrowRight' && meta.next) go(meta.next + '.html');
    if (e.key === 'ArrowLeft' && meta.prev) go(meta.prev + '.html');
  });
})();
