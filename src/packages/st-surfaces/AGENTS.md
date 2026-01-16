# AstraProjecta ST Surfaces Guide (`src/packages/st-surfaces`)

## Purpose
- Centralize SillyTavern-owned DOM bridges (drawers/panels) and their Astra-facing UI shells in one place.
- Keep product layers (desktop/mobile) focused on mounting/slotting; do not duplicate UI per product.
- Treat these modules as adapters: they port ST DOM into Astra hosts, add minimal Astra UI scaffolding (tabs/headings), and expose mount helpers.

## Structure (current)
- `ai-settings/` – `DRAWER_MAPPINGS`, `preparePortedDrawers`, `renderAiSettings`, `hydrateAiSettingsTab`, `createCompletionPopupMover`.
- `backgrounds/` – `portBackgroundDrawer`.
- `user-settings/` – `portUserSettingsDrawer`, `renderUserSettings`.
- `character-management/` – `portCharacterManageDrawer`, `portCharacterAdvancedDrawer`, `renderCharacterManagement`.
- `persona/` – `portPersonaManagementDrawer`, `renderPersonaManagement`.

## Usage
- Import surfaces from this folder instead of `packages/features/*` when embedding ST drawers.
- Desktop/mobile layers supply hosts (panel containers, overlays) and buttons; surfaces handle tab UI + porting.
- Bridges expect a `portDrawerInto` implementation (from `ui-kit/dom/utils/drawers.js`) and a valid host element. They should not decide where to render—that’s the product’s responsibility.
- `ai-settings/createCompletionPopupMover` accepts injected hosts/media (popup host, desktop host, mobile root/panels, media query getter) and defaults to `#mainContentWrapper`/`#tabs-ai--root`; pass explicit hosts when mounting outside the desktop right sidebar.

## Migration Rules
- When moving a feature here, first add the new surface, update imports to the new path, then remove the old feature shim.
- Keep legacy exports temporarily only when needed for staged migrations; remove once all imports are updated.
- Avoid product-specific logic in st-surfaces. Mobile/desktop differences belong in product runtime (e.g., whether a surface mounts in a sidebar panel or a Drawer).

## Testing
- Prefer lightweight unit tests for tab creation/shape (if added) and for relocation utilities (e.g., `createCompletionPopupMover`).
- After moving a surface, run `npm run lint` and a quick `npm run build` to catch path/ES syntax issues.

## Notes
- Do not mount React here unless strictly necessary; keep these bridges DOM-focused to match ST drawers.
- Preserve ST class/ID names inside ported content; only wrap with Astra tabs/slots.
