# Syllabus

Syllabus is a planned web application for organizing internship applications,
tracking their progress, and storing common application answers for reuse.

> **Project status:** Local browser-based MVP. The dashboard, application
> tracker, reusable answer library, and resume library are implemented without
> a backend. Firebase integration is planned for a later phase.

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

## Planned Architecture

- Vite
- React
- Tailwind CSS
- Firebase

See [docs/architecture.md](docs/architecture.md) for the initial architectural
boundaries. Technology setup and application code will be added in a future
sprint.

## Software Features

- [x] Track internships and applications locally
- [x] Record application status, dates, links, and notes
- [x] Store commonly used answers for reuse
- [ ] Support secure user accounts and private data
- [x] Filter or search saved applications and answers
- [ ] Explore internship discovery from approved external sources

## Team Communication

The team communicates through Discord.

## Team Responsibilities

| Responsibility | Team Member(s) |
| --- | --- |
| Conducting meetings | Miles Hemmert |
| Maintaining the team assignment list | Miles Hemmert |
| Ensuring GitHub is working | Kyle Green |
| Maintaining documentation | Aiden Bodily |
| Creating and displaying presentations | Simon Taunima |
| Submitting team assignments | Kyle Green |

## Repository Layout

```text
docs/          Planning and team documentation
index.html     Future Vite HTML entry point
public/        Future static assets
src/
  App.jsx     Future root React component
  main.jsx    Future React entry point
  components/ Future reusable React components
  pages/      Future application pages
  services/   Future Firebase service boundaries
  styles/     Future shared and Tailwind styles
vite.config.js Future Vite configuration
```

## Reflections

Sprint reflections will be added here or linked from `docs/` as the team
completes each sprint.
