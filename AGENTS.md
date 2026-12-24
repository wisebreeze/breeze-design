# Repository Guidelines

## Workflow

- Use Conventional Commits. Every subject must be in English and include a scope in parentheses, e.g. `fix(badge): ...`, `chore(gitignore): ...`.
- Commit and push to the current upstream branch (normally `origin/main`) without asking again.
- Never commit `.workbuddy/`.
- Keep verification minimal. Run `npx tsc --noEmit` in the library root, plus the demo's `tsc --noEmit` when demo files change. Do not repeatedly start the demo server or rebuild just to check status; the user verifies the UI.
- Use browser or desktop debugging only when explicitly allowed for that task.

## Changelog

- `changelogs/` holds one markdown file per minor version: `0.0.md`, `0.1.md`, and so on.
- Patch releases are appended to the matching minor file as `## [x.y.z] - YYYY-MM-DD`. Minor releases get a new file.
- Format: Keep a Changelog 1.1.0 and Semantic Versioning. Use short English bullets under `Added`, `Changed`, `Fixed`, `Removed`.
- Update the relevant changelog file when a version is released.

## Code layout

- Components live in `src/`; their demos live in `demo/src/demos/components/`.
- Register new demos in `demo/src/App.tsx`: import, nav entry, and route.
- Export public components and their types from `src/index.ts`.
- DatePicker and Calendar share `src/CalendarPanel.tsx`. Keep grid changes there.

## Implementation notes

- Avoid new runtime dependencies. The QR encoder is handwritten, and lunar calendar data was deliberately removed: components expose render hooks and callers provide their own data.
- The built-in style engine (`src/style/`) runs in runtime mode by default and injects design tokens automatically (`src/style/tokens.ts`, generated from `src/tokens.css`) so consumers need no CSS import; compile-time extraction (`scripts/extract-styles.mjs`, configured by `breeze-style.config.mjs`) is opt-in via `@breeze-design/react/style/precompiled` + `@breeze-design/react/breeze.css`.
- Atomic classes can lose to variant hover rules. Use inline styles or `"&&"` selectors when overriding component styles.
- Logical properties can lose to physical shorthands. Write physical longhands (`paddingLeft`, `borderRightColor`, etc.) when overriding.
- Promises and callbacks that change across renders should be stabilized with `useCallback` when used in effects; effects that measure DOM must run in `useLayoutEffect`.

## Language

- Commit subjects, changelog entries, and code comments: English.
- Conversation with the user: Chinese.
