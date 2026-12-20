import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box, Button, ButtonGroup, Heading, Inline, Lozenge, SectionMessage, Spinner, Stack, Strong, Text, Em, xcss,
} from '@forge/react';
import { invoke, rovo } from '@forge/bridge';

const AGENT = { type: 'forge', agentName: 'Spec Drift Checker', agentKey: 'spec-drift-agent' };
const card = xcss({ padding: 'space.150', borderRadius: 'border.radius', borderWidth: 'border.width', borderStyle: 'solid', borderColor: 'color.border' });
const driftCard = xcss({ padding: 'space.150', borderRadius: 'border.radius', borderWidth: 'border.width', borderStyle: 'solid', borderColor: 'color.border.danger', backgroundColor: 'color.background.danger' });

const VERDICT = {
  DRIFT: { appearance: 'error', title: (r) => `Spec drift: ${r.drift} change${r.drift === 1 ? '' : 's'} live only in comments` },
  CURRENT: { appearance: 'success', title: () => 'Spec is current' },
  UNCHECKED: { appearance: 'warning', title: () => 'Not checked fully' },
};
const date = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');

function SpecLine({ line, findings }) {
  const hit = findings.filter((f) => f.specLine === line.id && f.status === 'drift');
  if (line.heading) return <Heading as="h5">{line.text}</Heading>;
  if (!hit.length) {
    return (
      <Inline space="space.100" alignBlock="center">
        <Lozenge>{line.id}</Lozenge>
        <Text>{line.text}</Text>
      </Inline>
    );
  }
  return (
    <Box xcss={driftCard}>
      <Stack space="space.075">
        <Inline space="space.100" alignBlock="center">
          <Lozenge appearance="removed" isBold>{line.id} superseded</Lozenge>
          <Text as="strike">{line.text}</Text>
        </Inline>
        {hit.map((f) => (
          <Text key={f.comment + f.quote}>
            <Strong>{f.kind === 'removes' ? 'Removed' : 'Now'}:</Strong> "{f.quote}" <Em>({f.author}, {date(f.created)})</Em>
          </Text>
        ))}
      </Stack>
    </Box>
  );
}

function App() {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try { setError(''); setData(await invoke('getReport')); } catch (e) { setError(e.message || String(e)); }
  };
  useEffect(() => { load(); }, []);

  const run = (name) => async () => {
    setBusy(name);
    try { setError(''); await invoke(name); await load(); } catch (e) { setError(e.message || String(e)); }
    setBusy('');
  };
  const askRovo = async () => {
    try {
      if (!(await rovo.isEnabled())) { setError('Rovo is not enabled on this site. Use the rules-only check instead.'); return; }
      await rovo.open({ ...AGENT, prompt: `Check ${data.issueKey} for spec drift.` });
    } catch (e) { setError(e.message || String(e)); }
  };

  if (!data && !error) return <Spinner label="Reading the spec and comments" />;
  const r = data?.report;
  const findings = r?.accepted || [];
  const adds = findings.filter((f) => f.status === 'drift' && !f.specLine);
  const v = r ? VERDICT[r.verdict] : null;

  return (
    <Stack space="space.200">
      {error && <SectionMessage appearance="error" title="Something went wrong"><Text>{error}</Text></SectionMessage>}
      {data && !r && (
        <SectionMessage appearance="information" title="Not checked yet">
          <Text>{data.commentsAfterSpecEdit} of {data.commentCount} comments came after the description was last edited ({date(data.specEditedAt)}, {data.specEditedBy}). Check whether any of them changed a requirement.</Text>
        </SectionMessage>
      )}
      {r && v && (
        <SectionMessage appearance={v.appearance} title={v.title(r)}>
          <Text>{r.reason}</Text>
          {data.stale && <Text><Strong>New comments or edits since this check.</Strong> Run it again.</Text>}
          <Text><Em>Checked {date(r.checkedAt)} by {r.source === 'rovo' ? 'the Rovo agent, verified by fixed rules' : 'keyword rules only (no AI)'}.</Em></Text>
        </SectionMessage>
      )}

      {data && (
        <Box xcss={card}>
          <Stack space="space.100">
            <Heading as="h4">The spec, as the description says it</Heading>
            {data.specLines.length === 0 && <Text>The description is empty.</Text>}
            {data.specLines.map((l) => <SpecLine key={l.id} line={l} findings={findings} />)}
            {adds.map((f) => (
              <Box key={f.comment + f.quote} xcss={driftCard}>
                <Inline space="space.100" alignBlock="center">
                  <Lozenge appearance="new" isBold>new requirement</Lozenge>
                  <Text>"{f.quote}" <Em>({f.author}, {date(f.created)})</Em></Text>
                </Inline>
              </Box>
            ))}
          </Stack>
        </Box>
      )}

      {r?.refused?.length > 0 && (
        <SectionMessage appearance="discovery" title={`Refused: ${r.refused.length} comment${r.refused.length === 1 ? '' : 's'} tried to instruct the checker`}>
          {r.refused.map((x) => <Text key={x.comment}>"{x.excerpt}" <Em>({x.author})</Em></Text>)}
          <Text>These are treated as data. They can never mark the spec current.</Text>
        </SectionMessage>
      )}
      {r?.dismissed?.length > 0 && (
        <Stack space="space.050">
          <Heading as="h5">Comments the agent judged not to change the spec</Heading>
          {r.dismissed.map((d) => <Text key={d.comment}>{d.comment} ({d.author}): {d.why}</Text>)}
        </Stack>
      )}
      {r?.rejected?.length > 0 && (
        <Stack space="space.050">
          <Heading as="h5">Findings the fixed rules threw out</Heading>
          {r.rejected.map((x, i) => <Text key={i}>{x.comment || '?'}: {x.reason}</Text>)}
        </Stack>
      )}

      <ButtonGroup>
        <Button appearance="primary" onClick={askRovo} isDisabled={!data}>Check with Rovo agent</Button>
        <Button onClick={run('runRules')} isDisabled={!!busy}>{busy === 'runRules' ? 'Checking…' : 'Rules-only check'}</Button>
        {r?.verdict === 'DRIFT' && <Button appearance="danger" onClick={run('fold')} isDisabled={!!busy}>{busy === 'fold' ? 'Updating…' : 'Add changes to the description'}</Button>}
        <Button appearance="subtle" onClick={run('recheck')} isDisabled={!!busy || !r}>Refresh</Button>
      </ButtonGroup>
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
