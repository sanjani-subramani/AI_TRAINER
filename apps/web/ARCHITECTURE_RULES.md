# ARCHITECTURE_RULES.md

> **Source of truth** for the Kodachadri Chit Fund Admin Dashboard (`crm_front_end`).
> Every contributor and AI agent must read and follow this document before writing code.

---

# 1. Project Architecture Overview

## Stack

| Layer | Technology |
|---|---|
| Runtime | React 18 |
| Build | Vite 7 |
| UI | Material UI (MUI) 5 + Emotion |
| Routing | React Router DOM 6 (`createBrowserRouter`) |
| Language | JavaScript (JSX) — no TypeScript |
| HTTP | Native `fetch` via `apiClient` |
| Icons | `@mui/icons-material` (primary) |

## Overall Architecture Pattern

This project follows a **layered, page-centric React architecture**:

```
main.jsx (ThemeProvider + CssBaseline)
  └── App.jsx (RouterProvider)
        └── routers/index.jsx (createBrowserRouter)
              └── Layout (shared shell: Topbar / Sidebar / Modal)
                    └── Route Guard (PublicRoute | ProtectedRoute | none)
                          └── Page Component
                                └── Section Components
```

**Key characteristics:**

- **No global React Context** — state lives in component `useState`, module-level stores (`authStore`, `userStore`), or `localStorage` via services/hooks.
- **No repository pattern** — API access goes through `services/api/client.js` + `services/api/endpoints.js`; domain services (e.g. `authService`) wrap storage concerns.
- **No Redux, Zustand, or React Query** — do not introduce alternative state or data-fetching libraries without explicit approval.
- **Page + Section composition** — each screen is a page that composes one or more section components. Sections are reusable across pages.
- **View registry aliasing** — semantic view names (`LoginView`, `DashboardView`) map to concrete page implementations in `pages/viewRegistry.js`.
- **Centralized routing** — all routes are declared in `routers/routeConfig.jsx` and wired in `routers/index.jsx`.

## Folder Hierarchy

```
crm_front_end/
├── index.html                  # Vite entry HTML
├── vite.config.js              # Vite configuration
├── package.json
├── static/                     # Public static assets (Vite publicDir)
├── workspace/                  # Agent/workspace metadata (not app runtime)
└── src/
    ├── main.jsx                # App bootstrap, MUI ThemeProvider
    ├── App.jsx                 # RouterProvider root
    ├── assets/
    │   └── styles/
    │       ├── theme.js        # MUI createTheme — single source of design tokens
    │       └── global.css      # Minimal global resets
    ├── components/
    │   ├── ui/                 # Thin MUI wrappers (Button, Input, Modal)
    │   └── shared/             # App-wide shell components (Layout, Topbar, Sidebar, Loading)
    ├── hooks/                  # Reusable React hooks
    ├── pages/                  # Route-level screens
    │   ├── viewRegistry.js     # Semantic view aliases
    │   ├── auth/               # Re-export barrels for auth views
    │   ├── dashboard/          # Re-export barrels for dashboard views
    │   └── <PageName>/         # Page folder
    │       ├── index.js        # Barrel export
    │       ├── <PageName>.jsx  # Page composition root
    │       └── sections/       # Page-specific sections
    │           └── <SectionName>/
    │               ├── index.js
    │               └── <SectionName>.jsx
    ├── routers/
    │   ├── index.jsx           # Router factory
    │   ├── routeConfig.jsx     # Route definitions
    │   ├── ProtectedRoute.jsx  # Auth guard (placeholder)
    │   └── PublicRoute.jsx     # Public guard (placeholder)
    ├── services/
    │   ├── api/
    │   │   ├── client.js       # fetch wrapper
    │   │   └── endpoints.js    # API path constants
    │   ├── auth/
    │   │   └── authService.js  # Token persistence
    │   └── storage/
    │       └── localStorage.js # JSON-aware localStorage helper
    ├── stores/
    │   ├── authStore.js        # In-memory auth state
    │   └── userStore.js        # In-memory user profile state
    ├── types/                  # View-model shape documentation (JS placeholders)
    │   ├── auth/
    │   ├── dashboard/
    │   └── shared/
    └── utils/
        ├── constants.js        # APP_NAME, ROUTES
        ├── formatters.js       # formatDate, formatCurrency
        └── helpers.js          # noop, clamp, createArray
```

## Folder Responsibilities

| Folder | Responsibility |
|---|---|
| `src/main.jsx` | Bootstrap React, apply MUI theme and global CSS |
| `src/App.jsx` | Mount `RouterProvider` only — no business logic |
| `src/assets/styles/` | Theme tokens and global CSS resets |
| `src/components/ui/` | Thin, reusable MUI primitive wrappers |
| `src/components/shared/` | Application shell, navigation, cross-page UI |
| `src/pages/` | Full-screen views; compose sections; own route-level layout |
| `src/pages/*/sections/` | Focused UI blocks belonging to a page (may be imported by other pages) |
| `src/pages/viewRegistry.js` | Map semantic view names to page components |
| `src/routers/` | Route definitions, guards, Layout wrapping |
| `src/services/` | Side effects: HTTP, auth tokens, storage |
| `src/stores/` | Module-scoped in-memory state objects |
| `src/hooks/` | Reusable stateful React logic |
| `src/types/` | Document expected data shapes (not runtime validation) |
| `src/utils/` | Pure helpers, formatters, app-wide constants |

## Module Interactions

```
Pages/Sections
  → components/ui/*        (primitives)
  → components/shared/*    (shell, when not provided by Layout)
  → hooks/*                (local state helpers)
  → utils/*                (constants, formatters, helpers)
  → services/*             (API, auth, storage)
  → stores/*               (read/write in-memory state)
  → types/*                (reference only)

routers/routeConfig.jsx
  → pages/viewRegistry.js  (semantic views)
  → pages/<PageName>       (direct page imports)

routers/index.jsx
  → routeConfig
  → Layout
  → ProtectedRoute / PublicRoute

services/auth/authService.js
  → services/storage/localStorage.js

services/api/client.js
  → fetch (native)
  → services/api/endpoints.js (paths only — callers supply full URL or relative path)
```

## Navigation Flow

1. `main.jsx` renders `ThemeProvider` → `App`.
2. `App` provides `appRouter` from `routers/index.jsx`.
3. Each route in `routeConfig` specifies: `path`, `element`, optional `guard`, `showTopbar`, `showSidebar`.
4. `routers/index.jsx` wraps every route element in `Layout` with the configured shell flags.
5. `Layout` renders `Topbar` and/or `Sidebar` (from `navigationItems`), main content area, and a global Add Campaign modal.
6. `navigationItems.jsx` and `utils/constants.js` (`ROUTES`) are the canonical navigation definitions.
7. `ProtectedRoute` / `PublicRoute` are placeholders — extend them here; do not scatter guard logic across pages.

## State Management

| Concern | Mechanism | Location |
|---|---|---|
| Component-local UI state | `useState`, `useMemo` | Inside pages/sections |
| Auth token persistence | `authService` + `localStorage` | `services/auth/`, `services/storage/` |
| In-memory auth/user | Module stores | `stores/authStore.js`, `stores/userStore.js` |
| Persistent key-value | `useLocalStorage` hook or `storage` service | `hooks/`, `services/storage/` |
| Theme | MUI `ThemeProvider` | `main.jsx`, `assets/styles/theme.js` |

There is **no React Context provider layer**. Do not add one unless explicitly instructed.

## API Layer

- **`apiClient(url, options)`** — generic `fetch` wrapper in `services/api/client.js`. Throws on non-OK responses. Returns parsed JSON.
- **`endpoints`** — relative path constants in `services/api/endpoints.js` (e.g. `/api/auth/login`).
- **No axios, no RTK Query, no SWR** — use `apiClient` for all HTTP.
- API integration is currently minimal; pages largely use static/mock data. When wiring APIs, call `apiClient` from services — not from page components directly.

## Theme Implementation

- Single MUI theme: `assets/styles/theme.js` (`appTheme`).
- Applied globally in `main.jsx` via `<ThemeProvider theme={appTheme}>`.
- Prefer MUI `sx` prop with theme tokens: `color: "primary.main"`, `bgcolor: "background.default"`, `color: "text.secondary"`.
- `global.css` handles box-sizing, font-family fallback, and link color inheritance only.

---

# 2. Development Rules

## Component & Module Rules

- **Never create duplicate components.** Search `components/ui/`, `components/shared/`, and existing `pages/*/sections/` before creating anything new.
- **Never bypass existing services.** Use `apiClient`, `authService`, and `storage` — do not call `fetch` or `localStorage` directly in pages.
- **Always reuse existing utilities.** Use `utils/constants.js`, `utils/formatters.js`, `utils/helpers.js` before writing inline equivalents.
- **Always use existing hooks** where applicable: `useDebounce`, `useToggle`, `useLocalStorage`.
- **Always reuse existing section components** when building pages. Sections from one page may be imported into another (this is an established pattern).
- **Always use the view registry** for semantic view names (`LoginView`, `DashboardView`, etc.) in routing — do not reference raw page names in `routeConfig` when a registry alias exists.
- **Always use `ROUTES` from `utils/constants.js`** for path strings in navigation and links — never hardcode route paths in components.
- **Always use `APP_NAME` from constants** for the application title.

## Styling Rules

- **Never hardcode colors** when a theme token exists. Use `theme.palette` values via MUI `sx` (e.g. `"primary.main"`, `"text.secondary"`).
- **Never create a second theme file** or inline theme overrides at the app root.
- **Prefer MUI components** over raw HTML elements. Use `Box`, `Stack`, `Typography`, `Paper`, etc.
- **Use `components/ui/` wrappers** (`Button`, `Input`, `Modal`) for shared primitives. Pages currently import MUI directly in many places — when touching shared primitives, prefer `components/ui/`.
- **Do not add CSS-in-JS libraries** beyond Emotion (already included via MUI).

## API & Data Rules

- **Never hardcode API URLs** in pages or sections. Add paths to `services/api/endpoints.js`; build full URLs in service modules if a base URL is introduced later.
- **Never bypass `apiClient`** for HTTP requests.
- **Never introduce a repository layer** — extend `services/` with domain-specific modules instead.
- **Always reuse existing models/types** in `src/types/` when documenting or structuring data. Extend those files rather than creating parallel type definitions.

## Architecture & Structure Rules

- **Never break the folder structure** defined in Section 1.
- **Never introduce a new architecture pattern** (Context providers, Redux, feature-sliced design, etc.) without explicit instruction.
- **Never add routes outside `routeConfig.jsx`.**
- **Never mount pages without going through `routers/index.jsx` and `Layout`.**
- **New pages must follow the Page + Section pattern:** `<PageName>/<PageName>.jsx` + `sections/<SectionName>/`.
- **Every component folder must have an `index.js` barrel** that re-exports the main component.
- **Do not add TypeScript** — this is a JavaScript project.

## Naming & Convention Rules

- **Always follow existing naming conventions** (see Section 5).
- **Section components must end with `Section`** (e.g. `EmployeeInformationTableSection`).
- **Page components use PascalCase** matching the folder name (e.g. `LogIn`, `AllDashboard`).
- **Never rename existing routes, pages, or registry aliases** without explicit instruction — legacy paths (e.g. `/all-dashboard2`, `/calendaru45popover`) are intentional.

## Strings & Copy

- **Never hardcode repeated user-facing strings** that already exist in constants or are used in multiple places. Add to `utils/constants.js` or a dedicated constants module if the string is shared.
- Page-specific copy may live in the page/section file when used once.

## Validation

- **No validation library exists yet.** Do not add Zod, Yup, or Formik without explicit approval.
- When validation is needed, follow patterns established in the nearest similar page (currently inline state checks).

---

# 3. Feature Development Checklist

Before writing any code, verify:

- [ ] **Similar feature already exists** — search `pages/`, `sections/`, `components/shared/`.
- [ ] **Existing component can be reused** — check `components/ui/` and `components/shared/`.
- [ ] **Existing section can be composed** — check all `pages/*/sections/` folders; sections are shared across pages.
- [ ] **Existing API endpoint constant exists** — check `services/api/endpoints.js`.
- [ ] **Existing service can be extended** — check `services/` before creating a new service file.
- [ ] **Existing utility solves the problem** — check `utils/` and `hooks/`.
- [ ] **Existing styles/theme tokens apply** — check `assets/styles/theme.js` and similar sections for `sx` patterns.
- [ ] **Existing types/models are compatible** — check `src/types/`.
- [ ] **Route can be added to `routeConfig.jsx`** without restructuring the router.
- [ ] **Navigation item needed?** — update `navigationItems.jsx` and `ROUTES` in constants together.

**Only create new files when absolutely necessary.** Prefer extending existing pages, sections, services, and utilities.

---

# 4. Architecture Constraints

The following **MUST NOT be changed** without explicit instruction:

| Constraint | Details |
|---|---|
| **Folder hierarchy** | `src/` structure as documented in Section 1 |
| **Entry points** | `index.html` → `main.jsx` → `App.jsx` → `routers/` |
| **Navigation architecture** | `routeConfig.jsx` + `routers/index.jsx` + `Layout` wrapper |
| **View registry** | `pages/viewRegistry.js` semantic aliasing pattern |
| **API layer** | `apiClient` + `endpoints` in `services/api/` |
| **Authentication flow** | `authService` (localStorage token) + `authStore` (in-memory) + route guards |
| **Theme system** | Single `appTheme` in `assets/styles/theme.js`, applied in `main.jsx` |
| **Shared component library** | `components/ui/` and `components/shared/` |
| **Global state management** | Module stores in `stores/` — no Context/Redux |
| **Page composition pattern** | Page → Sections, with `index.js` barrels |
| **Naming conventions** | PascalCase components, camelCase functions/variables, Section suffix |
| **Language** | JavaScript/JSX only |
| **Legacy route paths** | Existing paths in `routeConfig` and README must remain functional |

---

# 5. Coding Standards

## File Naming

| Kind | Convention | Example |
|---|---|---|
| Page component | `PascalCase.jsx` matching folder | `LogIn/LogIn.jsx` |
| Section component | `PascalCaseSection.jsx` | `EmployeeInformationTableSection.jsx` |
| Barrel export | `index.js` | `index.js` → `export { X } from "./X"` |
| Hook | `camelCase.js` with `use` prefix | `useDebounce.js` |
| Service | `camelCase.js` | `authService.js` |
| Store | `camelCase.js` with `Store` suffix | `authStore.js` |
| Utility | `camelCase.js` | `formatters.js`, `constants.js` |
| Router | `camelCase.jsx` or `PascalCase.jsx` | `routeConfig.jsx`, `ProtectedRoute.jsx` |
| Types | `index.js` inside domain folder | `types/auth/index.js` |

## Folder Naming

- **PascalCase** for page and section folders: `AllDashboard/`, `CampaignKpiCardGridSection/`.
- **camelCase** for utility/service/hook folders: `hooks/`, `services/`, `utils/`.
- **lowercase** for top-level `src/` categories: `components/`, `pages/`, `routers/`, `stores/`, `types/`.

## Component Naming

- **PascalCase** named exports: `export const LogIn = () => { ... }`.
- **Section suffix** for section components: `DashboardShellSection`, `LeadAssignmentFilterSection`.
- **Semantic view names** in registry: `LoginView`, `DashboardView`, `ProfileView`, `RegisterView`.

## Function & Variable Naming

- **camelCase** for functions and variables: `handleOpenAddCampaign`, `isAddCampaignOpen`.
- **Boolean prefix**: `is`, `has`, `should` — e.g. `isAuthenticated`, `shouldShowSidebar`.
- **Handlers**: `handle` + action — e.g. `handleCloseAddCampaign`.
- **Factory/helpers**: descriptive verbs — `createArray`, `formatCurrency`, `clamp`.

## Hook Naming

- Must start with `use`: `useDebounce`, `useToggle`, `useLocalStorage`.
- Return tuples/arrays consistent with existing hooks: `[value, toggle, setValue]` for `useToggle`.

## API Naming

- Endpoint keys: **camelCase** in `endpoints` object — `login`, `register`, `dashboard`.
- Service objects: **camelCase** noun + `Service` — `authService`.
- Store objects: **camelCase** noun + `Store` — `authStore`.
- Storage keys: dot-namespaced strings — `"auth.token"`.

## Constant Naming

- **SCREAMING_SNAKE_CASE** for primitive constants: `APP_NAME`, `AUTH_TOKEN_KEY`.
- **ROUTES** object with **camelCase** keys: `ROUTES.login`, `ROUTES.dashboard`.
- Route values are **kebab-case** URL paths: `"/add-new-campaign"`.

## Import Conventions

- Use **relative imports** within `src/` (no path aliases configured).
- MUI imports: `import { Box, Stack } from "@mui/material"`.
- MUI icons: `import XxxIcon from "@mui/icons-material/Xxx"`.
- Router: `import { Link as RouterLink, useLocation } from "react-router-dom"`.

## Code Style

- **Named exports** preferred over default exports.
- **Arrow function components**: `export const ComponentName = () => { ... }`.
- **Barrel files** (`index.js`) re-export only — no logic.
- JSX attribute formatting varies across files; match the **nearest existing file** when editing.
- Use `useMemo` for static derived data (arrays, config objects) when they are defined inside components.

---

# 6. Dependency Rules

## Required Libraries (do not replace)

| Library | Purpose |
|---|---|
| `react` / `react-dom` | UI framework |
| `react-router-dom` | Client-side routing |
| `@mui/material` | Component library |
| `@mui/icons-material` | Icons (used throughout pages) |
| `@emotion/react` / `@emotion/styled` | Styling engine (MUI dependency) |
| `vite` / `@vitejs/plugin-react` | Build tooling |

## Libraries Present but Unused

| Library | Rule |
|---|---|
| `@heroicons/react` | Listed in `package.json` but **not used in `src/`**. Do not introduce Heroicons in new code — use `@mui/icons-material` for consistency. Do not remove without explicit instruction. |

## Libraries That Must NOT Be Added Without Approval

- State management: Redux, Zustand, Jotai, MobX, Recoil
- Data fetching: React Query, SWR, Apollo, axios
- UI frameworks: Chakra UI, Ant Design, Tailwind CSS, Bootstrap
- Form/validation: Formik, React Hook Form, Zod, Yup
- CSS alternatives: styled-components (beyond Emotion), Sass/Less (unless already present)
- TypeScript compiler or `@types/*` packages

## Adding Dependencies

- **Do not add new dependencies unless absolutely necessary.**
- Prefer MUI built-ins, native `fetch`, and existing project utilities.
- If a dependency is unavoidable, document the reason and get explicit approval before adding.

---

# 7. Performance Rules

- **Avoid unnecessary re-renders** — use `useMemo` for expensive derived data; avoid creating new object/array literals in render when passed as props.
- **Reuse components and sections** — compose existing sections instead of duplicating markup.
- **Avoid duplicated API calls** — centralize fetch logic in services; cache in stores if needed.
- **Lazy load when appropriate** — `React.lazy` + `Suspense` are not yet used; introduce for large new pages only, following a single established pattern.
- **Keep components modular** — pages orchestrate; sections render focused UI; services handle side effects.
- **Avoid unnecessary state** — prefer derived values over synced state; use `useDebounce` for search/filter inputs.
- **Do not import entire icon packs** — import individual icons from `@mui/icons-material/IconName`.
- **Hide unused sections with `display: "none"`** only when following the existing `Filter.jsx` pattern for section registration — do not use this pattern in new pages without reason.

---

# 8. Error Handling Rules

## Current State

Error handling is minimal by design. The project is UI-first with mock data. Follow these rules when extending:

## API Error Handling

- **`apiClient` throws** on non-OK HTTP status with message: `Request failed with status {status}`.
- Service functions should **catch, transform, and re-throw** or return structured errors — never swallow errors silently.
- Pages should **not call `apiClient` directly** — services handle errors; pages display user-friendly messages.

## Network Errors

- Wrap `apiClient` calls in `try/catch` at the service layer.
- Surface user-friendly messages in the UI via MUI `Alert`, `Snackbar`, or inline error text — not raw error objects.

## Validation Errors

- No validation framework exists. Use inline validation near form state.
- Display errors adjacent to the relevant field using MUI `TextField` `error` and `helperText` props.
- When a validation utility is eventually added, it must live in `utils/` or `services/` — not inline across pages.

## Logging

- **No logging utility exists.** Do not add `console.log` to production code paths.
- If logging is needed during development, remove before merge or gate behind a dev-only flag.
- Do not add third-party logging SDKs without approval.

## User-Friendly Messages

- Use clear, actionable copy: "Saved Successfully" (see `Success.jsx`) as a tone reference.
- Never expose HTTP status codes or stack traces to end users.
- Use `Loading` component from `components/shared/Loading` for async wait states.

---

# 9. Future Development Guidelines

Every future implementation must:

1. **Follow the documented architecture** in this file.
2. **Preserve existing design patterns** — Page + Section composition, view registry, Layout shell, module stores, service layer.
3. **Reuse existing modules** — search before creating.
4. **Maintain consistency** with the current codebase's naming, imports, and MUI `sx` styling.
5. **Avoid introducing technical debt** — no quick bypasses of services, constants, or theme tokens.
6. **Extend route guards** (`ProtectedRoute`, `PublicRoute`) when implementing real auth — do not add per-page redirect logic.
7. **Wire new API integrations through `services/`** — add endpoint constants first, then service methods, then consume from pages.
8. **Keep pages thin** — move logic to hooks or services; keep sections focused on presentation.
9. **Update `ROUTES` and `navigationItems`** together when adding navigable screens.
10. **Document new data shapes** in `src/types/` when introducing new domain models.

---

# 10. Mandatory Rule

Before generating any code in the future:

1. **Read `ARCHITECTURE_RULES.md`.**
2. **Verify the requested feature against the architecture** — identify which pages, sections, services, and constants apply.
3. **Reuse existing implementations whenever possible.**
4. **Do not change architecture unless explicitly instructed.**
5. **If a requirement conflicts with the architecture, explain the conflict first instead of writing code.**

---

## Quick Reference: Existing Reusable Assets

### UI Components (`components/ui/`)
- `Button` — MUI Button wrapper
- `Input` — MUI TextField wrapper
- `Modal` — MUI Dialog wrapper

### Shared Components (`components/shared/`)
- `Layout` — App shell with Topbar, Sidebar, Add Campaign modal
- `Topbar` — Sticky app bar navigation
- `Sidebar` — Side navigation panel
- `Loading` — Centered spinner with label
- `navigationItems` — Shared nav config

### Hooks (`hooks/`)
- `useDebounce(value, delay)` — Debounced value
- `useToggle(initialValue)` — Boolean toggle state
- `useLocalStorage(key, initialValue)` — Persistent state

### Utils (`utils/`)
- `constants.js` — `APP_NAME`, `ROUTES`
- `formatters.js` — `formatDate`, `formatCurrency`
- `helpers.js` — `noop`, `clamp`, `createArray`

### Services (`services/`)
- `api/client.js` — `apiClient`
- `api/endpoints.js` — `endpoints`
- `auth/authService.js` — Token get/set/clear
- `storage/localStorage.js` — `storage.get/set/remove`

### Stores (`stores/`)
- `authStore` — `{ isAuthenticated, token }`
- `userStore` — `{ profile }`

### Types (`types/`)
- `authTypes`, `dashboardTypes`, `sharedTypes` — Field name documentation

### Key Routes (`utils/constants.js` → `ROUTES`)
- `/login`, `/register`, `/dashboard`, `/profile`, `/success`, `/add-new-campaign`, `/calendaru45popover`

### View Registry Aliases (`pages/viewRegistry.js`)
- `LoginView` → `LogIn`
- `RegisterView` → `OnlyIconMenu`
- `DashboardView` → `AllDashboard`
- `ProfileView` → `Filter`

---

*Last updated: 2026-06-30 — generated from full codebase analysis.*
