# Repository Guidance for Coding Agents

## Project purpose

Syllabus is a team web application for organizing internship applications and
reusing common application answers. The implemented stack is Vite, React, Tailwind
CSS, and Firebase.

The main app runs from the repository root with `npm run dev`. Product screens
live in `src/pages/`. The previous HTML app is preserved in `legacy/`; do not
edit the archive when implementing changes to the React app.

## Product priorities

1. Make application tracking clear and dependable.
2. Keep reusable answers easy to find and edit.
3. Protect users' personal and application data.
4. Keep the interface simple, responsive, and accessible.
5. Add internship discovery only after the core workflow works end to end.

## Engineering principles

- Choose the simplest implementation that fully meets the current requirements.
- Grow the system in small, working layers instead of adding speculative
  abstractions, configuration, or indirection.
- Keep components modular and responsibilities clearly separated.
- Prefer established, well-maintained libraries when they reduce complexity or
  improve reliability.
- Use capabilities already provided by the project's dependencies before adding
  another package or writing a custom replacement.
- Do not assume a dependency lacks a feature without checking its current
  documentation and types.
- Remove obsolete code instead of maintaining unused compatibility layers,
  fallbacks, or migrations during this early stage.
- Make architectural decisions that fit the intended product rather than adding
  temporary code that is known to require replacement.

## Architecture

- `src/components/`: reusable interface components.
- `src/pages/`: route-level screens.
- `src/services/`: Firebase and other external-service boundaries.
- `src/hooks/`: state, authentication, and persistence workflows.
- `src/utils/`: validation, filtering, and formatting helpers.
- `src/styles/`: shared styles and Tailwind entry points.
- `public/`: static public assets.
- `docs/`: architecture, contribution, and team documentation.
- `legacy/`: archived HTML application, earlier scaffold, and tooling snapshots.

Keep Firebase calls out of presentation components. Components should receive
data through props or focused hooks/services so the interface can be tested
without a live Firebase project.

## Security and data rules

- Never commit `.env` files, Firebase private keys, service-account files,
  access tokens, passwords, or real internship application data.
- Use clearly synthetic information in examples, screenshots, fixtures, and
  tests.
- Treat Firestore security rules as required application code, not an optional
  deployment step.
- Default new database access rules to denied, then grant only the access needed
  by an authenticated user.
- Do not place privileged Firebase Admin credentials in browser code.
- Validate user-controlled data before storing or displaying it.

## User-interface expectations

- Prefer small React components with descriptive names.
- Include labels for form controls and preserve keyboard navigation.
- Represent loading, empty, success, and error states deliberately.
- Avoid relying on color alone to communicate status.
- Keep layouts usable on both mobile and desktop screens.

## Change workflow

- Read the relevant issue and existing documentation before editing code.
- Keep each change focused on one requirement.
- Use short feature branches and descriptive commits.
- Update documentation when behavior, setup, or architecture changes.
- Do not rewrite or discard another team member's unrelated work.
- Do not push, merge, deploy, or modify Firebase data unless the task explicitly
  authorizes that action.

## Verification expectations

Run `npm run check` before handoff. For workflow or navigation changes, also run
`npm run test:browser` and `npm run test:production`. Browser tests use installed
Google Chrome and simulate cloud operations without writing to the live Firebase
project. Report any check that could not be run and explain why.

A feature is complete only when its required behavior works, failure states are
handled, relevant tests pass, and user-facing documentation is current.
