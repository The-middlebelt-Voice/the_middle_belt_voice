# Admin Dashboard Skill

## Purpose
Provide secure tools for authorized staff to manage editorial content and reader operations.

## Scope
Implement only approved admin functions, which may include overview metrics, articles, categories, magazines, comments/moderation, guest conversations, notifications, email subscriptions, media, and staff roles.

## Access control
Protect admin routes and every backend operation. Use explicit role/permission checks for each action. Do not rely on obscured links or client-side guards. Prevent cross-account data exposure and audit high-impact actions where appropriate.

## UX
Use clear navigation, breadcrumbs or page titles, responsive forms, searchable/filterable tables when needed, pagination, empty/loading/error states, and confirmation dialogs for destructive actions. Show actionable validation errors. Avoid browser `alert()` and avoid fake metrics or hard-coded success messages.

## Content safety
Distinguish draft, review, scheduled, published, and archived states as supported. Confirm publishing, unpublishing, deletion, and file replacement actions. Prevent accidental loss of content. Make moderation decisions clear and preserve audit context where required.

## Data handling
Use backend APIs and typed contracts. Do not return secrets, raw tokens, unnecessary guest data, or subscriber lists to unauthorized staff. Use server-side pagination for large collections. Never store admin credentials in localStorage.

## Testing and completion
Test role boundaries, invalid forms, destructive confirmations, pagination/filtering, errors, and sensitive data isolation. Verify all actions persist on the backend and survive refresh. Reuse design-system components and implement only the requested phase.
