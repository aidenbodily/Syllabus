# Initial Architecture

## Status

This document records the intended boundaries only. No framework, Firebase
project, or deployment has been configured yet.

## Front end

Vite will provide the development and build tooling. React will organize the
interface into pages and reusable components. Tailwind CSS will provide the
shared styling system.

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

The exact schema, authentication method, security rules, and routing structure
will be decided before implementation.
