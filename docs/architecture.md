# Architecture

## Front end

The root `index.html` loads `src/main.jsx`, which mounts `App.jsx` in React
StrictMode and imports `src/styles/index.css`. Vite compiles React and Tailwind
into `dist/`. The build contains the React app and the public logo; the old HTML,
CSS, and DOM-rendering scripts are archived under `legacy/` outside the build.

`App.jsx` connects browser storage, Firebase sign-in, and the resume library,
then renders `Workspace.jsx`. `Workspace` owns hash-based navigation (direct
links, refreshes, Back/Forward) and passes each page its data and actions as
props. The demo in `demos/` renders the same `Workspace` with in-memory sample
data, so it never loads storage or Firebase.

## Component boundaries

- `src/pages/`: dashboard, application tracker, answer library, document library,
  and sample recommendations.
- `src/components/`: shared layout (sidebar and mobile menu), the application
  form, answer cards, icons, accessible form fields, status/error notices, empty
  states, and a native modal dialog.
- `src/hooks/`: collection persistence, Firebase authentication, and the resume
  workflow (load, upload, edit, delete, retry, progress).
- `src/services/`: Firebase SDK and IndexedDB operations. Pages do not call the
  database directly.
- `src/utils/`: record parsing, form validation, safe external links, dates,
  file-type/size validation, searching, and sorting.

## Data

Applications and answers use separate `syllabus-react-*` localStorage keys.
The app initially reads a copy of the original HTML app's data when its old
keys are accessible on the same browser origin. React never writes those old
keys. The keys used by the earlier parallel React app are unchanged.

Signed-out resumes use the `syllabus-react-resumes` IndexedDB database so both
metadata and file bytes survive refreshes. Signing in switches to the user's
existing Firebase resume library. Signing out restores the local library; it
does not delete local files or upload them automatically.

Cloud resume metadata is stored in `users/{uid}/resumes/{id}` and file bytes in
the matching Firebase Storage path. The Firebase service uses the existing
project's public web configuration, with optional `.env.local` overrides. The
underlying Firestore/Storage security rules and authorized domains are managed
separately. No deployment or remote configuration changes are made by the app.

Resume uploads validate PDF/DOC/DOCX types, nonempty files, and a 10 MB limit.
UI updates follow successful persistence. Default-resume edits are saved as a
batch; loading errors disable modifications until retry succeeds. Authentication
changes invalidate pending reads so an old account's results cannot replace a
new account's list.

Application/answer saves report quota and permission failures. Unreadable saved
data is left untouched and cannot be overwritten by an empty replacement list.
External job links accept only HTTP(S), and user content renders through JSX.

Recommendations currently use explicitly fictional sample listings. Saving one
adds it to the real application tracker and prevents duplicates. Live internship
discovery is a separate product/backend task.

## Preserved implementation

The original source tree, browser scripts, styles, assets, and design document
are preserved under `legacy/src/` and `legacy/public/`, retaining their original
relative paths. Earlier package and build configurations are in `legacy/tooling/`;
earlier architecture notes are in `legacy/docs/`. The old standalone `react/`
source has been consolidated into the main `src/` tree.
