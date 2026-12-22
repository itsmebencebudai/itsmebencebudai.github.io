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
    'nav.work': 'munkák', 'nav.agents': 'ágensek', 'nav.network': 'hálózat', 'nav.education': 'tanulmányok', 'nav.about': 'rólam', 'nav.contact': 'kapcsolat',
    lede: 'Backendeket írok, aztán üzemeltetem is őket.',
    sub: 'Budapesti szoftverfejlesztő vagyok. A munkanyelvem a C#, a türelmetlenségemé a PowerShell, és van egy homelabom arra, amit inkább otthon rontanék el.',
    'cta.work': 'Munkáim', 'bg.pause': 'Háttér megállítása', 'bg.play': 'Háttér indítása',
    'work.title': 'Válogatott munkák',
    'clast.copy': 'Az utolsó parancsot másolja ki azzal a kimenettel együtt, amit tényleg láttál. Görgetés és kijelölés nélkül.',
    'clast.open': 'Hogyan olvassa a transcriptet →',
    'work.all': 'Összes projekt',
    'systems.title': 'Belső rendszerek',
    'systems.copy': 'API-k és admin felületek, a bejelentkezéstől az adatbázisig. A kód privát, a felépítése nem.',
    'systems.open': 'Hogyan áll össze →',
    'homelab.title': 'A homelab',
    'homelab.copy': 'Itt valódiak a hibák, de csak nekem fájnak. A legjobb teszt egy áramszünet.',
    'homelab.open': 'Mi fut rajta →',
    'apps.title': 'Kis alkalmazások, amelyeket otthonra írtam', 'apps.note': 'A valódi alkalmazások alapján, szövegből rajzolva. Az adatok kitaláltak.',
    'app.power': 'Gyűjti a fogyasztási adatokat, és szól, ha egy gép túl sokat fogyaszt.', 'app.scan': 'Végigpásztázza a hálózatot, és lerajzolja, amit talál.',
    'app.wake': 'Hálózaton keresztül kapcsol be gépeket.', 'app.wake.do': 'Ébressz fel egyet', 'app.git': 'Git-repók böngészése és kezelése a böngészőben.',
    'e.title': 'Tanulmányok',
    'e.uni.t': 'Óbudai Egyetem', 'e.uni': 'Neumann János Informatikai Kar. Üzemmérnök-informatikus BProf, folyamatban.',
    'e.okj.t': 'BMSZC Bolyai János Technikum és Kollégium', 'e.okj': 'Szoftverfejlesztő és -tesztelő végzettség (OKJ).',
    'e.sec.t': 'BMSZC Bolyai János Technikum és Kollégium', 'e.sec': 'Szakközépiskola, irodai informatikus végzettség.',
    'cv.title': 'Önéletrajz PDF-ben', 'cv.open': 'Megnyitás', 'cv.save': 'Letöltés',
    'about.title': 'Két ág, eddig merge conflict nélkül',
    'g.main.t': 'HUN-REN, IT és szoftverfejlesztés', 'g.main': 'Webalkalmazások és API-k az első tábláktól a szerverig, amin futnak.',
    'g.side.t': 'Este, saját szakállra', 'g.side': 'Helyi AI modellek, és MCP szerverek, amelyekkel egy ágens biztonságosan érhet valódi rendszerekhez.',
    'ag.title': 'A Claude és a Codex gépel. Én döntök.',
    'ag.copy': 'Mindkettőt kódoló ágensként használom. MCP-szervereken keresztül biztonságosan elérik a valódi rendszereket, így utána tudnak nézni a dolgoknak, és nem kell találgatniuk.',
    'net.title': 'Azt is én rakom össze, amin fut',
    'net.copy': 'Kubernetes és a körülötte lévő hálózat: útválasztás, DNS, távoli elérés. Ezt itt nyugodtan elronthatod.',
    'net.kill': 'Egy pod törlése', 's.with': 'Társaim',
    's.write': 'Írom', 's.store': 'Tárolom', 's.run': 'Futtatom', 's.ship': 'Kiadom',
    'c.title': 'A munkám ott van, ahol olvasható',
    'c.live': 'Legutóbb:', 'c.source': 'Az oldal forráskódja', 'c.log': 'Változásnapló'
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
      help: 'work  agents  network  education  cv  about  contact   ugrás oda\ntheme   hullám indítása\nlang    in English\nrain    időjárás-változás\npause   háttér megállítása\ngithub  a profilom',
      hello: 'Írd be: help, vagy ugrálj az 1–6 gombokkal.', unknown: c => `${c}: nincs ilyen. Próbáld: help`,
      wind: on => (on ? 'Jön a vihar.' : 'Már csak szemerkél.'), pause: p => (p ? 'Megállítva.' : 'Fut.'), sudo: 'Szép próbálkozás.', going: c => `cd ~/${c}`,
      push: 'push ide:', create: 'létrehozva:', release: 'kiadva:', other: 'aktivitás itt:', offline: 'A GitHub most nem válaszol.'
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
