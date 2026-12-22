/* Project drawings. Three scenes for the case studies, four small screens of
   real apps with made-up data. Everything is text on the grid from stack.js. */
(() => {
  'use strict';
  const { sheet, loop } = window.ascii;
  const $ = id => document.getElementById(id);
  const run = (id, interval, still, draw) => {
    const el = $(id); let frame = still;
    if (!el) return;
    draw(el, frame);
    loop(el, interval, () => draw(el, ++frame));
  };

  /* clast: a failed build, then the command and its output drop into the clipboard */
  const BUILD = ['PS> dotnet build', 'Retry.cs(14): error CS1002: ; expected', 'Build FAILED.', '    1 Error(s)'];
  function clast(el, tick) {
    const f = tick % 120, s = sheet(48, 16);
    s.box(0, 0, 48, 8, 't-line'); s.put(0, 2, ' pwsh ', 't-hi'); s.put(0, 39, ' - o x ', 't-dim');
    const swept = f >= 42 ? Math.min(4, Math.floor((f - 42) / 3) + 1) : 0;
    BUILD.forEach((line, i) => {
      const text = i ? (f > 18 + i * 2 ? line : '') : line.slice(0, 4 + Math.max(0, f));
      if (i < swept) { s.put(1 + i, 1, '>' + ' '.repeat(45), 't-pick'); s.put(1 + i, 3, line, 't-pick'); }
      else { s.put(1 + i, 3, text, i === 1 ? 't-me' : i ? 't-warn' : 't-hi'); if (!i) s.put(1, 3, 'PS>', 't-me'); }
    });
    if (f > 28) { s.put(6, 3, 'PS>', 't-me'); s.put(6, 7, 'clast'.slice(0, Math.floor((f - 28) / 2)) + (f % 8 < 4 ? '_' : ''), 't-hi'); }
    if (f > 54 && f < 74) for (let c = 6; c < 44; c += 6) s.put(8 + (f + c) % 2, c, 'v', 't-me');
    const landed = Math.max(0, Math.min(4, Math.floor((f - 60) / 4)));
    s.box(10, 0, 48, 6, landed ? 't-ok' : 't-line');
    s.put(10, 2, landed === 4 ? ' clipboard: copied ' : ' clipboard ', landed ? 't-ok' : 't-dim');
    for (let i = 0; i < landed; i++) s.put(11 + i, 3, BUILD[i], 't-hi');
    s.show(el);
  }

  /* internal systems: a request walks down to the database and brings a row back */
  const LAYERS = [['IIS + ARR', 'reverse proxy'], ['OAuth', 'who is asking?'], ['ASP.NET Core', 'API + Razor Pages'], ['SQL Server', 'select, insert']];
  function systems(el, tick) {
    const s = sheet(48, 16), f = tick % 200, trip = f % 40, rows = Math.floor(f / 40);
    const down = trip < 20, at = down ? trip : 39 - trip; // 0-4 on the wire, then four cells a layer
    const layer = at < 4 ? -1 : Math.min(3, Math.floor((at - 4) / 4)), cls = down ? 't-me' : 't-ok';
    s.box(0, 0, 21, 16, layer < 0 ? cls : 't-line');
    s.put(0, 2, ' browser ', 't-hi'); s.put(1, 2, 'o o o', 't-dim'); s.put(2, 1, '-'.repeat(19), 't-line');
    s.put(3, 2, 'name      status', 't-dim');
    for (let i = 0; i < 5; i++) {
      const here = i < rows || (i === rows && trip > 37);
      s.put(5 + i * 2, 2, here ? '#'.repeat([7, 5, 8, 6, 7][i]) : '. . . .', here ? 't-hi' : 't-line');
      if (here) s.put(5 + i * 2, 12, ['ok', 'ok', 'waiting', 'ok', 'ok'][i], i === 2 ? 't-warn' : 't-ok');
    }
    s.put(1, 21, '-----', 't-line');
    LAYERS.forEach(([name, note], i) => {
      const r = i * 4, on = i === layer;
      s.box(r, 26, 22, 3 + (i === 3), on ? cls : 't-line');
      s.put(r, 28, ` ${name} `, 't-hi'); s.put(r + 1, 28, note, on ? cls : 't-dim');
      if (i < 3) s.put(r + 3, 36, '|', 't-line');
    });
    s.put(14, 28, '[' + '='.repeat(10 + rows) + ' '.repeat(5 - rows) + ']', 't-dim');
    if (at < 4) s.put(1, 21 + at, down ? '>' : '<', cls);
    else if (at % 4 === 3 && layer < 3) s.put(layer * 4 + 3, 36, 'o', cls);
    s.show(el);
  }

  /* homelab: the power goes, the house goes dark, services come back in order */
  const SERVICES = ['Pi-hole', 'IIS', 'Docker', 'Nextcloud'];
  function homelab(el, tick, f = tick % 190) {
    const s = sheet(48, 16);
    const dark = f >= 70 && f < 100, back = f < 70 ? 4 : Math.max(0, Math.floor((f - 104) / 14)), wall = dark ? 't-line' : 't-hi';
    [[1, 43], [0, 34], [3, 38], [2, 2], [0, 6]].forEach(([r, c], i) => s.put(r, c, (tick + i * 5) % 24 < 3 ? '+' : '.', 't-dim'));
    for (let i = 0; i < 5; i++) { s.put(i, 12 - i * 3, "_.'", wall); s.put(i, 15 + i * 3, "'._", wall); }
    for (let r = 5; r < 15; r++) { s.put(r, 1, '|', wall); s.put(r, 28, '|', wall); }
    s.put(15, 0, '='.repeat(48), 't-dim');
    s.box(4, 11, 8, 4, dark ? 't-line' : 't-warn');
    s.put(5, 12, dark ? '  ||  ' : '::||::', dark ? 't-line' : 't-warn'); s.put(6, 12, dark ? '  ||  ' : '::||::', dark ? 't-line' : 't-warn');
    s.box(9, 4, 13, 6, dark ? 't-line' : 't-hi'); s.put(9, 6, ' server ', dark ? 't-line' : 't-hi');
    for (let i = 0; i < 4; i++) {
      const on = !dark && i < back, busy = !dark && i === back;
      s.put(10 + i, 6, '[' + (on ? Array.from({ length: 5 }, (_, k) => (tick * 7 + i * 3 + k * 5) % 11 < 6 ? ':' : '.').join('') : '     ') + ']', on ? 't-dim' : 't-line');
      s.put(10 + i, 14, on ? 'o' : busy && tick % 4 < 2 ? 'o' : '.', on ? 't-ok' : busy ? 't-warn' : 't-line');
      s.put(6 + i * 2, 31, on ? '*' : busy ? '|/-\\'[tick % 4] : 'x', on ? 't-ok' : busy ? 't-warn' : 't-me');
      s.put(6 + i * 2, 33, SERVICES[i], on ? 't-hi' : 't-dim');
      s.put(6 + i * 2, 43, on ? 'up' : busy ? '...' : 'down', on ? 't-ok' : busy ? 't-warn' : 't-me');
    }
    s.box(12, 19, 8, 3, dark ? 't-line' : 't-hi'); s.put(13, 21, 'pi', dark ? 't-line' : 't-hi'); s.put(13, 24, !dark && back ? 'o' : '.', back && !dark ? 't-ok' : 't-line');
    if (f >= 64 && f < 71) ['   __/', '  /_ ', '   /', '  /'].forEach((l, i) => s.put(i, 34, l, 't-warn'));
    s.put(14, 31, f >= 64 && dark ? 'power cut' : back < 4 ? 'starting up' : 'all services up', dark ? 't-me' : back < 4 ? 't-warn' : 't-ok');
    s.show(el);
  }

  window.scenes = { clast, systems, homelab };
  if (!$('art-wake')) return;

  /* PowerWatch: watts over time */
  function power(el, tick) {
    const s = sheet(40, 13), at = n => 0.42 + 0.2 * Math.sin(n / 7) + 0.12 * Math.sin(n / 2.3) + (n % 47 < 6 ? 0.28 : 0);
    for (let c = 0; c < 34; c++) {
      const v = at(tick - 33 + c), h = Math.max(1, Math.round(v * 8));
      for (let k = 0; k < Math.min(8, h); k++) s.put(9 - k, 6 + c, k === h - 1 ? '=' : '#', k > 5 ? 't-me' : k > 3 ? 't-warn' : 't-ok');
    }
    [[2, '300'], [6, '150'], [9, '  0']].forEach(([r, l]) => s.put(r, 0, l + ' |', 't-dim'));
    for (const r of [3, 4, 5, 7, 8]) s.put(r, 4, '|', 't-line');
    const now = Math.round(at(tick) * 300), high = now > 225;
    s.put(0, 0, `${now} W`, high ? 't-me' : 't-hi'); s.put(0, 8, high ? 'alert: over the limit' : 'right now', high ? 't-me' : 't-dim');
    s.put(10, 4, '+' + '-'.repeat(35), 't-line');
    s.put(12, 0, `server ${Math.round(now * 0.7)} W   nas ${Math.round(now * 0.2)} W   pi ${Math.max(3, Math.round(now * 0.03))} W`, 't-dim');
    s.show(el);
  }

  /* NetMapper: a scan that finds devices one address at a time */
  const DEVICES = [[1, 0, 'laptop', 12], [1, 31, 'phone', 23], [5, 0, 'nas', 31], [5, 31, 'printer', 44], [9, 0, 'pi', 52], [9, 31, 'tv', 60]];
  function mapper(el, tick) {
    const s = sheet(40, 13), f = tick % 110, ip = Math.min(64, f);
    let found = 0;
    DEVICES.forEach(([r, c, name, host]) => {
      const seen = ip >= host, fresh = seen && f - host < 5, off = name === 'printer', cls = !seen ? 't-line' : fresh ? 't-me' : off ? 't-warn' : 't-ok';
      if (seen) {
        found++;
        const row = r + 1, from = c ? 24 : 9, to = c ? 31 : 16;
        for (let k = from; k < to; k++) s.put(row, k, off ? (k % 2 ? '-' : ' ') : '-', 't-line');
        s.put(row, c ? 24 : 15, row === 6 ? '-' : '+', 't-line');
        for (let k = Math.min(row, 6) + 1; k < Math.max(row, 6); k++) s.put(k, c ? 24 : 15, '|', 't-line');
        if (!off && f >= 64) s.put(row, from + (c ? 6 - (tick + host) % 7 : (tick + host) % 6), 'o', 't-ok');
      }
      s.box(r, c, 9, 3, cls); s.put(r + 1, c + 1, (seen ? name : '?').padStart(4).padEnd(7), seen ? 't-hi' : 't-line');
    });
    s.box(5, 15, 10, 3, 't-hi'); s.put(6, 17, 'router', 't-hi');
    s.put(12, 0, ip < 64 ? `scanning 10.0.0.${ip}` : 'scan finished', ip < 64 ? 't-me' : 't-ok');
    s.put(12, 24, `${found} devices`.padStart(16), 't-dim');
    s.show(el);
  }

  /* WakePortal: the button sends a magic packet, and the next machine wakes */
  const wake = $('art-wake'), wakeKey = $('wake');
  const machines = ['desktop', 'server', 'htpc'].map(name => ({ name, on: false }));
  let packet = -1, target = 0, snore = 0;
  function portal() {
    const s = sheet(40, 13);
    s.put(0, 14, '[ wake-up ]', packet >= 0 ? 't-me' : 't-hi');
    s.put(1, 19, '|', 't-line'); s.put(2, 6, '+' + '-'.repeat(12) + '+' + '-'.repeat(13) + '+', 't-line');
    machines.forEach((m, i) => {
      const c = i * 14, cls = m.on ? 't-ok' : 't-line';
      s.put(3, c + 6, '|', 't-line');
      s.box(4, c, 12, 5, cls); s.put(9, c + 4, '_||_', cls);
      if (m.on) { s.put(5, c + 2, '> hello', 't-ok'); s.put(6, c + 2, '########', 't-ok'); s.put(7, c + 2, '#####', 't-ok'); }
      else s.put(5 + (snore + i) % 3, c + 4 + (snore + i) % 3, 'z', 't-dim');
      s.put(11, c + 6 - Math.ceil(m.name.length / 2), m.name, 't-hi'); s.put(12, c + 3, m.on ? 'Online' : 'Offline', m.on ? 't-ok' : 't-dim');
    });
    if (packet >= 0) {
      const end = target * 14 + 6, road = [[1, 19]];
      for (let c = 19; c !== end; c += Math.sign(end - c)) road.push([2, c]);
      road.push([2, end], [3, end]);
      const p = road[Math.min(packet, road.length - 1)];
      s.put(p[0], p[1], 'o', 't-me');
      if (packet >= road.length) { machines[target].on = true; packet = -1; portal(); return; }
    }
    s.show(wake);
  }
  wakeKey.addEventListener('click', () => {
    if (packet >= 0) return;
    if (machines.every(m => m.on)) machines.forEach(m => { m.on = false; });
    target = machines.findIndex(m => !m.on);
    if (window.ascii.reduced) { machines[target].on = true; portal(); return; }
    packet = 0;
    const timer = setInterval(() => { if (packet < 0) { clearInterval(timer); return; } packet++; portal(); }, 45);
  });
  portal();
  loop(wake, 600, () => { snore++; if (packet < 0) portal(); });

  /* HomeGit: a history that keeps growing. Newest on top, like git log --graph. */
  const LOG = [
    ['*', 'show blame for a file'], ['|\\', ''], ['| *', 'clone from a URL'], ['| *', 'validate the path'], ['* |', 'faster status page'],
    ['|/', ''], ['*', 'list branches'], ['*', 'fix commit dates'], ['|\\', ''], ['| *', 'add login'], ['|/', ''], ['*', 'first page']
  ];
  function graph(el, tick) {
    const s = sheet(40, 13), n = LOG.length, step = Math.floor(tick / 9);
    s.put(0, 0, 'main', 't-pick'); s.put(0, 6, 'branches  commits  status  blame', 't-dim');
    for (let r = 0; r < 11; r++) {
      const i = (((r - step) % n) + n) % n, [lane, text] = LOG[i], fresh = r === 0 && tick % 9 < 6;
      [...lane].forEach((ch, c) => s.put(2 + r, c * 2, ch === ' ' ? '' : ch, ch === '*' ? (c ? 't-warn' : 't-me') : c ? 't-warn' : 't-dim'));
      if (text) {
        const id = ((r - step) * 48271 % 65536 + 65536) % 65536;
        s.put(2 + r, 7, id.toString(16).padStart(4, '0'), 't-warn'); s.put(2 + r, 13, text, fresh ? 't-ok' : 't-hi');
      }
    }
    s.show(el);
  }

  run('art-clast', 90, 100, clast);
  run('art-flow', 90, 130, systems);
  run('art-map', 110, 10, homelab);
  run('art-power', 160, 60, power);
  run('art-scan', 130, 90, mapper);
  run('art-git', 130, 8, graph);
})();
