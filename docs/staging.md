# Staging and PR previews

Staging is a second Coolify project, `GameNode Staging`, that shares the VPS but
nothing else. It has its own Docker network (`gamenode-staging`), its own MySQL
and Redis, and its own API. Production lives in the `GameNode` project on the
`gamenode` network; no staging resource joins that network, and no staging
deployment touches a production UUID, database or volume.

| Resource       | Coolify name                       | URL                                | Size                          |
| -------------- | ---------------------------------- | ---------------------------------- | ----------------------------- |
| Web site       | `gamenode-staging-web`             | https://staging.gamenode.app       | 320 MB / 0.25 CPU             |
| Web PR preview | preview of `gamenode-staging-web`  | https://pr-\<number\>.gamenode.app | inherited                     |
| API            | `gamenode-staging-api`             | https://staging-api.gamenode.app   | 2 GB / 1 CPU (see migrations) |
| Database       | `gamenode-staging-mysql`           | internal only                      | 768 MB / 0.5 CPU              |
| Redis          | `gamenode-staging-redis` (service) | internal only                      | 96 MB                         |

Every preview shares the same staging API and database. Only the web image tag
differs per pull request.

The Redis service is a Compose service instead of a managed database on purpose:
the API builds its BullMQ, throttler and health connections from host and port
only, so it cannot authenticate, and a managed Redis always gets a password.

## How a preview is produced

`.github/workflows/staging.yml` builds the web image with `APP_ENV=staging`,
which makes `apps/web/Dockerfile` copy `apps/web/.env.staging` into the image as
`.env.production`. `NEXT_PUBLIC_*` values are baked in at build time, so this is
the only thing that decides which API and database a preview talks to.

On `pull_request` (opened/synchronize/reopened, same repository only):

1. build `lamarcke/game-node-web:pr-<number>-<commit>`;
2. `scripts/staging-preview.cjs open` creates or updates the Coolify preview for
   that PR with `docker_tag` set to that image and waits for the deployment;
3. the preview is served at `https://pr-<number>.gamenode.app`;
4. one comment on the pull request carries that link: it is created on the first
   deploy, edited on every later push (no new comments) and marked as removed
   when the pull request closes.

On `pull_request` closed, the job deletes the preview and its container.
On `push` to `main`, the same image is built as `staging-<commit>` and deployed
to https://staging.gamenode.app.

Pull requests from forks are skipped: they get no secrets, and their commit is
not guaranteed to produce an image under our Docker Hub namespace.

## Repository configuration

Add the `staging` GitHub environment (Settings → Environments) with:

- variable `COOLIFY_STAGING_WEB_APP_UUID` = `ewrgxnsuiqfkw1pdtiqdu7tx`;
- variable `COOLIFY_STAGING_API_APP_UUID` = `4xlgtsi7uzavzolofpdua7ot`;
- the repository secrets already used by releases: `DOCKER_USERNAME`,
  `DOCKER_PASSWORD`, `COOLIFY_URL`, `COOLIFY_TOKEN`.

The Coolify token needs `write` (create/update the preview and set the image
tag) and `deploy` (deploy it).

## Migrations

The staging API runs `NODE_OPTIONS=--max-old-space-size=1024 pnpm migration:run`
as its Coolify pre-deployment command, against the staging database only.
TypeORM loads every entity and migration through `ts-node`, which needs about
1 GB and several minutes on one CPU, so the API application keeps a 2 GB
cgroup ceiling; its heap stays capped at 256 MB at runtime. Expect every API
deployment to take a few minutes longer than the container start itself.

Coolify skips the pre-deployment command when the application has no running
container yet, so the first deployment of a brand new environment starts the API
on an empty schema: deploy it once more to apply the migrations.

## Staging API updates

The staging API runs the published `lamarcke/game-node-server` image and follows
the server's `main` branch. `scripts/staging-api.cjs sync` reads the newest
commit tag on Docker Hub, sets it as `docker_registry_image_tag`, deploys and
waits for `/v1/health`. It runs:

- on every push to `main` of this repository, next to the staging web build;
- every 30 minutes (`schedule`), so a server-only change reaches staging without
  waiting for a clients commit;
- on demand through `workflow_dispatch`.

The job is a no-op while staging already runs the newest image. The newest
published tag is a commit the server pipeline deployed to production, so staging
never runs a server commit that production skipped. A failed deployment
(including an unhealthy API) restores the previous tag, so the next run retries
instead of leaving Coolify pinned to a broken build; the pre-deployment command
applies that commit's migrations to the staging database first.

Previews cannot move the API: the `staging-api` job ignores `pull_request`
events, so a pull request only changes its own web image.

## DNS

Previews use one-level subdomains (`pr-<number>.gamenode.app`) because the
Cloudflare wildcard certificate only covers `*.gamenode.app`; two-level names
such as `pr-1.staging.gamenode.app` fail the Cloudflare TLS handshake.

The existing `*.gamenode.app` wildcard already reaches the origin, so no DNS
record has to be created for `staging`, `staging-api` or `pr-*` hosts: Traefik
answers `503` for a host without a router and serves the container as soon as
one exists. Each host gets its own Let's Encrypt certificate through the
server's `letsencrypt` resolver.

## Known gaps

- **Sign-in** uses its own Google OAuth client (configured on
  `gamenode-staging-api`), whose only authorized redirect URI is
  `https://staging-api.gamenode.app/v1/auth/callback/google`. Discord and X are
  still placeholders: their buttons fail until dedicated clients are registered
  with `.../callback/discord` and `.../callback/twitter`.
- **Uploads** are disabled: `S3_*` values are placeholders so nothing is written
  to the production bucket. Reading public media from the production CDN is not
  wired either (`NEXT_PUBLIC_S3_BUCKET_URL` is empty).
- **Search** uses the production read-only search endpoint
  (`https://search.gamenode.app`), as agreed. Everything else is isolated.
- No worker, Manticore or blog CMS in staging: crons, background jobs, blog
  pages and server-side search indexing degrade or stay empty.

## Health checks

Docker health checks on the staging apps must target `127.0.0.1`, not
`localhost`: on the Alpine images `localhost` resolves to `::1` while Node
listens on IPv4, and Coolify reports the container as unhealthy.
