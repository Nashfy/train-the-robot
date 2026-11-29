const fs = require('fs'), vm = require('vm'), assert = require('assert');
const html = fs.readFileSync(__dirname + '/train-the-robot.html', 'utf8');
const code = html.match(/<script id="learner">([\s\S]*?)<\/script>/)[1];
const L = vm.runInNewContext(code + '\n;({truth,train,score,makeRound1,ROUND2_TRAIN,ROUND2_TEST,ROUND3_CARDS,ROUND3_GOOD,round1Note,round3Hint,ROUND4_TRAIN,ROUND4_TEST})');
const lab = xs => xs.map(x => [x, L.truth(x)]);
const guess = (p, x) => (p(x) >= 0.5 ? 0 : 1);

// Round 1: correctly labelled teach set always gives 6/6
let seed = 1; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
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
assert.equal(L.round1Note(t, t.map((x, i) => i ? L.truth(x) : 1 - L.truth(x))), 'Robo copies whatever you teach it, even mistakes.');

// Round 3 hint after a miss: wrong label > some pattern-breakers > none
const P = ix => ix.map(i => [i, L.truth(L.ROUND3_CARDS[i])]);
assert.equal(L.round3Hint(P([1, 3, 5])), 'Those looked just like before… try mixing it up!');
assert.equal(L.round3Hint(P([0, 1, 4])), 'Good idea! I need even more that break the pattern.');
assert.equal(L.round3Hint(P([0, 3, 5])), 'Good idea! I need even more that break the pattern.');
assert.equal(L.round3Hint([[0, 0], [2, 1], [4, 0]]), 'Check the faces — smiling means Friendly!');

// Round 4: exactly 3 wrong labels; with them Robo scores <= 2/6, fixed it scores 6/6
assert.equal(L.ROUND4_TRAIN.length, 8);
assert.equal(L.ROUND4_TRAIN.filter(([x, y]) => y !== L.truth(x)).length, 3);
assert(L.score(L.train(L.ROUND4_TRAIN), L.ROUND4_TEST) <= 2);
assert.equal(L.score(L.train(lab(L.ROUND4_TRAIN.map(([x]) => x))), L.ROUND4_TEST), 6);

// UI script must at least parse (catches typos after wording edits)
const ui = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
assert(ui.length >= 1, 'UI script missing');
ui.forEach(src => new vm.Script(src));

// Offline: nothing external
assert(!/(src|href)\s*=\s*["']?(https?:)?\/\//i.test(html), 'external src/href');
assert(!/@import|url\(\s*["']?https?:/i.test(html), 'external css');

console.log('all checks passed');
