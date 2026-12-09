# Custom Authorities: save feedback and no-project state

Date: 2026-12-08
Branch: `feat/authorities-saved-cue` (from `main`)

## Goal

Fourth item on the list of UI improvements: tell users their inline edits were saved, and give the "no project selected" screen something to do. Finishes the work started on `feat/saved-cue-for-cell-edits` (stashed).

## Data-loss bug found and fixed

Unsaved state was tracked per row. Reproduced on `main` with a slowed mock save: edit a name, move to Type and keep typing; when the name save returns it clears the whole row's flag, so leaving Type saves nothing. The edit stays on screen, with no unsaved dot, and is gone on reload.

## Changes

- `features/custom-authorities/authorities-table.tsx`
  - Unsaved state is tracked per cell. A save clears only its own cell, and not if that cell was edited again while the save was in flight.
  - Row marker in the name cell: amber dot while anything is unsaved, then a green check for 2 seconds once everything is stored. It sits in the cell padding, so the name no longer shifts sideways when the dot appears. A polite live region says "Saved changes to {name}".
  - A failed save keeps the dot and the error toast; leaving the cell again retries (as before).
  - Accessible names for the editable cells, the search box and the two filters.
- `features/custom-authorities/no-project-selected.tsx` (new): replaces the single grey sentence with a heading, an explanation and a button per project. While the table loads it says "Opening {project}..." and disables the buttons.

## Not handled

- Two saves of the same cell in flight at once are sent in order but not serialised, as before.

## Verification

- `tsc --noEmit` clean.
- Real table with a mocked save endpoint, real clicks and typing: the bug reproduced before the change (one request sent) and not after (both sent); failure then retry; re-edit during a save; marker and announcement sequence.
- Real `NoProjectSelected` with its project provider on a temporary page (removed): desktop and 375px, dark and light, pending state, no console errors.
- Not run against the real database, and the signed-in page was not opened.
