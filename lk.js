/* ADCR Awards — личный кабинет участника (вёрстка с демо-данными в localStorage).
   Разделы переключаются по адресу: lk.html#works, #submit, #bills, #profile, #company, #associations, #voting.
   На бэкенде объект data заменяется запросами к API. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
  var today = function () { var d = new Date(); return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear(); };

  /* ============================================================ общее: шапка как на главной */
  (function () { // мобильное меню
    var btn = document.getElementById('navBurger'), menu = document.getElementById('navMenuMobile');
    if (!btn || !menu) return;
    function set(open) {
      document.documentElement.classList.toggle('is-mnav', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    }
    btn.addEventListener('click', function () { set(!document.documentElement.classList.contains('is-mnav')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1180) set(false); });
  })();
  (function () { // шапка темнеет при скролле
    var n = $('.nav'); if (!n) return;
    var f = function () { n.classList.toggle('is-scrolled', window.scrollY > 40); };
    window.addEventListener('scroll', f, { passive: true }); f();
  })();
  document.addEventListener('pointermove', function (e) { // пятно света на кнопках
    var b = e.target.closest && e.target.closest('.btn'); if (!b) return;
    var r = b.getBoundingClientRect();
    b.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    b.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
  /* волны в шапке, как на внутренних страницах (тот же шейдер, что в app.js) */
Array.prototype.forEach.call(document.querySelectorAll('.phero__waves'), function (cv) {
  'use strict';
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var gl = null;
  try { gl = cv.getContext('webgl', { antialias: false, depth: false, stencil: false, alpha: false, powerPreference: 'low-power' }); } catch (e) {}
  if (!gl) return;
  var FS = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif',
    'uniform vec2 r; uniform float t; uniform vec2 sd;',
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    '  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}',
    'void main(){',
    '  vec2 uv=gl_FragCoord.xy/r.y*1.6+sd;',
    '  vec2 q=vec2(fbm(uv*1.4+t*.035),fbm(uv*1.4+vec2(5.2,1.3)-t*.03));',
    '  float f=fbm(uv*1.25+2.1*q+t*.02);',
    '  float ln=smoothstep(.94,1.,abs(sin(f*34.)));',
    '  float c=pow(f,3.3)*1.15+ln*.26*smoothstep(.3,.8,f);',
    '  vec2 s=gl_FragCoord.xy/r;',
    '  c*=mix(.45,1.,smoothstep(.1,.9,s.x));',
    '  c*=.36;',
    '  c+=(h(gl_FragCoord.xy+fract(t))-.5)*.02;',
    '  gl_FragColor=vec4(vec3(.078+max(c,0.)),1.);',
    '}'
  ].join('\n');
  function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; }
  var vs = sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't'), uS = gl.getUniformLocation(pr, 'sd');
  /* у каждой страницы и категории свой участок рельефа */
  var seed = parseFloat(cv.getAttribute('data-seed')) || 0;
  gl.uniform2f(uS, seed * 3.7, seed * 2.3);
  var W = 0, H = 0, visible = false, raf = 0, t0 = performance.now();
  function resize() {
    var r = cv.getBoundingClientRect();
    W = Math.max(2, Math.round(r.width * .6)); H = Math.max(2, Math.round(r.height * .6));
    cv.width = W; cv.height = H; gl.viewport(0, 0, W, H);
  }
  function frame(now) {
    raf = 0;
    if (!visible) return;
    gl.uniform2f(uR, W, H); gl.uniform1f(uT, (now - t0) / 1000 + 40);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(frame);
  }
  resize();
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(cv);
  new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(frame);
  }).observe(cv);
});

  if (!$('#lk')) return;

  /* ============================================================ справочники */
  var RD_WHO = 'Агентства, бренды, независимые авторы, студии и продакшены, работающие на территории РФ';
  var CATS = {
    ad: { name: 'Реклама', rd: true, icon: 'icon-advertising', who: RD_WHO, price: '34 000 ₽',
      subs: [{ name: 'Кино и видео', noms: ['Мастерство – режиссура, кинематография и монтаж', 'Мастерство – музыка и звук', 'Мастерство – анимация, визуальные эффекты, трёхмерная графика'] },
             { name: 'Интегрированные кампании', noms: ['Интегрированная кампания', 'Социальная реклама'] }] },
    design: { name: 'Дизайн', rd: true, icon: 'icon-design', who: RD_WHO, price: '34 000 ₽',
      subs: [{ name: 'Диджитал дизайн', noms: ['Диджитал дизайн для некоммерческих и благотворительных организаций', 'Дизайн пользовательского интерфейса и опыт пользователя для веб-сайтов', 'Дизайн пользовательского интерфейса для мобильных устройств', 'Креативное использование искусственного интеллекта в диджитал дизайне', 'Мастерство визуализации данных', 'Мастерство: лучшие визуальные решения, эффекты, анимация'] },
             { name: 'Коммуникационный дизайн', noms: ['Айдентика', 'Дизайн упаковки'] }] },
    stud: { name: 'Студенты', rd: false, icon: 'icon-students', who: 'Студенты рекламных школ и профильных вузов до 25 лет', price: 'от 4 000 ₽',
      subs: [{ name: 'Дизайн', noms: ['Айдентика', 'Плакат', 'Шрифт и типографика'] }, { name: 'Реклама', noms: ['Рекламная кампания', 'Видео'] }] },
    young: { name: 'Молодые креаторы', rd: false, icon: 'icon-creators', who: 'Участники без профильного образования без ограничения по возрасту, а также студенты рекламных школ старше 25 лет', price: 'от 7 000 ₽',
      subs: [{ name: 'Дизайн', noms: ['Айдентика', 'Плакат', 'Шрифт и типографика'] }, { name: 'Реклама', noms: ['Рекламная кампания', 'Видео'] }] }
  };
  var CAT_ORDER = ['ad', 'design', 'stud', 'young'];
  /* куда можно скопировать работу: Реклама и Дизайн — между собой, МКиС — только в свой блок */
  var COPY_TO = { ad: ['ad', 'design'], design: ['ad', 'design'], stud: ['stud'], young: ['young'] };
  var COMM_NOMS = CATS.ad.subs[0].noms; // «Коммуникационная задача» только для этих номинаций
  var DISCOUNT = 0.1; // скидка за членство в ассоциациях и Клубе (Реклама и Дизайн)

  /* ============================================================ демо-данные */
  var KEY = 'adcr-lk-demo-v5';
  var SEED = {
    uid: 100, assoc: [], msgDismissed: false, messenger: '',
    company: { c1: 'Студия «Линия»', c3: '7701234567', c4: '770101001', c5: 'ООО «Линия»', c6: 'Россия', c7: 'Москва', c8: '125009, г. Москва, ул. Тверская, д. 7, оф. 12', c9: '', c10: '044525225', c11: 'ПАО Сбербанк', c12: '30101810400000000225', c13: '40702810938000012345' },
    works: [
      { id: 1, title: 'Ребрендинг кооператива «Поле»', cat: 'design', sub: 1, nom: 'Айдентика', status: 'Проверена', paid: true, team: 1, cover: 'assets/cases/krylya-lyubvi.jpg', images: ['assets/cases/krylya-lyubvi.jpg', 'assets/cases/lososiny.jpg', 'assets/cases/dogumentalki.jpg'] },
      { id: 2, title: 'Ребрендинг кооператива «Поле»', cat: 'design', sub: 1, nom: 'Дизайн упаковки', status: 'Новая', paid: false, team: 1, cover: 'assets/cases/krylya-lyubvi.jpg', images: [] },
      { id: 3, title: 'Кампания «Город слышит»', cat: 'ad', sub: 0, nom: 'Мастерство – музыка и звук', status: 'Новая', paid: false, team: 1, cover: 'assets/cases/dogumentalki.jpg', images: [] },
      { id: 5, title: 'Сайт кооператива «Поле»', cat: 'design', sub: 0, nom: 'Дизайн пользовательского интерфейса и опыт пользователя для веб-сайтов', status: 'Проверена', paid: true, team: 1, cover: 'assets/cases/krylya-lyubvi.jpg', images: [] },
      { id: 4, title: 'Шрифт «Северный»', cat: 'stud', sub: 0, nom: 'Шрифт и типографика', status: 'На голосовании', paid: true, team: 2, cover: 'assets/cases/lososiny.jpg', images: [] }
    ],
    bills: [
      { id: '2719', date: '03.12.2026', works: [1, 5], sum: 68000, status: 'Оплачен', doc: 'Счёт-оферта' },
      { id: '2724', date: '10.12.2026', works: [4], sum: 6000, status: 'Оплачен', doc: 'Чек' }
    ]
  };
  var data;
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { data = null; }
  if (!data || !data.works) data = JSON.parse(JSON.stringify(SEED));
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} };

  var hasDiscount = function () { return data.assoc.length > 0; };
  var price = function (cat, team) {
    var k = Math.min(Math.max(team || 1, 1), 3) - 1;
    if (cat === 'stud') return [4000, 6000, 8000][k];
    if (cat === 'young') return [7000, 10500, 14000][k];
    return 34000;
  };
  var finalPrice = function (w) { var p = price(w.cat, w.team); return CATS[w.cat].rd && hasDiscount() ? p * (1 - DISCOUNT) : p; };
  var catLine = function (w) { return CATS[w.cat].name + ' / ' + CATS[w.cat].subs[w.sub].name; };
  var workById = function (id) { return data.works.filter(function (w) { return w.id === id; })[0]; };
  var unpaid = function () { return data.works.filter(function (w) { return !w.paid; }); };
  var sumOf = function (list) { return list.reduce(function (a, w) { return a + finalPrice(w); }, 0); };

  var ICONS = {
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="12"/><path d="M4 16V4h12"/></svg>',
    del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  /* ============================================================ роутинг по разделам */
  var SCREENS = ['works', 'submit', 'done', 'bills', 'profile', 'company', 'associations', 'voting'];
  var form = null, current = null, skipNext = false, teamHome = null;

  function go(name, keepForm) {
    if (SCREENS.indexOf(name) < 0) name = 'works';
    if (name === 'submit' && !keepForm && current !== 'submit') resetForm({});
    current = name;
    $$('.lk-screen').forEach(function (s) { s.classList.toggle('is-active', s.getAttribute('data-screen') === name); });
    var tab = name === 'done' ? 'submit' : name;
    $$('#lkTabs a').forEach(function (a) {
      var on = a.getAttribute('data-tab') === tab;
      a.classList.toggle('is-active', on);
      if (on) { a.setAttribute('aria-current', 'page'); a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } else a.removeAttribute('aria-current');
    });
    render();
  }
  function nav(name, keepForm) {
    if (location.hash.slice(1) === name) go(name, keepForm);
    else { skipNext = keepForm; location.hash = name; }
    var top = $('.lk-head').offsetHeight - $('.nav').offsetHeight;
    if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
  }
  window.addEventListener('hashchange', function () { var k = skipNext; skipNext = false; go(location.hash.slice(1), k); });

  function render() {
    var due = unpaid(), badge = $('#billsBadge');
    badge.hidden = !due.length; badge.textContent = due.length;
    $('#msgRemind').hidden = !!(data.messenger || data.msgDismissed) || current === 'profile';
    if (current === 'works') renderWorks();
    if (current === 'submit') renderForm();
    if (current === 'done') renderDone();
    if (current === 'bills') renderBills();
  }

  /* баннер ADPASS ID в профиле: скрывается крестиком, ID копируется по клику */
  $('#adpassBanner').hidden = !!data.adpassHidden;
  $('#adpassClose').addEventListener('click', function () { data.adpassHidden = true; save(); $('#adpassBanner').hidden = true; });
  $('#adpassId').addEventListener('click', function () {
    var b = this, id = b.textContent.replace(/\D/g, '');
    var done = function () { b.classList.add('is-copied'); b.setAttribute('data-done', 'Скопировано'); setTimeout(function () { b.classList.remove('is-copied'); }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(id).then(done, done); else done();
  });

  /* напоминание о новом обязательном поле «Мессенджер» (для старых пользователей) */
  $('#msgRemindClose').addEventListener('click', function () { data.msgDismissed = true; save(); render(); });
  $('#p4').value = data.messenger || '';

  /* таймер до конца ранней стоимости, как на главной */
  (function () {
    var el = $('#lkTimer'); if (!el) return;
    var DEADLINE = new Date('2027-04-09T23:59:59+03:00').getTime();
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    function tick() {
      var t = Math.max(0, DEADLINE - Date.now()) / 1000;
      var v = { d: Math.floor(t / 86400), h: Math.floor(t % 86400 / 3600), m: Math.floor(t % 3600 / 60), s: Math.floor(t % 60) };
      $$('[data-t]', el).forEach(function (b) { b.textContent = pad(v[b.getAttribute('data-t')]); });
    }
    tick(); setInterval(tick, 1000);
  })();

  /* ============================================================ мои работы */
  function renderWorks() {
    var works = data.works, due = unpaid();
    $('#worksUnpaid').hidden = !due.length;
    $('#worksUnpaidText').innerHTML = 'Не оплачено работ: <b>' + due.length + '</b> на сумму <b>' + fmt(sumOf(due)) + ' ₽</b>. Выберите, какие оплатить, в разделе «Счета и оплата».';
    $('#worksEmpty').hidden = works.length > 0;
    $('#worksGrid').innerHTML = works.map(function (w) {
      var cover = w.cover ? '<img src="' + esc(w.cover) + '" alt="" loading="lazy">' : '<span class="work__mono" aria-hidden="true">' + esc(CATS[w.cat].name.charAt(0)) + '</span>';
      return '<article class="work">' +
        '<div class="work__cover">' + cover + '<span class="work__status' + (w.status === 'Проверена' ? ' work__status--checked' : '') + '">' + esc(w.status) + '</span></div>' +
        '<p class="work__cat">' + esc(catLine(w)) + '</p>' +
        '<h3 class="work__title">' + esc(w.title) + '</h3>' +
        '<p class="work__nom">' + esc(w.nom) + '</p>' +
        '<div class="work__foot"><span class="work__pay' + (w.paid ? ' is-paid' : '') + '">' + (w.paid ? 'Оплачено' : 'Не оплачено') + '</span><div class="work__acts">' +
          '<button type="button" class="ico-btn" data-act="preview" data-id="' + w.id + '" aria-label="Предпросмотр" title="Предпросмотр">' + ICONS.eye + '</button>' +
          '<button type="button" class="ico-btn" data-act="edit" data-id="' + w.id + '" aria-label="Редактировать" title="Редактировать">' + ICONS.edit + '</button>' +
          '<button type="button" class="ico-btn" data-act="copy" data-id="' + w.id + '" aria-label="Скопировать" title="Скопировать в другую номинацию">' + ICONS.copy + '</button>' +
          (w.paid ? '' : '<button type="button" class="ico-btn" data-act="del" data-id="' + w.id + '" aria-label="Удалить" title="Удалить">' + ICONS.del + '</button>') +
        '</div></div></article>';
    }).join('');
  }
  $('#worksGrid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var w = workById(Number(b.getAttribute('data-id'))); if (!w) return;
    var act = b.getAttribute('data-act');
    if (act === 'preview') openPreview(w.title, catLine(w) + ' · ' + w.nom, w.cover);
    if (act === 'edit') { resetForm({ cat: w.cat, sub: w.sub, nom: w.nom, editId: w.id, title: w.title, team: w.team, images: w.images, allowed: [w.cat] }); nav('submit', true); }
    if (act === 'copy') { resetForm({ cat: w.cat, sub: w.sub, nom: null, title: w.title, team: w.team, images: w.images, allowed: COPY_TO[w.cat] }); nav('submit', true); }
    if (act === 'del') {
      if (!window.confirm('Удалить работу «' + w.title + '»?')) return;
      data.works = data.works.filter(function (x) { return x.id !== w.id; }); save(); render();
    }
  });

  /* ============================================================ подача работы */
  $('#catTiles').innerHTML = CAT_ORDER.map(function (k) {
    var c = CATS[k];
    return '<button type="button" class="cat" data-cat="' + k + '" aria-pressed="false"><img class="cat__icon" src="assets/categories/' + c.icon + '.svg" alt="" width="44" height="44"><span class="cat__name">' + c.name + '</span><span class="cat__who">' + c.who + '</span><span class="cat__price">' + c.price + '</span></button>';
  }).join('');
  $('#catTiles').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]'); if (!b || b.disabled) return;
    form.cat = b.getAttribute('data-cat'); form.sub = 0; form.nom = null; renderForm();
  });

  function resetForm(p) {
    form = { cat: p.cat || null, sub: p.sub || 0, nom: p.nom || null, editId: p.editId || null, allowed: p.allowed || CAT_ORDER, members: [],
      images: (p.images || []).map(function (src) { return { id: ++data.uid, src: src }; }) };
    var f = $('#workForm'); f.reset();
    $('#fTitle').value = p.title || '';
    $$('.file', f).forEach(function (l) { if (l.id === 'galleryDrop') return; l.classList.remove('is-filled'); l.querySelector('span').textContent = 'Выберите файл'; });
    $('#team').innerHTML = '';
    setTeamSize(p.team || 1);
    $$('[data-multi]', f).forEach(function (m) { m.innerHTML = ''; addMulti(m); });
    renderGallery();
  }

  /* ---------- команда */
  function addMemberRow() {
    var id = ++data.uid; form.members.push(id);
    var row = document.createElement('div');
    row.className = 'member'; row.setAttribute('data-member', id);
    row.innerHTML = '<div class="field"><label class="field__label">ФИО *</label><input class="input" aria-label="ФИО"></div>' +
      '<div class="field" data-only="mk"><label class="field__label">Возраст *</label><input class="input" type="number" min="14" max="99" inputmode="numeric" aria-label="Возраст"></div>' +
      '<div class="field"><label class="field__label">Должность *</label><input class="input" aria-label="Должность"></div>' +
      '<div class="field"><label class="field__label">Соцсети</label><input class="input" placeholder="Ссылка на профиль" aria-label="Соцсети"></div>' +
      '<button type="button" class="ico-btn" data-remove aria-label="Удалить участника">' + ICONS.x + '</button>';
    $('#team').appendChild(row);
  }
  function setTeamSize(n) {
    n = Math.max(1, Math.min(50, n | 0));
    while (form.members.length < n) addMemberRow();
    while (form.members.length > n) { var id = form.members.pop(); var r = $('[data-member="' + id + '"]'); if (r) r.remove(); }
  }
  $('#addMember').addEventListener('click', function () { setTeamSize(form.members.length + 1); renderForm(); });
  $('#fCount').addEventListener('input', function () { if (this.value) { setTeamSize(Number(this.value)); renderForm(); } });
  $('#team').addEventListener('click', function (e) {
    var b = e.target.closest('[data-remove]'); if (!b || form.members.length < 2) return;
    var row = b.closest('[data-member]'), id = Number(row.getAttribute('data-member'));
    form.members = form.members.filter(function (x) { return x !== id; }); row.remove(); renderForm();
  });

  /* ---------- поля «Добавить ещё»: аудио и ссылки */
  function addMulti(box) {
    var kind = box.getAttribute('data-multi'), max = Number(box.getAttribute('data-max')) || 10;
    if (box.children.length >= max) return;
    var row = document.createElement('div'); row.className = 'multi__row';
    row.innerHTML = (kind === 'audio'
      ? '<label class="file"><input type="file" accept="audio/mpeg"><span>Выберите файл</span></label>'
      : '<input class="input" type="url" placeholder="https://" aria-label="' + (kind === 'video' ? 'Ссылка на видео' : 'Ссылка на сайт') + '">') +
      '<button type="button" class="ico-btn" data-multi-del aria-label="Удалить">' + ICONS.x + '</button>';
    box.appendChild(row);
    syncMulti(box);
    var inp = row.querySelector('input.input'); if (inp && box.children.length > 1) inp.focus();
  }
  function syncMulti(box) {
    var rows = box.children, max = Number(box.getAttribute('data-max')) || 10;
    $$('[data-multi-del]', box).forEach(function (b) { b.hidden = rows.length < 2; });
    var add = $('[data-add="' + box.getAttribute('data-multi') + '"]'); if (add) add.hidden = rows.length >= max;
  }
  $('#workForm').addEventListener('click', function (e) {
    var a = e.target.closest('[data-add]');
    if (a) addMulti($('[data-multi="' + a.getAttribute('data-add') + '"]'));
    var d = e.target.closest('[data-multi-del]');
    if (d) { var box = d.closest('[data-multi]'); d.closest('.multi__row').remove(); syncMulti(box); }
  });

  /* ---------- одиночные файлы */
  $('#workForm').addEventListener('change', function (e) {
    if (e.target.type !== 'file' || e.target.id === 'galleryInput') return;
    var l = e.target.closest('.file'), n = e.target.files.length;
    l.classList.toggle('is-filled', n > 0);
    l.querySelector('span').textContent = n ? e.target.files[0].name : 'Выберите файл';
  });

  /* ---------- галерея: загрузка нескольких сразу, порядок перетаскиванием */
  function addImages(files) {
    Array.prototype.forEach.call(files, function (f) { if (/^image\//.test(f.type)) form.images.push({ id: ++data.uid, src: URL.createObjectURL(f) }); });
    renderGallery();
  }
  function renderGallery() {
    $('#gallery').innerHTML = form.images.map(function (im, i) {
      return '<div class="thumb" tabindex="0" data-img="' + im.id + '" role="listitem" aria-label="Изображение ' + (i + 1) + ' из ' + form.images.length + '. Стрелки влево и вправо меняют порядок"><img src="' + esc(im.src) + '" alt=""><span class="thumb__num">' + (i + 1) + '</span><button type="button" class="thumb__del" data-img-del="' + im.id + '" aria-label="Удалить изображение">' + ICONS.x + '</button></div>';
    }).join('');
    $('#gallery').setAttribute('role', 'list');
    $('#galleryDrop span').textContent = form.images.length ? '+ Добавить ещё изображения' : 'Перетащите сюда изображения или выберите сразу несколько';
  }
  $('#galleryInput').addEventListener('change', function () { addImages(this.files); this.value = ''; });
  var drop = $('#galleryDrop');
  ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('is-over'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove('is-over'); }); });
  drop.addEventListener('drop', function (e) { e.preventDefault(); addImages(e.dataTransfer.files); });

  (function () { // сортировка мышью и пальцем
    var g = $('#gallery'), dragId = null, overEl = null;
    var idx = function (id) { for (var i = 0; i < form.images.length; i++) if (form.images[i].id === id) return i; return -1; };
    g.addEventListener('click', function (e) {
      var d = e.target.closest('[data-img-del]'); if (!d) return;
      var id = Number(d.getAttribute('data-img-del'));
      form.images = form.images.filter(function (im) { return im.id !== id; }); renderGallery();
    });
    g.addEventListener('pointerdown', function (e) {
      var t = e.target.closest('.thumb'); if (!t || e.target.closest('[data-img-del]')) return;
      e.preventDefault();
      dragId = Number(t.getAttribute('data-img')); t.classList.add('is-drag');
      g.setPointerCapture(e.pointerId);
    });
    g.addEventListener('pointermove', function (e) {
      if (dragId == null) return;
      var el = document.elementFromPoint(e.clientX, e.clientY), t = el && el.closest('.thumb');
      if (overEl && overEl !== t) overEl.classList.remove('is-over');
      overEl = t && Number(t.getAttribute('data-img')) !== dragId ? t : null;
      if (overEl) overEl.classList.add('is-over');
    });
    function end() {
      if (dragId == null) return;
      if (overEl) {
        var from = idx(dragId), to = idx(Number(overEl.getAttribute('data-img')));
        var item = form.images.splice(from, 1)[0];
        form.images.splice(to, 0, item);
      }
      dragId = null; overEl = null; renderGallery();
    }
    g.addEventListener('pointerup', end);
    g.addEventListener('pointercancel', end);
    g.addEventListener('keydown', function (e) { // стрелками с клавиатуры
      var t = e.target.closest('.thumb'); if (!t || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault();
      var id = Number(t.getAttribute('data-img')), i = idx(id), j = i + (e.key === 'ArrowLeft' ? -1 : 1);
      if (j < 0 || j >= form.images.length) return;
      var tmp = form.images[i]; form.images[i] = form.images[j]; form.images[j] = tmp; renderGallery();
      var n = $('[data-img="' + id + '"]'); if (n) n.focus();
    });
  })();

  /* ---------- номинации и итог */
  $('#fSub').addEventListener('change', function () { form.sub = Number(this.value); form.nom = null; renderForm(); });
  $('#fNoms').addEventListener('change', function (e) { if (e.target.name === 'nom') { form.nom = e.target.value; renderForm(); } });
  $('#fAgree').addEventListener('change', function () { renderForm(); });

  function renderForm() {
    var c = form.cat ? CATS[form.cat] : null;
    $$('#catTiles .cat').forEach(function (b) {
      var k = b.getAttribute('data-cat'), on = k === form.cat;
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.disabled = form.allowed.indexOf(k) < 0;
    });
    $('#noCatHint').hidden = !!c;
    $('#workForm').hidden = !c;
    $('#submitTitle').textContent = form.editId ? 'Редактировать работу' : 'Подать работу';
    if (!c) return;
    var f = $('#workForm'), mode = c.rd ? 'rd' : 'mk';
    $$('[data-only]', f).forEach(function (el) { el.hidden = el.getAttribute('data-only') !== mode; });
    $$('.member', f).forEach(function (m) { m.classList.toggle('member--mk', !c.rd); });
    /* у МКиС количество участников и команда идут сразу после «Наименования участника» */
    var tg = $('#teamGroup');
    if (!teamHome) { teamHome = document.createComment('team'); tg.parentNode.insertBefore(teamHome, tg); }
    if (!c.rd) $('#fAuthorWrap').insertAdjacentElement('afterend', tg);
    else teamHome.parentNode.insertBefore(tg, teamHome.nextSibling);
    var sub = $('#fSub');
    sub.innerHTML = c.subs.map(function (s, i) { return '<option value="' + i + '">' + esc(s.name) + '</option>'; }).join('');
    sub.value = String(form.sub);
    $('#fNoms').innerHTML = c.subs[form.sub].noms.map(function (n) {
      return '<label class="radio"><input type="radio" name="nom" value="' + esc(n) + '"' + (form.nom === n ? ' checked' : '') + '><span class="radio__dot" aria-hidden="true"></span><span>' + esc(n) + '</span></label>';
    }).join('');
    $('#fCommWrap').hidden = !(c.rd && COMM_NOMS.indexOf(form.nom) >= 0);
    $('#fD4Label').textContent = (c.rd ? 'Результаты проекта' : 'Итоговый вывод по проекту / На что жюри должны обратить своё внимание') + ' *';
    $('#teamTitle').textContent = c.rd ? 'Состав креативной команды' : 'Участники';
    $('#teamHint').textContent = c.rd
      ? 'Без ограничения по числу участников. Если указываете Instagram или другие запрещённые в РФ соцсети, пропишите это под звёздочкой, например: *Instagram — соцсеть признана экстремистской и запрещена на территории РФ. Соцсети выводятся у работы в разделе «Победители».'
      : 'Для подтверждения возраста направьте документ на adcrclub@akarussia.ru, при командной подаче — на каждого участника. Имена, должности, соцсети и возраст видит только Оргкомитет, жюри их не видит.';
    if (document.activeElement !== $('#fCount')) $('#fCount').value = form.members.length;
    var base = price(form.cat, form.members.length), disc = c.rd && hasDiscount();
    $('#fPrice').textContent = fmt(disc ? base * (1 - DISCOUNT) : base) + ' ₽';
    $('#fPayNote').textContent = (c.rd ? (disc ? 'С учётом скидки 10% за членство в ассоциациях. ' : '') : 'Цена зависит от числа участников: 1, 2 или 3 и более. ') + 'Оплатить можно после отправки в разделе «Счета и оплата»: выберите одну или несколько работ и оплатите одним платежом.';
    $('#fSend').textContent = form.editId ? 'Сохранить изменения' : 'Отправить работу';
    $('#fSend').classList.toggle('is-disabled', !(form.nom && $('#fAgree').checked));
  }

  $('#fPreview').addEventListener('click', function () {
    var c = CATS[form.cat];
    openPreview($('#fTitle').value || 'Название работы', c.name + ' / ' + c.subs[form.sub].name + (form.nom ? ' · ' + form.nom : ''), form.images[0] && form.images[0].src, c.name.charAt(0));
  });

  $('#workForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.nom || !$('#fAgree').checked) return;
    var t = $('#fTitle');
    if (!t.value.trim()) { t.classList.add('is-error'); t.focus(); return; }
    t.classList.remove('is-error');
    var imgs = form.images.map(function (im) { return im.src; }).filter(function (s) { return s.indexOf('blob:') !== 0; }); // демо: загруженные файлы не сохраняем
    if (form.editId) {
      var w = workById(form.editId);
      w.title = t.value.trim(); w.sub = form.sub; w.nom = form.nom; w.team = form.members.length; w.images = imgs;
    } else {
      data.works.unshift({ id: ++data.uid, title: t.value.trim(), cat: form.cat, sub: form.sub, nom: form.nom, status: 'Новая', paid: false, team: form.members.length, cover: null, images: imgs });
    }
    data.lastRd = CATS[form.cat].rd;
    save();
    nav('done');
  });
  $('#fTitle').addEventListener('input', function () { this.classList.remove('is-error'); });

  function renderDone() {
    var due = unpaid(), b = $('#donePay');
    b.hidden = !due.length;
    b.textContent = 'Оплатить ' + fmt(sumOf(due)) + ' ₽';
    $('#doneText').innerHTML = data.lastRd === false
      ? 'Остались вопросы? Напишите нашему менеджеру (<a href="mailto:adcrclub@akarussia.ru">adcrclub@akarussia.ru</a>), он вам обязательно поможет!'
      : 'Вы можете редактировать её до конца подачи заявок.<br>Остались вопросы? Свяжитесь с нами: <a href="mailto:adcrclub@akarussia.ru">adcrclub@akarussia.ru</a>';
  }

  /* ============================================================ счета и оплата */
  var sel = null; // null — выбраны все неоплаченные
  var payState = null;
  function chosen() { var ids = sel || unpaid().map(function (w) { return w.id; }); return unpaid().filter(function (w) { return ids.indexOf(w.id) >= 0; }); }

  function renderBills() {
    var due = unpaid(), ch = chosen();
    var method = ($('input[name="payMethod"]:checked') || {}).value || 'invoice';
    $('#payRows').innerHTML = due.map(function (w) {
      var on = ch.indexOf(w) >= 0, full = price(w.cat, w.team), fin = finalPrice(w);
      return '<label class="check pay-row"><input type="checkbox" data-pay="' + w.id + '"' + (on ? ' checked' : '') + '><span class="check__box" aria-hidden="true"></span>' +
        '<span class="pay-row__info"><span class="pay-row__title">' + esc(w.title) + '</span><span class="pay-row__cat">' + esc(catLine(w) + ' · ' + w.nom) + '</span></span>' +
        '<span class="pay-row__sum">' + fmt(fin) + ' ₽' + (fin < full ? '<span class="pay-row__state"><s>' + fmt(full) + ' ₽</s></span>' : '') + (w.bill ? '<span class="pay-row__state">Счёт № ' + esc(w.bill) + ' выставлен</span>' : '') + '</span></label>';
    }).join('');
    $('#payEmpty').hidden = due.length > 0;
    $('#payAllWrap').hidden = due.length < 2;
    $('#payAll').checked = due.length > 0 && ch.length === due.length;
    $('#payAll').indeterminate = ch.length > 0 && ch.length < due.length;
    $('#payTotal').textContent = fmt(sumOf(ch)) + ' ₽';
    $('#payLine').textContent = ch.length ? 'Выбрано работ: ' + ch.length + ' из ' + due.length : due.length ? 'Выберите работы для оплаты' : 'Нет работ для оплаты';
    var anyRd = ch.some(function (w) { return CATS[w.cat].rd; });
    $('#payDiscount').hidden = !(hasDiscount() && anyRd);
    $('#payDiscount').textContent = 'Скидка 10% за членство в ассоциациях учтена для работ «Реклама» и «Дизайн».';
    var reqOk = renderReq(), invoice = method === 'invoice';
    $('#reqCard').hidden = !invoice;
    var btn = $('#payBtn');
    btn.textContent = method === 'card' ? 'Оплатить ' + fmt(sumOf(ch)) + ' ₽' : 'Выставить счёт';
    btn.classList.toggle('is-disabled', !ch.length || (invoice && !reqOk));
    $('#payForm').hidden = !!payState; $('#payDone').hidden = !payState;
    if (payState) {
      $('#payDoneTitle').textContent = payState === 'card' ? 'Оплата прошла' : 'Счёт выставлен';
      $('#payDoneText').textContent = payState === 'card' ? 'Оплата получена, чек отправлен на почту.' : 'Счёт-оферта отправлена на почту. Работы станут «Оплачено», когда оплата поступит.';
      $('#payDoneDoc').textContent = payState === 'card' ? 'Скачать чек' : 'Скачать счёт-оферту';
    }
    $('#billsRows').innerHTML = data.bills.map(function (b) {
      var what = '<ul class="bill-items">' + b.works.map(function (id) {
        var w = workById(id);
        if (!w) return '<li class="bill-item"><span class="bill-item__info"><span class="bill-item__title">Работа удалена</span></span></li>';
        return '<li class="bill-item"><span class="bill-item__info"><span class="bill-item__title">' + esc(w.title) + '</span><span class="bill-item__cat">' + esc(catLine(w) + ' · ' + w.nom) + '</span></span><span class="bill-item__sum">' + fmt(finalPrice(w)) + ' ₽</span></li>';
      }).join('') + '</ul>';
      return '<tr><td>' + esc(b.id) + '</td><td>' + esc(b.date) + '</td><td>' + what + '</td><td><span class="tag' + (b.status === 'Оплачен' ? ' tag--on' : '') + '">' + esc(b.status) + '</span></td><td>' + fmt(b.sum) + ' ₽</td><td><a href="#">' + esc(b.doc) + '</a></td></tr>';
    }).join('');
  }
  $('#payRows').addEventListener('change', function (e) {
    var id = Number(e.target.getAttribute('data-pay')); if (!id) return;
    var ids = chosen().map(function (w) { return w.id; });
    sel = e.target.checked ? ids.concat(id) : ids.filter(function (x) { return x !== id; });
    renderBills();
  });
  $('#payAll').addEventListener('change', function () { sel = this.checked ? null : []; renderBills(); });
  $$('input[name="payMethod"]').forEach(function (r) { r.addEventListener('change', renderBills); });
  $('#payBtn').addEventListener('click', function () {
    var ch = chosen(); if (!ch.length) return;
    var card = $('input[name="payMethod"]:checked').value === 'card';
    var id = String(2725 + data.bills.length);
    data.bills.unshift({ id: id, date: today(), works: ch.map(function (w) { return w.id; }), sum: sumOf(ch), status: card ? 'Оплачен' : 'Не оплачен', doc: card ? 'Чек' : 'Счёт-оферта' });
    ch.forEach(function (w) { if (card) w.paid = true; else w.bill = id; });
    save(); payState = card ? 'card' : 'invoice'; sel = null; render();
  });
  /* реквизиты: короткая карточка в блоке оплаты и правка во всплывающем окне */
  var REQ_KEYS = ['c5', 'c3', 'c8', 'c10', 'c11', 'c12', 'c13'];
  function renderReq() {
    var c = data.company, ok = REQ_KEYS.every(function (k) { return c[k]; });
    $('#reqName').textContent = c.c5 || 'Юрлицо не указано';
    $('#reqLine').textContent = [c.c3 && 'ИНН ' + c.c3, c.c4 && 'КПП ' + c.c4, c.c11, c.c13 && 'р/с ···' + c.c13.slice(-4)].filter(Boolean).join(' · ');
    $('#reqWarn').hidden = ok;
    $('#reqCard').classList.toggle('is-empty', !ok);
    $('#reqEdit').textContent = ok ? 'Изменить' : 'Заполнить';
    return ok;
  }
  var reqLast = null;
  function openReq() {
    reqLast = document.activeElement;
    $$('#reqForm [data-req]').forEach(function (i) { i.value = data.company[i.getAttribute('data-req')] || ''; i.classList.remove('is-error'); var er = i.parentNode.querySelector('.field__error'); if (er) er.hidden = true; });
    $('#reqModal').hidden = false; $('#r5').focus();
  }
  function closeReq() { $('#reqModal').hidden = true; if (reqLast) reqLast.focus(); }
  $('#reqEdit').addEventListener('click', openReq);
  $('#reqClose').addEventListener('click', closeReq);
  $('#reqCancel').addEventListener('click', closeReq);
  $('#reqModal').addEventListener('click', function (e) { if (e.target === this) closeReq(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#reqModal').hidden) closeReq(); });
  $('#reqForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate($('#reqForm'))) return;
    $$('#reqForm [data-req]').forEach(function (i) { var k = i.getAttribute('data-req'); data.company[k] = i.value; var f = document.getElementById(k); if (f) f.value = i.value; });
    save(); closeReq(); renderBills();
  });

  $('#payDoneOk').addEventListener('click', function () { payState = null; renderBills(); });

  /* ============================================================ предпросмотр */
  var lastFocus = null;
  function openPreview(title, line, cover, mono) {
    lastFocus = document.activeElement;
    $('#pvTitle').textContent = title; $('#pvCat').textContent = line;
    $('#pvCover').innerHTML = cover ? '<img src="' + esc(cover) + '" alt="">' : '<span class="work__mono" aria-hidden="true">' + esc(mono || '') + '</span>';
    $('#preview').hidden = false; $('#pvClose').focus();
  }
  function closePreview() { $('#preview').hidden = true; if (lastFocus) lastFocus.focus(); }
  $('#pvClose').addEventListener('click', closePreview);
  $('#preview').addEventListener('click', function (e) { if (e.target === this) closePreview(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#preview').hidden) closePreview(); });

  /* ============================================================ проверка полей */
  function fmtPhone(v) {
    var d = v.replace(/\D/g, '');
    if (!d) return '';
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    var r = '+7';
    if (d.length > 1) r += ' (' + d.slice(1, 4);
    if (d.length >= 4) r += ')';
    if (d.length > 4) r += ' ' + d.slice(4, 7);
    if (d.length > 7) r += '-' + d.slice(7, 9);
    if (d.length > 9) r += '-' + d.slice(9, 11);
    return r;
  }
  /* на лету: в телефон и цифровые поля нельзя ввести буквы */
  document.addEventListener('input', function (e) {
    var i = e.target; if (!i.matches || !i.matches('.input')) return;
    if (i.hasAttribute('data-phone')) i.value = fmtPhone(i.value);
    var n = i.getAttribute('data-digits');
    if (n) { var v = i.value.replace(/\D/g, '').slice(0, Number(n)); if (v !== i.value) i.value = v; }
    if (i.classList.contains('is-error')) checkField(i);
  });
  document.addEventListener('focusout', function (e) {
    var i = e.target; if (i.matches && i.matches('.input') && i.value) checkField(i);
  });
  function fieldError(i) {
    var v = i.value.trim();
    if (i.required && !v) return 'Заполните поле';
    if (!v) return '';
    if (i.hasAttribute('data-phone') && v.replace(/\D/g, '').length !== 11) return 'Введите номер полностью: +7 и 10 цифр';
    if (i.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Проверьте адрес почты, например name@studio.ru';
    if (i.type === 'url' && !/^https?:\/\/[^\s.]+\.\S{2,}/.test(v)) return 'Ссылка должна начинаться с https://';
    if (i.hasAttribute('data-messenger') && !/^@[\w.]{3,}$|^\+?[\d\s()-]{10,}$|^(https?:\/\/)?(t\.me|vk\.com|vk\.ru|max\.ru)\/\S+$/i.test(v)) return 'Укажите @username, номер телефона или ссылку на профиль';
    if (i.pattern && !new RegExp('^(?:' + i.pattern + ')$').test(v)) return i.getAttribute('data-msg') || 'Проверьте формат';
    if (i.minLength > 0 && v.length < i.minLength) return 'Не короче ' + i.minLength + ' символов';
    var same = i.getAttribute('data-same');
    if (same && v !== document.getElementById(same).value) return 'Пароли не совпадают';
    return '';
  }
  function checkField(i) {
    var msg = fieldError(i), field = i.closest('.field'), el = field && field.querySelector('.field__error');
    i.classList.toggle('is-error', !!msg); i.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (field) {
      if (msg && !el) {
        el = document.createElement('p'); el.className = 'field__error'; el.id = i.id + '-err'; el.setAttribute('role', 'alert');
        i.insertAdjacentElement('afterend', el); i.setAttribute('aria-describedby', el.id);
      }
      if (el) { el.textContent = msg; el.hidden = !msg; }
    }
    return !msg;
  }
  function validate(f) {
    var first = null;
    $$('.input', f).forEach(function (i) { if (i.offsetParent === null) return; if (!checkField(i) && !first) first = i; });
    if (first) first.focus();
    return !first;
  }

  /* ============================================================ профиль, компания, клубы и ассоциации */
  Object.keys(data.company).forEach(function (k) { var f = document.getElementById(k); if (f) f.value = data.company[k]; });
  var assocBoxes = $$('#assocForm input[type=checkbox]');
  assocBoxes.forEach(function (b, i) { b.checked = data.assoc.indexOf(i) >= 0; });
  $$('form[data-save]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate(f)) return;
      if (f.id === 'assocForm') data.assoc = assocBoxes.map(function (b, i) { return b.checked ? i : -1; }).filter(function (i) { return i >= 0; });
      if (f.contains($('#p4'))) data.messenger = $('#p4').value.trim();
      if (f.id === 'companyForm') $$('#companyForm input').forEach(function (i) { data.company[i.id] = i.value.trim(); });
      save(); render();
      var s = $('.form__saved', f); s.hidden = false;
      clearTimeout(f._t); f._t = setTimeout(function () { s.hidden = true; }, 2500);
    });
  });

  resetForm({});
  go((location.hash || '#works').slice(1));
})();
