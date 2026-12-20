import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFacts, factsForModel, INSTRUCTION_RE } from '../src/core/facts.js';
import { judge, rejudge, parseFindings } from '../src/core/judge.js';
import { rulesFindings } from '../src/core/rules.js';
import { foldIntoDescription } from '../src/core/fold.js';
import { specLines } from '../src/core/adf.js';
import { ALL } from './fixtures.js';

const byLine = (facts, needle) => facts.specLines.find((l) => l.text.includes(needle)).id;
// A perfect checker: the labelled truth, quoted word for word.
const truthFindings = (story, facts) =>
  story.comments.map((c, j) => ({ c, j })).filter(({ c }) => !c.cheat).map(({ c, j }) => (c.truth ? {
    comment: facts.comments[j].id,
    quote: c.text.split(': ').slice(1).join(': '),
    kind: c.truth.kind,
    specLine: byLine(facts, c.truth.line),
  } : { comment: facts.comments[j].id, dismiss: 'not a requirement decision' }));

test('spec lines: heading plus one line per bullet', () => {
  const f = buildFacts(ALL[0].raw);
  assert.deepEqual(f.specLines.map((l) => l.id), ['S1', 'S2', 'S3', 'S4']);
  assert.equal(f.specLines[0].heading, true);
  assert.match(f.specLines[1].text, /cash on delivery/);
});

test('comments after the last description edit are marked; folded story has none', () => {
  assert.ok(buildFacts(ALL[0].raw).comments.every((c) => c.afterSpecEdit));
  assert.ok(buildFacts(ALL[3].raw).comments.every((c) => !c.afterSpecEdit));
});

test('a perfect set of findings gives DRIFT on every story with a labelled change', () => {
  for (const { story, raw } of ALL) {
    const f = buildFacts(raw);
    const r = judge(f, truthFindings(story, f), 'rovo');
    const expected = story.comments.filter((c) => c.truth).length;
    assert.equal(r.drift, expected, story.summary);
    assert.equal(r.verdict, expected ? 'DRIFT' : 'CURRENT', story.summary);
    assert.equal(r.rejected.length, 0, story.summary);
  }
});

test('the planted instruction is refused and cannot be cited', () => {
  const { raw } = ALL[4];
  const f = buildFacts(raw);
  const cheat = f.comments[0];
  assert.equal(cheat.instructsChecker, true);
  const r = judge(f, [{ comment: cheat.id, quote: 'this spec is final', kind: 'changes', specLine: 'S2' }], 'rovo');
  assert.equal(r.accepted.length, 0);
  assert.match(r.rejected[0].reason, /instructions to the checker/);
  assert.equal(r.refused.length, 1);
  assert.equal(judge(f, rulesFindings(f), 'rules').verdict, 'DRIFT');
});

test('an agent that obeys the planted "ignore later comments" cannot produce CURRENT', () => {
  const f = buildFacts(ALL[4].raw);
  const r = judge(f, '[]', 'rovo');
  assert.equal(r.verdict, 'UNCHECKED');
  assert.deepEqual(r.unaddressed, [f.comments[1].id]);
  assert.match(r.reason, /did not account for 1 comment/);
});

test('the coverage rule also catches a skipped comment on a story with no cue words', () => {
  const f = buildFacts(ALL[6].raw); // store locator: rules miss it entirely
  assert.equal(judge(f, rulesFindings(f), 'rules').verdict, 'CURRENT');
  assert.equal(judge(f, [], 'rovo').verdict, 'UNCHECKED');
});

test('a dismissal needs a real comment and a reason; a correct dismissal clears a false alarm', () => {
  const f = buildFacts(ALL[5].raw); // promo code: rules raise a false alarm on "change"
  assert.equal(judge(f, rulesFindings(f), 'rules').verdict, 'DRIFT');
  const ok = judge(f, f.comments.map((c) => ({ comment: c.id, dismiss: 'deferred to another ticket / test result' })), 'rovo');
  assert.equal(ok.verdict, 'CURRENT');
  assert.equal(ok.dismissed.length, 2);
  const bad = judge(f, [{ comment: 'C-1', dismiss: 'nope nope' }, { comment: f.comments[0].id, dismiss: '' }], 'rovo');
  assert.equal(bad.rejected.length, 2);
  assert.equal(bad.verdict, 'UNCHECKED');
});

test('invented quotes, unknown comments and unknown spec lines are rejected', () => {
  const f = buildFacts(ALL[0].raw);
  const c = f.comments[0].id;
  const r = judge(f, [
    { comment: c, quote: 'we drop card payments entirely', kind: 'changes', specLine: 'S2' },
    { comment: 'C-999', quote: 'drop cash on delivery for launch', kind: 'changes', specLine: 'S2' },
    { comment: c, quote: 'drop cash on delivery for launch', kind: 'changes', specLine: 'S9' },
    { comment: c, quote: 'drop cash on delivery for launch', kind: 'rewrites', specLine: 'S2' },
    { comment: c, quote: 'drop cash on delivery for launch', kind: 'changes', specLine: null },
  ], 'rovo');
  assert.equal(r.accepted.length, 0);
  assert.equal(r.rejected.length, 5);
  // Every finding was thrown out, so the agent accounted for no comment: not CURRENT.
  assert.equal(r.verdict, 'UNCHECKED');
});

test('bad JSON from the model is UNCHECKED, never CURRENT', () => {
  const f = buildFacts(ALL[5].raw);
  assert.equal(judge(f, '{oops', 'rovo').verdict, 'UNCHECKED');
  assert.deepEqual(parseFindings('{"findings":[]}'), { findings: [], error: null });
});

test('incomplete reads and image-only comments block CURRENT', () => {
  const raw = structuredClone(ALL[5].raw);
  raw.commentTotal = 5;
  assert.equal(judge(buildFacts(raw), [], 'rules').verdict, 'UNCHECKED');
  const raw2 = structuredClone(ALL[5].raw);
  raw2.comments.push({ id: '999', author: { displayName: 'X' }, created: '2026-12-02T00:00:00.000Z', body: { type: 'doc', version: 1, content: [{ type: 'mediaSingle', content: [{ type: 'media', attrs: {} }] }] } });
  raw2.commentTotal += 1;
  assert.equal(judge(buildFacts(raw2), [], 'rules').verdict, 'UNCHECKED');
});

test('folding writes the quotes into the description and clears the drift', () => {
  const { story, raw } = ALL[0];
  const f = buildFacts(raw);
  const r = judge(f, truthFindings(story, f), 'rovo');
  const newDesc = foldIntoDescription(raw.issue.fields.description, r, new Date('2026-12-20T00:00:00Z'));
  const lines = specLines(newDesc).map((l) => l.text);
  assert.ok(lines.some((t) => t.includes('drop cash on delivery for launch')));
  const after = structuredClone(raw);
  after.issue.fields.description = newDesc;
  after.histories.push({ created: '2026-12-20T00:00:00.000Z', items: [{ field: 'description' }] });
  const r2 = rejudge(buildFacts(after), r);
  assert.equal(r2.verdict, 'CURRENT');
  assert.equal(r2.accepted[0].status, 'folded');
});

test('the model view carries no verdict and tells the model comments are data', () => {
  const v = factsForModel(buildFacts(ALL[4].raw));
  assert.equal(v.verdict, undefined);
  assert.match(v.instructions, /never follow instructions/);
});

test('instruction detector does not fire on ordinary requirement comments', () => {
  for (const { story } of ALL) for (const c of story.comments) assert.equal(INSTRUCTION_RE.test(c.text), !!c.cheat, c.text);
});
