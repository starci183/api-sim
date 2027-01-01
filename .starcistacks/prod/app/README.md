# Production stack

The simulator runs on Docker Swarm behind the shared Traefik of the server; this stack publishes no port and holds no certificate.

| Service | What it does | Public name |
| --- | --- | --- |
| `web` | The screens. It forwards `/_sim` to the api. | `api-sim.starci.org` |
| `api` | Sign-in, the control API, and one port for each simulated vendor (4911 to 4926). | `api.api-sim.starci.org`, and `<vendor>.api-sim.starci.org` for each of `sepay`, `meta`, `google`, `tiktok`, `zalo`, `telegram`, `kiotviet`, `haravan`, `sapo`, `dynamics365`, `misa`, `booking`, `agoda`, `trip`, `traveloka`, `expedia` |
| `docs` | The documentation site `docs/guide`, built from this repository. | `doc.api-sim.starci.org` |
| `db` | PostgreSQL with the accounts, on the volume `db-data`. | none |
| `redis` | The pushes of the screens: a capped stream for each reader's topic, on the volume `redis-data`; reached by the `api` alone. | none |
| `storage` | The object store, S3 port only, on the volume `storage-data`. | `storage.api-sim.starci.org` |

- The simulation lives in the one `api` process and its volume `sim-data`, so `api` has one replica and an update stops the old one first. A short pause at each deploy is expected.
- Anybody can sign up, and is signed in at once (the owner, 2026-12-30): `AUTH_SIGNUP_ALLOWED` is not set. `none` closes sign-up, a comma-separated list keeps it to those addresses.
- Each person sees and changes only shops of their own. What changes the simulator for everybody is for the accounts of `SIM_OPERATORS`, which is not set yet: until the owner adds the ids of the operators to `stack.yaml`, nobody moves the clock or loads a world file.
- Webhooks go to the hosts listed in the sealed member `sim-webhook-hosts` and nowhere else.
- The screens follow `/_sim/stream` (server-sent events) through `web`, and scripts follow it at `api`. The route holds nothing back as it stands: the answer says `no-transform` and `X-Accel-Buffering: no`, and a heartbeat every 15 seconds stays under the 120 seconds after which `web` cuts a quiet call. Never put a `compress` or `buffering` middleware of Traefik on the routers of `web` and `api`, and keep any idle limit in front of them above 15 seconds.
- One service calls another by its alias `api-sim-prod-app-<service>`. A short name such as `api` also stands for other stacks on the shared `edge` network.

The all-zero image digests are placeholders; the deploy replaces them with the digests of the release.

| Command | Operation |
| --- | --- |
| prepare | The owner grants deploy access to the server, seals the secret members and adds the nineteen names, then `starci app stack prepare --env prod/app --execute` makes the external volumes. |
| doctor | Run `starci app stack prepare --env prod/app` (a dry run, read-only): docker, swarm, volumes, services, secrets, configs and the release pointers on the intended manager. |
| up | After preparation and review, run the manual stack-deploy workflow (Actions, deploy stack) on a release tag; it builds the images and runs `starci app stack deploy --env prod/app --image <service>=<repository>@sha256:<digest> --sha <sha> --execute`. A dry run is `starci app stack render --env prod/app` or `deploy --env prod/app` without `--execute`. |
| status | Run `starci app stack prepare --env prod/app`, or `starci app stack converge --env prod/app --since <ISO time>` to inspect desired and running replicas plus update state. |
| logs | Run `docker service logs api-sim-prod-app_api` on the manager; never include secret values in a receipt. |
| down | After the owner's removal decision, run `docker stack rm api-sim-prod-app`; persistent external volumes remain in owner custody. |
| verification | Run `starci app stack verify --env prod/app` (the journeys declared in `deploy.verify`); also confirm public TLS and a signed-in REST request before moving the release pointer. |

## Redis away

The `api` stays ready and answers as before; only the pushes wait. Open screens stay open and catch up when Redis is back; a screen opened meanwhile is sent to connect again. A webhook or a simulated act never fails because of it.

## Redis, its password and volume

The password is the sealed member `redis-password`, made on 2026-12-30 with `starci app secret set --env prod/app redis-password REALTIME_REDIS_PASSWORD --generate 32`. The volume `api-sim-prod-app-redis-data` is made by `starci app stack prepare --env prod/app --execute`, or on the manager with `docker volume create`.

## Owner actions before the first release

Every item is pending. Swarm initialization, provider URIs, DNS changes and key rotation are owner-run steps.

| Area | Required owner action and evidence |
| --- | --- |
| Swarm and placement | None. The stack runs on the manager of the existing Swarm (`node.role == manager`). |
| DNS | Add the nineteen names to the zone and keep the receipt in `.starcistacks/prod/app/infra/swarm/owner-actions.md`. |
| TLS | None. The shared Traefik issues the certificates; keep the receipt of the HTTPS check in `.starcistacks/prod/app/infra/swarm/owner-actions.md`. |
| Database | Provision `api-sim-prod-app-db-data` on the stateful node; the deploy's roles bootstrap (run as the superuser the db container holds) creates `core_owner`, `core_migrator`, `core_app` and `core_readonly` before the first migration, which then runs as `core_migrator` (`starci app db migrate --db-url-env DATABASE_URL --execute` connects as the migrator, never as the superuser). Record the recovery owner without copying credentials here. |
| Secret custody | Seal real values with `starci app secret set --env prod/app` at the declared `.starcistacks/prod/app/secrets/*.enc` paths, to the key of the server and its backup key; record their keys in `.starcistacks/prod/app/runtime/env/KEYS.md`. |
| External secrets | Materialize the sealed members in owner custody and create the `api-sim-prod-app-<member>-v1` external secret of each declared member. The API reads mounted files; rotation creates new versioned names before updating the model. |
| Public build configuration | Build the front end with its declared public site, API and GraphQL URLs. Public browser values stay outside sealed secret custody. |
| Immutable release | Replace the illustrative all-zero application digests in the manifest, model and `.starcistacks/prod/app/infra/swarm/releases/images.lock.yaml` with digests produced by the verified release. Store each rendered release under `/srv/api-sim/releases/<digest>`. Retain the last accepted record in `.starcistacks/prod/app/infra/swarm/releases/previous.yaml`, then move the current pointer and update `.starcistacks/prod/app/infra/swarm/releases/current.yaml` after verification. |
| Rollback | Retain the previous model and images, redeploy that model if convergence or health fails, and record the resulting convergence receipt. Database changes follow an expand/contract sequence. |
| Backup | Provision the off-host copies of the database exports (`starci app db dump`) and of the `storage-data` volume. The simulation needs none. Record the destination in `.starcistacks/prod/app/infra/swarm/recovery/restore-proof.md`. |
| Restore proof | Restore the database into isolated infrastructure, verify it, and attach a dated receipt to `.starcistacks/prod/app/infra/swarm/recovery/restore-proof.md`. No restore has been run. |

No host scheduler is installed. Scheduled application work belongs to the back-end scheduler or an explicitly declared replicated job.

Monitoring is opt-in: uncomment the `monitoring` block of the `prod/app` environment in `.starcistacks/application-stacks.yaml` to be scraped, probed and have logs kept by the server's shared monitoring stack (`starci vps up`). Without it the stack renders unchanged.
