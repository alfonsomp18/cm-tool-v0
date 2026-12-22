# Resizable sidebar: design

Date: 2026-12-21
Branch: `feat/resizable-sidebar` (from `main`)

## Goal

Let people widen the desktop sidebar (long names, more room) or narrow it (more room for tables), and remember the choice.

## Behaviour

- Drag the sidebar's right edge. 224px to 448px; default 288px (unchanged).
- Double-click the edge, or press Enter on it, to restore the default.
- Keyboard: the edge is a focusable `separator`. Left/Right move 16px, Home/End go to the limits.
- Saved per browser (`localStorage`, `sidebar-width`), like the collapsed state.
- The sidebar never takes more than 40% of the window. A narrow window caps what is shown without overwriting the saved width.
- No handle on the collapsed rail or in the phone drawer. Collapse and expand keeps the chosen width.

## Implementation

`components/sidebar-resizer.tsx` holds the width hook and the handle; `app-sidebar.tsx` applies the width and turns off the width animation while dragging. `react-resizable-panels` (already a dependency) was not used: it sizes panels in percentages and would mean restructuring the workspace layout around the collapsed rail.

## Verification

- `tsc --noEmit` clean.
- Temporary page (removed) with the real sidebar: drag, both limits, double-click, Enter/Home/End/arrows, persistence after reload, collapse/expand, 768px window, no text selection while dragging, no console errors.
- Handle on hover in emulated forced colors and in light theme.
- Not tried: the signed-in pages, touch screens, Firefox, Safari.

## Known limit

Choosing a specific width needs a drag or the keyboard; there is no click-only way (WCAG 2.5.7). Collapse, expand and double-click reset work with clicks.
