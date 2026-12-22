# Forma

[![Checks](https://github.com/keshavaroraaa/forma/actions/workflows/checks.yml/badge.svg)](https://github.com/keshavaroraaa/forma/actions/workflows/checks.yml)

[Local setup](HOW_TO_RUN_LOCALLY.md) · [Deploy to Vercel](HOW_TO_DEPLOY_ONLINE.md) · [API reference](#api-map)

A shared writing space for teams that would otherwise pass drafts back and forth. Each document has one collaborative body, an owner and an explicit access list. Writers can review an AI suggestion without interrupting another person's edits.

![Forma landing page with the procedural Fold](screenshots/hero.jpg)

## Start here

Use Node 24 LTS. Clone the project and run the public demo with these commands.

```powershell
git clone https://github.com/keshavaroraaa/forma.git
cd forma
npm ci
npm run dev
```

Open [Forma locally](http://127.0.0.1:5173). The public site and sample editor work without accounts. For the authenticated workspace, create a private `.env` file using the [configuration guide](HOW_TO_RUN_LOCALLY.md#4-fill-in-env-and-start), then restart the development server.

## How it works

```mermaid
flowchart LR
  UI[React + Router] -->|TanStack Query / JSON| API[Express on Node]
  API -->|Mongoose| DB[(MongoDB Atlas)]
  API -->|Room management and scoped access| LB[Liveblocks]
  UI --> Editor[Tiptap + Yjs]
  Editor <-->|Managed connection| LB
  API -->|Requested text only| AI[Groq]
  UI -->|Landing route| Art[Three.js + GSAP]
```

- **Accounts.** Registration, login, logout, profile and password changes. A seven-day signed JWT lives in an HTTP-only cookie. Password changes increment the account version and invalidate earlier app sessions.
- **Library.** Search recently edited, owned or shared documents by title. Owners manage titles, invitations, roles and permanent deletion.
- **Editing.** Tiptap 3 provides blocks, marks, lists, checklists, quotes, links, tables, dividers, keyboard shortcuts and code. The Liveblocks extension provides collaborative history and cursors. Standalone undo is enabled only in the sample editor.
- **Collaboration.** The React provider opens a private room after Express checks membership. Yjs models changes as mergeable updates. Replicas can receive independent updates in different orders and converge. Liveblocks handles transport, reconnection, awareness and persistence. No document body is seeded on reconnect.
- **Permissions.** The server grants an exact-room token. Viewers receive read and presence scopes. Owners and editors have write access. Express separately checks each operation. Changing an existing role or removing a member renames the room through the [Liveblocks Node SDK](https://liveblocks.io/docs/api-reference/liveblocks-node#Liveblocks.updateRoomId). Existing sessions disconnect and the renamed room needs a new token. The document URL stays fixed.
- **Persistence.** MongoDB holds users (normalized email, display name, bcrypt hash, session version), documents (title, owner ID, room ID, optional pending room ID, member records, timestamps), and expiring quota counters. Only Liveblocks holds the collaborative body. A coalesced touch updates recency after local edits. Recency can lag and is independent of sync status.
- **Writing assistance.** Express calls the official Groq SDK for drafting, rewriting in four styles, grammar fixes and summaries. Only a prompt or the requested source is sent. The editor compares the current document with the captured snapshot and rejects stale suggestions. Accepted text enters the same ProseMirror transaction stream as manual typing. A summary can also be copied.

![The interactive sample editor with an illustrative cursor](screenshots/demo.jpg)

The public tour uses the real toolbar with a local Tiptap instance. Mira, the access selector and the example AI sentence illustrate the workflow. The tour has no persistence or external API calls.

## API map

All routes start at `/api`. Mutations require the configured Origin and `X-Forma: 1`. Success responses contain JSON. Errors include a message.

| Route | Methods and purpose |
| --- | --- |
| /health | GET process health only |
| /register, /login, /logout | POST account and session operations |
| /me, /password | GET profile, POST password change |
| /documents | GET accessible documents, POST creation |
| /documents/:id | GET metadata, PATCH title, DELETE document |
| /documents/:id/members | PUT email and role (viewer, editor or remove) |
| /documents/:id/authorize | POST room ID for a scoped token |
| /documents/:id/touch | POST update recency |
| /documents/:id/ai | POST mode, text and optional rewrite tone |

## Rendering and performance

Vite splits the public page, application, editor, tour and WebGL scene. React Three Fiber renders a 27-layer half-twisted loop with 77,760 triangles, physically based metal and Drei light panels. Mobile uses 34,200 triangles. Pixel ratio is capped at 1.5 on desktop and 1 on mobile. Rendering pauses outside the viewport. A local raster of the geometry covers reduced motion, pause and unavailable WebGL. Lenis and GSAP ScrollTrigger run only on the landing route. Tailwind, Lucide and local Fontsource packages supply layout utilities, icons and type.

## Quality checks

```sh
npm run lint
npm test
npm run build
npm run format
```

Formatting rewrites source files. Node tests use real JWT, bcrypt, Express, local Yjs and ProseMirror with mocked MongoDB queries and provider calls. They do not exercise hosted persistence or multi-browser transport. Follow the live checklist in the Windows guide before publishing.

## Security and operating limits

Same-origin routing, strict Origin and custom-header checks, SameSite cookies, bounded payloads and MongoDB-backed minute counters protect application endpoints. Production cookies require HTTPS. The service limits login and registration together to 12 attempts per IP per minute, password changes to 6 per user, creation to 10 and AI to 8. Provider quotas also apply.

Email ownership is unverified. Confirm who registered an address before sharing sensitive material. Logout clears the cookie on that browser. Previously issued tokens may remain usable until expiration. Access changes take effect on successful provider rename, with a possible delay during outages. Reopen the document if a session is disconnected. Wait for all writers to sync before changing roles. Unsynced changes can be lost on forced disconnect. An interrupted rename records its destination so a later authorized request can retry. MongoDB and provider operations are not a distributed transaction. Check both dashboards after ambiguous failures.

The library loads accessible metadata in one request and targets small teams. No offline queue, recovery history, email delivery or backups are provided. A title change signals connected editors to refetch metadata from the API. An idle library may need refocus or refresh. AI output may be wrong. Review it and avoid sending confidential text without permission. The site has no deployment or availability guarantee.
