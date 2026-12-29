# Control API

Every path starts with `/_sim`, on the API port (`http://127.0.0.1:4901`) and also through the web app (`http://127.0.0.1:4900`). Every call except `GET /_sim/health` needs `Authorization: Bearer <access token>`. Send JSON with `content-type: application/json`. `<vendor>` is `sepay`, `meta`, `google`, `tiktok`, `zalo` or `telegram`.

| Method and path                     | Body or query                                        | Effect                                                                                                                                      |
| ----------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /_sim/health`                  |                                                      | `{"status":"ok","version":...}` (no token)                                                                                                  |
| `GET /_sim/origins`                 |                                                      | Real address to simulator address table                                                                                                     |
| `GET /_sim/vendors`                 |                                                      | Vendors: address, mode, speed, webhook                                                                                                      |
| `GET /_sim/state/<vendor>`          |                                                      | Settings (keys in clear), `fields`, data, `deliveries`                                                                                      |
| `PUT /_sim/app/<vendor>`            | `{"webhookUrl"?, "values"?}`                         | Change webhook address and settings. Every value is a string                                                                                |
| `PUT /_sim/mode/<vendor>`           | `{"mode", "times"?, "errorKind"?}`                   | Change the [mode](./modes.md)                                                                                                               |
| `PUT /_sim/retry-speed/<vendor>`    | `{"speed": "real" \| "fast"}`                        | Retry speed                                                                                                                                 |
| `POST /_sim/reset`                  | `{"vendor"?}`                                        | Back to sample data, keeping settings and webhook; the vendor's log lines go. Without `vendor`, the whole log, profiles and clock reset too |
| `GET /_sim/clock`                   |                                                      | `{now, offsetMs}`                                                                                                                           |
| `POST /_sim/clock`                  | `{"forwardMs": 0..31622400000}` or `{"reset": true}` | Move the clock and run what became due                                                                                                      |
| `GET /_sim/log`                     | filters, see [Log](#log)                             | Log; secrets masked, `limit` default 100, at most 2000                                                                                      |
| `POST /_sim/deliveries/<id>/replay` |                                                      | Send one delivery again                                                                                                                     |
| `GET /_sim/profiles`                |                                                      | List profiles                                                                                                                               |
| `POST /_sim/profiles`               | `{"name", "email"?, "phone"?, "color"?}`             | Create a profile                                                                                                                            |
| `PATCH /_sim/profiles/<id>`         | as above                                             | Change a profile                                                                                                                            |
| `DELETE /_sim/profiles/<id>`        |                                                      | Delete a profile (at least one must remain)                                                                                                 |
| `POST /_sim/<vendor>/<action>`      | per action                                           | Do what a person does at the vendor; answers `{deliveryIds, result}`                                                                        |

The actions are listed on each vendor page. The calls under `/_sim/scenarios` are on the page [Stories](./scenarios.md#run-one-from-a-script).

## Log

`GET /_sim/log` answers `{run, entries, last}`: the lines oldest first and the sequence to send as `after` on the next read. The server keeps the last 2000 lines, in memory. `run` is a text that changes at each start of the API, when the sequences begin again from 1: once it differs from the one you have, drop your lines and read again without `after`. Every parameter is optional and they narrow together.

| Parameter | Effect                                                                                                                                                   |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vendor`  | Only lines of one vendor                                                                                                                                 |
| `kind`    | Only `api`, `webhook` or `control` lines                                                                                                                 |
| `q`       | Only lines whose `target` holds this text, at most 200 characters. Case, accents and outer spaces do not count; `%`, `_` and `\` are ordinary characters |
| `failed`  | `true`: only failed lines, meaning a named `failure`, no answer (`status` is null) or a status of 400 or more                                            |
| `after`   | Only lines after this sequence, oldest first                                                                                                             |
| `before`  | Only lines before this sequence                                                                                                                          |
| `limit`   | At most this many, 100 when absent                                                                                                                       |

Without `after` you get the newest matching lines. To read older ones, send `before` with the sequence of the first line you have, until `entries` is empty. To read newer ones, send `after` with `last`. New lines get higher sequences, also after a reset, so neither way skips or repeats a line. Only the target is searched, never headers or bodies.

```sh
curl -H "Authorization: Bearer $TOKEN" "http://127.0.0.1:4901/_sim/log?q=transfers&failed=true&limit=50"
```

## Sign in from a script

You need an account ([how](./start.md#sign-up-and-sign-in)). Put the email and password in environment variables such as `SIM_EMAIL` and `SIM_PASSWORD` (your names); never commit them.

```sh
TOKEN=$(curl -s -X POST http://127.0.0.1:4901/auth/login \
  -H 'Origin: http://localhost:4900' -H 'content-type: application/json' \
  -d "{\"email\":\"$SIM_EMAIL\",\"password\":\"$SIM_PASSWORD\"}" \
  | node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).accessToken')
```

- The `Origin` header is required on `/auth/login` and must be the web address. `/_sim` calls with a Bearer token do not need it.
- The token lives 15 minutes (`expiresIn` in the answer). Sign in again when it expires.
- Sign-in is limited to 30 calls a minute, so reuse the token.

## Profiles

- `name` is 1 to 60 characters.
- `email`: only the part before `@` is kept; the domain is always `@example.test`.
- `phone`: a Vietnamese number; `0900000009` becomes `84900000009`.
- `color`: `red`, `orange`, `amber`, `green`, `teal`, `blue`, `violet`, `pink`.

## Use it in a test

```sh
# 1. Start clean
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/reset -H 'content-type: application/json' -d '{}'
# 2. Cause an event
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/sepay/transfers -H 'content-type: application/json' \
  -d '{"amount":150000,"content":"DH1003 thanh toan"}'
# 3. Read the delivery state
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/sepay
```

The data is shared: do not run tests in parallel against the same vendor.

## Browser calls

Calls without an `Origin` still need the token. A browser on another site is refused (see [troubleshooting](./trouble.md)).
