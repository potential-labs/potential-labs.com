// History and videos. A drop runs down the history at reading height and leaves the column full of liquid behind it;
// at the last month it splits in two and the halves open into the two videos. Nothing is pinned and no text waits for it.
(function () {
  // Videos: a still and a play button first. YouTube's player is only fetched when someone presses play.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.pl-play'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); var f = document.createElement('iframe'); f.src = a.dataset.embed; f.title = a.dataset.title; f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.allowFullscreen = true;
    a.replaceWith(f); f.focus();
  });
  if (!document.documentElement.classList.contains('live')) return;
  var LINE = .6; // where you are reading, as a share of the screen height
  var ss = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  function el(name) { var e = document.createElement('i'); e.className = name; e.setAttribute('aria-hidden', 'true'); return e; }

  // Liquid as ready-made pictures, drawn on the CPU once. Drawn as CSS gradients, each new one stalled the GPU for ~100ms mid-scroll.
  function picture(name, w, h, paint) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d', { willReadFrequently: true }); paint(g, w, h);
    document.documentElement.style.setProperty(name, 'url(' + c.toDataURL() + ')');
  }
  function glow(g, x, y, r, stops) { var k = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(function (s) { k.addColorStop(s[0], s[1]); }); return k; }
  picture('--bead', 156, 156, function (g) { // the drop is the middle third; the rest is room for its shadow
    g.fillStyle = glow(g, 87, 98, 52, [[0, 'rgba(60,140,240,.5)'], [.5, 'rgba(60,140,240,.3)'], [1, 'rgba(60,140,240,0)']]); g.fillRect(0, 0, 156, 156);
    g.beginPath(); g.arc(78, 78, 39, 0, 7); g.clip();
    g.fillStyle = glow(g, 75, 72, 46, [[0, '#1f3ff2'], [.2, '#1f3ff2'], [.7, '#2f74ff'], [1, '#7cc4ff']]); g.fillRect(0, 0, 156, 156);
    g.fillStyle = glow(g, 78, 112, 34, [[0, 'rgba(140,220,255,.95)'], [1, 'rgba(140,220,255,0)']]); g.fillRect(0, 0, 156, 156);
    g.fillStyle = glow(g, 65, 60, 13, [[0, '#fff'], [.3, '#fff'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, 0, 156, 156);
  });
  picture('--fill', 24, 2, function (g, w, h) { var k = g.createLinearGradient(0, 0, w, 0);[[0, '#3d7bff'], [.38, '#8fd6ff'], [.62, '#4f9dff'], [1, '#2b5cf5']].forEach(function (s) { k.addColorStop(s[0], s[1]); }); g.fillStyle = k; g.fillRect(0, 0, w, h); });
  picture('--pool', 640, 360, function (g, w, h) {
    g.fillStyle = glow(g, 317, 175, 340, [[0, '#2a5cf8'], [.13, '#3f86ff'], [.38, '#62a9ff'], [1, '#86c8ff']]); g.fillRect(0, 0, w, h);
    g.fillStyle = glow(g, 307, 163, 11, [[0, '#fff'], [.27, '#fff'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, 0, w, h);
  });

  var years = [].map.call(document.querySelectorAll('#history .pl-year'), function (s) {
    var y = { box: s, ol: s.querySelector('ol'), tube: el('tube'), fill: el('fill'), drop: el('bead') };
    y.months = [].slice.call(y.ol.children); y.tube.appendChild(y.fill); s.insertBefore(y.tube, y.ol); s.appendChild(y.drop); return y;
  });
  var clips = [].map.call(document.querySelectorAll('.pl-videos figure'), function (f) { f.classList.add('closed'); return { fig: f, box: f.querySelector('.pl-video'), open: false }; });
  var here = null, y = null, v = 0, last = 0, raf = 0;

  function layout() {
    years.forEach(function (s) {
      var tick = getComputedStyle(s.months[0], '::after');
      s.w = parseFloat(tick.width); s.x = s.ol.offsetLeft + parseFloat(tick.left); s.y = s.ol.offsetTop + 16; s.h = s.ol.offsetHeight - 16;
      s.tube.style.cssText = 'left:' + s.x + 'px;top:' + s.y + 'px;width:' + s.w + 'px;height:' + s.h + 'px';
      s.drop.style.left = s.x + s.w / 2 + 'px'; s.drop.style.top = s.y + 'px';
      s.top = s.box.getBoundingClientRect().top + scrollY + s.y;
      s.at = s.months.map(function (m) { return m.offsetTop - s.months[0].offsetTop; });
    });
    // Between the flywheel and the first month the drop falls free, drifting from the hub across to the column.
    var a = years[0], t = document.querySelector('.stage-track').getBoundingClientRect(), k = document.querySelector('#core').getBoundingClientRect();
    a.from = t.bottom + scrollY - innerHeight * .04 - a.top; a.side = k.left + k.width / 2 - a.box.getBoundingClientRect().left - a.x - a.w / 2;
    wake();
  }

  function frame(now) {
    raf = 0; var dt = Math.min((now - last) / 1000 || .016, .04), want = scrollY + innerHeight * LINE; last = now;
    if (y === null || Math.abs(want - y) > innerHeight) { y = want; v = 0; }
    for (var n = 0; n < 2; n++) { v += (210 * (want - y) - 22 * v) * dt / 2; y += v * dt / 2; } // a little behind the scroll, with a soft bounce
    var pull = Math.max(-.35, Math.min(.45, v / 2600)), now2 = null;
    years.forEach(function (s) {
      var d = y - s.top, f = Math.max(0, Math.min(s.h, d)), size = (s.from ? ss((d - s.from) / 16 + 1) : ss(d / 40 + .5)) * (1 - ss((d - s.h) / 30)); if (clips[0].open && s === years[years.length - 1] && d > s.h - 3) size = 0; // it has split
      var fall = s.from && d < 0 ? Math.max(s.from, d) : 0, side = fall ? s.side * ss(fall / s.from) : 0;
      s.fill.style.transform = 'translateY(' + (f - s.h).toFixed(1) + 'px)';
      s.drop.style.transform = 'translate(-50%,-50%) translate(' + side.toFixed(1) + 'px,' + (f + fall).toFixed(1) + 'px) scale(' + (size * (1 - Math.abs(pull) * .55)).toFixed(3) + ',' + (size * (1 + Math.abs(pull))).toFixed(3) + ')';
      s.months.forEach(function (m, i) { var past = d >= s.at[i]; m.classList.toggle('past', past); if (past) now2 = m; });
    });
    if (now2 !== here) { if (here) here.classList.remove('here'); if (now2) now2.classList.add('here'); here = now2; }
    var s = years[years.length - 1], end = s.top + s.h;
    if (want >= end) clips.forEach(function (c) { if (!c.open && c.box.getBoundingClientRect().top < innerHeight * .92) open(c, s, end); });
    if (Math.abs(want - y) > .3 || Math.abs(v) > 2) wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }

  // The half drop leaves the foot of the column, lands in the middle of its frame, and opens to 16:9.
  function open(c, s, end) {
    c.open = true; c.fig.classList.remove('closed');
    var r = c.box.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, fy = end - scrollY, near = fy > 0 && cy - fy < innerHeight * .6;
    var dx = near ? s.box.getBoundingClientRect().left + s.x + s.w / 2 - cx : 0, dy = near ? fy - cy : -90;
    var cut = function (a) { return 'inset(' + Math.max(0, r.height / 2 - a) + 'px ' + Math.max(0, r.width / 2 - a) + 'px round ' + a + 'px)'; };
    var o = { duration: 900, fill: 'backwards' };
    c.box.animate([
      { translate: dx + 'px ' + dy + 'px', clipPath: cut(13), easing: 'cubic-bezier(.5,0,.3,1)' },
      { translate: '0 0', clipPath: cut(44), offset: .48, easing: 'cubic-bezier(.3,0,.3,1)' },
      { translate: '0 0', clipPath: cut(36), offset: .58, easing: 'cubic-bezier(.2,.8,.2,1)' },
      { translate: '0 0', clipPath: 'inset(0px 0px round 16px)' }], o);
    c.box.animate([{ opacity: 1 }, { opacity: 1, offset: .62 }, { opacity: 0 }], { duration: 1150, fill: 'both', pseudoElement: '::after' });
    c.fig.querySelector('figcaption').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 800, fill: 'backwards' });
  }

  // Our Principles: the logo as a flask, one measure fuller for each principle you have read. Why We Exist: the liquid rises over the page.
  var work = document.querySelector('#careers'), why = document.querySelector('.pl-why'), gem = pour(work.querySelector('.pl-head'), 'gem', window.__flask), sea = pour(why, 'sea', window.__liquid);
  var rules = [].slice.call(work.querySelectorAll('ol > li')), face = [0, 0, 0, 0, 0], done = 0, dot = 0, dotV = 0, wave = 0, tilt = 0, tiltV = 0, lastY = scrollY, q = Math.min(Math.max(devicePixelRatio || 1, 1.5), 1.75), T = 0, tick = 0, loop = 0;
  function seg(v, a, b) { return Math.max(0, Math.min(1, (v - a) / (b - a))); }
  function pour(box, name, make) {
    var c = document.createElement('canvas'); c.className = name; c.setAttribute('aria-hidden', 'true'); box.appendChild(c);
    var l = make(c); if (!l) { c.remove(); return null; }
    var o = { c: c, l: l, on: false, w: 0, h: 0 }; new IntersectionObserver(function (e) { o.on = e[0].isIntersecting; if (o.on) run(); }, { rootMargin: '80px' }).observe(c); return o;
  }
  if (!gem || !sea) { if (gem) gem.c.remove(); if (sea) sea.c.remove(); } else document.documentElement.classList.add('poured');
  function fit(o) { var w = o.c.clientWidth, h = o.c.clientHeight; if (w && (w !== o.w || h !== o.h)) { o.w = w; o.h = h; o.l.size(w, h, q); } }
  function show(o, unit, x, y, more) {
    fit(o); var s = [x / unit, y / unit, 1, more.wob], u = { uPx: 1 / (q * unit), uS: [].concat(s, s, s, [0, 0, 0, 0]), uM: more.M, uLogo: [0, 0, 0], uT: T, uTint: 0, uDeep: more.deep, uTop: 1, uK: .02, uShade: more.shade, uVeil: 0, uClear: 0 };
    o.l.draw(u);
  }
  function run() { if (!loop && gem && sea) loop = requestAnimationFrame(pourFrame); }
  function pourFrame(now) {
    loop = 0; var dt = Math.min((now - tick) / 1000 || .016, .04), H = innerHeight; tick = now; T += dt;
    var rise = 1 - why.getBoundingClientRect().top / H;
    if (gem.on || !gem.w) {
      var b = gem.c.getBoundingClientRect(), still = getComputedStyle(gem.c.parentNode).position === 'static', mid = (b.top + b.height / 2) / H, n = 0;
      face.forEach(function (f, i) { // beside the text: filled as each principle is read. Above it, on small screens: filled as the flask itself goes by
        var want = still ? ss(seg((.82 - mid) / .5 * 5 - i, 0, 1)) : ss(seg(H * LINE - rules[i].getBoundingClientRect().top, 0, 150));
        face[i] += (want - f) * Math.min(1, dt * 9); if (face[i] > .5) n++;
      });
      if (n !== done) { dotV -= n > done ? 4.6 : 1.5; wave = 1; done = n; } // the dot dives in and the level comes up
      dotV += (-90 * dot - 7 * dotV) * dt; dot += dotV * dt; wave *= Math.exp(-dt * 2.2);
      var push = Math.max(-1, Math.min(1, (scrollY - lastY) / 60)); lastY = scrollY; tiltV += (-70 * tilt - 4.5 * tiltV + push * 9) * dt; tilt += tiltV * dt; // it sloshes when you scroll
      var full = face.reduce(function (a, b) { return a + b; }, 0) / 5, level = -.79 + .51 * full;
      fit(gem); gem.l.draw({ uPx: 1 / (q * gem.w * .37), uT: T % 1000, uTurn: [-.42 + .16 * Math.sin(T * .4) + (still ? 0 : .14 * full), .20 + .03 * Math.sin(T * .6)], uLevel: level, uDot: Math.max(level, -.66) + .215 + .016 * Math.sin(T * 1.7) + Math.max(-.3, Math.min(.12, dot)), uWave: .022 * wave, uSlosh: [Math.max(-.16, Math.min(.16, tilt)) * Math.min(1, full * 2), .02 * Math.sin(T * 1.1)] });
    }
    if (sea.on || !sea.w) { // a great drop comes up from below until you are inside it, as in the first scene
      fit(sea); var up = ss(seg(rise, .2, 1)), R = Math.max(Math.hypot(sea.w, sea.h) * .62, sea.w * 1.1), sag = R - Math.sqrt(R * R - sea.w * sea.w / 4);
      var crest = sea.h * (1 - ss(seg(rise, .2, 1.0))) - sag * 1.2 * ss(seg(rise, .9, 1.0)), y = sea.h / 2 - crest - R; // px from the top of the section down to the surface
      show(sea, R, 0, y, { M: [0, 0, 0, 0, 0, 0], wob: .02 * (1 - up) + .006, deep: 1.18, shade: 0 });
      var lead = why.querySelector('.pl-wrap').offsetTop - (R - Math.sqrt(R * R - Math.pow(Math.min(sea.w / 2, 360), 2))) - R * .03 - crest, shown = ss(seg(lead, 0, sea.h * .10)); if (rise >= 1) shown = 1; // only once the surface is above the first line
      why.style.setProperty('--in', shown.toFixed(3)); why.classList.toggle('under', shown > .5);
    }
    if ((gem.on || sea.on) && !document.hidden) run();
  }
  document.addEventListener('visibilitychange', run);
  why.addEventListener('focusin', function () { if (!why.classList.contains('under')) why.scrollIntoView({ block: 'start' }); });
  run(); // draw both once now, so the GPU is ready before they scroll in

  addEventListener('scroll', wake, { passive: true }); new ResizeObserver(layout).observe(document.body); addEventListener('resize', layout);
  layout();
})();
