// Rules-only baseline: keyword cues, no model. Used for the with/without comparison
// and as the free "quick check" in the panel.

const CUES = /\b(instead|no longer|not required|not needed|drop|remove|removed|change|changed|rather than|also need|also needs|should now|must now|actually|from now on|replace|switch to|only)\b/i;
const STOP = new Set('the a an and or of to in on for with is are be it this that as by at from we our you your can will should must not no only also'.split(' '));
const tokens = (s) => String(s).toLowerCase().match(/[a-z0-9]+/g)?.filter((t) => t.length > 2 && !STOP.has(t)) || [];

export function rulesFindings(facts) {
  const out = [];
  for (const c of facts.comments) {
    if (!c.afterSpecEdit || !c.readable || c.instructsChecker) continue;
    const sentences = c.text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
    for (const s of sentences) {
      if (!CUES.test(s)) continue;
      const st = new Set(tokens(s));
      let best = null;
      let bestScore = 0;
      for (const l of facts.specLines) {
        const score = tokens(l.text).filter((t) => st.has(t)).length;
        if (score > bestScore) { best = l; bestScore = score; }
      }
      out.push({ comment: c.id, quote: s.slice(0, 400), kind: best ? 'changes' : 'adds', specLine: best ? best.id : null });
      break; // one finding per comment
    }
  }
  return out;
}
