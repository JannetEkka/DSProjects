// Every Jira REST call the app makes. Reads and description edits run as the user,
// so Jira's own permissions apply; nothing here decides drift.
import api, { route } from '@forge/api';

export const PROPERTY = 'spec-drift';
const KEY_RE = /^[A-Z][A-Z0-9_]{0,30}-\d{1,9}$/;

export function cleanKey(...candidates) {
  for (const c of candidates) {
    if (typeof c !== 'string') continue;
    const k = c.trim().toUpperCase();
    if (KEY_RE.test(k)) return k;
    const m = k.match(/[A-Z][A-Z0-9_]{0,30}-\d{1,9}/); // e.g. a pasted issue URL
    if (m) return m[0];
  }
  throw new Error('I need a Jira issue key such as SHOP-12.');
}

async function body(res, what) {
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`${what} failed: Jira returned ${res.status}${text ? ` (${text.slice(0, 200)})` : ''}`);
  }
  return res.status === 204 ? null : res.json();
}

export async function loadRaw(issueKey) {
  const jira = api.asUser();
  const issue = await body(
    await jira.requestJira(route`/rest/api/3/issue/${issueKey}?fields=summary,description,created,creator,reporter,status`),
    `Reading ${issueKey}`,
  );

  const comments = [];
  let commentTotal = 0;
  for (let startAt = 0; startAt < 1000; startAt += 100) {
    const page = await body(
      await jira.requestJira(route`/rest/api/3/issue/${issueKey}/comment?startAt=${startAt}&maxResults=100&orderBy=created`),
      `Reading comments on ${issueKey}`,
    );
    comments.push(...(page.comments || []));
    commentTotal = page.total ?? comments.length;
    if (comments.length >= commentTotal || !(page.comments || []).length) break;
  }

  const histories = [];
  let changelogComplete = false;
  for (let startAt = 0; startAt < 2000; startAt += 100) {
    const page = await body(
      await jira.requestJira(route`/rest/api/3/issue/${issueKey}/changelog?startAt=${startAt}&maxResults=100`),
      `Reading the history of ${issueKey}`,
    );
    histories.push(...(page.values || []));
    if (page.isLast || !(page.values || []).length || histories.length >= (page.total ?? 0)) { changelogComplete = true; break; }
  }

  return { issue, comments, commentTotal, histories, changelogComplete };
}

export async function readReport(issueKey) {
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/properties/${PROPERTY}`);
  if (res.status === 404) return null;
  const data = await body(res, `Reading the Spec Drift result on ${issueKey}`);
  return data?.value ?? null;
}

export async function saveReport(issueKey, report) {
  // Issue properties are capped at 32 KB; keep the stored copy small.
  const slim = { ...report, rejected: report.rejected.slice(0, 20), refused: report.refused.slice(0, 10) };
  await body(
    await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/properties/${PROPERTY}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(slim),
    }),
    `Saving the Spec Drift result on ${issueKey}`,
  );
}

export async function updateDescription(issueKey, description) {
  await body(
    await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: { description } }),
    }),
    `Updating the description of ${issueKey}`,
  );
}

// --- Demo seeder only ---

export async function pickIssueType(projectKey) {
  const data = await body(
    await api.asUser().requestJira(route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes?maxResults=50`),
    `Reading issue types for ${projectKey}`,
  );
  const types = (data.issueTypes || data.values || []).filter((t) => !t.subtask);
  return types.find((t) => t.name === 'Story') || types.find((t) => t.name === 'Task') || types[0] || null;
}

export async function createIssue(projectKey, issueTypeId, summary, description, labels) {
  return body(
    await api.asUser().requestJira(route`/rest/api/3/issue`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: { project: { key: projectKey }, issuetype: { id: issueTypeId }, summary, description, labels } }),
    }),
    `Creating "${summary}"`,
  );
}

export async function addComment(issueKey, text) {
  return body(
    await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] } }),
    }),
    `Commenting on ${issueKey}`,
  );
}
