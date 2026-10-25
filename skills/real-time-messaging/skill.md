# Real-Time Messaging Skill

## Purpose
Provide persistent guest-to-admin conversations with live updates.

## Persistence and access
Messages and conversation state must be stored in the database. Socket.IO is for low-latency delivery, not the source of truth. A disconnected guest/admin must retrieve permitted history through the API. Use an unguessable, revocable guest conversation token or equivalent access mechanism. Do not rely on sequential IDs for authorization.

## Data and privacy
Store only necessary contact details, conversation status, assignment, timestamps, and messages. Validate and limit message length. Avoid logging full message bodies by default. Prevent guests from reading or sending to another guest's conversation.

## Socket.IO rules
Authenticate admin sockets using the approved session mechanism. Authorize room joins server-side; never trust a client-supplied room ID. Validate event names and payloads. Persist the message before emitting an event, then emit a minimal payload only to authorized recipients. Handle duplicates, ordering, reconnects, and missed events. Never broadcast private messages to a global room.

## Admin inbox and unread state
Provide authorized conversation listing, history, unread state, status, and assignment as approved. Persist read/unread changes. Derive unread counts from persisted state or update them transactionally. Use stable pagination.

## Failure handling
If socket delivery fails after persistence, the message must remain retrievable via API. Provide connection status and safe retry behavior. Do not promise delivery/read receipts unless those states are actually recorded.

## Security and testing
Rate-limit new conversations and messages. Protect HTTP and socket paths with authorization and validation. Test room access, unauthorized conversation access, reconnects, duplicates, persistence, unread counts, rate limits, and database/socket failures. Reuse existing event contracts and document any scaling requirement before adding a Redis adapter.
