# Custom Authorities: cell editing

Date: 2026-12-24
Branch: `feat/next-after-authorities` (from `main`)

## Problem

- A blank name or type was saved (the columns are `not null`, which allows an empty string).
- Enter did nothing; a cell saved only on leaving it.
- A half-typed edit could not be undone.
- Closing or reloading the tab dropped unsaved edits without warning, including ones whose save had failed.

## Changes (`authorities-table.tsx`)

- Enter saves and keeps focus in the cell. The same edit is not sent twice.
- Escape returns the cell to the last saved value. If a save is still on its way, that value is written back afterwards.
- A blank name or type is refused: the cell returns to the saved value with a message. A blank ERP code is still allowed.
- The browser asks before closing or reloading while any cell is unsaved.

Not covered: moving to another page inside the app while a save has failed still drops that edit.

## Verification

- `tsc --noEmit` clean.
- Headless Edge with outside network blocked and database replies faked, on a temporary page (removed): the cases above, including Escape during a slow save.
- Not tried against the real database.
