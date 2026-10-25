# Media Storage Skill

## Purpose
Manage article images, magazine files, and other approved uploads securely.

## Storage design
Use the project's chosen S3-compatible object storage or existing provider adapter. Store file metadata and object references in PostgreSQL, not large file bytes. Keep credentials server-side. Never expose secret access keys in frontend bundles or logs.

## Upload validation
Authenticate and authorize uploaders. Enforce size limits, allowed extensions, verified MIME/type, and safe generated object keys. Do not trust client filenames or `Content-Type` alone. Consider malware scanning and image re-encoding where suitable. Reject unsupported or suspicious files. Avoid serving uploaded HTML or executable content from the application's origin.

## Access control
Define which files are public and which are private. Private files require backend authorization and short-lived signed URLs or equivalent controlled delivery. Signed URLs must expire and must not be logged or embedded in public pages. Do not make a whole bucket public simply to simplify uploads.

## Lifecycle
Handle replacement, deletion, orphan cleanup, and database/storage consistency. Do not delete an object still referenced by published content. Use safe cleanup jobs and record failures for retry. For public images, use stable URLs and appropriate cache headers; invalidate caches when files are replaced.

## Testing and completion
Test invalid types, oversized files, unauthorized uploads/downloads, signed URL expiry, storage failures, replacement/deletion, and orphan handling. Document provider-specific environment variables and external bucket policy setup. Never commit storage credentials.
