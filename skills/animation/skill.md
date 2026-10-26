# Animation Skill

## 1. Purpose

This skill defines the animation and motion standards for **The Middle Belt Voice**.

The goal is to make the website feel polished, responsive, modern, and engaging without compromising readability, accessibility, performance, or usability.

Animations should communicate changes, guide attention, provide feedback, and improve the experience of navigating an editorial publication.

Animation must never become more important than the content.

## 2. Technology and Implementation

The frontend uses Next.js with TypeScript and Tailwind CSS.

### Preferred approach

1. Use CSS transitions for simple hover, focus, and active states.
2. Use CSS keyframes for lightweight, self-contained effects.
3. Reuse the project's existing animation library when one is configured.
4. If complex component animations are needed and no suitable library exists, evaluate Motion for React before adding a dependency.
5. Use GSAP or other specialized animation tools only when a requirement genuinely justifies their complexity.

Do not introduce multiple animation libraries to solve the same problem.

Before installing a dependency:

- Inspect `package.json`.
- Check whether the project already has a suitable solution.
- Consider bundle size, maintenance, and compatibility with the current Next.js version.
- Prefer the simplest implementation that meets the requirement.

### Next.js rules

- Keep components as server components by default when possible.
- Use client components only where interaction or client-side animation requires them.
- Avoid making entire pages client-rendered just to animate one element.
- Prevent hydration mismatches.
- Avoid browser-only APIs during server rendering.
- Ensure animations work with the existing rendering and routing architecture.

## 3. Core Animation Principles

Every animation must have a clear purpose.

Good uses include:

- Communicating hover and focus states.
- Confirming that an action was received.
- Revealing secondary navigation.
- Making dialogs appear and disappear smoothly.
- Providing subtle feedback when liking an article.
- Helping users understand loading and content transitions.
- Improving the transition between related interface states.

Avoid:

- Animating every element on every page.
- Excessive bouncing, spinning, shaking, or pulsing.
- Large decorative movements that distract from reading.
- Long entrance animations that delay access to content.
- Repeated animations that users cannot control.
- Animations that cause content to jump or reflow.
- Scroll effects that interfere with normal scrolling.
- Motion used only to imitate another website.

The overall animation style should feel restrained, editorial, deliberate, and professional.

## 4. Animation Timing

Use the following as default timing guidelines.

| Interaction | Recommended duration |
|---|---:|
| Button hover or active state | 120–180 ms |
| Icon feedback | 120–200 ms |
| Card hover | 160–240 ms |
| Dropdown or popover | 160–220 ms |
| Modal entrance | 180–260 ms |
| Small content reveal | 200–320 ms |
| Major section reveal | 250–400 ms |
| Complex transition | 300–450 ms, when justified |

These are guidelines, not rigid requirements.

### Timing rules

- Prefer fast feedback for frequent interactions.
- Keep most interface transitions below 300 ms.
- Use longer durations only when the movement genuinely benefits from them.
- Avoid delaying navigation or form submissions to finish an animation.
- Keep exit transitions short.
- Avoid unnecessary delays before an element begins moving.

## 5. Easing

Use consistent easing curves across the application.

Recommended CSS easing values:

- Standard transition: `ease`.
- Smooth deceleration: `cubic-bezier(0.16, 1, 0.3, 1)`.
- Smooth acceleration: `cubic-bezier(0.4, 0, 1, 1)`.
- Symmetrical transition: `cubic-bezier(0.4, 0, 0.2, 1)`.

Choose easing according to the interaction. Do not apply elaborate spring physics to ordinary buttons and links.

## 6. Motion Tokens

Centralize frequently reused animation values where practical.

Example CSS tokens:

```css
:root {
  --motion-fast: 150ms;
  --motion-normal: 220ms;
  --motion-slow: 320ms;

  --motion-ease-standard: cubic-bezier(0.4, 0, 0.2, 1);
  --motion-ease-enter: cubic-bezier(0.16, 1, 0.3, 1);
}
```

Reuse these tokens instead of defining inconsistent durations throughout the application.

Keep animation-specific styles organized and compatible with the existing Tailwind configuration.

## 7. Global Header and Navigation

The global header should feel responsive without becoming distracting.

### Header behavior

- Provide subtle hover and focus feedback for navigation links.
- Use a restrained color or underline transition for active links.
- Animate mobile navigation when opening and closing.
- Animate dropdowns with a short opacity and transform transition.
- Keep search-panel transitions smooth and predictable.
- Maintain the header's layout while transitions occur.

### Mobile menu

When the mobile menu opens:

- Reveal it smoothly.
- Keep the opening and closing states visually clear.
- Support keyboard navigation.
- Provide an accessible name for the menu button.
- Update `aria-expanded` appropriately.
- Allow users to close the menu using the expected controls.
- Manage focus appropriately when the menu behaves as a modal dialog.

Do not hide navigation indefinitely or leave invisible menu items keyboard-focusable.

### Sticky header

If a sticky header already exists or is explicitly required:

- Keep its transition subtle.
- Avoid large height changes that shift the page.
- Do not add expensive scroll listeners without a need.
- Prefer CSS sticky positioning where appropriate.
- Preserve access to navigation on smaller screens.

## 8. Breaking-News Ticker

If the homepage includes a breaking-news ticker:

- Keep the headline readable.
- Avoid rapid continuous scrolling.
- Do not automatically move text in a way that prevents users from reading it.
- Prefer a static ticker, manually controlled carousel, or restrained transition.
- If content rotates automatically, provide appropriate controls and respect accessibility requirements.
- Pause motion when required by the interaction design.
- Respect reduced-motion settings.

Do not animate the ticker if there is no genuine breaking-news content.

## 9. Homepage Hero

The featured-news hero should establish visual hierarchy.

Permitted effects include:

- A subtle image scale on hover.
- A short opacity transition for secondary information.
- A restrained entrance effect when the page first renders.
- A small movement or underline transition on interactive elements.

### Hero rules

- Never delay the lead headline until an animation finishes.
- Do not hide the entire hero behind a loading animation.
- Avoid excessive parallax or large image movement.
- Keep featured images stable to prevent layout shifts.
- Use entrance animations sparingly.
- Avoid replaying large entrance animations on every small state update.

The lead story must remain immediately accessible.

## 10. Article Cards

Article cards may use subtle interaction feedback.

### Hover behavior

Possible effects:

- Slight image scaling.
- A subtle headline color change.
- A small border or shadow adjustment.
- A restrained underline transition.

Example:

```css
.article-card__image {
  transition: transform 220ms ease;
}

.article-card:hover .article-card__image {
  transform: scale(1.025);
}

.article-card__title {
  transition: color 160ms ease;
}
```

Adapt selectors to the project's actual component structure.

### Card rules

- Keep image scaling within its clipping container.
- Avoid large card lifts or dramatic rotations.
- Do not move surrounding content.
- Do not make hover the only way to reveal important information.
- Ensure the same essential information is available on touch devices.
- Respect reduced-motion preferences.

## 11. Page and Section Entrance Animations

Entrance animations may be used for selected content sections.

Suitable effects include:

- Fade-in.
- Small vertical translation.
- Short opacity transitions.
- Staggered reveal for a small group of related cards.

### Rules

- Keep translation distances small, generally around 8–20 pixels.
- Use staggered effects sparingly.
- Avoid animating every article individually on a long page.
- Do not prevent users from seeing content when JavaScript fails.
- Avoid scroll-triggered animations that cause content to disappear unexpectedly.
- Do not create a dependency on scrolling before important content becomes visible.

If using an intersection observer or animation library, ensure the page remains readable and usable without the animation running.

## 12. Article Reading Experience

The article-reading experience must prioritize comfort.

- Keep the headline and article body immediately readable.
- Avoid persistent motion near the article text.
- Use subtle transitions for share menus and related-story interactions.
- Avoid scroll hijacking.
- Avoid forced smooth scrolling across large distances.
- Do not animate every paragraph as the reader scrolls.
- Keep article images and embedded media stable.
- Ensure interactive controls do not disrupt reading position.

Do not animate the article body in ways that interfere with text selection, copying, or assistive technology.

## 13. Magazine Experience

Magazine covers may use subtle hover effects.

Examples include:

- A slight image scale.
- A restrained shadow transition.
- A small visual emphasis on the issue title.
- A short transition when opening an issue detail page.

### Magazine rules

- Preserve the original cover aspect ratio.
- Do not rotate covers dramatically.
- Do not use a spinning cover as a default interaction.
- Do not animate a download action as if the download succeeded before confirmation.
- Provide actual progress or status feedback when supported.
- Keep issue titles and dates readable during transitions.

## 14. Buttons and Links

All interactive controls should provide clear visual feedback.

### Buttons

Use subtle transitions for:

- Background color.
- Text color.
- Border color.
- Shadow, where appropriate.
- Small icon movement, when meaningful.

Avoid large scale changes that make the interface feel unstable.

### Links

- Use a subtle underline or color transition.
- Maintain clear focus states.
- Do not rely on hover alone to communicate that a link is interactive.

### Loading buttons

When an action is processing:

- Disable repeated submissions where appropriate.
- Show a spinner or progress indicator only when useful.
- Keep the button's size stable.
- Use an accessible status message where needed.
- Restore the appropriate state when the request finishes.

Never display a successful animation before the server confirms the operation.

## 15. Likes, Comments, and Messages

Public interactions should provide immediate and truthful feedback.

### Like interactions

- Transition between liked and unliked states.
- Use a small icon or color change.
- Optional brief feedback is acceptable if it remains restrained.
- Avoid excessive particles, fireworks, or large heart animations.

### Comment and message forms

- Show submission progress.
- Indicate validation errors clearly.
- Display success feedback after a confirmed response.
- Preserve entered text when a recoverable error occurs.
- Avoid animating errors in a way that makes them difficult to notice.
- Prevent repeated submission while an operation is pending when appropriate.

Do not use animation as a substitute for proper error handling.

## 16. Dialogs and Modals

Dialogs should open and close smoothly.

A typical entrance may combine:

- A short opacity transition.
- A small scale or vertical translation.
- A restrained backdrop fade.

### Dialog rules

- Keep transitions brief.
- Preserve focus management.
- Support keyboard dismissal when appropriate.
- Return focus to the element that opened the dialog.
- Prevent background interaction when the dialog is modal.
- Do not allow an exit animation to block interaction unnecessarily.
- Avoid using animations to disguise destructive operations.

Use the existing dialog implementation whenever possible.

## 17. Forms and Validation Feedback

Forms may animate feedback subtly.

Suitable effects:

- Border-color transitions.
- Short success-icon appearances.
- Smooth expansion of validation messages.
- Loading-indicator transitions.

Avoid:

- Large input movements.
- Repeated error shaking.
- Focus animations that interfere with typing.
- Moving fields that cause the user to lose their place.

Validation must remain clear without motion.

## 18. Admin Dashboard

Admin interactions should prioritize speed and predictability.

Suitable motion includes:

- Sidebar expansion and collapse.
- Dropdown menus.
- Modal dialogs.
- Toast notifications.
- Tab transitions.
- Small status-indicator changes.
- Loading skeletons where appropriate.

Avoid elaborate entrance animations for data tables, forms, and management screens.

Administrative actions must remain usable when animations are disabled.

## 19. Loading States and Skeletons

Use loading skeletons when they help communicate the structure of content that is being fetched.

- Match skeleton dimensions to the expected content.
- Avoid large, flashing shimmer effects.
- Keep loading placeholders stable.
- Remove them when real content is ready.
- Do not use an indefinite loading animation when the request has failed.
- Provide error and retry states when supported.

Do not introduce artificial loading delays to make transitions look smoother.

## 20. Performance

Animations must remain efficient on lower-powered devices and slower connections.

- Prefer animating `transform` and `opacity`.
- Avoid repeatedly animating layout properties such as `width`, `height`, `top`, and `left` when a transform can achieve the same result.
- Avoid expensive blur and large-area filter animations.
- Avoid excessive simultaneous animations.
- Avoid unnecessary animation libraries.
- Do not add heavy scroll-driven effects without a measurable benefit.
- Keep image dimensions stable.
- Avoid triggering unnecessary React re-renders for simple CSS effects.
- Check performance on mobile-sized viewports.

Use `will-change` only when there is a measured reason. Do not apply it to every animated element.

## 21. Accessibility and Reduced Motion

Accessibility is mandatory.

Support the operating system's reduced-motion preference through `prefers-reduced-motion` and the existing animation library's reduced-motion support where applicable.

Example:

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

Adapt this rule to the existing styles. Do not use a broad override that breaks essential loading feedback or component behavior.

### Accessibility rules

- Do not use motion as the only indication of state.
- Preserve visible focus indicators.
- Do not flash content rapidly.
- Avoid forced movement that prevents reading.
- Provide controls for optional persistent movement where necessary.
- Keep content accessible when JavaScript or animation fails.
- Ensure dialogs, menus, and carousels remain keyboard accessible.
- Respect reduced-motion preferences in JavaScript-driven animations too.

## 22. Avoid Animation Overuse

Do not:

- Animate every heading on page load.
- Apply continuous floating effects to article cards.
- Add unnecessary parallax effects.
- Use dramatic zoom effects on every image.
- Animate large blocks of text while users are trying to read.
- Add animated backgrounds that compete with news imagery.
- Introduce decorative motion that harms mobile performance.
- make every transition use a different duration.
- install multiple libraries for simple transitions.

A professional editorial website should feel responsive, not restless.

## 23. Implementation Workflow

Before adding an animation:

1. Inspect the existing component.
2. Identify the purpose of the animation.
3. Check whether the project already has an appropriate animation utility.
4. Choose the simplest suitable implementation.
5. Implement the default and reduced-motion behavior.
6. Verify that content remains accessible.
7. Test mouse, touch, and keyboard interaction.
8. Check the layout at mobile and desktop sizes.
9. Run relevant lint, type-check, test, and build commands.

Do not animate an element merely because it exists.

## 24. Final Animation Checklist

Before completing an animation task, confirm:

- [ ] The animation has a clear usability purpose.
- [ ] The effect is subtle and consistent with the editorial design.
- [ ] Timing and easing are appropriate.
- [ ] Important content is immediately accessible.
- [ ] The animation does not cause layout shifts.
- [ ] The interaction works on touch devices.
- [ ] Keyboard users can use the feature.
- [ ] Reduced-motion preferences are respected.
- [ ] Performance remains acceptable.
- [ ] No unnecessary dependency was added.
- [ ] Success and error states reflect actual application responses.
- [ ] Existing functionality remains intact.

**Core principle:** Motion should make The Middle Belt Voice feel polished and responsive while keeping the journalism, readability, and reader experience at the center.


**Prioritize clarity, accessibility, performance, consistency, and purposeful movement over visual effects.**