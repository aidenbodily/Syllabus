# Syllabus demo

The demo runs the app's real screens with fictional sample data, so you can
work on the interface without signing in or creating records.

```sh
npm run demo         # http://127.0.0.1:5175
npm run test:demo    # smoke test (installed Google Chrome)
npm run build:demo   # outputs dist/demos
```

- `src/main.jsx` renders `src/Workspace.jsx` with in-memory versions of the
  app's storage and sign-in. Changes last until you refresh.
- `src/sampleData.js` holds the sample applications, answers, and resumes.
  Deadlines are relative to today. Every person and employer is fictional.
- The demo never reads or writes browser storage and never loads Firebase.
  Sign in/out switches between the sample user and a signed-out view.
- Resumes you upload stay in the tab. The two sample resumes have no file, so
  they can't be opened or downloaded.

When a page needs new data or actions, add them to `Workspace` and supply them
here as well as in `src/App.jsx`.
