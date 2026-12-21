# Windows high contrast (forced colors): design

Date: 2026-12-20
Branch: `feat/high-contrast` (from `main`)

## Goal

Keep every state visible when Windows high contrast replaces the app's colors. That mode drops background fills and paints transparent borders and outlines, so anything shown only by a fill disappears and anything "invisible" can appear.

## Found (emulated forced colors, before)

- Switches: on and off identical, no thumb.
- Unsaved-changes dot in the authorities table: invisible.
- Module tabs and tabs: active and inactive looked the same.
- Sidebar: active row accent bar and tint gone; current step badge lost its fill; collapsed-rail progress dots invisible.
- Primary, secondary and destructive buttons looked like plain text.
- Menus: every item outlined.

## Changes

All of them apply only in forced-colors mode.

- Sidebar (`app-sidebar.tsx`): accent bar and current badge use `Highlight`; done badge gets a ring; rail dots use system colors.
- Tabs (`module-tabs.tsx`, `ui/tabs.tsx`): inactive borders painted `Canvas`, active marked with `Highlight`.
- `ui/switch.tsx`: thumb and checked track use system colors.
- `ui/button.tsx`: solid variants get a border. Ghost and link stay borderless on purpose.
- `ui/tooltip.tsx`, `ui/skeleton.tsx`: a border, since both were only a fill.
- `authorities-table.tsx`: unsaved dot uses `CanvasText`.
- `globals.css`: only the highlighted menu item is outlined.

Some classes need `!` because the `dark:` variants have higher specificity.

## Verification

- `tsc --noEmit` clean.
- Headless Edge with `forced-colors: active` emulated, dark and light, on a temporary page (removed) with the real sidebar (expanded and collapsed, with step progress), module tabs (temporarily enabled), tabs, buttons, switches, checkboxes, radios, skeleton, authorities table with an unsaved edit, account menu and a tooltip.
- Normal mode: every changed `.tsx` file is identical to `main` once `forced-colors:` classes and comments are removed.
- **Not tested with Windows high contrast actually turned on**, and not on the signed-in pages.
