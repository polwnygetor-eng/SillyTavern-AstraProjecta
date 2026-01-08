# Main Area Notes (Desktop)

- `world-info` / `extensions` tabs are drawer-mapped only: `mainAreaSwitch.updateMainForTab` ports SillyTavern `WorldInfo` and `rm_extensions_block` drawers when those nav ids are active. Keep nav ids aligned with `NAVIGATION_SECTIONS.top`.
- Non-chat headings come from `createPrimaryHeadingNode` / `applyPrimaryHeadingToSlot` in `services/primaryHeading.js`; drawer tabs reuse these helpers for divider visibility and readable IDs.
