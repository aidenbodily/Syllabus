# Initial Architecture

## Status

Vite is configured to build three standalone HTML pages. The
document-library, tracker, and recommendations pages are working UI
prototypes. Their sample data and edits currently live in browser memory;
Firebase authentication and persistence have not been connected yet.

## Front end

Vite provides the development and build tooling. The visible prototype uses
ordinary HTML in the root pages, shared CSS in `public/css/index.css`, and
small JavaScript files in `public/js/`. The `src/` directory remains available
for a future React implementation if the team chooses to migrate later.

## Services

Firebase is planned for authentication, application data storage, and hosting.
Firebase-specific code should remain behind modules in `src/services/` rather
than being spread through visual components.

## Initial data areas

- User profile
- Internship or company information
- Application status and important dates
- Notes and links
- Reusable application questions and answers

## Resume library prototype

The current resume-library prototype uses IndexedDB in the browser so uploaded
files and their metadata survive page refreshes before Firebase is connected.
The UI supports drag-and-drop and picker uploads, PDF/DOC/DOCX validation, a
10 MB limit, simulated progress, search, sorting, tags, a default resume,
preview/download, editing, and deletion.

When Firebase is introduced, the IndexedDB functions in
`public/js/index.js` should move behind a resume service boundary. Firebase
Storage should hold the file bytes and Firestore should hold metadata. Storage
and Firestore rules must restrict every document to its authenticated owner;
the browser must never receive Admin credentials.

## Local MVP workspace

Before Firebase is connected, the dashboard, application tracker, and answer
library use browser storage. Application and answer records are stored in
`localStorage`; resume files remain in IndexedDB because binary file data is not
appropriate for `localStorage`. The dashboard derives its counts, deadlines,
and recent activity from those local records.

The storage calls are isolated in small functions in `public/js/index.js`.
They should be replaced with authenticated Firestore and Storage service calls
when the backend is introduced, while the page behavior and validation rules
remain the same.

The exact schema, authentication method, security rules, and routing structure
will be decided before implementation.
