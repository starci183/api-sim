# api-sim

<!-- >>> starci managed block >>> -->

[![CI](https://github.com/starci183/api-sim/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/starci183/api-sim/actions/workflows/ci.yml)
[![Codecov](https://codecov.io/gh/starci183/api-sim/branch/main/graph/badge.svg)](https://codecov.io/gh/starci183/api-sim)
[![Quality Gate](https://sonar.api-sim.example.invalid/api/project_badges/measure?project=api-sim&metric=alert_status)](https://sonar.api-sim.example.invalid/dashboard?id=api-sim)
[![Dependabot](https://github.com/starci183/api-sim/actions/workflows/dependabot/dependabot-updates/badge.svg)](https://github.com/starci183/api-sim/actions/workflows/dependabot/dependabot-updates)

<!-- <<< starci managed block <<< -->

A local simulator of the SePay, Meta, Google, TikTok, Zalo, Telegram, KiotViet, Haravan, Sapo, MISA AMIS, Dynamics 365, Booking.com, Agoda, Expedia, Trip.com and Traveloka APIs, with their webhooks and screens, to test an integration without touching the real service. All data is invented.

## Overview

### Run it (Docker only)

```sh
docker compose -f .starcistacks/dev/app/infra/compose/local.yaml up --build --wait
```

Then open `http://127.0.0.1:4900`. Sign up with an email and a password: the account works at once, no mail is sent. `down` in place of `up --build --wait` stops it; `down --volumes` also erases its accounts, data and keys.

| Port (127.0.0.1) | What answers                                                                      |
| ---------------- | --------------------------------------------------------------------------------- |
| 4900             | web screens                                                                       |
| 4901             | API, and the control API under `/_sim`                                            |
| 4911 to 4919     | the vendors: SePay, Meta, Google, TikTok, Zalo, Telegram, KiotViet, Haravan, Sapo |
| 4920 to 4921     | the vendors: Dynamics 365, MISA AMIS                                              |
| 4922 to 4926     | the vendors: Booking.com, Agoda, Trip.com, Traveloka, Expedia                     |
| 4990, 4993, 4994 | PostgreSQL, storage, storage console                                              |

The control API needs an account, except `GET /_sim/health`. A test program signs in at `POST /auth/login` (header `Origin: http://localhost:4900`) and sends `Authorization: Bearer <accessToken>` with every call.

`AUTH_SIGNUP_ALLOWED` says who may sign up: unset, anyone; `none`, nobody; or a comma-separated list of addresses. Google and GitHub sign-in follow it: with a list they let in only its addresses, with `none` they are off.

`SIM_OPERATORS` says who may change what everybody has, the clock or a whole world file: account ids with commas between them. Unset, each person has shops of their own and nobody is an operator; the local stacks set `everyone`, so all accounts share one set of shops.

A webhook to an application on your computer goes to `host.docker.internal`. The secrets are generated at the first start into Docker volumes; git holds none.

## Stack

NestJS, Next.js, PostgreSQL and S3-compatible storage, run with Docker.

## Repository layout

- `be/`: the NestJS API: sign-in, the control API, what a vendor declares (`modules/platform/simulation-vendor`), the engine that runs it (`modules/platform/simulation`) and one domain module per vendor.
- `fe/`: the Next.js web app.
- `db/`: forward-only SQL migrations.
- `.starcistacks/`: environment declarations and the compose files.

## Development

Node 22.13 or newer, Docker, `sops` and `age`. The database and storage run in Docker, the API and the web app natively, on the same ports:

```sh
npm ci
npx starci app secret init --env dev/app --execute   # once: makes and seals the dev keys
npx starci app stack up --env dev/app --execute
```

Without `--execute` the command only prints its plan. `npx starci app stack down --env dev/app --execute` stops it and keeps data and keys. Open the web app as `http://localhost:4900`.

Checks: `npm test`, `npm run typecheck`, `npm run lint`, `npx starci app check`.

## Work

The app's records and environment declarations are under `.starcistacks/`; the guide is `docs/guide` (Vietnamese and English), with the plan and the vendor scope on its last page (`docs/guide/content/vi/plan.md`, `docs/guide/content/en/plan.md`).

## License

MIT, see `LICENSE`.
