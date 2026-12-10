// Builds Jannet's one general résumé (the one jannetekka.cv links) as a plain, ATS-friendly .docx:
// one column, no tables, no text in the page header, standard section names, plain "•" bullets.
// Jannet's fixes of 11-30: no "Founder" title, OpenServ facts, a short summary, plain skills,
// Zetaris, the Gen AI Academy Cohort 2 top 101 for SMT, and every live project under Projects.
// LibreOffice renders the PDF (see build_resumes.sh).
const fs = require('fs');
const {
  Document, Packer, Paragraph, TextRun, AlignmentType, ExternalHyperlink, LevelFormat, BorderStyle,
} = require('docx');

const OUT = process.argv[2] || require('path').join(__dirname, '..', 'resumes', 'Jannet_Ekka_Resume.docx');
const FONT = 'Calibri';
const SZ = 20;                       // 10 pt body
const PAGE_W = 11906, MARGIN = 720;  // A4, 1.27 cm margins
const RIGHT = PAGE_W - 2 * MARGIN;

function runs(parts, base = {}) {
  return parts.map(p => {
    if (typeof p === 'string') p = [p, {}];
    const [text, o] = p;
    const r = { text, font: FONT, size: o.size || base.size || SZ, bold: o.b ?? base.b, italics: o.i ?? base.i };
    if (o.link) return new ExternalHyperlink({ link: o.link, children: [new TextRun({ ...r, style: 'Hyperlink' })] });
    return new TextRun(r);
  });
}
const P = (parts, o = {}) => new Paragraph({
  children: runs(parts, o), alignment: o.align, keepNext: o.keep, keepLines: true,
  spacing: { before: o.before || 0, after: o.after ?? 30, line: 252 },
  numbering: o.bullet ? { reference: 'dot', level: 0 } : undefined,
});
const body = [];
const heading = t => body.push(new Paragraph({
  children: [new TextRun({ text: t, font: FONT, size: 23, bold: true })], keepNext: true,
  spacing: { before: 160, after: 60 }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 1 } },
}));
// One line per role or project: "Title, Org, Place | dates". No tab stops, so no parser sees two columns.
const role = (left, right) => body.push(new Paragraph({
  children: runs([[left + (right ? ' (' + right + ')' : ''), { b: true }]]), keepNext: true, spacing: { before: 90, after: 20 },
}));
const line = (parts, o = {}) => body.push(P(parts, o));
const bullets = items => items.forEach(t => body.push(P(t, { bullet: true, after: 20 })));

// VARIANT=zetaris builds the Zetaris FDE résumé (resumes/Jannet_Ekka_Resume_Zetaris.docx); every fact is the same.
const Z = process.env.VARIANT === 'zetaris';

// --- contact block in the body, so every parser reads it ---------------------------------
body.push(new Paragraph({ spacing: { after: 20 },
  children: [new TextRun({ text: 'Jannet Akanksha Ekka', font: FONT, size: 40, bold: true })] }));
body.push(P([[Z ? 'Forward Deployed Engineer, Data and AI' : 'AI QA and Evaluation Engineer, AI Agent Workflows, Test Automation', { b: true }]], { size: 22 }));
body.push(P([Z ? 'Kolkata, India. Open to relocation.' : 'Kolkata, India. Open to Bengaluru and to relocating anywhere.']));
body.push(P(['Email: jannetekka96@gmail.com']));
body.push(P(['Phone: +91 90788 02572']));
body.push(P(['LinkedIn: linkedin.com/in/jannet-akanksha-ekka-a18692122']));
body.push(P(['GitHub: github.com/JannetEkka']));
body.push(P(['Portfolio: jannetekka.cv']));

// --- summary (no first person, three sentences) ----------------------------------------
heading('PROFESSIONAL SUMMARY');
line(Z ? [
  'Forward Deployed Engineer for data and AI, with 4 years embedded in Fortune 500 client teams at Deloitte. ',
  'Turns client requirements into tested, working systems, and has already built on Zetaris Lightning. ',
  'Strong in SQL and Python, AI agents and RAG on real data; learns a client\'s stack fast.',
] : [
  'Test automation engineer with 4 years at Deloitte on Fortune 500 client systems, now building and testing AI agents. ',
  'Designs single and multi-agent workflows on Google Cloud (ADK, Vertex AI, MCP) with human-in-the-loop approval steps, and tests them the way QA tests software: eval sets, baselines, attack suites and production logs. ',
  'Builds with AI coding assistants and reviews every change. Rank 1 in the UT Austin AI/ML program.',
], { align: AlignmentType.JUSTIFIED });

if (!Z) {
  heading('KEY ACHIEVEMENTS');
  bullets([
    ['Caught an AI agent saying it had no access ', ['after', { b: true }], ' it had run a shell command, using Wiretrap, a self-built attack suite that reads which tools an agent really called.'],
    ['Built Said No, a gateway guard for prompt injection: injected actions that ran fell from ', ['24 of 24 to 0 of 24', { b: true }], ', with 0 of 12 real requests blocked.'],
    ['Found a bug that had ', ['rejected 1,137 live orders', { b: true }], ' over 3 months while every test passed; fixes now close only on production logs.'],
    ['Won 2 awards at the OpenServ x HackerEarth hackathon (2025); top 101 in Google Cloud Gen AI Academy APAC 2026, twice.'],
  ]);
}
if (Z) {
  heading('KEY ACHIEVEMENTS');
  bullets([
    ['Built SQL Noir on Zetaris Lightning: player SQL on TPC-DS graded row by row, entered in the Zetaris Demo Challenge.'],
    ['Moved a live AI system off Google Cloud to free infrastructure in ', ['2 days', { b: true }], '; monthly cost fell from ₹954 to ', ['₹0', { b: true }], '.'],
    ['Found a bug that had ', ['rejected 1,137 live orders', { b: true }], ' over 3 months while every test passed.'],
    ['Won 2 awards at the OpenServ x HackerEarth hackathon (2025); top 101 in Google Cloud Gen AI Academy APAC 2026, twice.'],
  ]);
}

// --- skills (standard group names) -----------------------------------------------------
heading('SKILLS');
const skill = (k, v) => line([[k + ': ', { b: true }], v], { after: 20 });
if (Z) {
  skill('Data', 'SQL, Zetaris, BigQuery, Postgres, DuckDB, Firestore, FalkorDB, pandas, data pipelines');
  skill('AI and Machine Learning', 'RAG, AI agents, MCP servers, tool calling, LLM evaluation, Claude, Gemini, NVIDIA Nemotron, scikit-learn, XGBoost, PyTorch');
} else {
  skill('Testing and QA', 'test automation, Selenium, Katalon Studio, pytest, Jenkins, API testing (Postman, SoapUI), functional, regression, integration, UAT and accessibility testing, test planning, JIRA');
  skill('AI Evaluation', 'LLM evaluation, golden datasets, baseline comparison, tool-call (trajectory) checks, groundedness checks, prompt-injection and red-team testing, human-in-the-loop review');
  skill('AI Agents and Workflows', 'Google ADK, Vertex AI, Gemini, Agent2Agent (A2A), MCP servers, multi-agent workflows, RAG, AlloyDB vector search, BigQuery, Claude, Claude Code, NVIDIA Nemotron');
  skill('Programming', 'Python, SQL, TypeScript, JavaScript (AI-assisted, every change reviewed)');
  skill('Cloud and Tools', 'Google Cloud (Cloud Run, Vertex AI, BigQuery, AlloyDB), AWS, Cloudflare Workers, Docker, GitHub Actions, Git, Linux');
}
if (Z) {
  skill('Programming Languages', 'Python, SQL, TypeScript, JavaScript, Kotlin');
  skill('Frameworks', 'FastAPI, Flask, Streamlit, React, Next.js, Node.js');
  skill('Cloud and DevOps', 'Google Cloud, AWS, Oracle Cloud, Cloudflare Workers, Docker, GitHub Actions, Linux');
  skill('Testing', 'pytest, Selenium, Katalon Studio, Jenkins');
}

// --- experience ------------------------------------------------------------------------
heading('EXPERIENCE');
role('Freelancer and Part-time Baker, Kolkata', 'Feb 2025 – Present');
bullets(Z ? [
  ['Built 19 working products in hackathons on sponsors\' platforms (GitLab Duo, Meta, NVIDIA, PayPal, Zetaris and others).'],
  ['Delivered 2 websites for small businesses as a freelance developer.'],
] : [
  ['Built and tested 19 AI products in hackathons on sponsors\' platforms (Google Cloud, GitLab Duo, Meta, NVIDIA, PayPal, Zetaris), each with an eval or a measured result.'],
  ['Delivered 2 websites for small businesses: our family bakery\'s pre-order site and a clothing brand\'s online store.'],
  ['Created and sold about 50 original artworks and posters.'],
  ['Developed new bakery items and helped run bakery events.'],
]);
role('Machine Learning Intern, Internship Studio, Bangalore', 'Jul 2024 – Aug 2024');
bullets([
  ['Predicted YouTube ad views for about 15,000 videos from views, likes, comments, duration, category and publish date.'],
  ['Compared 5 models; Random Forest won (R² 0.25 against 0.02 for linear regression) and was saved for scoring.'],
]);
role('Lead Frontend Developer, AutoKorrekt (EdTech startup), Bangalore', 'May 2023 – Jan 2024');
bullets([
  ['Owned the Next.js frontend of an AI answer-grading platform for teachers, built on AWS Textract and SageMaker.'],
]);
role('Test Automation Engineer (Analyst), Deloitte Consulting, Bangalore', 'Aug 12, 2019 – Jan 20, 2023');
bullets([
  ['Ran end-to-end, functional and non-functional testing for 5 client systems, with demos across US, UK and India hours.'],
  ['Validated Walmart\'s new site for farmers and the Sam\'s Club disaster recovery system.'],
  ['Tested the SAP Hybris shopping sites of AT&T and The Dental Supply Company, writing the automation scripts for the latter.'],
  ['Automated tests for Hewlett Packard Enterprise\'s CPQ site on Salesforce.'],
  [['Led a 6-member QA team', { b: true }], ' and covered weekend on-call.'],
  ['Wrote Selenium and Katalon automation that ', ['improved test execution efficiency by 83%', { b: true }], '.'],
  ['Set up Jenkins reporting that cut manual analysis time by ', ['75%', { b: true }], '.'],
  ['Tracked quality across ', ['343 business components', { b: true }], ' in Python and Tableau, cutting test failures by 25%.'],
  ['Analyzed 50,000+ SAP Hybris transactions in Python to find performance bottlenecks.'],
]);
role('QA Intern (Manual Testing), Deloitte Consulting, Bangalore', 'Jan 28, 2019 – Jul 26, 2019');
bullets([
  ['Manually tested the citizen benefit services on the North Dakota government website (nd.gov), plus POEDI XML scripts.'],
]);

// --- projects --------------------------------------------------------------------------
heading('PROJECTS');
line(['Live demos, code and videos for every project: jannetekka.cv'], { after: 20 });
const sqlNoir = () => {
  role('SQL Noir: a detective game that teaches SQL on Zetaris', 'Open Agent Hackathon and Zetaris Demo Challenge, Oct 2026');
  bullets([
    ['Graded players\' SQL on Zetaris Lightning (TPC-DS, 39 tables) by comparing result sets row by row, over the REST API.'],
    ['Wrote a read-only guard that blocks any write, even one hidden in a WITH; 6 checks per case and 50 tests.'],
    ['Added an NVIDIA Nemotron agent that turns wrong rows into hints, with a second agent checking no hint leaks the answer.'],
  ]);
};
const smt = () => {
  role('SMT (smtworld.xyz): an AI trading agent people learn from', 'Feb 2025 – Present');
  bullets([
    ['Grew it from Smart Money Tracker, a crypto wallet-tracking agent that won 2 awards on OpenServ in Feb–Mar 2025.'],
    ['Runs 24/7 on WEEX\'s simulated account (about $10K); over 87,000 lines of Python, 3,100 tests and 360 reviewed pull requests.'],
    ['Launched SMT World, where users see each trade and get its reason from Gemini, read from live positions. Not profitable yet.'],
    ['Moved the running system off Google Cloud to free infrastructure in ', ['2 days', { b: true }], '; monthly cost went from ₹954 to ', ['₹0', { b: true }], '.'],
    ['Found a bug that had ', ['rejected 1,137 live orders over 3 months', { b: true }], ' while all tests passed; fixes now close only on production logs.'],
  ]);
};
const smtShort = () => {
  role('SMT (smtworld.xyz): an AI trading agent people learn from', 'Feb 2025 – Present');
  bullets([
    ['Runs 24/7 on WEEX\'s simulated account; over 87,000 lines of Python, 3,100 tests and 360 reviewed pull requests.'],
    ['Launched SMT World, where users see each trade and its reason, answered by Gemini from live positions.'],
  ]);
};
const proofOfFix = () => {
  role('Proof of Fix: GitLab issues close on production evidence', 'GitLab AI Hackathon, Oct 2026');
  bullets([['A GitLab Duo flow kept an issue open when a passing fix only cut failures from 32% to 9%; the next fix hit ', ['0 failures in 875 requests', { b: true }], '.']]);
};
const chithi = () => {
  role('Chithi: official Indian letters explained, every number checked', 'Meta Global AI Developer Hackathon, Nov 2026');
  bullets([['Explains a photo of a bill in Bengali, Hindi or English; a rule-based check showed ', ['0 of 114 values wrong', { b: true }], ' in 28 live runs.']]);
};
const lore = () => {
  role('Lore: who should review this pull request?', 'FalkorDB Graph Hacks, Oct 2026');
  bullets([['A Gemini agent over a graph of 1,357 pull requests named a real reviewer in its top 3 for ', ['90% of PRs', { b: true }], ', against 88% for the baseline.']]);
};
const smartdesk = () => {
  role('SmartDesk: a multi-agent office assistant with tested RAG', 'Gen AI Academy hackathon, 2026');
  bullets([['Tested retrieval on 40 labeled questions; kept the simpler search because the reranker was 80 times slower for no clear gain.']]);
};
const spona = () => {
  role('Spona: AI agents that match researchers with companies', 'NTP Novi Sad Hackathon, Oct 2026');
  bullets([['12 agents read 1,047 researchers, 10,779 papers and 489 challenges and answered every challenge in ', ['under 6 minutes for $1.52', { b: true }], '.']]);
};
const lightsOut = () => {
  role('Lights Out: an AI agent plugin that asks before spending', 'Nous Research Hackathon, Nov 2026');
  bullets([['Human-in-the-loop approval for every paid AWS action. Unapproved resources across 10 tasks: 13 to 14 without the plugin, ', ['0', { b: true }], ' with it. Merged into the official Hermes catalog.']]);
};
if (Z) { sqlNoir(); smtShort(); smartdesk(); proofOfFix(); }
else {
  role('Wiretrap: attack testing for AI agents', 'Google Cloud Gen AI Academy APAC 2026, Cohort 3');
  bullets([
    ['Clones an agent\'s tools as inert decoys, runs a library of attacks, and has a separate judge read the tool-call log instead of the reply.'],
    ['Built on Gemini and Cloud Run, about 10,400 lines of TypeScript; every result says what it does and does not prove.'],
  ]);
  role('Said No: holds an AI agent to the user\'s own refusals', 'Geek Room Global AI Hackathon, Nov 2026');
  bullets([
    ['A Bifrost gateway plugin that turns "don\'t email anyone" into a rule and blocks later tool calls that break it, at a median 69 µs per call.'],
    ['Measured with and without the plugin on Gemini 3.1 Flash-Lite and Gemma 4, with every decision logged per call.'],
  ]);
  role('SmartDesk: multi-agent office assistant on Google Cloud', 'Gen AI Academy APAC 2026 hackathon, top 101 of 1,500+');
  bullets([
    ['Multi-agent workflow on Google ADK with MCP tools, AlloyDB vector search and Cloud Run.'],
    ['Built a 40-question eval set before changing retrieval; kept the simpler search because the reranker was 80 times slower for no clear gain.'],
  ]);
  lightsOut();
  lore();
  proofOfFix();
  smtShort();
}
// --- awards ----------------------------------------------------------------------------
heading(Z ? 'AWARDS' : 'AWARDS AND ACHIEVEMENTS');
bullets((Z ? a => a.slice(3) : a => a)([
  [['OpenServ x HackerEarth hackathon', { b: true }], ' (Feb 26 – Mar 17, 2025): winner, Best General DeFAI Use Case; runner-up, External Web App.'],
  [['Google Cloud Gen AI Academy APAC 2026', { b: true }], ': top 101 in Cohort 2 with SMT (141,000+ registered builders); top 101 of 1,500+ teams in Cohort 1 with SmartDesk.'],
  [['WEEX AI Wars I', { b: true }], ': #1 on the preliminary leaderboard of 230+ teams, then one of 37 finalists in the live round.'],
  [['Catalyst Solo AI Hackathon', { b: true }], ': top 8.2% (33rd of 391) with a one-day solo build.'],
  [['Patent pending', { b: true }], ': India, provisional application No. 202631090789 (July 2026), for the SMT decision and verification design.'],
  [['Deloitte', { b: true }], ': 2 Spot Awards and an Applause Award.'],
]));

// --- education -------------------------------------------------------------------------
heading('EDUCATION');
role('Post Graduate Program in AI/ML, UT Austin McCombs and Great Lakes, online', 'Feb 2024 – Mar 2025');
line(['Rank 1 in the cohort, GPA 4.09. Deep learning, NLP and data modeling.']);
role('B.Tech, Information Technology, KIIT University, Bhubaneswar', '2019');
line(['CGPA 7.17/10.']);

// --- certifications --------------------------------------------------------------------
heading('CERTIFICATIONS');
line(['Zetaris x SpaceXSI AI Data Harness Solution Developer (Zetaris, Nov 2026, ID ZTR-DHSD-8URZ8A); Google Cloud Gen AI Academy 2025 and APAC 2026 (Cohorts 1, 2 and 3); CPSAT Selenium certification, 2022.']);
if (!Z) line(['Google Cloud labs completed: ADK agents deployed on Cloud Run, Agent2Agent (A2A) remote agents, ADK agents with MCP servers for BigQuery and Google Maps, AlloyDB vector search apps, BigQuery conversational and data science agents, and Vertex AI prompt design and multimodal RAG skill badges.']);

const doc = new Document({
  creator: 'Jannet Akanksha Ekka', title: 'Jannet Akanksha Ekka - Resume',
  styles: { default: { document: { run: { font: FONT, size: SZ } } } },
  numbering: { config: [
    { reference: 'dot', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT,
      style: { paragraph: { indent: { left: 280, hanging: 220 } } } }] },
  ]},
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: 640, bottom: 600, left: MARGIN, right: MARGIN } } },
    children: body,
  }],
});
Packer.toBuffer(doc).then(b => { fs.writeFileSync(OUT, b); console.log('wrote', OUT); });
