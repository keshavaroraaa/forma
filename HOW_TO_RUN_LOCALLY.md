# Run Forma on Windows 11

## 1. Install the tools

1. Download the Windows x64 installer for [Node.js 24 LTS](https://nodejs.org/en/download). Keep npm and Add to PATH enabled. Use a current 24.x release. The development scripts require modern Node environment-file support.
2. Install [Git for Windows](https://git-scm.com/download/win) with command-line access enabled and [VS Code](https://code.visualstudio.com/download) with Add to PATH. Close and reopen any terminals.
3. If you downloaded a ZIP, right-click the archive, choose Extract All and choose a short path such as C:\Projects\forma. In VS Code use File → Open Folder and choose the folder containing package.json, client and server. Never work inside the ZIP viewer.
4. Select Terminal → New Terminal. In PowerShell run

```powershell
Set-Location C:\Projects\forma
node -v
npm.cmd -v
git --version
Get-ChildItem -Force
New-Item -ItemType File -Path .env
```

Use your actual folder. Expect v24.x, an npm version and a Git version. Skip the last command if you already have a .env file. The .cmd spelling avoids PowerShell execution-policy issues. npm also works in Command Prompt.

## 2. Configure Atlas

1. Register at [MongoDB Atlas](https://cloud.mongodb.com/), create a project and select Create a deployment or Build a Database. Choose Free (M0) where available, a nearby region and a name. If offered only paid tiers, check another supported region before proceeding.
2. Under Security → Database Access (or Database & Network Access → Database Users), add a password user such as formaDev. Generate and securely save a unique password. Give the built-in readWrite role on the database forma only. This is separate from your Atlas website login.
3. Under Network Access → IP Access List choose Add IP Address → Add Current IP Address. Wait for Active. Update it when your public IP changes.
4. On the cluster select Connect → Drivers → Node.js. Copy the SRV connection string. Replace the username and password placeholders and put forma between the slash and question mark. Keep the actual cluster host and options. The pattern is `mongodb+srv://USER:PASSWORD@HOST/forma?retryWrites=true&w=majority`. URL-encode special characters in the credential portion only, for example @ becomes %40. Remove angle brackets. Paste into MONGODB_URI. The first write creates collections.

## 3. Enable writing and collaboration

1. Sign in to [GroqCloud](https://console.groq.com/keys). Create an API key, copy it once into GROQ_API_KEY and store a private backup. Open [Models](https://console.groq.com/docs/models) and check your organization's access. Forma defaults to openai/gpt-oss-20b. If your account has enterprise access to llama-3.3-70b-versatile, you can set GROQ_MODEL to that identifier. Missing Groq settings disable writing assistance only.
2. Create an account at [Liveblocks](https://liveblocks.io/dashboard). Create a development project and open API keys. Copy the **secret** key into LIVEBLOCKS_SECRET_KEY. Keep the public key out of this app. Do not opt into anonymous public room access.
3. Forma uses [access tokens](https://liveblocks.io/docs/authentication/access-token). No standalone WebSocket server, manually created room or webhook is needed. Document creation makes a private room. The client passes the room to the document's authorization endpoint. If you configured origin restrictions, allow the exact local origin. Use separate projects for development and production.

## 4. Fill in .env and start

Generate a random signing key locally with

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Copy the entire output to JWT_SECRET. In VS Code edit C:\Projects\forma\.env beside package.json. Replace the four private values below. Never share this file, prefix secrets with VITE_ or commit them.

```dotenv
MONGODB_URI=your_atlas_uri
JWT_SECRET=your_random_hex_string
LIVEBLOCKS_SECRET_KEY=your_private_liveblocks_key
GROQ_API_KEY=your_private_groq_key
GROQ_MODEL=openai/gpt-oss-20b
CLIENT_URL=http://127.0.0.1:5173
PORT=3000
NODE_ENV=development
```

CLIENT_URL is the exact browser origin without a trailing slash. PORT is the private Express port. NODE_ENV selects development cookies locally. Both processes read the root file at startup. Save it as .env, never .env.txt.

```powershell
npm.cmd install
npm.cmd run dev
```

Wait for Forma API ready and the Vite address. Open [the site](http://127.0.0.1:5173) and [health](http://127.0.0.1:5173/api/health). Expect a landing page and a JSON ok flag. Health checks routing only. Stop both processes with Ctrl+C before restarting. No local database is needed.

## 5. Test a real session

1. Move the pointer over the hero, pause and resume the sculpture, scroll to Explore Forma and edit the sample. Enable Reduce motion in Windows Accessibility → Visual effects by turning animation effects off and reload to check the still image.
2. Select Get started and register with a full name, an email and a unique password (8 characters minimum and at most 72 UTF-8 bytes). Refresh to verify the session. Create Studio brief with New document.
3. Wait for connected and Synced. Type two paragraphs. Try Ctrl+B, Ctrl+I, Ctrl+U, headings, numbered and bullet lists, tasks, quotes, code, a link, divider, a table and Ctrl+Z / Ctrl+Y. Scroll the toolbar sideways on narrow screens. Click the title, rename and press Enter.
4. Wait for Synced. Close the tab and reopen the document from My documents. Verify its text. Search by the new title. Check the Atlas metadata and matching Liveblocks room.
5. In a private window register a second account. As owner choose Share, enter the second email and choose Viewer. Refresh Shared with me in the second window. Confirm changes arrive, typing cannot modify the page and AI and sharing are unavailable.
6. Wait for both sessions to sync. Change the role to Editor. Reopen if disconnected. Type in separate paragraphs simultaneously, then at nearby positions. Check names, cursors, matching content and local undo. Disconnect one browser temporarily, reconnect and check convergence. Wait for Synced before closing both, then reopen.
7. Open Ask AI and draft a short invitation. Cancel once, retry and insert. Select a sentence → Edit selection → Rewrite → professional, preview and accept. Repeat for Fix grammar on a sentence with errors. Summarize a selection and then the whole document with no selection. Copy or insert the result. Confirm accepted edits appear in the second window. Edit in the other window during a preview and verify applying the old suggestion is blocked.
8. Downgrade to Viewer and remove the user. Reopen the old URL as that user and verify denial. Delete a disposable document with confirmation. Check Profile & settings, change the password, sign out and verify only the new password works.

In another terminal run

```powershell
npm.cmd test
npm.cmd run lint
npm.cmd run build
```

Expect the Node tests to pass, ESLint to exit cleanly and Vite to generate dist. Large lazy chunk warnings are possible. These commands do not validate your provider accounts.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Node or npm unavailable | Reopen VS Code after installation. Use npm.cmd. Run npm.cmd ci from the lockfile with both servers stopped if dependencies drift. |
| Port occupied | Stop the previous terminal with Ctrl+C. Change PORT for Express and restart. For Vite, free 5173 or set server.port in vite.config.js and update CLIENT_URL together. |
| Missing configuration | Enable File name extensions in Explorer. Verify the root .env and restart. JWT_SECRET must contain at least 32 characters. |
| MongoDB timeout or bad authentication | Check the database user's password, percent encoding, database name, cluster status, DNS and the IP allowlist. Resume paused clusters. |
| 401, 403, cookies or CORS | Use 127.0.0.1 consistently. Check the port, scheme and no trailing slash. Use development locally. Clear old site cookies after changing JWT_SECRET. Access the API through Vite. |
| Blank screen or WebGL failure | Check F12 Console and Network. Hard refresh after restarting. Update graphics drivers or try hardware acceleration. A still image is expected without WebGL2. |
| Three or Tiptap warnings | Run npm.cmd ls react three @react-three/fiber @tiptap/core yjs. Keep React 19, Fiber 9, one Tiptap 3 family and Yjs 13. Restore with npm.cmd ci. Keep one editor per room, no initial live content and StarterKit undo disabled in live mode. |
| Room keeps connecting | Confirm the secret key belongs to the project containing the room, check membership and the authorize response in Network. Reopen after a role change. Check WebSocket filtering and project quotas. |
| Groq error | Check key, enabled model and account limits. Shorten the request, wait after 429 or retry after a timeout. The editor remains usable. |
