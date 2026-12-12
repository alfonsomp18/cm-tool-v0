# Single account menu: design

Date: 2026-12-11
Branch: `feat/account-menu` (from `main`)

## Goal

One account control in the top bar instead of three. Item from the list of UI improvements offered earlier.

## Changes

- `components/account-menu.tsx` (new): one 32px icon button, named "Account menu for {email}", that opens a menu with:
  - who is signed in (the email, truncated, with the full address on hover);
  - the theme as a System / Light / Dark radio group;
  - Sign out.
- `components/app-header.tsx`: the email text, the theme button and the sign-out button are replaced by the account menu, and the sign-out code moves into it.
- `components/theme-toggle.tsx`: the radio items are extracted as `ThemeChoiceItems`, used by both the account menu and the sign-in pages' toggle, which is unchanged.

## Behavior differences

- The email is no longer always visible in the bar (it was shown from 1024px); it is in the menu.
- Theme and sign out are one extra click away.
- Sign out now shows "Signing out..." and keeps the menu open while the request runs. If it fails, the item re-enables and a toast says so; before, a failed sign-out did nothing visible.
- The theme choice no longer shows its current icon in the bar.

## Verification

- `tsc --noEmit` clean.
- Real `AppHeader` on a temporary page (removed): the menu contents and accessible names; a long email truncated; choosing Light and reopening shows it selected, stored as `light`, menu closed and focus back on the button; keyboard open; at 375px the menu stays inside the viewport with no overflow and the header is 53px; no console errors; the sign-in page's theme menu still opens.
- **Sign out itself was not exercised**, because the preview browser may hold a real session.
- The signed-in workspace was not opened.
