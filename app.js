/* ADCR Awards 2027 — главная: слайдер «Зачем участвовать», форма подписки и единый
   фоновый эффект из букв ADCR. Одна система частиц на одном canvas сквозь весь тёмный
   блок: hero (поле у курсора) → «Цифры» (поток справа налево) → «О конкурсе» (сборка в логотип).
   Состояния не переключаются, а плавно сменяют друг друга по весам, зависящим от скролла. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var wrap01 = function (v) { return ((v % 1) + 1) % 1; };
  var TAU = Math.PI * 2;

  /* ============================================================ 1. Слайдер «Зачем участвовать» */
  var track = $('#whyTrack'), prevBtn = $('#whyPrev'), nextBtn = $('#whyNext'), countEl = $('#whyCount');
  var segs = $$('#whyProgress .why__seg');
  var slides = track ? $$('.slide', track) : [];
  var slideIdx = 0, slideW = 424, slideGap = 24, maxShift = 0, lastPage = 0;

  function measureSlider() {
    if (!slides.length) return;
    slideW = slides[0].getBoundingClientRect().width;
    slideGap = parseFloat(getComputedStyle(track).gap) || 24;
    var viewport = track.parentElement.getBoundingClientRect().width;
    var padStart = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    var padEnd = parseFloat(getComputedStyle(track).paddingRight) || 0;
    var step = slideW + slideGap;
    maxShift = Math.max(0, padStart + slides.length * slideW + slideGap * (slides.length - 1) + padEnd - viewport);
    /* число страниц = число позиций ленты с учётом прижатия к правому краю:
       при 1440 это 6 позиций из 8 слайдов — пагинатор и счётчик считаем по ним */
    lastPage = Math.max(0, Math.ceil((maxShift - 1) / step));
    if (slideIdx > lastPage) slideIdx = lastPage;
  }
  function paintSlider() {
    if (!slides.length) return;
    var shift = Math.min(slideIdx * (slideW + slideGap), maxShift);
    track.style.transform = 'translate3d(' + (-shift) + 'px,0,0)';
    var pages = lastPage + 1;
    if (countEl) countEl.textContent = ('0' + (slideIdx + 1)).slice(-2) + ' / ' + ('0' + pages).slice(-2);
    prevBtn.disabled = slideIdx === 0;
    nextBtn.disabled = slideIdx === lastPage;
    /* сегментов ровно под число страниц; лишние скрыты на случай других брейкпоинтов */
    segs.forEach(function (s, i) { s.style.display = i < pages ? '' : 'none'; s.classList.toggle('is-on', i <= slideIdx); });
  }
  function goSlide(i) { slideIdx = clamp(i, 0, lastPage); paintSlider(); }
  if (track) {
    prevBtn.addEventListener('click', function () { goSlide(slideIdx - 1); });
    nextBtn.addEventListener('click', function () { goSlide(slideIdx + 1); });
    $('#whySlider').addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); goSlide(slideIdx + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goSlide(slideIdx - 1); }
    });
    window.addEventListener('resize', function () { measureSlider(); paintSlider(); });
    measureSlider(); paintSlider();

    /* свайп пальцем и перетаскивание мышью; короткий тап по правой/левой половине листает */
    var sliderEl = $('#whySlider');
    var drag = null;
    sliderEl.style.touchAction = 'pan-y';
    sliderEl.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, dx: 0, moved: false, base: Math.min(slideIdx * (slideW + slideGap), maxShift), id: e.pointerId, t: Date.now() };
    });
    sliderEl.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dx) < 6) return;
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
        drag.moved = true;
        sliderEl.setPointerCapture(e.pointerId);
        track.style.transition = 'none';
        sliderEl.classList.add('is-drag');
      }
      drag.dx = dx;
      var shift = drag.base - dx;
      if (shift < 0) shift *= .35;
      if (shift > maxShift) shift = maxShift + (shift - maxShift) * .35;
      track.style.transform = 'translate3d(' + (-shift) + 'px,0,0)';
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag; drag = null;
      track.style.transition = '';
      sliderEl.classList.remove('is-drag');
      if (d.moved) {
        var step = slideW + slideGap;
        var fast = Date.now() - d.t < 300 && Math.abs(d.dx) > 30;
        var n = fast ? (d.dx < 0 ? 1 : -1) : -Math.round(d.dx / step);
        goSlide(slideIdx + n);
        return;
      }
      if (e && e.type === 'pointerup') {
        var r = sliderEl.getBoundingClientRect();
        goSlide(slideIdx + (e.clientX > r.left + r.width / 2 ? 1 : -1));
      }
    }
    sliderEl.addEventListener('pointerup', endDrag);
    sliderEl.addEventListener('pointercancel', endDrag);
    sliderEl.addEventListener('dragstart', function (e) { e.preventDefault(); });
    /* горизонтальная прокрутка тачпадом */
    var wheelLock = 0;
    sliderEl.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 12) return;
      e.preventDefault();
      var now = Date.now(); if (now < wheelLock) return;
      wheelLock = now + 450;
      goSlide(slideIdx + (e.deltaX > 0 ? 1 : -1));
    }, { passive: false });
  }

  /* ============================================================ 2. Подписка */
  var form = $('#subscribeForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('#subscribeEmail');
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
      input.style.borderColor = ok ? '' : '#BBBCBD';
      input.setCustomValidity(ok ? '' : 'Укажите корректный e-mail');
      if (!ok) { input.reportValidity(); return; }
      var consent = $('#subscribeConsent');
      if (consent && !consent.checked) {
        consent.closest('.consent').classList.add('is-error');
        consent.focus();
        return;
      }
      input.value = '';
      if (consent) consent.checked = false;
      var btn = form.querySelector('button');
      var was = btn.textContent;
      btn.textContent = 'Готово ✓';
      setTimeout(function () { btn.textContent = was; }, 1800);
    });
    var consentEl = $('#subscribeConsent');
    if (consentEl) consentEl.addEventListener('change', function () { consentEl.closest('.consent').classList.remove('is-error'); });
  }

  /* ============================================================ 2a. Закреплённая шапка и плашка ранней цены */
  (function () {
    var nav = $('.nav'), bar = $('#earlybar'), heroEl = $('#screen'), foot = $('#footer');
    var closed = false;
    try { closed = sessionStorage.getItem('earlybarClosed') === '1'; } catch (e) {}
    var DEADLINE = new Date('2027-04-09T23:59:59+03:00').getTime();
    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      if (nav) nav.classList.toggle('is-scrolled', y > 40);
      if (!bar) return;
      var heroEnd = heroEl ? heroEl.querySelector('.hero').getBoundingClientRect().bottom : 0;
      var footTop = foot ? foot.getBoundingClientRect().top : Infinity;
      var show = !closed && Date.now() < DEADLINE && heroEnd < 0 && footTop > window.innerHeight * .6;
      bar.classList.toggle('is-on', show);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
    if (!bar) return;
    $('#earlyClose').addEventListener('click', function () {
      closed = true; bar.classList.remove('is-on');
      try { sessionStorage.setItem('earlybarClosed', '1'); } catch (e) {}
    });
    var cells = {};
    bar.querySelectorAll('[data-t]').forEach(function (el) { cells[el.getAttribute('data-t')] = el; });
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function tick() {
      var left = Math.max(0, Math.floor((DEADLINE - Date.now()) / 1000));
      cells.d.textContent = pad(Math.floor(left / 86400));
      cells.h.textContent = pad(Math.floor(left % 86400 / 3600));
      cells.m.textContent = pad(Math.floor(left % 3600 / 60));
      cells.s.textContent = pad(left % 60);
      if (!left) bar.classList.remove('is-on');
    }
    tick(); setInterval(tick, 1000);
  })();

  /* ============================================================ 3. Тёмный первый экран: волны + буквы ADCR
     Два canvas размером с окно (position: fixed внутри .screen с clip-path), поэтому
     стоимость кадра не зависит от высоты блока. Оба цикла спят, когда .screen вне экрана.
     Мышь ни на что не влияет: волны и буквы живут сами и управляются только скроллом.

     Буквы: hero (редкое мерцающее поле) → «Цифры» (поток справа налево по полосе)
     → «О конкурсе» (собираются в логотип ADCR, затем проявляется настоящий SVG). */
  var screen = $('#screen'), hero = $('.hero'), rail = $('.stats__rail'), aboutLead = $('.about__lead');
  var markImg = $('.about__mark img'), liquidCv = $('#liquidCanvas'), cv = $('#screenCanvas');
  if (!screen || !hero || !cv || !liquidCv) return;
  if (reduceMotion) { document.documentElement.classList.add('reduced-motion'); return; }

  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var vw = innerWidth, vh = innerHeight;
  var visible = true;

  /* ---------- 3.1 волны: WebGL-шейдер ----------
     Доменно-искажённый fbm с тонкими «топографическими» линиями. Рисуется в пониженном
     разрешении (волны мягкие, апскейл незаметен) и затемнён, чтобы текст читался. */
  var waves = (function () {
    var gl = null;
    try { gl = liquidCv.getContext('webgl', { antialias: false, depth: false, stencil: false, alpha: false, powerPreference: 'low-power' }); } catch (e) { gl = null; }
    if (!gl) return null;
    var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    var FS = [
      '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif',
      'uniform vec2 r; uniform float t; uniform float fade;',
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
      '  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
      'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}',
      'void main(){',
      '  vec2 uv=gl_FragCoord.xy/min(r.x,r.y);',                       /* на портретных экранах тот же масштаб рельефа */
      '  vec2 q=vec2(fbm(uv*1.4+t*.035),fbm(uv*1.4+vec2(5.2,1.3)-t*.03));',
      '  float f=fbm(uv*1.25+2.1*q+t*.02);',
      '  float ln=smoothstep(.94,1.,abs(sin(f*34.)));',               /* тонкие линии рельефа */
      '  float c=pow(f,3.3)*1.15+ln*.26*smoothstep(.3,.8,f);',
      '  vec2 s=gl_FragCoord.xy/r;',
      '  c*=mix(.55,1.,smoothstep(.15,.95,s.x));',                     /* слева под заголовком темнее */
      '  c*=.52*fade;',
      '  c+=(h(gl_FragCoord.xy+fract(t))-.5)*.025;',                   /* лёгкое зерно против бандинга */
      '  gl_FragColor=vec4(vec3(max(c,0.)),1.);',
      '}'
    ].join('\n');
    function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) ? o : null; }
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't'), uF = gl.getUniformLocation(pr, 'fade');
    var W = 0, H = 0;
    return {
      resize: function () {
        var sc = vw < 760 ? .5 : .6;
        W = Math.max(2, Math.round(vw * sc)); H = Math.max(2, Math.round(vh * sc));
        liquidCv.width = W; liquidCv.height = H; gl.viewport(0, 0, W, H);
      },
      draw: function (time, fade) {
        gl.uniform2f(uR, W, H); gl.uniform1f(uT, time); gl.uniform1f(uF, fade);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  })();
  if (!waves) screen.classList.add('no-webgl');

  /* ---------- 3.2 буквы: спрайты вместо fillText ----------
     Каждая буква отрисована один раз в белом на offscreen-canvas; в кадре — только
     drawImage с матрицей и прозрачностью. Это в разы дешевле, чем менять font и fillText. */
  var ctx = cv.getContext('2d');
  var GLYPHS = ['A', 'D', 'C', 'R'];
  var FONT = '700 {s}px Geist, Inter, system-ui, sans-serif';
  var SPR = 64, sprites = [];
  function buildSprites() {
    sprites = GLYPHS.map(function (ch) {
      var c = document.createElement('canvas'); c.width = c.height = SPR;
      var g = c.getContext('2d');
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = FONT.replace('{s}', SPR * .78);
      g.fillText(ch, SPR / 2, SPR / 2 + SPR * .03);
      return c;
    });
  }

  /* ---------- 3.3 геометрия (координаты документа внутри .screen) ---------- */
  var geo = { top: 0, h: 0, heroH: 0, railTop: 0, railBot: 0, aboutTop: 0, logo: null, pts: [] };
  function docTop(el) { return el.getBoundingClientRect().top + (window.scrollY || 0); }

  function buildLogoTargets() {
    if (!markImg) { geo.pts = []; return; }
    var r = markImg.getBoundingClientRect();
    if (r.width < 8) { geo.pts = []; geo.logo = null; return; }   // логотип скрыт (мобильная вёрстка)
    var lw = Math.max(40, Math.round(r.width)), lh = Math.max(40, Math.round(r.height));
    geo.logo = { x: r.left, y: r.top + (window.scrollY || 0) - geo.top, w: lw, h: lh };
    var off = document.createElement('canvas'); off.width = lw; off.height = lh;
    var g = off.getContext('2d');
    var data = null;
    try {
      // контур «AD / CR» жирным Geist, растянутый в габариты логотипа (как в референсе)
      g.fillStyle = '#fff'; g.textBaseline = 'top'; g.textAlign = 'left';
      g.font = '900 ' + (lh * .5) + 'px Geist, Inter, system-ui, sans-serif';
      [['AD', 0], ['CR', lh * .5]].forEach(function (row) {
        var m = g.measureText(row[0]).width || 1;
        g.save(); g.translate(0, row[1]); g.scale(lw * .99 / m, 1); g.fillText(row[0], 0, 0); g.restore();
      });
      data = g.getImageData(0, 0, lw, lh).data;
    } catch (e) { data = null; }
    var cap = vw < 760 ? 420 : (vw < 1280 ? 560 : 880);
    var pts = [];
    for (var step = 4; step <= 30; step++) {
      pts = [];
      if (!data) break;
      for (var y = step >> 1; y < lh; y += step) for (var x = step >> 1; x < lw; x += step) {
        if (data[(y * lw + x) * 4 + 3] > 120) pts.push({ x: geo.logo.x + x, y: geo.logo.y + y });
      }
      if (pts.length <= cap) break;
    }
    for (var i = pts.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0, t = pts[i]; pts[i] = pts[j]; pts[j] = t; }
    geo.pts = pts;
  }

  function measure() {
    vw = innerWidth; vh = innerHeight;
    cv.width = Math.round(vw * DPR); cv.height = Math.round(vh * DPR);
    if (waves) waves.resize();
    geo.top = docTop(screen);
    geo.h = screen.offsetHeight;
    geo.heroH = hero.offsetHeight + (parseFloat(getComputedStyle(screen).paddingTop) || 0);
    if (rail) { geo.railTop = docTop(rail) - geo.top; geo.railBot = geo.railTop + rail.offsetHeight; }
    else { geo.railTop = geo.heroH + 160; geo.railBot = geo.railTop + 200; }
    geo.aboutTop = aboutLead ? docTop(aboutLead) - geo.top : geo.railBot + 300;
    // на телефоне логотип стоит над текстом — сборку запускаем по нему, иначе она запаздывает
    if (markImg && markImg.parentNode.offsetWidth > 8) geo.aboutTop = Math.min(geo.aboutTop, docTop(markImg.parentNode) - geo.top);
    buildLogoTargets();
  }

  /* ---------- 3.4 частицы ---------- */
  var pool = [];
  /* курсор: буквы на первом экране проявляются и тянутся к нему (волны на мышь не реагируют) */
  var ptr = { x: -9999, y: -9999, on: false };
  document.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; } }, { passive: true });
  document.documentElement.addEventListener('mouseleave', function () { ptr.on = false; });
  var CUR_R = 220, CUR_IN = 95;
  function makeParticle(i) {
    return {
      g: i % 4, seed: Math.random(),
      // hero: редкое поле, буквы медленно дрейфуют и мерцают
      hx: rand(0, vw), hy: rand(0, 1), hvx: rand(-6, 6), hvy: rand(-4, 4), hs: rand(11, 22), hr: rand(-.3, .3), heat: 0, show: 0,
      tw: rand(.25, .9), ph: rand(0, TAU),
      // поток в «Цифрах»
      fx: rand(-.1, 1.1), fy: Math.random(), depth: rand(.3, 1), fs: rand(12, 22), fr: rand(-.25, .1),
      // логотип: подлёт по спирали
      ang: rand(0, TAU), spin: (Math.random() < .5 ? -1 : 1) * rand(1, 2.4), rad: rand(120, 560), delay: Math.random() * .4, ls: rand(6.5, 9.5),
      target: null, x: 0, y: 0, s: 12, r: 0, a: 0, init: false
    };
  }
  function layoutPool() {
    measure();
    var n = vw < 760 ? 440 : (vw < 1280 ? 640 : 960);
    while (pool.length < n) pool.push(makeParticle(pool.length));
    pool.length = n;
    for (var i = 0; i < n; i++) pool[i].target = geo.pts.length ? geo.pts[i % geo.pts.length] : null;
  }

  /* ---------- 3.5 скролл → веса состояний ---------- */
  function weights(scrollY) {
    var focus = scrollY + vh * .5 - geo.top;            // центр окна в координатах .screen
    var fly = smooth((focus - (geo.heroH - vh * .2)) / (vh * .7));
    var logo = smooth((focus - (geo.aboutTop - vh * .3)) / (vh * .55));
    return { fly: fly, logo: logo };
  }

  /* ---------- 3.6 кадр ---------- */
  var last = performance.now(), time = 0, raf = 0;
  function frame(now) {
    raf = 0;
    if (!visible) return;
    var dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;
    var sy = window.scrollY || 0;
    var off = geo.top - sy;                               // сдвиг .screen относительно окна
    var W = weights(sy);

    if (waves) {
      // к блоку «О конкурсе» волны заметно гаснут, остаются буквы
      waves.draw(time, 1 - W.logo * .55);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    var k = 1 - Math.exp(-dt * 5);
    var flowTop = geo.railTop - 130, flowSpan = (geo.railBot + 130) - flowTop;
    var heroH = geo.heroH;
    var logoDone = 0;

    for (var i = 0; i < pool.length; i++) {
      var p = pool[i];
      var wl = smooth(W.logo * 1.12 - p.seed * .12);
      var wf = smooth(W.fly * 1.15 - p.seed * .14) * (1 - wl);
      var wh = 1 - wf - wl; if (wh < 0) wh = 0;

      // A. hero: дрейф + мерцание
      p.hx += p.hvx * dt; p.hy += p.hvy * dt / heroH;
      // близость к курсору (в координатах окна)
      var near = 0;
      if (ptr.on && wh > .01) {
        var ddx = p.hx - ptr.x, ddy = p.hy * heroH + off - ptr.y, dd = Math.sqrt(ddx * ddx + ddy * ddy);
        if (dd < CUR_R) {
          near = Math.pow(1 - dd / CUR_R, 1.4);
          // буквы держатся кольцом вокруг курсора: издалека слегка тянутся,
          // ближе CUR_IN — расходятся, поэтому в одной точке не слипаются
          var rin = CUR_IN * (.55 + p.seed * .9);          // у каждой буквы свой радиус — кольцо рыхлое
          var push = dd < rin ? (rin - dd) / rin * 2.6 : -near * .22;
          var inv = dd > .001 ? 1 / dd : 0;
          var mx = ddx * inv * push * 60 * dt, my = ddy * inv * push * 60 * dt;
          p.hx += mx; p.hy += my / heroH;
        }
      }
      p.show += (near - p.show) * Math.min(1, dt * (near > p.show ? 7 : 1.4));
      p.heat = near > .05 ? Math.min(1, p.heat + dt * 2.4) : Math.max(0, p.heat - dt * .8);
      if (p.hx < -30) p.hx = vw + 20; else if (p.hx > vw + 30) p.hx = -20;
      if (p.hy < 0) p.hy += 1; else if (p.hy > 1) p.hy -= 1;
      var ax = p.hx, ay = p.hy * heroH;
      // без курсора — редкое тихое мерцание, у курсора буквы проявляются ярко
      var aa = .025 + .07 * Math.max(0, Math.sin(time * p.tw + p.ph)) + p.show * .75 + p.heat * .08;
      if (ay > heroH - 80) aa *= (heroH - ay) / 80;     // мягкий низ hero

      // B. поток в «Цифрах»
      p.fx -= (p.depth * .018 + .008) * dt * (.8 + W.fly * .6);
      if (p.fx < -.06) p.fx += 1.12;
      var bx = p.fx * vw, by = flowTop + p.fy * flowSpan + Math.sin(time * (1 + p.depth) + p.ph) * 10;
      var ba = (p.depth > .85 ? .55 : p.depth > .55 ? .36 : .2) * Math.min(1, wf * 1.6);

      // C. логотип
      var cx = bx, cy = by, cs = 6, ca = 0, cr = 0;
      if (p.target) {
        var e = smooth((W.logo - p.delay) / (1 - p.delay));
        var rad = p.rad * Math.pow(1 - e, 1.3), an = p.ang + p.spin * (1 - e);
        cx = p.target.x + Math.cos(an) * rad; cy = p.target.y + Math.sin(an) * rad * .74;
        cs = lerp(p.fs * .7, p.ls, e); cr = p.fr * (1 - e) * 1.4;
        ca = (.25 + .75 * e) * Math.min(1, wl * 1.25);
        logoDone += e;
      }

      var tx = ax * wh + bx * wf + cx * wl, ty = ay * wh + by * wf + cy * wl;
      var ts = p.hs * wh + p.fs * wf + cs * wl, tr = p.hr * wh + (p.fr + Math.sin(time * .8 + p.ph) * .1) * wf + cr * wl;
      var ta = aa * wh + ba * wf + ca * wl;
      if (!p.init) { p.x = tx; p.y = ty; p.s = ts; p.r = tr; p.a = ta; p.init = true; }
      else { p.x += (tx - p.x) * k; p.y += (ty - p.y) * k; p.s += (ts - p.s) * k; p.r += (tr - p.r) * k; p.a += (ta - p.a) * k; }

      if (p.a < .015) continue;
      var py = p.y + off;
      if (py < -40 || py > vh + 40) continue;
      var sc = p.s / SPR * DPR, cos = Math.cos(p.r) * sc, sin = Math.sin(p.r) * sc;
      ctx.globalAlpha = p.a > 1 ? 1 : p.a;
      ctx.setTransform(cos, sin, -sin, cos, p.x * DPR, py * DPR);
      ctx.drawImage(sprites[p.g], -SPR / 2, -SPR / 2);
    }
    ctx.globalAlpha = 1;

    raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  /* ---------- 3.7 жизненный цикл ---------- */
  buildSprites();
  layoutPool();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; wake(); }, { rootMargin: '100px 0px' }).observe(screen);
  }
  var rsz = 0;
  window.addEventListener('resize', function () { clearTimeout(rsz); rsz = setTimeout(layoutPool, 120); });
  window.addEventListener('load', layoutPool);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { buildSprites(); layoutPool(); });
  wake();
})();
/* ============================================================ 4. Отзывы резидентов: слайдер открыток
   По 2 открытки на экране (на телефоне — по одной), стрелки, свайп/перетаскивание,
   клавиатура. «Читать полностью» открывает открытку крупно с прокруткой длинного текста. */
(function () {
  'use strict';
  var section = document.getElementById('reviews');
  var vp = document.getElementById('rvViewport'), track = document.getElementById('rvTrack');
  if (!section || !vp || !track) return;
  var prevBtn = document.getElementById('rvPrev'), nextBtn = document.getElementById('rvNext');
  var countEl = document.getElementById('rvCount'), bar = document.getElementById('rvBar');
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var R = 'assets/reviews/', REF_W = 329;

  var PEOPLE = [
    { name: 'Александр Алексеев', role: 'Президент Art Directors<br>Club of Russia', bg: 'card-bg.png', frame: 'stamp-frame.png', photo: 'portrait-alekseev.png', pw: 70.817, ph: 75.714, px: 0.54, py: -0.39,
      quote: '«Победа в ADCR Awards — это не только статуэтка, но и потенциальное приглашение в профессиональное сообщество ADCR. Преимущества резидентства — закрытые мероприятия и образовательные форматы, подарки от партнёров, специальные предложения и нетворкинг с теми, кто задаёт индустриальную повестку.»' },
    { name: 'Юрьева Виолетта', role: 'СМО Natura Siberica', bg: 'card-bg-yuryeva.png', frame: 'stamp-frame-yuryeva.png', photo: 'yuryeva-184.png', pw: 114.92, ph: 86.24, px: 0.13, py: 6.56,
      fullQuote: 'В первую очередь меня с премией «НПБК. Эффективность» связывает близость к стремлению совершенствовать отрасль. Для меня большая честь быть частью Экспертного совета премии «НПБК. Эффективность». Это не просто конкурс, а одно из ключевых направлений для развития маркетинга и бизнеса в России.\n\nНу и, конечно, дружба и убежденность в том, что маркетинг и реклама должны быть не только креативными, но и измеримыми, обоснованными с точки зрения бизнес-результатов.\n\nВ данной премии важны не красивые обещания и лозунги, а реальные цифры и доказанный вклад в рост компании. Это и большой экспертный состав — доказательная эффективность того, что это основа премии и её главное отличие от других отраслевых наград.\n\nИменно поэтому бренды и агентства возвращаются сюда год за годом. Это платформа для диалога на языке бизнес-показателей, где можно не только получить заслуженное признание, но и научиться у лучших, задав новый стандарт для всей отрасли.\n\nКомандам, которые сомневаются, подавать кейс или нет, я бы сказал одно: сам процесс подготовки заявки — это глубочайший аудит своей работы. Это возможность структурировать победу, понять её истинные причины и превратить успешный проект в методологию, которая будет приносить результаты снова и снова. Не упускайте шанс быть честно оцененными самыми строгими и профессиональными судьями.',
      quote: 'В первую очередь меня с премией «НПБК. Эффективность» связывает близость к стремлению совершенствовать отрасль. Для меня большая честь быть частью Экспертного совета премии «НПБК. Эффективность». Это не просто конкурс, а одно из ключевых направлений для развития маркетинга и бизнеса в России.\n\nНу и, конечно, дружба и убежденность в том, что маркетинг и реклама должны быть не только креативными, но и измеримыми, обоснованными с точки зрения бизнес-результатов. В данной премии важны не красивые обещания и лозунги, а реальные цифры и доказанный вклад в рост компании.\n\nКомандам, которые сомневаются, подавать кейс или нет, я бы сказал одно: сам процесс подготовки заявки — это глубочайший аудит своей работы. Это возможность структурировать победу, понять её истинные причины и превратить успешный проект в методологию, которая будет приносить результаты снова и снова.' },
    { name: 'Пушкина Татьяна', role: 'Бренд-директор Лента', bg: 'card-bg-pushkina.png', frame: 'stamp-frame-pushkina.png', photo: 'zhdanovich-185.png', pw: 114.55, ph: 135.80, px: 3.78, py: 30.96,
      quote: '«НПБК. Эффективность» — премия, которая выдерживает баланс в оценке результатов и новизне коммуникационных решений в основе кейсов. Участвовать — обязательно, если хотите поделиться успешными проектами и вдохновить другие бренды на новые ориентиры эффективности!' },
    { name: 'Жданович Оксана', role: 'Директор по маркетингу и<br>клиентскому опыту ИНВИТРО', bg: 'card-bg-zhdanovich.png', frame: 'stamp-frame-zhdanovich.png', photo: 'zhdanovich-186.png', pw: 148.35, ph: 83.52, px: 0.45, py: 0.09,
      quote: '«НПБК. Эффективность» для меня — это профессиональный маяк. В отличие от некоторых других наград, где часто побеждает креатив ради креатива, здесь в основе лежит строгая аналитика и доказанный бизнес-результат.\n\nБыть частью жюри — значит участвовать в формировании отраслевого стандарта, когда маркетинг оценивают не по красоте картинки, а по его способности решать реальные бизнес-задачи и приносить измеримую пользу.\n\nПобеда или даже попадание в шорт-лист — это не просто трофей. Это, своего рода, сертификат качества для инвестора, гендиректора или клиента.' }
  ];
  var N = PEOPLE.length;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* открытка: эталонная сетка 329 × 185.38 в em, 1em = ширина / 329 */
  function postcardHTML(P, full) {
    var q = esc(P.quote).replace(/\n\n/g, full ? '</p><p class="pc__quote">' : ' ');
    return '<img class="pc__paper" src="' + R + P.bg + '" alt="" loading="lazy">' +
      '<div class="pc__body' + (full ? ' pc__body--full' : '') + '"><p class="pc__quote">' + q + '</p>' +
        (full ? '' : '<button type="button" class="pc__more" data-rv-open>Читать полностью</button>') + '</div>' +
      '<img class="pc__postmark" src="' + R + 'stamp-side.png" alt="" loading="lazy">' +
      '<div class="pc__stamp"><img class="pc__frame" src="' + R + P.frame + '" alt="" loading="lazy">' +
        '<div class="pc__window"><img class="pc__photo" src="' + R + P.photo + '" alt="" loading="lazy" style="--pw:' + P.pw + 'em;--ph:' + P.ph + 'em;--px:' + P.px + 'em;--py:' + P.py + 'em"></div></div>' +
      '<div class="pc__author"><p class="pc__name">' + P.name + '</p><p class="pc__role">' + P.role + '</p><span class="pc__rule"></span></div>';
  }

  track.innerHTML = PEOPLE.map(function (P, i) {
    return '<article class="rv-slide" data-i="' + i + '" aria-roledescription="слайд" aria-label="' + (i + 1) + ' из ' + N + ': ' + esc(P.name) + '">' +
      '<div class="pc">' + postcardHTML(P, false) + '</div></article>';
  }).join('');
  var slides = Array.prototype.slice.call(track.children);

  var idx = 0, perView = 2, step = 0, maxIdx = 0;
  function measure() {
    var cs = getComputedStyle(vp);
    var cw = vp.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    perView = cw < 860 ? 1 : 2;
    var gap = parseFloat(getComputedStyle(track).columnGap) || 24;
    var w = (cw - gap * (perView - 1)) / perView;
    slides.forEach(function (s) { s.style.width = w + 'px'; s.firstChild.style.fontSize = (w / REF_W) + 'px'; });
    step = w + gap;
    maxIdx = Math.max(0, N - perView);
    idx = clamp(idx, 0, maxIdx);
  }
  function paint(dx) {
    track.style.transform = 'translate3d(' + (-idx * step + (dx || 0)) + 'px,0,0)';
    if (countEl) countEl.textContent = pad(idx + 1) + (perView > 1 ? '–' + pad(idx + perView) : '') + ' / ' + pad(N);
    prevBtn.disabled = idx === 0; nextBtn.disabled = idx === maxIdx;
    if (bar) { bar.style.width = (perView / N * 100) + '%'; bar.style.transform = 'translateX(' + (idx * 100 / perView) + '%)'; }
    var dotsEl = document.getElementById('rvDots');
    if (dotsEl) {
      if (dotsEl.children.length !== maxIdx + 1) {
        dotsEl.innerHTML = '';
        for (var k = 0; k <= maxIdx; k++) {
          var d = document.createElement('button');
          d.type = 'button';
          d.setAttribute('aria-label', 'Отзыв ' + (k + 1));
          d.dataset.rvPage = k;
          dotsEl.appendChild(d);
        }
      }
      Array.prototype.forEach.call(dotsEl.children, function (d, k) {
        d.classList.toggle('is-on', k === idx);
        d.setAttribute('aria-current', k === idx ? 'true' : 'false');
      });
    }
    slides.forEach(function (s, i) {
      var on = i >= idx && i < idx + perView;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
      s.querySelectorAll('button').forEach(function (b) { b.tabIndex = on ? 0 : -1; });
    });
  }
  function go(i) { idx = clamp(i, 0, maxIdx); track.classList.remove('is-drag'); paint(); }
  var dots = document.getElementById('rvDots');
  if (dots) dots.addEventListener('click', function (e) {
    var button = e.target.closest('[data-rv-page]');
    if (button) go(+button.dataset.rvPage);
  });
  prevBtn.addEventListener('click', function () { go(idx - 1); });
  nextBtn.addEventListener('click', function () { go(idx + 1); });
  vp.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
  });

  /* перетаскивание мышью и свайп */
  var drag = null;
  vp.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || e.target.closest('button')) return;
    drag = { x: e.clientX, y: e.clientY, dx: 0, lock: null, id: e.pointerId };
  });
  vp.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.lock) { if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return; drag.lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; if (drag.lock === 'x') { vp.setPointerCapture(e.pointerId); track.classList.add('is-drag'); } }
    if (drag.lock !== 'x') return;
    // у краёв — сопротивление
    if ((idx === 0 && dx > 0) || (idx === maxIdx && dx < 0)) dx *= .3;
    drag.dx = dx; paint(dx);
  });
  function endDrag() {
    if (!drag) return;
    var d = drag; drag = null;
    if (d.lock !== 'x') return;
    var th = Math.min(120, step * .18);
    go(d.dx < -th ? idx + 1 : d.dx > th ? idx - 1 : idx);
  }
  vp.addEventListener('pointerup', endDrag);
  vp.addEventListener('pointercancel', endDrag);

  /* ---------- попап с полным текстом ---------- */
  var modal = null;
  function renderModal(i, dir) {
    var card = modal.card, P = PEOPLE[i];
    card.innerHTML = '<img class="rv-focus__paper" src="' + R + P.bg + '" alt="">' +
      '<div class="rv-focus__heading">' +
        '<div class="rv-focus__portrait"><img class="rv-focus__portrait-frame" src="' + R + P.frame + '" alt="">' +
          '<div class="rv-focus__portrait-window"><img class="rv-focus__portrait-photo" src="' + R + P.photo + '" alt="" style="--pw:' + P.pw + 'em;--ph:' + P.ph + 'em;--px:' + P.px + 'em;--py:' + P.py + 'em"></div></div>' +
        '<div class="rv-focus__person"><h2 class="rv-focus__name" id="rvFullName">' + esc(P.name) + '</h2><p class="rv-focus__role">' + P.role + '</p></div>' +
      '</div><div class="rv-focus__divider"></div>' +
      '<div class="rv-focus__text" tabindex="0" aria-label="Полный текст отзыва"><p>' + esc(P.fullQuote || P.quote).replace(/\n\n/g, '</p><p>') + '</p></div>' +
      '<button class="rv-focus__close" type="button" data-rv-close aria-label="Закрыть отзыв"><img src="assets/icon-review-close.svg" alt="" width="50" height="50"></button>';
    card.classList.remove('is-enter-next', 'is-enter-prev');
    if (dir) { void card.offsetWidth; card.classList.add(dir > 0 ? 'is-enter-next' : 'is-enter-prev'); }
    modal.i = i;
  }
  function openModal(i, trigger) {
    if (modal) return;
    var wrap = document.createElement('div');
    wrap.className = 'rv-focus';
    wrap.innerHTML = '<div class="rv-focus__backdrop" data-rv-close></div>' +
      '<div class="rv-focus__dialog" role="dialog" aria-modal="true" aria-labelledby="rvFullName"><div class="rv-focus__letter"></div></div>';
    document.body.appendChild(wrap);
    document.body.classList.add('rv-lock');
    modal = { wrap: wrap, card: wrap.querySelector('.rv-focus__letter'), trigger: trigger, i: i };
    renderModal(i, 0);
    requestAnimationFrame(function () { wrap.classList.add('is-open'); });
    wrap.querySelector('.rv-focus__close').focus({ preventScroll: true });
    wrap.addEventListener('click', function (e) {
      if (e.target.closest('[data-rv-close]')) closeModal();
    });
  }
  function closeModal() {
    if (!modal) return;
    var m = modal; modal = null;
    m.wrap.classList.remove('is-open');
    document.body.classList.remove('rv-lock');
    setTimeout(function () { m.wrap.remove(); }, reduceMotion ? 0 : 320);
    if (m.trigger) m.trigger.focus({ preventScroll: true });
  }
  track.addEventListener('click', function (e) {
    var b = e.target.closest('[data-rv-open]');
    if (b) openModal(+b.closest('.rv-slide').getAttribute('data-i'), b);
  });
  document.addEventListener('keydown', function (e) {
    if (!modal) return;
    if (e.key === 'Escape') closeModal();
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      var dir = e.key === 'ArrowRight' ? 1 : -1;
      renderModal((modal.i + dir + N) % N, dir);
      modal.wrap.querySelector('.rv-focus__close').focus({ preventScroll: true });
    } else if (e.key === 'Tab') {
      var text = modal.wrap.querySelector('.rv-focus__text'), close = modal.wrap.querySelector('.rv-focus__close');
      e.preventDefault();
      (document.activeElement === close ? text : close).focus({ preventScroll: true });
    }
  });

  var rsz = 0;
  window.addEventListener('resize', function () { clearTimeout(rsz); rsz = setTimeout(function () { measure(); paint(); }, 100); });
  measure(); paint();
  window.addEventListener('load', function () { measure(); paint(); });
})();

(function () {
  'use strict';
  var mobile = window.matchMedia('(max-width: 720px)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  ['.cases__grid', '.cats__grid'].forEach(function (selector) {
    var grid = document.querySelector(selector);
    if (!grid) return;
    var cards = Array.prototype.slice.call(grid.children);
    var progress = grid.parentElement.querySelector('.carousel-progress');
    if (!progress) {
      progress = document.createElement('div');
      progress.className = 'carousel-progress';
      progress.setAttribute('aria-label', 'Выбор категории');
      grid.insertAdjacentElement('afterend', progress);
    }
    var buttons = cards.map(function (_, i) {
      var button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', (selector === '.cats__grid' ? 'Категория ' : 'Кейс ') + (i + 1));
      button.addEventListener('click', function () { go(i); });
      progress.appendChild(button);
      return button;
    });
    function index() { return Math.max(0, Math.min(cards.length - 1, Math.round(grid.scrollLeft / (cards[0].offsetWidth + (parseFloat(getComputedStyle(grid).gap) || 0))))); }
    function paint() {
      var active = index();
      buttons.forEach(function (button, i) {
        var on = i === active;
        button.classList.toggle('is-on', on);
        button.setAttribute('aria-current', on ? 'true' : 'false');
      });
    }
    function go(i) {
      i = Math.max(0, Math.min(cards.length - 1, i));
      grid.scrollTo({ left: i * (cards[0].offsetWidth + (parseFloat(getComputedStyle(grid).gap) || 0)), behavior: reduce.matches ? 'instant' : 'smooth' });
    }
    function sync() {
      if (mobile.matches) {
        grid.tabIndex = 0;
        grid.setAttribute('aria-roledescription', 'карусель');
        grid.setAttribute('aria-label', selector === '.cats__grid' ? 'Категории и требования' : 'Кейсы победителей');
      } else {
        grid.removeAttribute('tabindex');
        grid.removeAttribute('aria-roledescription');
        grid.removeAttribute('aria-label');
        grid.scrollLeft = 0;
      }
      paint();
    }
    grid.addEventListener('scroll', paint, { passive: true });
    grid.addEventListener('keydown', function (e) {
      if (!mobile.matches || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      e.preventDefault();
      go(index() + (e.key === 'ArrowRight' ? 1 : -1));
    });
    window.addEventListener('resize', sync);
    sync();
  });
})();

/* ============================================================ 5. Категории и требования: переворот карточек */
(function () {
  'use strict';
  var cards = document.querySelectorAll('.cat-card');
  if (!cards.length) return;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function setFlip(card, on) {
    card.classList.toggle('is-flipped', on);
    card.setAttribute('aria-expanded', on ? 'true' : 'false');
  }

  Array.prototype.forEach.call(cards, function (card) {
    card.setAttribute('aria-expanded', 'false');
    card.addEventListener('pointerdown', function (e) {
      /* клик по ссылке «Подробнее» на обороте — не переворачиваем */
      if (e.target.closest && e.target.closest('.cat-card__more')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      card._flip = { x: e.clientX, y: e.clientY };
      card._swiped = false;
    });
    card.addEventListener('pointermove', function (e) {
      if (!card._flip) return;
      if (Math.abs(e.clientX - card._flip.x) > 8 || Math.abs(e.clientY - card._flip.y) > 8) card._swiped = true;
    });
    card.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.cat-card__more')) return;
      if (card._swiped) { card._swiped = false; return; }
      card._flip = false;
      setFlip(card, !card.classList.contains('is-flipped'));
    });
    card.addEventListener('pointercancel', function () { card._flip = false; card._swiped = true; });
    card.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
      if (e.target !== card) return;
      e.preventDefault();
      setFlip(card, !card.classList.contains('is-flipped'));
    });
    if (reduceMotion) card.classList.remove('is-flipped');
  });

  /* на тач-устройствах, где hover «залипает», переворот управляется только кликом/тапом */
  var hoverQuery = window.matchMedia ? window.matchMedia('(hover: hover)') : null;
  function syncHover() {
    var hover = !hoverQuery || hoverQuery.matches;
    Array.prototype.forEach.call(cards, function (card) {
      if (hover) return;
      card.classList.remove('is-flipped');
    });
  }
  if (hoverQuery && hoverQuery.addEventListener) hoverQuery.addEventListener('change', syncHover);
  syncHover();

  /* при reduced-motion показываем оборот без анимации, если карточка «flipped» */
  if (reduceMotion) {
    Array.prototype.forEach.call(cards, function (card) {
      card.addEventListener('mouseenter', function () { card.classList.add('is-flipped'); });
      card.addEventListener('mouseleave', function () { card.classList.remove('is-flipped'); });
    });
  }
})();

/* ============================================================ 6. Появление элементов при скролле */
(function () {
  'use strict';
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var items = Array.prototype.slice.call(document.querySelectorAll('[data-reveal], [data-reveal-group]'));
  if (!items.length) return;
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-in'); });
    return;
  }
  /* заголовок: каждое слово — отдельный элемент, чтобы текст «поднимался» по словам */
  function splitTitle(el) {
    var k = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.nodeValue.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 't-w';
            var i = document.createElement('span'); i.className = 't-i'; i.textContent = part;
            i.style.setProperty('--k', k++);
            w.appendChild(i); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') {
          walk(n);
        }
      });
    })(el);
  }
  items.forEach(function (el) {
    if (el.getAttribute('data-reveal') === 'title') splitTitle(el);
    if (!el.hasAttribute('data-reveal-group')) return;
    Array.prototype.forEach.call(el.children, function (k, i) { k.style.setProperty('--reveal-delay', (i * 90) + 'ms'); });
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
  items.forEach(function (el) { io.observe(el); });
})();

/* ============================================================ 7. Подвал наплывает на последний блок */
(function () {
  'use strict';
  var footer = document.getElementById('footer');
  var last = document.getElementById('partners');
  if (!footer || !last) return;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var root = document.documentElement;
  var target = 0, cur = 0, raf = 0;

  function measure() {
    var cs = getComputedStyle(root);
    var ov = parseFloat(cs.getPropertyValue('--overlap')) || 0;
    var fh = footer.offsetHeight || 600;
    target = Math.min(ov, fh * 0.5);
  }
  /* 1 — подвал вот-вот въедет в экран, 0 — подвал дошёл до конца документа */
  function progress() {
    var vh = window.innerHeight || 900;
    var fh = footer.offsetHeight || 600;
    var top = footer.offsetTop - (window.scrollY || window.pageYOffset || 0);
    var p = (vh - top) / fh;
    return p < 0 ? 0 : p > 1 ? 1 : p;
  }
  function value() {
    var p = progress();
    return target * (1 - (p * p * (3 - 2 * p)));
  }
  function tick() {
    raf = 0;
    var v = value();
    cur += (v - cur) * (reduce ? 1 : 0.16);
    if (Math.abs(v - cur) < 0.15) cur = v;
    footer.style.setProperty('--fs', cur.toFixed(2) + 'px');
    if (Math.abs(v - cur) > 0.05) raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf) raf = requestAnimationFrame(tick); }

  measure();
  cur = value();
  footer.style.setProperty('--fs', cur.toFixed(2) + 'px');
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', function () { measure(); wake(); });
  window.addEventListener('load', function () { measure(); wake(); });

  /* колёсико над подвалом продолжает двигать страницу (обычная позиция подвала), а результат плавно гаснет */
  var anchor = null, prog = false;
  window.addEventListener('wheel', function (e) {
    var r = footer.getBoundingClientRect();
    var vh = window.innerHeight || 900;
    /* подвал уже в кадре и лежит поверх партнёров */
    if (r.top > vh || r.top < 0) return;
    if (!(e.target && e.target.closest && e.target.closest('.footer'))) return;
    var maxY = document.documentElement.scrollHeight - vh;
    if (anchor === null || Math.abs(anchor - (window.scrollY || 0)) > 2) anchor = window.scrollY || 0;
    anchor = anchor + e.deltaY;
    if (anchor < 0) anchor = 0;
    if (anchor > maxY) anchor = maxY;
    e.preventDefault();
    prog = true;
    if (Math.abs(anchor - (window.scrollY || 0)) > 0.5) window.scrollTo({ top: anchor, left: 0, behavior: 'instant' });
  }, { passive: false });
  window.addEventListener('scroll', function () {
    if (prog) { prog = false; return; }
    anchor = null;
  }, { passive: true });
})();

/* ============================================================ 8. Кнопки: реакция на движение мыши
   Кнопка стоит на месте; внутри неё за курсором плавно ходит мягкое пятно света. */
(function () {
  'use strict';
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  Array.prototype.forEach.call(document.querySelectorAll('.btn'), function (b) {
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect();
      b.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      b.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });
})();

/* ============================================================ 9. Волны в блоке трендбука
   Тот же рельефный шейдер, что на первом экране, но темнее. Мышь не влияет,
   рисуется в пониженном разрешении и только пока блок виден. */
Array.prototype.forEach.call(document.querySelectorAll('.trend__waves, .promo__waves, .stagecard__wavecv, .phero__waves, .cbanner__waves'), function (cv) {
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

/* ============================================================ 10. Мобильное меню (бургер) */
(function () {
  'use strict';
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

/* ------------------------------------------------------------ Жюри: попап с карточкой */
(function () {
  'use strict';
  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-jury]'));
  if (!cards.length) return;
  var M = document.createElement('div'), last = null;
  M.className = 'wmodal jmodal';
  M.innerHTML = '<div class="wmodal__backdrop" data-close></div><div class="wmodal__dialog" role="dialog" aria-modal="true" aria-labelledby="jmName">' +
    '<button class="wmodal__close" type="button" data-close aria-label="Закрыть"><span></span><span></span></button><div class="jmodal__body" id="jmBody"></div></div>';
  document.body.appendChild(M);
  var body = M.querySelector('#jmBody');
  function q(c, s) { var e = c.querySelector(s); return e ? e.innerHTML.trim() : ''; }
  function open(c, push) {
    var g = c.closest('.jgroup'), img = c.querySelector('img'), bio = q(c, '.jcard__bio'), group = c.dataset.group || (g ? g.querySelector('.jgroup__name').textContent : '');
    body.innerHTML = '<div class="jmodal__photo"><img src="' + (c.dataset.photo || img.getAttribute('src')) + '" alt=""></div><div class="jmodal__info">' +
      (group ? '<span class="jmodal__group">' + group + '</span>' : '') +
      (c.querySelector('.jcard__rank--chair') || c.dataset.chair ? '<span class="jmodal__chair">Председатель</span>' : '') +
      '<h2 class="jmodal__name" id="jmName">' + q(c, '.jcard__name') + '</h2><p class="jmodal__role">' + q(c, '.jcard__role') + '</p>' +
      (bio ? '<div class="jmodal__bio rich rich--light">' + bio + '</div>' : '') + '</div>';
    last = c;
    if (push) history.replaceState(null, '', c.getAttribute('href').replace(/^[^#]*/, ''));
    document.documentElement.classList.add('is-wmodal');
    requestAnimationFrame(function () { M.classList.add('is-open'); M.querySelector('.wmodal__close').focus(); });
  }
  function close() {
    if (!M.classList.contains('is-open')) return;
    M.classList.remove('is-open'); document.documentElement.classList.remove('is-wmodal');
    history.replaceState(null, '', location.pathname + location.search);
    if (last) last.focus({ preventScroll: true });
  }
  cards.forEach(function (c) { c.addEventListener('click', function (e) { e.preventDefault(); open(c, true); }); });
  M.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  var h = location.hash;
  if (/^#j\d+$/.test(h)) { var c = document.querySelector('[data-jury][href$="' + h + '"]'); if (c) open(c, false); }
})();

