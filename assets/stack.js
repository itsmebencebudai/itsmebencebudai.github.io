/* Two text drawings: a pair of coding agents, and a small cluster that heals. */
(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pauseKey = document.querySelector('[data-pause]');
  const stopped = () => document.hidden || document.documentElement.classList.contains('theming') || (pauseKey && pauseKey.getAttribute('aria-pressed') === 'true');

  /* A grid of characters, each with an optional class. */
  function sheet(cols, rows) {
    const text = Array.from({ length: rows }, () => new Array(cols).fill(' '));
    const kind = Array.from({ length: rows }, () => new Array(cols).fill(''));
    const put = (r, c, string, cls = '') => {
      [...string].forEach((ch, i) => { if (text[r] && c + i >= 0 && c + i < cols) { text[r][c + i] = ch; kind[r][c + i] = cls; } });
    };
    const box = (r, c, w, h, cls) => {
      const edge = '+' + '-'.repeat(w - 2) + '+';
      put(r, c, edge, cls); put(r + h - 1, c, edge, cls);
      for (let i = 1; i < h - 1; i++) { put(r + i, c, '|', cls); put(r + i, c + w - 1, '|', cls); }
    };
    const show = el => {
      const out = document.createDocumentFragment();
      text.forEach((row, r) => {
        for (let c = 0, from = 0; c < cols; c++) {
          if (c + 1 < cols && kind[r][c + 1] === kind[r][c]) continue;
          const run = row.slice(from, c + 1).join('');
          if (kind[r][c]) { const s = document.createElement('span'); s.className = kind[r][c]; s.textContent = run; out.append(s); } else out.append(run);
          from = c + 1;
        }
        out.append('\n');
      });
      el.replaceChildren(out);
    };
    return { put, box, show };
  }

  function loop(el, interval, draw) {
    let visible = false;
    new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; }).observe(el);
    if (!reduced) setInterval(() => { if (visible && !stopped()) draw(); }, interval);
  }

  window.ascii = { sheet, loop, reduced };

  if (!document.getElementById('art-agents')) return;

  /* ── agents ── */
  const agents = document.getElementById('art-agents');
  const TASK = 'add a retry to the nightly backup';
  // [who, text, colour, frames it takes]
  const STEPS = [
    ['claude', 'reads the script', '', 12], ['claude', 'writes the retry', '', 16], ['claude', 'runs the tests', '', 12], ['claude', 'tests pass', 't-ok', 6],
    ['codex', 'reads the diff', '', 14], ['codex', 'no delay between tries', 't-warn', 14],
    ['claude', 'adds a delay', '', 14], ['claude', 'tests pass', 't-ok', 6],
    ['codex', 'reads it again', '', 12], ['codex', 'nothing left to say', 't-ok', 8]
  ];
  const WORK = STEPS.reduce((n, s) => n + s[3], 0), INTRO = TASK.length + 8;
  function drawAgents(frame) {
    const s = sheet(58, 15);
    s.put(0, 0, 'me>', 't-me'); s.put(0, 4, TASK.slice(0, frame) + (frame < TASK.length ? '_' : ''), 't-hi');
    const panes = { claude: { c: 0, r: 4 }, codex: { c: 30, r: 4 } };
    let left = frame - INTRO, active = '';
    for (const [who, text, cls, takes] of STEPS) {
      if (left < 0) break;
      const busy = left < takes, pane = panes[who];
      s.put(pane.r, pane.c + 2, busy ? '|/-\\'[left % 4] : '*', busy ? 't-me' : 't-dim');
      s.put(pane.r++, pane.c + 4, text, busy ? 't-hi' : cls || 't-dim');
      if (busy) active = who;
      left -= takes;
    }
    for (const who of ['claude', 'codex']) {
      s.box(2, panes[who].c, 28, 9, active === who ? 't-me' : 't-line');
      s.put(2, panes[who].c + 2, ` ${who} `, active === who ? 't-me' : 't-hi');
    }
    const asked = frame - INTRO - WORK;
    if (asked >= 0) {
      s.put(12, 0, 'me>', 't-me');
      s.put(12, 4, 'read the diff, then merge? [y/N] ' + (asked > 18 ? 'y' : asked % 8 < 4 ? '_' : ''), 't-hi');
    }
    if (asked > 26) s.put(14, 4, 'merged', 't-ok');
    s.show(agents);
  }
  let frame = INTRO + WORK + 30;
  drawAgents(frame);
  loop(agents, 110, () => { frame = (frame + 1) % (INTRO + WORK + 75); drawAgents(frame); });

  /* ── cluster ── */
  const net = document.getElementById('art-net');
  const SPOTS = [9, 28, 47];
  const name = () => 'web-' + Array.from({ length: 5 }, () => 'bcdfghjklmnpqrstvwxz2456789'[Math.floor(Math.random() * 27)]).join('');
  const pods = SPOTS.map(() => ({ name: name(), state: 'Running' }));
  const COLORS = { Running: 't-ok', Terminating: 't-me', Pending: 't-warn', Creating: 't-warn' };
  let packets = [], turn = 0, wait = 0, command = '';

  const walk = points => points.slice(1).flatMap(([r1, c1], i) => {
    const [r0, c0] = points[i], n = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
    return Array.from({ length: n }, (_, k) => [r0 + (r1 - r0) * (k + 1) / n, c0 + (c1 - c0) * (k + 1) / n]);
  });
  const ENTRY = [walk([[0, 13], [5, 13], [5, 28], [10, 28]]), walk([[0, 43], [5, 43], [5, 28], [10, 28]])];
  const toPod = c => walk([[10, 28], [11, 28], [11, c], [13, c]]);

  function drawNet() {
    const s = sheet(57, 20);
    s.box(6, 0, 57, 12, 't-line');
    ENTRY.forEach(path => path.forEach(([r, c], i) => {
      const next = path[i + 1] || path[i], flat = next[0] === r && next[1] !== c;
      if (r !== 6) s.put(r, c, flat ? '-' : '|', 't-line');
    }));
    s.put(5, 13, '+', 't-line'); s.put(5, 43, '+', 't-line'); s.put(5, 28, '+', 't-line');
    for (let c = SPOTS[0]; c <= SPOTS[2]; c++) s.put(11, c, '-', 't-line');
    SPOTS.forEach(c => { s.put(11, c, '+', 't-line'); s.put(12, c, '|', 't-line'); });
    packets.forEach(p => { const at = p.path[Math.floor(p.i)]; if (at) s.put(at[0], at[1], 'o', p.kind); });
    s.put(0, 7, '[ internet ]', 't-hi'); s.put(0, 38, '[ laptop ]', 't-hi');
    s.put(3, 8, '[ router ]', 't-hi'); s.put(3, 36, '[ tailscale ]', 't-hi');
    s.put(6, 3, ' kubernetes ', 't-hi');
    s.put(8, 22, '[ ingress ]', 't-hi'); s.put(10, 22, '[ service ]', 't-hi');
    pods.forEach((pod, i) => {
      const c = SPOTS[i] - 7, cls = COLORS[pod.state];
      s.box(13, c, 15, 4, cls);
      s.put(14, c + 2, pod.name, pod.state === 'Running' ? 't-hi' : cls); s.put(15, c + 2, pod.state, cls);
    });
    const ready = pods.filter(p => p.state === 'Running').length;
    s.put(19, 0, command ? '$ ' + command : '', 't-hi');
    s.put(19, 45, `ready ${ready}/3`, ready === 3 ? 't-ok' : 't-warn');
    s.show(net);
  }

  function moveNet() {
    if (--wait <= 0) {
      packets.push({ path: ENTRY[turn % 2], i: 0, kind: turn % 2 ? 't-ok' : 't-me', inside: false });
      turn++; wait = 9;
    }
    packets = packets.filter(p => {
      p.i += 1;
      if (p.i < p.path.length) return true;
      if (p.inside) return false;
      // The service only knows pods that are ready.
      const ready = SPOTS.filter((_, i) => pods[i].state === 'Running');
      if (!ready.length) return false;
      p.path = toPod(ready[Math.floor(Math.random() * ready.length)]); p.i = 0; p.inside = true;
      return true;
    });
    drawNet();
  }

  document.getElementById('kill-pod').addEventListener('click', () => {
    const running = pods.filter(p => p.state === 'Running');
    if (!running.length) return;
    const pod = running[Math.floor(Math.random() * running.length)];
    command = 'kubectl delete pod ' + pod.name;
    const set = (state, after) => setTimeout(() => { if (state === 'Pending') pod.name = name(); pod.state = state; drawNet(); }, after);
    pod.state = 'Terminating'; drawNet();
    set('Pending', 1300); set('Creating', 2100); set('Running', 3600);
  });
  drawNet();
  loop(net, 70, moveNet);
})();
