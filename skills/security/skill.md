# Security Skill

## Purpose
Apply consistent security controls across public pages, API endpoints, admin tools, realtime events, uploads, and email workflows.

## Threat model
Treat every browser request, URL parameter, file, comment, message, socket payload, webhook, and provider response as untrusted. Consider unauthorized admin access, spam, enumeration, XSS, CSRF, SSRF, injection, abusive uploads, leaked tokens, and denial-of-service.

## Core controls
- Validate request bodies, params, queries, and socket payloads with schemas.
- Use parameterized ORM queries; never concatenate untrusted input into SQL.
- Apply secure headers, restrictive CORS, sensible body limits, rate limiting, and request timeouts.
- Enforce authorization server-side on every protected resource and socket room.
- Escape user content; sanitize supported rich text with an allowlist.
- Protect cookie-based mutations against CSRF.
- Verify webhook signatures against the raw body where required and reject replayed/invalid events.
- Use secure, expiring, scoped tokens and avoid logging them.
- Keep secrets out of Git, browser bundles, errors, and logs.
- Limit upload formats/sizes and keep private storage private.

## Privacy
Collect the minimum data needed. Restrict access to guest contact details, messages, moderation signals, and subscriber lists. Define retention and deletion behavior. Avoid exposing raw IPs or internal staff data publicly.

## Error handling and monitoring
Return safe, consistent error responses; never expose stack traces in production. Log request IDs and operational details without passwords, cookies, authorization headers, raw tokens, or unnecessary message content. Monitor repeated failures and abuse patterns.

## Verification
Test authentication/authorization boundaries, IDOR, XSS, CSRF, injection, rate limits, token expiry, webhook verification, upload restrictions, CORS, and privacy isolation. Fix security-relevant dependency findings according to risk; do not blindly apply breaking upgrades.

## Completion
Document residual risks and external configuration. Never claim security is complete based only on lint/build success. Preserve existing behavior while fixing vulnerabilities.
