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

Discover uses the same local job-search API as the main app. **Save role** adds
a result to Applications with the Saved stage and updates Overview counts.
This works without Firebase. Saved roles disappear on refresh and are not copied
to a signed-in account. The automated demo check uses synthetic search results;
interactive searches use the configured public sources.

Opening the demo starts downloading job feeds in the background. Searches use
the server cache while expired feeds refresh, and open results update when the
refresh completes. Its cache is separate from the main development server and
resets when the demo server restarts.

For resume ranking, upload a PDF or DOCX in Resumes, then choose it in Discover.
The demo's sample resume records have no file bytes and cannot be analyzed.
Uploaded file text is extracted in this browser; manual tags do not affect matches.
The demo's files and analysis disappear on refresh.

## PDF reader and connection errors

Keep `npm run demo` running while using port5175. A stopped server can produce
NetworkError or failed-module requests even if an old tab still shows the page.

The main app and demo use separate Vite dependency caches under
`node_modules/.vite/main` and `node_modules/.vite/demo`. Both prepare the PDF
and DOCX parser dependencies at startup, so running the two servers together does not overwrite each
other's optimized module URLs.

After this fix or a dependency update, refresh the page once if an existing tab
references an old module URL. Demo data resets on refresh, so upload the resume
again in Resumes before returning to Discover. No browser-storage fallback or
automatic reload is used. If job search reports a connection error, keep the dev
server running, check the connection, then press Search jobs again.
