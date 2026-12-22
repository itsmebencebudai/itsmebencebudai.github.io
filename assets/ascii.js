/* ASCII animations for the portfolio. No dependencies.
   One shared loop; anything off-screen is skipped, and
   prefers-reduced-motion gets a single static frame. */
(() => {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const tasks = [];

  function addTask(el, interval, draw) {
    const task = { el, interval, draw, last: 0, frame: 0, visible: false };
    tasks.push(task);
    draw(0);
    new IntersectionObserver(entries => {
      task.visible = entries[entries.length - 1].isIntersecting;
    }).observe(el);
    return task;
  }

  function loop(now) {
    if (!reduced.matches) {
      for (const t of tasks) {
        if (t.visible && now - t.last >= t.interval) {
          t.last = now;
          t.draw(++t.frame);
        }
      }
    }
    requestAnimationFrame(loop);
  }

  /* ── page background: a video redrawn as ASCII, frame by frame ──
     Swap assets/background.mp4 for any clip with a dark background. */
  function initBackground() {
    const canvas = document.getElementById('ascii-bg');
    const button = document.getElementById('bg-toggle');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const small = document.createElement('canvas');
    const sctx = small.getContext('2d', { willReadFrequently: true });
    const video = document.createElement('video');
    video.muted = video.loop = video.playsInline = true;

    const RAMP = " .`:-~=+*csoa%#@";
    const FPS = 15;
    const mouse = { x: -1e4, y: -1e4 };
    let cols = 0, rows = 0, cw = 0, ch = 0, tiers = [], ready = false, last = 0;
    let paused = reduced.matches;

    function readColors() {
      const css = getComputedStyle(document.documentElement);
      const get = name => css.getPropertyValue(name).trim();
      // Dim to bright, then the glyphs around the cursor.
      tiers = [[get('--accent'), 0.45], [get('--accent'), 0.85], [get('--accent-strong'), 1], [get('--green'), 1]];
    }

    function resize() {
      const w = window.innerWidth, h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const size = Math.max(9, Math.min(16, w / 130));
      ctx.font = `600 ${size}px Consolas, Menlo, "DejaVu Sans Mono", monospace`;
      ctx.textBaseline = 'top';
      cw = ctx.measureText('M'.repeat(50)).width / 50;
      ch = size * 1.15;
      small.width = cols = Math.ceil(w / cw);
      small.height = rows = Math.ceil(h / ch);
      paint();
    }

    function paint() {
      if (!ready) return;
      // Cover the viewport, keeping the horizon in view when cropping.
      const vw = video.videoWidth, vh = video.videoHeight;
      const scale = Math.max(cols * cw / vw, rows * ch / vh);
      const sw = cols * cw / scale, sh = rows * ch / scale;
      sctx.drawImage(video, (vw - sw) / 2, (vh - sh) * 0.25, sw, sh, 0, 0, cols, rows);
      const px = sctx.getImageData(0, 0, cols, rows).data;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let r = 0; r < rows; r++) {
        // One string per brightness tier: a few fillText calls per row, not one per glyph.
        const lines = ['', '', '', ''];
        for (let c = 0; c < cols; c++) {
          let v = px[(r * cols + c) * 4] / 255;
          const near = 1 - Math.hypot(c * cw - mouse.x, r * ch - mouse.y) / 130;
          if (near > 0) v = Math.min(1, v + near * 0.45);
          v = Math.max(0, (v - 0.07) / 0.93);
          const glyph = RAMP[Math.min(RAMP.length - 1, Math.floor(v * RAMP.length))];
          const tier = near > 0 ? 3 : v < 0.35 ? 0 : v < 0.7 ? 1 : 2;
          for (let t = 0; t < 4; t++) lines[t] += t === tier ? glyph : ' ';
        }
        lines.forEach((line, t) => {
          if (!line.trim()) return;
          ctx.fillStyle = tiers[t][0];
          ctx.globalAlpha = tiers[t][1];
          ctx.fillText(line, 0, r * ch);
        });
      }
    }

    function tick(now) {
      if (paused) return;
      if (now - last >= 1000 / FPS) { last = now; paint(); }
      requestAnimationFrame(tick);
    }

    function setPaused(value) {
      paused = value;
      if (button) button.setAttribute('aria-pressed', String(paused));
      if (paused) { video.pause(); return; }
      // Autoplay can be refused (battery saver); the first frame stays up.
      video.play().catch(() => setPaused(true));
      requestAnimationFrame(tick);
    }

    // Full strength in the hero, a quiet texture behind the reading sections.
    function fade() {
      const p = Math.min(1, window.scrollY / (window.innerHeight * 0.75));
      canvas.style.opacity = (0.8 - p * 0.66).toFixed(3);
    }

    readColors();
    resize();
    fade();
    window.addEventListener('resize', () => { resize(); fade(); });
    window.addEventListener('scroll', fade, { passive: true });
    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; }
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { mouse.x = mouse.y = -1e4; });

    const retheme = () => { readColors(); paint(); };
    new MutationObserver(retheme).observe(document.documentElement, { attributeFilter: ['data-theme'] });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);
    if (button) button.addEventListener('click', () => setPaused(!paused));

    video.addEventListener('loadeddata', () => {
      ready = true;
      setPaused(paused);
      // A video that never plays has no drawable frame until it seeks.
      if (paused) video.currentTime = 0.1;
    }, { once: true });
    video.addEventListener('seeked', () => { if (paused) paint(); });
    // Loaded whole as a blob, so looping works on servers without range requests.
    fetch(canvas.dataset.src)
      .then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(blob => { video.src = URL.createObjectURL(blob); video.load(); })
      .catch(() => { if (button) button.hidden = true; });
  }

  /* ── architecture section: homelab topology with packets travelling the links ── */
  function initMap() {
    const pre = document.getElementById('ascii-map');
    if (!pre) return;

    const BASE = [
      '              +--------------+',
      '              | your device  |',
      '              +------+-------+',
      '                     |',
      '              +------+-------+',
      '              |  tailscale   |',
      '              +------+-------+',
      '                     |',
      '        +------------+-------------+',
      '        |      WINDOWS SERVER      |',
      '        |       homelab host       |',
      '        +------------+-------------+',
      '                     |',
      '     +----------+----+-----+----------+',
      '     |          |          |          |',
      '+----+---+ +----+----+ +---+----+ +---+----+',
      '| pihole | |nextcloud| | docker | |  iis   |',
      '+--------+ +---------+ +--------+ +--------+'
    ];
    const WIDTH = Math.max(...BASE.map(l => l.length));

    // Each route is a list of [column, row] corners.
    const trunk = [[21, 3], [21, 4]];
    const toServer = [...trunk, [21, 7], [21, 8]];
    const routes = [5, 16, 27, 38].map(col =>
      expand([[21, 12], [21, 13], [col, 13], [col, 14]]));
    const upper = expand(toServer);

    function expand(corners) {
      const cells = [];
      for (let i = 0; i < corners.length - 1; i++) {
        let [x, y] = corners[i];
        const [tx, ty] = corners[i + 1];
        while (x !== tx || y !== ty) {
          cells.push([x, y]);
          x += Math.sign(tx - x);
          y += Math.sign(ty - y);
        }
      }
      cells.push(corners[corners.length - 1]);
      return cells;
    }

    // One full trip: down the trunk, through the server, out to one service.
    const trips = routes.map(route => [...upper, null, null, ...route]);
    const PERIOD = 28;

    addTask(pre, 110, frame => {
      const grid = BASE.map(l => l.padEnd(WIDTH).split('').map(ch => [ch, '']));

      grid.forEach(row => {
        const line = row.map(c => c[0]).join('');
        const label = /your device|tailscale|WINDOWS SERVER|pihole|nextcloud|docker|iis/g;
        let m;
        while ((m = label.exec(line))) {
          for (let i = m.index; i < m.index + m[0].length; i++) row[i][1] = 'm-label';
        }
      });

      for (let p = 0; p < 4; p++) {
        const offset = frame + p * (PERIOD / 4);
        const step = offset % PERIOD;
        const trip = trips[(Math.floor(offset / PERIOD) + p) % trips.length];
        [['o', 'm-packet'], ['.', 'm-trail']].forEach(([ch, cls], lag) => {
          const cell = trip[step - lag];
          if (cell) grid[cell[1]][cell[0]] = [ch, cls];
        });
      }

      pre.innerHTML = grid.map(row => {
        let html = '', cls = '', run = '';
        const flush = () => {
          if (run) html += cls ? `<span class="${cls}">${run}</span>` : run;
          run = '';
        };
        for (const [ch, c] of row) {
          if (c !== cls) { flush(); cls = c; }
          run += ch;
        }
        flush();
        return html;
      }).join('\n');
    });
  }

  /* ── project cards: small looping icons ── */
  const ICONS = {
    'project-clast': [
      ['PS>_       ', '           ', '           '],
      ['PS> clast_ ', '           ', '           '],
      ['PS> clast  ', ' copying.  ', '           '],
      ['PS> clast  ', ' copying.. ', '           '],
      ['PS> clast  ', ' copied ok ', 'PS>_       ']
    ],
    'project-systems': [
      ['[api]     [sql]', '     o----     ', '               '],
      ['[api]     [sql]', '     --o--     ', '               '],
      ['[api]     [sql]', '     ----o     ', '               '],
      ['[api]     [sql]', '     --o--     ', '               ']
    ],
    'project-homelab': [
      ['[::::: o .]', '[::::: . o]', '[::::: o o]'],
      ['[::::: . o]', '[::::: o .]', '[::::: o .]'],
      ['[::::: o o]', '[::::: . o]', '[::::: . o]']
    ]
  };

  function initIcons() {
    Object.entries(ICONS).forEach(([id, frames]) => {
      const icon = document.querySelector(`#${id} .project-icon`);
      if (!icon) return;
      const pre = document.createElement('pre');
      pre.className = 'project-icon ascii-icon';
      pre.setAttribute('aria-hidden', 'true');
      icon.replaceWith(pre);
      addTask(pre, 520, frame => { pre.textContent = frames[frame % frames.length].join('\n'); });
    });
  }

  /* ── dividers: scrolling ASCII wave ── */
  function initDividers() {
    const PATTERN = "_.~'^'~._.-=-.";
    document.querySelectorAll('.ascii-divider').forEach(el => {
      const reps = Math.ceil(600 / PATTERN.length) + 1;
      const tape = PATTERN.repeat(reps);
      addTask(el, 140, frame => {
        const at = frame % PATTERN.length;
        el.textContent = tape.slice(at, at + 600);
      });
    });
  }

  /* ── headings decode from random glyphs when first scrolled into view ── */
  function scramble(el) {
    if (reduced.matches) return;
    const GLYPHS = '!<>-_\\/[]{}=+*^?#';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push([walker.currentNode, walker.currentNode.nodeValue]);
    const total = nodes.reduce((n, [, text]) => n + text.length, 0);
    const start = performance.now();
    const DURATION = 800;

    (function step(now) {
      // A language switch replaces the text nodes; stop touching the old ones.
      if (!nodes.every(([node]) => el.contains(node))) return;
      const done = Math.floor(Math.max(0, now - start) / DURATION * total);
      let index = 0;
      for (const [node, text] of nodes) {
        node.nodeValue = Array.from(text, ch => {
          const settled = index++ < done || /[\s\u00ad]/.test(ch);
          return settled ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }).join('');
      }
      if (done < total) requestAnimationFrame(step);
    })(start);
  }

  function initScramble() {
    const seen = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        seen.unobserve(e.target);
        scramble(e.target);
      });
    }, { threshold: 0.6 });
    document.querySelectorAll('.hello, .section-label, .section h2')
      .forEach(el => seen.observe(el));
  }

  initBackground();
  initMap();
  initIcons();
  initDividers();
  initScramble();
  requestAnimationFrame(loop);
})();
