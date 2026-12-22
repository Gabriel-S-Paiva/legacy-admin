# AI use

Claude Code wrote this repository on 2026-12-22 from the plan Gabriel approved the same day. Gabriel decided to move the administration out of the app, the stack (Vite, React), the in-memory session and that QR and NFC only confirm presence. Verified with unit tests and Playwright against the local stack; NFC writing was only tested with a simulated writer, not with a real tag.

The same day a review by three agents, asked for by Gabriel, covered this repository and the mobile app. Claude Code fixed what it found here: signing out during a token refresh signed the admin back in and did not revoke the session; forms and metrics used the computer's time zone instead of Lisbon's; editing an event hid its group and could change its dates; notices suggested a link the app does not know. Checked with the unit tests and Playwright (5 of 5) against the local stack.
