# Authentication and Authorization Skill

## Purpose
Secure staff/admin access while keeping public readers account-free.

## Product rules
Do not require ordinary readers to register. Authentication is for approved administrative/editorial roles. Public guest tokens used for comments, messaging, or subscriptions are not staff accounts.

## Authentication
Use a maintained password-hashing library with an appropriate work factor. Provide the approved login, logout, session expiry, password reset, and account recovery flows. Use secure, HttpOnly, SameSite cookies for browser sessions where appropriate, with HTTPS in production and CSRF defenses matched to the session design. Do not store admin session secrets in localStorage. Avoid leaking whether a staff email exists during recovery.

## Authorization
Define explicit roles and permissions (for example admin/editor/moderator only if the product requires them). Enforce permissions on the server for every protected endpoint and socket action. Check resource ownership/access, not merely whether a user is logged in. Frontend route guards are supplementary only.

## Abuse prevention
Rate-limit login and recovery, use generic errors, monitor suspicious activity without logging secrets, and provide safe account disable/revocation behavior. Do not implement insecure custom cryptography or hand-roll session token formats.

## Secrets and audit
Keep secrets in environment configuration, rotate compromised credentials, and never seed default production passwords. Audit high-impact actions such as role changes, publishing, moderation, and account recovery where appropriate.

## Testing and completion
Test login/logout, expiry, reset tokens, revoked sessions, role boundaries, IDOR attempts, CSRF/session behavior, rate limits, and unauthenticated access. Preserve the account-free public-reader model.
