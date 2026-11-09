# Syllabus

Syllabus helps students find internships, track applications, store resumes, and reuse application answers.

## Run locally

Use Node 22.13 or newer within Node 22, or Node 24+. From the workspace root:

```bash
cd Syllabus
npm ci
npm run dev
```

Open <http://127.0.0.1:5174>. The main app requires Google sign-in and access to
the configured Firebase project. Vite also serves the job-search API; a separate
API process is not needed during development.

For the same screens with fictional data and no Firebase account:

```bash
npm run demo
```

Open <http://127.0.0.1:5175>. Demo applications, answers, uploads, and sign-in state
stay in memory and reset on refresh. Interactive job searches still use public
sources. See [the demo guide](demos/README.md).

## Features

- Track applications, stages, deadlines, locations, links, and notes.
- View upcoming deadlines and application totals on Overview.
- Save, categorize, search, and copy reusable application answers.
- Upload, tag, choose a default, open, download, and manage resumes.
- Search **316 configured feeds across ten interfaces**, including **262 employer
  boards** (129 on Workday) and 54 community, aggregate, and municipal feeds. Term partitions and
  field filters are included in the feed count; these are not 316 independent websites.
- Find roles across business, communications, arts, public service, education,
  healthcare, fitness, agriculture, and STEM. Searches by major (history, political
  science, English, sociology, criminal justice and more) match related job titles.
- Search US opportunities by default, with location, remote, and experience
  filters. Internships and undergraduate eligibility are prioritized.
- Extract skills automatically from an uploaded PDF or DOCX and use them to rank
  relevant roles. Library tags do not affect matching. Search relevance and
  eligibility take priority over skill overlap; this is not an employer ATS score.
- Retrieve original posting requirements in the background where supported,
  then update descriptions, degree evidence, and resume matches.
- Merge duplicate employer postings across source URLs and recognize roles
  already saved through another source. Save role adds to Applications at Saved.
- Use light/dark themes, keyboard navigation, and loading states that respect
  reduced-motion preferences.

## Data and Firebase

The main app stores applications, answers, and resume metadata in authenticated
Firestore collections; uploaded files live in Firebase Storage. It does not use
browser storage as a fallback for those records. The theme preference is saved
in the browser.

Firebase web settings can be overridden through the variables listed in
[.env.example](.env.example). Review authorized domains and deployed Firestore and
Storage rules with the project owner. The shared project has reported
`permission-denied` when loading applications; that cloud-access issue still
requires owner verification. Running on localhost does not bypass those rules.
Use the demo to review workflows without cloud access.

Resume text extraction runs in the browser. Only recognized skill IDs go to the
Syllabus job API; resume text, files, and Firebase tokens are not sent to job
providers. See [architecture](docs/architecture.md) and
[development](docs/development.md) for the service and persistence boundaries.

## Job search and limits

Feeds download when the site opens and refresh in the background. Cached searches
can return quickly; the first download after a server restart still takes time.
Source availability and listing counts vary. Search returns its top 100 matches
and shows 20 cards at a time, with Load more for the remaining loaded results.

Community listings can lack full descriptions. The background reader uses
supported public ATS APIs or structured posting data; inaccessible, login-only,
or unsupported pages keep an explicit message and their posting link. Missing
requirements remain unscored. Duplicate short links may remain until they can be
resolved; distinct employer requisitions remain separate.

Automatic resume matching supports selectable-text PDF and DOCX files, up to
10 MB, with at most 20 PDF pages. Scanned PDFs and legacy DOC files cannot be
analyzed automatically. The library can still store supported legacy DOC uploads.

A static frontend host alone cannot run job discovery. Production needs the Node
API behind the same-origin `/api/jobs` route (`npm run jobs:server`); Vite preview
is for checking the compiled app. No production hosting or Firebase deployment
is performed by the development commands.

See [job-search documentation](docs/job-search.md) for the source catalog,
ranking, request limits, deployment setup, and access-gated source candidates.
Community data license notices are in [third-party notices](docs/third-party-notices.md).

## Commands

```bash
npm run check            # Formatting, lint, unit tests, and production build
npm run test:browser     # Browser workflows using installed Google Chrome
npm run test:production  # Build and test the compiled app
npm run test:demo        # Firebase-free demo workflows
npm run build:demo       # Build dist/demos
npm run preview          # Preview the main dist/ build
```

Run browser, production, and demo suites sequentially because their artifact
paths overlap. Browser tests use synthetic data and simulated cloud services;
they do not verify access to the live Firebase project.

## Stack

React with JavaScript, Vite, Tailwind CSS v4 and shared CSS variables; Firebase
Authentication, Firestore and Storage; a Node public-job API; PDF.js and Mammoth
for file text extraction; Lucide for loading indicators. Dependencies are pinned
or constrained in [package.json](package.json).

## Repository layout

```text
index.html       Vite entry point that mounts React
public/          Logo, fonts, and static assets
src/
  App.jsx        Connects sign-in, cloud records, resumes, and feed warmup
  Workspace.jsx  Hash navigation and the current screen
  main.jsx       React entry point
  components/    Layout, cards, forms, dialogs, and loading states
  pages/         Overview, applications, answers, resumes, and Discover
  hooks/         Authentication, cloud state, search, and resume matching
  services/      Firebase, local job API, and browser file parsing
  styles/        Tailwind entry, themes, and component styles
  utils/         Validation, filtering, date and file formatting
server/jobs/     Feed registry, provider readers, ranking, and posting details
shared/          Skill extraction/scoring and employer posting identity
tests/           Unit, browser, and compiled-app tests with synthetic fixtures
demos/           Same screens with in-memory sample data
docs/            Architecture, development, job search, and data notices
legacy/          Preserved HTML app, earlier scaffold, and tooling snapshots
vite.config.js   React, Tailwind v4, and local job API integration
```

The original HTML application remains in [legacy/](legacy/README.md).
[The update audit](docs/update-audit-2026-11-04.md) records outstanding cloud and
workflow findings.

## Team members

- Kyle Green
- Miles Hemmert
- Aiden Bodily
- Simon Taunima

## Team communication

The team communicates through Discord.

## Team responsibilities

| Responsibility                        | Team Member(s) |
| ------------------------------------- | -------------- |
| Conducting meetings                   | Miles Hemmert  |
| Maintaining the team assignment list  | Miles Hemmert  |
| Ensuring GitHub is working            | Kyle Green     |
| Maintaining documentation             | Aiden Bodily   |
| Creating and displaying presentations | Simon Taunima  |
| Submitting team assignments           | Kyle Green     |

## Reflections

Sprint reflections will be added here or linked from `docs/` as the team
completes each sprint.
