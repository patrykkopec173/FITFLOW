# FitFlow — clean GitHub repository upload

This package contains the **full app and Cloudflare Worker**, not just an update.
The ZIP contents are already arranged at the correct project root. **Do not upload an extra enclosing folder.**

## Required root files

- `package.json` and `package-lock.json`: the Expo project
- `src/`: app screens, PIN profiles, training, nutrition, progress and assistant
- `assets/`, `public/`, `scripts/`, `docs/`, `preview/`: app resources, tests and documentation
- `wrangler.jsonc`: Cloudflare Workers configuration
- `worker/index.ts`: server-side AI assistant API

## Replace the files without deleting the GitHub repository

Recommended Mac workflow: use **GitHub Desktop** to clone the existing
`patrykkopec173/Fitflow` repository. In Finder, open the cloned repository
folder. Keep the hidden `.git` folder, but remove the old project files and
folders *inside the repository*. Unzip this package and copy **the contents**
(not an enclosing folder) into the cloned repository root.

In GitHub Desktop, review the changed files, enter a commit message such as
`Replace FitFlow source with profiles and AI Worker`, click **Commit to main**,
then **Push origin**. Do not delete the repository from GitHub.com and do not
create a new repository: the existing Cloudflare Git integration should remain.

The repository root should directly contain: `src/`, `assets/`, `package.json`,
`wrangler.jsonc`, `worker/`.

## Required Cloudflare settings after upload

In **Workers & Pages → fitflow → Settings → Builds**, use:

**Root directory:** `/`

**Build command:**

    npm ci && npx expo export --platform web

**Deploy command:**

    npx wrangler deploy --config wrangler.jsonc

Copy only the text of the commands, not labels or the words "Copy command".
Keep the connected GitHub repository and the `main` production branch.
Save. If a deployment is not already triggered by pushing to `main`, retry
or manually start a build from Deployments.

## Verification

- Verify Cloudflare reports a successful build **and** deploy.
- Visit `https://fitflow.patrykkopec173.workers.dev/api/assistant/health`.
  A response containing `"live":true` checks the binding, but is **not**
  proof that inference works; also send a new question in FitFlow's chat.
- Verify separate local profiles can be created/unlocked and have distinct
  workout and assistant histories.

### Important limitations

- Profiles and PINs are stored on the same device/browser, **not linked to
  email or the cloud**. They are not encrypted online accounts.
- The AI assistant uses a Cloudflare model when properly deployed, but does
  not itself browse the live web.
- Workers AI usage may incur limits. Check Cloudflare usage and errors.
- Before replacing the project, keep a backup of the current GitHub repository
  and any important browser-local workout data. GitHub source backups do not
  back up individual users' browser data.
