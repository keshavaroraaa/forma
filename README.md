# Forma

[Open Forma](https://forma-delta-tawny.vercel.app) · [![Checks](https://github.com/keshavaroraaa/forma/actions/workflows/checks.yml/badge.svg)](https://github.com/keshavaroraaa/forma/actions/workflows/checks.yml)

Forma is a collaborative document editor. Write together, share a draft with a reader or editor, and review AI suggestions before applying them.

![Forma landing page](screenshots/hero.jpg)

## How editing works

- **One shared document.** Tiptap renders the editor. Yjs merges concurrent changes, and Liveblocks handles persistence, presence and cursor updates.
- **Document permissions.** Express checks the signed session and membership in MongoDB before issuing a room token. Changing an existing role rotates the room ID and reconnects participants.
- **Writing assistance.** The server sends the requested passage or prompt to Groq. A suggestion is discarded if the document changes before acceptance.

## Development

Use Node.js 24 or later. The landing page and interactive demo run without service credentials.

```sh
npm ci
npm run dev
```

Open [127.0.0.1:5173](http://127.0.0.1:5173). For the full app, set `MONGODB_URI`, `JWT_SECRET` (at least 32 random bytes), `LIVEBLOCKS_SECRET_KEY` and `GROQ_API_KEY` in a private root `.env` file and restart. Set `CLIENT_URL` to the exact browser origin when hosting elsewhere. The default `GROQ_MODEL` is `openai/gpt-oss-20b`.

```sh
npm run lint
npm test
npm run build
```

Tests cover API permissions, concurrent edits and suggestion handling. Hosted service calls are mocked in CI.

## Project structure

| Directory         | Responsibility                                            |
| ----------------- | --------------------------------------------------------- |
| `client/creative` | Three.js geometry, lighting and scroll animation          |
| `client/editor`   | Tiptap toolbar, live sessions and suggestion transactions |
| `server`          | Express routes, Mongoose models and access policies       |
| `api`             | Vercel function entry point                               |
| `tests`           | Node test suites                                          |
