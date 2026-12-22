/* Home page: language, status bar, command line, GitHub activity. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  const { switchTheme } = window.site;
  const GITHUB = 'https://github.com/itsmebencebudai';

  /* ── language: English lives in the HTML, Hungarian here ── */
  const HU = {
    skip: 'Ugrás a tartalomhoz',
    'nav.work': 'projektek', 'nav.agents': 'AI', 'nav.network': 'hálózat', 'nav.education': 'tanulmányok', 'nav.about': 'rólam', 'nav.contact': 'kapcsolat',
    lede: 'Backendet fejlesztek, és üzemeltetem is.',
    sub: 'Budapesti szoftverfejlesztő vagyok. Főleg C#-ban dolgozom, az ismétlődő feladatokat PowerShell-lel automatizálom, kísérletezni pedig ott a homelabom.',
    'cta.work': 'Projektjeim', 'bg.pause': 'Háttér megállítása', 'bg.play': 'Háttér indítása',
    'work.title': 'Kiemelt projektek',
    'clast.copy': 'Egy paranccsal vágólapra másolja az előző parancsot és a teljes kimenetét. Nem kell visszagörgetni, sem kijelölni.',
    'clast.open': 'Így működik →',
    'work.all': 'Összes projekt',
    'systems.title': 'Belső rendszerek',
    'systems.copy': 'API-k és adminfelületek a bejelentkezéstől az adatbázisig. A forráskód nem nyilvános, de a felépítést megmutatom.',
    'systems.open': 'Így épül fel →',
    'homelab.title': 'Homelab',
    'homelab.copy': 'Itt nyugodtan elronthatok bármit, mert csak én látom a kárát. Az igazi próba egy áramszünet.',
    'homelab.open': 'Mi fut rajta →',
    'apps.title': 'Kisebb alkalmazások az otthoni hálózatomra', 'apps.note': 'A valódi alkalmazásaim ASCII-változatai, kitalált adatokkal.',
    'app.power': 'Méri a gépek fogyasztását, és riaszt, ha valamelyik túl sokat fogyaszt.', 'app.scan': 'Feltérképezi a hálózatot, és kirajzolja a talált eszközöket.',
    'app.wake': 'Hálózaton keresztül bekapcsolja a gépeket.', 'app.wake.do': 'Gép bekapcsolása', 'app.git': 'Git-repók kezelése böngészőből.',
    'e.title': 'Tanulmányok',
    'e.uni.t': 'Óbudai Egyetem', 'e.uni': 'Neumann János Informatikai Kar, üzemmérnök-informatikus alapképzés (BProf), folyamatban.',
    'e.okj.t': 'BMSZC Bolyai János Technikum és Kollégium', 'e.okj': 'Szoftverfejlesztő és -tesztelő szakképesítés (OKJ).',
    'e.sec.t': 'BMSZC Bolyai János Technikum és Kollégium', 'e.sec': 'Irodai informatikus szakképesítés.',
    'cv.title': 'Önéletrajzom PDF-ben', 'cv.open': 'Megnyitás', 'cv.save': 'Letöltés',
    'about.title': 'Két branch, eddig egyetlen merge conflict nélkül',
    'g.main.t': 'HUN-REN, informatika és szoftverfejlesztés', 'g.main': 'Webalkalmazások és API-k fejlesztése az adatbázistól az éles szerverig.',
    'g.side.t': 'Szabadidőmben', 'g.side': 'Helyi AI-modelleket futtatok, és MCP-szervereket fejlesztek, hogy az AI biztonságosan dolgozhasson valódi rendszerekkel.',
    'ag.title': 'A Claude és a Codex írja, én döntök',
    'ag.copy': 'Mindkettőt használom fejlesztéshez. MCP-szervereken keresztül biztonságosan hozzáférnek a valódi rendszerekhez, így nem találgatnak, hanem utánanéznek.',
    'net.title': 'Az infrastruktúrát is én építem',
    'net.copy': 'Kubernetes és a hozzá tartozó hálózat: routing, DNS, távoli elérés. Próbáld ki, mi történik, ha leáll egy pod.',
    'net.kill': 'Pod törlése', 's.with': 'AI-eszközök',
    's.write': 'Fejlesztés', 's.store': 'Adatbázis', 's.run': 'Üzemeltetés', 's.ship': 'Kiadás',
    'c.title': 'A kódjaimat a GitHubon találod',
    'c.live': 'Legutóbbi aktivitás:', 'c.source': 'Az oldal forráskódja', 'c.log': 'Változásnapló'
  };
  const nodes = Array.from(document.querySelectorAll('[data-i18n]'));
  const EN = Object.fromEntries(nodes.map(el => [el.dataset.i18n, el.innerHTML]));
  const SAY = {
    en: {
      help: 'work  agents  network  education  cv  about  contact   go there\ntheme   send the wave\nlang    magyarul\nrain    change the weather\npause   stop the background\ngithub  open my profile',
      hello: 'Type help, or press 1 to 6 to jump around.', unknown: c => `${c}: not found. Try help.`,
      wind: on => (on ? 'Storm rolling in.' : 'Just a drizzle.'), pause: p => (p ? 'Paused.' : 'Running.'), sudo: 'Nice try.', going: c => `cd ~/${c}`,
      push: 'pushed to', create: 'created', release: 'released', other: 'was active in', offline: 'GitHub is not answering right now.'
    },
    hu: {
      help: 'work  agents  network  education  cv  about  contact   ugrás a részhez\ntheme   témaváltás\nlang    in English\nrain    vihar be/ki\npause   háttér megállítása\ngithub  GitHub-profilom',
      hello: 'Írd be, hogy help, vagy használd az 1–6 billentyűket.', unknown: c => `${c}: ismeretlen parancs. Segítség: help`,
      wind: on => (on ? 'Kitört a vihar.' : 'Elcsendesedett, csak szemerkél.'), pause: p => (p ? 'Háttér megállítva.' : 'Háttér elindítva.'), sudo: 'Szép próbálkozás.', going: c => `cd ~/${c}`,
      push: 'push,', create: 'új repó vagy branch,', release: 'új kiadás,', other: 'aktivitás,', offline: 'A GitHub most nem érhető el.'
    }
  };
  let lang = 'en';
  const say = () => SAY[lang];

  function setLang(next) {
    lang = next === 'hu' ? 'hu' : 'en';
    root.lang = lang;
    localStorage.setItem('preferredLang', lang);
    nodes.forEach(el => { el.innerHTML = (lang === 'hu' && HU[el.dataset.i18n]) || EN[el.dataset.i18n]; });
    document.title = lang === 'hu' ? 'Budai Bence, szoftverfejlesztő' : 'Budai Bence, software developer';
    $('lang-toggle').textContent = lang === 'hu' ? 'EN' : 'HU';
    $('out').textContent = say().hello;
    showActivity();
  }

  /* ── status bar ── */
  const tabs = Array.from(document.querySelectorAll('.tabs a'));
  const spy = new IntersectionObserver(entries => entries.forEach(e => {
    const tab = tabs.find(t => t.hash === '#' + e.target.id);
    if (!tab) return;
    tab.classList.toggle('active', e.isIntersecting);
    if (e.isIntersecting) tab.setAttribute('aria-current', 'true'); else tab.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' });
  document.querySelectorAll('main section[id]').forEach(s => spy.observe(s));

  const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Budapest', hour: '2-digit', minute: '2-digit' });
  const tickClock = () => { $('clock').textContent = 'Budapest ' + time.format(new Date()); };
  tickClock();
  setInterval(tickClock, 10000);

  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); scrollTo(0, 0); $('cmd').focus({ preventScroll: true }); }
      return;
    }
    if (e.target.closest('input, textarea, select')) return;
    const tab = tabs[Number(e.key) - 1];
    if (tab) tab.click();
  });

  /* ── command line ── */
  const history = [];
  let at = 0;
  function runCommand(raw) {
    const cmd = raw.trim().toLowerCase().replace(/^cd\s+~?\/?/, '');
    const go = { work: 'work', agents: 'agents', network: 'network', education: 'education', cv: 'cv', about: 'about', contact: 'contact' };
    if (!cmd) return '';
    if (cmd in go) { $(go[cmd]).scrollIntoView(); return say().going(cmd); }
    if (cmd === 'help' || cmd === 'ls' || cmd === '?') return say().help;
    if (cmd === 'theme') { switchTheme(); return '~~~'; }
    if (cmd === 'lang') { setLang(lang === 'hu' ? 'en' : 'hu'); return say().hello; }
    if (cmd === 'rain') return say().wind(window.scene.storm());
    if (cmd === 'pause' || cmd === 'play') return say().pause(window.scene.toggle());
    if (cmd === 'github') { window.open(GITHUB, '_blank', 'noopener'); return GITHUB; }
    if (cmd === 'whoami') return 'Budai Bence';
    if (cmd === 'clear') return '';
    if (cmd.startsWith('sudo')) return say().sudo;
    return say().unknown(raw.trim().slice(0, 30));
  }
  $('prompt').addEventListener('submit', e => {
    e.preventDefault();
    const input = $('cmd');
    if (input.value.trim()) history.push(input.value);
    at = history.length;
    $('out').textContent = runCommand(input.value);
    input.value = '';
  });
  $('cmd').addEventListener('keydown', e => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    at = Math.max(0, Math.min(history.length, at + (e.key === 'ArrowUp' ? -1 : 1)));
    e.target.value = history[at] || '';
  });

  /* ── latest public GitHub event, cached for five minutes ── */
  const KEY = 'githubLatest';
  let latest = null;
  function showActivity() {
    const el = $('gh-latest');
    if (latest === null) return;
    if (!latest.repo) { el.textContent = say().offline; return; }
    const verb = { PushEvent: 'push', CreateEvent: 'create', ReleaseEvent: 'release' }[latest.type] || 'other';
    const minutes = Math.round((new Date(latest.at) - Date.now()) / 60000);
    const [n, unit] = minutes > -60 ? [minutes, 'minute'] : minutes > -1440 ? [Math.round(minutes / 60), 'hour'] : [Math.round(minutes / 1440), 'day'];
    const repo = document.createElement('b');
    repo.textContent = latest.repo.replace('itsmebencebudai/', '');
    el.replaceChildren(say()[verb] + ' ', repo, ', ' + new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(n, unit));
  }
  async function loadActivity() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) { /* unreadable cache: fetch again */ }
    if (!saved || Date.now() - saved.fetched > 300000) {
      try {
        const res = await fetch('https://api.github.com/users/itsmebencebudai/events/public?per_page=1');
        if (!res.ok) throw new Error(res.status);
        const [e] = await res.json();
        saved = { fetched: Date.now(), type: e && e.type, repo: e && e.repo.name, at: e && e.created_at };
        localStorage.setItem(KEY, JSON.stringify(saved));
      } catch (_) { saved = saved || {}; }
    }
    latest = saved;
    showActivity();
  }

  $('lang-toggle').addEventListener('click', () => setLang(lang === 'hu' ? 'en' : 'hu'));
  setLang(localStorage.getItem('preferredLang'));
  loadActivity();
})();
