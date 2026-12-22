/* Project pages: language, tabs, and one hands-on demo per page.
   The demos follow the real code; names, keys and numbers are made up. */
(() => {
  'use strict';
  const { sheet, loop, reduced } = window.ascii;
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  const each = (sel, fn) => document.querySelectorAll(sel).forEach(fn);

  /* ── language: English in the HTML, Hungarian beside it in data-hu ── */
  const texts = Array.from(document.querySelectorAll('[data-hu]'));
  texts.forEach(el => { el.dataset.en = el.innerHTML; });
  let lang = 'en', status = null;
  const speak = () => { if (status) $('say').textContent = status[lang === 'hu' ? 1 : 0]; };
  const say = (en, hu) => { status = [en, hu]; speak(); };
  function setLang(next) {
    lang = next === 'hu' ? 'hu' : 'en';
    root.lang = lang;
    localStorage.setItem('preferredLang', lang);
    texts.forEach(el => { el.innerHTML = el.dataset[lang]; });
    $('lang-toggle').textContent = lang === 'hu' ? 'EN' : 'HU';
    speak();
  }
  $('lang-toggle').addEventListener('click', () => setLang(lang === 'hu' ? 'en' : 'hu'));

  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea')) return;
    const tab = document.querySelectorAll('.tabs a')[Number(e.key) - 1];
    if (tab) tab.click();
  });

  /* ── helpers ── */
  // A framed panel. A line is [text, class] or a list of such pieces.
  function panel(id, title, lines, { rows = 16, cls = 't-line', cols = 48 } = {}) {
    const s = sheet(cols, rows);
    s.box(0, 0, cols, rows, cls); s.put(0, 2, ` ${title} `, 't-hi');
    lines.slice(-(rows - 2)).forEach((line, r) => {
      let c = 2;
      (Array.isArray(line[0]) ? line : [line]).forEach(([text, kind = '']) => { s.put(r + 1, c, text.slice(0, cols - 2 - c), kind); c += text.length; });
    });
    s.show($(id));
  }
  // Runs steps one after the other. A new call drops whatever was still waiting.
  let turn = 0;
  function play(steps, gap = 420) {
    const mine = ++turn;
    if (reduced) { steps.forEach(step => step()); return; }
    steps.forEach((step, i) => setTimeout(() => { if (mine === turn) step(); }, i * gap));
  }
  const on = (id, fn) => $(id).addEventListener('click', fn);
  const page = document.body.dataset.page;

  /* ── index: a listing with a live preview ── */
  function index() {
    const rows = Array.from(document.querySelectorAll('.listing a')), screen = $('preview');
    let at = 0, frame = 0, held = false;
    const still = { clast: 100, systems: 130, homelab: 10 };
    const draw = () => { const k = rows[at].dataset.scene; window.scenes[k](screen, frame + (reduced ? still[k] : 0)); };
    const pick = i => { if (i === at && frame) return; at = i; frame = 0; rows.forEach((r, n) => r.classList.toggle('on', n === i)); draw(); };
    rows.forEach((r, i) => ['mouseenter', 'focus'].forEach(type => r.addEventListener(type, () => { held = true; pick(i); })));
    document.querySelector('.listing').addEventListener('mouseleave', () => { held = false; });
    pick(0);
    loop(screen, 90, () => { frame++; if (!held && frame > 125) pick((at + 1) % rows.length); else draw(); });
    const key = document.querySelector('[data-pause]');
    key.addEventListener('click', () => key.setAttribute('aria-pressed', String(key.getAttribute('aria-pressed') !== 'true')));
  }

  /* ── clast ── */
  function clast() {
    const PROMPT = 'PS C:\\dev\\api> ';
    const OUTPUT = {
      'git status': [['On branch main'], ['Changes not staged for commit:'], ['  modified:   Retry.cs', 't-me']],
      'dotnet build': [['Retry.cs(14): error CS1002: ; expected', 't-me'], ['Build FAILED.', 't-warn'], ['    1 Error(s)', 't-warn']],
      'npm test': [['12 passing', 't-ok'], ['1 failing', 't-me'], ['  retry waits between tries', 't-dim']]
    };
    let log = [], last = null, clip = [];
    const block = () => [PROMPT + last, ...OUTPUT[last].map(l => l[0])];
    const draw = () => {
      panel('demo-a', 'pwsh', [...log, [[PROMPT, 't-me'], ['_', 't-hi']]]);
      panel('demo-b', 'your clipboard', clip.length ? clip.map((l, i) => [l, i ? '' : 't-hi']) : [['empty', 't-dim']], { cls: clip.length ? 't-ok' : 't-line' });
    };
    const typed = cmd => log.push([[PROMPT, 't-me'], [cmd, 't-hi']]);
    const NONE = () => { log.push(['No complete previous command yet.', 't-warn']); say('Run a normal command first. clast has nothing to copy yet.', 'Előbb futtass egy másik parancsot, a clastnak még nincs mit kimásolnia.'); };

    each('[data-run]', b => b.addEventListener('click', () => {
      last = b.dataset.run; typed(last); log.push(...OUTPUT[last]); draw();
      say('Now press clast.', 'Most kattints a clast gombra.');
    }));
    on('do-clast', async () => {
      typed('clast');
      if (!last) { NONE(); draw(); return; }
      const text = block();
      let real = true;
      try { await navigator.clipboard.writeText(text.join('\r\n')); } catch (_) { real = false; }
      clip = text;
      log.push(['Copied previous command + output to', 't-ok'], ['clipboard.', 't-ok']); draw();
      if (real) say('It really is on your clipboard now. Paste it somewhere.', 'Tényleg a vágólapodra került. Illeszd be valahová!');
      else say('Your browser blocked the clipboard, so this one is only a picture.', 'A böngésződ nem engedélyezte a vágólap használatát, ezért az eredmény csak itt látható.');
    });
    on('do-show', () => {
      typed('copylast-show');
      if (!last) NONE();
      else {
        log.push(['----- COPYLAST PREVIEW -----', 't-dim'], ...block().map(l => [l]), ['----------------------------', 't-dim']);
        say('A preview. The clipboard stays as it was.', 'Ez csak előnézet, a vágólap tartalma nem változott.');
      }
      draw();
    });
    draw();

    const RAW = [
      ['**********************'], ['PS C:\\dev\\api>'], ['PS>git status'], ['On branch main', '~[0m'], ['Changes not staged for commit:'],
      ['  modified:   Retry.cs', '~[31m', '~[m'], [''], ['PS C:\\dev\\api>'], ['PS>clast'], ['**********************']
    ];
    function cut(step) {
      each('[data-step]', b => b.setAttribute('aria-pressed', String(Number(b.dataset.step) === step)));
      if (step === 4) { panel('cut', 'result', [['PS C:\\dev\\api> git status', 't-hi'], ...RAW.slice(3, 6).map(l => [l[0]])], { rows: 12, cls: 't-ok' }); return; }
      panel('cut', 'pwsh-copylast-4242.log', RAW.map(([text, pre, post], i) => {
        const kind = step < 3 ? '' : i === 2 ? 't-pick' : i > 2 && i < 6 ? 't-hi' : i === 8 ? 't-warn' : 't-line';
        return step === 1 ? [[pre || '', 't-me'], [text], [post || '', 't-me']] : [[text, kind], [step === 3 && i === 2 ? '   <- starts here' : step === 3 && i === 8 ? '       <- ends here' : '', 't-dim']];
      }), { rows: 12 });
    }
    each('[data-step]', b => b.addEventListener('click', () => cut(Number(b.dataset.step))));
    cut(1);
  }

  /* ── internal systems ── */
  function systems() {
    const GATES = [['IIS + ARR', 'passes it on'], ['sign-in', 'who are you?'], ['role', 'are you allowed to?'], ['validation', 'does it make sense?'], ['SQL Server', 'saves the row']];
    const CASES = {
      ok: { stop: 5, code: '201 Created', body: ['{', '  "id": 128,', '  "name": "spare laptop"', '}'], en: 'Every check passed, so the row is saved.', hu: 'Minden ellenőrzésen átment, az adat bekerült az adatbázisba.' },
      token: { stop: 1, code: '401 Unauthorized', body: ['The token has expired.'], en: 'Stopped at sign-in. The application never saw it.', hu: 'Már a bejelentkezésnél elakadt, az alkalmazásig el sem jutott.' },
      role: { stop: 2, code: '403 Forbidden', body: ['This needs the editor role.'], en: 'Known user, wrong role.', hu: 'A felhasználó be van jelentkezve, de ehhez nincs jogosultsága.' },
      input: { stop: 3, code: '400 Bad Request', body: ['{', '  "name": "is required"', '}'], en: 'The answer says what is wrong, and the database stays clean.', hu: 'A válaszból kiderül, mi hiányzik, és hibás adat nem kerül az adatbázisba.' }
    };
    function draw(at, test, answered) {
      const s = sheet(48, 19);
      GATES.forEach(([name, note], i) => {
        const r = i * 4, failed = test && i === test.stop && at >= i, passed = at > i || (test && at === i && !failed && answered), here = at === i;
        const cls = failed ? 't-me' : passed ? 't-ok' : here ? 't-warn' : 't-line';
        s.box(r, 0, 48, 3, cls); s.put(r, 2, ` ${name} `, 't-hi'); s.put(r + 1, 3, note, passed || here || failed ? 't-hi' : 't-dim');
        s.put(r + 1, 40, failed ? 'stop' : passed ? 'ok' : here ? '...' : '', cls);
        if (i < 4) s.put(r + 3, 23, at > i ? 'v' : '|', at > i ? 't-ok' : 't-line');
      });
      s.show($('demo-a'));
      const sent = !test ? [['pick a request below', 't-dim']] : [['POST /api/items', 't-hi'], [`Authorization: Bearer ${test === CASES.token ? '(old)' : '***'}`, 't-dim'], [test === CASES.input ? '{ }' : '{ "name": "spare laptop" }']];
      panel('demo-b', 'client', [...sent, [''], ...(answered ? [[test.code, test === CASES.ok ? 't-ok' : 't-me'], ...test.body.map(l => [l])] : test ? [['waiting...', 't-dim']] : [])], { rows: 19 });
    }
    each('[data-case]', b => b.addEventListener('click', () => {
      const test = CASES[b.dataset.case], steps = [];
      for (let i = 0; i <= Math.min(4, test.stop); i++) steps.push(() => draw(i, test, false));
      steps.push(() => { draw(Math.min(test.stop, 4), test, true); say(test.en, test.hu); });
      play(steps, 330);
    }));
    draw(-1, null, false);
  }

  /* ── homelab ── */
  function homelab() {
    const NOTES = { 'Pi-hole': 'names resolve again', IIS: 'my web apps answer', Docker: 'containers start', Nextcloud: 'files are back' };
    let f = 10, tick = 0, goal = 10, log = [['everything is up', 't-ok']], seen = 4;
    const draw = () => { window.scenes.homelab($('demo-a'), tick, f); panel('demo-b', 'what happened', log); };
    function cut() {
      if (f >= 64 && f < 100) return;
      f = reduced ? 95 : 64; goal = 95; seen = 0;
      log.push([''], ['power cut', 't-me'], ['everything is down', 't-me']);
      say('Dark. Nothing answers until the power is back.', 'Áramszünet. Amíg nincs áram, semmi sem érhető el.');
      draw();
    }
    function restore() {
      if (goal !== 95) { say('The power is already on.', 'Jelenleg is van áram.'); return; }
      f = 100; goal = 162; log.push(['power is back', 't-ok']);
      say('Names first, then the apps that need them.', 'Először a DNS indul el, utána a rá épülő szolgáltatások.');
      if (reduced) { while (f < goal) advance(); f = goal = 10; }
      draw();
    }
    function advance() {
      if (f < goal) f++;
      const back = goal === 162 ? Math.max(0, Math.floor((f - 104) / 14)) : seen;
      while (seen < Math.min(4, back)) { const name = ['Pi-hole', 'IIS', 'Docker', 'Nextcloud'][seen++]; log.push([[name.padEnd(11), 't-hi'], [NOTES[name], 't-ok']]); }
      if (goal === 162 && f === goal) f = goal = 10;
    }
    on('do-cut', cut); on('do-restore', restore);
    loop($('demo-a'), 90, () => { tick++; advance(); draw(); });
    draw();

    const NAMES = { 'github.com': true, 'doubleclick.net': false, 'nas.home': true };
    let asked = [];
    const dns = () => panel('dns', 'pi-hole', asked.length ? asked : [['ask for a name', 't-dim']], { rows: 11 });
    each('[data-name]', b => b.addEventListener('click', () => {
      const name = b.dataset.name, fine = NAMES[name];
      asked.push([['? ', 't-dim'], [name, 't-hi']], fine ? ['  found, go ahead', 't-ok'] : ['  0.0.0.0  blocked, it serves ads', 't-me']);
      dns();
    }));
    dns();
  }

  setLang(localStorage.getItem('preferredLang'));
  ({ index, clast, systems, homelab })[page]();
})();
