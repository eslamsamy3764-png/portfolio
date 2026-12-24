(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var docEl = document.documentElement;

  /* ---------- sound engine (Web Audio, synthesised, no files) ---------- */
  var Sound = (function () {
    var ctx = null, master = null, pad = null, on = false, lastHover = 0;
    function ensure() {
      if (ctx) return ctx;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      return ctx;
    }
    function noiseBuffer(dur) {
      var len = Math.floor(ctx.sampleRate * dur);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      return buf;
    }
    function tone(freq, dur, gain, type, slideTo) {
      if (!ctx) return;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      o.connect(g); g.connect(master);
      o.start(); o.stop(ctx.currentTime + dur + 0.02);
    }
    function click() {
      if (!on || !ensure()) return;
      var src = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      src.buffer = noiseBuffer(0.06);
      f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.9;
      g.gain.value = 0.16;
      src.connect(f); f.connect(g); g.connect(master); src.start();
      tone(168, 0.13, 0.10, 'sine', 96);
    }
    function hover() {
      if (!on || !ensure()) return;
      var now = ctx.currentTime;
      if (now - lastHover < 0.07) return;
      lastHover = now;
      tone(1240, 0.07, 0.022, 'sine', 1560);
    }
    function press() {
      if (!on || !ensure()) return;
      tone(84, 0.16, 0.14, 'triangle', 58);
    }
    function whoosh() {
      if (!on || !ensure()) return;
      var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = noiseBuffer(0.5);
      f.type = 'bandpass'; f.Q.value = 1.1;
      f.frequency.setValueAtTime(320, ctx.currentTime);
      f.frequency.exponentialRampToValueAtTime(2600, ctx.currentTime + 0.42);
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.13, ctx.currentTime + 0.1);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
      src.connect(f); f.connect(g); g.connect(master); src.start();
      tone(60, 0.4, 0.07, 'sine', 42);
    }
    function startPad() {
      if (!ctx || pad) return;
      var g = ctx.createGain(), f = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
      g.gain.value = 0.0001;
      f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 0.6;
      var a = ctx.createOscillator(), b = ctx.createOscillator(), c = ctx.createOscillator();
      a.type = 'sine'; a.frequency.value = 82.4;
      b.type = 'sine'; b.frequency.value = 123.5;
      c.type = 'triangle'; c.frequency.value = 164.8;
      lfo.frequency.value = 0.06; lfoGain.gain.value = 120;
      lfo.connect(lfoGain); lfoGain.connect(f.frequency);
      a.connect(f); b.connect(f); c.connect(f);
      f.connect(g); g.connect(master);
      a.start(); b.start(); c.start(); lfo.start();
      g.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 2.2);
      pad = { g: g, nodes: [a, b, c, lfo] };
    }
    function stopPad() {
      if (!pad) return;
      var p = pad; pad = null;
      p.g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
      setTimeout(function () { p.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} }); }, 900);
    }
    return {
      toggle: function () {
        if (!ensure()) return false;
        if (ctx.state === 'suspended') ctx.resume();
        on = !on;
        if (on) startPad(); else stopPad();
        return on;
      },
      enable: function () { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
      isOn: function () { return on; },
      click: click, hover: hover, press: press, whoosh: whoosh
    };
  })();

  /* ---------- sound toggle ---------- */
  var sBtn = document.getElementById('sound');
  var saved = null;
  try { saved = localStorage.getItem('es-sound'); } catch (e) {}
  function setBtn(state) {
    if (!sBtn) return;
    sBtn.setAttribute('aria-pressed', state ? 'true' : 'false');
    sBtn.setAttribute('aria-label', state ? 'Sound on. Turn sound off.' : 'Sound off. Turn sound on.');
  }
  if (sBtn) {
    setBtn(false);
    sBtn.addEventListener('click', function (e) {
      e.preventDefault();
      var now = Sound.toggle();
      setBtn(now);
      try { localStorage.setItem('es-sound', now ? '1' : '0'); } catch (e) {}
      if (now) { Sound.click(); }
    });
  }
  document.addEventListener('pointerdown', function once() {
    Sound.enable();
    document.removeEventListener('pointerdown', once);
  }, { once: true });

  /* ---------- intro ---------- */
  var intro = document.getElementById('intro');
  if (intro) {
    var seen = false;
    try { seen = sessionStorage.getItem('es-intro') === '1'; } catch (e) {}
    if (seen || reduced) { intro.classList.add('skip'); }
    try { sessionStorage.setItem('es-intro', '1'); } catch (e) {}
    setTimeout(function () { intro.style.display = 'none'; }, seen || reduced ? 700 : 3100);
  }

  /* ---------- router with page transition ---------- */
  var home = document.getElementById('home');
  var views = [].slice.call(document.querySelectorAll('.project.view'));
  var slugs = views.map(function (v) { return v.id.replace(/^p-/, ''); });
  var curtain = document.getElementById('curtain');
  var busy = false;

  function activeSlug() {
    var h = location.hash.replace(/^#/, '');
    return slugs.indexOf(h) > -1 ? h : null;
  }
  function paint(slug) {
    home.hidden = !!slug;
    views.forEach(function (v) {
      var match = v.id === 'p-' + slug;
      v.hidden = !match;
      v.classList.toggle('active', match);
      if (match) {
        var items = v.querySelectorAll('.proj-head > *, .proj-body > *, .proj-gallery figure');
        [].forEach.call(items, function (el, i) {
          el.classList.remove('enter');
          void el.offsetWidth;
          el.style.animationDelay = Math.min(i * 55, 520) + 'ms';
          el.classList.add('enter');
        });
      }
    });
    document.body.classList.toggle('in-project', !!slug);
    if (slug) {
      var t = document.querySelector('#p-' + slug + ' .proj-title');
      document.title = (t ? t.textContent : 'Project') + ' — Eslam Samy';
    } else {
      document.title = 'Eslam Samy — Interior Design & 3D Visualization';
    }
    document.querySelectorAll('[data-nav]').forEach(function (a) { a.classList.remove('on'); });
    requestAnimationFrame(refreshReveals);
  }
  function go(slug, animate) {
    if (busy) return;
    if (!animate || reduced || !curtain) { paint(slug); window.scrollTo(0, 0); return; }
    busy = true;
    Sound.whoosh();
    curtain.classList.add('on');
    setTimeout(function () {
      paint(slug);
      window.scrollTo(0, 0);
      setTimeout(function () {
        curtain.classList.remove('on');
        setTimeout(function () { busy = false; }, 600);
      }, 120);
    }, 520);
  }
  window.addEventListener('hashchange', function () {
    go(activeSlug(), true);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && activeSlug()) location.hash = '#work';
  });
  paint(activeSlug());

  /* ---------- reveals ---------- */
  var io = null;
  if ('IntersectionObserver' in window && !reduced) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
  }
  function refreshReveals() {
    var groups = {};
    document.querySelectorAll('.rv').forEach(function (el) {
      if (el.classList.contains('in')) return;
      var parent = el.parentNode;
      var key = parent ? Array.prototype.indexOf.call(parent.children, el) : 0;
      groups[key] = (groups[key] || 0);
      el.style.setProperty('--d', Math.min(key, 5));
      if (io) io.observe(el); else el.classList.add('in');
    });
  }
  refreshReveals();

  /* ---------- parallax ---------- */
  var para = [].slice.call(document.querySelectorAll('[data-parallax]'));
  var ticking = false;
  function onScroll() {
    var y = window.pageYOffset || docEl.scrollTop;
    if (progress) progress.style.transform = 'scaleX(' + Math.min(y / (docEl.scrollHeight - window.innerHeight || 1), 1) + ')';
    if (nav) nav.classList.toggle('solid', y > 40);
    if (!reduced && !ticking) {
      ticking = true;
      requestAnimationFrame(function () {
        para.forEach(function (el) {
          var r = el.getBoundingClientRect();
          if (r.bottom > -200 && r.top < window.innerHeight + 200) {
            var speed = parseFloat(el.getAttribute('data-parallax')) || 0.15;
            el.style.transform = 'translate3d(0,' + (-r.top * speed * 0.5).toFixed(2) + 'px,0)';
          }
        });
        ticking = false;
      });
    }
  }
  var nav = document.getElementById('nav');
  var progress = document.createElement('div');
  progress.className = 'progress';
  document.body.appendChild(progress);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- pointer: cursor, magnetic, sounds ---------- */
  var cursor = null;
  if (fine && !reduced) {
    cursor = document.createElement('div');
    cursor.className = 'cursor';
    document.body.appendChild(cursor);
    var cx = window.innerWidth / 2, cy = window.innerHeight / 2, tx = cx, ty = cy;
    window.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (cursor.dataset.on !== '1') cursor.dataset.on = '1';
    }, { passive: true });
    (function loop() {
      cx += (tx - cx) * 0.18; cy += (ty - cy) * 0.18;
      cursor.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0) translate(-50%,-50%)';
      requestAnimationFrame(loop);
    })();
    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest('a,button,.card');
      cursor.style.width = t ? '46px' : '26px';
      cursor.style.height = t ? '46px' : '26px';
      cursor.style.background = t ? 'rgba(224,145,63,.28)' : 'transparent';
      cursor.style.borderColor = t ? 'rgba(224,145,63,.9)' : 'rgba(246,241,232,.6)';
    });
  }

  if (fine && !reduced) {
    document.querySelectorAll('[data-magnet]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        el.style.transform = 'translate(' + (dx * 8).toFixed(2) + 'px,' + (dy * 6).toFixed(2) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  document.addEventListener('pointerover', function (e) {
    if (e.target.closest('a,button,.card,.tools li')) Sound.hover();
  });
  document.addEventListener('pointerdown', function (e) {
    if (e.target.closest('a,button,.card')) Sound.press();
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a,button');
    if (!a) return;
    Sound.click();
    var href = a.getAttribute('href') || '';
    if (href.charAt(0) === '#' && href.length > 1) {
      var target = document.querySelector(href);
      if (target && !slugs.length) return;
      if (target && slugs.indexOf(href.slice(1)) === -1 && !document.querySelector('.project.view.active')) {
        e.preventDefault();
        document.querySelector(href).scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      }
    }
  });
})();
