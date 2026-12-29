# Manage projects: design

Date: 2026-12-28
Branch: `feat/manage-projects` (from `main`)

## Problem

Projects could be created but never renamed or removed. The Configuration Projects page, meant for this, was a placeholder.

## Changes

- The Configuration Projects page lists the user's projects with environment, authority count and which one is current, with **Switch to**, **Rename**, **Delete** and **New project**.
- Rename changes the name only. The environment is fixed, so UAT authorities can't silently become PROD ones. Duplicate names in an environment are refused.
- Delete removes the project and, by the database cascade, its authorities. The dialog states the environment and count, and needs the project's name typed exactly. The server checks the name again.
- Deleting the current project falls back to the first remaining one; deleting the last shows the create-first-project screen.
- A rename or delete that changes no rows is reported as a failure.
- The module is marked implemented, so its Home tile says "Open".

## Verification

- `tsc --noEmit` clean.
- Headless Edge against a temporary in-memory stand-in for the server's database client (restored; no difference from `main`): the list, rename (including a taken name), Escape and focus return, switching, delete with a wrong and then exact name, deleting the current, another and the last project, and 320px width.
- The cascade is from `supabase/migrations`. The live database was paused and could not be checked, and nothing was run against it.
