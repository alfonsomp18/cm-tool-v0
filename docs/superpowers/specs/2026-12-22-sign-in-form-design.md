# Sign-in and new-password forms: design

Date: 2026-12-22
Branch: `feat/sign-in-form` (from `main`)

## Problem

- Switching between sign in, sign up and password reset could drop keyboard focus to the page: "Forgot password?" removes itself when used.
- Sign up didn't mention the 6-character minimum until the browser rejected the password.
- The success message's live region was added to the page already filled, which screen readers can miss.
- "Passwords don't match" was not tied to a field.

## Changes

- Switching mode moves focus to the email field.
- Sign up shows "At least 6 characters.", linked to the password field.
- The status region on the sign-in page is always present.
- On a mismatch, the confirm field is marked invalid, linked to the message and focused; editing either field clears the mark.

No change to what is sent to the auth server.

## Verification

- `tsc --noEmit` clean.
- Headless Edge with outside network blocked and auth replies faked: all mode switches by keyboard, the reset-link message, and a mismatch on the new-password screen (on a temporary page, removed).
- Not tried: real sign in, sign up or reset against the auth server, or a screen reader.
