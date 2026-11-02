# Preserved HTML implementation

This directory preserves the working HTML/CSS/JavaScript version, the previous
React scaffold/draft, and earlier tooling during the move to the main React app.
The original relative paths between `src/pages/` and `public/` are intact.

To run the HTML version, start a simple static server from `Syllabus`:

```bash
python3 -m http.server 8080 --bind 127.0.0.1 --directory legacy
```

Open `http://127.0.0.1:8080/src/pages/index.html`. Tracker, recommendations, and
the design document are in the same folder. The resume library uses the existing
Firebase project; this archive does not change that project's settings.

`tooling/` contains the previous root package manifest, lockfile, ESLint config,
and Vite config as reference snapshots. `docs/architecture.md` preserves the
earlier architecture notes. The draft `.jsx` files are historical source, not
part of the current app or build. Develop the main application in `../src/`.
