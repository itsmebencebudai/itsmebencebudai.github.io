/* Turns the 3D scene in scenes.js into coloured characters. No dependencies. */
(() => {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const FONT = 'Consolas, Menlo, "DejaVu Sans Mono", monospace';
  const RAMP = " .,:;=+*(){}[]#%&@";
  const options = { storm: false };
  const DESK = window.DESK;
  const canvasBg = document.getElementById('ascii-bg');
  let paused = reduced.matches, light = false, clock = 0, P = {};
  const painters = [];
  const repaint = () => painters.forEach(p => p());

  function readColors() {
    const css = getComputedStyle(document.documentElement);
    const hex = name => {
      let v = css.getPropertyValue(name).trim().slice(1);
      if (v.length === 3) v = [...v].map(c => c + c).join('');
      return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16));
    };
    light = document.documentElement.dataset.theme === 'light';
    P = { bright: hex('--text'), soft: hex('--soft'), accent: hex('--accent'), ok: hex('--ok'), warn: hex('--warn'), steel: hex('--steel') };
    P.tokens = [P.steel, P.soft, P.ok, P.steel, P.accent, P.warn, P.warn];
  }

  /* A view turns the scene into one canvas full of characters. */
  function createView(ctx) {
    const still = DESK.createStill(canvasBg.dataset.still, repaint);
    const gpu = DESK.createRenderer();
    const tint = document.createElement('canvas'), tctx = tint.getContext('2d');
    let cells = null;

    function render(w, h, size, view, fx) {
      ctx.font = `700 ${size}px ${FONT}`;
      ctx.textBaseline = 'top';
      const cw = ctx.measureText('M'.repeat(50)).width / 50, ch = size * 1.12;
      const cols = Math.ceil(w / cw), rows = Math.ceil(h / ch);
      // The still only knows the dark scene. The light one waits for the real thing.
      const source = gpu && gpu.ready() ? gpu : !light && still.ready() ? still : null;
      if (!source) return;
      if (!cells || tint.width !== cols || tint.height !== rows) {
        tint.width = cols; tint.height = rows;
        cells = tctx.createImageData(cols, rows);
      }
      const px = source.sample(cols, rows, cw, ch, view, { time: clock, light, storm: options.storm });
      const out = cells.data, top = RAMP.length - 1;

      // The monitors do not move with the mouse, so their text sits on the grid.
      const left = x => Math.ceil((view.x + x * view.unit) / cw - 0.5);
      const x1 = left(-2.05), x2 = left(1.65);
      let first = Math.max(0, Math.floor((view.y - 1.45 * view.unit) / ch) - 1);
      for (let i = 0; i < 4 && px[(first * cols + x1 + 2) * 4 + 3] > 120; i++) first++;
      const letters = { wide: Math.max(8, left(1.45) - x1), narrow: Math.max(8, left(2.85) - x2), rows: Math.max(4, Math.floor(2 * view.unit / ch)) };
      const text = DESK.screens(P, letters.wide, letters.narrow, letters.rows);

      const lines = [];
      for (let r = 0; r < rows; r++) {
        let line = '';
        for (let c = 0; c < cols; c++) {
          const o = (r * cols + c) * 4, kind = px[o + 3];
          let R = px[o], G = px[o + 1], B = px[o + 2], glyph = ' ', ink = 1;
          if (kind < 120) {
            const main = kind < 76, row = (main ? text.main : text.side)[r - first], k = c - (main ? x1 : x2);
            if (row && row.text[k] && row.text[k] !== ' ') { glyph = row.text[k]; [R, G, B] = row.color[k]; }
          } else {
            const lum = (R * 0.3 + G * 0.59 + B * 0.11) / 255;
            const dist = Math.hypot(c * cw - fx.mx, r * ch - fx.my);
            let value = light ? Math.max(0, 1 - lum * 1.08) : Math.pow(Math.max(0, lum - 0.02), 0.62) * 1.12;
            if (dist < 130) value += (1 - dist / 130) * value * 0.6;
            value = Math.min(1, value);
            glyph = kind < 200 ? (light ? '/' : '|') : RAMP[Math.min(top, Math.round(value * top))];
            const k = light ? 0.42 : 255 * Math.min(1, 0.3 + value) / Math.max(30, R, G, B);
            R *= k; G *= k; B *= k;
            ink = 0.4 + value * 0.7;
          }
          line += glyph;
          out[o] = R; out[o + 1] = G; out[o + 2] = B; out[o + 3] = Math.min(1, ink) * 255;
        }
        lines.push(line);
      }

      // Print each row once in white, then stretch a one-pixel-per-letter
      // image over the top. "source-in" keeps colour only where there is ink.
      tctx.putImageData(cells, 0, 0);
      ctx.fillStyle = '#fff';
      lines.forEach((line, r) => ctx.fillText(line, 0, r * ch));
      ctx.globalCompositeOperation = 'source-in';
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tint, 0, 0, cols * cw, rows * ch);
      ctx.globalCompositeOperation = 'source-over';
      ctx.imageSmoothingEnabled = true;
    }
    return render;
  }

  function fit(canvas, ctx, w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ── page background ── */
  function initBackground() {
    const ctx = canvasBg.getContext('2d');
    const render = createView(ctx);
    const fx = { x: 0, y: 0, mx: -1e4, my: -1e4 };
    let w = 0, h = 0, tx = 0, ty = 0, skip = 0;

    function paint(moving) {
      // Behind the reading sections it is nearly invisible: draw it less often.
      if (moving && canvasBg.style.opacity < 0.2 && ++skip % 4) return;
      if (moving) { fx.x += (tx - fx.x) * 0.09; fx.y += (ty - fx.y) * 0.09; }
      const wide = w > 900;
      const view = wide
        ? { x: w * 0.735, y: h * 0.56, unit: Math.min(h / 6.9, w / 11.5) }
        : { x: w * 0.47, y: h * 0.83, unit: Math.min(h / 11, w / 5.9) };
      view.ex = fx.x; view.ey = fx.y;
      ctx.clearRect(0, 0, w, h);
      render(w, h, Math.max(5.5, Math.min(11, w / 165)), view, fx);
    }
    function fade() { canvasBg.style.opacity = (1 - Math.min(1, window.scrollY / (h * 0.7)) * 0.9).toFixed(3); }
    function resize() { w = window.innerWidth; h = window.innerHeight; fit(canvasBg, ctx, w, h); paint(); fade(); }

    painters.push(paint);
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', fade, { passive: true });
    window.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      fx.mx = e.clientX; fx.my = e.clientY;
      tx = 1 - 2 * e.clientX / w; ty = 1 - 2 * e.clientY / h;
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { fx.mx = fx.my = -1e4; tx = ty = 0; });

    const cmd = document.getElementById('cmd');
    cmd.addEventListener('input', () => DESK.input(cmd.value));
    // Capture, so the text is read before the prompt clears it.
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === cmd) DESK.enter(cmd.value.trim()); }, true);
  }

  /* ── one loop ── */
  let last = 0, running = false;
  function tick(now) {
    if (paused) { running = false; return; }
    if (!held && now - last >= 1000 / 25) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now; clock += dt;
      DESK.step(dt, clock, options.storm);
      painters.forEach(p => p(true));
    }
    requestAnimationFrame(tick);
  }
  // The theme wave needs every millisecond, so the scene stands still under it.
  let held = false;
  function setPaused(value) {
    paused = value;
    document.querySelectorAll('[data-pause]').forEach(b => b.setAttribute('aria-pressed', String(paused)));
    if (!paused && !running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
  }
  window.scene = {
    hold(value) { held = value; },
    toggle() { setPaused(!paused); return paused; },
    storm() { options.storm = !options.storm; if (options.storm) setPaused(false); return options.storm; }
  };

  const retheme = () => { readColors(); repaint(); };
  new MutationObserver(retheme).observe(document.documentElement, { attributeFilter: ['data-theme'] });

  readColors();
  const warmUp = () => { for (let i = 0; i < 400; i++) { clock += 0.05; DESK.step(0.05, clock, false); } };
  initBackground();
  document.querySelectorAll('[data-pause]').forEach(b => b.addEventListener('click', window.scene.toggle));
  setPaused(paused);
  // A paused page has no loop to notice that the scene has finished compiling.
  if (paused) { let tries = 0; const timer = setInterval(() => { repaint(); if (++tries > 20) clearInterval(timer); }, 500); }
  fetch(canvasBg.dataset.code).then(r => (r.ok ? r.text() : '')).then(text => { DESK.load(text); warmUp(); repaint(); }).catch(() => {});
})();
