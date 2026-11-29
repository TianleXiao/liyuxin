/* LI YUXIN — content runtime + in-page editor
   数据源内容 content.json，编辑结果可发布回仓库 */

(() => {
  'use strict';

  const LS_DRAFT = 'liyuxin.draft';
  const LS_KEY = 'liyuxin.key';
  const MAX_PHOTOS = 6;

  let state = null;
  let editing = false;

  const get = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  const set = (o, p, v) => {
    const parts = p.split('.');
    const last = parts.pop();
    let cur = o;
    for (const k of parts) {
      if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = {};
      cur = cur[k];
    }
    cur[last] = v;
  };

  function fmt(v, spec) {
    if (spec && spec.indexOf('num') === 0) {
      const dec = parseInt(spec.split(':')[1] || '0', 10);
      if (typeof v === 'number' && isFinite(v)) {
        return dec > 0 ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US');
      }
      return v == null ? '' : String(v);
    }
    return v == null ? '' : String(v);
  }

  function applyTheme() {
    const t = state.theme || {};
    const root = document.documentElement.style;
    if (t.bg) root.setProperty('--bg', t.bg);
    if (t.fg) root.setProperty('--fg', t.fg);
    if (t.accent) root.setProperty('--ac', t.accent);
    if (t.accent2) root.setProperty('--ac2', t.accent2);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && t.bg) meta.setAttribute('content', t.bg);
  }

  function renderGallery() {
    const sec = document.getElementById('gallery');
    const grid = document.getElementById('galleryGrid');
    if (!sec || !grid) return;
    const photos = Array.isArray(state.photos) ? state.photos : [];
    if (!photos.length) {
      sec.hidden = true;
      grid.innerHTML = '';
      return;
    }
    sec.hidden = false;
    grid.innerHTML = '';
    photos.forEach((p, i) => {
      const fig = document.createElement('figure');
      fig.className = 'shot';
      const img = document.createElement('img');
      img.src = p.src;
      img.alt = p.caption || '';
      img.loading = 'lazy';
      const cap = document.createElement('figcaption');
      cap.textContent = p.caption || '';
      if (editing) {
        cap.setAttribute('contenteditable', 'true');
        cap.addEventListener('input', () => { p.caption = cap.textContent; });
        const del = document.createElement('button');
        del.className = 'shot-del';
        del.type = 'button';
        del.textContent = '×';
        del.title = '删除这张';
        del.addEventListener('click', (e) => {
          e.preventDefault();
          state.photos.splice(i, 1);
          renderGallery();
        });
        fig.appendChild(del);
      }
      fig.appendChild(img);
      fig.appendChild(cap);
      grid.appendChild(fig);
    });
  }

  function render() {
    if (!state) return;
    document.querySelectorAll('[data-c]').forEach((el) => {
      const v = get(state, el.dataset.c);
      if (v === undefined || v === null) return;
      if (el.hasAttribute('data-count')) {
        const num = typeof v === 'number' ? v : parseFloat(String(v).replace(/[,\s]/g, ''));
        if (isFinite(num)) {
          el.dataset.count = String(num);
          el.dataset.decimals = String(parseInt((el.dataset.fmt || 'num:0').split(':')[1] || '0', 10));
        }
      }
      el.textContent = fmt(v, el.dataset.fmt);
    });
    const title = document.querySelector('title');
    if (title && state.name) title.textContent = state.name + ' — Happy Birthday';
    applyTheme();
    renderGallery();
    markBlank();
  }

  // 整段都没有正文的区块，非编辑态收起来，别让页面挂一堆空框
  function markBlank() {
    ['log', 'payload'].forEach((id) => {
      const sec = document.getElementById(id);
      if (!sec) return;
      const slots = [...sec.querySelectorAll('p[data-c], h3[data-c]')];
      if (!slots.length) return;
      const empty = slots.every((el) => !el.textContent.trim());
      sec.classList.toggle('is-blank', empty);
    });
  }

  /* ── 编辑层 ─────────────────────────────────────────────── */

  function makeBar() {
    const bar = document.createElement('div');
    bar.className = 'ebar';
    bar.innerHTML = `
      <span class="ebar-tag">编辑模式</span>
      <label>主色<input type="color" data-th="accent"></label>
      <label>副色<input type="color" data-th="accent2"></label>
      <label>底色<input type="color" data-th="bg"></label>
      <label>字色<input type="color" data-th="fg"></label>
      <button type="button" data-act="photo">＋照片</button>
      <button type="button" data-act="draft">存草稿</button>
      <button type="button" data-act="publish" class="primary">发布上线</button>
      <button type="button" data-act="reset">还原</button>
      <button type="button" data-act="exit">退出</button>
    `;
    document.body.appendChild(bar);

    bar.querySelectorAll('input[type=color]').forEach((inp) => {
      const k = inp.dataset.th;
      inp.value = (state.theme && state.theme[k]) || '#000000';
      inp.addEventListener('input', () => {
        state.theme = state.theme || {};
        state.theme[k] = inp.value;
        applyTheme();
      });
    });

    bar.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      if (act === 'exit') exitEdit();
      else if (act === 'draft') { saveDraft(); toast('已存到本机草稿'); }
      else if (act === 'publish') publish();
      else if (act === 'reset') resetContent();
      else if (act === 'photo') addPhoto();
    });

    return bar;
  }

  function bindEditable(root) {
    root.querySelectorAll('[data-c]').forEach((el) => {
      el.setAttribute('contenteditable', 'plaintext-only');
      if (!el.hasAttribute('contenteditable')) el.setAttribute('contenteditable', 'true');
      el.spellcheck = false;
      el.addEventListener('input', () => {
        const spec = el.dataset.fmt || '';
        let v = el.textContent;
        if (spec.indexOf('num') === 0) {
          const n = parseFloat(v.replace(/[,\s]/g, ''));
          v = isFinite(n) ? n : el.textContent;
        }
        set(state, el.dataset.c, v);
        if (el.dataset.c === 'name') syncParticles();
      });
      el.addEventListener('blur', () => {
        el.textContent = fmt(get(state, el.dataset.c), el.dataset.fmt);
      });
    });
  }

  function addPhoto() {
    if (!Array.isArray(state.photos)) state.photos = [];
    if (state.photos.length >= MAX_PHOTOS) { toast('最多 ' + MAX_PHOTOS + ' 张'); return; }
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      shrink(f, 1400, 0.82).then((dataUrl) => {
        state.photos.push({ src: dataUrl, caption: '' });
        renderGallery();
        toast('照片已加入，记得发布');
      });
    };
    inp.click();
  }

  function shrink(file, maxSide, quality) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  function saveDraft() {
    try { localStorage.setItem(LS_DRAFT, JSON.stringify(state)); return true; }
    catch (e) { toast('本机存储满了，删掉一两张照片试试'); return false; }
  }

  async function publish() {
    let key = localStorage.getItem(LS_KEY) || '';
    if (!key) {
      key = window.prompt('输入编辑口令（找他要）') || '';
      if (!key) return;
    }
    toast('正在发布…');
    try {
      const r = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, content: state })
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        localStorage.removeItem(LS_DRAFT);
        localStorage.setItem(LS_KEY, key);
        toast('已提交，约 30 秒后线上更新');
      } else {
        toast('发布失败：' + (j.error || r.status));
      }
    } catch (e) {
      toast('发布失败，先存草稿吧');
    }
  }

  async function resetContent() {
    if (!window.confirm('丢掉本机改动，恢复线上版本？')) return;
    localStorage.removeItem(LS_DRAFT);
    await load();
    render();
    syncParticles();
    toast('已还原');
  }

  function enterEdit() {
    if (editing) return;
    editing = true;
    document.body.classList.add('editing');
    makeBar();
    bindEditable(document);
    renderGallery();
    toast('点文字就能改');
  }

  function exitEdit() {
    editing = false;
    document.body.classList.remove('editing');
    const bar = document.querySelector('.ebar');
    if (bar) bar.remove();
    document.querySelectorAll('[data-c]').forEach((el) => {
      el.removeAttribute('contenteditable');
    });
  }

  /* ── 提示 ──────────────────────────────────────────────── */

  let toastTimer = 0;
  function toast(msg) {
    let el = document.querySelector('.etoast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'etoast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 2600);
  }

  /* ── 粒子同步 ──────────────────────────────────────────── */

  function syncParticles() {
    window.dispatchEvent(new CustomEvent('site:update'));
  }

  /* ── 载入 ──────────────────────────────────────────────── */

  async function load() {
    let base = null;
    try {
      const r = await fetch('content.json?t=' + Date.now());
      if (r.ok) base = await r.json();
    } catch (e) { /* file:// 下会失败，退回默认 */ }
    if (!base) base = { theme: {}, photos: [] };

    let draft = null;
    try { draft = JSON.parse(localStorage.getItem(LS_DRAFT) || 'null'); } catch (e) {}

    state = Object.assign({}, base, draft || {});
    window.SITE = { state, render, enterEdit, exitEdit, toast, isEditing: () => editing };
  }

  function boot() {
    load().then(() => {
      render();
      syncParticles();

      const editReq = /[?&]edit=?\w*/.test(location.search);
      if (editReq) enterEdit();

      // 右下角的隐藏入口
      const dot = document.createElement('button');
      dot.className = 'edit-dot';
      dot.type = 'button';
      dot.title = '编辑这个页面';
      dot.setAttribute('aria-label', '编辑这个页面');
      dot.addEventListener('click', () => (editing ? exitEdit() : enterEdit()));
      document.body.appendChild(dot);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
