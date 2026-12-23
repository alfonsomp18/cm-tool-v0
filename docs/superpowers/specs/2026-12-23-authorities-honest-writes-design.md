# Custom Authorities: report what actually happened

Date: 2026-12-23
Branch: `feat/authorities-next` (from `main`)

## Problem

- The database returns no error when a write changes no rows: its access rules allow only the signed-in project owner, so an expired session, or a row already deleted elsewhere, does nothing. The table then showed "Saved" or "Deleted", and removed rows that still exist.
- "Delete Selected" includes selected rows hidden by the search or filters, and the confirmation didn't say so.
- The confirmation closed on click, so its "Deleting..." state never showed.

## Changes (`authorities-table.tsx`)

- Updates and deletes ask for the affected ids (`.select("id")`). No rows affected counts as a failure: the edit stays marked unsaved, or the row stays listed.
- A partly successful bulk delete removes only the deleted rows, leaves the others selected and reports both numbers.
- The confirmation says how many of the selected rows are hidden.
- The confirmation stays open while deleting. Its text is kept until it has closed.

## Verification

- `tsc --noEmit` clean.
- Headless Edge with outside network blocked and database replies faked, on a temporary page (removed): the three problems reproduced before the change; afterwards save, single delete and bulk delete, each when rows change and when none do, plus a partial bulk delete and a delete hidden rows case.
- Not tried against the real database.
