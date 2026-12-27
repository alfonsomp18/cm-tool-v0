# Create more than one project: design

Date: 2026-12-27
Branch: `feat/new-project` (from `main`)

## Problem

The create-project form only appeared when an account had no projects. New accounts get one automatically, so nobody could add another, for example a PROD project next to UAT.

## Changes

- A "+" button beside the header's project switcher opens a "New project" dialog. Creating a project switches to it.
- The form moved to `components/new-project-form.tsx`, shared with the first-project screen.
- `createProject` refuses a name already used in the same environment (ignoring case and outer spaces), since both would look the same in the switcher. It is a check before insert, not a database constraint.
- Below 360px wide the header hides the logo button, so the switcher stays wide enough to show UAT or PROD. Home is still in the menu.

Not included: renaming or deleting a project.

## Verification

- `tsc --noEmit` clean.
- Headless Edge against a temporary in-memory stand-in for the server's database client (restored; no difference from `main`): open and Escape, focus return, duplicate refused, creating a PROD project and switching to it, the first-project form, and 375px and 320px widths.
- Not tried against the real database.
