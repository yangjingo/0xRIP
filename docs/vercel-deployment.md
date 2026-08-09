# Vercel Deployment

This document is the release and deployment runbook for 0xRIP. The frontend is a Vite-built React/Three.js application hosted by Vercel. The Bun API, SQLite database, Pi Agent runtime, and evolving memory remain on a persistent Render web service.

## Deployment boundary

```text
Browser
  -> Vercel: static Vite/WebGL frontend
       -> VITE_API_URL
            -> Render: Bun HTTP API + Pi Agent
                 -> persistent disk: SQLite + .rip session files
                 -> configured model provider: MiniMax
```

Do not move the current SQLite backend into a stateless Vercel Function. Render owns the writable persistent disk; Vercel only publishes the browser bundle. `VITE_API_URL` is compiled into the Vite bundle and is therefore a public origin, not a secret.

## Prerequisites

- Bun and the Vercel CLI are installed.
- The repository is linked to the Vercel project `0xrip`.
- The GitHub remote is `git@github.com:yangjingo/0xRIP.git`.
- A Render web service has been created from the repository.
- The Render service has its persistent disk mounted at `/var/data`.
- The MiniMax API key is available, but is never committed to Git.

## Tools used for the v0.4.0 release

| Tool | Role in the deployment |
| --- | --- |
| Bun | Install the locked dependency graph, run TypeScript checks and tests, build the Vite bundle, and execute the SQLite restart smoke test. |
| Git and GitHub | Publish the versioned source that Render pulls from `main`, and retain the `v0.4.0` release tag. |
| Chrome with the ChatGPT Chrome Extension | Configure the authenticated Render and Vercel dashboards without exposing account sessions or secrets in the repository. |
| Render Dashboard and Blueprint | Create the Bun API service, apply `render.yaml`, attach the persistent disk, and store the MiniMax key as a secret. |
| Vercel CLI and Dashboard | Inspect the linked `0xrip` project, set the public API origin for Preview and Production, and publish the frontend. |
| PowerShell | Run local verification and proxy-safe health checks on Windows. |

The operational sequence used for this release is:

```text
apply repository changes
  -> bun run check + persistence + visual verification
  -> commit and push main to GitHub
  -> configure and deploy the Render API in the authenticated browser
  -> verify /health and /api/roles
  -> configure VITE_API_URL in Vercel
  -> publish Preview, then Production
  -> record the real deployment URLs in this document
  -> tag the final documented release commit
```

Confirm the local tools and project link:

```powershell
bun --version
vercel --version
vercel whoami
vercel project ls
git remote -v
```

The local `.vercel/` directory stores the project link and is ignored by Git. If the project is not linked yet, run:

```powershell
vercel link
```

Select the existing `0xrip` project instead of creating a duplicate.

## 1. Prepare the Render API

Render deploys from the pushed Git branch, not from uncommitted local files. The desired release must exist on GitHub before applying or syncing the Blueprint.

The repository already contains [`../render.yaml`](../render.yaml). For the MiniMax runtime, its provider section should be:

```yaml
      - key: PI_PROVIDER
        value: minimax-cn
      - key: PI_MODEL
        value: MiniMax-M2.7
      - key: PI_API_KEY
        sync: false
```

`PI_API_KEY` must remain `sync: false`. Render requests its value during initial Blueprint creation; for an existing service, set or update it under **Service → Environment**. Never put the key directly in `render.yaml`.

The rest of the production state configuration is:

```yaml
      - key: RIP_DATA_DIR
        value: /var/data
      - key: RIP_DB_PATH
        value: /var/data/0xrip.db
```

The service must keep:

- type: Web Service;
- build command: `bun install --frozen-lockfile`;
- start command: `bun run start`;
- health check path: `/health`;
- persistent disk mount: `/var/data`;
- a paid instance type that supports a persistent disk.

Create the Blueprint, if it does not already exist:

```text
https://dashboard.render.com/blueprint/new?repo=https://github.com/yangjingo/0xRIP
```

After deployment, copy the exact public service origin shown by Render, for example:

```text
https://0xrip-api-xxxx.onrender.com
```

Do not guess this hostname. Confirm the deployed API before configuring Vercel:

```powershell
$apiOrigin = 'https://0xrip-api-xxxx.onrender.com'
Invoke-RestMethod "$apiOrigin/health"
Invoke-RestMethod "$apiOrigin/api/roles"
```

The health endpoint must return a successful response, and `/api/roles` must return the bundled Role catalog.

## 2. Configure Vercel environments

Set the Render origin as `VITE_API_URL` for both Preview and Production. Do not append `/api` and do not include a trailing slash.

### Dashboard

Open **Vercel → 0xrip → Settings → Environment Variables** and add:

```text
Name:  VITE_API_URL
Value: https://0xrip-api-xxxx.onrender.com
Targets: Preview, Production
```

### CLI

From the repository root:

```powershell
$apiOrigin = 'https://0xrip-api-xxxx.onrender.com'
$apiOrigin | vercel env add VITE_API_URL preview
$apiOrigin | vercel env add VITE_API_URL production
vercel env ls
```

If the variable already exists, update it instead:

```powershell
$apiOrigin | vercel env update VITE_API_URL preview
$apiOrigin | vercel env update VITE_API_URL production
```

Environment changes only apply to new Vercel deployments. Always redeploy after changing `VITE_API_URL`.

## 3. Release a version

Use semantic versions while the product is pre-1.0:

- patch, such as `0.4.1`: fixes without a new product capability;
- minor, such as `0.5.0`: a new capability or meaningful architecture change.

Update `package.json` and move the completed Changelog entries under the matching version heading. Then run the release gate:

```powershell
bun install --lockfile-only
bun run check
bun run test:persistence
bun run test:visual
git diff --check
```

Commit and push only after every check passes:

```powershell
git add .
git commit -m "release: v0.4.0"
git tag v0.4.0
git push origin main
git push origin v0.4.0
```

Replace `0.4.0` with the version being released. Do not commit `.env`, `.vercel/`, SQLite files, or `.rip/` data.

## 4. Deploy to Vercel

Create a Preview first:

```powershell
vercel deploy . -y
```

Vercel prints a unique Preview URL. Validate that build before changing Production. A CLI deployment without `--prod` is a Preview and does not replace the production domain.

After the Preview is accepted, publish Production explicitly:

```powershell
vercel deploy . --prod -y
```

Useful read-only checks:

```powershell
vercel ls 0xrip
vercel inspect <deployment-url>
vercel env ls
```

## 5. Acceptance checks

Verify the following in the deployed browser application:

1. The WebGL world loads without a blank canvas or browser console error.
2. The arrival state reports 12 bundled Role NPCs.
3. The terminal is closed initially and appears at the bottom only after selecting an Agent or opening the TTY console.
4. Clicking an NPC opens the channel for that exact Role.
5. A message produces incremental SSE output instead of appearing as one completed block.
6. Refreshing the page preserves grave identities and evolving memory through the Render-backed SQLite database.
7. `https://<render-origin>/health` continues to return a successful response.

Do not use a live model call as the only health check. It consumes provider quota and mixes provider availability with deployment health.

## 6. Common failures

### The world loads but reports zero Agents

`VITE_API_URL` is missing, contains `/api`, points to `localhost`, or was changed without a new deployment.

```powershell
vercel env ls
vercel deploy . -y
```

### Browser requests target `localhost:8000`

The Vite bundle was built without `VITE_API_URL`. Add the variable to the same Vercel environment being deployed, then create a fresh deployment.

### Render returns 404

Confirm the service URL in the Render Dashboard. Do not infer it from the service name. Also confirm that the service is a public Web Service and that `/health` is the configured health path.

### Render deploy fails its health check

Confirm the API binds to `0.0.0.0` and uses Render's `PORT`. Inspect the latest Render deploy logs before retrying.

### Agent responds with a provider error

Check Render's environment values:

```text
PI_PROVIDER=minimax-cn
PI_MODEL=MiniMax-M2.7
PI_API_KEY=<configured secret>
```

Restart or redeploy the Render service after updating the provider configuration. Never expose the API key through a `VITE_` variable; every `VITE_` value is browser-visible.

### Data disappears after a backend redeploy

Confirm the disk is attached at `/var/data` and both `RIP_DATA_DIR` and `RIP_DB_PATH` point into that mount. Render's ordinary service filesystem is ephemeral; SQLite must remain on the persistent disk.

### Preview works but Production does not

Vercel stores Preview and Production variables separately. Confirm `VITE_API_URL` exists in both targets and redeploy Production after the variable is added.

## 7. Rollback

For a frontend-only regression, use the Vercel Deployment page to promote a previously working deployment or redeploy its Git commit.

For a backend regression, roll Render back to a known working deploy. Do not delete or recreate the persistent disk during rollback. If the release includes an additive SQLite migration, verify compatibility before rolling application code backward.

## Official references

- [Vercel environments](https://vercel.com/docs/deployments/environments)
- [Vercel environment variables](https://vercel.com/docs/environment-variables)
- [Vercel CLI environment commands](https://vercel.com/docs/cli/env)
- [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
- [Render Blueprint specification](https://render.com/docs/blueprint-spec)
- [Render health checks](https://render.com/docs/health-checks)
- [Render persistent disks](https://render.com/docs/disks)
