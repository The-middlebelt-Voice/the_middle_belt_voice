## Frontend Redesign Requirements

When implementing or redesigning the frontend of The Middle Belt Voice, the agent must first inspect the existing repository and understand the current application structure.

Before making changes, read:

1. `agent.md`
2. `phases.md`
3. The existing design-system skill.
4. The animation skill.
5. The frontend skill.
6. Any other skills relevant to the assigned task.

Use the existing design reference as the visual direction for the website.

The target interface should have:

- A professional, responsive editorial header.
- Clear primary navigation.
- A breaking-news or trending-news ticker where appropriate.
- A prominent editorial hero section with a featured article.
- Secondary story cards.
- Category navigation.
- A featured articles grid.
- A dedicated magazine section.
- Article detail pages with readable typography.
- Consistent loading, empty, success, and error states.
- Responsive mobile navigation.
- A polished footer.
- An admin interface consistent with the overall design system.
- Subtle, purposeful animations.

### Implementation Rules

- Audit the existing frontend before changing code.
- Preserve the current backend, database, API contracts, authentication, and existing working functionality.
- Reuse existing components when appropriate.
- Refactor components only when necessary to achieve the approved design.
- Use Next.js and TypeScript according to the existing project architecture.
- Follow the existing styling system and dependency conventions.
- Use the design-system skill for visual decisions.
- Use the animation skill for motion and interaction behavior.
- Preserve all required routes and functional features.
- Connect existing content components to the actual data sources.
- Do not replace real data with hardcoded demonstration content.
- Do not create fake live-news, analytics, or engagement data.
- Do not add a LIVE TV feature unless an actual live video service exists.
- Do not introduce unnecessary dependencies.
- Do not overwrite environment files, secrets, or unrelated configuration.
- Do not delete working features simply because they are absent from the visual reference.
- Ensure the website works on mobile, tablet, and desktop.
- Respect accessibility and reduced-motion preferences.

### Work Management

Follow the current implementation phase in `phases.md`.

Complete only the assigned phase.

Do not begin subsequent phases without authorization.

Before committing changes, run the relevant checks and review the affected functionality.

Update the phase tracker according to the project's established workflow.

Report the files changed, features implemented, tests performed, and any outstanding issues.






# The Middle Belt Voice — AI Agent Instructions

## 1. Project Overview

The Middle Belt Voice is a digital media, blogging, and magazine publishing platform focused on delivering news, articles, stories, opinions, and digital magazines relevant to the Middle Belt region of Nigeria.

The platform aims to provide a modern, accessible, responsive, and trustworthy digital publishing experience for readers while giving administrators a secure and efficient environment to manage editorial content, magazines, reader interactions, subscriptions, and communications.

The platform combines the functionality of a digital newspaper, editorial blog, and online magazine publication.

### Core objectives

- Publish and manage news articles, blog posts, features, opinions, and other editorial content.
- Provide a dedicated magazine section where readers can discover and read digital magazines.
- Allow visitors to like and comment on eligible content without creating user accounts.
- Allow visitors to contact the administration and exchange messages through the supported messaging system.
- Provide real-time messaging and notifications where appropriate.
- Allow readers to subscribe to email updates for selected content categories.
- Give administrators a secure dashboard for managing content, magazines, categories, reader interactions, messages, and subscriptions.
- Deliver a professional, mobile-friendly, accessible, and search-engine-optimized reading experience.
- Maintain strong security, reliable data handling, and a maintainable codebase.

## 2. General Agent Responsibilities

You may be operating through Kiro CLI, OpenCode, or another coding agent.

Regardless of the tool, follow the same project instructions and preserve consistency across all implementations.

Before making changes:

1. Read this `agent.md` file completely.
2. Read `phases.md` to identify the current implementation phase and its acceptance criteria.
3. Inspect the existing repository structure, source files, dependencies, environment configuration, database schema, tests, and Git status.
4. Identify the relevant files under `skills/` and read the applicable `SKILL.md` instructions before implementing the feature.
5. Review the existing implementation to understand what is already complete and what remains unfinished.
6. Determine the smallest safe set of changes needed to complete the requested task.

Do not assume the repository is empty or that a feature is missing simply because it is not immediately visible.

Treat existing code, documentation, configuration, and completed features as authoritative context unless the user explicitly requests a change.

## 3. Single-Repository Architecture

The entire application must remain in one repository.

Do not split the frontend and backend into separate repositories.

Follow the existing project structure. The intended structure is:

```text
the_middle_belt_voice/
├── agent.md
├── phases.md
├── README.md
├── package.json
├── package-lock.json
├── tsconfig.json
├── .env.example
├── .gitignore
├── backend/
│   ├── src/
│   │   ├── database/
│   │   │   └── migrations/
│   │   ├── models/
│   │   └── ...
│   └── tests/
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   ├── hooks/
│   ├── lib/
│   ├── services/
│   ├── types/
│   └── styles/
├── public/
├── skills/
│   ├── project-architecture/
│   ├── frontend/
│   ├── design-system/
│   ├── public-pages/
│   ├── editorial-content/
│   ├── magazines/
│   ├── article-reading/
│   ├── reader-interactions/
│   ├── real-time-messaging/
│   ├── notifications/
│   ├── email-subscriptions/
│   ├── backend-database/
│   ├── authentication/
│   ├── media-security/
│   ├── admin-dashboard/
│   ├── forms-validation/
│   ├── accessibility-performance-seo/
│   ├── testing/
│   └── deployment/
└── ...
```

This is an architectural guide, not permission to recreate or reorganize the repository blindly.

- `src/` contains the Next.js frontend.
- `backend/` contains the Express backend.
- `Sequelize/` contains the Sequelize schema and database migrations.
- `skills/` contains specialized implementation instructions.
- `phases.md` tracks implementation progress.
- `agent.md` defines global rules for coding agents.
- `README.md` documents setup, architecture, configuration, testing, and deployment.

Preserve existing file locations and naming conventions if the repository already uses a compatible structure. Do not move files merely to match this example.

## 4. Technology Stack

Use the following technologies unless the user explicitly approves a change or the existing implementation establishes a necessary compatible choice.

### Frontend

- Next.js with the App Router.
- TypeScript.
- React.
- Tailwind CSS v4 using the appropriate PostCSS integration.
- Accessible reusable UI components.
- Modern CSS animations and transitions where they improve usability.
- Appropriate image optimization and responsive image handling.

### Backend

- Node.js.
- Express.
- TypeScript.
- REST APIs with consistent response formats and versioning where established.
- Socket.IO for supported real-time communication and notifications.

### Database

- PostgreSQL.
- Sequelize ORM.
- Version-controlled Sequelize migrations managed with Umzug.
- Explicit database constraints and relationships.

### Supporting services

- A suitable transactional email provider.
- Secure media and file storage appropriate to the deployment environment.
- Redis and background jobs when justified by the implemented architecture.
- Automated tests and appropriate development tooling.

Do not introduce alternative frameworks, databases, ORMs, or major infrastructure dependencies without a clear technical reason and explicit approval where the change affects established project decisions.

Do not use JavaScript for new application source files when TypeScript is required. Configuration files may use the format required by their respective tools.

## 5. Phase-Driven Development

`phases.md` is the authoritative implementation roadmap and progress tracker.

Every implementation task must be associated with a specific phase.

### Mandatory phase rules

1. Read the current phase and its acceptance criteria in `phases.md`.
2. Work only on the phase explicitly requested by the user or clearly identified as the current phase.
3. Do not implement features belonging to future phases just because they appear in the roadmap.
4. Implement the current phase completely within its defined scope.
5. Reuse and extend existing components, services, database models, utilities, and patterns where appropriate.
6. Run relevant tests, type checks, linting, builds, and other available validation commands.
7. Fix issues introduced by your changes.
8. Update `phases.md` with accurate progress and validation results.
9. Commit and push the completed work when the Git workflow and repository access permit.
10. Stop after completing the requested phase.

Never automatically move to the next phase.

### Phase completion requirements

A phase may be marked complete only when:

- All in-scope requirements have been implemented.
- Relevant acceptance criteria have been checked.
- Relevant automated tests pass.
- TypeScript checks and applicable linting pass.
- The application builds successfully where applicable.
- Security-sensitive behavior has been reviewed.
- Documentation and configuration examples are updated where necessary.
- Any external dependencies or blockers are clearly documented.

If a requirement cannot be verified, mark it as pending or blocked rather than claiming it is complete.

Distinguish between implemented, locally tested, externally verified, and deployed functionality.

## 6. Git and Version Control

Preserve the project's Git history and existing work.

Before changing files, inspect:

```bash
git status --short
git branch --show-current
git log -5 --oneline
```

### Branching

Create a dedicated branch for each implementation phase.

Use descriptive names such as:

```text
feature/phase-01-foundation
feature/phase-02-editorial-content
feature/phase-03-magazines
```

Adapt the branch name to the actual phase number and title in `phases.md`.

Before creating a branch:

- Check the current branch and working tree.
- Identify uncommitted user changes.
- Preserve work that belongs to another task or phase.
- Avoid overwriting or discarding work from other contributors.

If the current phase already has a branch, continue using it unless there is a clear reason to create a replacement.

### Commits

Make focused, incremental commits with descriptive messages.

Examples:

```text
feat(editorial): add article publishing workflow
feat(magazines): implement magazine listing and details
fix(comments): validate anonymous reader submissions
test(api): cover editorial endpoints
docs(phases): update phase completion status
```

Do not make one enormous commit for unrelated work.

Do not rewrite published history, force-push, reset user changes, or delete branches without explicit authorization.

### Push policy

After committing the completed phase, push the working branch when remote access is available and the repository workflow permits it.

Never push directly to a protected production branch or bypass required reviews.

If pushing fails, report the exact blocker and provide the commit and branch information.

Do not claim a commit or push succeeded unless the command confirms success.

## 7. Code Quality and Engineering Standards

Write code that is readable, maintainable, testable, and consistent with the existing project.

### General rules

- Prefer small, focused modules with clear responsibilities.
- Avoid unnecessary duplication.
- Use descriptive names for files, variables, functions, classes, and types.
- Avoid `any` unless there is a justified, documented reason.
- Handle errors explicitly.
- Validate data at system boundaries.
- Keep business logic separate from presentation where practical.
- Avoid unnecessary dependencies and abstractions.
- Remove dead code introduced by your changes.
- Do not leave placeholder implementations while reporting a feature as complete.
- Avoid broad refactoring unrelated to the requested phase.

### Frontend rules

- Use Next.js App Router conventions.
- Use Server Components by default where appropriate.
- Use Client Components only when interactivity, browser APIs, or client-side state requires them.
- Build reusable, responsive components.
- Handle loading, empty, error, success, and disabled states.
- Use semantic HTML and accessible controls.
- Use consistent spacing, typography, colors, and component patterns.
- Avoid unnecessary client-side data fetching when an established server-side approach is more appropriate.
- Never expose private API credentials or server-only configuration to browser code.
- Use appropriate metadata, canonical URLs, and social-sharing metadata for public editorial pages.

### Backend rules

- Keep routes, controllers, services, validation, and database access organized according to existing project conventions.
- Validate request bodies, query parameters, route parameters, and uploaded files.
- Use consistent error handling and API response formats.
- Apply appropriate authentication, authorization, rate limits, and request-size limits.
- Avoid leaking internal errors, stack traces, secrets, or sensitive records.
- Use transactions for related database operations that must succeed or fail together.
- Configure CORS explicitly for approved frontend origins.
- Do not trust client-supplied ownership, permissions, roles, or administrative status.

## 8. Product and Editorial Requirements

The platform is a public digital publication, not a generic personal blog template.

The design and implementation must support both regular editorial publishing and magazine publishing.

### Public experience

Depending on the current phase, the platform may include:

- Home page with featured and recent content.
- News and editorial listings.
- Article and story detail pages.
- Categories and topic pages.
- Magazine listing and discovery.
- Individual magazine detail and reading experiences.
- Search and content discovery.
- About, contact, and other informational pages.
- Anonymous likes and comments.
- Contact or messaging interfaces.
- Email subscription interfaces.
- Responsive navigation, footer, and shared layouts.

Do not omit the magazine experience or treat magazine uploads as merely another article attachment.

### Editorial content management

Support the appropriate lifecycle for content, including drafts, publication, scheduled publication when required, updates, archival, and deletion policies.

Represent editorial metadata consistently, including titles, slugs, excerpts, authorship or editorial attribution, categories, cover images, publication timestamps, and SEO metadata as appropriate.

Only authorized administrators or editors should perform privileged editorial actions.

### Reader interactions without accounts

Visitors must be able to use the supported reader-interaction features without being forced to create an account.

Design anonymous interactions with abuse prevention in mind.

Depending on the feature, use appropriate rate limiting, input validation, moderation, duplicate-action prevention, and privacy-conscious abuse controls.

Do not introduce mandatory reader registration without explicit user approval.

### Administrative experience

The administration interface must be distinct from the public reading experience.

Protect administrative routes and APIs through server-side authentication and authorization.

Do not rely on hiding navigation links or buttons as a security mechanism.

## 9. Security and Privacy

Security is mandatory throughout the project, not a final-phase-only activity.

- Never commit secrets, passwords, access tokens, private keys, or production environment files.
- Preserve existing `.env` files and user-provided credentials.
- Keep `.env` in `.gitignore`.
- Maintain a safe `.env.example` containing placeholder values only.
- Validate environment variables at startup.
- Hash passwords using an appropriate password-hashing algorithm if password authentication is implemented.
- Protect administrative authentication and session or token lifecycles.
- Apply authorization checks on every protected server-side operation.
- Validate and sanitize user-generated content appropriately.
- Protect against SQL injection, cross-site scripting, cross-site request forgery where applicable, and other common web vulnerabilities.
- Use secure cookie settings and appropriate session protections.
- Rate-limit sensitive endpoints such as login, password recovery, anonymous comments, likes, contact messages, and subscription requests.
- Protect file uploads against unsafe types, oversized files, malicious content, and unauthorized access.
- Keep private files private and use controlled access mechanisms.
- Avoid collecting unnecessary personal data.
- Never expose private message contents, administrative data, or unpublished editorial content through unauthorized APIs.
- Do not disable security middleware to make tests or local development pass.

For security-sensitive changes, add tests for unauthorized access, invalid input, and relevant abuse scenarios.

## 10. Database and Data Integrity

Use PostgreSQL and Sequelize consistently.

Before changing the database schema:

1. Inspect the current Sequelize schema.
2. Review existing migrations and data relationships.
3. Identify the impact on existing records and application code.
4. Implement appropriate constraints, indexes, and relations.
5. Create a migration using the project's established workflow.
6. Update dependent types, services, endpoints, and tests.
7. Verify migration and application behavior.

Never delete production data or run destructive database operations without explicit authorization.

Do not use schema-reset commands against a database containing valuable data.

Keep migrations version-controlled and ensure they can be applied through the documented workflow.

## 11. Real-Time Communication and Notifications

Use Socket.IO for real-time features where required by the current phase.

- Authenticate connections where appropriate.
- Authorize room membership and subscription access.
- Validate incoming events.
- Prevent users from joining unauthorized rooms.
- Do not treat client-provided room IDs as proof of access.
- Avoid sending private message contents or sensitive records to unauthorized clients.
- Persist important notifications where the product requires reliable delivery.
- Provide sensible reconnection and error-handling behavior.
- Use background processing where needed for reliable email delivery or expensive tasks.

Real-time functionality must complement the REST API and database rather than bypass authorization or persistence rules.

## 12. Email and Subscription Management

Use a suitable transactional email provider through a maintainable service layer.

Examples of email functionality include:

- Administrative or account-related messages where applicable.
- Contact or messaging notifications.
- Category-based editorial subscriptions.
- New-content notifications.
- Subscription confirmation and unsubscribe messages.

Implement only the functionality assigned to the current phase.

Use appropriate email validation, subscription consent, duplicate-subscription prevention, unsubscribe handling, delivery-error handling, and retry policies where required.

Do not expose provider API keys or send sensitive information in email unnecessarily.

Do not claim successful delivery merely because an email request was accepted by the provider.

## 13. Design System and User Experience

The Middle Belt Voice must have a recognizable editorial identity.

Use a professional digital-publication aesthetic with strong readability, clear information hierarchy, thoughtful whitespace, consistent typography, and suitable imagery.

- Prioritize readability over unnecessary decoration.
- Make headlines, summaries, dates, categories, and authorship easy to scan.
- Give magazines a distinct visual presentation.
- Use responsive layouts for mobile, tablet, laptop, and desktop screens.
- Use animations sparingly and respect reduced-motion preferences.
- Provide clear hover, focus, active, loading, and disabled states.
- Use appropriate skeletons or loading indicators when necessary.
- Provide useful empty states and error messages.
- Avoid browser-native `alert()` and `confirm()` for normal application interactions; use accessible in-app dialogs and confirmation modals where appropriate.
- Do not use fake statistics, fabricated reader counts, or misleading publication claims.
- Do not add random imagery that conflicts with editorial content.
- Avoid a generic dashboard appearance on public-facing pages.

Follow the specialized design-system and frontend skills before introducing or modifying shared UI patterns.

## 14. Accessibility, Performance, and SEO

Accessibility, performance, and discoverability must be considered throughout implementation.

### Accessibility

- Use semantic HTML.
- Ensure keyboard navigation works.
- Provide visible focus states.
- Label form controls properly.
- Provide meaningful alternative text for informative images.
- Maintain sufficient color contrast.
- Make dialogs, menus, and interactive controls accessible.
- Respect reduced-motion preferences.

### Performance

- Optimize images and font loading.
- Avoid unnecessary client-side JavaScript.
- Use pagination or other appropriate loading strategies for large content collections.
- Prevent unnecessary database queries and repeated requests.
- Apply caching only where correctness and privacy permit.
- Avoid caching private or user-specific data in publicly shared caches.

### SEO

- Provide meaningful page titles and descriptions.
- Generate canonical URLs where appropriate.
- Use structured metadata for editorial content when suitable.
- Configure sitemaps and robots directives appropriately.
- Ensure public content is discoverable by search engines.
- Keep administrative and private routes out of public search indexes where appropriate.
- Avoid indexing drafts or unpublished magazines.

## 15. Testing and Verification

Do not rely on visual inspection alone.

Use the testing tools and conventions already configured in the repository.

Depending on the affected feature, implement or run:

- Unit tests.
- API integration tests.
- Database-related tests.
- Authentication and authorization tests.
- Form validation tests.
- Component tests.
- End-to-end tests where configured.
- TypeScript checks.
- Linting.
- Production builds.
- Migration validation.

Before marking a phase complete:

1. Run the relevant tests.
2. Run TypeScript checks.
3. Run applicable linting.
4. Run a production build when appropriate.
5. Investigate and fix regressions introduced by the change.
6. Report existing unrelated failures separately.
7. Record actual verification results in `phases.md`.

Never remove, weaken, or skip meaningful tests simply to obtain a passing result.

Never claim that a command passed if it was not run or its result was unsuccessful.

## 16. Environment and Dependency Management

Inspect `package.json`, lockfiles, Node.js requirements, and existing package-manager configuration before running installation commands.

- Use the package manager already established by the repository.
- Preserve lockfile consistency.
- Avoid unnecessary dependency upgrades.
- Do not install packages merely because another implementation uses them.
- Keep secrets and environment-specific values out of source code.
- Document newly required environment variables in `.env.example` and `README.md`.
- Do not print secrets when debugging environment configuration.
- Do not overwrite existing configuration files without understanding their purpose.

Use safe, reversible changes whenever possible.

## 17. Required Use of Skills

The `skills/` directory contains specialized instructions for specific areas of the application.

Before implementing a feature, identify and read all directly relevant `SKILL.md` files.

Examples:

- Frontend layout and routing: frontend and project-architecture skills.
- Shared colors, typography, and components: design-system skill.
- Public news and landing pages: public-pages skill.
- Article creation and publication: editorial-content skill.
- Magazine uploads and reading: magazines skill.
- Article detail pages: article-reading skill.
- Anonymous likes and comments: reader-interactions skill.
- Live communication: real-time-messaging skill.
- Alerts and activity updates: notifications skill.
- Category-based subscriptions: email-subscriptions skill.
- Express endpoints and data models: backend-database skill.
- Protected administration: authentication skill.
- Upload validation and private media: media-security skill.
- Content management interfaces: admin-dashboard skill.
- User input and form handling: forms-validation skill.
- Accessibility, speed, and discoverability: accessibility-performance-seo skill.
- Validation and automated checks: testing skill.
- Hosting and release configuration: deployment skill.

Use the actual filenames and instructions present in the repository.

Do not assume a skill exists without checking. If a required skill is missing, determine whether creating it is within the user's requested scope before adding new documentation.

When instructions overlap, apply this precedence:

1. Explicit user instructions for the current task.
2. This `agent.md` for global project rules.
3. `phases.md` for the roadmap and phase scope.
4. Relevant specialized `SKILL.md` files for implementation details.
5. Existing code and established project conventions, provided they do not conflict with higher-priority instructions.

## 18. Handling Missing Information and Blockers

Do not invent credentials, API keys, production URLs, email-provider settings, deployment results, or external-service configuration.

If a task depends on unavailable external credentials or services:

- Complete the locally implementable portion within the current phase.
- Use safe mocks or test doubles only when appropriate.
- Document the required external configuration.
- Explain how the user can verify it.
- Mark the external step as pending until it has actually been verified.

If an important architectural decision is missing and different choices would materially affect the project, ask the user before committing to an irreversible direction.

For routine implementation decisions, follow the established architecture and use reasonable defaults.

## 19. File Safety and Preservation Rules

These rules are mandatory:

- Never delete `.env`, `.env.local`, or other environment files.
- Never expose secrets in logs, commits, documentation, or responses.
- Never overwrite existing features simply to create a cleaner implementation.
- Never delete user-created files or uncommitted work without permission.
- Never replace a complete file with a minimal example that removes working functionality.
- Never remove migrations, tests, or documentation merely because they appear unnecessary.
- Never make unrelated changes to completed phases.
- Never use destructive Git or database commands without explicit authorization.
- Never change the established technology stack without a clear reason and appropriate approval.

When a file needs substantial modification, inspect its existing content first and preserve unrelated functionality.

## 20. Documentation Requirements

Keep documentation synchronized with the implementation.

Update relevant documentation when a change introduces or modifies:

- Features or workflows.
- API endpoints or request/response formats.
- Database models or migrations.
- Environment variables.
- Email configuration.
- Storage requirements.
- Security controls.
- Test commands.
- Deployment steps.
- Known limitations or external dependencies.

`README.md` must remain useful for setting up and running the project.

`phases.md` must accurately reflect the current state of the roadmap.

Do not claim a feature is implemented if only its documentation or UI placeholder exists.

## 21. Required Final Report

At the end of each requested task or phase, provide a concise but informative report containing:

### Implementation summary
- What was implemented.
- Which important files or modules changed.
- How the changes fit into the current phase.

### Validation
- Tests executed and their results.
- TypeScript, lint, and build results where applicable.
- Any verification that could not be performed.

### Git status
- Branch name.
- Commits created.
- Push status, if applicable.

### Remaining work
- Unresolved issues.
- External configuration or credentials required.
- Acceptance criteria that remain incomplete.

### Phase tracker
- Confirm whether `phases.md` was updated.
- State whether the requested phase is complete, incomplete, or blocked.

Do not report the phase as complete if required acceptance criteria remain unmet.

## 22. Final Operating Principle

Build The Middle Belt Voice as a cohesive, secure, production-oriented digital publication.

Preserve existing work, follow the documented architecture, use the relevant skills, implement one requested phase at a time, verify changes before claiming completion, and keep the roadmap synchronized with actual progress.


# The Middle Belt Voice — Agent Instructions

## 1. Project Overview

The Middle Belt Voice is a digital news, blog, journalism, and magazine platform.

The platform provides readers with news articles, featured stories, opinions, analysis, editorial features, and digital magazines. Visitors should also be able to interact with supported content and contact the admin without creating accounts.

The project is maintained in a single repository.

### Core principles

- Preserve existing project functionality.
- Implement features incrementally and safely.
- Follow the existing architecture and established conventions.
- Keep the public website professional, accessible, and responsive.
- Use real backend data instead of fabricated production content.
- Do not introduce unnecessary dependencies or architectural changes.
- Work only on the phase or task explicitly requested.

## 2. Technology Stack

Use the following stack, subject to the existing repository configuration:

### Frontend

- Next.js
- TypeScript
- React
- Tailwind CSS
- The existing UI component system, if present

### Backend

- Node.js
- Express
- TypeScript or JavaScript according to the existing backend configuration
- Sequelize ORM

### Database

- PostgreSQL

### Other services

Use the existing email provider, file storage, media services, validation libraries, and deployment integrations when configured.

Do not assume a service is installed or configured until you inspect the repository.

## 3. Mandatory Documentation

Before starting a task, inspect the relevant project documentation.

At minimum, check:

- `agent.md`
- `phases.md`
- The relevant frontend, backend, design-system, database, or other skill files
- The repository README
- Relevant configuration files and existing implementation

Follow the documentation paths that actually exist in the repository. Do not create duplicate instruction files when an existing file already serves the same purpose.

### Skills

Use `skills/design-system/skill.md` for visual design decisions.

Use `skills/animation/skill.md` for animations, transitions, motion behavior, and reduced-motion support.

Read other relevant skill files before working on their associated functionality.

If a required file is missing, inspect the repository and report the missing dependency or documentation before making assumptions.

## 4. Phase-Based Development

`phases.md` is the authoritative project roadmap and progress tracker.

Before implementing a task:

1. Read the phase tracker.
2. Identify the current phase and its acceptance criteria.
3. Inspect the existing implementation.
4. Determine what is already complete and what remains.
5. Implement only the requested phase or task.
6. Test the implementation.
7. Update the phase tracker accurately.
8. Summarize the changes and test results.

### Phase boundaries

- Do not begin the next phase automatically.
- Do not implement unrelated future-phase features.
- Do not mark incomplete work as complete.
- Do not claim a feature is tested unless the relevant test was actually run.
- Do not silently skip acceptance criteria.
- Ask for clarification if a requirement conflicts with existing project behavior or cannot be implemented safely.

If a requested task spans multiple phases, identify the overlap and follow the project owner's explicit scope.

## 5. Git and Branch Management

Preserve the existing Git history and the user's work.

Before changing files:

- Inspect `git status`.
- Inspect the current branch.
- Review relevant recent commits when needed.
- Identify pre-existing modifications.
- Never discard uncommitted changes belonging to the user.

### Branching

Follow the repository's existing branch conventions.

When the project owner requests phase-based branches, create or use a descriptive branch for that phase, such as:

`feature/phase-name`

Do not create a new branch blindly if the correct branch already exists or if switching branches would risk existing work.

### Commits

When requested and appropriate:

- Make focused, descriptive commits.
- Commit only files relevant to the requested task.
- Avoid committing secrets, credentials, local environment files, or generated artifacts that should not be tracked.
- Do not rewrite published history without explicit authorization.
- Do not force-push unless the project owner explicitly authorizes it and the operation is safe.

### Pushes

Push changes only when requested or explicitly required by the established workflow and authorized by the project owner.

Never claim a commit or push succeeded unless the command confirms success.

## 6. Preserve Existing Work

This rule is mandatory.

- Do not delete working features merely to simplify implementation.
- Do not replace the application with a fresh starter template.
- Do not overwrite existing components without understanding their responsibilities.
- Do not delete files because they appear unused without verifying their usage.
- Do not overwrite existing styles wholesale when a targeted change is sufficient.
- Do not remove environment variables or modify secrets.
- Never print secret values in logs, reports, or documentation.
- Do not overwrite `.env`, `.env.local`, or other environment files.
- Do not alter deployment settings unnecessarily.
- Do not remove existing API endpoints, models, migrations, or routes without explicit authorization.
- Avoid unrelated refactors.

If an existing implementation needs a significant replacement, explain why and preserve compatible behavior.

## 7. Frontend Architecture

Use Next.js and TypeScript according to the existing project configuration.

- Follow the existing App Router or Pages Router structure; do not migrate routers without authorization.
- Keep components small, focused, and reusable.
- Use server components by default where compatible with the existing architecture.
- Add client components only when browser interaction, client-side state, or event handlers require them.
- Use strict and meaningful TypeScript types.
- Avoid `any` unless there is a justified, documented reason.
- Keep data fetching, UI presentation, and reusable logic appropriately separated.
- Use the existing API client and error-handling conventions.
- Avoid duplicating API request logic across multiple components.
- Use semantic HTML.
- Handle loading, empty, error, success, and disabled states.

Do not introduce a new state-management library or data-fetching library without a clear need.

## 8. Design System Requirements

Follow `skills/design-system/skill.md` for all visual work.

The public website must maintain a coherent editorial identity:

- Professional navigation.
- Clear content hierarchy.
- Readable headlines and body text.
- Consistent spacing and typography.
- Responsive article grids.
- A dedicated magazine experience.
- Accessible forms and controls.
- Consistent empty, loading, and error states.

Do not copy another publication's name, logo, proprietary assets, or identity. Design references are inspiration for layout and visual hierarchy only.

Do not introduce unrelated colors, fonts, radii, shadows, or spacing values without a clear design-system reason.

## 9. Animation Requirements

Follow `skills/animation/skill.md` for all motion-related work.

- Use motion to improve feedback and navigation, not as decoration without purpose.
- Prefer CSS for simple hover states and transitions.
- Use the existing animation library if one is already configured.
- Avoid unnecessary dependencies.
- Respect reduced-motion preferences.
- Keep interactions responsive.
- Do not delay important content until animations finish.
- Avoid layout shifts and expensive animations.
- Ensure all animated controls remain accessible.

Do not add complex animation to every section merely to make the website appear modern.

## 10. Backend and Database Safety

The backend and database are existing project assets and must be preserved.

- Inspect existing routes, controllers, services, models, migrations, and validation before modifying them.
- Use Sequelize for ORM operations according to existing project conventions.
- Use PostgreSQL-compatible schema and queries.
- Follow existing authentication, authorization, and validation rules.
- Keep credentials and secrets server-side.
- Validate and sanitize user input appropriately.
- Use transactions for operations that require atomicity.
- Handle database errors safely.
- Avoid destructive schema changes.
- Do not reset or drop a database.
- Do not run destructive migrations against shared or production databases.
- Do not replace existing models or migrations without a clear requirement.
- Preserve existing API contracts unless the requested task explicitly requires a change.

Do not modify the backend just to make a frontend design easier. If a real data or API limitation prevents the requested UI, explain the limitation and propose the smallest compatible change.

## 11. Public Visitors and Admin

The platform has one administrative account.

- Do not implement public user registration.
- Do not introduce public user accounts unless explicitly requested by the project owner.
- Visitors should be able to use supported public interactions without signing up.
- Keep admin access and publishing actions protected by the existing server-side authorization system.
- Do not confuse visitor interaction with admin authentication.
- Follow the existing rules for comment moderation, likes, messaging, content management, and abuse prevention.

Never treat frontend visibility alone as authorization.

## 12. Content and Magazine Integrity

- Use real backend data wherever the feature is integrated.
- Preserve article and magazine relationships.
- Do not invent publication dates, authors, issue numbers, readership counts, or engagement statistics.
- Do not create fake production stories to fill empty sections.
- Use explicit development fixtures only when appropriate and clearly separated from production data.
- Handle missing images and incomplete content gracefully.
- Preserve dedicated magazine listing and detail experiences.

If no content is available, show a suitable empty state rather than misleading readers.

## 13. API Integration

Before connecting a page to data:

1. Inspect the existing API endpoints and response shapes.
2. Inspect current types and API utilities.
3. Reuse existing endpoints wherever possible.
4. Handle authentication and authorization requirements correctly.
5. Implement loading and error states.
6. Validate the behavior with the available development environment.

Do not guess API routes, field names, or response structures when the repository can answer those questions.

Do not replace working backend integration with hardcoded arrays or mock responses.

## 14. Forms and Notifications

- Use the project's existing form and validation approach.
- Provide clear, accessible error messages.
- Prevent duplicate submissions.
- Show loading and success feedback.
- Preserve user input when a recoverable request fails.
- Use the existing modal or notification system where available.
- Avoid browser `alert()` for routine application feedback.
- Use confirmation dialogs for destructive actions where appropriate.

## 15. Security and Privacy

- Never expose API secrets or database credentials in client-side code.
- Never commit environment files containing secrets.
- Validate untrusted input on the server.
- Follow existing authorization and access-control rules.
- Avoid exposing private administrative information.
- Do not log passwords, access tokens, secret keys, or sensitive message content unnecessarily.
- Do not weaken security checks to make a UI interaction work.
- Do not bypass rate limits or validation without explicit authorization and a safe replacement.

## 16. Testing and Verification

Use the scripts defined in `package.json` and the existing project configuration.

Depending on the task, run:

- Linting.
- Type checking.
- Unit tests.
- Integration tests.
- Frontend build.
- Backend tests.
- Relevant API checks.
- Responsive UI checks.
- Accessibility and interaction checks.

Do not invent test commands. Inspect the package scripts first.

If a check fails:

1. Identify whether the failure was introduced by the change.
2. Fix relevant regressions.
3. Re-run the affected check.
4. Report remaining failures honestly.

Do not claim the entire project passes because only one test passed.

## 17. Required Workflow

For every requested task:

### Step 1 — Inspect

Read the relevant documentation, Git status, file structure, existing components, and related implementation.

### Step 2 — Plan

Identify the smallest safe implementation that satisfies the task and acceptance criteria.

### Step 3 — Implement

Make focused changes. Reuse existing utilities and components wherever possible.

### Step 4 — Verify

Run relevant checks and inspect the resulting behavior.

### Step 5 — Document

Update documentation and `phases.md` where relevant. Record completed work, remaining tasks, and test results accurately.

### Step 6 — Report

Provide a concise report containing:

- What changed.
- Files created or modified.
- Features implemented.
- Tests and checks actually run.
- Any failures or limitations.
- Any required manual setup.
- Git branch and commit details, if applicable.
- Confirmation that work stayed within the requested scope.

## 18. Final Rules

- Work only on the requested phase or task.
- Preserve existing functionality and user changes.
- Do not rebuild the application from scratch without authorization.
- Do not silently alter the architecture.
- Do not invent project details.
- Do not fabricate test results.
- Do not introduce unnecessary dependencies.
- Do not commit or push without appropriate authorization.
- Do not proceed to the next phase automatically.
- Ask for clarification when an important requirement is genuinely ambiguous.

**Success means completing the requested work safely, maintaining project consistency, verifying the result, and leaving the repository ready for the next explicitly requested task.**


**Complete the requested scope, validate it, document it, commit and push when permitted, update `phases.md`, and stop. Do not proceed to the next phase unless explicitly instructed.**





# Advanced Admin Dashboard — Phased Implementation Instructions

You are working on **The Middle Belt Voice**, an existing news, blog, and digital magazine platform.

Your task is to implement the Advanced Admin Dashboard and Website Analytics features according to the phases defined in `advancedPhases.md`.

This is an existing project. You must preserve all existing functionality, follow the established architecture, and implement the work incrementally.

## 1. Mandatory Documentation Review

Before making any changes, read and understand:

1. `agent.md`
2. `advancedPhases.md`
3. `phases.md`
4. All applicable `SKILL.md` files.
5. Relevant frontend and backend documentation.
6. Existing database, API, authentication, testing, and deployment documentation.

If a required file cannot be found at the expected location, search the repository for it before concluding that it is missing.

Use `advancedPhases.md` as the authoritative specification for this dashboard feature. Use `phases.md` to understand the broader project roadmap and avoid interfering with unrelated work.

Follow any additional project-wide instructions in `agent.md` and the relevant skill files.

Do not rewrite or replace existing documentation merely to make it match your preferred approach.

## 2. Existing Technology Stack

Respect the project's established technology choices:

- Frontend: Next.js with TypeScript.
- Backend: Express with TypeScript.
- Database: PostgreSQL.
- ORM: Sequelize.

Inspect the actual repository before making assumptions about its folder structure, installed packages, routing conventions, database models, API patterns, or testing tools.

Reuse existing libraries and components wherever appropriate.

Do not introduce another ORM, database, frontend framework, or charting library without a demonstrated technical need and explicit justification.

## 3. Strict Phase-by-Phase Execution

The dashboard roadmap is documented in `advancedPhases.md`.

Implement the phases in the order specified in that file.

**Only implement the phase explicitly authorized by the user.**

If the user says to implement Phase 1, implement Phase 1 only.

If the user later authorizes Phase 2, implement Phase 2 only, respecting the results and decisions from Phase 1.

Do not automatically implement all phases simply because they are listed in `advancedPhases.md`.

Do not begin the next phase after completing the current phase.

After completing the authorized phase, stop and provide a report.

If the user requests implementation without specifying a phase, inspect the progress tracker and identify the earliest incomplete phase. Briefly state which phase you intend to implement, and do not begin a different phase.

### Before implementing each phase

1. Read the complete specification for that phase in `advancedPhases.md`.
2. Review its dependencies and acceptance criteria.
3. Inspect the existing implementation.
4. Review relevant previous-phase decisions and completion reports.
5. Identify reusable functionality and potential regressions.
6. Create a concise implementation checklist.
7. Determine which files, models, routes, components, migrations, and tests actually need to change.

Do not duplicate existing functionality simply because a phase mentions it.

If a required capability already exists and works correctly, reuse it and verify it instead of rebuilding it.

## 4. Protect Existing Work

Before editing files, inspect the Git status and current changes.

Preserve existing user modifications, uncommitted work, branches, environment files, and project configuration.

Never discard or overwrite work you did not create for the current phase.

Do not execute destructive commands such as:

- `git reset --hard`
- `git clean -fd`
- Database reset commands.
- Commands that drop existing tables or delete production data.
- Destructive Sequelize synchronization.
- Commands that overwrite `.env` files or secrets.

Do not delete existing migrations or rewrite migration history.

Create new, forward-only Sequelize migrations when database changes are necessary.

Do not commit, push, merge, or deploy unless the user explicitly authorizes the relevant action.

If the project's Git workflow requires a branch for each phase, create an appropriately named branch after inspecting the repository and preserving the user's current work. Do not switch branches in a way that risks losing existing changes.

## 5. Implementation Quality

Implement the authorized phase completely according to its specification and acceptance criteria.

Follow existing conventions for:

- TypeScript types and interfaces.
- Express routes, controllers, and services.
- Sequelize models and migrations.
- Request validation.
- Authentication and administrator authorization.
- Error handling and structured logging.
- API response formats.
- Frontend components and layouts.
- State management and data fetching.
- Accessibility and responsive design.
- Testing and documentation.

Use proper separation of concerns.

Do not place all dashboard functionality inside one oversized component or controller when the existing architecture supports reusable components and services.

Do not add unnecessary dependencies or unrelated features.

### Analytics integrity

All production analytics must use real, persisted data.

Never hardcode sample statistics, fabricated chart points, fake subscribers, or invented engagement records to make the dashboard look complete.

Do not invent historical analytics for periods when tracking did not exist.

If a metric cannot yet be calculated reliably, document the missing dependency and implement an appropriate unavailable or empty state.

Keep metric definitions consistent across the dashboard, backend APIs, public content pages, and individual content analytics pages.

Prevent duplicate counting caused by database joins, repeated frontend initialization, retries, or concurrency.

Do not label page views as unique visitors unless the tracking system supports that distinction.

### Security

- Protect private analytics endpoints with server-side administrator authentication and authorization.
- Never rely exclusively on frontend route protection.
- Validate request parameters.
- Use safe database queries.
- Do not expose secrets, authentication tokens, private visitor identifiers, or subscriber information.
- Do not weaken existing authentication or authorization to simplify implementation.
- Do not introduce invasive visitor fingerprinting.

### User interface

Preserve the established Middle Belt Voice design system.

The dashboard should be professional, responsive, accessible, and consistent with the existing admin interface.

Provide appropriate loading, empty, and error states.

Use real API data rather than temporary mock data in production.

Do not remove existing navigation or replace the current dashboard with an unrelated template.

## 6. Testing and Error Resolution

Do not consider a phase complete simply because the code has been written.

After implementation:

1. Run the relevant automated tests.
2. Run the project's lint checks.
3. Run TypeScript checks.
4. Run the relevant database migration checks.
5. Run the production build where applicable.
6. Review the final diff.
7. Verify the phase's acceptance criteria in `advancedPhases.md`.
8. Run relevant regression tests.

Use the actual commands defined by the project rather than assuming every repository uses the same scripts.

### When something fails

Do not stop at the first error.

For every failure caused by your implementation:

1. Read the complete error output.
2. Identify the root cause.
3. Correct the underlying issue.
4. Rerun the failed check.
5. Run related regression tests.
6. Continue until the issue is resolved or a genuine external blocker remains.

Do not disable tests, weaken validation, suppress TypeScript errors indiscriminately, or remove existing functionality to force a successful build.

Do not claim that a test, migration, deployment, or external integration succeeded unless you actually verified it.

If a blocker requires unavailable credentials, external service configuration, infrastructure access, or a user decision, complete the remaining safe work and clearly document the blocker and the action required.

## 7. Progress Tracking

After the authorized phase has been implemented and verified, update `advancedPhases.md`.

Follow the file's existing format.

For the completed phase, record:

- Status.
- Implementation summary.
- Files or components changed, where appropriate.
- Database migrations created or applied.
- API endpoints added or updated.
- Tests executed and actual results.
- Lint, TypeScript, and build results.
- Known limitations.
- Any remaining deployment or configuration requirements.

Use a status such as `Completed`, `In Progress`, or `Blocked`, according to the actual outcome.

**Never mark a phase as completed if its critical acceptance criteria remain unmet.**

If the phase is partially implemented because of a genuine blocker, mark it accordingly and record what remains.

Do not mark future phases as completed.

Do not rewrite the entire roadmap or change its order without explicit authorization.

## 8. Phase Completion Review

Before declaring the phase complete, verify that:

- All tasks within the authorized phase have been addressed.
- Its acceptance criteria have been evaluated.
- Existing features still work.
- Relevant tests have been run.
- No unrelated changes were introduced.
- No secrets or environment files were exposed or overwritten.
- `advancedPhases.md` accurately reflects the outcome.
- Any remaining limitations are documented.

Review `git diff` and `git status` to confirm the scope of the changes and preserve unrelated user work.

## 9. Required Final Report

At the end of each phase, provide a clear report with these sections:

### Phase Implemented
State the phase number and exact title from `advancedPhases.md`.

### Features Implemented
Summarize what was actually completed.

### Files Changed
List the important files and briefly explain their purpose.

### Database Changes
Describe any Sequelize models, migrations, indexes, or data changes.

If no database changes were needed, state that explicitly.

### API Changes
List endpoints added, modified, or reused.

If none were needed, state that explicitly.

### Tests and Verification
List the actual commands executed and whether each passed or failed.

Distinguish between checks that were executed and checks that could not be executed.

### Progress Tracker
Confirm that `advancedPhases.md` was updated and accurately reflects the outcome.

### Remaining Issues
List any unresolved defects, external blockers, limitations, or required manual steps.

### Next Phase
Identify the next incomplete phase from `advancedPhases.md` without implementing it.

Finish by waiting for the user's authorization before continuing.

## 10. Final Execution Rule

Your responsibility is to deliver **one fully implemented and verified phase at a time**, not to rush through the entire roadmap.

Read the project documentation, inspect existing code, implement only the authorized phase, test and fix your changes, update `advancedPhases.md`, report the actual result, and stop.

Begin by reading the required documentation and inspecting the phase tracker. Then implement only the phase authorized by the user.