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

  /* ── hero background: drifting character field, lights up near the cursor ── */
  function initField() {
    const canvas = document.getElementById('ascii-field');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const RAMP = ' ..::-=+*#';
    const CW = 14, CH = 18, RADIUS = 160;
    const mouse = { x: -1e4, y: -1e4 };
    let w = 0, h = 0;
    let base = '', hot = '';

    function readColors() {
      const style = getComputedStyle(document.documentElement);
      base = style.getPropertyValue('--accent').trim();
      hot = style.getPropertyValue('--green').trim();
    }

    function paint(frame) {
      const time = frame * 0.05;
      ctx.clearRect(0, 0, w, h);
      for (let y = 0; y < h; y += CH) {
        for (let x = 0; x < w; x += CW) {
          const c = x / CW, r = y / CH;
          const v = Math.sin(c * 0.13 + time) +
                    Math.sin(r * 0.21 - time * 0.8) +
                    Math.sin((c + r) * 0.09 + time * 0.5);
          const near = Math.max(0, 1 - Math.hypot(x - mouse.x, y - mouse.y) / RADIUS);
          const level = Math.max(0, (v - 0.4) / 2.6) + near * 0.8;
          if (level <= 0.06) continue;
          const ch = RAMP[Math.min(RAMP.length - 1, Math.floor(level * RAMP.length))];
          if (ch === ' ') continue;
          ctx.fillStyle = near > 0.15 ? hot : base;
          ctx.globalAlpha = near > 0.15 ? 0.2 + near * 0.6 : 0.1 + level * 0.25;
          ctx.fillText(ch, x, y);
        }
      }
    }

    const task = addTask(canvas, 60, () => {});

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = '13px Consolas, Menlo, monospace';
      ctx.textBaseline = 'top';
      paint(task.frame);
    }

    task.draw = paint;
    readColors();
    resize();
    window.addEventListener('resize', resize);

    const retheme = () => { readColors(); paint(task.frame); };
    new MutationObserver(retheme).observe(document.documentElement, { attributeFilter: ['data-theme'] });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', retheme);

    const hero = canvas.parentElement;
    hero.addEventListener('pointermove', e => {
      const box = canvas.getBoundingClientRect();
      mouse.x = e.clientX - box.left;
      mouse.y = e.clientY - box.top;
    });
    hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });
  }

  /* ── hero terminal: homelab topology with packets travelling the links ── */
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

  initField();
  initMap();
  initIcons();
  initDividers();
  initScramble();
  requestAnimationFrame(loop);
})();
