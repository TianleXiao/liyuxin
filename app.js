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

  const lerp = (a, b, t) => a + (b - a) * t;

  const currentName = () => {
    const s = window.SITE && window.SITE.state;
    return (s && s.name) || 'LI YUXIN';
  };

  /* 颜色分档：每帧只重建 32 个字符串，粒子循环里纯查表 */
  const pal = new Array(32).fill('#fff');
  let hue = 190;
  const born = performance.now();
  let lastHue = born;

  function buildPal() {
    for (let i = 0; i < 32; i++) {
      const t = i / 31;
      const h = (hue + t * 74) % 360;
      const l = 56 + t * 12;
      pal[i] = `hsl(${h.toFixed(1)},78%,${l.toFixed(1)}%)`;
    }
  }

  function samplePoints(gap) {
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.floor(W));
    off.height = Math.max(1, Math.floor(H));
    const o = off.getContext('2d');
    if (!o) return [];

    const text = currentName();
    let size = Math.min(W / 5.2, H * 0.32);
    size = Math.max(34, Math.min(size, 240));

    o.textAlign = 'center';
    o.textBaseline = 'middle';
    o.fillStyle = '#fff';

    // shrink to fit width
    let guard = 0;
    do {
      o.font = `800 ${size}px "Inter","HarmonyOS Sans SC","PingFang SC",system-ui,sans-serif`;
      if ('letterSpacing' in o) o.letterSpacing = `${(size * 0.06).toFixed(2)}px`;
      if (o.measureText(text).width <= W * 0.82 || guard++ > 30) break;
      size *= 0.94;
    } while (true);

    o.fillText(text, off.width / 2, off.height / 2);

    const img = o.getImageData(0, 0, off.width, off.height).data;
    const pts = [];

    for (let y = 0; y < off.height; y += gap) {
      const yi = Math.floor(y);
      for (let x = 0; x < off.width; x += gap) {
        const xi = Math.floor(x);
        const a = img[(yi * off.width + xi) * 4 + 3];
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
    let gap = W < 640 ? 2.8 : 3.8;
    let pts = samplePoints(gap);
    // 上限：低端机/无 GPU 环境不至于掉帧
    let guard = 0;
    while (pts.length > 5800 && guard++ < 4) {
      gap *= 1.18;
      pts = samplePoints(gap);
    }

    particles = pts.map(p => {
      const ang = Math.random() * Math.PI * 2;
      const r = Math.max(W, H) * (0.5 + Math.random() * 0.42);
      const h = Math.min(1, (p.x / W) * 0.78 + (p.y / H) * 0.22);
      return {
        x: W / 2 + Math.cos(ang) * r,
        y: H / 2 + Math.sin(ang) * r,
        tx: p.x,
        ty: p.y,
        vx: 0,
        vy: 0,
        s: Math.random() * 0.45 + 0.85,
        ci: Math.min(31, Math.round(h * 31))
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
    // 关掉动画时（省电偏好 / 静态快照）画布会被重建清空，得补一帧
    if (reduce || window.__SNAP) paintStatic();
  }

  function paintStatic() {
    for (const p of particles) { p.x = p.tx; p.y = p.ty; }
    buildPal();
    drawScene(0, false, 0);
  }

  function drawScene(ph, step, wave) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.87 + 0.13 * Math.sin(ph);

    const mx = mouse.x, my = mouse.y;
    const R = 110;
    const R2 = R * R;

    // 开场冲击波：一圈光环从中心扩散，颜色跟着色相走
    if (wave > 0) {
      const rr = (1 - wave) * Math.hypot(W, H) * 0.55;
      ctx.globalAlpha = wave * wave * 0.24;
      ctx.strokeStyle = pal[24];
      ctx.lineWidth = 0.8 + wave * 1.6;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, rr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.87 + 0.13 * Math.sin(ph);
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      if (step) {
        p.vx += (p.tx - p.x) * 0.055;
        p.vy += (p.ty - p.y) * 0.055;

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

        p.vx *= 0.86;
        p.vy *= 0.86;
        p.x += p.vx;
        p.y += p.vy;
      }

      // 颜色每帧按色相重建，粒子循环里只查表
      ctx.fillStyle = pal[p.ci];
      ctx.fillRect(p.x, p.y, p.s, p.s);
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  function frame() {
    if (!running) return;
    phase += 0.008;

    const now = performance.now();
    const dt = Math.min(64, now - lastHue) / 1000;
    lastHue = now;
    const intro = now - born < 2800;
    hue = (hue + (intro ? 150 : 26) * dt) % 360;
    buildPal();

    drawScene(phase, true, intro ? 1 - (now - born) / 2800 : 0);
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
  window.addEventListener('site:update', () => resize());

  /* visibility */
  const hero = document.getElementById('hero');
  if (!reduce && !window.__SNAP && 'IntersectionObserver' in window && hero) {
    const vo = new IntersectionObserver((entries) => {
      entries.forEach(e => (e.isIntersecting ? start() : stop()));
    }, { threshold: 0 });
    vo.observe(hero);
  }

  resize();

  if (!reduce && !window.__SNAP) start();
})();
