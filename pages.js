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

/* ------------------------------------------------------------ Победители: год → блок → награда, попап кейса */
(function () {
  'use strict';
  var DATA = window.ADCR_WINNERS, list = document.getElementById('wList');
  if (!DATA || !list) return;
  var yearsEl = document.getElementById('wYears'), groupsEl = document.getElementById('wGroups'), awardsEl = document.getElementById('wAwards'), sum = document.getElementById('wSum');
  var AW = ['золото', 'серебро', 'бронза'], AWN = { 'золото': 'Золото', 'серебро': 'Серебро', 'бронза': 'Бронза' };
  var OLD = 'https://awards.artdirectorsclub.ru';
  var state = { year: Object.keys(DATA).sort().pop(), group: 'all', award: 'all' };
  var shown = [];          /* работы в текущем порядке — для стрелок в попапе */
  var works = {};          /* подробности кейсов по годам, грузятся при первом открытии */

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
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
    var cats = DATA[state.year], groups = [];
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
  function card(w, i) {
    var img = w[4] ? '<img src="assets/winners/' + w[4] + '" alt="" loading="lazy" decoding="async">' : '';
    return '<a class="wcard" href="#' + state.year + '-' + esc(w[5]) + '" data-i="' + i + '">' +
      '<span class="wcard__media">' + img + '<span class="wcard__award" data-a="' + esc(w[0]) + '">' + esc(AWN[w[0]] || w[0]) + '</span></span>' +
      '<span class="wcard__by">' + esc(w[1]) + '</span>' +
      '<span class="wcard__title">' + esc(w[3]) + '</span>' +
      (w[2] ? '<span class="wcard__brand">' + esc(w[2]) + '</span>' : '') + '</a>';
  }
  function renderList() {
    var cats = DATA[state.year], html = '', total = 0, lastGroup = null;
    shown = [];
    cats.forEach(function (c) {
      if (state.group !== 'all' && c[0] !== state.group) return;
      var inner = '', n = 0;
      c[2].forEach(function (nm) {
        var ws = nm[1].filter(function (w) { return state.award === 'all' || w[0] === state.award; });
        ws.sort(function (a, b) { return AW.indexOf(a[0]) - AW.indexOf(b[0]); });
        if (!ws.length) return;
        n += ws.length;
        inner += '<div class="wnom"><h3 class="wnom__title">' + esc(nm[0]) + '</h3><div class="wgrid">' + ws.map(function (w) {
          shown.push({ w: w, nom: nm[0], cat: c[1], group: c[0] });
          return card(w, shown.length - 1);
        }).join('') + '</div></div>';
      });
      if (!n) return;
      total += n;
      var grp = c[0] && c[0] !== lastGroup ? '<span class="pmeta wcat__group">' + esc(c[0]) + '</span>' : '';
      lastGroup = c[0];
      html += '<section class="wcat"><div class="wcat__head"><h2 class="wcat__title">' + grp + esc(c[1]) + '</h2><span class="pmeta">' + n + ' ' + plural(n, 'награда', 'награды', 'наград') + '</span></div>' + inner + '</section>';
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

  /* ---------- попап кейса ---------- */
  function loadYear(y) {
    if (works[y]) return works[y];
    works[y] = fetch('assets/data/works/' + y + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    works[y].catch(function () { delete works[y]; });
    return works[y];
  }
  function abs(u) { return u.charAt(0) === '/' ? OLD + u : u; }
  function embed(u) {
    var m;
    if ((m = u.match(/player\.vimeo\.com\/video\/(\d+)/))) return 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1';
    if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([0-9a-f]+))?/))) return 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1' + (m[2] ? '&h=' + m[2] : '');
    if ((m = u.match(/youtu\.be\/([\w-]{6,})/)) || (m = u.match(/[?&]v=([\w-]{6,})/)) || (m = u.match(/youtube\.com\/(?:embed|shorts)\/([\w-]{6,})/))) return 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1';
    if ((m = u.match(/rutube\.ru\/video\/([0-9a-f]{20,})/))) return 'https://rutube.ru/play/embed/' + m[1];
    return '';
  }
  var M = null, cur = -1, slide = 0, lastFocus = null;
  function build() {
    M = document.createElement('div');
    M.className = 'wmodal';
    M.innerHTML = '<div class="wmodal__backdrop" data-close></div>' +
      '<div class="wmodal__dialog" role="dialog" aria-modal="true" aria-labelledby="wmTitle">' +
        '<div class="wmodal__bar">' +
          '<span class="pmeta wmodal__crumbs" id="wmCrumbs"></span>' +
          '<div class="wmodal__tools">' +
            '<button class="wmodal__btn" type="button" data-copy>Скопировать ссылку</button>' +
            '<button class="arrow arrow--prev" type="button" data-step="-1" aria-label="Предыдущая работа"><svg class="site-arrow" aria-hidden="true"><use href="#arrow-prev"/></svg></button>' +
            '<button class="arrow arrow--next" type="button" data-step="1" aria-label="Следующая работа"><svg class="site-arrow" aria-hidden="true"><use href="#arrow-next"/></svg></button>' +
            '<button class="wmodal__close" type="button" data-close aria-label="Закрыть"><span></span><span></span></button>' +
          '</div>' +
        '</div>' +
        '<div class="wmodal__scroll" id="wmBody"></div>' +
      '</div>';
    document.body.appendChild(M);
    M.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) return close();
      var st = e.target.closest('[data-step]'); if (st) return open(cur + (+st.dataset.step), true);
      var sl = e.target.closest('[data-slide]'); if (sl) return go(+sl.dataset.slide);
      var sg = e.target.closest('[data-sstep]'); if (sg) return go(slide + (+sg.dataset.sstep));
      var pl = e.target.closest('[data-play]'); if (pl) return play(pl);
      var cp = e.target.closest('[data-copy]');
      if (cp) {
        var done = function () { cp.textContent = 'Ссылка скопирована'; setTimeout(function () { cp.textContent = 'Скопировать ссылку'; }, 1800); };
        if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done, done); else done();
      }
    });
  }
  function mediaHTML(it) {
    if (it[0] === 'v') {
      var src = embed(it[1]);
      return '<div class="wslide wslide--video" data-play data-src="' + esc(src) + '" data-href="' + esc(it[1]) + '">' +
        '<img src="' + esc(it[2]) + '" alt="" loading="lazy"><span class="wslide__play" aria-hidden="true"></span>' +
        '<button class="wslide__label" type="button">' + (src ? 'Смотреть видео' : 'Открыть видео') + '</button></div>';
    }
    return '<div class="wslide"><img src="' + esc(abs(it[1])) + '" alt="" loading="lazy"></div>';
  }
  function play(el) {
    var src = el.dataset.src;
    if (!src) { window.open(el.dataset.href, '_blank', 'noopener'); return; }
    el.dataset.poster = el.innerHTML;
    el.innerHTML = '<iframe src="' + esc(src) + '" title="Видео кейса" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>';
    el.removeAttribute('data-play');
  }
  function go(i) {
    var track = M.querySelector('.wgal__track'); if (!track) return;
    var n = track.children.length;
    slide = (i + n) % n;
    /* остановить видео на уходящем слайде */
    Array.prototype.forEach.call(track.children, function (s, k) {
      if (k !== slide && s.querySelector('iframe') && s.dataset.poster) { s.innerHTML = s.dataset.poster; s.setAttribute('data-play', ''); }
    });
    track.style.transform = 'translate3d(' + (-slide * 100) + '%,0,0)';
    Array.prototype.forEach.call(M.querySelectorAll('[data-slide]'), function (t) { t.classList.toggle('is-on', +t.dataset.slide === slide); });
    var c = M.querySelector('.wgal__count'); if (c) c.textContent = (slide + 1) + ' / ' + n;
  }
  function fill(item, d) {
    var w = item.w, g = (d && d.g) || [];
    if (!g.length && w[4]) g = [['i', 'assets/winners/' + w[4]]];
    var gal = '';
    if (g.length) {
      gal = '<div class="wgal"><div class="wgal__view"><div class="wgal__track">' + g.map(mediaHTML).join('') + '</div>' +
        (g.length > 1 ? '<button class="wgal__nav wgal__nav--prev" type="button" data-sstep="-1" aria-label="Предыдущее изображение"><svg class="site-arrow" aria-hidden="true"><use href="#arrow-prev"/></svg></button>' +
          '<button class="wgal__nav wgal__nav--next" type="button" data-sstep="1" aria-label="Следующее изображение"><svg class="site-arrow" aria-hidden="true"><use href="#arrow-next"/></svg></button><span class="wgal__count"></span>' : '') +
        '</div>' + (g.length > 1 ? '<div class="wgal__thumbs">' + g.map(function (it, k) {
          var t = it[0] === 'v' ? it[2] : abs(it[1]);
          return '<button class="wgal__thumb' + (it[0] === 'v' ? ' is-video' : '') + '" type="button" data-slide="' + k + '" aria-label="' + (it[0] === 'v' ? 'Видео ' : 'Изображение ') + (k + 1) + '"><img src="' + esc(t) + '" alt="" loading="lazy"></button>';
        }).join('') + '</div>' : '') + '</div>';
    }
    var body = d === undefined ? '<p class="wmodal__loading">Загружаем описание…</p>' : (d && d.b ? d.b : '<p>Описание кейса появится позже.</p>');
    document.getElementById('wmCrumbs').textContent = [item.group, item.cat, item.nom].filter(Boolean).join(' · ');
    document.getElementById('wmBody').innerHTML =
      '<header class="wmodal__head">' +
        '<span class="wcard__award" data-a="' + esc(w[0]) + '">' + esc(AWN[w[0]] || w[0]) + ' · ' + state.year + '</span>' +
        '<h2 class="wmodal__title" id="wmTitle">' + esc(w[3]) + '</h2>' +
        '<dl class="wmodal__facts"><div><dt>Автор</dt><dd>' + esc(w[1]) + '</dd></div>' + (w[2] ? '<div><dt>Бренд</dt><dd>' + esc(w[2]) + '</dd></div>' : '') + '<div><dt>Номинация</dt><dd>' + esc(item.nom) + '</dd></div></dl>' +
      '</header>' + gal +
      '<div class="wmodal__text rich">' + body + '</div>';
    slide = 0; if (g.length) go(0);
    M.querySelector('[data-step="-1"]').disabled = cur <= 0;
    M.querySelector('[data-step="1"]').disabled = cur >= shown.length - 1;
  }
  function open(i, keep) {
    if (i < 0 || i >= shown.length) return;
    if (!M) build();
    if (!keep) lastFocus = document.activeElement;
    cur = i;
    var item = shown[i], id = item.w[5], y = state.year;
    history.replaceState(null, '', '#' + y + '-' + id);
    fill(item, undefined);
    document.documentElement.classList.add('is-wmodal');
    requestAnimationFrame(function () { M.classList.add('is-open'); });
    M.querySelector('.wmodal__scroll').scrollTop = 0;
    if (!keep) M.querySelector('.wmodal__close').focus({ preventScroll: true });
    loadYear(y).then(function (all) { if (cur === i) fill(item, all[id] || null); }, function () { if (cur === i) fill(item, null); });
  }
  function close() {
    if (!M) return;
    M.classList.remove('is-open');
    document.documentElement.classList.remove('is-wmodal');
    setTimeout(function () { if (!M.classList.contains('is-open')) document.getElementById('wmBody').innerHTML = ''; }, 300);
    history.replaceState(null, '', '#' + state.year);
    cur = -1;
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  list.addEventListener('click', function (e) {
    var a = e.target.closest('.wcard'); if (!a) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); open(+a.dataset.i);
  });
  document.addEventListener('keydown', function (e) {
    if (cur < 0) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') { if (M.querySelector('.wgal__track') && M.querySelector('.wgal__track').children.length > 1 && e.shiftKey) go(slide + 1); else open(cur + 1, true); }
    else if (e.key === 'ArrowLeft') { if (M.querySelector('.wgal__track') && M.querySelector('.wgal__track').children.length > 1 && e.shiftKey) go(slide - 1); else open(cur - 1, true); }
  });
  /* свайп по галерее */
  var sx = null;
  document.addEventListener('touchstart', function (e) { if (e.target.closest && e.target.closest('.wgal__view')) sx = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 40) go(slide + (dx < 0 ? 1 : -1));
  }, { passive: true });

  /* стартовое состояние из адреса: #2025 или #2025-9350 */
  var h = location.hash.slice(1).split('-');
  if (DATA[h[0]]) setYear(h[0]); else render();
  if (h[1]) {
    var k = -1; shown.forEach(function (s, i) { if (k < 0 && s.w[5] === h[1]) k = i; });
    if (k >= 0) open(k);
  }
})();
