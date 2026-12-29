# POD edge (Cloudflare Worker)

The one public address of POD (D-053): it serves the Angular build of `../Frontend` and passes `/api/*` on to the API
of `../Backend`, so the browser sees one origin. A Cloudflare Worker with static assets; nothing here deploys by
itself, and no Cloudflare account is needed to run or test it.

## What it does

| Request                                                                                                                                                | Answer                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A file of the build (`/main-….js`, `/ngsw-worker.js`, `/assets/…`)                                                                                     | The file, served by the platform without running the Worker. Cache headers: `../Frontend/public/_headers`.                                                                                                                                                                  |
| `/`, `/login`, `/register`, `/worlds`, `/ro-zero`, `/ro-zero/<tab>` (learn, practice, podi, opportunities, social; profile, the former social), `/map` | The app (`index.html`), 200, never cached.                                                                                                                                                                                                                                  |
| Any other address without a file extension                                                                                                             | The app with **404**: it shows its own not-found page.                                                                                                                                                                                                                      |
| A file that does not exist                                                                                                                             | 404, empty.                                                                                                                                                                                                                                                                 |
| `/api/*`                                                                                                                                               | Passed on to `API_ORIGIN` as sent, plus `x-origin-secret` (the proof the API asks for) and `x-client-ip` (the browser's address, for the API's rate limit). A client's own copies of these two headers are removed. 502 in the API's format when the API cannot be reached. |

A new page of the app must be added to `PAGES` in `src/router.ts` (and to `Frontend/README.md`), or it answers 404.

**Private preview** (`src/preview.ts`): where the secret `PREVIEW_KEY` is set, nothing above is answered to a browser
that has not given the key once, on the form the edge shows instead of the app. The key is exchanged for a cookie
(30 days) that does not hold it; changing the key shuts every browser out. Staging uses it so that nobody outside the
team can register (D-009). It is not the app's sign-in.

## Run it

Node.js `26.14.0` (`../.node-version`).

```powershell
npm ci                                  # once
Copy-Item .dev.vars.example .dev.vars   # once: a random ORIGIN_SECRET of 32 characters or more; never commit it
cd ../Frontend; npm run build; cd ../Edge   # the build the edge serves
npm run dev                             # http://localhost:8787, in Cloudflare's own runtime
```

`wrangler.jsonc` points `API_ORIGIN` at `http://127.0.0.1:4010`. Start an API there with the same secret, for
example the container:

```powershell
docker build -t pod-api ../Backend
docker run --rm -p 127.0.0.1:4010:8080 `
  -e NODE_ENV=development -e CORS_ORIGINS=http://localhost:8787 `
  -e DATABASE_URL=postgres://pod:<password>@host.docker.internal:5433/pod -e ORIGIN_SECRET=<the same secret> pod-api
```

(`host.docker.internal:5433` is the local database container of `../Backend/docker-compose.yml` as Docker Desktop
shows it to another container.)

## Staging (D-053)

`https://pod-edge-staging.pod-edge.workers.dev`: the environment `staging` of `wrangler.jsonc`, a private preview in
front of the Cloud Run service `pod-api` (project `pod-app-staging`, Frankfurt). The preview key and the edge secret
of this machine are in the git-ignored `../.env.staging`; ask the owner for the key.

**Staging deploys itself** (CD, `../.github/workflows/cd.yml`): every push to `main` applies the migrations, imports
the synthetic content, deploys the API, builds and publishes the app with the edge, and runs the offline test
against the live address. To try a branch on staging before merging, run the workflow for it (Actions, CD, Run
workflow); mind that its migrations are then applied for good. The workflow needs two repository
secrets: `CLOUDFLARE_API_TOKEN` (a Cloudflare API token from the "Edit Cloudflare Workers" template) and
`POD_PREVIEW_KEY`. It holds no Google password: Google trusts workflows of this repository
(Workload Identity Federation) to act as the service account `pod-deployer`.

The same by hand (needs `wrangler login`, and `gcloud auth login` for the API):

```powershell
# the app and the edge
cd ../Frontend; npm run build; cd ../Edge
npx wrangler deploy --env staging --secrets-file ../.env.staging

# the API: build, push, migrate with the same image, deploy
docker build -t europe-west3-docker.pkg.dev/pod-app-staging/pod/api:<tag> ../Backend
docker push europe-west3-docker.pkg.dev/pod-app-staging/pod/api:<tag>
docker run --rm -e DATABASE_URL=<Neon's direct address> -e CORS_ORIGINS=https://pod-edge-staging.pod-edge.workers.dev `
  europe-west3-docker.pkg.dev/pod-app-staging/pod/api:<tag> node scripts/migrate.ts
gcloud run deploy pod-api --project pod-app-staging --region europe-west3 `
  --image europe-west3-docker.pkg.dev/pod-app-staging/pod/api:<tag>
```

Migrations go first and must leave the running version working (add before you remove). Check a deployment with the
browser test of `../Frontend/playwright.live.config.ts`. Only synthetic or team accounts (D-009).

## Check it

```powershell
npm run check          # lint, typecheck and the tests of the rules (tests/router.test.ts)
npm run format:check
npm run build          # bundles against ../Frontend/dist without uploading anything (a dry run)
```

The browser test of the whole chain is in the frontend: `npm run e2e:edge` in `../Frontend` (the offline test of D-042
with the edge serving the build).

## Layout

```text
src/worker.ts     the entry: Cloudflare's runtime accepts only handlers among its exports
src/router.ts     the rules
src/preview.ts    the private preview's gate
tests/            Vitest, in Node (Request, Response and Headers are the same web standards there)
wrangler.jsonc    the Worker's configuration; .dev.vars holds this machine's secret
```

There is no production environment. One needs the owner's approval and the legal review of D-007 and D-009.
