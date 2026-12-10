# Remove the placeholder menu strip: design

Date: 2026-12-09
Branch: `feat/remove-placeholder-menu` (from `main`)

## Goal

Remove a row of controls that does nothing. File / Pipeline / Tools / Help sat above the top bar on every workspace page, and each menu only said "{name} menu coming soon" or "Select a project to use the {name} menu".

## Changes

- `app/(workspace)/layout.tsx` no longer renders it; `components/menu-bar.tsx` is deleted.
- `components/skip-link.tsx`: comment updated.
- `components/ui/menubar.tsx` (the shared primitive) stays.

## Bringing it back

When there are real menu actions, restore `components/menu-bar.tsx` from git history (it was already built as an accessible Radix menubar in the navigation accessibility work) and render it above `AppHeader` again.

## Verification

- `tsc --noEmit` clean.
- A temporary page mirroring the workspace layout (removed): the header is the first row (49px desktop, 53px at 375px), no `menubar` in the page, Tab goes skip link then home link, the skip link is readable over the blue bar, no horizontal overflow, no console errors.
- The signed-in workspace was not opened.
