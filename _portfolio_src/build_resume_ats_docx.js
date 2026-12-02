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
  children: runs([[left + (right ? ' | ' + right : ''), { b: true }]]), keepNext: true, spacing: { before: 90, after: 20 },
}));
const line = (parts, o = {}) => body.push(P(parts, o));
const bullets = items => items.forEach(t => body.push(P(t, { bullet: true, after: 20 })));

// VARIANT=zetaris builds the Zetaris FDE résumé (resumes/Jannet_Ekka_Resume_Zetaris.docx); every fact is the same.
const Z = process.env.VARIANT === 'zetaris';

// --- contact block in the body, so every parser reads it ---------------------------------
body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 },
  children: [new TextRun({ text: 'Jannet Akanksha Ekka', font: FONT, size: 40, bold: true })] }));
body.push(P([Z ? 'Forward Deployed Engineer | Data and AI Engineer' : 'Forward Deployed Engineer | Applied AI Engineer'], { align: AlignmentType.CENTER, size: 22 }));
body.push(P(['Kolkata, India | open to relocation | jannetekka96@gmail.com | +91 90788 02572'], { align: AlignmentType.CENTER }));
body.push(P(['linkedin.com/in/jannet-akanksha-ekka-a18692122 | github.com/JannetEkka | jannetekka.cv'], { align: AlignmentType.CENTER }));

// --- summary (no first person, three sentences) ----------------------------------------
heading('SUMMARY');
line(Z ? [
  'Data and AI engineer with 4 years of client-facing delivery at Deloitte for Fortune 500 teams. ',
  'Has built on Zetaris: SQL Noir runs live SQL on Zetaris Lightning with an NVIDIA Nemotron agent and was entered in the Zetaris Demo Challenge. ',
  'Strong in SQL and Python; builds RAG, AI agents and evaluations on real data, and learns a client\'s stack fast. Rank 1 in the UT Austin AI/ML program.',
] : [
  'Forward deployed and applied AI engineer with 4 years of client-facing delivery at Deloitte for Fortune 500 teams. ',
  'Builds SMT, an AI trading agent that retail users learn crypto futures trading from by watching it trade, grown from a 2025 hackathon winner. ',
  'Learns new tools fast: 19 working products built on hackathon sponsors\' platforms. Rank 1 in the UT Austin AI/ML program.',
], { align: AlignmentType.JUSTIFIED });

// --- skills (standard group names) -----------------------------------------------------
heading('SKILLS');
const skill = (k, v) => line([[k + ': ', { b: true }], v], { after: 20 });
if (Z) {
  skill('Data', 'SQL, Zetaris, BigQuery, Postgres, DuckDB, Firestore, FalkorDB, pandas, data pipelines');
  skill('AI and Machine Learning', 'RAG, AI agents, MCP servers, tool calling, LLM evaluation, Claude, Gemini, NVIDIA Nemotron, scikit-learn, XGBoost, PyTorch');
} else {
  skill('AI and Machine Learning', 'Claude, Claude Code, Gemini, NVIDIA Nemotron, Google ADK, GitLab Duo, MCP servers, RAG, AI agents, LLM evaluation, scikit-learn, XGBoost, PyTorch, TensorFlow');
  skill('Data', 'SQL, BigQuery, Postgres, DuckDB, Firestore, FalkorDB, Zetaris, pandas');
}
skill('Programming Languages', 'Python, SQL, TypeScript, JavaScript, Kotlin');
skill('Frameworks', 'FastAPI, Flask, Streamlit, React, Next.js, Node.js');
skill('Cloud and DevOps', 'Google Cloud, AWS, Oracle Cloud, Cloudflare Workers, Docker, GitHub Actions, Linux');
skill('Testing', 'pytest, Selenium, Katalon Studio, Jenkins');

// --- experience ------------------------------------------------------------------------
heading('EXPERIENCE');
role('Freelancer and Part-time Baker, Kolkata', 'Feb 2025 – Present');
bullets([
  ['Delivered 2 websites for small businesses.'],
  ['Sold about 50 original artworks and posters.'],
  ['Built 19 working products in hackathons, each on the sponsor\'s platform (GitLab Duo, Meta, NVIDIA, PayPal, Zetaris and others).'],
  ['Developed new bakery items and worked bakery events.'],
]);
role('Machine Learning Intern, Internship Studio, Bangalore', 'Jul 2024 – Aug 2024');
bullets([
  ['Predicted YouTube ad views for about 15,000 videos from views, likes, comments, duration, category and publish date.'],
  ['Compared 5 models; Random Forest won (R² 0.25, against 0.02 for linear regression) and was saved with its input schema for scoring.'],
]);
role('Lead Frontend Developer, AutoKorrekt (EdTech startup), Bangalore', 'May 2023 – Jan 2024');
bullets([
  ['Owned the Next.js frontend of an AI answer-grading platform for teachers, on AWS Textract, Comprehend, S3, RDS and SageMaker.'],
]);
role('Test Automation Engineer (Analyst), Deloitte Consulting, Bangalore', 'Jan 2019 – Jan 2023');
bullets([
  ['Ran demos, working sessions and requirement calls for 3 clients (AT&T, Hewlett Packard Enterprise and The Dental Supply Company) across US, UK and India hours.'],
  [['Led a 6-member QA team', { b: true }], ' on automated testing for these clients, with weekend on-call.'],
  ['Selenium and Katalon automation ', ['improved test execution efficiency by 83%', { b: true }], '; Jenkins reporting cut manual analysis time by ', ['75%', { b: true }], '.'],
  ['Python and Tableau tracking across ', ['343 business components', { b: true }], ' cut test failures by 25%.'],
  ['Analyzed 50,000+ SAP Hybris transactions in Python to find the client\'s performance bottlenecks.'],
  ['Joined as an intern in Jan 2019 and was hired as an analyst after 6 months.'],
]);

// --- projects --------------------------------------------------------------------------
heading('PROJECTS');
line(['Live demos, code and videos for every project: jannetekka.cv'], { after: 20 });
const sqlNoir = () => {
  role('SQL Noir: a detective game that teaches SQL on Zetaris', 'Open Agent Hackathon and Zetaris Demo Challenge, Oct 2026');
  bullets([
    ['Players write SQL against Zetaris Lightning (TPC-DS, 39 tables) over its REST API; answers are graded by comparing result sets row by row.'],
    ['A read-only guard blocks any write, including one hidden inside a WITH; each case passes 6 checks before it is posed; 50 tests.'],
    ['An NVIDIA Nemotron agent turns the wrong rows into hints, and a second agent makes sure no hint gives the answer away.'],
  ]);
};
const smt = () => {
  role('SMT: an AI trading agent people learn from (smtworld.xyz)', 'Feb 2025 – Present');
  bullets([
    ['Grew from Smart Money Tracker, a crypto wallet-tracking agent built on OpenServ in Feb–Mar 2025 (see Awards).'],
    ['Trades 24/7 on WEEX\'s simulated account (about $10K); over 87,000 lines of Python, 3,100 tests and 360 reviewed pull requests.'],
    ['Users watch the agent trade in a 3D world and ask it why; Gemini answers from the live positions. Not profitable yet.'],
    ['Moved the running system off Google Cloud to free infrastructure in ', ['2 days', { b: true }], '; monthly cost went from ₹954 to ', ['₹0', { b: true }], '.'],
    ['Found a bug that had ', ['rejected 1,137 live orders over 3 months', { b: true }], ' while all tests passed; fixes now close only on production logs.'],
  ]);
};
const proofOfFix = () => {
  role('Proof of Fix: GitLab issues close on production evidence', 'GitLab AI Hackathon, Oct 2026');
  bullets([['A GitLab Duo flow kept an issue open when a passing fix only cut failures from 32% to 9%; the second fix reached ', ['0 failures in 875 requests', { b: true }], '.']]);
};
const chithi = () => {
  role('Chithi: official Indian letters explained, every number checked', 'Meta Global AI Developer Hackathon, Nov 2026');
  bullets([['Explains a photo of a bill in Bengali, Hindi or English; a rule-based check showed ', ['0 of 114 values wrong', { b: true }], ' in 28 live runs.']]);
};
const lore = () => {
  role('Lore: who should review this pull request?', 'FalkorDB Graph Hacks, Oct 2026');
  bullets([['A Gemini agent over a graph of 1,357 pull requests named a real reviewer in its top 3 ', ['90% of the time', { b: true }], ', against 88% for the baseline.']]);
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
  bullets([['Merged into the official Hermes plugin catalog. Unapproved paid AWS resources in 10 tasks: 13 to 14 without it, ', ['0', { b: true }], ' with it.']]);
};
if (Z) { sqlNoir(); smt(); smartdesk(); proofOfFix(); lore(); chithi(); }
else { smt(); proofOfFix(); chithi(); lore(); spona(); lightsOut(); smartdesk(); }
line([['Also built: ', { b: true }], Z
  ? 'Spona (12 concurrent agents), Lights Out (Hermes plugin), Footfall (Qloo and Nemotron), Aside (Amazon Fire TV), Klarbrief (offline on a laptop CPU), Pitch In (PayPal), Orbit, Countersign and Aftershock.'
  : 'SQL Noir (Zetaris and NVIDIA Nemotron), Footfall (Qloo and Nemotron), Aside (Amazon Fire TV), Klarbrief (offline on a laptop CPU), Pitch In (PayPal), Orbit, Countersign, Aftershock and SMT World: Clock In (Android).'],
  { before: 80 });

// --- awards ----------------------------------------------------------------------------
heading('AWARDS');
bullets([
  [['OpenServ x HackerEarth hackathon', { b: true }], ' (Feb 26 – Mar 17, 2025): winner, Best General DeFAI Use Case; runner-up, External Web App.'],
  [['Google Cloud Gen AI Academy APAC 2026', { b: true }], ': top 101 in Cohort 2 with SMT (141,000+ registered builders); top 101 of 1,500+ teams in Cohort 1 with SmartDesk.'],
  [['WEEX AI Wars I', { b: true }], ': #1 on the preliminary leaderboard of 230+ teams, then one of 37 finalists in the live round.'],
  [['Catalyst Solo AI Hackathon', { b: true }], ': top 8.2% (33rd of 391) with a one-day solo build.'],
  [['Patent pending', { b: true }], ': India, provisional application No. 202631090789 (July 2026), for the SMT decision and verification design.'],
  [['Deloitte', { b: true }], ': 2 Spot Awards and an Applause Award.'],
]);

// --- education -------------------------------------------------------------------------
heading('EDUCATION');
role('Post Graduate Program in AI/ML, UT Austin McCombs and Great Lakes (online)', 'Feb 2024 – Mar 2025');
line(['Rank 1 in the cohort, GPA 4.09. Deep learning, NLP and data modeling.']);
role('B.Tech, Information Technology, KIIT University, Bhubaneswar', '2019');
line(['CGPA 7.17/10.']);

// --- certifications --------------------------------------------------------------------
heading('CERTIFICATIONS');
line(['Google Cloud Gen AI Academy 2025 and APAC 2026 (Cohorts 1, 2 and 3); CPSAT Selenium certification, 2022.']);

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
