# Design System Skill

## 1. Purpose

This skill defines the visual identity, layout rules, component standards, typography, colors, responsive behavior, accessibility, and UI consistency for **The Middle Belt Voice**.

The Middle Belt Voice is a digital news, journalism, blog, and magazine platform focused on delivering trustworthy information, meaningful stories, opinions, features, and digital publications.

The website should feel like a professional editorial publication: authoritative, modern, readable, credible, accessible, and visually engaging.

Every frontend implementation must follow this design system unless the project owner explicitly requests a change.

## 2. Primary Objectives

- Establish a consistent visual identity across the entire website.
- Create a professional news homepage inspired by modern editorial and digital journalism websites.
- Make articles, categories, featured stories, and magazines easy to discover.
- Prioritize readability, content hierarchy, and editorial credibility.
- Support mobile, tablet, laptop, and desktop layouts.
- Maintain consistent styling across public pages and admin pages.
- Reuse existing components and design tokens instead of duplicating styles.
- Preserve existing application functionality and backend integration.
- Support subtle animations through the dedicated animation skill.

## 3. Brand Identity

### Brand name

The official platform name is **The Middle Belt Voice**.

Use the full brand name where appropriate. Do not replace the project branding with names, logos, or slogans from reference websites.

### Brand personality

The interface should communicate:

- Trustworthiness
- Credibility
- Clarity
- Professional journalism
- Regional relevance
- Modern digital publishing
- Editorial independence
- Accessibility

### Visual direction

Use a refined editorial design with:

- A deep navy or ink-colored header.
- Clean white and off-white content surfaces.
- Strong, readable headlines.
- Restrained accent colors.
- High-quality editorial imagery.
- Clear content categories and metadata.
- Consistent spacing and alignment.
- Subtle borders and restrained shadows.
- Intentional whitespace.
- Responsive story grids.

Avoid excessive gradients, oversized rounded cards, unnecessary glassmorphism, distracting backgrounds, and generic SaaS-dashboard styling on public editorial pages.

## 4. Color System

Define reusable color tokens using CSS variables and Tailwind CSS utilities. Avoid scattering arbitrary hex values throughout components.

Recommended initial palette:

| Token | Value | Purpose |
|---|---|---|
| Brand primary | `#14243A` | Main header, footer, prominent navigation |
| Brand secondary | `#203A59` | Secondary brand surfaces |
| Brand accent | `#C84536` | Important editorial accents and breaking-news indicators |
| Page background | `#F5F6F8` | General page background |
| Surface | `#FFFFFF` | Cards, article surfaces, navigation panels |
| Primary text | `#182230` | Headlines and primary content |
| Secondary text | `#596579` | Descriptions and supporting copy |
| Muted text | `#758195` | Timestamps and secondary metadata |
| Border | `#E1E5EA` | Dividers, borders, card outlines |
| Success | `#247A4B` | Successful actions and confirmations |
| Warning | `#A86512` | Warnings |
| Error | `#B42318` | Errors and destructive-action feedback |

These are initial design tokens, not permission to introduce inconsistent colors. If the existing project already has an approved palette, inspect it before changing it. Consolidate conflicting colors into a coherent token system.

### Color rules

- Use navy for primary brand surfaces and important navigation.
- Use the accent color selectively for breaking news, selected indicators, and important editorial emphasis.
- Use white and neutral surfaces to support readability.
- Ensure text and controls have sufficient contrast.
- Do not use color alone to communicate status.
- Avoid making every button, icon, label, or card use the accent color.
- Do not use red for ordinary content when it could imply an emergency or error.

## 5. Typography

Use a consistent typographic hierarchy appropriate for journalism.

### Font direction

- Headlines: a strong editorial serif or a carefully selected display font.
- Body text: a highly readable sans-serif.
- Navigation and metadata: a clear sans-serif with restrained weight.

Inspect existing font configuration before introducing new fonts. Prefer locally available or appropriately loaded fonts, and avoid unnecessary external font requests.

### Typography scale

Use responsive typography with Tailwind utilities or shared CSS tokens.

Recommended hierarchy:

- Display headline: approximately `2.5rem–4rem` on large screens.
- Page title: approximately `2rem–3rem`.
- Featured article headline: approximately `1.5rem–2.25rem`.
- Section heading: approximately `1.25rem–1.75rem`.
- Card headline: approximately `1rem–1.25rem`.
- Body copy: approximately `1rem–1.125rem`.
- Metadata and captions: approximately `0.75rem–0.875rem`.

Scale typography responsively. Do not allow headlines to overflow, overlap, or become excessively small on mobile.

### Typography rules

- Establish a clear distinction between headlines, summaries, body text, and metadata.
- Use comfortable line height for long-form reading.
- Avoid overly long line lengths in article bodies.
- Use consistent font weights.
- Do not use all caps for long headlines or paragraphs.
- Preserve semantic heading order.
- Avoid applying the same font size to every heading.

## 6. Layout and Spacing

Use a consistent spacing scale, preferably Tailwind's spacing utilities and shared layout components.

Recommended spacing increments:

`4px, 8px, 12px, 16px, 24px, 32px, 48px, 64px`

### Page layout

- Use a centered content container with a consistent maximum width.
- Maintain consistent horizontal page gutters.
- Use a responsive grid for editorial content.
- Align major sections to the same content boundaries.
- Keep sufficient whitespace between major sections.
- Avoid excessive vertical gaps that push important stories too far down the page.

### Responsive content widths

Use a consistent container strategy rather than hardcoding unrelated widths across pages.

- Small screens: fluid width with comfortable side padding.
- Medium screens: wider content area with responsive columns.
- Large screens: centered editorial layout with a sensible maximum width.

### Editorial grids

- Desktop featured-news area: three-column layout where appropriate, with a dominant lead story and secondary story sidebar.
- Featured article grid: four columns on sufficiently wide screens.
- Tablet: two-column grids where suitable.
- Mobile: primarily one-column content, with compact horizontal layouts only when they remain readable.

The layout must adapt to the available content. Do not force a rigid grid when a story title, image, or description needs more room.

## 7. Global Header and Navigation

The global header should reflect a professional news publication.

### Desktop header

Include, where supported by the existing project:

- The Middle Belt Voice logo or wordmark.
- Primary navigation links.
- Search access.
- A subscription action only if a real subscription feature exists.
- A mobile navigation trigger at smaller breakpoints.

### Navigation rules

- Use the brand's dark navy background when appropriate.
- Keep navigation labels short and readable.
- Clearly indicate the active page or section.
- Provide visible hover, focus, and active states.
- Ensure every navigation item has a meaningful destination.
- Do not add dead links or nonfunctional buttons.
- Do not invent subscription, account, or membership features.
- Ensure the mobile navigation opens, closes, and supports keyboard interaction.

## 8. Breaking News and Trending Content

A breaking-news ticker may appear below the global header if the platform has suitable content.

- Use a visually distinct but restrained editorial treatment.
- Use the accent color for the breaking-news label.
- Keep headlines readable and concise.
- Allow users to open the related article.
- Ensure the ticker works with keyboard navigation and screen readers.
- Do not animate headlines continuously in a way that makes reading difficult.
- Respect reduced-motion preferences.
- Hide the section or show a suitable alternative when there is no valid content.

Never invent breaking-news stories, timestamps, trending metrics, or live status.

## 9. Homepage Structure

Build the homepage as a coherent editorial experience.

Recommended section order:

1. Global header and navigation.
2. Breaking-news or trending strip, when applicable.
3. Featured editorial hero.
4. Category navigation.
5. Featured articles.
6. Latest news.
7. Popular or editor-selected stories, when supported by real data.
8. Dedicated magazine highlights.
9. Opinion, analysis, or features, when supported.
10. Newsletter section, only if a real subscription workflow exists.
11. Global footer.

### Featured hero

Use an editorial grid that can include:

- A short publication introduction or editorial statement.
- One prominent lead story with a strong image.
- A compact list of secondary stories.
- Headline, category, publication date, and author where available.

On smaller screens, reorganize the columns into a logical reading order.

### Homepage rules

- Give the lead story visual prominence.
- Avoid repeating the same article across every section unless intentional.
- Use real article data and image fields.
- Display useful empty states when content is unavailable.
- Do not fabricate article counts, reader statistics, or popularity rankings.

## 10. Article Cards and Editorial Content

Create reusable components for article presentation.

A standard article card may include:

- Cover image.
- Category label.
- Headline.
- Short excerpt.
- Publication date.
- Author or byline, when available.
- Reading-time estimate, only if supported or calculated reliably.

### Article-card rules

- Use consistent image aspect ratios within the same grid.
- Use `object-fit: cover` where appropriate.
- Provide meaningful alternative text for informative images.
- Avoid text overlays that reduce readability.
- Keep clickable areas clear and accessible.
- Prevent headlines from overflowing their containers.
- Avoid unnecessary card shadows and excessive corner rounding.
- Make cards visually consistent while allowing the lead story to stand out.

## 11. Dedicated Magazine Experience

The Middle Belt Voice must have a dedicated magazine area, separate from the standard article feed.

The magazine experience should support existing magazine functionality, such as:

- Magazine listing page.
- Magazine cover images.
- Magazine titles and descriptions.
- Issue dates or issue numbers, when available.
- Magazine detail pages.
- Reading or viewing an issue.
- Download access, if the backend already supports it.
- Search, filtering, or pagination, if implemented.

### Magazine presentation

- Treat each magazine issue as an editorial publication.
- Use prominent cover artwork.
- Preserve the cover's aspect ratio.
- Clearly distinguish magazines from ordinary news articles.
- Use responsive magazine grids.
- Show a helpful empty state when no issues are published.

Do not invent downloadable PDFs, publication dates, issue numbers, or reading functionality that the backend does not provide.

## 12. Article Detail Pages

Article pages should prioritize comfortable reading.

Include supported information such as:

- Article headline.
- Subtitle or summary.
- Author and publication date.
- Featured image.
- Article body.
- Category and related stories.
- Share controls, where implemented.
- Like and comment interactions, where supported.

### Reading experience

- Use a readable content width.
- Separate paragraphs and sections with consistent spacing.
- Render headings, lists, links, quotations, and media correctly.
- Avoid distracting motion.
- Ensure links and interactive controls are easy to identify.
- Do not interrupt article reading with unnecessary modals.

## 13. Comments, Likes, and Messages

Visitors should be able to use the public interactions supported by the platform without creating an account.

### Interaction UI

- Provide clear like and unlike states.
- Show comment forms with appropriate validation.
- Display submission progress and success or error feedback.
- Make message forms straightforward to use.
- Prevent duplicate submissions while a request is processing.
- Use modal confirmations only when a decision genuinely needs confirmation.
- Prefer inline status messages or accessible toast notifications over browser alerts.

Follow the existing backend's actual validation, moderation, and authorization rules. Never assume that hiding a control provides security.

Do not introduce public account registration or login requirements for ordinary visitors.

## 14. Forms and Feedback

All forms must provide clear feedback.

Required states where relevant:

- Default.
- Focused.
- Invalid.
- Submitting.
- Successful.
- Failed.
- Disabled.

### Form rules

- Associate labels with their inputs.
- Explain validation errors in plain language.
- Preserve entered values after recoverable errors.
- Prevent accidental repeated submissions.
- Make error messages visible to screen readers.
- Avoid browser `alert()` for ordinary application feedback.
- Use the existing notification or modal system where available.

## 15. Admin Interface

The admin interface should be visually consistent with the brand while prioritizing productivity.

Use:

- Clear navigation.
- Consistent forms and tables.
- Search and filtering where appropriate.
- Distinct publishing statuses.
- Confirmation dialogs for destructive operations.
- Loading, empty, and error states.
- Clear separation between public content and administrative controls.

Do not redesign the admin interface in a way that removes existing capabilities or changes its authorization model.

Admin-only actions must remain protected by server-side authorization.

## 16. Buttons and Interactive Controls

Define consistent variants:

- Primary: main action.
- Secondary: alternative action.
- Outline: lower-emphasis action.
- Ghost: minimal visual action.
- Destructive: actions that delete or irreversibly remove content.

All controls must include:

- Visible focus state.
- Hover state where appropriate.
- Active state.
- Disabled state.
- Loading state for asynchronous actions.

Use semantic buttons for actions and links for navigation.

Do not make noninteractive elements appear clickable.

## 17. Images and Media

- Use the actual images supplied by content records or the existing media system.
- Preserve intended aspect ratios.
- Use responsive image handling supported by the project.
- Add appropriate alternative text.
- Lazy-load below-the-fold images where suitable.
- Prioritize the main above-the-fold image when supported by the framework.
- Avoid layout shifts by reserving image space.
- Do not replace missing images with unrelated or misleading imagery.
- Do not introduce external image services without checking project configuration and permissions.

## 18. Responsive Design

Support at least:

- Small mobile screens.
- Large mobile screens.
- Tablets.
- Laptops.
- Wide desktop screens.

### Responsive rules

- Prevent horizontal page overflow.
- Collapse navigation appropriately.
- Reorganize editorial grids for narrow screens.
- Maintain readable headline sizes.
- Keep forms and controls usable with touch.
- Ensure modals fit inside the viewport.
- Avoid tiny tap targets.
- Test long headlines and missing images.
- Do not merely scale down the desktop layout; redesign the content hierarchy where necessary.

## 19. Accessibility

Follow practical WCAG accessibility principles.

- Use semantic HTML.
- Maintain sufficient color contrast.
- Use keyboard-accessible navigation and controls.
- Provide visible keyboard focus.
- Associate form labels and errors correctly.
- Use meaningful alternative text.
- Provide accessible names for icon-only buttons.
- Respect reduced-motion preferences.
- Avoid conveying information through color alone.
- Use appropriate landmarks and heading hierarchy.
- Ensure dialogs manage focus and can be closed accessibly.

## 20. Design Tokens and Component Architecture

- Centralize shared colors, typography, spacing, borders, radii, and shadows.
- Prefer reusable components for headers, footers, article cards, magazine cards, buttons, badges, forms, dialogs, and feedback states.
- Follow the existing project folder conventions.
- Reuse existing UI libraries and components where appropriate.
- Avoid introducing a new UI library without a clear reason.
- Do not duplicate global styles in individual pages.
- Keep component APIs typed with TypeScript.
- Keep server and client components appropriate to their responsibilities.

## 21. Animation Integration

Follow `skills/animation/skill.md` for animation behavior.

The design system defines how elements look; the animation skill defines how they move and respond.

Animations must support usability and should never delay access to important content.

## 22. Content Integrity

- Use content returned by the existing backend or approved local fixtures.
- Clearly distinguish development fixtures from production content.
- Never fabricate published articles, comments, author names, dates, readership counts, or magazine issues.
- Do not hardcode temporary data as if it were production data.
- Keep loading, empty, and error states visually consistent.

## 23. Implementation Workflow

Before implementing or changing a visual component:

1. Inspect the current component and related pages.
2. Identify existing design tokens and shared components.
3. Check the existing backend data shape and API integration.
4. Reuse existing components where appropriate.
5. Apply the design system consistently.
6. Check desktop and mobile layouts.
7. Test keyboard accessibility and interaction states.
8. Run the available lint, type-check, test, and build commands.

## 24. Final Quality Checklist

Before considering a UI task complete, verify:

- [ ] The Middle Belt Voice branding is consistent.
- [ ] The page follows the approved design tokens.
- [ ] Typography and spacing are consistent.
- [ ] The layout works on mobile and desktop.
- [ ] Navigation and buttons have real behavior.
- [ ] Article and magazine content uses actual data.
- [ ] Loading, empty, error, and success states are handled.
- [ ] Public visitors are not forced to create accounts.
- [ ] Existing backend integrations remain intact.
- [ ] Accessibility and reduced-motion requirements are respected.
- [ ] No unrelated features or existing styles were removed.
- [ ] Available project checks pass.

**Core principle:** Every page should feel like part of one credible, modern editorial publication, not a collection of unrelated templates.
