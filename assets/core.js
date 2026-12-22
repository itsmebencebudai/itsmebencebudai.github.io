/* Shared by every page: theme, its wave of characters, offline shell. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

  /* ── theme ── */
  const isDark = () => (root.dataset.theme === 'auto' || !root.dataset.theme ? systemDark.matches : root.dataset.theme === 'dark');
  const paintChrome = () => $('theme-color').setAttribute('content', isDark() ? '#131618' : '#a3acb5');
  let waving = false;

  /* The edge of the wave is made of characters. Cells ahead of it flicker on,
     the front is solid enough to hide the seam, and behind it they dissolve.
     Every letter is drawn once per colour, then stamped, and only the cells
     inside the ring are visited. */
  const LEAD = 60, TAIL = 440;
  function asciiWave(x, y) {
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    const W = innerWidth, H = innerHeight, size = W < 700 ? 12 : 15;
    const cw = Math.round(size * 0.56), ch = Math.round(size * 1.15);
    canvas.className = 'wave';
    canvas.width = W; canvas.height = H;
    document.body.appendChild(canvas);
    const noise = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
    const grain = Float32Array.from({ length: 4096 }, (_, n) => noise(n & 63, n >> 6));
    let run = true;

    function start() {
      const css = getComputedStyle(root), color = n => css.getPropertyValue(n).trim();
      const words = `theme = "${root.dataset.theme}"; `, count = words.length;
      // Rows of the stamp sheet: three solid ones, then the see-through ones.
      const looks = [['--accent', 1, 1], ['--text', 1, 1], ['--soft', 1, 1], ['--accent', 0.9, 0], ['--soft', 0.55, 0], ['--accent', 0.45, 0]];
      const sheet = document.createElement('canvas');
      sheet.width = cw * count; sheet.height = ch * looks.length;
      const pen = sheet.getContext('2d');
      pen.font = `700 ${size}px Consolas, Menlo, "DejaVu Sans Mono", monospace`;
      pen.textBaseline = 'middle'; pen.textAlign = 'center';
      looks.forEach(([name, alpha, solid], row) => {
        if (solid) { pen.globalAlpha = 1; pen.fillStyle = color('--bg'); pen.fillRect(0, row * ch, sheet.width, ch); }
        pen.globalAlpha = alpha; pen.fillStyle = color(name);
        for (let n = 0; n < count; n++) pen.fillText(words[n], (n + 0.5) * cw, (row + 0.5) * ch);
      });

      const wave = document.getAnimations().find(a => a.animationName === 'wave');
      const reach = parseFloat(root.style.getPropertyValue('--reach'));
      const cols = Math.ceil(W / cw), rows = Math.ceil(H / ch);
      if (!wave) return;
      const length = wave.effect.getComputedTiming().duration;
      (function frame() {
        if (!run) return;
        const front = LEAD + reach * Math.min(1, (wave.currentTime || 0) / length);
        const outer = front + 130, inner = Math.max(0, front - TAIL);
        ctx.clearRect(0, 0, W, H);
        for (let r = 0; r < rows; r++) {
          const dy = (r + 0.5) * ch - y;
          if (Math.abs(dy) > outer) continue;
          const far = Math.sqrt(outer * outer - dy * dy), hole = inner > Math.abs(dy) ? Math.sqrt(inner * inner - dy * dy) : 0;
          const last = Math.min(cols - 1, Math.floor((x + far) / cw));
          for (let c = Math.max(0, Math.floor((x - far) / cw)); c <= last; c++) {
            const dx = (c + 0.5) * cw - x;
            if (hole && dx > -hole && dx < hole) { c = Math.max(c, Math.floor((x + hole) / cw) - 1); continue; }
            const n = grain[(c & 63) | (r & 63) << 6], m = grain[(r * 7 + 13 & 63) | (c * 5 + 29 & 63) << 6];
            const depth = front - Math.sqrt(dx * dx + dy * dy) + (n - 0.5) * 70;
            let look = -1;
            if (depth < 0) { if (m > -depth / 95) look = 3; }
            else if (depth < 120) look = depth < 45 ? 0 : depth < 85 ? 1 : 2;
            else if (depth < 220) { if (m > (depth - 120) / 100) look = 4; }
            else if (depth > 310 && depth < 370 && n > 0.35) look = 5;
            if (look >= 0) ctx.drawImage(sheet, (c + r * 5) % count * cw, look * ch, cw, ch, c * cw, r * ch, cw, ch);
          }
        }
        requestAnimationFrame(frame);
      })();
    }
    return { start, stop() { run = false; canvas.remove(); } };
  }

  function switchTheme() {
    if (waving) return;
    const apply = () => {
      root.dataset.theme = isDark() ? 'light' : 'dark';
      localStorage.setItem('preferredTheme', root.dataset.theme);
      paintChrome();
    };
    if (!document.startViewTransition || reduced.matches) { apply(); return; }
    const b = $('theme-toggle').getBoundingClientRect();
    const x = b.left + b.width / 2, y = b.top + b.height / 2;
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 200;
    root.style.setProperty('--wx', x + 'px');
    root.style.setProperty('--wy', y + 'px');
    root.style.setProperty('--reach', reach + 'px');
    root.classList.add('theming');
    waving = true;
    if (window.scene) window.scene.hold(true);
    const front = asciiWave(x, y);
    const done = () => { front.stop(); if (window.scene) window.scene.hold(false); root.classList.remove('theming'); waving = false; };
    const change = document.startViewTransition(apply);
    change.ready.then(front.start, () => {});
    change.finished.then(done, done);
  }

  window.site = { switchTheme };
  $('theme-toggle').addEventListener('click', switchTheme);
  systemDark.addEventListener('change', paintChrome);
  $('year').textContent = new Date().getFullYear();
  paintChrome();
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/service-worker.js').catch(() => {}));
})();
