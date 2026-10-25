# Notifications Skill

## Purpose
Implement persistent notifications for approved admin events and reader-facing workflows.

## Source of truth
Database records are authoritative. Socket events only tell connected clients that something changed. Users must recover notifications after refresh/reconnect.

## Data and creation
A notification may include recipient, type, concise title/body or structured payload, related entity reference, creation time, read state/time, and optional deduplication key. Avoid storing unnecessary sensitive content. Create notifications as part of the business operation or through a reliable job/outbox pattern when needed. Use stable deduplication keys to prevent duplicates on retries.

## Realtime and read state
Authorize socket connections and recipient room membership. Emit only to intended recipients or authorized staff groups. Keep payloads small and secret-free. On reconnect, fetch notifications and unread count from the API. Mark-read and mark-all-read endpoints must enforce authorization and be idempotent.

## UI and privacy
Support loading, empty, unread, read, failure, and reconnect states. Use accessible controls and links only to entities the current user can access. Do not leak notifications across staff accounts or render arbitrary HTML from payloads.

## Testing and completion
Test recipient isolation, duplicate prevention, unread counts, mark-read behavior, pagination, reconnect synchronization, and realtime delivery failure. Reuse existing socket/API conventions; never substitute socket events for persistence.
