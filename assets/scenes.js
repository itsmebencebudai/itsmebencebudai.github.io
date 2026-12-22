/* A desk at night (or in the morning, in the light theme), ray-marched on the
   GPU at one pixel per character. The monitors are filled in with real text. */
(() => {
  'use strict';

  const FRAG = `
precision highp float;
uniform vec2 uCell, uCenter;
uniform vec3 uEye;
uniform float uUnit, uTime, uDay, uRain, uType;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float ball(vec3 p, vec3 r) { float k = length(p / r); return k * (k - 1.0) / length(p / (r * r)); }
float stick(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r; }
float blend(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }
vec2 near(vec2 a, vec2 b) { return a.x < b.x ? a : b; }

// 1 desk, 2 monitor, 3 person, 4 chair, 5 lamp, 6 bulb, 7 headphone light, 8 mug,
// 9 headphones and mouse, 10 leaves, 11 pot, 12-14 books, 15 Raspberry Pi, 16 its light
vec2 map(vec3 p) {
  vec2 d = vec2(box(p - vec3(0.2, -1.12, -1.0), vec3(4.4, 0.07, 1.3), 0.02), 1.0);
  d = near(d, vec2(box(p - vec3(-0.3, 0.45, 0.08), vec3(1.83, 1.08, 0.07), 0.04), 2.0));
  d = near(d, vec2(box(p - vec3(2.25, 0.45, 0.08), vec3(0.66, 1.08, 0.07), 0.04), 2.0));
  d = near(d, vec2(box(p - vec3(-0.3, -0.85, 0.2), vec3(0.22, 0.3, 0.05), 0.02), 2.0));
  d = near(d, vec2(box(p - vec3(2.25, -0.85, 0.2), vec3(0.16, 0.3, 0.05), 0.02), 2.0));

  vec3 h = p - vec3(0.35 + sin(uTime * 0.7) * 0.025, 0.24 + sin(uTime * 1.6) * 0.012, -2.2);
  float head = ball(h, vec3(0.36, 0.42, 0.39));
  vec3 b = p - vec3(0.35, 0.0, -2.2);
  float body = ball(b - vec3(0.0, -0.6, 0.0), vec3(1.0, 0.4, 0.42));
  body = blend(body, ball(b - vec3(0.0, -1.35, 0.0), vec3(0.74, 1.0, 0.42)), 0.3);
  body = blend(body, ball(b - vec3(0.0, -0.2, -0.1), vec3(0.46, 0.27, 0.36)), 0.3);
  float tap = uType * 0.05;
  body = blend(body, stick(b, vec3(-0.84, -0.75, 0.0), vec3(-1.02, -0.98 + tap, 1.0), 0.17), 0.15);
  body = blend(body, stick(b, vec3(0.84, -0.75, 0.0), vec3(1.02, -0.98 - tap, 1.0), 0.17), 0.15);
  d = near(d, vec2(blend(head, body, 0.12), 3.0));
  float band = max(length(vec2(length(h.xy * vec2(1.0, 0.86)) - 0.4, h.z)) - 0.055, -h.y);
  float cups = ball(vec3(abs(h.x) - 0.4, h.y + 0.02, h.z), vec3(0.12, 0.21, 0.19));
  d = near(d, vec2(min(band, cups), 9.0));
  d = near(d, vec2(ball(vec3(abs(h.x) - 0.49, h.y + 0.02, h.z + 0.06), vec3(0.05, 0.13, 0.12)), 7.0));
  d = near(d, vec2(box(p - vec3(0.35, -1.6, -2.85), vec3(0.66, 0.95, 0.07), 0.07), 4.0));

  // coffee
  vec3 c = p - vec3(-1.4, -0.83, -1.6);
  float mug = max(length(c.xz) - 0.2, abs(c.y) - 0.23);
  mug = max(mug, -max(length(c.xz) - 0.155, 0.15 - c.y));
  mug = min(mug, length(vec2(length(c.xy + vec2(0.23, 0.0)) - 0.12, c.z)) - 0.035);
  d = near(d, vec2(mug, 8.0));

  // lamp
  vec3 l = p - vec3(-2.75, -1.05, -0.6);
  float lamp = max(length(l.xz) - 0.27, abs(l.y - 0.03) - 0.035);
  lamp = min(lamp, stick(l, vec3(0.0, 0.05, 0.0), vec3(-0.28, 0.95, 0.0), 0.04));
  lamp = min(lamp, stick(l, vec3(-0.28, 0.95, 0.0), vec3(0.2, 1.62, 0.0), 0.04));
  vec3 shade = l - vec3(0.26, 1.5, 0.0);
  lamp = min(lamp, max((length(shade.xz) - 0.2 + shade.y * 0.75) * 0.8, abs(shade.y) - 0.17));
  d = near(d, vec2(lamp, 5.0));
  d = near(d, vec2(length(shade + vec3(0.0, 0.17, 0.0)) - 0.12, 6.0));

  // books
  vec3 k = p - vec3(-2.25, -0.98, -1.25);
  d = near(d, vec2(box(k, vec3(0.42, 0.07, 0.28), 0.015), 12.0));
  d = near(d, vec2(box(k - vec3(0.04, 0.14, 0.0), vec3(0.36, 0.07, 0.26), 0.015), 13.0));
  d = near(d, vec2(box(k - vec3(-0.03, 0.27, 0.0), vec3(0.33, 0.06, 0.24), 0.015), 14.0));

  // plant
  vec3 g = p - vec3(2.28, -0.9, -1.1);
  d = near(d, vec2(max(length(g.xz) - 0.17 - g.y * 0.25, abs(g.y) - 0.16), 11.0));
  if (dot(g, g) < 1.5) {
    float leaf = 9.0;
    for (int i = 0; i < 5; i++) {
      float a = float(i) - 2.0, sway = sin(uTime * 0.8 + a) * 0.015;
      leaf = min(leaf, stick(g, vec3(a * 0.03, 0.15, 0.0), vec3(a * 0.17 + sway, 0.62 - a * a * 0.07, 0.05 * a), 0.05));
    }
    d = near(d, vec2(leaf, 10.0));
  }

  // mouse, Raspberry Pi and its light
  d = near(d, vec2(ball(p - vec3(1.72, -1.03, -1.75), vec3(0.13, 0.1, 0.2)), 9.0));
  vec3 u = p - vec3(1.72, -0.96, -0.9);
  d = near(d, vec2(box(u, vec3(0.24, 0.09, 0.18), 0.02), 15.0));
  d = near(d, vec2(length(u - vec3(0.14, 0.0, -0.18)) - 0.045, 16.0));
  return d;
}

vec3 normal(vec3 p) {
  vec2 e = vec2(0.004, -0.004);
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}

float neon(vec2 p) {
  p -= vec2(-0.3, 2.62);
  float d = min(seg(p, vec2(-0.62, 0.42), vec2(-1.12, 0.0)), seg(p, vec2(-1.12, 0.0), vec2(-0.62, -0.42)));
  d = min(d, min(seg(p, vec2(0.62, 0.42), vec2(1.12, 0.0)), seg(p, vec2(1.12, 0.0), vec2(0.62, -0.42))));
  return min(d, seg(p, vec2(-0.2, -0.5), vec2(0.2, 0.5)));
}

vec3 city(vec3 ro, vec3 rd, out float wet) {
  vec2 q = (ro + rd * (34.0 - ro.z) / rd.z).xy;
  float up = clamp(q.y / 16.0, 0.0, 1.0);
  vec3 col = mix(mix(vec3(0.2, 0.09, 0.15), vec3(0.018, 0.03, 0.065), sqrt(up)), mix(vec3(1.05, 0.97, 0.9), vec3(1.05), up), uDay);
  float moon = length(q - vec2(9.6, 11.6));
  col = mix(col, mix(vec3(0.95, 0.93, 0.82) * (0.8 + 0.2 * hash(floor(q * 1.6))), vec3(0.98, 0.62, 0.2), uDay), smoothstep(1.75, 1.6, moon));
  col += vec3(0.16, 0.17, 0.2) * exp(-moon * 0.55) * (1.0 - uDay);
  for (int i = 0; i < 2; i++) {
    float k = float(i), w = mix(2.5, 3.4, k), id = floor(q.x / w + k * 0.37);
    float tall = mix(4.6, 0.8, k) + hash(vec2(id, 7.0 + k)) * mix(5.0, 4.4, k);
    if (q.y < tall) {
      col = mix(mix(vec3(0.055, 0.06, 0.1), vec3(0.025, 0.028, 0.05), k), mix(vec3(0.84, 0.86, 0.9), vec3(0.7, 0.73, 0.79), k), uDay);
      vec2 g = q / vec2(0.62, 0.95), f = fract(g);
      float r = hash(floor(g) + k * 31.0 + floor(uTime * 0.05 + hash(floor(g)) * 9.0));
      float lit = step(0.68, r) * step(0.2, f.x) * step(0.3, f.y) * step(q.y, tall - 0.5);
      vec3 lamp = r > 0.95 ? vec3(0.35, 0.75, 0.9) : r > 0.9 ? vec3(1.0, 0.3, 0.24) : vec3(1.0, 0.72, 0.32);
      col = mix(col, mix(lamp * mix(0.45, 0.85, k), vec3(0.5, 0.56, 0.66), uDay), lit);
    }
  }
  float lane = floor(q.x * 2.6), fall = fract(q.y * 0.09 + uTime * (0.9 + hash(vec2(lane, 1.0)) * 0.7) + hash(vec2(lane, 3.0)));
  wet = step(1.0 - uRain, hash(vec2(lane, floor(uTime * 0.7 + hash(vec2(lane, 5.0)))))) * step(fall, 0.16);
  col = mix(col, mix(vec3(0.42, 0.55, 0.72), vec3(0.45, 0.55, 0.68), uDay), wet * 0.75);
  return col;
}

// Two ribbons of steam that widen and fade as they rise.
float steam(vec2 p) {
  p -= vec2(-1.7 + uEye.x * -0.2, -0.78);
  if (p.y < 0.0 || p.y > 0.85) return 0.0;
  float bend = sin(p.y * 7.0 - uTime * 1.8) * 0.09 * (0.3 + p.y);
  float s = smoothstep(0.075, 0.02, min(abs(p.x - 0.09 - bend), abs(p.x + 0.09 - bend * 0.8)));
  return s * (1.0 - p.y / 0.85) * (0.75 + 0.25 * sin(p.y * 15.0 - uTime * 4.0));
}

vec4 scene(vec2 px) {
  vec2 p = vec2(px.x - uCenter.x, uCenter.y - px.y) / uUnit;
  vec3 ro = uEye, rd = normalize(vec3(p, 0.0) - ro), col;
  float t = 4.8, id = 0.0, kind = 1.0;
  float wall = (4.0 - ro.z) / rd.z;
  for (int i = 0; i < 72; i++) {
    vec2 m = map(ro + rd * t);
    if (m.x < 0.003) { id = m.y; break; }
    t += m.x * 0.92;
    if (t > 11.5) break;
  }
  vec3 screen = mix(vec3(0.42, 0.72, 0.95), vec3(0.35), uDay), red = vec3(1.0, 0.22, 0.17);

  if (id < 0.5) {
    vec3 w = ro + rd * wall;
    vec2 a = abs(w.xy - vec2(0.3, 2.35));
    float pane = abs(mod(w.x - 0.3 + 1.7, 3.4) - 1.7);
    bool glass = a.x < 5.1 && a.y < 3.4;
    if (glass && pane > 0.07) {
      float wet; col = city(ro, rd, wet);
      if (wet > 0.5) kind = 0.6;
    } else {
      float glow = exp(-length(max(abs(w.xy - vec2(0.3, 0.4)) - vec2(3.4, 1.2), 0.0)) * 0.9);
      col = mix(vec3(0.02, 0.022, 0.03) + screen * glow * (glass ? 0.3 : 0.12), glass ? vec3(0.45, 0.47, 0.5) : vec3(0.93), uDay);
    }
    float n = neon(p + (uEye.xy - vec2(0.0, 0.9)) * 0.06);
    float on = 0.93 + 0.07 * sin(uTime * 9.0) * step(0.8, sin(uTime * 0.6));
    col = mix(col, red * mix(1.0, 0.85, uDay), smoothstep(0.1, 0.05, n) * on);
    if (n < 0.08) kind = 1.0;
    col += red * exp(-n * 4.5) * 0.3 * on * (1.0 - uDay);
    return vec4(col, kind);
  }

  vec3 q = ro + rd * t, n = normal(q);
  if (id == 2.0 && n.z < -0.9) {
    vec2 a = (q.xy - vec2(-2.05, -0.55)) / vec2(3.5, 2.0), b = (q.xy - vec2(1.65, -0.55)) / vec2(1.2, 2.0);
    float which = 0.0;
    if (a.x > 0.0 && a.x < 1.0 && a.y > 0.0 && a.y < 1.0) { which = 0.2; }
    if (b.x > 0.0 && b.x < 1.0 && b.y > 0.0 && b.y < 1.0) { which = 0.4; }
    if (which > 0.0) {
      col = mix(vec3(0.03, 0.045, 0.06), vec3(0.96), uDay);
      return vec4(col, which);
    }
    return vec4(mix(vec3(0.36, 0.45, 0.55), vec3(0.2), uDay), 1.0);
  }
  if (id == 6.0) return vec4(mix(vec3(1.0, 0.85, 0.5), vec3(0.95, 0.8, 0.45), uDay), 1.0);
  if (id == 16.0) return vec4(mix(vec3(0.05, 0.2, 0.08), vec3(0.3, 1.0, 0.4), step(0.45, fract(uTime * 0.9)) * (1.0 - uDay * 0.4)), 1.0);
  if (id == 7.0) return vec4(red, 1.0);

  vec3 paint = id == 1.0 ? mix(vec3(0.34, 0.25, 0.2), vec3(0.78, 0.66, 0.54), uDay)
    : id == 3.0 ? mix(vec3(0.3, 0.31, 0.38), vec3(0.3, 0.33, 0.4), uDay)
    : id == 4.0 ? mix(vec3(0.2, 0.2, 0.24), vec3(0.16), uDay)
    : id == 5.0 ? vec3(0.42, 0.44, 0.48)
    : id == 8.0 ? vec3(0.95, 0.26, 0.2)
    : id == 10.0 ? vec3(0.28, 0.68, 0.32)
    : id == 11.0 ? vec3(0.75, 0.42, 0.26)
    : id == 12.0 ? vec3(0.24, 0.46, 0.75)
    : id == 13.0 ? vec3(0.85, 0.62, 0.22)
    : id == 14.0 ? vec3(0.75, 0.25, 0.28)
    : id == 15.0 ? vec3(0.24, 0.55, 0.34) : vec3(0.45, 0.47, 0.52);
  vec3 L = vec3(clamp(q.x, -2.0, 2.8), 0.45, -0.05) - q;
  float reach = dot(L, L);
  float lit = max(dot(n, L / sqrt(reach)), 0.0) * 2.1 / (0.5 + reach);
  float rim = pow(1.0 - abs(dot(n, rd)), 2.2);
  float above = max(n.y * 0.7 - n.z * 0.2, 0.0);
  col = paint * ((id == 3.0 ? 0.34 : id > 7.5 ? 0.42 : id == 5.0 ? 0.36 : 0.15) + screen * lit * 1.7 + red * above * 0.28);
  col += (screen * 1.25 + red * above * 0.9) * rim * (id == 1.0 ? 0.1 : id == 4.0 ? 0.35 : 1.0) / (0.75 + reach * 0.12);
  vec3 W = vec3(-2.49, 0.2, -0.6) - q;
  float far = dot(W, W);
  col += paint * vec3(1.0, 0.66, 0.3) * max(dot(n, W / sqrt(far)), 0.0) * 1.5 / (0.35 + far) * (1.0 - uDay);
  if (id == 4.0) col += vec3(0.05, 0.055, 0.075) * step(0.5, fract(q.y * 4.0));
  col = mix(col, paint * (0.55 + 0.45 * max(dot(n, normalize(vec3(0.3, 0.8, 0.4))), 0.0) + rim * 0.5), uDay);
  return vec4(col, 1.0);
}

vec4 look(vec2 px) {
  vec4 s = scene(px);
  float a = steam(vec2(px.x - uCenter.x, uCenter.y - px.y) / uUnit);
  if (a > 0.16) return vec4(mix(s.rgb, mix(vec3(0.62, 0.66, 0.72), vec3(0.5, 0.53, 0.58), uDay), a), 1.0);
  return s;
}

void main() {
  vec2 at = gl_FragCoord.xy;
  vec4 a = look((at + vec2(0.0, -0.25)) * uCell), b = look((at + vec2(0.0, 0.25)) * uCell);
  gl_FragColor = vec4(clamp((a.rgb + b.rgb) * 0.5, 0.0, 1.0), abs(a.a - b.a) < 0.01 ? a.a : 1.0);
}`;

  /* ── what is on the monitors ── */
  const TOKENS = /(#.*)|("(?:[^"`]|`.)*"|'[^']*')|(\$[\w:]+)|\b(function|param|if|else|elseif|foreach|for|while|return|switch|try|catch|finally|throw|in|not)\b|([A-Z][a-z]+-[A-Z]\w+)|(\b\d+\b)/g;
  let code = [], line = 0, col = 0, wait = 0, tap = 0;

  function load(source) {
    code = source.split(/\r?\n/).filter(l => !/^\s*#\s*[-=]*\s*$/.test(l) && !/^\s*# [<>]/.test(l))
      .filter((l, i, all) => l.trim() || (all[i - 1] || '').trim())
      .map(l => {
        const kinds = new Array(l.length).fill(0);
        for (const m of l.matchAll(TOKENS)) kinds.fill(m.slice(1).findIndex(g => g !== undefined) + 1, m.index, m.index + m[0].length);
        return { text: l, kinds };
      });
    line = Math.min(48, code.length - 1); col = 0;
  }

  const SESSION = [
    ['git status', 'nothing to commit'], ['clast', 'copied'], ['dotnet build', 'Build succeeded.'],
    ['docker ps', 'homelab   Up'], ['ssh pi', 'Welcome back.'], ['git push', 'Everything up-to-date']
  ];
  let shell = [], typed = '', act = 0, pause = 0, human = -99, now = 0;
  const say = (text, kind) => { shell.push({ text, kind }); shell = shell.slice(-40); };

  function step(dt, t, storm) {
    now = t;
    tap *= Math.exp(-dt * 9);
    wait -= dt; pause -= dt;
    if (code.length && wait <= 0) {
      const l = code[line].text;
      if (col < l.length) {
        // Nobody types the indentation.
        do col++; while (col < l.length && l.slice(0, col).trim() === '');
        tap = 1;
        wait = 0.035 + Math.random() * 0.09;
      } else { line = (line + 1) % code.length; col = 0; wait = 0.25 + Math.random() * 0.35; }
      if (storm) wait *= 0.4;
    }
    if (t - human < 8 || pause > 0) return;
    const [text, answer] = SESSION[act];
    if (!text.startsWith(typed)) typed = '';
    if (typed.length < text.length) { typed = text.slice(0, typed.length + 1); pause = 0.09 + Math.random() * 0.12; }
    else { say('> ' + text, 1); say(answer, 2); typed = ''; act = (act + 1) % SESSION.length; pause = 3; }
  }

  /* Rows of [character, colour] for a screen of this many letters. */
  function screens(P, wide, narrow, rows) {
    const make = w => Array.from({ length: rows }, () => ({ text: new Array(w).fill(' '), color: new Array(w).fill(P.soft) }));
    const main = make(wide), side = make(narrow);
    const put = (rowsOf, r, c, text, color) => {
      const row = rowsOf[r];
      if (row) for (let i = 0; i < text.length && c + i < row.text.length; i++) { row.text[c + i] = text[i]; row.color[c + i] = Array.isArray(color[0]) ? color[i] : color; }
    };
    const blink = Math.floor(now * 2.2) % 2 ? '_' : ' ';
    put(main, 0, 1, 'CopyLast.ps1', P.bright); put(main, 0, 14, '\u00d7', P.soft);
    put(main, 0, wide - 9, 'main', P.ok);
    const from = Math.max(0, line - Math.floor((rows - 2) * 0.72));
    for (let i = from; i <= line && code.length; i++) {
      const l = code[i], r = 2 + i - from, live = i === line;
      put(main, r, 0, String(i + 1).padStart(3), live ? P.accent : P.soft);
      put(main, r, 5, live ? l.text.slice(0, col) : l.text, l.kinds.map(k => P.tokens[k]));
      if (live) put(main, r, 5 + col, blink, P.accent);
    }
    put(side, 0, 1, 'terminal', P.bright);
    const all = shell.concat({ text: '> ' + typed.slice(-(narrow - 5)) + blink, kind: 1 }).slice(-(rows - 3));
    all.forEach((l, i) => {
      put(side, 2 + i, 1, l.text, l.kind === 1 ? P.bright : P.ok);
      if (l.kind === 1) put(side, 2 + i, 1, '>', P.accent);
    });
    return { main, side };
  }

  /* ── WebGL ── */
  function createRenderer() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, FRAG]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    // A first visit compiles for seconds. Any question about the program would
    // wait for that, so only ask whether it has finished.
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const asked = performance.now(), at = {};
    let state = 'compiling', buffer = null;
    function ready() {
      if (state !== 'compiling') return state === 'ready';
      if (parallel ? !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) : performance.now() - asked < 1500) return false;
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { state = 'failed'; if (!gl.isContextLost()) console.error(gl.getProgramInfoLog(program)); return false; }
      setup(); state = 'ready';
      return true;
    }
    function setup() {
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'a');
      gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
      'uCell uCenter uEye uUnit uTime uDay uRain uType'.split(' ').forEach(n => { at[n] = gl.getUniformLocation(program, n); });
    }

    function draw(cols, rows, cw, ch, view, env) {
      if (canvas.width !== cols || canvas.height !== rows) { canvas.width = cols; canvas.height = rows; }
      gl.viewport(0, 0, cols, rows);
      gl.uniform2f(at.uCell, cw, ch); gl.uniform2f(at.uCenter, view.x, view.y);
      gl.uniform3f(at.uEye, view.ex * 1.1, 0.9 + view.ey * 0.45, -9);
      gl.uniform1f(at.uUnit, view.unit); gl.uniform1f(at.uTime, env.time % 3600); gl.uniform1f(at.uDay, env.light ? 1 : 0);
      gl.uniform1f(at.uRain, env.storm ? 0.75 : 0.22); gl.uniform1f(at.uType, tap * (line + col) % 2 ? tap : -tap);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return {
      ready,
      /* One pixel per character. Alpha says what the pixel belongs to. */
      sample(cols, rows, cw, ch, view, env) {
        draw(cols, rows, cw, ch, view, env);
        const size = cols * rows * 4;
        if (!buffer || buffer.length !== size) buffer = new Uint8Array(size);
        gl.readPixels(0, 0, cols, rows, gl.RGBA, gl.UNSIGNED_BYTE, buffer);
        return buffer;
      }
    };
  }

  /* The dark scene, photographed once (see STILL). It stands in until the real
     one has compiled, and for good where there is no WebGL. The picture is
     opaque: its lower half holds the alpha channel as grey. */
  const STILL = { left: 12.5, top: 4.7, x: 26, y: 13, cols: 450, rows: 110 };
  function createStill(url, done) {
    let data = null, out = null;
    const image = new Image();
    image.onload = () => {
      const c = document.createElement('canvas'), pen = c.getContext('2d', { willReadFrequently: true });
      c.width = image.width; c.height = image.height;
      pen.drawImage(image, 0, 0);
      data = pen.getImageData(0, 0, c.width, c.height).data;
      done();
    };
    image.src = url;
    const clamp = (v, max) => Math.max(0, Math.min(max, Math.floor(v)));
    return {
      ready: () => !!data,
      sample(cols, rows, cw, ch, view) {
        if (!out || out.length !== cols * rows * 4) out = new Uint8Array(cols * rows * 4);
        const across = Array.from({ length: cols }, (_, c) => clamp((((c + 0.5) * cw - view.x) / view.unit + STILL.left) * STILL.x, STILL.cols - 1));
        for (let r = 0, o = 0; r < rows; r++) {
          const from = clamp((((r + 0.5) * ch - view.y) / view.unit + STILL.top) * STILL.y, STILL.rows - 1) * STILL.cols;
          for (let c = 0; c < cols; c++, o += 4) {
            const i = (from + across[c]) * 4;
            out[o] = data[i]; out[o + 1] = data[i + 1]; out[o + 2] = data[i + 2]; out[o + 3] = data[i + STILL.cols * STILL.rows * 4];
          }
        }
        return out;
      }
    };
  }

  window.DESK = {
    STILL, load, step, screens, createRenderer, createStill,
    input(value) { human = now; if (value.length > typed.length) tap = 1; typed = value; },
    enter(value) { human = now; if (value) say('> ' + value, 1); typed = ''; }
  };
})();
