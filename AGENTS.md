# AGENTS.md

## Overview
- Standalone Node.js/CommonJS Express backend. All server code is in `index.js` (no build step, no tests, no lint/typecheck scripts).
- The sibling `../frontend` is a separate Next.js app and separate npm project; there is no root workspace/tooling. Install and run each directory independently.
- Dependencies: Express 4, `mongodb` driver 7, `cors`, `dotenv`. Use CommonJS (`require`/`module.exports`), not ESM.

## Commands
```bash
npm install
npm run dev    # node --watch index.js
npm start      # node index.js
```
- Server defaults to `http://localhost:5000`; port comes from `PORT`.
- No automated test suite exists. Verify changes with `curl` against `/api/health`, `/api/portfolio`, and resource routes (read-only routes need no auth; writes need a valid admin session cookie/Bearer token).

## Environment (`.env`, gitignored)
- Loaded from the backend directory explicitly via `path.resolve(__dirname, ".env")`, so the server can be started from any cwd.
- `MONGODB_URI` (required at runtime), `MONGODB_DB_NAME` (optional; otherwise driver default DB), `FRONTEND_URL` / `BETTER_AUTH_URL` (comma-separated list allowed; default `http://localhost:3000`), `ADMIN_EMAIL` (required for admin routes), `IMAGE_BB_API_KEY` (required for `/api/upload`), `PORT`.
- CORS only permits origins listed in `FRONTEND_URL` / `BETTER_AUTH_URL` (trailing slashes stripped); blocked origins get HTTP 403 JSON via the global error handler.

## Auth model (important)
- The backend does not implement login or store users. `requireAdmin` forwards the request's `Cookie` or `Authorization` header to `${BETTER_AUTH_URL}/api/auth/get-session` and allows the request only if the returned `session.user.email` equals `ADMIN_EMAIL` (case-insensitive).
- Auth is hosted by the Next.js frontend (`better-auth`). Admin mutation endpoints (`PATCH /api/profile`, `POST /api/upload`, `POST/PATCH/DELETE /api/:resource`) are unusable without a running auth server and matching env config.

## Data & API structure
- MongoDB collections: `projects`, `experiences`, `educations`, `skills`, plus singleton `profile` with `_id: "main"`.
- Resource field whitelists/defaults and required-field validation live in `RESOURCE_CONFIG` in `index.js`; profile fields in `sanitizeProfile`. Add new fields there or they will be dropped on writes.
- Generic routes `/api/:resource` support `GET` list (sorted `order, createdAt`), `POST` create, `PATCH /api/:resource/:id`, `DELETE /api/:resource/:id` (no PUT or GET-by-id). IDs must be valid Mongo `ObjectId` strings. `_id` is serialized to string in responses.
- Route order matters: static routes (`/api/health`, `/api/portfolio`, `/api/profile`, `/api/upload`) are registered before the generic `/api/:resource` handler. Register any new static `/api/...` route above it, or it will be treated as an unknown resource (404).
- `POST /api/upload` accepts base64 image data in JSON (`{ image, name }`, request limit 10mb), uploads to ImgBB, and returns `{ url, deleteUrl }`.

## Vercel serverless deployment
- `vercel.json` routes all requests to `index.js`; `module.exports = app` is the handler.
- The app only calls `app.listen` when `process.env.VERCEL` is unset. Keep request handling lazy: `connectDb()` must stay called per request.
- Mongo client/db are cached on `globalThis` (`_backendMongoClient`, `_backendMongoDb`) to survive warm serverless invocations; do not move this state to module-scoped variables or connect only at startup.
- On Vercel, set env vars in the project dashboard (`.env` is not committed); `/api/health` reports DB connectivity.
