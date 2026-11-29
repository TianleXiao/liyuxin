/* LI YUXIN — birthday build */

(() => {
  'use strict';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── clock + date ─────────────────────────────────────────── */

  const clockEl = document.getElementById('clock');
  const pad = n => String(n).padStart(2, '0');

  const tick = () => {
    const d = new Date();
    if (clockEl) clockEl.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  };
  tick();
  setInterval(tick, 1000);

  const stamp = (() => {
    const d = new Date();
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
  })();
  ['today', 'today2'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = stamp;
  });

  /* ── reveal on scroll ─────────────────────────────────────── */

  const revealables = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e, i) => {
        if (!e.isIntersecting) return;
        const delay = Math.min(i * 70, 280);
        setTimeout(() => e.target.classList.add('in'), delay);
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    revealables.forEach(el => io.observe(el));
  } else {
    revealables.forEach(el => el.classList.add('in'));
  }

  /* ── number counters ──────────────────────────────────────── */

  const easeOut = t => 1 - Math.pow(1 - t, 3);

  const runCount = (el) => {
    const target = parseFloat(el.dataset.count || '0');
    const dec = parseInt(el.dataset.decimals || '0', 10);
    const dur = 1500;
    const t0 = performance.now();

    const step = (now) => {
      const t = Math.min((now - t0) / dur, 1);
      const v = target * easeOut(t);
      el.textContent = dec > 0
        ? v.toFixed(dec)
        : Math.round(v).toLocaleString('en-US');
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = dec > 0 ? target.toFixed(dec) : Math.round(target).toLocaleString('en-US');
    };
    requestAnimationFrame(step);
  };

  const counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && !reduce) {
    const co = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        runCount(e.target);
        co.unobserve(e.target);
      });
    }, { threshold: 0.5 });
    counters.forEach(el => co.observe(el));
  } else {
    counters.forEach(el => {
      const dec = parseInt(el.dataset.decimals || '0', 10);
      const v = parseFloat(el.dataset.count || '0');
      el.textContent = dec > 0 ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US');
    });
  }

  /* ── particle name field ──────────────────────────────────── */

  const canvas = document.getElementById('field');
  const ctx = canvas ? canvas.getContext('2d', { alpha: true }) : null;

  if (!canvas || !ctx) return;

  let W = 0, H = 0, dpr = 1;
  let particles = [];
  let running = false;
  let rafId = 0;
  let phase = 0;

  const mouse = { x: -9999, y: -9999, active: false };

  const C_AC = [91, 224, 200];   // #5BE0C8
  const C_AC2 = [139, 156, 255]; // #8B9CFF

  const lerp = (a, b, t) => a + (b - a) * t;

  function samplePoints() {
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.floor(W));
    off.height = Math.max(1, Math.floor(H));
    const o = off.getContext('2d');
    if (!o) return [];

    const text = 'LI YUXIN';
    let size = Math.min(W / 5.2, H * 0.30);
    size = Math.max(34, Math.min(size, 190));

    o.textAlign = 'center';
    o.textBaseline = 'middle';
    o.fillStyle = '#fff';

    // shrink to fit width
    let guard = 0;
    do {
      o.font = `800 ${size}px "Inter","HarmonyOS Sans SC","PingFang SC",system-ui,sans-serif`;
      if ('letterSpacing' in o) o.letterSpacing = `${(size * 0.06).toFixed(2)}px`;
      if (o.measureText(text).width <= W * 0.86 || guard++ > 30) break;
      size *= 0.94;
    } while (true);

    o.fillText(text, off.width / 2, off.height / 2);

    const img = o.getImageData(0, 0, off.width, off.height).data;
    const mobile = W < 640;
    const gap = mobile ? 4 : 3.2;
    const pts = [];

    for (let y = 0; y < off.height; y += gap) {
      for (let x = 0; x < off.width; x += gap) {
        const a = img[(y * off.width + x) * 4 + 3];
        if (a > 140) {
          pts.push({
            x: x + (Math.random() - 0.5) * (gap * 0.45),
            y: y + (Math.random() - 0.5) * (gap * 0.45)
          });
        }
      }
    }
    return pts;
  }

  function build() {
    const pts = samplePoints();
    particles = pts.map(p => {
      const ang = Math.random() * Math.PI * 2;
      const r = Math.max(W, H) * (0.35 + Math.random() * 0.5);
      return {
        x: W / 2 + Math.cos(ang) * r,
        y: H / 2 + Math.sin(ang) * r,
        tx: p.x,
        ty: p.y,
        vx: 0,
        vy: 0,
        s: Math.random() * 0.45 + 0.85,
        h: (p.y / H)
      };
    });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || canvas.parentElement.clientWidth;
    H = canvas.clientHeight || canvas.parentElement.clientHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }

  function frame() {
    if (!running) return;
    phase += 0.008;

    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    const mx = mouse.x, my = mouse.y;
    const R = 110;
    const R2 = R * R;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      p.vx += (p.tx - p.x) * 0.052;
      p.vy += (p.ty - p.y) * 0.052;

      if (mouse.active) {
        const dx = p.x - mx;
        const dy = p.y - my;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const f = (1 - d / R) * 5.2;
          p.vx += (dx / d) * f;
          p.vy += (dy / d) * f;
        }
      }

      p.vx *= 0.87;
      p.vy *= 0.87;
      p.x += p.vx;
      p.y += p.vy;

      const t = p.h;
      const breath = 0.78 + 0.20 * Math.sin(phase + t * 3.4);
      const r = lerp(C_AC[0], C_AC2[0], t) | 0;
      const g = lerp(C_AC[1], C_AC2[1], t) | 0;
      const b = lerp(C_AC[2], C_AC2[2], t) | 0;

      ctx.fillStyle = `rgba(${r},${g},${b},${breath.toFixed(3)})`;
      const s = p.s;
      ctx.fillRect(p.x, p.y, s, s);
    }

    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    rafId = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
  }

  /* pointer */
  const setPointer = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
    mouse.active = true;
  };
  canvas.addEventListener('pointermove', setPointer, { passive: true });
  canvas.addEventListener('pointerleave', () => { mouse.active = false; });

  /* click burst */
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const cx = e.clientX - r.left;
    const cy = e.clientY - r.top;
    for (const p of particles) {
      const dx = p.x - cx;
      const dy = p.y - cy;
      const d = Math.hypot(dx, dy) || 1;
      const f = Math.max(0, 260 - d) * 0.12;
      p.vx += (dx / d) * f + (Math.random() - 0.5) * 2;
      p.vy += (dy / d) * f + (Math.random() - 0.5) * 2;
    }
  });

  /* size */
  let rt = 0;
  const onResize = () => {
    clearTimeout(rt);
    rt = setTimeout(resize, 180);
  };
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onResize, { passive: true });

  /* visibility */
  const hero = document.getElementById('hero');
  if ('IntersectionObserver' in window && hero) {
    const vo = new IntersectionObserver((entries) => {
      entries.forEach(e => (e.isIntersecting ? start() : stop()));
    }, { threshold: 0.02 });
    vo.observe(hero);
  }

  resize();

  if (reduce) {
    // static render: draw once, no animation loop
    ctx.clearRect(0, 0, W, H);
    for (const p of particles) {
      const t = p.h;
      const r = lerp(C_AC[0], C_AC2[0], t) | 0;
      const g = lerp(C_AC[1], C_AC2[1], t) | 0;
      const b = lerp(C_AC[2], C_AC2[2], t) | 0;
      ctx.fillStyle = `rgba(${r},${g},${b},0.8)`;
      ctx.fillRect(p.tx, p.ty, 1.6, 1.6);
    }
  } else {
    start();
  }
})();
