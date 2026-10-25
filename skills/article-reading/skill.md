# Article Reading Skill

## Purpose
Deliver a clear, accessible, fast article-reading experience.

## Article page
Display available headline, summary, byline, category, original publication date, update date when relevant, hero image with alt text, body, and related stories. Clearly label opinion, analysis, interview, or sponsored content when those labels exist. Do not invent missing authors, sources, or timestamps.

## Rendering and trust
Render article content safely. Plain text should remain text; supported rich text must be sanitized. Use canonical URLs and stable slugs. External source links should be descriptive and safe. Do not expose drafts, internal notes, or preview content through public routes.

## Reader tools
Provide sharing controls, category navigation, and approved like/comment interactions without forcing public account creation. Sharing must work when browser share APIs are unavailable. Interactions should have loading, success, duplicate, rate-limit, and error states.

## Performance and SEO
Use responsive images, reserved dimensions, appropriate loading priority for the hero, and lazy loading for below-the-fold media. Provide unique metadata, Open Graph/Twitter metadata where configured, and structured data only when accurate. Avoid duplicate fetches and stale published content.

## Accessibility
Use a logical heading order, readable line length, accessible buttons, descriptive links, captions/alt text, keyboard focus, and sufficient contrast. Avoid autoplaying audio/video.

## Testing and completion
Test published/unpublished visibility, missing articles, dates, related content, sanitized body content, mobile reading, share fallback, metadata, and interaction failures. Follow the editorial-content and reader-interactions skills.
