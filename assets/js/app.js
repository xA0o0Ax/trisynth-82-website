/* =========================================================
   TriSynth-82 — interaction layer
   ========================================================= */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- failsafe: never leave the loader up ---- */
  setTimeout(function () {
    var l = document.getElementById('loader');
    if (l) l.classList.add('gone');
  }, 3500);

  /* ---------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------- */
  var revealObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      revealObs.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

  document.querySelectorAll('.reveal').forEach(function (el, i) {
    el.style.transitionDelay = (Math.min(i % 4, 3) * 70) + 'ms';
    revealObs.observe(el);
  });

  /* ---------------------------------------------------------
     Race bars + gantt bars
     --------------------------------------------------------- */
  var barObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var bars = e.target.querySelectorAll('.race-bar');
      bars.forEach(function (b, i) {
        setTimeout(function () { b.style.width = b.dataset.width + '%'; }, 220 + i * 260);
      });
      barObs.unobserve(e.target);
    });
  }, { threshold: 0.3 });
  document.querySelectorAll('.race').forEach(function (el) { barObs.observe(el); });

  var ganttObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var rows = Array.prototype.slice.call(e.target.querySelectorAll('.g-row'));
      rows.forEach(function (r, i) {
        setTimeout(function () { r.classList.add('in'); }, i * 110);
      });
      ganttObs.unobserve(e.target);
    });
  }, { threshold: 0.2 });
  document.querySelectorAll('.gantt').forEach(function (el) { ganttObs.observe(el); });

  /* ---------------------------------------------------------
     Animated counters
     --------------------------------------------------------- */
  function fmt(v, dec) {
    return v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  var countObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      var target = parseFloat(el.dataset.count);
      var dec = parseInt(el.dataset.dec || '0', 10);
      var pre = el.dataset.prefix || '';
      var suf = el.dataset.suffix || '';
      countObs.unobserve(el);
      if (reduced || target === 0) { el.textContent = pre + fmt(target, dec) + suf; return; }
      var dur = 1500, t0 = performance.now();
      (function step(now) {
        var k = Math.min((now - t0) / dur, 1);
        var eased = 1 - Math.pow(1 - k, 3);
        el.textContent = pre + fmt(target * eased, dec) + suf;
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('[data-count]').forEach(function (el) { countObs.observe(el); });

  /* ---------------------------------------------------------
     Yield-decay chart (chemical bottleneck card)
     --------------------------------------------------------- */
  (function decayChart() {
    var c = document.querySelector('.decay-canvas');
    if (!c) return;
    var ctx = c.getContext('2d');
    var W = c.width, H = c.height, PAD = 26;

    function curve(step, color, dash) {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash(dash || []);
      for (var n = 0; n <= 300; n += 2) {
        var y = Math.pow(step, n);
        var px = PAD + (n / 300) * (W - PAD * 2);
        var py = H - PAD - y * (H - PAD * 2);
        n === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // axes
    ctx.strokeStyle = 'rgba(169,194,204,.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD, H - PAD); ctx.lineTo(W - PAD, H - PAD);
    ctx.moveTo(PAD, H - PAD); ctx.lineTo(PAD, PAD);
    ctx.stroke();

    // gene-length marker
    var gx = PAD + (300 / 300) * (W - PAD * 2);
    ctx.strokeStyle = 'rgba(224,168,104,.4)';
    ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(gx, PAD); ctx.lineTo(gx, H - PAD); ctx.stroke();
    ctx.setLineDash([]);

    curve(0.995, '#4FC3B4');
    curve(0.990, '#E0A868', [5, 4]);

    ctx.fillStyle = 'rgba(169,194,204,.65)';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText('0', PAD - 4, H - 10);
    ctx.fillText('300 nt', W - PAD - 36, H - 10);
    ctx.save();
    ctx.translate(11, H / 2 + 26); ctx.rotate(-Math.PI / 2);
    ctx.fillText('full-length yield', 0, 0);
    ctx.restore();
    ctx.fillStyle = '#4FC3B4'; ctx.fillText('99.5%/step', W - 108, 30);
    ctx.fillStyle = '#E0A868'; ctx.fillText('99.0%/step', W - 108, 46);
  })();

  /* ---------------------------------------------------------
     Molecule domain panel
     --------------------------------------------------------- */
  var DOMAIN_COPY = {
    ppase: {
      mass: '~24 kDa',
      name: 'Monomeric pyrophosphatase',
      body: 'An engineered monomeric Family II inorganic pyrophosphatase. It destroys pyrophosphate at the active site that generates it, instead of waiting for the molecule to diffuse away and precipitate somewhere it will do damage.',
      why: '<strong>Why fused, not added:</strong> free pyrophosphatase in the buffer is a second reagent to source, qualify and release — and it does not concentrate where the pyrophosphate actually appears.'
    },
    linker: {
      mass: '25–30 Å spacing',
      name: 'Rigid (EAAAK)₃ linker',
      body: 'Three glutamate–alanine repeats that fold into a stiff α-helix rather than a floppy tether. The helix sets the distance between the two catalytic domains, and the distance is the design.',
      why: '<strong>Why rigid:</strong> flexible glycine–serine linkers let domains collapse onto each other and shadow both active sites. A helix makes 25–30 Å a number you can specify, and later verify by ion-mobility collision cross-section.'
    },
    tdt: {
      mass: '~54 kDa',
      name: 'Engineered TdT core',
      body: 'An active-site-expanded, reductant-tolerant terminal deoxynucleotidyl transferase. It writes DNA one base at a time without a template, which is what makes synthesis possible in clean aqueous buffer.',
      why: '<strong>Why engineered:</strong> wild-type TdT will not accept bulky 3′-O-blocked reversible terminators, and does not survive the reducing deblock step repeated hundreds of times.'
    },
    tag: {
      mass: '~4 kDa',
      name: 'His₁₀ · SpyTag003',
      body: 'A dual-purpose C-terminal handle. The polyhistidine tract captures the protein on nickel resin during purification; SpyTag003 then forms a spontaneous covalent isopeptide bond to its SpyCatcher partner on the solid support.',
      why: '<strong>Why covalent:</strong> a histidine tag on a nickel resin is an equilibrium — the enzyme leaches into the product over hundreds of cycles. An isopeptide bond does not.'
    }
  };

  var info = document.getElementById('domain-info');
  var picks = document.querySelectorAll('.pick');

  function renderDomain(key) {
    var d = DOMAIN_COPY[key];
    if (!d || !info) return;
    info.style.opacity = '0';
    setTimeout(function () {
      info.querySelector('.d-mass').textContent = d.mass;
      info.querySelector('.d-name').textContent = d.name;
      info.querySelector('.d-body').textContent = d.body;
      info.querySelector('.d-why').innerHTML = d.why;
      info.style.opacity = '1';
    }, 140);
    picks.forEach(function (b) { b.classList.toggle('active', b.dataset.domain === key); });
  }
  if (info) info.style.transition = 'opacity .25s ease';

  picks.forEach(function (b) {
    b.addEventListener('click', function () {
      var k = b.dataset.domain;
      renderDomain(k);
      if (window.TriScene) window.TriScene.focus(k);
    });
  });
  document.addEventListener('domainselect', function (e) { renderDomain(e.detail); });

  /* ---------------------------------------------------------
     Pyrophosphate channel simulation
     --------------------------------------------------------- */
  (function simulation() {
    var c = document.getElementById('sim');
    if (!c) return;
    var ctx = c.getContext('2d');
    var W = c.width, H = c.height;
    var TOP = 95, BOT = H - 70, CX0 = 70, CX1 = W - 70;

    var mode = 'free';
    var ppi = [], crystals = [], bases = 0, clog = 0, running = true, visible = false;
    var emit = 0, last = performance.now();

    var elPpi = document.getElementById('sim-ppi');
    var elBases = document.getElementById('sim-bases');
    var elState = document.getElementById('sim-state');

    function reset() {
      ppi = []; crystals = []; bases = 0; clog = 0; running = true; emit = 0;
    }

    document.querySelectorAll('.simbtn').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('.simbtn').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        mode = b.dataset.mode;
        reset();
      });
    });

    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; },
      { threshold: 0.15 }).observe(c);

    function step(dt) {
      if (!running) return;
      // write bases, slowed by how clogged the channel is
      var rate = mode === 'fused' ? 15 : 15 * Math.max(0, 1 - clog / 28);
      bases += rate * dt;

      // emit pyrophosphate at the enzyme
      emit -= dt;
      if (emit <= 0 && rate > 0.4) {
        emit = 0.085;
        ppi.push({
          x: CX0 + 150 + Math.random() * 14,
          y: (TOP + BOT) / 2 + (Math.random() - 0.5) * 50,
          vx: 70 + Math.random() * 110,
          vy: (Math.random() - 0.5) * 40,
          life: 0
        });
      }

      for (var i = ppi.length - 1; i >= 0; i--) {
        var p = ppi[i];
        p.life += dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.y < TOP + 8 || p.y > BOT - 8) p.vy *= -1;

        if (mode === 'fused') {
          // hydrolyzed at the point of release
          if (p.life > 0.45) { ppi.splice(i, 1); continue; }
        } else {
          // accumulates, then nucleates on the channel wall
          if (p.life > 1.5 && crystals.length < 70) {
            crystals.push({ x: p.x, y: p.y < (TOP + BOT) / 2 ? TOP + 6 : BOT - 6, s: 3 + Math.random() * 5 });
            clog++;
            ppi.splice(i, 1);
            continue;
          }
        }
        if (p.x > CX1 - 6) ppi.splice(i, 1);
      }
      if (mode === 'free' && clog >= 28) running = false;
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);

      // channel walls
      ctx.strokeStyle = 'rgba(169,194,204,.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(CX0, TOP); ctx.lineTo(CX1, TOP);
      ctx.moveTo(CX0, BOT); ctx.lineTo(CX1, BOT);
      ctx.stroke();

      ctx.fillStyle = 'rgba(169,194,204,.55)';
      ctx.font = '12px "JetBrains Mono", monospace';
      ctx.fillText('MICROFLUIDIC SYNTHESIS CHANNEL', CX0, TOP - 22);
      ctx.fillText('flow →', CX1 - 54, BOT + 26);

      // growing DNA strand
      ctx.strokeStyle = 'rgba(79,195,180,.75)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      var endX = Math.min(CX0 + 150, CX0 + 16 + bases * 2.2);
      for (var x = CX0 + 16; x <= endX; x += 4) {
        var y = (TOP + BOT) / 2 + Math.sin((x - CX0) * 0.09) * 13;
        x === CX0 + 16 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();

      // the enzyme
      var ex = CX0 + 150, ey = (TOP + BOT) / 2;
      if (mode === 'fused') {
        ctx.fillStyle = '#3E8FC4';
        ctx.beginPath(); ctx.arc(ex, ey, 24, 0, 6.3); ctx.fill();
        ctx.strokeStyle = '#9FBCCB'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(ex - 24, ey); ctx.lineTo(ex - 44, ey); ctx.stroke();
        ctx.fillStyle = '#4FC3B4';
        ctx.beginPath(); ctx.arc(ex - 60, ey, 17, 0, 6.3); ctx.fill();
        ctx.fillStyle = 'rgba(169,194,204,.75)';
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.fillText('mPPase · TdT', ex - 80, ey - 36);
      } else {
        ctx.fillStyle = '#3E8FC4';
        ctx.beginPath(); ctx.arc(ex, ey, 24, 0, 6.3); ctx.fill();
        ctx.fillStyle = 'rgba(169,194,204,.75)';
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.fillText('TdT', ex - 12, ey - 36);
      }

      // precipitate
      ctx.fillStyle = 'rgba(224,168,104,.85)';
      crystals.forEach(function (k) { ctx.fillRect(k.x - k.s / 2, k.y - k.s / 2, k.s, k.s); });

      // pyrophosphate
      ppi.forEach(function (p) {
        var a = mode === 'fused' ? Math.max(0, 1 - p.life / 0.45) : 1;
        ctx.fillStyle = 'rgba(242,193,133,' + (0.45 + a * 0.5) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, 6.3); ctx.fill();
      });

      if (!running) {
        ctx.fillStyle = 'rgba(181,64,48,.9)';
        ctx.font = '600 20px "Space Grotesk", sans-serif';
        ctx.fillText('CHANNEL FOULED — SYNTHESIS STALLED', CX0 + 250, TOP - 48);
      }
    }

    function loop(now) {
      requestAnimationFrame(loop);
      var dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (!visible) return;
      if (!reduced) step(dt);
      draw();
      if (elPpi) elPpi.textContent = ppi.length;
      if (elBases) elBases.textContent = Math.floor(bases);
      if (elState) {
        elState.textContent = running ? (mode === 'fused' ? 'clear' : 'loading') : 'fouled';
        elState.style.color = running ? (mode === 'fused' ? '#4FC3B4' : '#E0A868') : '#D4604C';
      }
    }
    requestAnimationFrame(loop);
  })();

  /* ---------------------------------------------------------
     Nav highlight
     --------------------------------------------------------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav nav a'));
  var secs = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });

  var navObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var i = secs.indexOf(e.target);
      if (i < 0) return;
      links.forEach(function (l, j) { l.style.color = (j === i) ? '#4FC3B4' : ''; });
    });
  }, { threshold: 0.35 });

  secs.forEach(function (s) { if (s) navObs.observe(s); });

})();
