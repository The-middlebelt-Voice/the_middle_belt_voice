# Design System Skill

## Purpose
Keep the publication credible, readable, consistent, and accessible.

## Brand direction
The Middle Belt Voice covers political news and public affairs. Design should communicate trust, clarity, editorial seriousness, and regional relevance—not sensationalism or partisan promotion.

Suggested starting palette (check existing approved tokens first):
- Midnight Navy `#142B45`
- White `#FFFFFF`
- Muted Gold `#B88A35`
- Light Gray `#F3F5F7`
- Charcoal `#252B33`
- Border Gray `#E1E6EC`
- Breaking-news red `#B42318`, reserved for genuine breaking news.

## Tokens and components
Use reusable CSS variables and Tailwind CSS v4 conventions for color, typography, spacing, radii, shadows, focus rings, and motion. Create consistent variants for buttons, forms, cards, category badges, dialogs, dropdowns, tabs, pagination, toasts, skeletons, empty/error states, admin tables, and status indicators. Avoid arbitrary styles scattered across pages.

## Typography and content
Use a clear heading hierarchy and highly legible body type. Article text needs comfortable line length, line height, and paragraph spacing. Keep headlines, summaries, bylines, dates, captions, and labels visually distinct. Ensure long headlines wrap on mobile.

## Interaction and responsive design
Provide hover, active, disabled, and keyboard-focus states. Use purposeful, subtle animation and respect `prefers-reduced-motion`. Design mobile-first and test phone, tablet, and desktop sizes. Essential content must not disappear to fix overflow. Confirm destructive admin actions with an accessible modal that describes the action.

## Accessibility and imagery
Maintain contrast, semantic structure, keyboard access, meaningful control names, and adequate touch targets. Never communicate meaning by color alone. Use editorially appropriate images with rights and meaningful alt text; do not imply a person attended an event unless supported. Reserve image dimensions to reduce layout shift.

## Completion
New screens use existing tokens and components, work at key viewport sizes, and include interaction states. Inspect current global styles first and do not redesign unrelated screens during a feature phase.
