# Legacy admin

Administration dashboard of [Legacy](https://github.com/amorima/legacy-mobile): activities, events and their presence codes, people, groups and challenges, reports, notices and usage metrics. It is a separate web page on purpose: the public app carries no administration code or entry point.

Stack: Vite, React 19, TypeScript, TanStack Query, React Router, React Hook Form with zod, Tailwind CSS 4 with the Legacy design tokens, Radix Dialog. API types come from the services' OpenAPI documents.

## Run

Needs Node 24 and the backend stack (`legacy-back-end`, `docker compose -f deploy/compose.yml up -d`).

```sh
npm install
npm run dev            # http://localhost:5174, /api proxied to http://localhost (API_ORIGIN changes it)
```

As a container behind the backend's Traefik:

```sh
docker compose -f deploy/compose.yml up -d --build     # http://admin.localhost
```

Sign in with the backend's admin account (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).

## Checks

```sh
npm run check          # format, lint, types and unit tests
npm run e2e            # Playwright against the local stack (creates test activities and events)
E2E_URL=http://admin.localhost npm run e2e
npm run api:types      # after an API change
```

`npm run e2e` signs in three times; the API limits sign-ins, so wait a few minutes after repeated runs. Only run it against the local stack.

## Security

- **The API is the guard.** Every admin route checks the `admin` role in the signed token. This page only decides what to show.
- The session (access and refresh token) lives in memory: nothing in storage, cookies or URLs. Reloading asks for the password again.
- A strict Content Security Policy allows only this page's own scripts, styles and API, plus images from the photo storage (`PHOTO_ORIGIN`).
- The API is on the page's own origin, so it needs no CORS.
- In production keep the `admin` host on the private network (Tailscale), like the other dashboards. The API's admin paths stay reachable on the public host and rely on the role check.
- Known limits: one admin account, no second factor, no audit trail beyond the services' logs.

## Presence codes

Each event has one signed presence link, valid from 30 minutes before the start to 30 minutes after the end (backend settings). The page shows it as a QR code (screen, PNG or A4) and as an 8-character code to type, and writes it to an NFC tag.

- Writing tags uses Web NFC: Chrome on Android, over HTTPS or `localhost`. On a phone connected by USB, `adb reverse tcp:5174 tcp:5174` and open `http://localhost:5174`. Otherwise copy the link and write it as a URL with any NFC app.
- The link takes about 180 bytes: use NTAG215 or larger (NTAG213 is too small).
- Changing the event's dates invalidates printed codes and tags.
- During the open window anyone with a photo of the code can use it. Show it only at the event.
