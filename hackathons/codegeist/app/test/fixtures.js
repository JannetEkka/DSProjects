// Builds fake Jira REST responses from the demo stories, with realistic timestamps.
import { docFromLines } from '../src/core/adf.js';
import { STORIES } from '../src/seed-data.js';

export function rawFor(story, i = 0) {
  const t0 = Date.parse('2026-12-01T09:00:00.000Z') + i * 3600_000;
  const at = (min) => new Date(t0 + min * 60_000).toISOString();
  const comments = story.comments.map((c, j) => ({
    id: String(10000 + i * 10 + j),
    author: { displayName: c.text.split(':')[0].replace(/\s*\(.*\)/, '') },
    created: at(10 + j * 10),
    body: docFromLines([c.text]),
  }));
  const histories = [];
  let description = docFromLines(story.spec);
  if (story.foldedSpec) {
    description = docFromLines(story.foldedSpec);
    histories.push({ created: at(10 + story.comments.length * 10 + 5), author: { displayName: 'Priya' }, items: [{ field: 'description', fieldId: 'description' }] });
  }
  return {
    issue: { key: `DEMO-${i + 1}`, fields: { summary: story.summary, description, created: at(0), status: { name: 'In Progress' }, creator: { displayName: 'Priya' } } },
    comments,
    commentTotal: comments.length,
    histories,
    changelogComplete: true,
  };
}

export const ALL = STORIES.map((s, i) => ({ story: s, raw: rawFor(s, i) }));
