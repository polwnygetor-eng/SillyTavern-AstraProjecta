# Send Form (Chat)

## Purpose & Scope
- Shapes the chat send form surface (toolbar buttons, connection profiles, context usage, and the collapsible “More” area).
- Works alongside SillyTavern’s native send form DOM; avoid replacing or reordering ST-owned controls.

## Directory Map
- `sendFormActions.js` – wraps native send form buttons (`options_button`, `extensionsMenuButton`, etc.) with Astra styling; tracks visibility/expanded state.
- `sendFormConnectionProfiles.js` / `ConnectionProfileSwitcher.jsx` – connection profile selector rendered into the send form panel slot.
- `sendFormContextUsage.js` – context budget ring/popover; dispatches `CHAT_CONTEXT_USAGE_UPDATED_EVENT`.
- `more-panel/` – owns the “More” toggle + collapsible area (`initializeSendFormMorePanel`, CSS, index export).
  - `sendFormMorePanel.js` – controller/hydrator; wires anchors, state, and React tabs.
  - `anchors.js` – ensures the More button/section anchors exist and stay in the right order; exposes height measurement helpers.
  - `sendFormMoreTabs.jsx` / `morePanelView.js` – React tabs renderer (mobile swipes, tab hosts).
  - `hooks.js` – shared mobile layout + swipe detection hooks.
  - `contentSizeWatcher.js` / `quickRepliesBridge.js` – helpers for measuring content and relocating the Quick Replies bar.
- `sendFormToolbar.css` – layout + button styling; imports via `styles/astra.css`.
- `index.js` – exports all send form initializers and panel helpers.

## Integration Notes
- `ensureSendFormPanel(document)` creates slots above `#send_form`; reuse these slots when adding toolbar-adjacent UI. Do not move ST-owned nodes like `#send_form`, `#leftSendForm`, or `#rightSendForm`.
- `initializeSendFormActions` watches native buttons by ID and injects React-styled controls; when adding new actions, supply real DOM elements (not CSS reordering) to preserve native click handlers.
- The “More” toggle is inserted after `#extensionsMenuButton` inside `#leftSendForm` (`id: astraSendFormMore`). It updates `data-astra-expanded`/`aria-expanded` for `trackExpanded` and animates the paired section using `max-height`.
- Collapsible section DOM: `#astraSendFormMoreSection.astra-send-form-more` lives inside `#send_form`, immediately before `#nonQRFormItems` when present (otherwise before the first child). Contents are Astra-owned. Expand/collapse via state on the toggle button instead of inline styles on non-owned nodes.
- Mobile layout toggle lives under `src/app/mobile/ui/sendFormLayout.js`. It listens for textarea focus/pointer events in `body.astra-mobile-layout` and toggles `body.astra-layout-input`. Compact mode clamps the textarea to one line (hidden overflow/ellipsis); input mode restores multiline scrolling. The chevron toggle (`#leftSendFormToggle`) is a sibling of `#leftSendForm` (never inserted inside it).
- Compact clamp detail: `#send_textarea` uses `box-sizing: border-box` with a fixed max-height derived from one line + padding, so no extra line peeks through before switching to input layout.
- More panel interop: entering input layout forcibly collapses `#astraSendFormMoreSection` via the existing toggle and restores the previous expanded state when leaving.
- More panel tabs: `astra-send-form-more__tabs` renders “General” + “Quick Replies”. General contains `#astraSendFormMoreGeneralHost` (`astra-send-form-more__general-host`) which is wired to a `ResizeObserver`/MutationObserver so added nodes (e.g., mobile nav buttons relocated from `mobileChatHeader`) auto-update the panel height. Prefer appending new general content into this host to keep measurements reliable. Quick Replies uses `astra-send-form-more__qr-host` as the move target for `#qr--bar`.
- General tab styling: `.astra-send-form-more__general-host .mobile-chat-header__action` is sized for touch (40×40px, rounded corners, icon at 20px) and keeps the lore badge positioning; `.mobile-chat-header__actions-nav` wraps with flex + 10px gap. Reuse these classes when moving header actions into the General tab for consistent spacing.

## Do / Don’t
- Do prefer MutationObservers (already wired) to keep inserts stable across layout moves (desktop/mobile). Keep init idempotent.
- Do use design tokens from `src/styles/theme.css`; avoid hard-coded colors/sizing.
- Don’t use jQuery for send form UI. Don’t reorder native send form buttons with CSS (e.g., `#nonQRFormItems`); insert new nodes explicitly instead.
- Don’t mount React into SillyTavern-managed nodes; mount inside Astra-created elements or the send form panel slots.
