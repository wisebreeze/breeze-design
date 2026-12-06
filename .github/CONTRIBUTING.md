# Contributing to Breeze Design

Thanks for your interest in contributing! This document covers the basics of getting started.

## Prerequisites

- Node.js 18+ and npm
- Git
- A GitHub account

## Development Setup

```bash
# Clone
git clone https://github.com/wisebreeze/breeze-design.git
cd breeze-design

# Install dependencies (only TypeScript is needed for type checking)
npm install

# Run type check
npm run type-check

# Build the package
npm run build
```

## Project Structure

```
breeze-design/
├── src/                # Source code
│   ├── index.ts        # Barrel export
│   ├── tokens.ts       # Design token constants
│   ├── tokens.css      # CSS custom properties (light/dark)
│   ├── colorUtils.ts   # Accent-color ramp generation
│   ├── Provider.tsx    # BreezeProvider (theme + window size)
│   ├── icons.tsx       # Inlined SVG icons
│   └── *.tsx           # Components
├── dist/               # Build output (gitignored)
├── tsdown.config.ts    # Build config
└── tsconfig.json
```

## Coding Standards

### TypeScript

- Strict mode is enabled — no `any` unless absolutely necessary
- All component props must have an exported `interface` (e.g. `ButtonProps`)
- Use `type` for unions/intersections, `interface` for object shapes

### Components

- Every component must:
  - Be exported from `src/index.ts`
  - Have its props interface exported (e.g. `export interface ButtonProps`)
  - Use `makeStyles` from `@griffel/react` for styling
  - Reference design tokens via `breeze.color.*`, `breeze.space.*`, etc.
  - Support `className` prop for consumer overrides
  - Be forward-ref when it wraps a DOM element

### Styling

- Use Breeze design tokens (`breeze.color.*`, `breeze.radius.*`, etc.) — never hardcode colors
- Use CSS custom properties for theme-adaptive values (`var(--breeze-*)`)
- Animations: prefer CSS transitions over JS animation libraries

### Icons

- Icons are inlined in `src/icons.tsx` as SVG components
- Do not add `@fluentui/react-icons` or any icon library dependency
- If a new icon is needed, extract the SVG path and add it to `src/icons.tsx`

## Commit Message Convention

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

[optional body]
```

**Types**: `feat`, `fix`, `refactor`, `docs`, `chore`, `build`, `ci`

**Examples**:
```
feat(button): add loading state
fix(tabs): indicator not sliding on first render
docs: update README install instructions
refactor(icons): inline chevron-up icon
```

## Pull Request Process

1. **Fork** the repository and create your branch from `main`
2. **Branch naming**: `feat/<short-desc>`, `fix/<short-desc>`, `docs/<short-desc>`
3. **Write clear commit messages** following the convention above
4. **Test your changes**:
   - `npm run type-check` passes
   - `npm run build` succeeds
5. **Update documentation** if your change affects the public API
6. **Open a Pull Request** and fill in the PR template
7. **Respond to review feedback** promptly

### PR Checklist

- [ ] Commit messages follow Conventional Commits
- [ ] `npm run type-check` passes
- [ ] `npm run build` succeeds
- [ ] No new runtime dependencies added (without discussion)
- [ ] Public API changes are documented

## Reporting Issues

- **Bug reports**: use the Bug Report template
- **Feature requests**: use the Feature Request template
- **Security vulnerabilities**: see [SECURITY.md](../SECURITY.md) — do NOT open a public issue

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

## Questions?

Feel free to open an issue with the `question` label, or reach out via the Sponsor button on the repo page.
