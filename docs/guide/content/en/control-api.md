# Control API

Every path starts with `/_sim`, on the API port (`http://127.0.0.1:4901`) and also through the web app (`http://127.0.0.1:4900`). Every call except `GET /_sim/health` and `GET /_sim/pictures/<id>` needs `Authorization: Bearer <access token>`. An [access key](./mcp.md#make-a-key) may stand in place of the token at the doors a test needs, and opens only the shops it made ([end-to-end tests](./end-to-end.md)). Send JSON with `content-type: application/json`. `<vendor>` is `sepay`, `meta`, `google`, `tiktok`, `zalo` or `telegram`.

| Method and path                     | Body or query                                        | Effect                                                                                                                                      |
| ----------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /_sim/health`                  |                                                      | `{"status":"ok","version":...}` (no token)                                                                                                  |
| `GET /_sim/origins`                 |                                                      | Real address to simulator address table                                                                                                     |
| `GET /_sim/vendors`                 |                                                      | Vendors: address, mode, speed, webhook, and what each has at all: `hasApi`, `hasWebhook`, `webhookBy`, `accountForm`                                                                                                      |
| `GET /_sim/state/<vendor>`          |                                                      | Settings (keys in clear), `fields`, data, `deliveries`                                                                                      |
| `PUT /_sim/app/<vendor>`            | `{"webhookUrl"?, "values"?}`                         | Change webhook address and settings. Every value is a string                                                                                |
| `PUT /_sim/mode/<vendor>`           | `{"mode", "times"?, "errorKind"?}`                   | Change the [mode](./modes.md)                                                                                                               |
| `PUT /_sim/retry-speed/<vendor>`    | `{"speed": "real" \| "fast"}`                        | Retry speed                                                                                                                                 |
| `POST /_sim/reset`                  | `{"vendor"?, "shop"?}`                                    | Back to the loaded world or the sample data, keeping settings, tokens and webhook; the vendor's log lines go. Without `vendor`, the whole log, profiles and clock reset too |
| `GET /_sim/me`                      |                                                      | `{id, isOperator, isShared}`: your account id, whether you may change what everybody has, and whether everybody has the same shops |
| `GET /_sim/clock`                   |                                                      | `{now, offsetMs}`                                                                                                                           |
| `POST /_sim/clock`                  | `{"forwardMs": 0..31622400000}` or `{"reset": true}` | Move the clock and run what became due                                                                                                      |
| `GET /_sim/log`                     | filters, see [Log](#log)                             | Log; secrets masked, `limit` default 100, at most 2000                                                                                      |
| `GET /_sim/stream` | `only`, see [Live stream](#live-stream) | What changes, as it happens |
| `POST /_sim/deliveries/<id>/replay` |                                                      | Send one delivery again                                                                                                                     |
| `GET /_sim/profiles`                |                                                      | List profiles                                                                                                                               |
| `POST /_sim/profiles`               | `{"name", "email"?, "phone"?, "color"?}`             | Create a profile                                                                                                                            |
| `PATCH /_sim/profiles/<id>`         | as above                                             | Change a profile                                                                                                                            |
| `DELETE /_sim/profiles/<id>`        |                                                      | Delete a profile (at least one must remain)                                                                                                 |
| `POST /_sim/<vendor>/<action>`      | per action                                           | Do what a person does at the vendor; answers `{deliveryIds, result}`                                                                        |

The actions are listed on each vendor page. The calls under `/_sim/scenarios` are on the page [Stories](./scenarios.md#run-one-from-a-script).

## Shops

A call that is about one vendor takes `?shop=<id>`, and at SePay `&account=<bank account id>`. Without them it means the first shop, where everybody has the same shops; where [each person has their own](./server.md#who-sees-what) the shop must be named. This holds for `state`, `app`, `mode`, `retry-speed` and the actions; `vendors` and `log` take `shop`. What a shop is and what the file looks like: [shops](./shops.md).

| Method and path            | Body or query                                                                                   | Effect                                                                            |
| -------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `GET /_sim/shops`          | `only`                                                                                          | Your shops, the first one first; with `only` that shop alone                       |
| `POST /_sim/shops`         | `{"name", "places"?, "bankAccounts"?}`            | Add a shop: at most 10 in all, or 6 of one person where each has their own                                                            |
| `PATCH /_sim/shops/<id>`   | as above, all optional                                                                          | Change only the fields given. `bankAccounts` is the whole list                    |
| `DELETE /_sim/shops/<id>`  |                                                                                                 | Delete a shop with its data and keys (at least one must remain)                   |
| `GET /_sim/pictures/<id>`  |                                                                                                 | The picture whose id stands in `logo` or `cover` (no token: whoever has the address may see it; the id is random)                                  |
| `GET /_sim/world`          | `keys`                                                                                          | The present state as a [world file](./shops.md#the-world-file); `keys=true` adds keys |
| `POST /_sim/world`         | the file; `check=true` only reads it                                                            | Replace everything by the file, or refuse it whole and list the mistakes          |
| `POST /_sim/world/sample`  |                                                                                                 | Return to the built-in sample                                                     |

## Log

`GET /_sim/log` answers `{run, entries, last}`: the lines oldest first and the sequence to send as `after` on the next read. The server keeps the last 2000 lines, in memory. `run` is a text that changes at each start of the API, when the sequences begin again from 1: once it differs from the one you have, drop your lines and read again without `after`. Every parameter is optional and they narrow together.

| Parameter | Effect                                                                                                                                                   |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vendor`  | Only lines of one vendor                                                                                                                                 |
| `shop`    | Only lines of one shop. Each line names its shop; `""` when it belongs to none. The sequences then count the lines of that shop alone: keep one `last` for each `shop` you read |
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

## Live stream

`GET /_sim/stream` stays open and sends one server-sent event for each change, so a script need not poll. A frame says what changed, never what is in it: read the state or the log for that.

```sh
curl -N -H "Authorization: Bearer $TOKEN" "http://127.0.0.1:4901/_sim/stream?only=tiem-mau"
```

```text
id: 6f1c.12
data: {"type":"delivery","id":"dlv_1","vendor":"zalo","shop":"tiem-mau","stage":"sending","status":null,"durationMs":null,"attempt":1}
```

| `type`                      | When                                                                                               |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| `call`                      | Your app called a vendor: `method`, `path`, `status`                                               |
| `delivery`                  | A webhook moved on. `stage` is `sending` (before the request leaves), `answered`, `failed` or `waiting` for its next try |
| `state`                     | The data of a shop at a vendor changed; `what` names the action                                     |
| `clock`, `shops`, `settings` | The clock, the shops and people, or the settings of a vendor changed                               |

- Every frame has `vendor` and `shop`; an empty one means all of them. On a `call`, an empty `shop` means the credentials fit no shop.
- `only` is the id of one shop: the stream then carries its frames and those for every shop, and nothing of another.
- After a lost connection, send the last `id` as the `Last-Event-ID` header to get what you missed. Redis keeps the last 500 frames, for five minutes after you leave, also across a restart of the API and when you land on another copy of it. Still read the state again when you reconnect.
- While Redis is away the API answers as before and an open stream stays open; it goes on when Redis is back. If a frame could not be sent, the server closes the stream so that you reconnect and read the state.
- An event named `heartbeat` comes every 15 seconds. Ignore it.
- One account may hold 50 streams; one more ends the oldest.
- A proxy in front of the simulator must neither compress nor buffer this answer.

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

Do not run tests in parallel against the same shop at the same vendor: make [a shop for each](./end-to-end.md).

## Browser calls

Calls without an `Origin` still need the token. A browser on another site is refused (see [troubleshooting](./trouble.md)).
