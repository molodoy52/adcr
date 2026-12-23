/* Внутренние страницы ADCR: вкладки категорий, фильтр жюри, поиск по FAQ, список победителей. */

/* ------------------------------------------------------------ Категории: вкладки блоков, #reklama / #design / #students / #young */
(function () {
  'use strict';
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-tab]'));
  if (!tabs.length) return;
  function show(id, scroll) {
    var ok = tabs.some(function (t) { return t.dataset.tab === id; });
    if (!ok) return;
    tabs.forEach(function (t) {
      var on = t.dataset.tab === id;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      document.getElementById(t.dataset.tab).hidden = !on;
    });
    if (scroll) {
      var bar = document.querySelector('.ctabs');
      window.scrollTo({ top: bar.parentElement.getBoundingClientRect().top + window.scrollY - 81, behavior: 'smooth' });
    }
  }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      show(t.dataset.tab, false);
      history.replaceState(null, '', '#' + t.dataset.tab);
    });
  });
  function fromHash() { var h = location.hash.slice(1); if (h) show(h, true); }
  fromHash();
  window.addEventListener('hashchange', fromHash);
})();

/* ------------------------------------------------------------ Жюри: фильтр по направлению */
(function () {
  'use strict';
  var chips = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  var groups = Array.prototype.slice.call(document.querySelectorAll('.jgroup'));
  if (!chips.length || !groups.length) return;
  function set(f) {
    chips.forEach(function (c) { var on = c.dataset.filter === f; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    groups.forEach(function (g) {
      g.hidden = !(f === 'all' || g.dataset.group === f);
      if (!g.hidden) Array.prototype.forEach.call(g.querySelectorAll('[data-reveal], [data-reveal-group]'), function (el) { el.classList.add('is-in'); });
    });
  }
  chips.forEach(function (c) { c.addEventListener('click', function () { set(c.dataset.filter); }); });
  var h = location.hash.slice(1);
  if (h && chips.some(function (c) { return c.dataset.filter === h; })) set(h);
})();

/* ------------------------------------------------------------ FAQ: поиск и подсветка раздела в меню */
(function () {
  'use strict';
  var input = document.getElementById('faqSearch');
  if (!input) return;
  var groups = Array.prototype.slice.call(document.querySelectorAll('.faq__group'));
  var empty = document.getElementById('faqEmpty');
  var items = [];
  groups.forEach(function (g) {
    Array.prototype.forEach.call(g.querySelectorAll('.acc'), function (d) { items.push({ el: d, g: g, text: d.textContent.toLowerCase().replace(/ё/g, 'е') }); });
  });
  input.addEventListener('input', function () {
    var q = input.value.trim().toLowerCase().replace(/ё/g, 'е');
    var any = false;
    items.forEach(function (it) {
      var hit = !q || it.text.indexOf(q) !== -1;
      it.el.hidden = !hit;
      if (q) it.el.open = hit;
    });
    groups.forEach(function (g) {
      var vis = Array.prototype.some.call(g.querySelectorAll('.acc'), function (d) { return !d.hidden; });
      g.hidden = !vis; if (vis) any = true;
    });
    if (!q) items.forEach(function (it) { it.el.open = false; });
    empty.hidden = any;
  });
  /* открыть вопрос по ссылке из меню */
  var nav = Array.prototype.slice.call(document.querySelectorAll('[data-faq-nav]'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        nav.forEach(function (a) { a.classList.toggle('is-on', a.dataset.faqNav === e.target.id); });
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    groups.forEach(function (g) { io.observe(g); });
  }
})();

/* ------------------------------------------------------------ Победители: год → блок → награда */
(function () {
  'use strict';
  var DATA = window.ADCR_WINNERS, list = document.getElementById('wList');
  if (!DATA || !list) return;
  var yearsEl = document.getElementById('wYears'), groupsEl = document.getElementById('wGroups'), awardsEl = document.getElementById('wAwards'), sum = document.getElementById('wSum');
  var AW = ['золото', 'серебро', 'бронза'], AWN = { 'золото': 'Золото', 'серебро': 'Серебро', 'бронза': 'Бронза' };
  var OLD = 'https://awards.artdirectorsclub.ru/winners/?work_id=';
  var state = { year: Object.keys(DATA).sort().pop(), group: 'all', award: 'all' };
  var ARROW = '<svg class="site-arrow site-arrow--out" aria-hidden="true" focusable="false"><use href="#arrow-out"/></svg>';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function plural(n, a, b, c) { var m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : (m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c); }
  function chip(label, val, key, on, count) {
    return '<button class="chip' + (on ? ' is-on' : '') + '" type="button" data-' + key + '="' + esc(val) + '" aria-pressed="' + on + '">' + esc(label) + (count != null ? ' <i>' + count + '</i>' : '') + '</button>';
  }
  function count(cats, award) {
    var n = 0;
    cats.forEach(function (c) { c[2].forEach(function (nm) { nm[1].forEach(function (w) { if (award === 'all' || w[0] === award) n++; }); }); });
    return n;
  }
  function renderFilters() {
    var cats = DATA[state.year];
    var groups = [];
    cats.forEach(function (c) { if (c[0] && groups.indexOf(c[0]) === -1) groups.push(c[0]); });
    if (groups.indexOf(state.group) === -1) state.group = 'all';
    groupsEl.innerHTML = groups.length ? chip('Все блоки', 'all', 'group', state.group === 'all') + groups.map(function (g) {
      return chip(g, g, 'group', state.group === g, count(cats.filter(function (c) { return c[0] === g; }), 'all'));
    }).join('') : '';
    var pool = cats.filter(function (c) { return state.group === 'all' || c[0] === state.group; });
    awardsEl.innerHTML = chip('Все награды', 'all', 'award', state.award === 'all', count(pool, 'all')) + AW.map(function (a) {
      return chip(AWN[a], a, 'award', state.award === a, count(pool, a));
    }).join('');
  }
  function card(w) {
    var img = w[4] ? '<img src="assets/winners/' + w[4] + '" alt="" loading="lazy" decoding="async">' : '';
    return '<a class="wcard" href="' + OLD + esc(w[5]) + '" target="_blank" rel="noopener">' +
      '<span class="wcard__media">' + img + '<span class="wcard__award" data-a="' + esc(w[0]) + '">' + esc(AWN[w[0]] || w[0]) + '</span></span>' +
      '<span class="wcard__by">' + esc(w[1]) + '</span>' +
      '<span class="wcard__title">' + esc(w[3]) + '</span>' +
      (w[2] ? '<span class="wcard__brand">' + esc(w[2]) + '</span>' : '') + '</a>';
  }
  function renderList() {
    var cats = DATA[state.year], html = '', total = 0, lastGroup = null;
    cats.forEach(function (c) {
      if (state.group !== 'all' && c[0] !== state.group) return;
      var inner = '', n = 0;
      c[2].forEach(function (nm, i) {
        var ws = nm[1].filter(function (w) { return state.award === 'all' || w[0] === state.award; });
        ws.sort(function (a, b) { return AW.indexOf(a[0]) - AW.indexOf(b[0]); });
        if (!ws.length) return;
        n += ws.length;
        inner += '<div class="wnom"><h3 class="wnom__title"><span class="pmeta">' + ws.length + '</span>' + esc(nm[0]) + '</h3><div class="wgrid">' + ws.map(card).join('') + '</div></div>';
      });
      if (!n) return;
      total += n;
      var grp = c[0] && c[0] !== lastGroup ? '<span class="pmeta wcat__group">' + esc(c[0]) + '</span>' : '';
      lastGroup = c[0];
      html += '<section class="wcat"><div class="wcat__head"><h2 class="psub">' + grp + esc(c[1]) + '</h2><span class="pmeta">' + n + ' ' + plural(n, 'награда', 'награды', 'наград') + '</span></div>' + inner + '</section>';
    });
    list.innerHTML = html || '<p class="wempty">В этом году таких наград нет.</p>';
    sum.textContent = 'ADCR Awards ' + state.year + ' · ' + total + ' ' + plural(total, 'награда', 'награды', 'наград');
  }
  function render() { renderFilters(); renderList(); }
  function setYear(y) {
    if (!DATA[y]) return;
    state.year = y;
    Array.prototype.forEach.call(yearsEl.children, function (b) { var on = b.dataset.year === y; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    render();
  }
  yearsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-year]'); if (!b) return;
    setYear(b.dataset.year); history.replaceState(null, '', '#' + b.dataset.year);
  });
  groupsEl.addEventListener('click', function (e) { var b = e.target.closest('[data-group]'); if (!b) return; state.group = b.dataset.group; render(); });
  awardsEl.addEventListener('click', function (e) { var b = e.target.closest('[data-award]'); if (!b) return; state.award = b.dataset.award; render(); });
  var h = location.hash.slice(1);
  if (DATA[h]) setYear(h); else render();
})();
