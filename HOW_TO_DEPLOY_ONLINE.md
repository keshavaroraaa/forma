# Publish Forma on Vercel

One repository and one Vercel project serve the Vite frontend and Node function under the same HTTPS origin. MongoDB Atlas, Liveblocks and Groq run separately as managed services. The Git commands below publish code when you run them. No deployment is bundled.

## 1. Prepare locally

Complete [local setup](HOW_TO_RUN_LOCALLY.md), including the two-window checklist, before accepting real work. From PowerShell in the extracted project run

```powershell
npm.cmd ci
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Fix failures before pushing. Keep package-lock.json. Confirm the source tree includes api/index.js, server, client, public, vite.config.js and vercel.json at the repository root. Three.js and fonts are bundled. The two public assets are copied to dist by Vite.

## 2. Create a GitHub repository

Sign in to [GitHub](https://github.com/new). Create an empty repository called forma, preferably private initially. Leave README, license and .gitignore initialization unchecked. If prompted by Git, configure your own name and GitHub email. Replace YOUR-ACCOUNT below.

```powershell
git init
git branch -M main
git check-ignore .env
git add .gitignore .vercelignore .github api client server public screenshots tests package.json package-lock.json index.html vite.config.js eslint.config.js vercel.json README.md HOW_TO_RUN_LOCALLY.md HOW_TO_DEPLOY_ONLINE.md
git status --short
git diff --cached --stat
```

The ignore check should print .env. Review staged files for credentials. Keep every environment file out of Git. Then run

```powershell
git commit -m "Build Forma collaborative workspace"
git remote add origin https://github.com/YOUR-ACCOUNT/forma.git
git push -u origin main
```

Complete GitHub's browser sign-in when prompted. Check the repository file list on GitHub.

## 3. Prepare production providers

1. In [Atlas](https://cloud.mongodb.com/) provision a separate deployment or database such as formaProd. Follow the local guide to create a dedicated user with readWrite on formaProd only. Generate a new password and copy the Drivers connection string with /formaProd before the options. Use the SRV URI with TLS.
2. In Atlas Network Access prefer a restricted allowlist for fixed outbound addresses. [Vercel networking](https://vercel.com/docs/connectivity) options such as static egress may cost extra. Standard dynamic egress cannot reliably use your home IP. If you choose Atlas Allow Access from Anywhere (0.0.0.0/0), any internet host can attempt to connect. Only proceed if that exposure is acceptable. Use long random credentials, minimal privileges, TLS, monitoring and rotation. Never add a database administrator account to Vercel.
3. In the [Liveblocks dashboard](https://liveblocks.io/dashboard) create a separate production project. Get its private server key. Leave public access disabled. For configured origin restrictions allow only the published origin. Express creates private rooms and authenticates access using the [official server SDK](https://liveblocks.io/docs/api-reference/liveblocks-node). No provider endpoint has to be deployed separately. Keep the same key/project paired with the matching database during redeploys.
4. Create a production key at [GroqCloud](https://console.groq.com/keys), confirm model availability and review spend controls. Generate a fresh JWT secret using the Node command in the local guide. Never reuse development secrets in production.

## 4. Deploy

1. In [Vercel](https://vercel.com/new) choose Add New → Project, connect GitHub and import forma. Give access to this repository. Select the Vite preset and leave Root Directory at the repository root (./). Select Node 24.x under project settings if available. [Vercel Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) also list 26.x.
2. Set Install Command to `npm ci`, Build Command to `npm run build` and Output Directory to `dist`. Leave development command and routing defaults alone. Do not enter npm run dev as the build. The Express export lives in api/index.js and never binds a port in production. vercel.json routes /api/* to the function and then falls back to index.html for React Router. Keep that order. See [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite) and [Node functions](https://vercel.com/docs/functions/runtimes/node-js).
3. Under Environment Variables choose Production. Enter the values individually with no quotes. Keep secrets out of Git and VITE_ variables. Mark private values sensitive where offered.

| Variable | Production value |
| --- | --- |
| MONGODB_URI | Production Atlas connection string |
| JWT_SECRET | New random 96-character hex string |
| LIVEBLOCKS_SECRET_KEY | Private key for the production project |
| GROQ_API_KEY | Private key for the production Groq account |
| GROQ_MODEL | openai/gpt-oss-20b or a supported text model |
| CLIENT_URL | Exact HTTPS origin of the stable production domain, without a trailing slash |

Vercel manages NODE_ENV and PORT. Leave them unset in the dashboard. Production uses a Secure, HttpOnly, SameSite=Lax cookie. Relative requests go to /api. No cross-origin cookie configuration is needed.

4. Click Deploy. If the final domain was unknown, deploy initially without CLIENT_URL, open Project → Settings → Domains and copy the stable production domain. Set CLIENT_URL to that origin including https://, then open Deployments → latest deployment → … → Redeploy. Writes from an unmatched domain will be rejected. Repeat after changing domains or environment values. Keep production credentials out of previews. Preview authentication needs an isolated database, separate keys and its own matching origin.
5. Open the stable domain. Visit /api/health and verify a JSON ok flag. Open /login and refresh directly. Check /mark.svg and /fold.png if artwork is missing. Confirm the browser never requests private keys. The Node function caches a connection promise with a small pool on warm instances. Cold starts establish fresh connections.

## 5. Acceptance checks and updates

- Test a desktop and phone, pointer motion, reduced motion, scroll, sample editor and registration. Check mobile horizontal scrolling only within controls and tables.
- Register two test users in isolated browser profiles. Refresh to confirm authentication, create a document and refresh its direct URL. Share it as Viewer, then Editor. Follow the [live checklist](HOW_TO_RUN_LOCALLY.md) for parallel edits, reconnection, role revocation, AI previews, accepted changes and deletion. Confirm reopening after all browsers close. Verify no second body exists in Atlas.
- In Vercel Logs watch for API failures. Check Atlas connections, Liveblocks rooms and Groq usage without logging tokens or text. Wait for sync before closing a tab.
- For updates, run checks again, stage the changed source files and inspect `git diff --cached`. Then use `git commit -m "Describe the change"` and `git push origin main`. Vercel normally deploys pushes to the production branch. Open Deployments for build logs, manual redeploy or rollback. A code rollback does not restore deleted data.

## Limits to plan for

Terms, regions, credits and quotas can change. Review your dashboards before inviting users. Free hosting and continuous availability are not guaranteed.

- [Vercel Hobby](https://vercel.com/docs/plans/hobby) is intended for personal projects. Review [fair use](https://vercel.com/docs/limits/fair-use-guidelines) before commercial use. Compute, bandwidth and invocation limits apply. Functions may cold start. This project requests a 30-second function budget and limits Groq to 16 seconds without SDK retries. [Duration limits](https://vercel.com/docs/functions/configuring-functions/duration) depend on runtime and plan.
- [Atlas Free](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) limits storage to 0.5 GB and restricts connections and throughput. Atlas may pause an idle free cluster after 30 days without connections. Resume it from Atlas. Keep independent backups for important material.
- [Liveblocks pricing](https://liveblocks.io/pricing) lists free monthly credits and limits including 1,000 monthly active rooms, 10 simultaneous connections per room and 10 MB of realtime data per room. Check the current project plan and credit balance. [Sync retention](https://liveblocks.io/docs/platform/data-storage) applies until explicit room deletion. This is not a backup service. Access changes depend on a successful room rename and reconnection. A dropped request may require a refresh and retry. Deleted rooms cannot be recovered through Forma.
- [Groq rate limits](https://console.groq.com/docs/rate-limits) vary by model and organization. The listed free limits for openai/gpt-oss-20b include 10 requests per minute and 100 per day, plus token limits. These are shared across your account. [Groq models](https://console.groq.com/docs/models) lists llama-3.3-70b-versatile as Enterprise. Choose only models your project can access.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| Build fails or missing platform binary | Verify the root directory, Node version, lockfile and npm ci. Do not omit optional platform dependencies or build-time dev dependencies. Redeploy without cache if necessary. |
| Refresh returns 404 or API returns HTML | Check the Vite preset, dist, api/index.js and rewrite order. Verify /api/health. Do not publish only dist. |
| Login loops or 403 | Use the stable HTTPS domain, verify CLIENT_URL and production secrets, redeploy, clear stale cookies and try again. |
| 503 or slow first request | Check Atlas status, credentials, IP access and connection count. Look at function logs. Avoid rapid retries during a cold start. |
| Room authentication fails | Confirm project key, room ID and membership. Reopen after a role change. Inspect the authorize request, provider quota and WebSocket connectivity. |
| AI times out, 429 or incomplete result | Verify the key and model, reduce prompt length, check account limits and retry later. |
| Blank canvas or slow device | Check static paths, console and WebGL2 support. Pause the artwork. The editor does not load the scene. |
