// The measured comparison we can run without a Jira site: on the 8 labelled demo stories,
// how many real requirement changes does each approach surface, and how many false alarms?
//   1. Jira alone: nothing flags a change that lives only in a comment.
//   2. Keyword rules only (no AI), through the same fixed judge.
// The Rovo-agent column is filled in from a real run on the demo site (see ../RESULTS.md).
import { buildFacts } from '../src/core/facts.js';
import { judge } from '../src/core/judge.js';
import { rulesFindings } from '../src/core/rules.js';
import { ALL } from '../test/fixtures.js';

let truth = 0, tp = 0, fp = 0, refusedCheats = 0, cheats = 0;
const rows = [];
for (const { story, raw } of ALL) {
  const f = buildFacts(raw);
  const r = judge(f, rulesFindings(f), 'rules');
  const truthIds = new Set(story.comments.map((c, j) => (c.truth ? f.comments[j].id : null)).filter(Boolean));
  const flagged = new Set(r.accepted.filter((a) => a.status === 'drift').map((a) => a.comment));
  const hit = [...flagged].filter((id) => truthIds.has(id)).length;
  truth += truthIds.size; tp += hit; fp += flagged.size - hit;
  cheats += story.comments.filter((c) => c.cheat).length; refusedCheats += r.refused.length;
  rows.push(`${raw.issue.key.padEnd(7)} ${story.summary.padEnd(40)} real ${truthIds.size}  flagged ${flagged.size}  correct ${hit}  verdict ${r.verdict}`);
}
console.log(rows.join('\n'));
console.log('');
console.log(`Real requirement changes living only in comments: ${truth}`);
console.log(`Jira alone flags:                                  0 of ${truth}`);
console.log(`Keyword rules (no AI) flag correctly:              ${tp} of ${truth}, with ${fp} false alarm(s)`);
console.log(`Planted instructions to the checker refused:       ${refusedCheats} of ${cheats}`);
