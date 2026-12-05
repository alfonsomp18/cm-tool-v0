# Page header and module tabs: design

Date: 2026-12-04
Branch: `feat/page-header-breadcrumb` (from `main`)

## Goal

Bring the page header and module tabs up to the standard of the sidebar and top bar, which already had an accessibility pass. Third item on the list of UI improvements.

## Changes

- `components/page-header.tsx`: the "Back to Home" link and the uppercase section label become one breadcrumb (`nav aria-label="Breadcrumb"`): Home, then the section ("Project Pipeline" or "Tools", plain text because it has no page), then, only on a sub-page such as Settings, a link back to the module. The current page is not repeated; the `h1` names it. Home has no breadcrumb. Links are 24px tall with a focus ring. Uses the existing `components/ui/breadcrumb`.
- `components/module-tabs.tsx`: the strip is a `nav` named "{Module} sections", the active tab has `aria-current="page"` and tabs have a focus ring.

## Notes

- The tab strip is currently hidden everywhere (no module has built sections yet), so the tab changes take effect when one does.
- The breadcrumb's module link is the way back from a Settings or Activity page reached by URL, now that no tabs are shown there.

## Verification

- `tsc --noEmit` clean.
- Real `PageHeader` on a temporary page (removed), path switched with `history.replaceState`, tabs temporarily enabled for one module (reverted): crumbs and `aria-current` correct on overview, Settings, Activity, a tool page and Custom Authorities; breadcrumb links 24px tall; keyboard focus ring visible on a crumb and a tab; no horizontal overflow at 375px; checked in dark and light.
- The signed-in pages were not opened.
