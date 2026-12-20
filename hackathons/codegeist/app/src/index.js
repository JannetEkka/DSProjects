// Entry points: Rovo actions (also exposed as MCP tools) and the UI resolver.
import Resolver from '@forge/resolver';
import { buildFacts, factsForModel } from './core/facts.js';
import { judge, rejudge } from './core/judge.js';
import { rulesFindings } from './core/rules.js';
import { foldIntoDescription } from './core/fold.js';
import { docFromLines } from './core/adf.js';
import { STORIES, SEED_LABEL } from './seed-data.js';
import * as jira from './jira.js';

async function facts(issueKey) {
  return buildFacts(await jira.loadRaw(issueKey));
}

function isStale(report, f) {
  return !!report && (report.commentCount !== f.commentCount || report.specEditedAt !== f.specEditedAt);
}

/** What the agent hears back after a submission: the code's verdict, not the model's. */
function forAgent(report) {
  return {
    verdict: report.verdict,
    reason: report.reason,
    driftCount: report.drift,
    acceptedFindings: report.accepted.map(({ comment, author, quote, kind, specLine, status }) => ({ comment, author, quote, kind, specLine, status })),
    dismissedComments: report.dismissed,
    rejectedFindings: report.rejected,
    refusedComments: report.refused,
    unaddressedComments: report.unaddressed,
    note: 'Report this verdict exactly. Do not call the spec current unless verdict is CURRENT.',
  };
}

async function fold(issueKey) {
  const raw = await jira.loadRaw(issueKey);
  const before = buildFacts(raw);
  const report = await jira.readReport(issueKey);
  if (!report) return { ok: false, message: `${issueKey} has not been checked yet. Run a check first.` };
  const current = rejudge(before, report);
  if (current.verdict !== 'DRIFT') return { ok: false, message: `Nothing to fold: ${current.reason}`, report: current };
  await jira.updateDescription(issueKey, foldIntoDescription(raw.issue.fields.description, current));
  const after = rejudge(await facts(issueKey), current);
  await jira.saveReport(issueKey, after);
  return { ok: true, message: `Added ${current.drift} change(s) to the description of ${issueKey}. New verdict: ${after.verdict}.`, report: after };
}

// ---------- Rovo actions / MCP tools ----------

export async function getSpecFacts(payload) {
  const issueKey = jira.cleanKey(payload?.issueKey, payload?.context?.jira?.issueKey);
  return factsForModel(await facts(issueKey));
}

export async function submitDriftFindings(payload) {
  const issueKey = jira.cleanKey(payload?.issueKey, payload?.context?.jira?.issueKey);
  const f = await facts(issueKey);
  const report = judge(f, payload?.findings ?? '[]', 'rovo');
  await jira.saveReport(issueKey, report);
  return forAgent(report);
}

export async function getDriftReport(payload) {
  const issueKey = jira.cleanKey(payload?.issueKey, payload?.context?.jira?.issueKey);
  const [report, f] = await Promise.all([jira.readReport(issueKey), facts(issueKey)]);
  if (!report) return { issueKey, verdict: 'NOT_CHECKED', reason: 'No Spec Drift check has run on this issue yet.' };
  const fresh = rejudge(f, report);
  return { ...forAgent(fresh), stale: isStale(report, f), lastCheckedAt: report.checkedAt, lastSource: report.source };
}

export async function foldDriftIntoSpec(payload) {
  const issueKey = jira.cleanKey(payload?.issueKey, payload?.context?.jira?.issueKey);
  const r = await fold(issueKey);
  return { ok: r.ok, message: r.message, verdict: r.report?.verdict ?? null };
}

// ---------- UI resolver (issue panel and admin page) ----------

const resolver = new Resolver();
const panelKey = (context) => jira.cleanKey(context?.extension?.issue?.key);

resolver.define('getReport', async ({ context }) => {
  const issueKey = panelKey(context);
  const [report, f] = await Promise.all([jira.readReport(issueKey), facts(issueKey)]);
  return {
    issueKey,
    report,
    stale: isStale(report, f),
    specLines: f.specLines,
    commentCount: f.commentCount,
    commentsAfterSpecEdit: f.comments.filter((c) => c.afterSpecEdit).length,
    specEditedAt: f.specEditedAt,
    specEditedBy: f.specEditedBy,
  };
});

resolver.define('runRules', async ({ context }) => {
  const issueKey = panelKey(context);
  const f = await facts(issueKey);
  const report = judge(f, rulesFindings(f), 'rules');
  await jira.saveReport(issueKey, report);
  return report;
});

resolver.define('recheck', async ({ context }) => {
  // Re-applies the rules to the last accepted findings, e.g. after someone edits the description by hand.
  const issueKey = panelKey(context);
  const [report, f] = await Promise.all([jira.readReport(issueKey), facts(issueKey)]);
  if (!report) return null;
  const fresh = rejudge(f, report);
  await jira.saveReport(issueKey, fresh);
  return fresh;
});

resolver.define('fold', async ({ context }) => fold(panelKey(context)));

resolver.define('seed', async ({ payload }) => {
  const projectKey = String(payload?.projectKey || '').trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]{0,30}$/.test(projectKey)) throw new Error('Enter a project key, for example SCRUM.');
  const type = await jira.pickIssueType(projectKey);
  if (!type) throw new Error(`No issue type found in ${projectKey}.`);
  const created = [];
  for (const s of STORIES) {
    const issue = await jira.createIssue(projectKey, type.id, s.summary, docFromLines(s.spec), [SEED_LABEL]);
    for (const c of s.comments) await jira.addComment(issue.key, c.text);
    if (s.foldedSpec) await jira.updateDescription(issue.key, docFromLines(s.foldedSpec));
    created.push({ key: issue.key, summary: s.summary });
  }
  return { created, issueType: type.name };
});

export const resolverHandler = resolver.getDefinitions();
