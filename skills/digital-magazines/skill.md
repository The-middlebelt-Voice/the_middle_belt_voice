# Digital Magazines Skill

## Purpose
Treat magazine editions as a first-class publication type, not just attachments on blog posts.

## Scope and metadata
Support an archive/listing, edition details, cover image, publication date, issue number if applicable, description, file reference, status, and admin upload/publish/archive workflow. Align fields with the current schema and avoid duplicate metadata.

## File handling
Use the media-storage skill. Validate actual file type, allowed format, size, and staff permissions. Use safe object keys; never trust a supplied filename. Do not store large files in database rows or expose storage credentials. Public editions may use a deliberate public-access policy; private files should use short-lived signed URLs. Do not expose internal storage paths.

## Reader experience
Show cover, title, issue/date, description, and clear read/open/download actions. Include loading, failure, and unsupported-browser states. Provide a usable mobile fallback or download option if embedded PDF viewing is impractical. Controls must be keyboard accessible.

## Publishing and lifecycle
Only authorized staff can upload, replace, publish, or archive editions. Replacing a file must not leave an unintended old public copy. Consider cache invalidation and audit history. Do not delete files still referenced by published editions without a safe replacement plan.

## API, SEO, and testing
Document public published-edition endpoints separately from protected admin operations. Validate IDs/slugs and pagination. Use meaningful cover alt text, unique metadata, and descriptive links. Test visibility, permissions, invalid files, size limits, signed URL expiry, replacement/deletion, and reader failures.

## Completion
Readers can discover and open published editions; staff can manage them securely; file access follows the documented policy. Inspect existing storage before introducing a new provider, and never invent issue dates or magazine contents.
