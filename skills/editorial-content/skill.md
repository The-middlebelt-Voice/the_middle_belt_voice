# Editorial Content Skill

## Purpose
Guide articles, categories, tags, bylines, and the publication lifecycle.

## Editorial principles
Cover political developments and public affairs affecting Nigeria's Middle Belt with clarity, source attribution, accuracy, context, and transparency. Do not design the platform to favor a party, candidate, ethnic group, or political position by default.

## Content model
Align fields with the existing database. Common fields may include title, slug, summary, body, featured image and alt text, author/byline, category, tags, source references, status, publication/update timestamps, and SEO metadata. Editorial labels such as analysis, opinion, interview, or sponsored content may be used if approved. Do not add optional fields without a phase requirement.

## Lifecycle and permissions
Support only the approved states, such as draft, review, scheduled, published, and archived. Drafts must never appear in public endpoints. Enforce server-side permissions for creating, editing, reviewing, scheduling, publishing, unpublishing, and archiving. Validate schedule time zones and slug uniqueness. Record audit history for important changes where supported. Revalidate public caches after publication or edits.

## Categories and rendering
Normalize category names/slugs and prevent duplicates. Do not delete categories with linked content without a safe reassignment policy. Public articles should display available title, byline, category, dates, media, body, and related stories. Distinguish original publication date from updated date. Do not fabricate authors or sources.

## Content security and search
Treat submitted content as untrusted. Escape plain text; if rich text/Markdown is supported, sanitize it using a maintained sanitizer and explicit allowlist. Do not render arbitrary HTML/scripts. Search must exclude drafts and private editorial notes and validate pagination/filter parameters.

## Testing and completion
Test publication visibility, role restrictions, slug uniqueness, category assignment, scheduling, sanitization, search, and cache invalidation. Preserve content during migrations. Never seed fake political news as if it were real.
