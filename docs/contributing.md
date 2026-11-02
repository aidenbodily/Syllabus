# Contributing

## Basic workflow

1. Select or create a clearly scoped task.
2. Create a short branch from the current shared branch.
3. Make only the changes needed for that task.
4. Run `npm run check`, then relevant browser tests with `npm run test:browser`
   and `npm run test:production`.
5. Open a pull request and ask another team member to review it.
6. Update relevant documentation before merging.

## Commit guidance

Use short, descriptive commit messages such as:

- `docs: outline application tracking requirements`
- `feat: add application status form`
- `fix: preserve answer text while editing`

Do not commit secrets, generated dependency folders, build output, or real user
data. Coordinate through Discord before making architectural or deployment
changes that affect the whole team.

## Implementation locations

Work in the main `src/` tree. Components in `src/components/` display data;
pages in `src/pages/` coordinate each screen; hooks own persistence/state;
services own Firebase and IndexedDB access. Keep components and comments readable
for teammates moving from HTML/CSS/JavaScript to JSX.

`legacy/` preserves the earlier implementation and design document. Avoid
adding new product features there or creating a second app/package directory.
Use `npm run format` to format active files; the archive is excluded.
