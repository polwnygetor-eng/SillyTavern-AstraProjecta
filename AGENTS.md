# AstraProjecta Agent Notes

## Project Overview
- Frontend redesign of the SillyTavern interface that ships as the `AstraProjecta` third-party extension.
- Focuses on modernizing UX/UI while preserving compatibility with the SillyTavern backend (`staging` branch or newer).
- Targets desktop (1280×720 to 1920×1080) and mobile (<600px width) form factors; tablet layout is not yet optimized.

## Build and Test Commands
- Install dependencies: `npm install`
- Start development server (webpack dev server): `npm run dev`
- Dev server now serves from memory and no longer writes to `dist/`; for file-based testing inside SillyTavern use `npm run dev:watch` (writes a dev-mode bundle to `dist/` without dev-server clients).
- Production build: `npm run build`
- Clean + production build: `npm run build:clean` (clears `dist/` first)
- Dist safety check: `npm run check:dist` (also runs automatically after `npm run build`; fails if a webpack-dev-server client slipped into `dist/index.js`)
- Lint source files (ESLint via react-app config): `npm run lint`
- Run unit tests (Vitest): `npm test`

## Code Style Guidelines
- JavaScript/JSX, React 18, and Tailwind CSS are the main stack; prefer functional components and hooks.
- Follow the `eslint-config-react-app` ruleset (see `.eslintrc` in `package.json`).
- Keep components small and focused; colocate related UI logic within the relevant `src/app/*` or `src/packages/*` feature folders.
- Favor handcrafted CSS for layout and styling; lean on Tailwind utility classes only where required by `src/components/ui`.
- Reference the design tokens in `src/styles/theme.css` (and related theme files) instead of hard-coding colors, spacing, or typography values; introduce new tokens when necessary.
- Add concise comments only where intent is non-obvious (complex logic, side-effects, integrative behavior).
- UI-facing text (labels, descriptions, help copy) should be written in clear, neutral English.

## Testing Instructions
- Unit/integration tests use Vitest (`vitest.config.js`). Run `npm test` for a one-off pass or `npx vitest --watch` for iterative development.
- Prefer testing UI logic through component-level tests (e.g., React Testing Library) and pure functions with isolated unit tests.
- When introducing new stateful behavior, provide coverage for both happy-path and regression-prone edge cases.
- Validate builds locally before packaging for SillyTavern—ensure `dist/` contains the expected assets after `npm run build`.

## Security Considerations
- Do not commit SillyTavern server credentials, API keys, or personal access tokens. Use environment variables or user-local configuration instead.
- Treat data flowing from SillyTavern (characters, lore, chats) as untrusted input; sanitize any dynamic HTML and avoid `dangerouslySetInnerHTML` unless strictly necessary.
- Keep dependencies updated; review third-party updates (icons, UI kits) for license compatibility and security advisories.
- Follow SillyTavern extension sandboxing expectations—avoid privileged browser APIs and respect user privacy settings.

## Project Conventions
- **File naming:** feature modules use lowerCamelCase filenames for JS (e.g., `rightSidebarView.js`) and kebab-case for CSS (`chat-manager.css`). React/TSX under `src/components/ui` follow PascalCase component exports.
- **Module pattern:** non-React UI pieces expose factory helpers like `createRightSidebarView` that return DOM nodes plus lifecycle hooks. Extend these factories instead of rewriting to classes.
- **Import style:** prefer `@/` alias for root-scoped shared utilities and relative paths within the same feature folder. Keep extension paths shallow to avoid brittle `../../..` chains.
- **Styling system:** core styling lives in `src/styles` and feature-local `.css` files that lean on custom properties, nested selectors, and BEM-ish modifiers (`block__element--variant`). Tailwind utilities are reserved for the `src/components/ui` library.
- **Design tokens:** prefer the CSS custom properties defined in `src/styles/theme.css` (and its imports) to keep color, typography, and spacing consistent. Extend the token set before introducing literal values.
- **Iconography:** pull inline icons from `lucide-react` (already installed) whenever possible so the UI stays visually consistent; only reach for other icon sets if lucide lacks the needed glyph.
- **State & events:** global/shared state should compose the stores under `src/packages/core` or feature-owned stores (e.g., navigation’s `sidebarNavStore`) instead of scattering ad-hoc state in views. UI components typically receive an event source or controller object; reuse those channels instead of introducing new globals.

## Restructure Blueprint (Desktop + Mobile)
- Build pipeline stays the same: keep webpack/Tailwind/manifest as-is. `src/index.js` remains the manifest entry and should just bootstrap into the new product assemblies.
- Product assemblies live under `src/app`: `src/app/desktop/` (router/layout/slots, desktop entry) and `src/app/mobile/` (router/layout/slots, mobile entry) with shared route schema/helpers in `src/app/shared/`.
- Core/shared stack lives under `src/packages/core/` (bootstrap glue, SillyTavern context helpers, global stores, design tokens) and `src/packages/ui-kit/` (DOM factories, styling bridges).
- Features stay plug-in style under `src/packages/features/`: `chat/`, `navigation/`, `chat-management/`, `ai-settings/` (drawer porting + snapshots), `persona/`, `user-settings/`, `home/` (home view/identity). Add more feature folders instead of nesting ad-hoc code in app assemblies.
- UI boundaries: keep `src/components/ui/` as pure shadcn/vaul. Put Astra-specific React wrappers in `src/components/ui/astra/` (e.g., ResponsiveDialog, z-index dropdown/select). DOM-only factories belong in `src/packages/ui-kit/dom/`.
- Slot + router rules: each product (desktop/mobile) owns its router and slot mapping; features register via exposed slots/APIs, not by poking into sibling DOM. Follow the shared route schema so desktop/mobile stay compatible.
- Migration notes: update `jsconfig/tsconfig` + webpack aliases for the new folders; preserve SillyTavern-owned IDs/classes queried by jQuery; avoid rendering React into ST-managed nodes.

```
src/
├─ app/
│  ├─ desktop/          # desktop entry, router, layout/slot mapping
│  ├─ mobile/           # mobile entry, router, layout/slot mapping
│  └─ shared/           # route schema, shared bootstrap helpers
├─ packages/
│  ├─ core/             # bootstrap glue, ST context helpers, global stores, design tokens
│  ├─ ui-kit/
│  │  ├─ dom/           # DOM factories
│  │  └─ ...            # styling bridges, shared UI helpers
│  └─ features/
│     ├─ navigation/    # nav rail items, route schema helpers
│     ├─ chat/
│     ├─ chat-session/    # chat conversation UI (message feed, send form, message actions)
│     ├─ chat-management/ # chat list, quick switch, notifications
│     ├─ ai-settings/   # AI settings drawers, porting, snapshots
│     ├─ persona/       # persona management UI + adapters/watchers
│     ├─ user-settings/
│     └─ home/          # home view/identity
└─ components/
   └─ ui/
      ├─ ...            # pure shadcn/vaul
      └─ astra/         # Astra React wrappers (e.g., ResponsiveDialog, dropdown/select with z-index fixes)
```

### Feature naming notes
- Prefer functional names (navigation, chat-session, chat-management, ai-settings, persona, home, user-settings) over positional ones (sidebar/right-sidebar). Avoid mixing multiple concerns inside an app assembly; features should expose mount/register APIs that products call via slots.
- Persona is treated as a feature: includes nav item + footer persona button, legacy persona management/edit tabs, and the avatar watcher. Bridge SillyTavern persona data through a small adapter (e.g., current persona id/name/avatar, watcher registration) to isolate ST globals. UI pieces (buttons, tabs, avatars) should live in `components/ui/astra/` (React) or `packages/ui-kit/dom/` (DOM factories), assembled by the persona feature.
- Home identity (e.g., mobile entity identity bar) is separate from persona; keep it under `features/home/`.

### Migration mapping (current → target)
- Navigation → `packages/features/navigation/`: nav rail/layout now live in the feature (`navConfig`, `sidebarNavStore`, `mobileNavRail`, `sidebarNavRail`); legacy `src/astra/app-shell/main/navigation/*` folder is removed.
- Chat session (core chat UI, send form, message actions) → `packages/features/chat-session/`: send form + message actions live under `src/packages/features/chat-session/*`; legacy `src/astra/app-shell/main/chat/send-form` and messageActions removed.
- Chat management → `packages/features/chat-management/`: legacy path was `src/astra/app-shell/sidebar/panels/chat/**/*` (categories/current/notifications/quick switch/shared controllers).
- AI settings (right sidebar drawers, snapshots) → `packages/features/ai-settings/`: `src/astra/app-shell/main/right-sidebar/**/*`, `src/astra/app-shell/main/right-sidebar/panels/aiSettings.js`, drawer porting helpers.
- Persona → `packages/features/persona/`: `src/astra/app-shell/sidebar/modules/legacy/personaManagement.js` (now `packages/features/persona/index.js`), persona wiring in `src/app/desktop/sidebar/shell/index.js`, nav item in `src/packages/features/navigation/navConfig.js`, avatar watcher `src/packages/features/persona/avatarWatcher.js` (shim was `src/astra/utils/personaAvatar.js`), avatar helpers `src/packages/core/adapters/avatarSources.js`, mobile hook in `src/packages/features/navigation/mobileNavRail.js`, avatar source util in `src/astra/app-shell/main/right-sidebar/panels/portrait/utils/avatarSource.js`. Treat ST persona access as an adapter layer inside the feature.
- Home → `packages/features/home/`: legacy `src/astra/app-shell/main/main-area/views/home/**/*` removed; home lives under `src/packages/features/home/main/*` with mobile identity at `src/packages/features/home/mobileHomeIdentity.js`.
- User settings → `packages/features/user-settings/`: legacy module was `src/astra/app-shell/sidebar/modules/legacy/userSettings.js`, handling now in `app/desktop/sidebar/shell`, nav item in `navConfig.js`.
- UI wrappers → `components/ui/astra/`: Astra React wrappers (dropdown/select/ResponsiveDialog); move DOM factories to `packages/ui-kit/dom/` if needed.
- Legacy app shells → `app/desktop` / `app/mobile`: `src/astra/app-shell/**/*` (desktop shell) has been replaced; `src/app/mobile/**/*` now owns the mobile shell (legacy `src/astra/mobile` removed).

### Audit + execution notes
- Navigation: use `@/packages/features/navigation/...` directly; legacy folder `src/astra/app-shell/main/navigation` is gone.
- Before moving files, list dependencies with `rg` and update aliases in `jsconfig/tsconfig` + webpack after directories exist.
- UI shims removed: use `@/components/ui/astra/` for dropdown/select/ResponsiveDialog.
- Persona watcher shim removed; import directly from `@/packages/features/persona/avatarWatcher.js` (or `@/packages/core/adapters/personaAvatar.js`).
- Keep SillyTavern DOM boundaries intact: do not rename ST-owned IDs/classes used by jQuery; React mounts only in Astra-owned containers.
- Move in batches by feature (navigation → chat-management → ai-settings → persona → user-settings → home). After each batch, fix imports, run `npm run lint` and a quick `npm run build` if time allows.
- Maintain manifest entry: `src/index.js` should delegate to the new app entries without changing `dist` targets.

## Runtime Bootstrap & Entry Points
- `src/index.js` is the bundle entry SillyTavern loads from `manifest.json`; it imports global styles (`src/styles/globals.css`, `src/styles/astra.css`) then invokes the desktop product entry (`createDesktopRuntime()` from `src/app/desktop/runtime.js`, which forwards to the shared runtime initializer) once the DOM is ready.
- Bootstrap runtime implementation lives at `src/packages/core/runtime/bootstrapRuntime.js`; bootstrap shims were removed—import from the package path directly.
- The bootstrap returns the assembled runtime object; check the return value and log through `[AstraProjecta]` if initialization fails (matches existing guard).
- DOMContentLoaded handling mirrors SillyTavern’s extension loader. If you add async setup work, keep the bootstrap idempotent—multiple calls should no-op after the runtime is live.
- Any new lifecycle touch points should hang off `initializeAstraRuntime()` rather than adding listeners in `src/index.js` so we maintain a single boot coordinator.
- Workspace selection is coordinated through `workspaceBridge.setMode` (wired from `createShell()` to `assembleLayout()`); calling it switches the `primaryBarRight` registration, restores the right sidebar snapshot for the active workspace (`chat`, `world-info`, `extensions`), and updates layout-only affordances such as `bg1`.
- `primaryBarLeft` renders `[sidebarToggleButton] + [primaryTitleDivider] + [characterSection] + [primaryTitleSlot]`. The divider is a dedicated `div` (`#primaryTitleDivider.astra-primary-divider`) so do not reintroduce pseudo-element separators.
- Non-chat headings must come from `createPrimaryHeadingNode()` (`src/app/desktop/main/main-area/services/primaryHeading.js`) and mount via `applyPrimaryHeadingToSlot()`. These helpers assign readable IDs per nav (e.g., `sillyTavernPrimaryHeading`, `worldsLorebooksPrimaryHeading`) and toggle the divider visibility; avoid using the legacy `.sts-heading` classes.

## UI Component Library (`src/components/ui`)
- Houses the shadcn/vaul React primitives (`select.tsx`, `drawer.tsx`) plus shared Tailwind helpers (`src/lib/utils.ts`).
- These components only mount inside Astra-owned containers; never target SillyTavern-managed DOM. Compose them via React portals or isolated roots as needed.
- Tailwind utility usage is limited to this folder. Extend via `components.json` and run the shadcn generator when adding new primitives; keep custom styling in the co-located `.tsx` file or in `src/styles/globals.css` if tokens are required.
- Shared wrappers attach `data-astra-component` markers and `.astra-*` classes (e.g., `.astra-dialog`, `.astra-drawer`) so our CSS overrides stay scoped—mirror that pattern when creating new primitives.
- Consult `src/components/ui/AGENTS.md` for detailed wrapper rules, naming, and override guidance specific to this directory.
- Utility `cn()` merges class names with Tailwind awareness—lean on it instead of ad-hoc string concatenation.

## Styling Layers & CSS Pipeline
- `src/styles/astra.css` is the Astra stylesheet entry. It imports feature-level CSS slices (theme, right sidebar bundles, sidebar shells, etc.). Add new layout or feature styles by creating targeted files under the relevant app/feature folder and importing them here.
- `src/components/ui/astra/shadcn-overrides.css` centralizes Astra-specific overrides for shadcn/vaul components; the selectors assume the `.astra-*` classes/data attributes injected by the wrappers.
- `src/styles/globals.css` configures Tailwind base layers and shared CSS variables consumed by the shadcn components. Tokens here complement (not replace) the Astra design tokens—mirror values when bridging the two systems.
- Keep project-wide tokens in `src/styles/theme.css`; if you introduce new color or spacing values for React components, define matching CSS custom properties and use them via Tailwind’s `theme.extend` when practical.
- Avoid global resets beyond what already exists; scope overrides beneath Astra containers to prevent SillyTavern regressions.

## ST Surfaces (bridges for ST-owned drawers)
- Location: `src/packages/st-surfaces/` (see `src/packages/st-surfaces/AGENTS.md` for details). Use this for adapters that port SillyTavern DOM (drawers/panels) into Astra-owned hosts; keep them UI-agnostic so desktop/mobile can mount them differently.
- Backgrounds: `backgrounds/portedDrawer.js` exports `portBackgroundDrawer({ portDrawerInto, host, fallbackHost })`.
- AI Settings: `ai-settings/` holds drawer mapping + popup relocator + UI render (`aiSettingsPanel.js`). Exports `DRAWER_MAPPINGS`, `preparePortedDrawers`, `hydrateAiSettingsTab`, `renderAiSettings`; legacy path `packages/features/ai-settings/panel/aiSettingsPanel.js` is a shim.
- User settings: `user-settings/` exports `portUserSettingsDrawer` and `renderUserSettings`.
- Character management: `character-management/` exports `portCharacterManageDrawer`, `portCharacterAdvancedDrawer`, `renderCharacterManagement`.
- Persona management: `persona/` exports `portPersonaManagementDrawer`, `renderPersonaManagement`.

## Sidebar Panels Topology
- Sidebar panels register through `src/app/desktop/sidebar/panels/index.js`, which exports renderers for AI settings, persona/character management, user settings, and chat management.
- Desktop nav sections live in `src/packages/features/navigation/navConfig.js`. The top rail renders the SillyTavern brain button (`id: 'home'`) before `chat`, `world-info`, and `extensions`; adjust colors via `src/app/desktop/sidebar/styles/navRail.css`.
- Chat management slices live under `src/packages/features/chat-management/` (categories, current chats, notifications, quick switch, shared utilities). Follow this layout when adding new chat tools to keep controllers, stores, and UI separated.
- Shared panel helpers (e.g., `createChatListController`, `bindEntityAvatar`) live in `src/packages/features/chat-management/shared/`. Reuse these before creating new state holders.
- When adding a new panel, provide a renderer that accepts the shell-provided container and respects the persistence hooks defined in `sidebarState`.

## Right Sidebar & AI Settings Drawers
- `src/packages/features/ai-settings/right-sidebar/runtime/createRightSidebarRuntime.js` composes the right sidebar, registers lore/portrait/chat info buttons, ports SillyTavern drawers, and exposes persistence handlers.
- Drawer migration uses `preparePortedDrawers()` and `portDrawerInto()`; update the `DRAWER_MAPPINGS` array when SillyTavern adds new blocks that belong in the AI settings tab.
- `renderAiSettings()` in `src/packages/features/ai-settings/panel/aiSettingsPanel.js` receives the ported drawers, creates secondary tabs, and repositions the `#completion_prompt_manager_popup` between desktop and mobile layouts. When adjusting drawer behavior, keep the MutationObserver and media query flow intact so late-mounting DOM from SillyTavern remains supported.
- Right sidebar controllers expose APIs (`controllers.lore`, `registers.hydrateAiSettingsTab`) for other modules. Wire new behavior through these registries rather than reaching into DOM nodes directly.
- The right sidebar controller exposes `getStateSnapshot()` / `applySnapshot()`. `assembleLayout()` persists a snapshot per workspace before switching modes so buttons/panels remain independent across Chat, Worlds/Lorebooks, and Extensions.

## Mobile Runtime Notes
- Mobile-specific orchestration lives under `src/app/mobile/` (runtime, state, UI, utils). `createMobileRuntime()` handles layout switching and overlays; state utilities manage classes such as `MOBILE_LAYOUT_CLASS` that desktop logic checks before toggling sidebars.
- `mobile/utils/device.js` exports `getMobileMediaQuery()` and `isMobile()`; use these helpers instead of recreating matchMedia logic so the sidebar/AI settings relocation stays consistent.
- Any feature that changes visibility based on layout should consult the mobile state helpers (`showMobileMainArea`, `hideMobileMainArea`, etc.) to avoid desynchronizing the mobile shell.
- Mobile nav rail is now independent: `createMobileNavRail()` (`src/packages/features/navigation/mobileNavRail.js`) renders into `#mobileSidebarNavRail` while the mobile shell is mounted. `createMobileShellRuntime()` temporarily detaches the desktop `#sidebarNavRail`, mounts the mobile rail, and restores the desktop version when returning to wide layouts. The mobile rail mirrors `sidebarNavStore` snapshots and always injects the `chat` button into the middle section immediately after `ai-settings` / `user-settings` so the primary actions stay centered. On mobile, selecting the `chat` nav item only updates the active tab; workspace tabs such as `world-info` / `extensions` are the ones that reveal the main content area, while the chat pane is opened via chat list interactions.
- Desktop nav rail uses `createSidebarNavRail()` (`src/packages/features/navigation/sidebarNavRail.js`); the sidebar shell passes the quick-switch host and chat avatar binding into it while `sidebarNavStore` remains the source of sections/active-tab state.

## AI Agent Guidelines
- **Follow existing patterns:** before building new UI or data flows, inspect sibling modules in `src/app/desktop/*`, `src/app/mobile/*`, and `src/packages/features/*` and keep naming, structure, and DOM IDs consistent.
- **Consult documentation:** skim `README.md`, this `AGENTS.md`, and any feature-level comments before large changes. When integrating with SillyTavern, check upstream extension docs to avoid breaking assumptions.
- **Linting & formatting:** after every code change run `eslint --fix --quiet`. Resolve any remaining lint errors manually before considering the task complete.
- **Testing cadence:** execute `npm test` (or focused Vitest suites) when modifying state management, utilities, or DOM behavior. Add coverage for new edge cases instead of relying solely on manual verification.
- **Update documentation:** whenever you add reusable components, adjust architecture, or learn project-specific quirks, update `AGENTS.md` or related docs to keep future agents in sync.
- **Logging discipline:** restrict logging to actionable `console.error` / `console.warn` calls prefixed with `[AstraProjecta]`. Remove or downgrade any `console.log` debug output before submitting changes.
- **Communicate assumptions:** flag uncertainties or risky refactors in your summary so Rivelle can confirm intent before merging.
- **Language quality:** write code, comments, and documentation in clear, concise English to keep communication consistent.

## Nested Documentation
- `src/packages/features/home/AGENTS.md` covers the SillyTavern home view shell, character-card browser wiring, and layout/styling rules for `astraMainHomeView`.
- Keep the two documents in sync—when you teach future agents a new pattern in the runtime guide, add a pointer or short summary here so contributors know where to look.

## SillyTavern Overview (For Astra Devs)
- Core stack: vanilla JavaScript modules with heavy jQuery usage across UI (e.g., select2, toastr, jQuery plugins).
- Extension loader: SillyTavern dynamically injects each extension’s CSS/JS via `manifest.json`.
  - CSS is added as a `<link>` tag; JS is loaded as `type="module"` scripts.
  - Paths are relative to the extension folder under `public/scripts/extensions`.
- Global context: `globalThis.SillyTavern.getContext()` returns ST services, settings, and the event bus.
- Event bus: `eventSource` and `event_types` power lifecycle and UI hooks. Prefer events over DOM polling.

Quick recipe:

```js
const ctx = globalThis.SillyTavern?.getContext?.();
if (ctx) {
  const { eventSource, event_types } = ctx;
  eventSource.on(event_types.APP_READY, () => {
    // Bootstrap Astra here
  });
}
```

## React × jQuery Coexistence
SillyTavern owns and mutates large portions of the DOM via jQuery. To avoid conflicts:

- Do
  - Mount React only into Astra-owned containers (e.g., `#astra-projecta-react-root`) or elements you create.
  - Keep SillyTavern-owned nodes as source of truth; update via ST services/events, not React renders.
  - When integrating legacy drawers/panels, use Astra helpers to move/lock them instead of ad‑hoc re-parenting.
  - Scope all styles under Astra containers or dedicated body classes; rely on design tokens from `src/styles/theme.css`.
  - Prefer `console.error`/`console.warn` with the `[AstraProjecta]` prefix for actionable logs only.

- Don’t
  - Don’t render React into ST-managed nodes (chat list, legacy drawers, toolbars). jQuery will clash.
  - Don’t rename/remove ST IDs/classes that its scripts query with jQuery selectors.
  - Don’t introduce global CSS resets. Avoid `dangerouslySetInnerHTML` unless strictly necessary (sanitize first).

## Extension Lifecycle & Events
- Initialization
  - Wait for `APP_READY` to bootstrap Astra’s runtime (context and DOM anchors are stable).
  - Use `EXTENSIONS_FIRST_LOAD`/`SETTINGS_LOADED` to hydrate settings/state that depend on other extensions.
- Reactive hooks to consider
  - `CHAT_CHANGED`, `MESSAGE_*`, `GROUP_UPDATED` for content and header refreshes.
  - `SETTINGS_UPDATED`, `EXTENSION_SETTINGS_LOADED` for UI/state persistence.
- Cleanup
  - If you attach ad‑hoc listeners or observers, remove them on teardown (EventEmitter supports `removeListener`).

Sample wiring:

```js
const { eventSource, event_types } = SillyTavern.getContext();
eventSource.on(event_types.APP_READY, initializeAstraRuntime);
eventSource.on(event_types.CHAT_CHANGED, () => updateCharacterDisplay());
```

### SillyTavern event quick reference

_Source of truth: `public/scripts/events.js` in the SillyTavern repo. Re-check the upstream file whenever SillyTavern updates; this table only highlights the events we hook most often._

- **Boot & settings:** `APP_READY`, `EXTENSIONS_FIRST_LOAD`, `SETTINGS_LOADED(_BEFORE|_AFTER)`, `SETTINGS_UPDATED`, `EXTENSION_SETTINGS_LOADED`, `MOVABLE_PANELS_RESET`, `IMPERSONATE_READY`.
- **Chat session & messages:** `CHAT_CHANGED`, `CHAT_CREATED`, `CHAT_DELETED`, `GROUP_CHAT_CREATED`, `GROUP_CHAT_DELETED`, `MESSAGE_SENT`, `MESSAGE_RECEIVED`, `MESSAGE_SWIPED`, `MESSAGE_UPDATED`, `MESSAGE_FILE_EMBEDDED`, `MESSAGE_EDITED`, `MESSAGE_DELETED`, `MESSAGE_SWIPE_DELETED`, `MESSAGE_REASONING_EDITED`, `MESSAGE_REASONING_DELETED`, `MORE_MESSAGES_LOADED`, `USER_MESSAGE_RENDERED`, `CHARACTER_MESSAGE_RENDERED`, `CHARACTER_FIRST_MESSAGE_SELECTED`.
- **Generation pipeline:** `GENERATION_AFTER_COMMANDS`, `GENERATION_STARTED`, `GENERATION_STOPPED`, `GENERATION_ENDED`, `GENERATE_BEFORE_COMBINE_PROMPTS`, `GENERATE_AFTER_COMBINE_PROMPTS`, `GENERATE_AFTER_DATA`, `STREAM_TOKEN_RECEIVED` (and the deprecated `SMOOTH_STREAM_TOKEN_RECEIVED` alias), `STREAM_REASONING_DONE`, `SD_PROMPT_PROCESSING`.
- **Characters, groups, world info:** `GROUP_UPDATED`, `GROUP_MEMBER_DRAFTED`, `GROUP_WRAPPER_STARTED`, `GROUP_WRAPPER_FINISHED`, `CHARACTER_EDITOR_OPENED`, `CHARACTER_EDITED`, `CHARACTER_PAGE_LOADED`, `CHARACTER_DELETED`, `CHARACTER_DUPLICATED`, `CHARACTER_RENAMED`, `CHARACTER_RENAMED_IN_PAST_CHAT`, `CHARACTER_GROUP_OVERLAY_STATE_CHANGE_(BEFORE|AFTER)`, `OPEN_CHARACTER_LIBRARY`, `WORLDINFO_SETTINGS_UPDATED`, `WORLDINFO_UPDATED`, `WORLDINFO_FORCE_ACTIVATE`, `WORLDINFO_ENTRIES_LOADED`, `WORLD_INFO_ACTIVATED`.
- **Model / preset / API changes:** `CHATCOMPLETION_SOURCE_CHANGED`, `CHATCOMPLETION_MODEL_CHANGED`, `TEXT_COMPLETION_SETTINGS_READY`, `CHAT_COMPLETION_SETTINGS_READY`, `CHAT_COMPLETION_PROMPT_READY`, `MAIN_API_CHANGED`, `OAI_PRESET_CHANGED_(BEFORE|AFTER)`, `OAI_PRESET_IMPORT_READY`, `OAI_PRESET_EXPORT_READY`, `PRESET_CHANGED`, `PRESET_DELETED`, `PRESET_RENAMED`, `PRESET_RENAMED_BEFORE`, `CHARACTER_MANAGEMENT_DROPDOWN`.
- **Attachments, tools, secrets & misc:** `FILE_ATTACHMENT_DELETED`, `MEDIA_ATTACHMENT_DELETED`, `IMAGE_SWIPED`, `TOOL_CALLS_PERFORMED`, `TOOL_CALLS_RENDERED`, `SECRET_WRITTEN`, `SECRET_EDITED`, `SECRET_ROTATED`, `SECRET_DELETED`, `FORCE_SET_BACKGROUND`, `ONLINE_STATUS_CHANGED`, `EXTRAS_CONNECTED`, `CONNECTION_PROFILE_(LOADED|CREATED|UPDATED|DELETED)`.

Refer back to `Writing-Extensions.md` for more examples that show how `eventSource` listeners interact with `SillyTavern.getContext()` and avoid re-importing SillyTavern modules directly.

## Manifest & Assets
- `manifest.json` controls how SillyTavern loads this extension:
  - `js`: path to the built ESM bundle (e.g., `dist/index.js`).
  - `css`: stylesheet for Astra (e.g., `dist/style.css`).
  - `loading_order`: relative load priority among extensions.
  - Optional: `requires`, `optional`, `dependencies`, `minimum_client_version`, `i18n` mappings.
- Keep output files under `dist/` and ensure paths remain stable; SillyTavern resolves them relative to the extension directory.
- Favor a conservative `loading_order` to avoid races with extensions that move shared UI.

## CSS Isolation & Tokens
- Scope Astra styles under stable containers or body classes used by the runtime (e.g., `#astra-projecta-react-root`, `body.astra-mobile-layout`).
- Use design tokens from `src/styles/theme.css` (spacing, typography, colors, surfaces). Extend tokens rather than hard-coding values.
- Avoid leaking styles into SillyTavern components; don’t override ST selectors unless intentionally integrating a specific widget.

## Interop Patterns
- Primary integration point: `SillyTavern.getContext()`.
  - Read settings and invoke services through the context rather than duplicating logic.
  - Communicate via `eventSource` and `event_types` to follow ST lifecycle.
- DOM integration
  - Use Astra utilities for moving/locking legacy drawers instead of direct jQuery/React mutations.
  - Treat ST DOM as mutable by jQuery; prefer event-driven updates over querying class names periodically.
- Shared libraries (`SillyTavern.libs`) expose lodash, localforage, Fuse, DOMPurify, Handlebars, moment, showdown, etc.—import from there instead of bundling duplicates. Add a `global.d.ts` shim (see `Writing-Extensions.md`) if you want IDE intellisense for the `SillyTavern` global in TypeScript-aware tooling.

## State persistence & SillyTavern data surfaces
- **Extension-scoped settings:** keep a namespace inside `SillyTavern.getContext().extensionSettings` (e.g., `extensionSettings.astra_projecta`) and use `saveSettingsDebounced()` after mutations. Rehydrate defaults defensively so new keys exist when users upgrade.
- **Chat metadata:** store chat-specific data in `chatMetadata`; never hold a long-lived reference (the object swaps on `CHAT_CHANGED`). Call `saveMetadata()` to persist and listen for `CHAT_CHANGED` to refresh caches.
- **Character cards:** use `writeExtensionField(characterId, key, value)` to persist Astra-specific data on Character Card v2 exports. Remember `characterId` is an array index that is `undefined` in group chats—guard before writing.
- **Preset extension fields:** obtain the preset manager via `getPresetManager()` and call `writePresetExtensionField`/`readPresetExtensionField` for API-specific overrides. Handle `PRESET_CHANGED`/`MAIN_API_CHANGED` to keep UI in sync.

## Localization, commands, and macros
- Localization strings can be injected at runtime with `addLocaleData(locale, map)` or via the manifest `i18n` block pointing to JSON files. Keys cannot override SillyTavern defaults, so keep Astra keys distinct.
- Register slash commands through `SlashCommandParser.addCommandObject(SlashCommand.fromProps(...))` instead of the legacy `registerSlashCommand`. Provide metadata (`returns`, argument definitions, help markup) so autocomplete and `/help` stay accurate.
- Use `registerMacro(name, valueOrFn)` / `unregisterMacro(name)` to expose lightweight macro substitutions (character cards, prompts, STscript, etc.). Macro callbacks must be synchronous; avoid registering large numbers to keep regex passes fast.

## Prompt interceptors & Extras API
- To mutate or block generations, declare `generate_interceptor` in `manifest.json` and expose a matching `globalThis.myInterceptor = async (...) => { ... }`. Interceptors run in ascending `loading_order` and should await asynchronous work before returning.
- You can emit SillyTavern events yourself via `eventSource.emit('customEvent', payload)` if Astra needs to fan out state to other extensions—prefer this to ad-hoc globals so listeners can opt in.
- The Extras API helper `doExtrasFetch()` (fed by `getApiUrl()`) still works but the Extras stack is deprecated—call it only when bridging legacy tools and wrap requests in feature flags so Astra works without Extras connectivity.

## Troubleshooting
- React rendered into ST-owned nodes → flicker, duplicate handlers, or lost state. Fix: mount only in Astra containers.
- Global CSS bleeding into ST widgets → broken layouts. Fix: scope under Astra containers; rely on tokens.
- Race with other extensions → elements missing on mount. Fix: defer work to `APP_READY` and check after `EXTENSIONS_FIRST_LOAD`.
