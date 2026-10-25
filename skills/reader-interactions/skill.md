# Reader Interactions Skill

## Purpose
Implement likes and comments without requiring public reader accounts.

## Guest identity
Use the least intrusive mechanism that meets product requirements, such as a server-issued random guest token in a suitable secure cookie. Do not use raw IP addresses as public identity. If IP-derived abuse signals are necessary, minimize retention and restrict access. Never trust a client-supplied guest ID without verification.

## Likes
Define whether each guest can like an article once and whether the action toggles. Enforce uniqueness on the server/database. Make repeated requests idempotent or document toggle semantics. Return accurate counts and current state. Rate-limit and guard against trivial count manipulation.

## Comments
Validate length and required fields. Store article relation, moderation state, timestamps, and only the minimum guest attribution needed. Follow the approved policy for immediate publication versus moderation. Escape text by default; sanitize rich text with an explicit allowlist if supported. Authorized moderators can hide/remove content and should have audit records where appropriate.

## Abuse and privacy
Use layered protections such as rate limits, honeypots, duplicate detection, spam checks, and CAPTCHA only when justified. Do not rely solely on client-side controls. Avoid permanent bans based only on potentially shared IPs. Explain data collection and retention; never expose guest tokens, raw IPs, or internal moderation notes.

## API and UI
Document endpoints, schemas, validation errors, pagination, count semantics, and moderation permissions. Show submitting, success, duplicate, rate-limited, pending moderation, and failure states. Prevent accidental duplicate submissions.

## Testing and completion
Test duplicate/concurrent likes, invalid input, XSS payloads, rate limits, comment visibility, permissions, moderation, and deletion. Readers can interact without registration and all controls are enforced server-side. Do not add public registration as a shortcut.
