# Development

Syllabus is a React, Tailwind CSS, and Vite application rooted in `Syllabus/`.
The active pages are in `src/pages/`. The previous HTML app, scripts, styles,
assets, and earlier tooling are preserved in `legacy/`.

## Run

From the `Syllabus` directory:

```bash
npm install
npm run dev
```

Open **http://127.0.0.1:5174**. Use Node 22.13+ or 24+. PDF text extraction requires this minimum.
All commands below run from the `Syllabus` folder.

To work on the interface with sample data, run `npm run demo` and open
<http://127.0.0.1:5175>. The demo renders the same screens with fictional,
in-memory records and never touches browser storage or Firebase. See
[the demo guide](../demos/README.md).

```bash
npm run lint
npm run format:check
npm test
npm run build
npm run preview
```

The build goes to `dist/`. `npm run check` runs formatting, lint, unit tests,
and the build together. `npm run format` formats the active code and docs,
excluding the archive. `npm run test:browser` runs browser workflow tests
using an installed Google Chrome; change the Playwright `channel` setting if
using Playwright's own Chromium installation instead. `npm run test:production`
checks the compiled app through Vite's preview server.

## What is implemented

- Overview: application totals, the next upcoming deadline, the next four
  deadlines, a stage pipeline, recent roles, and preparation links.
- Applications: add, edit, delete, stages (also changeable inline), deadlines,
  location, notes, job links, interview scheduling, calendar `.ics` export,
  search, and filtering.
- Calendar: monthly view of scheduled interviews and an upcoming-interview list.
- Answers: add, edit, delete, categories, search, filtering, and clipboard copy.
- Email templates: reusable follow-up and interview thank-you templates with
  application placeholders, editable drafts, and clipboard copy.
- Overview analytics: derived response, interview, and offer rates.
- Resumes: Firebase-persistent files, picker/drop uploads, validation, duplicate
  prevention, search, sorting, tags, default resume, open/download, edit, delete.
- Firebase: Google sign-in and sign-out; authenticated applications, answers,
  and resume metadata in Firestore, with resume files in Storage.
- Discover: live internship-first job search across configured public feeds,
  US locations by default, location/remote/experience filters, source status and
  save-to-tracker, and automatic skill matching from uploaded PDF/DOCX resumes. See [job-search.md](job-search.md) for coverage and limitations.

All application screens render through React. The look is the "Refined
original" design: DM Sans and Space Grotesk (self-hosted in `public/fonts/`
with their licenses), indigo actions, and a thin brand gradient. Its styles are
plain CSS classes and color variables in `src/styles/index.css`, on top of
Tailwind's base styles. Light is the default; the Dark mode button switches palettes
and the choice is saved in this browser (`src/hooks/useTheme.js`). The
archived CSS and DOM-rendering scripts are not imported by this app.
`public/brand/` holds the logo; wireframes and the original design document
remain available in the archive.

## How the files fit together

```text
index.html               Browser entry; contains one React root
src/main.jsx             Mounts React and imports Tailwind styles
src/App.jsx              Connects Google sign-in, Firebase data, and resumes
src/Workspace.jsx        Owns the route and renders the current page
src/components/          Layout, application form, dialog, fields, notices
demos/                   The same screens with in-memory sample data
src/pages/               One React component per screen
src/hooks/               Persistent collections, auth, resume operations
src/services/            Firebase SDK calls
src/utils/               Validation, filtering, formatting
shared/                  Canonical skill extraction and matching shared with the API
src/styles/index.css     Fonts, color variables, and component styles
tests/                   Validation and browser workflow tests
```

HTML `class` becomes JSX `className`. Values inside `{braces}` come from
JavaScript. Event handlers such as `onClick` change state; React then updates
the page. Short comments explain these boundaries in the source. A page gets
its data/actions through props rather than querying elements or calling Firebase
directly. Hash navigation supports refreshes and browser Back/Forward.

## Data and Firebase behavior

The workspace requires Google sign-in. Applications, answers, and email
templates are stored in Firestore under `users/{uid}/applications`,
`users/{uid}/answers`, and `users/{uid}/templates`. Resume
metadata is stored under `users/{uid}/resumes`, and resume files use matching
Firebase Storage paths. Existing browser data is intentionally discarded rather
than migrated; the app does not read the old localStorage keys or IndexedDB
resume database.

Firebase web configuration defaults to the existing public project identifiers.
Optional `VITE_FIREBASE_*` overrides are listed in `.env.example`; these are
public browser settings, never Admin credentials. Sign-in requires the hostname
to be authorized in Firebase. Review and deploy the repository's
`firestore.rules` and `storage.rules` before using cloud data.

Firebase 12.10.0 is pinned for compatibility with the installed Node 22.15
runtime. The modular APIs used here match the existing implementation. A patched
`@grpc/grpc-js` override fixes the Node-only dependency audit findings without
requiring a Node upgrade. The archived tooling is retained as a reference.

Browser tests cover actual local persistence, forms, search/filtering, upload
validation, downloads, deletion, responsive navigation, and a simulated cloud
service. They do not sign into or write to the live Firebase project; live
cloud operations still need verification with an authorized test account.

## Application loading failures on localhost

`npm run dev` still uses the live Firebase project. Signing in and reading
Firestore are separate operations: a working sign-in does not prove access to
`users/{uid}/applications` or `users/{uid}/answers`.

A failed load now shows a known Firebase error code and **Retry loading
workspace**. Saving search results stays disabled until applications have loaded;
the app does not overwrite an unread collection with an empty list.

- `permission-denied`: the project owner should review deployed Firestore rules
  for the authenticated user's collection paths. The checked-in rules are not
  proof of what is deployed. Do not resolve this by making all data public.
- `unauthenticated`: sign out and sign in again.
- `unavailable` / `deadline-exceeded`: check connectivity, then retry.
- `failed-precondition` / `not-found`: the project owner should check database
  setup and the selected Firebase project.

For a Firebase-free local workflow, run `npm run demo` and open
<http://127.0.0.1:5175/#recommendations>. Search and Save role update the demo's
Applications screen and Overview counts. Its data stays in the tab and is lost
on refresh; it does not save into your Firebase account. No automatic storage
fallback is used by the main app.

## Migration and preserved work

The previous parallel React implementation is now the main app: its pages,
hooks, services, tests, and entry point live directly under the root project.
`AppLayout.jsx` is the shared layout, and `DocumentLibraryPage.jsx` is the resume
screen. These are working components rather than the earlier placeholder files.

The Firebase app name and development port `5174` are retained. Existing local
browser records are not imported into Firebase.

To inspect the original app and design document, see `legacy/README.md`.

## Live job search

Opening the site starts a background job-feed download through
`POST /api/jobs/warm`, including while the sign-in page is visible. The demo also
warms its own API cache. Checks run every five minutes while open; fresh sources
are reused for one hour. Searches keep working from cached data during refresh.
A completely cold server still needs to download its first listings.

After adding or removing job sources, run `npm run jobs:hints` to refresh the
field hints that decide which feeds download first for a search.

Discover uses `/api/jobs` supplied by the Vite plugin in dev and preview. For a
production deployment, run `npm run jobs:server` behind a same-origin reverse
proxy. Static hosting alone cannot run the job API. See [job-search.md](job-search.md).

Uploaded resume tags organize the library; matching reads the PDF/DOCX itself.
Choose a file under Rank using resume in Discover, then search. Recognized skill
IDs go to the local search backend; raw resume text stays in the browser. Tests
use synthetic fixtures in `tests/fixtures/`, never real applicants' documents.

## Concurrent main/demo servers

The dev servers keep separate dependency optimizer caches in
`node_modules/.vite/main` and `node_modules/.vite/demo`; the PDF reader and DOCX parser are
explicit optimization entries in both configs. Sharing the default cache allowed
one server's optimization to invalidate the other server's PDF import URL.
Discovering Mammoth for the first time inside its worker could also reload the
demo and clear an in-memory upload, so it is included before the first request.

For a failed PDF-reader import in an already-open tab, refresh once after the
server is running. Demo records/files are in-memory and must be uploaded again
after refresh. Network failures show retry instructions; aborting an old search
remains silent. The demo browser suite verifies real PDF/DOCX uploads on localhost
and injected PDF import/job-network failures.
