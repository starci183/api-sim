# Run it locally

There are two ways. Way 1 needs only Docker. Way 2 is for people who change the code.

## Way 1: Docker only

```sh
docker compose -f .starcistacks/dev/app/infra/compose/local.yaml up --build --wait
```

This starts the database, storage, API and web app. Secrets are generated at the first start and stay in Docker volumes.

- Stop: use `down` in place of `up --build --wait`.
- Also erase accounts, data and keys: `down --volumes`.

## Way 2: the StarCi dev environment

This is for people who change the code. You need Node 22.13 or newer, Docker, `sops` and `age`. `npx starci app stack doctor --env dev/app` tells what your machine lacks and which ports are busy.

```sh
npm ci
npx starci app secret init --env dev/app --execute   # once: makes and seals the dev keys
npx starci app stack up --env dev/app --execute
```

The database and storage run in Docker. The API and web app are built and run on your machine; add `--watch` to reload on code changes. The ports are the same as in way 1. It prints the addresses when ready; open the web app as `http://localhost:4900`.

- See the plan without running anything: leave out `--execute`.
- State and logs: `npx starci app stack status --env dev/app`, `npx starci app stack logs --env dev/app --service api`.
- Stop: `npx starci app stack down --env dev/app --execute`. Data and keys are kept.

`.sops.yaml` names the public key that seals the dev environment. If you do not hold the matching private key and only want to use the simulator, choose way 1.

## Ports

Everything listens on `127.0.0.1`.

| Port       | What answers                                               |
| ---------- | ---------------------------------------------------------- |
| 4900       | Web screens                                                |
| 4901       | API, including the [control API](./control-api.md) `/_sim` |
| 4911       | SePay                                                      |
| 4912       | Meta                                                       |
| 4913       | Google                                                     |
| 4914       | TikTok                                                     |
| 4915       | Zalo                                                       |
| 4916       | Telegram                                                   |
| 4917 | KiotViet |
| 4918 | Haravan |
| 4919 | Sapo |
| 4920       | Dynamics 365                                               |
| 4990       | PostgreSQL                                                 |
| 4993, 4994 | Storage and its console                                    |

Every `/_sim` call except `/_sim/health` needs the token of an account (see the [control API](./control-api.md#sign-in-from-a-script)). The vendor ports need no api-sim account, so do not expose them to an outside network.

## Sign up and sign in

1. Open <http://localhost:4900>, press the button that opens the tool to reach sign-in, then choose sign up.
2. Enter an email and a password (at least 8 characters). This account belongs to api-sim only, so use a password you use nowhere else.
3. Submit the form. The account works at once and you are signed in. The screens are in Vietnamese; English is under `/en`.

- An email has one account. Signing up with it again is refused.
- A lost password cannot be reset. If you lose it, sign up with another email.
- api-sim does not check that an email is yours. If the server offers Google sign-in and the real owner of the email comes in that way, the account is theirs: the password, the sessions and the access keys made before are revoked.

`AUTH_SIGNUP_ALLOWED` limits who may sign up: empty means anyone, `none` closes sign-up, anything else is a comma-separated list of emails. With a list, Google and GitHub sign-in let in only those emails; with `none` they are off.

## Choose a profile

A profile is a sample person who plays the customer in the simulation. After sign-in, if you have no profile chosen, you land on the profiles page. Press **Chọn** (choose) on a sample profile, or **Tạo hồ sơ** (create a profile).

The five sample profiles have the ids `p-an`, `p-binh`, `p-chi`, `p-dung` and `p-em`.

## Quick check

```sh
curl http://127.0.0.1:4901/_sim/health
```

The answer contains `"status":"ok"`.

Next: [point your app at it](./connect.md).
