# Architecture

## Front end

The root `index.html` loads `src/main.jsx`, which mounts `App.jsx` in React
StrictMode and imports `src/styles/index.css`. Vite compiles React and Tailwind
into `dist/`. The build contains the React app and the public logo; the old HTML,
CSS, and DOM-rendering scripts are archived under `legacy/` outside the build.

`App.jsx` connects Google sign-in, Firebase data services, and the resume library,
then renders `Workspace.jsx`. `Workspace` owns hash-based navigation (direct
links, refreshes, Back/Forward) and passes each page its data and actions as
props. The demo in `demos/` renders the same `Workspace` with in-memory sample
data, so it never loads storage or Firebase.

## Component boundaries

- `src/pages/`: dashboard, application tracker, answer library, email templates,
  document library, and live job discovery.
- `src/components/`: shared layout (sidebar and mobile menu), the application
  form, answer cards, icons, accessible form fields, status/error notices, empty
  states, and a native modal dialog.
- `src/hooks/`: collection persistence, Firebase authentication, and the resume
  workflow (load, upload, edit, delete, retry, progress).
- `src/services/`: Firebase SDK operations. Pages do not call the
  database directly.
- `src/utils/`: record parsing, form validation, safe external links, dates,
  file-type/size validation, searching, and sorting.

## Data

Applications, answers, email templates, and resume metadata use separate authenticated Firestore
collections under `users/{uid}`. Resume file bytes use matching Firebase
Storage paths. The app requires Google sign-in before the workspace is shown;
there is no local application, answer, or resume fallback.

Cloud resume metadata is stored in `users/{uid}/resumes/{id}` and file bytes in
the matching Firebase Storage path. The Firebase service uses the existing
project's public web configuration, with optional `.env.local` overrides. The
repository includes `firestore.rules` and `storage.rules`; they must be deployed
after review. Authorized domains and Google provider settings remain Firebase
Console configuration.

Resume uploads validate PDF/DOC/DOCX types, nonempty files, and a 10 MB limit.
UI updates follow successful persistence. Default-resume edits are saved as a
batch; loading errors disable modifications until retry succeeds. Authentication
changes invalidate pending reads so an old account's results cannot replace a
new account's list.

Application/answer saves report quota and permission failures. Unreadable saved
data is left untouched and cannot be overwritten by an empty replacement list.
External job links accept only HTTP(S), and user content renders through JSX.

Discover now submits live queries through a hook/service to a bounded Node job
search API. Nine public interfaces supply 123 configured feeds;
results default to US locations, rank internships first and preserve source links. Saving a role uses the
existing authenticated application collection. See [job search](job-search.md)
for source coverage, ranking and production API hosting requirements.

Calendar events are stored inside their linked application records, so the
Calendar and Applications views update from the same source of truth. The
browser generates an `.ics` calendar event with a 30-minute reminder; no
external calendar account access is required. Email templates are stored in
`users/{uid}/templates` and use the
`{{company}}`, `{{role}}`, `{{location}}`, and `{{status}}` placeholders. Analytics
are derived from application statuses at render time and are not duplicated in
Firestore.

## Preserved implementation

The original source tree, browser scripts, styles, assets, and design document
are preserved under `legacy/src/` and `legacy/public/`, retaining their original
relative paths. Earlier package and build configurations are in `legacy/tooling/`;
earlier architecture notes are in `legacy/docs/`. The old standalone `react/`
source has been consolidated into the main `src/` tree.

Resume matching uses a pure shared skill vocabulary in `shared/jobMatch.js`.
`useResumeMatch` reads the selected uploaded file via the browser-only resumeText
service. PDF and DOCX workers produce plain text; only canonical skill IDs reach
the Node search API. The search API ranks cached candidates before slicing the
100-result batch. No file parsing or Firebase calls live in page components.

Sparse community postings use a bounded background original-posting reader. It
accepts supported public ATS routes only, shares the sixteen-request feed budget,
caches public descriptions and updates rank/degree evidence on polling.
