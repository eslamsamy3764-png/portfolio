(function () {
  'use strict';
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;

  /* ---------- sound ---------- */
  var Sound = (function () {
    var ctx = null, master = null, pad = null, on = false, last = 0;
    function ensure() {
      if (ctx) return ctx;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = .9; master.connect(ctx.destination);
      return ctx;
    }
    function noise(dur) {
      var n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      return b;
    }
    function tone(f, dur, g, type, to) {
      if (!ctx) return;
      var o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, ctx.currentTime);
      if (to) o.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + dur);
      gn.gain.setValueAtTime(.0001, ctx.currentTime);
      gn.gain.exponentialRampToValueAtTime(g, ctx.currentTime + .012);
      gn.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + dur);
      o.connect(gn); gn.connect(master); o.start(); o.stop(ctx.currentTime + dur + .02);
    }
    function click() {
      if (!on || !ensure()) return;
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise(.05); f.type = 'bandpass'; f.frequency.value = 2100; f.Q.value = .9; g.gain.value = .14;
      s.connect(f); f.connect(g); g.connect(master); s.start();
      tone(190, .11, .09, 'sine', 110);
    }
    function hover() {
      if (!on || !ensure()) return;
      var now = ctx.currentTime; if (now - last < .06) return; last = now;
      tone(1320, .05, .018, 'sine', 1620);
    }
    function whoosh() {
      if (!on || !ensure()) return;
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise(.45); f.type = 'bandpass'; f.Q.value = 1.1;
      f.frequency.setValueAtTime(340, ctx.currentTime);
      f.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + .38);
      g.gain.setValueAtTime(.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(.11, ctx.currentTime + .09);
      g.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + .45);
      s.connect(f); f.connect(g); g.connect(master); s.start();
    }
    function startPad() {
      if (!ctx || pad) return;
      var g = ctx.createGain(), f = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      g.gain.value = .0001; f.type = 'lowpass'; f.frequency.value = 400; f.Q.value = .6;
      var a = ctx.createOscillator(), b = ctx.createOscillator();
      a.type = 'sine'; a.frequency.value = 87.3; b.type = 'sine'; b.frequency.value = 130.8;
      lfo.frequency.value = .05; lg.gain.value = 110; lfo.connect(lg); lg.connect(f.frequency);
      a.connect(f); b.connect(f); f.connect(g); g.connect(master);
      a.start(); b.start(); lfo.start();
      g.gain.exponentialRampToValueAtTime(.035, ctx.currentTime + 2);
      pad = { g: g, nodes: [a, b, lfo] };
    }
    function stopPad() {
      if (!pad) return; var p = pad; pad = null;
      p.g.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + .7);
      setTimeout(function () { p.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} }); }, 800);
    }
    return {
      toggle: function () { if (!ensure()) return false; if (ctx.state === 'suspended') ctx.resume(); on = !on; if (on) startPad(); else stopPad(); return on; },
      enable: function () { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
      click: click, hover: hover, whoosh: whoosh
    };
  })();

  var sBtn = document.getElementById('soundBtn');
  function paintSound(v) { if (sBtn) { sBtn.setAttribute('aria-pressed', v ? 'true' : 'false'); sBtn.setAttribute('aria-label', v ? 'Sound on. Turn sound off.' : 'Sound off. Turn sound on.'); } }
  paintSound(false);
  if (sBtn) sBtn.addEventListener('click', function () {
    var v = Sound.toggle(); paintSound(v);
    try { localStorage.setItem('es-sound', v ? '1' : '0'); } catch (e) {}
    if (v) Sound.click();
  });
  document.addEventListener('pointerdown', function once() { Sound.enable(); document.removeEventListener('pointerdown', once); }, { once: true });

  /* ---------- theme ---------- */
  var tBtn = document.getElementById('themeBtn');
  function paintTheme(t) {
    root.setAttribute('data-theme', t);
    if (tBtn) tBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.setAttribute('content', t === 'dark' ? '#0b0b0c' : '#f4f1ea');
  }
  var savedTheme = null;
  try { savedTheme = localStorage.getItem('es-theme'); } catch (e) {}
  paintTheme(savedTheme === 'light' ? 'light' : 'dark');
  if (tBtn) tBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    paintTheme(next);
    try { localStorage.setItem('es-theme', next); } catch (e) {}
    Sound.click();
  });

  /* ---------- sections menu ---------- */
  var menuBtn = document.getElementById('menuBtn'), menu = document.getElementById('menu');
  function closeMenu() { if (menu && !menu.hidden) { menu.hidden = true; if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false'); } }
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = menu.hidden;
      menu.hidden = !open;
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      Sound.click();
    });
    menu.addEventListener('click', function () { closeMenu(); });
    document.addEventListener('click', closeMenu);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  }

  /* ---------- router with curtain ---------- */
  var home = document.getElementById('home');
  var views = [].slice.call(document.querySelectorAll('.project.view'));
  var slugs = views.map(function (v) { return v.id.replace(/^p-/, ''); });
  var curtain = document.getElementById('curtain'), busy = false;
  function activeSlug() { var h = location.hash.replace(/^#/, ''); return slugs.indexOf(h) > -1 ? h : null; }
  function paint(slug) {
    home.hidden = !!slug;
    views.forEach(function (v) {
      var match = v.id === 'p-' + slug;
      v.hidden = !match;
      v.classList.toggle('active', match);
      if (match) {
        var items = v.querySelectorAll('.proj-head > *, .proj-body > *, .proj-gallery figure');
        [].forEach.call(items, function (el, i) {
          el.classList.remove('enter'); void el.offsetWidth;
          el.style.animationDelay = Math.min(i * 50, 480) + 'ms';
          el.classList.add('enter');
        });
      }
    });
    document.body.classList.toggle('in-project', !!slug);
    if (slug) { var t = document.querySelector('#p-' + slug + ' .proj-title'); document.title = (t ? t.textContent : 'Project') + ' — Eslam Samy'; }
    else document.title = 'Eslam Samy — Interior Design & 3D Visualization';
    requestAnimationFrame(refreshReveals);
  }
  function go(slug, animate) {
    if (busy) return;
    if (!animate || reduced || !curtain) { paint(slug); window.scrollTo(0, 0); return; }
    busy = true; Sound.whoosh(); curtain.classList.add('on');
    setTimeout(function () {
      paint(slug); window.scrollTo(0, 0);
      setTimeout(function () { curtain.classList.remove('on'); setTimeout(function () { busy = false; }, 560); }, 110);
    }, 480);
  }
  window.addEventListener('hashchange', function () { go(activeSlug(), true); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && activeSlug()) location.hash = '#projects'; });
  paint(activeSlug());

  /* ---------- reveals ---------- */
  var io = null;
  if ('IntersectionObserver' in window && !reduced) {
    io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .06 });
  }
  function refreshReveals() {
    document.querySelectorAll('.rv').forEach(function (el) {
      if (el.classList.contains('in')) return;
      var p = el.parentNode;
      var i = p ? Array.prototype.indexOf.call(p.children, el) : 0;
      el.style.setProperty('--d', Math.min(i, 6));
      if (io) io.observe(el); else el.classList.add('in');
    });
  }
  refreshReveals();

  /* ---------- accordion ---------- */
  document.querySelectorAll('.row-head').forEach(function (b) {
    b.addEventListener('click', function () {
      var row = b.parentNode, open = row.classList.contains('open');
      document.querySelectorAll('.row.open').forEach(function (r) { r.classList.remove('open'); var h = r.querySelector('.row-head'); if (h) h.setAttribute('aria-expanded', 'false'); });
      if (!open) { row.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
      Sound.click();
    });
  });

  /* ---------- scroll: bar state, progress, active section ---------- */
  var bar = document.getElementById('bar');
  var progress = document.createElement('div'); progress.className = 'progress'; document.body.appendChild(progress);
  var navLinks = [].slice.call(document.querySelectorAll('.links a[data-nav]'));
  var secs = navLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  var ticking = false;
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (bar) bar.classList.toggle('solid', y > 20);
    progress.style.transform = 'scaleX(' + Math.min(y / (document.documentElement.scrollHeight - window.innerHeight || 1), 1) + ')';
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(function () {
        var mid = y + window.innerHeight * .35, best = -1;
        secs.forEach(function (s, i) { if (s && s.offsetTop <= mid) best = i; });
        navLinks.forEach(function (a, i) { a.classList.toggle('on', i === best); });
        ticking = false;
      });
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- pointer feedback ---------- */
  if (fine && !reduced) {
    document.querySelectorAll('[data-magnet]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        el.style.transform = 'translate(' + (dx * 6).toFixed(2) + 'px,' + (dy * 5).toFixed(2) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }
  document.addEventListener('pointerover', function (e) { if (e.target.closest('a,button,.tile-media,.acard,.row')) Sound.hover(); });
  document.addEventListener('click', function (e) { if (e.target.closest('a,button')) Sound.click(); });

  /* ---------- anchor scrolling for section links ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id || slugs.indexOf(id) > -1) return;
    var el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    if (activeSlug()) { paint(null); }
    closeMenu();
    setTimeout(function () {
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }, 30);
  });
})();

/* ---------- certificate lightbox ---------- */
(function () {
  var lb = document.getElementById('lb');
  if (!lb) return;
  var img = document.getElementById('lbImg');
  var cap = document.getElementById('lbCap');
  var closeBtn = document.getElementById('lbClose');
  var last = null;
  function open(btn) {
    last = btn;
    img.src = btn.getAttribute('data-cert');
    var inner = btn.querySelector('img');
    img.alt = inner ? inner.alt : 'Certificate';
    cap.textContent = btn.getAttribute('data-cap') || '';
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }
  function shut() {
    lb.hidden = true;
    document.body.style.overflow = '';
    img.removeAttribute('src');
    if (last) last.focus();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.cert-media');
    if (b) { e.preventDefault(); open(b); return; }
    if (e.target === lb || e.target.closest('.lb-close')) shut();
  });
  document.addEventListener('keydown', function (e) {
    if (!lb.hidden && (e.key === 'Escape' || e.key === 'Esc')) shut();
  });
})();

/* hero portrait: reference motion (mouse offset + scroll parallax) */
(function () {
  var p = document.querySelector('.hero__person');
  if (!p) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var hero = document.querySelector('.hero');
  var cx = innerWidth / 2, cy = innerHeight / 2;
  var sx = 0, sy = 0, ss = 1, running = false;
  function want() {
    var hh = (hero && hero.offsetHeight) || innerHeight;
    var y = Math.min(Math.max(window.scrollY, 0), hh);
    return [(cx / innerWidth - 0.5) * 22, (cy / innerHeight - 0.5) * 8 + y * 0.12, 1 + 0.06 * (y / hh)];
  }
  function frame() {
    var t = want();
    sx += (t[0] - sx) * 0.12; sy += (t[1] - sy) * 0.12; ss += (t[2] - ss) * 0.12;
    p.style.transform = 'translate3d(' + sx.toFixed(2) + 'px,' + sy.toFixed(2) + 'px,0) scale(' + ss.toFixed(4) + ')';
    if (Math.abs(t[0] - sx) + Math.abs(t[1] - sy) + Math.abs(t[2] - ss) > 0.02) requestAnimationFrame(frame);
    else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }
  addEventListener('pointermove', function (e) { cx = e.clientX; cy = e.clientY; kick(); }, { passive: true });
  addEventListener('scroll', kick, { passive: true });
  kick();
})();
