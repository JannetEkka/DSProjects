// Builds Jannet's one general résumé (the one jannetekka.cv links) as a plain, ATS-friendly .docx:
// one column, no tables, no text in the page header, standard section names, plain "•" bullets.
// Jannet's fixes of 11-30: no "Founder" title, OpenServ facts, a short summary, plain skills,
// Zetaris, the Gen AI Academy Cohort 2 top 101 for SMT, and every live project under Projects.
// LibreOffice renders the PDF (see build_resumes.sh).
const fs = require('fs');
const {
  Document, Packer, Paragraph, TextRun, AlignmentType, ExternalHyperlink, LevelFormat, BorderStyle, TabStopType,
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
// "Title, Org" on the left, dates on the right (a tab stop, not a table)
const role = (left, right) => body.push(new Paragraph({
  children: [...runs([[left, { b: true }]]), new TextRun({ text: '\t' + right, font: FONT, size: SZ, bold: true })],
  tabStops: [{ type: TabStopType.RIGHT, position: RIGHT }], keepNext: true, spacing: { before: 90, after: 20 },
}));
const line = (parts, o = {}) => body.push(P(parts, o));
const bullets = items => items.forEach(t => body.push(P(t, { bullet: true, after: 20 })));
const GH = 'https://github.com/JannetEkka/';

// --- contact block in the body, so every parser reads it ---------------------------------
body.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 },
  children: [new TextRun({ text: 'Jannet Akanksha Ekka', font: FONT, size: 40, bold: true })] }));
body.push(P(['Forward Deployed Engineer | Applied AI Engineer'], { align: AlignmentType.CENTER, size: 22 }));
body.push(P([
  'Kolkata, India (open to relocation and remote) | jannetekka96@gmail.com | +91 90788 02572',
], { align: AlignmentType.CENTER }));
body.push(P([
  ['linkedin.com/in/jannet-akanksha-ekka-a18692122', { link: 'https://www.linkedin.com/in/jannet-akanksha-ekka-a18692122/' }], ' | ',
  ['github.com/JannetEkka', { link: 'https://github.com/JannetEkka' }], ' | ',
  ['jannetekka.cv', { link: 'https://jannetekka.cv/' }],
], { align: AlignmentType.CENTER }));

// --- summary ---------------------------------------------------------------------------
heading('SUMMARY');
line([
  'I build AI tools on whatever platform the client uses, and I keep them running after the demo. ',
  'For four years at Deloitte I was on calls with Fortune 500 client teams (AT&T, Hewlett Packard Enterprise) across US, UK and India hours, and led a 6-person QA team. ',
  'In March 2025 my AI agent Smart Money Tracker won two awards at the OpenServ hackathon. I have since grown it into SMT, a live AI trading agent that retail users can learn crypto futures trading from by watching how it trades and asking it why. ',
  'I research and learn new tools fast: I ran my own Hacktoberfest, finding hackathons online and shipping 19 working products with Claude Code, each on the sponsor\'s own tools. ',
  'Rank 1 in the UT Austin Post Graduate Program in AI/ML.',
], { align: AlignmentType.JUSTIFIED });

// --- skills ----------------------------------------------------------------------------
heading('SKILLS');
const skill = (k, v) => line([[k + ': ', { b: true }], v], { after: 20 });
skill('Client work', 'client demos, requirement calls and working sessions in US, UK and India hours; scoping a build to a deadline; fixing defects with client engineers; weekend on-call; READMEs, reports and demo videos for clients');
skill('AI and agents', 'Claude, Claude Code, Gemini, NVIDIA Nemotron, Meta Muse Spark, Google ADK, GitLab Duo, MCP servers, tool calling, RAG, LLM evaluation');
skill('Languages', 'Python, SQL, TypeScript, JavaScript, Kotlin');
skill('Frameworks', 'FastAPI, Flask, Streamlit, React, Next.js, pandas, scikit-learn, XGBoost, CatBoost, PyTorch, TensorFlow, Hugging Face');
skill('Data', 'BigQuery, Postgres, DuckDB, Firestore, FalkorDB, Zetaris');
skill('Cloud', 'Google Cloud (Cloud Run, Vertex AI, BigQuery), AWS (S3, EC2, RDS, Textract), Oracle Cloud, Cloudflare Workers, Render, Docker, GitHub Actions, Linux');
skill('Testing', 'pytest, Selenium, Katalon Studio, Jenkins');

// --- experience ------------------------------------------------------------------------
heading('EXPERIENCE');
role('Freelancer and Part-time Baker, Kolkata', 'Feb 2025 – Present');
bullets([
  ['Built 2 websites for small businesses.'],
  ['Created and sold about 50 artworks and posters.'],
  ['Took part in hackathons and built 19 working products on each sponsor\'s platform (GitLab Duo, Meta, NVIDIA, Amazon Fire TV, PayPal, Zetaris and others); see Projects.'],
  ['Baking, bakery operations, events and new-item R&D.'],
]);
role('Machine Learning Intern, Internship Studio, Bangalore', 'Jul 2024 – Aug 2024');
bullets([
  ['Predicted YouTube ad views from video metrics (views, likes, comments, duration, category, publish date) across about 15,000 videos. Compared 5 models; Random Forest did best (R² 0.25, against 0.02 for linear regression), and I saved it with its input schema so new data could be scored.'],
]);
role('Lead Frontend Developer, AutoKorrekt (EdTech startup), Bangalore', 'May 2023 – Jan 2024');
bullets([
  ['Owned the Next.js frontend of an AI answer-grading platform for teachers: OCR checks, sign-in, bulk answer-sheet upload, on a backend using AWS Textract, Amazon Comprehend, S3, RDS and SageMaker.'],
]);
role('Test Automation Engineer (Analyst), Deloitte Consulting, Bangalore', 'Jan 2019 – Jan 2023');
bullets([
  ['Client-facing for 4 years: demos, working sessions and requirement calls in US, UK and India hours for AT&T Consumer Connect, Hewlett Packard Enterprise and The Dental Supply Company; weekend on-call.'],
  [['Led a 6-member QA team', { b: true }], ' on automated testing for these clients.'],
  ['Selenium and Katalon Studio automation ', ['improved test execution efficiency by 83%', { b: true }], '; Jenkins reporting cut manual analysis time by ', ['75%', { b: true }], '.'],
  ['Python analysis and Tableau dashboards across ', ['343 business components', { b: true }], ' cut test failures by 25%; analyzed 50,000+ SAP Hybris transactions to find the client\'s performance bottlenecks.'],
  ['Joined as an intern in Jan 2019 and was hired as an analyst after six months.'],
]);

// --- projects --------------------------------------------------------------------------
heading('PROJECTS (ALL LIVE OR PUBLIC)');
role('SMT: a live AI trading agent people learn from', 'Feb 2025 – Present');
line([['Live: ', { b: true }], ['smtworld.xyz', { link: 'https://smtworld.xyz/' }], ' | ', ['Code (public layer): ', { b: true }], ['GitHub', { link: GH + 'smt-apac' }]]);
bullets([
  ['Started as Smart Money Tracker, an AI agent that follows large crypto wallets, built on the OpenServ platform at the OpenServ x HackerEarth hackathon (Feb 26 – Mar 17, 2025), where it won 2 awards.'],
  ['Now trades 24/7 with real orders on WEEX\'s exchange-granted simulated account (about $10K). Over 87,000 lines of Python, over 3,100 tests and over 360 merged pull requests, each reviewed by me. Not profitable yet, and the public records say so.'],
  ['SMT World: users watch the agent trade in a 3D world and ask it why; Gemini answers from the live positions.'],
  ['When the Google Cloud billing account closed, I moved the live system to free infrastructure (Oracle Cloud, Cloudflare Workers, GitHub Actions) in ', ['two days', { b: true }], '. It picked its 3 open positions back up on its own, and running costs went from ₹954 in its last month to ', ['₹0', { b: true }], '.'],
  ['Reading 98 AI-written merges line by line, I found a bug that had ', ['rejected 1,137 live orders over three months', { b: true }], ' while every test passed. A fix now counts as done only when the production log shows it.'],
]);
role('Proof of Fix: GitLab issues close on production evidence', 'GitLab AI Hackathon, Oct 2026');
line([['Live run: ', { b: true }], ['GitLab project', { link: 'https://gitlab.com/gitlab-ai-hackathon/transcend-october-2026/43596350/showcase/-/work_items/2' }], ' | ', ['Demo video', { link: 'https://youtu.be/tec52HoWT5A' }]]);
bullets([['A GitLab Duo flow reads production logs and keeps an issue open until the shipped build proves the fix. In the real run, a fix that passed every test only cut failures from 32% to 9%, so the issue stayed open; the second fix reached ', ['0 failures in 875 requests', { b: true }], '.']]);
role('Chithi: official Indian letters explained, every number checked', 'Meta Global AI Developer Hackathon, Nov 2026');
line([['Live demo', { link: 'https://chithi-oprj.onrender.com' }], ' | ', ['Code', { link: GH + 'chithi' }]]);
bullets([['Explains a photo of a bill or notice in Bengali, Hindi or English using Meta\'s models. A rule-based check confirms every date and amount against the page and a second reading: ', ['0 of 114 values shown wrong', { b: true }], ' in 28 live runs.']]);
role('Lore: who should review this pull request?', 'FalkorDB Graph Hacks, Oct 2026');
line([['Live demo', { link: 'https://lore-gh5y.onrender.com/' }], ' | ', ['Code', { link: GH + 'lore' }]]);
bullets([['Built a Gemini agent over a FalkorDB graph of 1,357 real pull requests. Tested on 300 past PRs, a real reviewer was in its top three ', ['90% of the time', { b: true }], ', against 88% for always picking the most frequent reviewer.']]);
role('Spona: AI agents that match researchers with companies', 'NTP Novi Sad Hackathon, Oct 2026');
line([['Live demo', { link: 'https://jannetekka.github.io/spona/' }], ' | ', ['Code', { link: GH + 'spona' }]]);
bullets([['12 agents read 1,047 researchers, 10,779 papers and 489 company challenges and gave every challenge an answer in ', ['under 6 minutes for $1.52', { b: true }], '.']]);
role('Lights Out: an AI agent plugin that asks before spending', 'Nous Research Hackathon, Nov 2026');
line([['Code: ', { b: true }], ['GitHub', { link: GH + 'lights-out' }], ' | ', ['Merged into the official Hermes plugin catalog', { link: 'https://github.com/NousResearch/hermes-agent/pull/153822' }]]);
bullets([['In 10 tasks, the agent without the plugin started 13 to 14 paid AWS resources that no person approved; with the plugin, ', ['0', { b: true }], '.']]);
role('SmartDesk: a multi-agent office assistant', 'Google Cloud Gen AI Academy APAC 2026, Cohort 1');
line([['Code: ', { b: true }], ['GitHub', { link: GH + 'smartdesk' }]]);
bullets([['Tested search on 40 labelled questions before changing it; the simpler version shipped because the fancier one was 80 times slower for no clear gain.']]);
line([['Also built: ', { b: true }],
  'SQL Noir (Zetaris and NVIDIA Nemotron), Footfall (Qloo and Nemotron), Aside (Amazon Fire TV), Klarbrief (offline on a laptop CPU), Pitch In (PayPal), Orbit, Countersign, Aftershock, SMT World: Clock In (Android), and more at ',
  ['jannetekka.cv', { link: 'https://jannetekka.cv/' }], '.'], { before: 80 });

// --- education -------------------------------------------------------------------------
heading('AWARDS');
bullets([
  [['OpenServ x HackerEarth hackathon 2025', { b: true }], ' (Smart Money Tracker): winner, Best General DeFAI Use Case; runner-up, External Web App.'],
  [['Google Cloud Gen AI Academy APAC 2026', { b: true }], ': top 101 in Cohort 2 with SMT (out of 141,000+ registered builders) and top 101 of 1,500+ teams in Cohort 1 with SmartDesk.'],
  [['WEEX AI Wars I', { b: true }], ': #1 on the preliminary leaderboard of 230+ teams, then one of 37 finalists in live AI trading.'],
  [['Catalyst Solo AI Hackathon', { b: true }], ': top 8.2% (33rd of 391) with a one-day solo build.'],
  [['Patent pending', { b: true }], ': India, provisional application No. 202631090789 (July 2026), for the SMT decision and verification design.'],
  [['Deloitte', { b: true }], ':'],
]);

heading('EDUCATION');
role('Post Graduate Program in AI/ML, UT Austin McCombs and Great Lakes (online)', 'Feb 2024 – Mar 2025');
line(['Rank 1 in the cohort, GPA 4.09. Deep learning, NLP and data modeling.']);
role('B.Tech, Information Technology, KIIT University, Bhubaneswar', '2019');
line(['CGPA 7.17/10']);

// --- certifications --------------------------------------------------------------------
heading('CERTIFICATIONS');
line(['Google Cloud Gen AI Academy 2025 and APAC 2026 (Cohorts 1, 2 and 3); CPSAT Selenium certification, 2022. All on ',
  ['Credly', { link: 'https://www.credly.com/users/jannet-akanksha-ekka/badges' }], ' and ',
  ['Google Skills', { link: 'https://www.skills.google/public_profiles/2a91b2f0-31d3-467e-ba45-3ba1888a908e' }], '.']);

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
