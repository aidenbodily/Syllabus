# Syllabus

Syllabus is a web application for organizing internship applications,
tracking their progress, and storing common application answers for reuse.

The main application uses **React, Tailwind CSS, and Vite**. Dashboard,
applications, saved answers, resumes, and recommendations are implemented in
`src/pages/`. The original HTML application is preserved in [`legacy/`](legacy/README.md).

## Run locally

From the `Syllabus` directory:

```bash
npm install
npm run dev
```

Open **http://127.0.0.1:5174**. Use Node 20.19+, 22.13+, or 24+.

```bash
npm run check            # Formatting, lint, unit tests, production build
npm run test:browser     # Browser workflow tests (installed Google Chrome)
npm run test:production  # Build and test the compiled app
npm run preview         # Preview dist/
npm run demo            # Same screens with sample data, on port 5175
```

See [development](docs/development.md) for component guidance, data behavior,
Firebase settings, and the migration notes.

## Team Members

- Kyle Green
- Miles Hemmert
- Aiden Bodily
- Simon Taunima

## Software Description

Syllabus will help users keep internship searches organized in one place. The
initial product will track applications and their statuses, preserve commonly
used application answers, and make important information easier to revisit.
Internship discovery may be explored after the core tracking workflow is
complete.

## Stack

- Vite
- React
- Tailwind CSS
- Firebase

See [docs/architecture.md](docs/architecture.md) for the implemented boundaries.
Applications and answers persist locally in the browser. Resumes persist locally
when signed out, or in the existing Firebase project when signed in.

## Software Features

- [x] Track internships and applications locally
- [x] Record application status, dates, links, and notes
- [x] Store commonly used answers for reuse
- [x] Google sign-in and Firebase storage for applications, answers, and resumes
- [x] Upload, edit, tag, search, open, download, and delete resumes
- [x] Filter or search saved applications and answers
- [ ] Explore internship discovery from approved external sources

## Team Communication

The team communicates through Discord.

## Team Responsibilities

| Responsibility                        | Team Member(s) |
| ------------------------------------- | -------------- |
| Conducting meetings                   | Miles Hemmert  |
| Maintaining the team assignment list  | Miles Hemmert  |
| Ensuring GitHub is working            | Kyle Green     |
| Maintaining documentation             | Aiden Bodily   |
| Creating and displaying presentations | Simon Taunima  |
| Submitting team assignments           | Kyle Green     |

## Repository Layout

```text
index.html       Vite entry point that mounts React
public/         Logo, fonts, and other static assets
src/
  App.jsx        Connects Google sign-in, Firebase data, and resumes
  Workspace.jsx  Hash navigation and the current page
  main.jsx       React entry point
  components/    Reusable layout, cards, form fields, and dialogs
  pages/         Dashboard, applications, answers, resumes, recommendations
  hooks/         Browser persistence, authentication, resume operations
  services/      Firebase access
  styles/        Fonts, colors, and component styles
  utils/         Validation, filtering, date and file formatting
tests/           Unit, browser, and production tests
demos/           The same screens with in-memory sample data
docs/            Architecture and team/development documentation
legacy/          Preserved HTML version, earlier scaffold, and tooling snapshots
vite.config.js   Main React + Tailwind build configuration
```

## Reflections

Sprint reflections will be added here or linked from `docs/` as the team
completes each sprint.
