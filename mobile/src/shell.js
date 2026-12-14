/* Turns the website into a phone app: top bar, bottom tabs, one screen at a time, settings as a bottom sheet.
   Loaded last by scripts/build.js. It only moves and shows things; the site's own scripts keep working on the same elements. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var isReader = root.classList.contains('afa-reader');
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  function el(tag, cls, html) { var e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function svg(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + d + '</svg>'; }

  var ICON = {
    demo: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>'),
    scan: svg('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
    tools: svg('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'),
    camera: svg('<path d="M4 8.5h3L8.5 6h7L17 8.5h3V19H4z"/><circle cx="12" cy="13.5" r="3.3"/>'),
    learn: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.2M12 7.8h.01"/>'),
    sliders: svg('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>')
  };
  var TABS = [
    { id: 'demo', label: 'Demo', secs: ['demo'] },
    { id: 'scan', label: 'Scan', secs: ['live'] },
    { id: 'tools', label: 'Tools', secs: ['visual', 'hearing', 'motor'] },
    { id: 'camera', label: 'Camera' },
    { id: 'learn', label: 'Learn', secs: ['how'] }
  ];
  var ALIAS = { live: 'scan', visual: 'tools', hearing: 'tools', motor: 'tools', how: 'learn' };
  var SUBS = [['visual', 'Visual'], ['hearing', 'Hearing'], ['motor', 'Motor']];

  // The reader page has no settings panel of its own, so apply the saved preferences here.
  if (isReader) {
    try {
      var s = JSON.parse(localStorage.getItem('afa-settings') || 'null') || {};
      if (s.ts) root.style.setProperty('--ts', String(s.ts / 100));
      if (s.ls) root.style.setProperty('--lh', String(s.ls));
      if (s.target) root.style.setProperty('--target', s.target + 'px');
      if (s.mode === 'high') root.setAttribute('data-contrast', 'high');
      else if (s.mode === 'light' || s.mode === 'dark') root.setAttribute('data-theme', s.mode);
      if (s.motion) root.setAttribute('data-motion', 'reduce');
    } catch (e) {}
  }

  /* ---------- top bar ---------- */
  var bar = el('header', 'afa-bar');
  bar.appendChild(el('div', 'brand', '<span class="mark" aria-hidden="true"></span>AccessForAll'));
  var setBtn = $('#setBtn');
  if (setBtn) {
    setBtn.className = 'btn small afa-set';
    setBtn.innerHTML = ICON.sliders + '<span>Display</span><span class="sr"> settings</span>';
    bar.appendChild(setBtn);              // moved, not copied: the site's click handler stays attached
  }
  var skip = $('.skip');
  doc.body.insertBefore(bar, skip ? skip.nextSibling : doc.body.firstChild);

  /* ---------- bottom tabs ---------- */
  var nav = el('nav', 'afa-tabs');
  nav.setAttribute('aria-label', 'Main');
  var tabEls = {};
  TABS.forEach(function (t) {
    var inner = '<span class="ico">' + ICON[t.id] + '</span><span class="lab">' + t.label + '</span>';
    var node;
    if (t.id === 'camera') {
      node = el('a', 'afa-tab', inner);
      node.href = isReader ? '#' : 'reader.html';
      if (isReader) node.addEventListener('click', function (e) { e.preventDefault(); });
    } else if (isReader) {
      node = el('a', 'afa-tab', inner);
      node.href = 'index.html#' + t.id;
      node.addEventListener('click', function (e) { e.preventDefault(); location.replace(node.href); });
    } else {
      node = el('button', 'afa-tab', inner);
      node.type = 'button';
      node.addEventListener('click', function () { go(t.id); });
    }
    node.dataset.tab = t.id;
    tabEls[t.id] = node;
    nav.appendChild(node);
  });
  doc.body.appendChild(nav);

  function measure() {
    root.style.setProperty('--bar-h', bar.offsetHeight + 'px');
    root.style.setProperty('--tabs-h', nav.offsetHeight + 'px');
  }
  if (window.ResizeObserver) { var ro = new ResizeObserver(measure); ro.observe(bar); ro.observe(nav); }
  window.addEventListener('resize', measure);
  measure();

  // Hide the tab bar while the keyboard is up.
  doc.addEventListener('focusin', function (e) {
    var t = e.target;
    if (/^(TEXTAREA|SELECT)$/.test(t.tagName) || (t.tagName === 'INPUT' && !/^(checkbox|radio|range|button|submit|color)$/.test(t.type))) root.classList.add('afa-kb');
  });
  doc.addEventListener('focusout', function () { root.classList.remove('afa-kb'); });

  if (isReader) { tabEls.camera.setAttribute('aria-current', 'page'); return; }

  /* ---------- screens (home page only) ---------- */
  var SEC = {};
  ['demo', 'live', 'visual', 'hearing', 'motor', 'how'].forEach(function (id) { SEC[id] = $('#' + id); });

  var subWrap = el('div', 'afa-sub-wrap afa-off');
  var sub = el('div', 'afa-sub');
  sub.setAttribute('role', 'tablist');
  sub.setAttribute('aria-label', 'Tools');
  var subEls = {};
  SUBS.forEach(function (p) {
    var b = el('button', null, p[1]);
    b.type = 'button'; b.setAttribute('role', 'tab');
    b.addEventListener('click', function () { subCur = p[0]; render(); focusHeading(); window.scrollTo(0, 0); resizeTick(); });
    b.addEventListener('keydown', function (e) {
      var i = SUBS.findIndex(function (x) { return x[0] === subCur; });
      if (e.key === 'ArrowRight') i = (i + 1) % SUBS.length; else if (e.key === 'ArrowLeft') i = (i + SUBS.length - 1) % SUBS.length; else return;
      e.preventDefault(); subCur = SUBS[i][0]; render(); subEls[subCur].focus();
    });
    subEls[p[0]] = b; sub.appendChild(b);
  });
  subWrap.appendChild(sub);
  SEC.visual.parentNode.insertBefore(subWrap, SEC.visual);

  var cur = null, subCur = 'visual';
  function tabDef(id) { return TABS.filter(function (t) { return t.id === id; })[0]; }
  function render() {
    var secs = tabDef(cur).secs;
    Object.keys(SEC).forEach(function (k) {
      if (!SEC[k]) return;
      SEC[k].classList.toggle('afa-off', !(secs.indexOf(k) > -1 && (cur !== 'tools' || k === subCur)));
    });
    subWrap.classList.toggle('afa-off', cur !== 'tools');
    Object.keys(tabEls).forEach(function (id) {
      if (id === cur) tabEls[id].setAttribute('aria-current', 'page'); else tabEls[id].removeAttribute('aria-current');
    });
    SUBS.forEach(function (p) {
      var on = p[0] === subCur;
      subEls[p[0]].setAttribute('aria-selected', String(on));
      subEls[p[0]].tabIndex = on ? 0 : -1;
    });
    try { sessionStorage.setItem('afa-tab', cur); } catch (e) {}
  }
  function focusHeading() {                 // tell screen readers the screen changed
    var sec = SEC[tabDef(cur).secs[0]];
    if (cur === 'tools') sec = SEC[subCur];
    var h = sec && $('h2', sec);
    if (h) { h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true }); }
  }
  function resizeTick() { window.dispatchEvent(new Event('resize')); }   // the site re-measures target sizes and the tab-order overlay on resize

  function select(id) {
    if (id === cur || !tabDef(id)) return;
    cur = id; render(); window.scrollTo(0, 0); focusHeading(); resizeTick();
  }

  /* Android back button: sheet first, then back to the first screen, then leave the app. */
  var BASE = 'demo';
  function go(id) {
    if (id === cur) return;
    var st = history.state || {};
    if (id === BASE && st.afa === 'tab') { history.back(); return; }
    var next = { afa: 'tab', tab: id };
    if (st.afa === 'tab') history.replaceState(next, ''); else history.pushState(next, '');
    select(id);
  }

  // Wide tables scroll inside their own box instead of stretching the page.
  Array.prototype.forEach.call(doc.querySelectorAll('table.cc-table, table.keys'), function (t) {
    var box = el('div', 'afa-scroll');
    box.tabIndex = 0; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Table, scrolls sideways');
    t.parentNode.insertBefore(box, t); box.appendChild(t);
  });

  var howP = $('#how .sec-head p:not(.eyebrow)');
  if (howP) howP.textContent = 'The same pipeline powers the Scan tab, the extension popup and a command-line run for CI.';

  var hash = (location.hash || '').replace('#', '');
  var start = ALIAS[hash] || (tabDef(hash) && hash !== 'camera' ? hash : null);
  if (!start) { try { start = sessionStorage.getItem('afa-tab'); } catch (e) {} }
  if (!start || !tabDef(start) || start === 'camera') start = 'demo';
  BASE = start;
  if (SUBS.some(function (p) { return p[0] === hash; })) subCur = hash;
  if (hash) history.replaceState(null, '', location.pathname + location.search);
  cur = null; select(start);
  // select() focuses the heading; on first load leave focus alone
  if (doc.activeElement && doc.activeElement !== doc.body) doc.activeElement.blur();
  root.classList.add('afa-ready');

  /* ---------- display settings as a bottom sheet ---------- */
  var sheet = $('#settings');
  if (sheet && setBtn) {
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    var head = $('#setH');
    var row = el('div', 'afa-sheet-head');
    head.parentNode.insertBefore(row, head);
    row.appendChild(head);
    var done = el('button', 'btn primary small', 'Done');
    done.type = 'button';
    row.appendChild(done);
    sheet.insertBefore(el('div', 'afa-grab'), sheet.firstChild);
    var note = $('.note', sheet);
    if (note) note.textContent = 'Saved on this device. These are built-in preferences, not an overlay painted over the page.';

    var scrim = el('div', 'afa-scrim');
    scrim.hidden = true;
    doc.body.appendChild(scrim);

    var closeSheet = function () { sheet.hidden = true; setBtn.setAttribute('aria-expanded', 'false'); };
    done.addEventListener('click', closeSheet);
    scrim.addEventListener('click', closeSheet);
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });

    var wasOpen = false;
    function sheetSync() {
      var open = !sheet.hidden, st = history.state || {};
      if (open === wasOpen) return;
      wasOpen = open;
      root.classList.toggle('afa-sheet', open);
      scrim.hidden = !open;
      if (open) {
        if (st.afa !== 'sheet') history.pushState({ afa: 'sheet' }, '');
        head.tabIndex = -1; head.focus({ preventScroll: true });
      } else {
        if (st.afa === 'sheet') history.back();
        setBtn.focus({ preventScroll: true });
        resizeTick();
      }
    }
    new MutationObserver(sheetSync).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
  }

  window.addEventListener('popstate', function (e) {
    var st = e.state || {};
    if (sheet && !sheet.hidden && st.afa !== 'sheet') { sheet.hidden = true; setBtn.setAttribute('aria-expanded', 'false'); }
    if (st.afa === 'tab') select(st.tab); else if (st.afa !== 'sheet') select(BASE);
  });
})();
