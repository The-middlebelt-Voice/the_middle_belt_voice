# Frontend Architecture Skill

## Purpose
Set conventions for Next.js App Router, TypeScript, and Tailwind CSS v4.

## Scope and structure
Build public pages, protected admin screens, reusable components, API integration, interaction states, metadata, accessibility, and responsive layouts. Keep route pages focused on composition and data loading; place reusable UI in components and feature logic in feature modules. Follow the repository's current structure instead of reorganizing it without need.

## App Router
Prefer Server Components for content that does not need browser state. Add `"use client"` only for interactive behavior, effects, or browser APIs. Use route-level loading, error, and not-found handling where appropriate. Protect admin pages, but always enforce authorization on the backend too; hiding a control is not security.

## TypeScript and API
Use strict, explicit types; avoid `any`. Centralize API base URL and common request/error handling. Do not hard-code localhost in production paths or expose server-only variables to client bundles. Handle network errors, timeouts, non-2xx responses, and malformed data. Frontend validation improves usability; backend validation is authoritative.

## State and UX
Interactive features need loading, submitting, success, empty, validation-error, server-error, and retry states as relevant. Prevent duplicate submissions. Use accessible dialogs and inline feedback/toasts rather than browser `alert()` for ordinary confirmations. Do not cache private admin data across users.

## Security
Treat browser input as untrusted. Never put provider secrets in client code or store admin session secrets in localStorage. Render user-generated comments/messages as text unless sanitized rich text is explicitly supported. Never trust client-supplied roles or moderation status.

## Accessibility and testing
Use semantic HTML, labels, keyboard navigation, visible focus, screen-reader names, responsive layouts, and reduced-motion support. Test routes, forms, API integration, error states, and important keyboard flows. Run type checks, lint, tests, and production build where configured.

## Completion
No broken links, unexplained console errors, unsafe rendering, or contract mismatches. Inspect existing styles and components first; preserve unrelated work and implement only the requested phase.
