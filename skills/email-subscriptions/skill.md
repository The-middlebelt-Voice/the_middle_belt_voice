# Email Subscriptions Skill

## Purpose
Let readers subscribe to selected categories/topics by email without creating a public account.

## Reader flow
A reader selects topics and enters an email. Validate it and explain the purpose. Send a verification link/code; activate only after verification (double opt-in). Let the reader manage preferences and unsubscribe without logging in.

## Data and consent
Store normalized email, topic/category IDs, verification state and timestamps, consent context as appropriate, unsubscribe state, and minimal delivery metadata. Enforce uniqueness for email/topic combinations. Do not create a general reader account.

## Tokens and preferences
Use cryptographically secure, single-use, expiring verification tokens; store token hashes where practical. Bind tokens to the intended email/action, invalidate after use or expiry, and never log raw tokens. Preference changes must be authorized. Unsubscribe links must be secure, scoped, simple, and promptly suppress future non-essential email. Avoid revealing another person's subscription status.

## Sending and deliverability
Send alerts only for eligible published content in selected topics. Never send drafts or test content to real subscribers. Prevent duplicate sends for the same publication/subscriber. Use a queue/retry strategy when appropriate. Respect bounce, complaint, and suppression events. Do not reveal recipients to one another. Configure SPF, DKIM, and DMARC for the sending domain and document external setup.

## UX and API
Document subscribe, verify, preference, and unsubscribe endpoints. Provide pending verification, success, expired token, duplicate, and failure states. Use generic responses where needed to prevent email enumeration.

## Testing and completion
Test double opt-in, expiry/reuse, duplicates, category changes, unsubscribe suppression, bounce/complaint handling, and duplicate alert prevention. Never commit provider secrets, real subscriber lists, or raw tokens.
