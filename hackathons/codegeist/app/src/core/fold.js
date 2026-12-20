// Folds accepted drift findings into the description, as a dated section the team can edit.
// Code writes this text, not the model, so nothing is paraphrased.

const VERB = { changes: 'Changes', adds: 'Adds', removes: 'Removes' };

export function foldSection(report, today = new Date()) {
  const drift = (report.accepted || []).filter((a) => a.status === 'drift');
  const items = drift.map((a) => {
    const where = a.specLine ? ` ${a.specLine} ("${a.specText}")` : ' a new requirement';
    const date = String(a.created || '').slice(0, 10);
    return {
      type: 'listItem',
      content: [{
        type: 'paragraph',
        content: [
          { type: 'text', text: `${VERB[a.kind] || 'Changes'}${where}: `, marks: [{ type: 'strong' }] },
          { type: 'text', text: `"${a.quote}"` },
          { type: 'text', text: ` (${a.author}, ${date}, comment ${a.comment})`, marks: [{ type: 'em' }] },
        ],
      }],
    };
  });
  return [
    { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: `Changes agreed in comments (added by Spec Drift, ${today.toISOString().slice(0, 10)})` }] },
    { type: 'bulletList', content: items },
  ];
}

export function foldIntoDescription(description, report, today = new Date()) {
  const base = description && description.type === 'doc' ? description : { type: 'doc', version: 1, content: [] };
  return { ...base, version: 1, content: [...(base.content || []), ...foldSection(report, today)] };
}
