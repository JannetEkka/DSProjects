// Atlassian Document Format (ADF) helpers. Pure functions, no Forge imports.

const BLOCKS = new Set(['paragraph', 'heading', 'blockquote', 'codeBlock', 'panel', 'listItem', 'tableCell', 'tableHeader']);

/** Plain text of any ADF node (or of a plain string, for old API responses). */
export function adfToText(node) {
  if (node == null) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(adfToText).join('');
  switch (node.type) {
    case 'text': return node.text || '';
    case 'hardBreak': return '\n';
    case 'mention': return node.attrs?.text || '@someone';
    case 'emoji': return node.attrs?.text || node.attrs?.shortName || '';
    case 'inlineCard':
    case 'blockCard': return node.attrs?.url || '';
    case 'date': return node.attrs?.timestamp ? new Date(Number(node.attrs.timestamp)).toISOString().slice(0, 10) : '';
    case 'status': return node.attrs?.text || '';
    case 'mediaSingle':
    case 'mediaGroup':
    case 'media': return '';
    default: {
      const inner = adfToText(node.content || []);
      return BLOCKS.has(node.type) ? inner.trim() + '\n' : inner;
    }
  }
}

/** True when the node holds an image or file but no words. */
export function hasMedia(node) {
  if (!node || typeof node !== 'object') return false;
  if (node.type === 'media' || node.type === 'mediaSingle' || node.type === 'mediaGroup') return true;
  return Array.isArray(node.content) && node.content.some(hasMedia);
}

/**
 * Split a description into numbered spec lines S1..Sn: one per paragraph,
 * heading or list item. Headings are kept so a reader can see the structure.
 */
export function specLines(description) {
  const lines = [];
  const push = (text, isHeading = false) => {
    const t = (text || '').replace(/\s+/g, ' ').trim();
    if (t) lines.push({ id: `S${lines.length + 1}`, text: t, heading: isHeading });
  };
  const walk = (node) => {
    if (!node) return;
    if (node.type === 'bulletList' || node.type === 'orderedList') {
      for (const item of node.content || []) {
        // A list item's own paragraphs form one line; nested lists become their own lines.
        const own = (item.content || []).filter((c) => c.type !== 'bulletList' && c.type !== 'orderedList');
        push(adfToText(own));
        (item.content || []).filter((c) => c.type === 'bulletList' || c.type === 'orderedList').forEach(walk);
      }
      return;
    }
    if (node.type === 'heading') return push(adfToText(node.content || []), true);
    if (node.type === 'paragraph' || node.type === 'blockquote' || node.type === 'codeBlock') return push(adfToText(node.content || []));
    if (node.type === 'doc' || node.type === 'panel' || node.type === 'expand' || node.type === 'layoutSection' || node.type === 'layoutColumn') {
      (node.content || []).forEach(walk);
      return;
    }
    push(adfToText(node));
  };
  if (typeof description === 'string') description.split(/\n+/).forEach((l) => push(l));
  else walk(description);
  return lines;
}

/** Build a small ADF document from plain paragraphs (used by the demo seeder). */
export function docFromLines(blocks) {
  const content = [];
  for (const b of blocks) {
    if (typeof b === 'string') content.push({ type: 'paragraph', content: [{ type: 'text', text: b }] });
    else if (b.heading) content.push({ type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: b.heading }] });
    else if (b.bullets) {
      content.push({
        type: 'bulletList',
        content: b.bullets.map((t) => ({ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: t }] }] })),
      });
    }
  }
  return { type: 'doc', version: 1, content };
}
