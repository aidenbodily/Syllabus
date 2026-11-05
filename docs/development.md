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

Open **http://127.0.0.1:5174**. Use Node 20.19+, 22.13+, or 24+.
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
  location, notes, job links, search, and filtering.
- Answers: add, edit, delete, categories, search, filtering, and clipboard copy.
- Resumes: Firebase-persistent files, picker/drop uploads, validation, duplicate
  prevention, search, sorting, tags, default resume, open/download, edit, delete.
- Firebase: Google sign-in and sign-out; authenticated applications, answers,
  and resume metadata in Firestore, with resume files in Storage.
- Recommendations: the four fictional listings from the HTML prototype,
  searchable by interest/location, with a working save-to-tracker button.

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
src/styles/index.css     Fonts, color variables, and component styles
tests/                   Validation and browser workflow tests
```

HTML `class` becomes JSX `className`. Values inside `{braces}` come from
JavaScript. Event handlers such as `onClick` change state; React then updates
the page. Short comments explain these boundaries in the source. A page gets
its data/actions through props rather than querying elements or calling Firebase
directly. Hash navigation supports refreshes and browser Back/Forward.

## Data and Firebase behavior

The workspace requires Google sign-in. Applications and answers are stored in
Firestore under `users/{uid}/applications` and `users/{uid}/answers`. Resume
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

## Migration and preserved work

The previous parallel React implementation is now the main app: its pages,
hooks, services, tests, and entry point live directly under the root project.
`AppLayout.jsx` is the shared layout, and `DocumentLibraryPage.jsx` is the resume
screen. These are working components rather than the earlier placeholder files.

The Firebase app name and development port `5174` are retained. Existing local
browser records are not imported into Firebase.

To inspect the original app and design document, see `legacy/README.md`.
