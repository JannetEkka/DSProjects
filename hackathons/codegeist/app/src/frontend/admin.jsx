import React, { useState } from 'react';
import ForgeReconciler, { Button, Heading, Link, SectionMessage, Stack, Text, Textfield, Label } from '@forge/react';
import { invoke } from '@forge/bridge';

function App() {
  const [projectKey, setProjectKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const seed = async () => {
    setBusy(true); setError(''); setResult(null);
    try { setResult(await invoke('seed', { projectKey })); } catch (e) { setError(e.message || String(e)); }
    setBusy(false);
  };

  return (
    <Stack space="space.200">
      <Heading as="h2">Spec Drift: demo stories</Heading>
      <Text>Creates 8 short stories with comments in a project you choose, so you can try Spec Drift straight away. Six of them have a requirement change that lives only in a comment; one has a comment that tries to instruct the checker. They are labelled spec-drift-demo.</Text>
      <Label labelFor="projectKey">Project key</Label>
      <Textfield id="projectKey" name="projectKey" placeholder="SCRUM" value={projectKey} onChange={(e) => setProjectKey(e.target.value)} />
      <Button appearance="primary" onClick={seed} isDisabled={busy || !projectKey}>{busy ? 'Creating stories…' : 'Create demo stories'}</Button>
      {error && <SectionMessage appearance="error" title="Could not create the stories"><Text>{error}</Text></SectionMessage>}
      {result && (
        <SectionMessage appearance="success" title={`Created ${result.created.length} ${result.issueType} issues`}>
          {result.created.map((c) => <Text key={c.key}><Link href={`/browse/${c.key}`}>{c.key}</Link> {c.summary}</Text>)}
          <Text>Open one, click the Spec Drift button above the activity section, then run a check.</Text>
        </SectionMessage>
      )}
    </Stack>
  );
}

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
