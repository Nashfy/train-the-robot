// Robo Academy shared shell: art, Robo, screens, timers, idle. Plain globals, loaded before each page script.
// --- pure helpers --- (no DOM; check.js loads this section into each game's logic block)
function shuffle(arr, rand = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const pick = (arr, n, rand = Math.random) => shuffle(arr, rand).slice(0, n);

// Leaderboard: fun robot names (no typing, no real names), 0-100 points per game, total = best per game added up.
const NAMES = [
  { n: 'Durian Dash', c: '#7cb342' }, { n: 'Kancil Coder', c: '#a1662f' }, { n: 'Teh Tarik Turbo', c: '#c98a4b' },
  { n: 'Rambutan Rocket', c: '#e53950' }, { n: 'Nasi Lemak Ninja', c: '#2e9d5b' }, { n: 'Satay Spark', c: '#f08c1a' },
  { n: 'Cendol Comet', c: '#2bb39a' }, { n: 'Hornbill Hero', c: '#f4b400' }, { n: 'Mango Mecha', c: '#ffb300' },
  { n: 'Pixel Panda', c: '#5c6bc0' }, { n: 'Captain Byte', c: '#3b82f6' }, { n: 'Orang Utan Ops', c: '#d9622b' },
];
const pct = (right, total) => Math.round(right / total * 100);
function recordScore(store, player, game, pts) {
  const s = store && store.players ? store : { players: {} };
  const p = s.players[player.id] || (s.players[player.id] = { name: player.name, color: player.color, best: {} });
  p.best[game] = Math.max(p.best[game] || 0, Math.max(0, Math.min(100, Math.round(pts))));
  return s;
}
const totalOf = p => Object.values(p.best).reduce((a, b) => a + b, 0);
const boardRows = (store, n = 10) => Object.values((store && store.players) || {})
  .map(p => ({ name: p.name, color: p.color, total: totalOf(p) })).filter(r => r.total > 0)
  .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)).slice(0, n);

// Shared words in both languages (each page adds its own STR dictionary).
const SHARED = {
  en: { arcade: 'Arcade', backToArcade: 'Back to arcade', playAgain: 'Play again', next: 'Next', seeScore: 'See my score',
        start: 'Start', f11: 'Press F11 for fullscreen.', finish: 'Finish', friendly: 'Friendly', grumpy: 'Grumpy',
        plusPoints: '+{pts} points for {name}!', noPlayer: 'Pick a robot name on the start screen to save your points.',
        right: 'Right!', notQuite: 'Not quite!', gotOf: 'You got {n} of {total} right!' },
  ms: { arcade: 'Arked', backToArcade: 'Kembali ke arked', playAgain: 'Main lagi', next: 'Seterusnya', seeScore: 'Lihat markah saya',
        start: 'Mula', f11: 'Tekan F11 untuk skrin penuh.', finish: 'Selesai', friendly: 'Mesra', grumpy: 'Pemarah',
        plusPoints: '+{pts} mata untuk {name}!', noPlayer: 'Pilih nama robot di skrin mula untuk simpan mata anda.',
        right: 'Betul!', notQuite: 'Tak tepat!', gotOf: 'Anda betul {n} daripada {total}!' },
};
// --- end pure helpers ---

// ---------- art (all SVG, no emoji) ----------
const COLOURS = ['#3b82f6', '#f97316', '#22c55e', '#a855f7'];
const EYES = [[[100, 98, 22]], [[74, 98, 17], [126, 98, 17]], [[64, 104, 14], [100, 86, 14], [136, 104, 14]]];
const INK = '#1f2a44';

function monsterSVG(x, size = 200) {
  const col = COLOURS[x.c];
  const horn = (cx, tilt) => `<path d="M${cx - 13} 62 Q${cx + tilt} 4 ${cx + 13} 60 Z" fill="#fde68a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  let s = `<svg viewBox="0 0 200 200" width="${size}" height="${size}" aria-hidden="true"><ellipse cx="100" cy="194" rx="66" ry="6" fill="rgba(0,0,0,.22)"/>`;
  if (x.h === 1) s += horn(100, 0);
  if (x.h === 2) s += horn(62, -16) + horn(138, 16);
  s += `<ellipse cx="68" cy="188" rx="20" ry="10" fill="${col}" stroke="${INK}" stroke-width="5"/>
    <ellipse cx="132" cy="188" rx="20" ry="10" fill="${col}" stroke="${INK}" stroke-width="5"/>
    <path d="M100 42 C152 42 178 84 178 124 C178 168 146 186 100 186 C54 186 22 168 22 124 C22 84 48 42 100 42 Z" fill="${col}" stroke="${INK}" stroke-width="5"/>`;
  if (x.s) s += [[36, 120, 8], [164, 120, 8], [70, 172, 7], [130, 172, 7], [100, 58, 6]]
    .map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" opacity=".45"/>`).join('');
  for (const [ex, ey, r] of EYES[x.e]) {
    s += `<circle cx="${ex}" cy="${ey}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="4"/>
      <circle cx="${ex + 2}" cy="${ey + 3}" r="${r * .5}" fill="${INK}"/>
      <circle cx="${ex - r * .15}" cy="${ey - r * .05}" r="${r * .18}" fill="#fff"/>`;
    if (x.m === 1) { // angry brows slope down toward the middle
      const top = ey - r - 13, low = ey - r - 2;
      s += ex === 100
        ? `<path d="M${ex - r - 4} ${top} L${ex} ${low} L${ex + r + 4} ${top}" stroke="${INK}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
        : `<path d="M${ex < 100 ? ex - r : ex + r} ${top} L${ex < 100 ? ex + r : ex - r} ${low}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
    }
  }
  s += x.m === 0
    ? `<circle cx="48" cy="146" r="11" fill="#f472b6" opacity=".55"/><circle cx="152" cy="146" r="11" fill="#f472b6" opacity=".55"/>
       <path d="M64 138 Q100 182 136 138 Q100 154 64 138 Z" fill="#7f1d1d" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`
    : `<path d="M70 164 Q100 134 130 164" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`;
  return s + '</svg>';
}

function roboSVG(mood) {
  const light = { happy: '#22c55e', think: '#facc15', oops: '#ef4444' }[mood];
  const face = {
    happy: `<path d="M64 94 q13 -16 26 0 M110 94 q13 -16 26 0" stroke="#67e8f9" stroke-width="7" fill="none" stroke-linecap="round"/>
            <path d="M78 112 q22 16 44 0" stroke="#67e8f9" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    think: `<circle cx="77" cy="90" r="9" fill="#67e8f9"/><circle cx="123" cy="84" r="9" fill="#67e8f9"/>
            <path d="M84 116 h32" stroke="#67e8f9" stroke-width="6" stroke-linecap="round"/>`,
    oops:  `<path d="M67 80 l18 18 M85 80 l-18 18 M115 80 l18 18 M133 80 l-18 18" stroke="#fca5a5" stroke-width="7" stroke-linecap="round"/>
            <path d="M80 122 q20 -14 40 0" stroke="#fca5a5" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  }[mood];
  const rightArm = mood === 'happy' ? 'M142 168 q30 -8 30 -44' : 'M142 168 q26 6 30 34';
  return `<svg viewBox="0 0 200 250" width="230" height="288" aria-hidden="true">
    <line x1="100" y1="22" x2="100" y2="44" stroke="#334155" stroke-width="6"/>
    <circle cx="100" cy="18" r="12" fill="${light}" stroke="#334155" stroke-width="5"/>
    <rect x="20" y="78" width="18" height="34" rx="8" fill="#94a3b8" stroke="#334155" stroke-width="5"/>
    <rect x="162" y="78" width="18" height="34" rx="8" fill="#94a3b8" stroke="#334155" stroke-width="5"/>
    <rect x="36" y="42" width="128" height="102" rx="28" fill="#cbd5e1" stroke="#334155" stroke-width="6"/>
    <rect x="52" y="60" width="96" height="72" rx="16" fill="#0f172a"/>${face}
    <path d="M58 168 q-26 6 -30 34" stroke="#334155" stroke-width="11" fill="none" stroke-linecap="round"/>
    <path d="${rightArm}" stroke="#334155" stroke-width="11" fill="none" stroke-linecap="round"/>
    <rect x="58" y="150" width="84" height="70" rx="18" fill="#cbd5e1" stroke="#334155" stroke-width="6"/>
    <circle cx="100" cy="184" r="12" fill="${light}" stroke="#334155" stroke-width="4"/>
    <rect x="66" y="220" width="26" height="20" rx="6" fill="#334155"/><rect x="108" y="220" width="26" height="20" rx="6" fill="#334155"/>
  </svg>`;
}

const faceIcon = (m, size = 40) => `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">
  <circle cx="20" cy="20" r="17" fill="#fff" stroke="${INK}" stroke-width="3"/>
  <circle cx="14" cy="17" r="2.6" fill="${INK}"/><circle cx="26" cy="17" r="2.6" fill="${INK}"/>
  ${m ? `<path d="M10 10 L17 13 M30 10 L23 13" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
         <path d="M13 30 Q20 23 27 30" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`
      : `<path d="M12 24 Q20 32 28 24" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`}</svg>`;
const mark = (ok, size = 34) => `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">${ok
  ? '<path d="M7 21 L16 30 L34 8" fill="none" stroke="#22a55a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'
  : '<path d="M9 9 L31 31 M31 9 L9 31" stroke="#e5484d" stroke-width="6" stroke-linecap="round"/>'}</svg>`;
const starSVG = (on, size = 44) => `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">
  <path d="M20 3 L25 14.5 L37.5 15.5 L28 24 L31 36.5 L20 30 L9 36.5 L12 24 L2.5 15.5 L15 14.5 Z" stroke-width="3" stroke-linejoin="round"
    ${on ? 'fill="#ffd24a" stroke="#1f2a44"' : 'fill="none" stroke="rgba(31,42,68,.35)" stroke-dasharray="4 4"'}/></svg>`;

// ---------- arcade icons (line art, cyan) ----------
const ICONS = {
  robot: '<rect x="14" y="20" width="36" height="28" rx="8"/><path d="M32 20v-8"/><circle cx="32" cy="9" r="3"/><circle cx="25" cy="33" r="3"/><circle cx="39" cy="33" r="3"/><path d="M26 41h12M8 30v8M56 30v8"/>',
  photo: '<rect x="8" y="14" width="48" height="36" rx="6"/><circle cx="22" cy="27" r="5"/><path d="M8 44l14-12 10 8 8-6 16 12"/>',
  fib: '<path d="M12 12h40a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H28l-10 9v-9h-6a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z"/><path d="M27 22a5 5 0 1 1 7 4.6c-1.4.7-2 1.6-2 3.4"/><path d="M32 35.5v.5"/>',
  chat: '<path d="M8 12h32a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H22l-8 7v-7H8a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z"/><path d="M14 23h.5M23 23h.5M32 23h.5"/><path d="M48 24h8v18h-6v7l-8-7H30v-4"/>',
  shush: '<rect x="14" y="28" width="36" height="26" rx="5"/><path d="M22 28v-8a10 10 0 0 1 20 0v8"/><circle cx="32" cy="39" r="3"/><path d="M32 42v5"/>',
  search: '<circle cx="27" cy="27" r="15"/><path d="M38 38l15 15"/><path d="M27 19v4M27 31v4M19 27h4M31 27h4"/>',
  feed: '<rect x="18" y="5" width="28" height="54" rx="6"/><path d="M28 23l12 8-12 8z"/><path d="M28 52h8"/>',
};
const iconSVG = (key, size = 64, color = '#38e1ff') => `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true" fill="none"
  stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[key]}</svg>`;

// ---------- shell ----------
const $ = id => document.getElementById(id);
const say = text => { $('bubble').textContent = text; };
const setRobo = mood => { $('robo').innerHTML = roboSVG(mood); };

// The 2nd tap of a double tap would land on whatever button the new screen has there; swallow it.
let shownAt = 0;
function show(id) {
  shownAt = performance.now();
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  $('hud').style.visibility = $(id).hasAttribute('data-nohud') ? 'hidden' : 'visible';
}
// Call when new buttons appear in place without a screen change, so a double tap can't hit them.
const guardTaps = () => { shownAt = performance.now(); };
function fit() { $('stage').style.transform = `translate(-50%, -50%) scale(${Math.min(innerWidth / 1366, innerHeight / 768)})`; }

// Every pending timeout is tied to a "game generation"; bumping gen makes old timers do nothing.
let gen = 0, idleT = null, armed = false;
const later = (fn, ms) => { const g = gen; setTimeout(() => { if (g === gen) fn(); }, ms); };
// ---------- saved on this laptop (browser storage; every read/write survives storage being blocked) ----------
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked: play on without saving */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
};

// ---------- language: BM | EN ----------
let LANG = LS.get('robo.lang', 'en') === 'ms' ? 'ms' : 'en';
// t('key', {name}) looks in the page's STR first, then SHARED; L({en, ms}) picks the current language from bank items.
const t = (key, vars = {}) => {
  const page = typeof STR !== 'undefined' ? STR : {};
  const s = (page[LANG] && page[LANG][key]) ?? SHARED[LANG][key] ?? (page.en && page.en[key]) ?? SHARED.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
};
const L = v => (v && typeof v === 'object' && 'en' in v ? v[LANG] ?? v.en : v);
function applyI18n() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-t]').forEach(el => {
    el[el.dataset.face !== undefined ? 'innerHTML' : 'textContent'] =
      (el.dataset.face !== undefined ? faceIcon(+el.dataset.face) : '') + t(el.dataset.t);
  });
}
function setLang(l) { LANG = l === 'ms' ? 'ms' : 'en'; LS.set('robo.lang', LANG); applyI18n(); if (typeof onLang === 'function') onLang(); }

// ---------- player + points ----------
const getPlayer = () => LS.get('robo.player', null);
const setPlayer = p => LS.set('robo.player', p);
const endSession = () => LS.del('robo.player');
const getBoard = () => LS.get('robo.board', { players: {} });
// Save a finished game's 0-100 points for the current player and write the "+N points" line on the end screen.
function showPoints(game, pts) {
  const el = $('endPoints'), p = getPlayer();
  if (p) LS.set('robo.board', recordScore(getBoard(), p, game, pts));
  if (el) el.textContent = p ? t('plusPoints', { pts: Math.round(pts), name: p.name }) : t('noPlayer');
}

const goArcade = () => { location.href = 'index.html#menu'; }; // Back to arcade: straight to the game menu
const goHome = () => { endSession(); location.href = 'index.html'; }; // idle / finished: session over, back to the start screen
function armIdle() { armed = true; clearTimeout(idleT); idleT = setTimeout(goHome, 30000); }
function disarmIdle() { armed = false; clearTimeout(idleT); }

function hud(label, title) { $('hudNum').textContent = label; $('hudTitle').textContent = title; }
function drawStars(done, total, fresh) {
  $('stars').innerHTML = Array.from({ length: total }, (_, i) =>
    `<span class="${i === fresh ? 'pop' : ''}">${starSVG(i < done)}</span>`).join('');
}

// Robo's side panel + the HUD, injected into every page's #stage.
const SHELL = `<div id="side">
    <div id="bubble" role="status"></div>
    <div id="robo"></div>
    <svg viewBox="0 -44 360 170" width="360" height="170" aria-hidden="true">
      <path d="M296 -30 q4 -12 14 -12" stroke="#5b3a1a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M306 -38 q14 -8 20 4 q-12 6 -20 -4 Z" fill="#4caf50" stroke="#1f2a44" stroke-width="2.5"/>
      <path d="M294 -28 c-22 -4 -28 18 -18 30 c8 8 14 4 18 2 c4 2 10 6 18 -2 c10 -12 4 -34 -18 -30 Z" fill="#e0453a" stroke="#1f2a44" stroke-width="3.5"/>
      <rect x="10" y="0" width="340" height="24" rx="6" fill="#b87942" stroke="#1f2a44" stroke-width="4"/>
      <rect x="30" y="24" width="300" height="100" fill="#a56b3b" stroke="#1f2a44" stroke-width="4"/>
      <rect x="54" y="44" width="112" height="36" rx="6" fill="#b87942" stroke="#1f2a44" stroke-width="3"/>
      <rect x="194" y="44" width="112" height="36" rx="6" fill="#b87942" stroke="#1f2a44" stroke-width="3"/>
      <circle cx="110" cy="62" r="4.5" fill="#1f2a44"/><circle cx="250" cy="62" r="4.5" fill="#1f2a44"/>
    </svg>
  </div>

  <header id="hud"><div><p id="hudNum"></p><p id="hudTitle"></p></div><div id="stars"></div></header>`;
function mountShell() {
  $('stage').insertAdjacentHTML('afterbegin', SHELL);
  addEventListener('click', e => { if (performance.now() - shownAt < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { if (armed) armIdle(); }, true)); // typing a nickname counts as activity
  addEventListener('resize', fit);
  addEventListener('contextmenu', e => e.preventDefault());
  document.querySelectorAll('[data-face]:not([data-t])').forEach(b => b.insertAdjacentHTML('afterbegin', faceIcon(+b.dataset.face)));
  document.querySelectorAll('[data-tick]').forEach(s => { s.innerHTML = mark(true, 36); });
  applyI18n();
  fit();
  if (typeof init === 'function') init();
}
addEventListener('DOMContentLoaded', mountShell);

// ---------- two-button quiz (Fact or Fib, Share or Shush, Real or AI) ----------
// Page needs: <section class="screen" id="play"> with #qBoard, #qReveal (.reveal) and #qChoices (.choice).
// choices: [{ text, cls, icon, value }]; correct(item, value) -> bool; reveal(item, ok) -> html; finish(right).
const two = n => String(n).padStart(2, '0');
function quiz({ items, label, title, render, choices, correct, reveal, finish, onScore, prompt }) {
  gen++;
  let i = 0, right = 0;
  const ask = () => {
    guardTaps(); hud(label(i), title);
    $('qBoard').innerHTML = render(items[i]);
    $('qReveal').innerHTML = '';
    $('qChoices').innerHTML = choices.map((c, k) => `<button class="${c.cls}" data-k="${k}">${c.icon || ''}${c.text}</button>`).join('');
    $('qChoices').querySelectorAll('button').forEach(b => { b.onclick = () => answer(+b.dataset.k); });
    setRobo('think'); if (prompt) say(prompt(items[i])); armIdle();
  };
  const answer = k => {
    $('qChoices').querySelectorAll('button').forEach(b => { b.disabled = true; }); // one answer per item
    const it = items[i], ok = correct(it, choices[k].value);
    right += ok; if (onScore) onScore(ok, right);
    setRobo(ok ? 'happy' : 'oops');
    $('qReveal').innerHTML = reveal(it, ok);
    later(() => { // Next appears where the answer buttons were, after a beat, so a double tap can't skip it
      const last = i + 1 === items.length;
      $('qChoices').innerHTML = `<button class="go" id="qNext">${t(last ? 'seeScore' : 'next')}</button>`;
      $('qNext').onclick = () => { i++; last ? finish(right) : ask(); };
    }, 600);
  };
  show('play'); ask();
}
