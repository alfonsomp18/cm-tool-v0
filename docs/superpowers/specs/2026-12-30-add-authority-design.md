# Add authorities by hand

## Problem
A new project starts with no authorities and the Custom Authorities page could only edit and delete them,
so it was a dead end.

## Design
- "Add authority" button in the table toolbar opens a dialog: name, type and location (required), ERP code
  (optional), action (Create by default). Type suggests the types already in the project.
- New rows are saved with status `pending`; rates and rules default to 0.
- The insert runs from the browser like the table's other writes; row-level security limits it to the owner's projects.
- A failure keeps the dialog open with what was typed. Closing the dialog also keeps it until the page is left.
- After adding, search and filters are cleared and focus moves to the new row.
- The count banner reads "N authorities in this project" instead of "generated".

## Not included
- Editing the location in the table (to fix one, delete and add again).
- Import from a file, and entering rates or rules.
