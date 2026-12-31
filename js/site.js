// Green Eyewear. Phone menu, "See it better." frames, quiet videos.
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Phone menu
  const top = document.querySelector('.top'), menu = top.querySelector('.menu');
  menu.addEventListener('click', () => {
    const open = top.classList.toggle('open');
    menu.setAttribute('aria-expanded', open);
    menu.textContent = open ? 'Close' : 'Menu';
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && top.classList.contains('open')) { menu.click(); menu.focus(); } });

  // "Open now, until 5" on the Visit page, always on Peterborough time
  const CLOSED = [];   // days off, as 'YYYY-MM-DD'. Holidays are already covered below.
  const openNow = (date = new Date()) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(date).map(o => [o.type, o.value]));
    const today = new Date(Date.UTC(p.year, p.month - 1, p.day)), hour = +p.hour, plus = n => new Date(+today + n * 864e5);
    const iso = d => d.toISOString().slice(0, 10), names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const holiday = d => {
      const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, n = d.getUTCDate(), mon = d.getUTCDay() === 1, nth = Math.ceil(n / 7);
      const a = y % 19, b = y / 100 | 0, c = y % 100, h = (19 * a + b - (b / 4 | 0) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c / 4 | 0) - h - c % 4) % 7, q = h + l - 7 * ((a + 11 * h + 22 * l) / 451 | 0) + 114;
      const friday = Date.UTC(y, (q / 31 | 0) - 1, q % 31 + 1) - 2 * 864e5;   // Good Friday
      return ['1-1', '7-1', '12-25', '12-26'].includes(m + '-' + n) || +d === friday || mon && (m === 2 && nth === 3 || m === 5 && n > 17 && n < 25 || m === 8 && nth === 1 || m === 9 && nth === 1 || m === 10 && nth === 2);
    };
    const works = d => d.getUTCDay() % 6 && !holiday(d) && !CLOSED.includes(iso(d));
    if (works(today) && hour >= 10 && hour < 17) return ['Open now, until 5', true];
    if (works(today) && hour < 10) return ['Opens today at 10'];
    let n = 1; while (n < 30 && !works(plus(n))) n++;
    return ['Opens ' + (n === 1 ? 'tomorrow' : n < 7 ? names[plus(n).getUTCDay()] : plus(n).toLocaleDateString('en-CA', { timeZone: 'UTC', month: 'short', day: 'numeric' })) + ' at 10'];
  };
  const sign = document.querySelector('.open-now');
  const flip = () => { const [text, yes] = openNow(); sign.textContent = text; sign.classList.toggle('yes', !!yes); };
  if (sign) { flip(); setInterval(flip, 60000); }
  window.openNow = openNow;

  // Visitor counting with GoatCounter: no cookies. Put the site code between the quotes to turn it on.
  const COUNTER = '';
  if (COUNTER && /(^|\.)greeneyewear\.ca$/.test(location.hostname)) {
    const s = document.createElement('script'); s.async = true; s.src = 'https://gc.zgo.at/count.js';
    s.dataset.goatcounter = `https://${COUNTER}.goatcounter.com/count`; document.head.append(s);
    addEventListener('click', e => {
      const h = e.target.closest('a')?.href || '';
      const what = h.startsWith('tel:') ? 'tap-call' : h.startsWith('mailto:') ? 'tap-email' : h.includes('google.com/maps') ? 'tap-directions' : h.includes('trevisoptometry') ? 'tap-eye-exam' : h.includes('shamir.com') ? 'tap-shamir' : '';
      if (what) window.goatcounter?.count?.({ path: what, title: what, event: true });
    });
  }

  // Home: drag, swipe, arrow keys or buttons move real frames across the words
  const stage = document.querySelector('.stage');
  if (stage) {
    const slides = [...stage.querySelectorAll('.slide')], n = slides.length;
    const words = slides.map(s => [...s.querySelectorAll('.lens span')]);
    const link = document.querySelector('.pick a');
    let x = still ? 0 : -1, v = 0, goal = 0, raf = 0, last = 0, first = !still, pull = 5.8;

    const wrap = d => ((d % n) + n * 1.5) % n - n / 2;   // shortest way round the loop
    const draw = () => {
      const step = Math.max(stage.offsetWidth * 1.04, innerWidth);
      slides.forEach((s, i) => {
        const d = wrap(i - x), on = Math.abs(d) < 1 && !(first && i);   // on load, only the first pair comes in
        s.style.visibility = on ? 'visible' : 'hidden';
        if (!on) return;
        s.style.transform = `translate3d(${d * step}px,0,0)`;
        for (const w of words[i]) w.style.transform = `translate3d(${-d * step}px,0,0)`;  // the words stay put
      });
    };
    const label = () => {
      const s = slides[((goal % n) + n) % n];
      link.textContent = s.dataset.brand;
      link.href = s.getAttribute('href');
      slides.forEach(o => o.tabIndex = o === s ? 0 : -1);
      slides.forEach(o => o.setAttribute('aria-hidden', o !== s));
    };
    // A soft spring: starts gently, slows gently, never overshoots, and keeps any speed it already has
    const tick = t => {
      const dt = Math.min(.034, Math.max(.001, (t - last) / 1000)); last = t;
      const w = first ? 4 : pull, d = x - goal, k = (v + w * d) * dt, e = Math.exp(-w * dt);
      x = goal + (d + k) * e; v = (v - w * k) * e;
      if (Math.abs(goal - x) < .0004 && Math.abs(v) < .004) { x = goal; v = 0; raf = 0; first = false; draw(); return; }
      draw(); raf = requestAnimationFrame(tick);
    };
    const go = (g, w = 5.8) => { goal = g; pull = w; label(); if (still) { x = goal; draw(); } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

    let from = null, moved = false, trail = [];
    const wide = () => Math.max(stage.offsetWidth * 1.04, innerWidth);
    stage.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary) return; from = { px: e.clientX, x, start: x }; moved = false; trail = []; });
    addEventListener('pointermove', e => {
      if (!from || !e.isPrimary) return;
      if (!moved) {
        if (Math.abs(e.clientX - from.px) < 6) return;
        moved = true; first = false; v = 0; cancelAnimationFrame(raf); raf = 0; stage.classList.add('drag');
        from.px = e.clientX; from.x = from.start = x;   // pick it up where it is, with no jump
      }
      x = from.x - (e.clientX - from.px) / wide(); draw();
      trail.push([e.timeStamp, x]); while (trail.length > 2 && e.timeStamp - trail[0][0] > 90) trail.shift();
    });
    const drop = e => {
      if (!from) return;
      if (moved) {
        const a = trail[0], z = trail[trail.length - 1], dt = z && a ? (z[0] - a[0]) / 1000 : 0;
        v = dt > .01 && e.timeStamp - z[0] < 80 ? Math.max(-4, Math.min(4, (z[1] - a[1]) / dt)) : 0;
        const base = Math.round(from.start), d = x - base;
        go(Math.abs(d) > .5 ? Math.round(x) : Math.abs(v) > .35 ? base + Math.sign(v) : Math.abs(d) > .18 ? base + Math.sign(d) : base, 6.2);
      }
      from = null; stage.classList.remove('drag');
    };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    stage.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } });
    stage.addEventListener('dragstart', e => e.preventDefault());
    document.querySelector('.pick .prev').addEventListener('click', () => { first = false; go(goal - 1); });
    document.querySelector('.pick .next').addEventListener('click', () => { first = false; go(goal + 1); });
    document.querySelector('.hero').addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { first = false; go(goal + (e.key === 'ArrowRight' ? 1 : -1)); }
    });
    addEventListener('resize', draw);
    draw(); label();
    // have every frame ready to paint, so the first swipe doesn't stutter
    addEventListener('load', () => slides.forEach(o => o.querySelector('img').decode?.().catch(() => {})));
    const img = slides[0].querySelector('img'), start = () => setTimeout(() => go(0), 450);
    if (!still) img.complete ? start() : (img.onload = img.onerror = start);
  }

  // Lenses: Transitions colours, from indoors to full sun
  const sun = document.getElementById('outside');
  if (sun) {
    const tints = document.querySelectorAll('.tint'), picks = document.querySelectorAll('.sw button');
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const show = () => {
      const b = document.querySelector('.sw [aria-pressed=true]'), set = b.closest('.set').dataset;
      document.querySelector('.now b').textContent = b.title;
      document.querySelector('.now span').textContent = set.name.replace('Shamir ', '');
      document.querySelector('.now i').textContent = set.note;
      const { in: a, out: z, in2 = a, out2 = z, low } = b.dataset, t = sun.value / 100;
      const at = (p, q, l) => { const c = rgb(p), d = rgb(q); return `rgba(${c.map((v, i) => Math.round(v + (d[i] - v) * t)).join()},${(l + (.93 - l) * t).toFixed(3)})`; };
      const end = in2 === '#ffffff' ? .06 : +low;   // faded lenses are nearly clear at the bottom, indoors
      tints.forEach(e => e.style.background = `linear-gradient(${at(a, z, +low)} 12%, ${at(in2, out2, end)} 82%)`);
    };
    picks.forEach(b => b.addEventListener('click', () => { picks.forEach(o => o.setAttribute('aria-pressed', o === b)); show(); }));
    sun.addEventListener('input', show); show();

    // Swipe, drag or use the arrows to try the colour on another frame
    const look = document.querySelector('.look'), ons = [...look.children], name = document.querySelector('.tryon .pick a');
    const at = () => Math.round(look.scrollLeft / look.clientWidth);
    const to = i => look.scrollTo({ left: (i + ons.length) % ons.length * look.clientWidth, behavior: still ? 'auto' : 'smooth' });
    look.addEventListener('scroll', () => { const o = ons[at()]; name.textContent = o.dataset.brand; name.href = o.dataset.href; }, { passive: true });
    document.querySelector('.tryon .prev').addEventListener('click', () => to(at() - 1));
    document.querySelector('.tryon .next').addEventListener('click', () => to(at() + 1));
    look.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); to(at() + d); } });
    let grab = null;   // touch scrolls by itself; this is for a mouse
    look.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.button) grab = { x: e.clientX, left: look.scrollLeft, i: at() }; });
    addEventListener('pointermove', e => { if (grab) { look.classList.add('drag'); look.scrollLeft = grab.left - (e.clientX - grab.x); } });
    addEventListener('pointerup', e => {
      if (!grab) return;
      const dx = e.clientX - grab.x, i = grab.i; grab = null;
      if (Math.abs(dx) > 5) to(Math.max(0, Math.min(ons.length - 1, i - (Math.abs(dx) > 50 ? Math.sign(dx) : 0))));
      setTimeout(() => look.classList.remove('drag'), still ? 0 : 500);
    });
  }

  // Silent background clips play only on screen, and never for people who asked for less motion
  const clips = document.querySelectorAll('video[data-loop]');
  if (still) clips.forEach(v => v.controls = true);
  else {
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: .25 });
    clips.forEach(v => io.observe(v));
  }
}
