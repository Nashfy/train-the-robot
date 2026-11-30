// Self-check for the Robo Academy arcade. Run: node check.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const exists = f => fs.existsSync(path.join(__dirname, f));

// Each page's DOM-free logic block runs in Node with academy.js's pure helpers (shuffle, pick) in scope.
const PURE = read('academy.js').match(/\/\/ --- pure helpers ---[\s\S]*?\/\/ --- end pure helpers ---/)[0];
const logic = (page, names) => {
  const m = read(page).match(/<script id="(?:logic|learner)">([\s\S]*?)<\/script>/);
  assert(m, `${page}: no logic block`);
  return vm.runInNewContext(PURE + '\n' + m[1] + `\n;({${names.join(',')}})`);
};
let seed = 1; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Both languages: same keys, nothing empty. bothLang checks one {en, ms} bank field.
const langParity = (D, where) => {
  assert(D && D.en && D.ms, `${where}: needs en + ms`);
  assert.deepEqual(Object.keys(D.en).sort(), Object.keys(D.ms).sort(), `${where}: en/ms keys differ`);
  Object.entries(D.ms).forEach(([k, v]) => assert(String(v).trim(), `${where}.ms.${k} is empty`));
};
const bothLang = (v, where) => assert(v && String(v.en || '').trim() && String(v.ms || '').trim(), `${where}: needs en + ms text`);

// --- shared: names, points, leaderboard, words ---
{
  const P = vm.runInNewContext(PURE + '\n;({NAMES, pct, recordScore, boardRows, SHARED})');
  assert.equal(P.NAMES.length, 12);
  P.NAMES.forEach(x => assert(x.n && /^#[0-9a-f]{6}$/i.test(x.c), x.n));
  assert.equal(P.pct(5, 10), 50); assert.equal(P.pct(8, 8), 100); assert.equal(P.pct(0, 12), 0);
  const A = { id: 'a', name: 'Durian Dash 27', color: '#7cb342' }, B = { id: 'b', name: 'Pixel Panda 11', color: '#5c6bc0' };
  let s = P.recordScore(null, A, 'fact', 50);
  s = P.recordScore(s, A, 'fact', 30);   // best score per game is kept
  s = P.recordScore(s, A, 'real', 140);  // clamped to 100
  s = P.recordScore(s, B, 'feed', 100);
  assert.deepEqual(P.boardRows(s).map(r => [r.name, r.total]), [['Durian Dash 27', 150], ['Pixel Panda 11', 100]]);
  for (let i = 0; i < 15; i++) s = P.recordScore(s, { id: 'p' + i, name: 'P ' + i, color: '#111111' }, 'chat', i * 5);
  const rows = P.boardRows(s);
  assert.equal(rows.length, 10);
  for (let i = 1; i < rows.length; i++) assert(rows[i - 1].total >= rows[i].total, 'board sorted by total');
  assert.deepEqual(P.boardRows(null), []);
  langParity(P.SHARED, 'SHARED');
}

// --- index.html (arcade menu) ---
const A = logic('index.html', ['GAMES', 'STR']);
langParity(A.STR, 'index.html STR');
A.GAMES.forEach(g => {
  ['name', 'blurb', 'lesson'].forEach(k => bothLang(g[k], `${g.file} ${k}`));
  ['en', 'ms'].forEach(l => assert(g.blurb[l].length <= 52, `${g.file}: ${l} blurb fits one card`));
});
assert.equal(A.GAMES.length, 7);
assert.deepEqual(A.GAMES.map(g => g.file), ['train-the-robot.html', 'real-or-ai.html', 'fact-or-fib.html',
  'be-the-chatbot.html', 'share-or-shush.html', 'wheres-the-ai.html', 'feed-the-feed.html']);
A.GAMES.forEach(g => {
  assert(g.name && g.lesson && g.icon && (g.mins === 1 || g.mins === 2), g.file);
  assert(/^#[0-9a-f]{6}$/i.test(g.color), `${g.file}: accent colour`);
  assert.equal(g.ready, exists(g.file), `${g.file}: ready flag must match whether the page exists`);
});
const READY = A.GAMES.filter(g => g.ready).map(g => g.file);

// --- custom nicknames: safe for a public screen ---
{
  const N = logic('index.html', ['nickProblem', 'cleanNick', 'STR']);
  assert.equal(N.cleanNick('  Ali   Baba '), 'Ali Baba');
  const is = (want, names) => names.forEach(n => assert.equal(N.nickProblem(n), want, `nickname "${n}"`));
  is('', ['Ali', 'Kak Long', 'Robo Ninja 7', 'Siti Nur Aisyah', 'Zoë', 'Port Dickson', 'Class Bass', 'Grape Juice', 'Sosial',
    'Knight Rider', 'Scunthorpe', 'Peacock', 'Jalan Jalan', 'Pussycat', 'Boo Boo', 'Assassin', 'Niger River']);
  is('nickShort', ['', '   ', 'A']);
  is('nickChars', ['<b>hi</b>', 'a@b', "Ali's", 'x'.repeat(17), 'Ali\u{1F600}']);
  is('nickBad', ['Fuuuck', 'BODOH', 'b4bi', 'Sh1t Head', 'you ass', 'Anjing Gila', 'Kimak', 'big b00bs', 'Sial']);
  ['nickShort', 'nickChars', 'nickBad'].forEach(k => assert(N.STR.en[k] && N.STR.ms[k], k));
}

// --- start screen + theme ---
{
  const idx = read('index.html'), js = read('academy.js'), css = read('academy.css');
  assert(/<section class="screen" id="title"/.test(idx), 'index.html needs a title (start) screen');
  assert(/const goHome = /.test(js) && /setTimeout\(goHome, 30000\)/.test(js), 'idle goes to the start screen');
  assert(/const goArcade = \(\) => \{ location\.href = 'index\.html#menu'/.test(js), 'Back to arcade goes straight to the menu');
  READY.forEach(f => assert(!/later\(goArcade, 15000\)/.test(read(f)), `${f}: end screen should time out to the start screen`));
  assert(/--board:/.test(css) && /Segoe Print/.test(css), 'Robo\'s Classroom theme (chalkboard + chalk font)');
}

// --- translated pages: STR in both languages, and every key the page asks for exists ---
{
  const SH = vm.runInNewContext(PURE + '\n;SHARED');
  for (const f of ['index.html', ...READY]) {
    assert(/const STR = /.test(read(f)), `${f}: needs an STR dictionary (BM + EN)`);
    const S = logic(f, ['STR']).STR, src = read(f);
    langParity(S, `${f} STR`);
    const keys = [...src.matchAll(/data-t="(\w+)"/g), ...src.matchAll(/\bt\(\s*'(\w+)'\s*[,)]/g)].map(m => m[1]);
    keys.forEach(k => assert(k in S.en || k in SH.en, `${f}: missing STR key "${k}"`));
  }
  // every game saves 0-100 points under its own id and shows them on the end screen
  const ids = READY.map(f => {
    const s = read(f), m = s.match(/showPoints\('(\w+)'/);
    assert(m && s.includes('id="endPoints"'), `${f}: needs showPoints + #endPoints`);
    return m[1];
  });
  assert.equal(new Set(ids).size, READY.length, 'each game needs its own points id');
}

// --- every page: scripts parse, nothing external, no emoji ---
for (const f of ['index.html', ...READY, 'academy.js', 'academy.css']) {
  const s = read(f);
  if (f.endsWith('.js')) new vm.Script(s, { filename: f });
  if (f.endsWith('.html')) {
    for (const m of s.matchAll(/<script(?: id="[^"]*")?>([\s\S]*?)<\/script>/g)) new vm.Script(m[1], { filename: f });
    assert(s.includes('<script src="academy.js"></script>'), `${f}: must load academy.js`);
    assert(s.includes('href="academy.css"'), `${f}: must load academy.css`);
  }
  assert(!/(src|href)\s*=\s*["']?(https?:)?\/\//i.test(s), `${f}: external src/href`);
  assert(!/@import|url\(\s*["']?(https?:)?\/\//i.test(s), `${f}: external css`);
  assert(!/\p{Extended_Pictographic}/u.test(s), `${f}: emoji found`);
}

// --- train-the-robot.html ---
{
  const L = logic('train-the-robot.html', ['truth', 'train', 'score', 'makeRound1', 'ROUND2_TRAIN', 'ROUND2_TEST',
    'ROUND3_CARDS', 'ROUND3_GOOD', 'round1Note', 'round3Hint', 'ROUND4_TRAIN', 'ROUND4_TEST', 'STR']);
  const lab = xs => xs.map(x => [x, L.truth(x)]);
  const guess = (p, x) => (p(x) >= 0.5 ? 0 : 1);

  // Round 1: correctly labelled teach set always gives 6/6
  for (let i = 0; i < 200; i++) {
    const r = L.makeRound1(rand);
    assert.equal(r.teach.length, 8); assert.equal(r.test.length, 6);
    assert.equal(r.teach.filter(x => x.m === 0).length, 4);
    assert.equal(r.test.filter(x => x.m === 0).length, 3);
    assert.equal(L.score(L.train(lab(r.teach)), r.test), 6);
  }
  // Round 2: 3/6, first three wrong and at least 80% sure
  const p2 = L.train(L.ROUND2_TRAIN);
  assert.equal(L.score(p2, L.ROUND2_TEST), 3);
  for (const x of L.ROUND2_TEST.slice(0, 3)) {
    assert.notEqual(guess(p2, x), L.truth(x));
    assert(Math.max(p2(x), 1 - p2(x)) >= 0.8);
  }
  // Round 3: good picks fix it; no good card -> no better; only the good three reach 6/6
  const fix = ix => L.score(L.train(L.ROUND2_TRAIN.concat(lab(ix.map(i => L.ROUND3_CARDS[i])))), L.ROUND2_TEST);
  assert.equal(fix(L.ROUND3_GOOD), 6);
  for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) {
    const n = [a, b, c].filter(i => L.ROUND3_GOOD.includes(i)).length;
    if (n === 0) assert(fix([a, b, c]) <= 3, `same-ish ${[a, b, c]}`);
    if (n < 3) assert(fix([a, b, c]) < 6, `partial ${[a, b, c]}`);
  }
  // Mislabel everything: still finite
  const pAll = L.train(L.ROUND2_TRAIN.map(([x]) => [x, 0]));
  assert(L.ROUND2_TEST.every(x => Number.isFinite(pAll(x))));
  // Round 1 note: keyed on the player's labels, not the score
  const t = L.makeRound1(rand).teach;
  assert.equal(L.round1Note(t, t.map(L.truth)), '');
  assert.equal(L.round1Note(t, t.map((x, i) => i ? L.truth(x) : 1 - L.truth(x))), 'r1note');
  // Round 3 hint after a miss: wrong label > some pattern-breakers > none
  const P = ix => ix.map(i => [i, L.truth(L.ROUND3_CARDS[i])]);
  assert.equal(L.round3Hint(P([1, 3, 5])), 'hintSame');
  assert.equal(L.round3Hint(P([0, 1, 4])), 'hintMore');
  assert.equal(L.round3Hint(P([0, 3, 5])), 'hintMore');
  assert.equal(L.round3Hint([[0, 0], [2, 1], [4, 0]]), 'hintFaces');
  ['r1note', 'hintSame', 'hintMore', 'hintFaces'].forEach(k => assert(k in L.STR.en, `train STR.${k}`));
  // Round 4: exactly 3 wrong labels; with them Robo scores <= 2/6, fixed it scores 6/6
  assert.equal(L.ROUND4_TRAIN.length, 8);
  assert.equal(L.ROUND4_TRAIN.filter(([x, y]) => y !== L.truth(x)).length, 3);
  assert(L.score(L.train(L.ROUND4_TRAIN), L.ROUND4_TEST) <= 2);
  assert.equal(L.score(L.train(lab(L.ROUND4_TRAIN.map(([x]) => x))), L.ROUND4_TEST), 6);
}

// --- fact-or-fib.html ---
{
  const F = logic('fact-or-fib.html', ['FACTS', 'pickRound']);
  assert(F.FACTS.length >= 16);
  assert.equal(F.FACTS.filter(f => f.fact).length, F.FACTS.length / 2);
  F.FACTS.forEach(f => { assert(f.conf >= 85 && f.conf <= 99, f.q.en); ['q', 'a', 'why'].forEach(k => bothLang(f[k], `fact ${f.q.en} ${k}`)); });
  ['en', 'ms'].forEach(l => assert.equal(new Set(F.FACTS.map(f => f.q[l])).size, F.FACTS.length, `duplicate ${l} question`));
  for (let i = 0; i < 100; i++) {
    const r = F.pickRound(rand);
    assert.equal(r.length, 8); assert.equal(r.filter(f => f.fact).length, 4); assert.equal(new Set(r).size, 8);
  }
}

// --- share-or-shush.html ---
{
  const S = logic('share-or-shush.html', ['CARDS', 'pickCards']);
  assert(S.CARDS.filter(c => c.share).length >= 6 && S.CARDS.filter(c => !c.share).length >= 8);
  S.CARDS.forEach(c => ['text', 'why'].forEach(k => bothLang(c[k], `card ${c.text.en} ${k}`)));
  ['en', 'ms'].forEach(l => assert.equal(new Set(S.CARDS.map(c => c.text[l])).size, S.CARDS.length, `duplicate ${l} card`));
  assert.equal(S.CARDS.find(c => /password/i.test(c.text.en)).why.en, 'Never type a password into a chatbot.');
  for (let i = 0; i < 100; i++) {
    const r = S.pickCards(rand);
    assert.equal(r.length, 10); assert.equal(r.filter(c => c.share).length, 4); assert.equal(new Set(r).size, 10);
  }
}

// --- wheres-the-ai.html ---
{
  const W = logic('wheres-the-ai.html', ['THINGS', 'grade']);
  assert.equal(W.THINGS.length, 12);
  assert.equal(W.THINGS.filter(t => t.ai).length, 6);
  W.THINGS.forEach(t => { assert(t.icon, t.name.en); bothLang(t.name, `thing ${t.name.en}`); bothLang(t.why, `thing ${t.name.en} why`); });
  const aiSet = new Set(W.THINGS.map((t, i) => (t.ai ? i : -1)).filter(i => i >= 0));
  assert.equal(W.grade(aiSet), 12);
  assert.equal(W.grade(new Set()), 6);
  assert.equal(W.grade(new Set(W.THINGS.map((t, i) => i))), 6);
}

// --- be-the-chatbot.html ---
{
  const C = logic('be-the-chatbot.html', ['CHAT', 'chatbotScore']);
  const okStep = (ws, where) => {
    assert.equal(ws.reduce((a, w) => a + w.p, 0), 100, `${where}: odds must add to 100`);
    const top = Math.max(...ws.map(w => w.p));
    assert.equal(ws.filter(w => w.p === top).length, 1, `${where}: top word must be unique`);
    assert.equal(new Set(ws.map(w => w.w)).size, ws.length, `${where}: words must differ`);
  };
  assert.deepEqual(Object.keys(C.CHAT).sort(), ['en', 'ms']);
  for (const [lang, B] of Object.entries(C.CHAT)) {
    assert.equal(B.sentences.length, 5);
    B.sentences.forEach(s => { assert(s.text.includes('___'), s.text); assert.equal(s.words.length, 4); okStep(s.words, s.text); });
    assert(B.start && B.steps.length >= 4, `${lang} demo`);
    B.steps.forEach((ws, k) => okStep(ws, `${lang} robo step ${k}`));
    assert.equal(C.chatbotScore(B.sentences.map(s => Math.max(...s.words.map(w => w.p))), B.sentences), 100);
    assert(C.chatbotScore(B.sentences.map(s => Math.min(...s.words.map(w => w.p))), B.sentences) < 30);
  }
}

// --- feed-the-feed.html ---
{
  const D = logic('feed-the-feed.html', ['TOPICS', 'TOPIC_NAMES', 'POSTS', 'newFeed', 'like', 'skip', 'mix', 'nextTopic', 'breakBubble', 'BUBBLE']);
  assert.deepEqual([...D.TOPICS], ['sports', 'cats', 'cooking', 'space', 'music', 'games']);
  D.TOPICS.forEach(t => { assert(D.POSTS[t].length >= 3, t); bothLang(D.TOPIC_NAMES[t], `topic ${t}`); D.POSTS[t].forEach(p => bothLang(p, `post ${p.en}`)); });
  assert.equal(D.BUBBLE, 0.6);
  const f = D.newFeed(); for (let i = 0; i < 5; i++) D.like(f, 1);
  assert(D.mix(f)[1] >= 0.6, 'five likes should make a bubble');
  assert(Math.abs(D.mix(f).reduce((a, b) => a + b, 0) - 1) < 1e-9);
  let hits = 0; for (let i = 0; i < 1000; i++) hits += D.nextTopic(f, rand) === 1;
  assert(hits >= 550, `bubble topic picked ${hits}/1000`);
  D.breakBubble(f); assert(Math.max(...D.mix(f)) <= 0.3);
  const g = D.newFeed(); for (let t = 0; t < 6; t++) for (let k = 0; k < 9; k++) D.skip(g, t);
  assert(D.mix(g).every(Number.isFinite));
  for (let i = 0; i < 50; i++) { const t = D.nextTopic(g, rand); assert(t >= 0 && t < 6); }
  assert(!Object.values(D.POSTS).flat().some(t => /cucumber|timun/i.test(t.en + t.ms)), 'no posts about pranks that scare animals');
}

// --- real-or-ai.html ---
{
  const R = logic('real-or-ai.html', ['IMAGES', 'pickRounds', 'NO_CLUE']);
  assert.equal(R.IMAGES.filter(x => x.ai).length, 6);
  assert.equal(R.IMAGES.filter(x => !x.ai).length, 6);
  R.IMAGES.forEach(x => { assert(exists(x.file), `missing ${x.file}`); assert(x.credit, x.file); bothLang(x.clue, `${x.file} clue`); });
  assert(R.IMAGES.filter(x => x.ai && x.clue === R.NO_CLUE).length <= 2, 'at most 2 no-clue AI pictures');
  // AI clues must point at real AI artefacts, not things real photos also have
  const clue = f => R.IMAGES.find(x => x.file === f).clue.en;
  assert(/not a photo/i.test(clue('img/cat-2.jpg')), 'cat-2 clue: say it is not a photo at all');
  assert(!/trunk/i.test(clue('img/street-1.jpg')) && /top right/i.test(clue('img/street-1.jpg')), 'street-1 clue: the melting buildings');
  const size = R.IMAGES.reduce((a, x) => a + fs.statSync(path.join(__dirname, x.file)).size, 0);
  assert(size <= 5 * 1024 * 1024, `img/ too big: ${size}`);
  for (let i = 0; i < 100; i++) {
    const r = R.pickRounds(rand);
    assert.equal(r.length, 10); assert.equal(r.filter(x => x.ai).length, 5); assert.equal(new Set(r).size, 10);
  }
}

console.log('all checks passed');
