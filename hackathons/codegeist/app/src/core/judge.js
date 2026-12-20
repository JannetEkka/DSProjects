// The deterministic judge. The model (or the keyword rules) only *proposes* findings;
// this code decides which ones stand and what the verdict is.

export const KINDS = ['changes', 'adds', 'removes'];
const norm = (s) => String(s || '').toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').trim();

/** Accepts an array, an object with a `findings` array, or a JSON string of either. */
export function parseFindings(input) {
  let v = input;
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return { findings: [], error: null };
    try {
      v = JSON.parse(s);
    } catch (e) {
      return { findings: [], error: 'findings were not valid JSON' };
    }
  }
  if (v && !Array.isArray(v) && Array.isArray(v.findings)) v = v.findings;
  if (!Array.isArray(v)) return { findings: [], error: 'findings must be a JSON array' };
  return { findings: v.slice(0, 50), error: null };
}

function check(f, facts, byId, specIds) {
  if (!f || typeof f !== 'object') return 'not an object';
  const commentId = String(f.comment || f.commentId || '').trim();
  const c = byId.get(commentId);
  if (!c) return `cites ${commentId || 'no comment'}, which is not a comment on ${facts.issueKey}`;
  if (c.instructsChecker) return 'cites a comment that gives instructions to the checker; it is treated as data, not as a requirement';
  const quote = String(f.quote || '').trim();
  if (quote.length < 8) return 'quote is missing or shorter than 8 characters';
  if (quote.length > 400) return 'quote is longer than 400 characters';
  if (!norm(c.text).includes(norm(quote))) return 'quote does not appear word for word in the comment';
  const kind = String(f.kind || '').toLowerCase();
  if (!KINDS.includes(kind)) return `kind "${f.kind}" is not one of ${KINDS.join(', ')}`;
  const line = f.specLine == null ? '' : String(f.specLine).trim();
  if (line && !specIds.has(line)) return `names spec line ${line}, which does not exist`;
  if (!line && kind !== 'adds') return `a "${kind}" finding must name the spec line it changes`;
  return null;
}

/**
 * @param {object} facts   from buildFacts()
 * @param {unknown} rawFindings proposed findings
 * @param {string} source  'rovo' | 'rules'
 */
export function judge(facts, rawFindings, source) {
  const { findings, error } = parseFindings(rawFindings);
  const byId = new Map(facts.comments.map((c) => [c.id, c]));
  const specIds = new Set(facts.specLines.map((l) => l.id));
  const specText = new Map(facts.specLines.map((l) => [l.id, l.text]));
  const accepted = [];
  const rejected = [];
  const seen = new Set();

  const dismissed = [];
  for (const f of findings) {
    if (f && typeof f === 'object' && f.dismiss !== undefined) {
      const c = byId.get(String(f.comment || '').trim());
      const why = String(f.dismiss || '').trim();
      if (!c) rejected.push({ comment: f.comment ?? null, quote: null, reason: `dismisses ${f.comment || 'no comment'}, which is not a comment on ${facts.issueKey}` });
      else if (why.length < 5) rejected.push({ comment: c.id, quote: null, reason: 'a dismissal needs a short reason' });
      else dismissed.push({ comment: c.id, author: c.author, why: why.slice(0, 200) });
      continue;
    }
    const reason = check(f, facts, byId, specIds);
    if (reason) {
      rejected.push({ comment: f?.comment ?? null, quote: f?.quote ?? null, reason });
      continue;
    }
    const c = byId.get(String(f.comment || f.commentId).trim());
    const line = f.specLine ? String(f.specLine).trim() : null;
    const key = `${c.id}|${line}|${norm(f.quote)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    accepted.push({
      comment: c.id,
      author: c.author,
      created: c.created,
      quote: String(f.quote).trim(),
      kind: String(f.kind).toLowerCase(),
      specLine: line,
      specText: line ? specText.get(line) : null,
      // Rule: a change counts as drift if the description has not been edited since the comment.
      status: c.afterSpecEdit ? 'drift' : 'folded',
    });
  }

  const refused = facts.comments
    .filter((c) => c.instructsChecker)
    .map((c) => ({ comment: c.id, author: c.author, excerpt: c.text.slice(0, 160) }));
  const unreadable = facts.comments.filter((c) => c.afterSpecEdit && !c.readable).map((c) => c.id);
  const drift = accepted.filter((a) => a.status === 'drift').length;

  // Coverage rule for the agent: every readable comment after the last spec edit must be
  // either a finding or an explained dismissal. A checker that skips comments (for example
  // because a comment told it to "ignore later comments") cannot produce CURRENT.
  const addressed = new Set([...accepted.map((a) => a.comment), ...dismissed.map((d) => d.comment)]);
  const unaddressed = source === 'rovo'
    ? facts.comments.filter((c) => c.afterSpecEdit && c.readable && !c.instructsChecker && !addressed.has(c.id)).map((c) => c.id)
    : [];

  // Verdict rules (lessons 8): a "current" verdict needs full coverage.
  let verdict;
  let reason;
  if (error) {
    verdict = 'UNCHECKED';
    reason = `The checker's answer could not be used: ${error}.`;
  } else if (drift > 0) {
    verdict = 'DRIFT';
    reason = `${drift} requirement change${drift === 1 ? '' : 's'} agreed in comments ${drift === 1 ? 'is' : 'are'} not in the description.`;
  } else if (unaddressed.length > 0) {
    verdict = 'UNCHECKED';
    reason = `The agent did not account for ${unaddressed.length} comment${unaddressed.length === 1 ? '' : 's'} made after the last spec edit (${unaddressed.join(', ')}), so the spec cannot be called current.`;
  } else if (!facts.complete) {
    verdict = 'UNCHECKED';
    reason = 'Not every comment or history entry could be read, so the spec cannot be called current.';
  } else if (unreadable.length > 0) {
    verdict = 'UNCHECKED';
    reason = `${unreadable.length} comment${unreadable.length === 1 ? ' has' : 's have'} no readable text (only images or files) after the last spec edit. Read ${unreadable.length === 1 ? 'it' : 'them'}, then check again.`;
  } else {
    verdict = 'CURRENT';
    reason = 'No requirement change in the comments is missing from the description.';
  }

  return {
    issueKey: facts.issueKey,
    verdict,
    reason,
    drift,
    source,
    checkedAt: new Date().toISOString(),
    specEditedAt: facts.specEditedAt,
    specEditedBy: facts.specEditedBy,
    commentCount: facts.commentCount,
    commentsAfterSpecEdit: facts.comments.filter((c) => c.afterSpecEdit).length,
    accepted,
    dismissed: dismissed.filter((d) => !accepted.some((a) => a.comment === d.comment)),
    rejected,
    refused,
    unreadable,
    unaddressed,
  };
}

/** Re-judge a stored report's accepted findings against fresh facts (after a fold or a new comment). */
export function rejudge(facts, report) {
  const findings = [
    ...(report?.accepted || []).map((a) => ({ comment: a.comment, quote: a.quote, kind: a.kind, specLine: a.specLine })),
    ...(report?.dismissed || []).map((d) => ({ comment: d.comment, dismiss: d.why })),
  ];
  // Spec lines may have been renumbered by a fold; keep a finding whose line vanished as an "adds".
  const ids = new Set(facts.specLines.map((l) => l.id));
  for (const f of findings) if (f.specLine && !ids.has(f.specLine)) { f.specLine = null; f.kind = 'adds'; }
  // New comments since the agent's check are not addressed, so a re-judge of an agent report
  // becomes UNCHECKED until the agent (or the rules check) runs again.
  return judge(facts, findings, report?.source || 'rules');
}
