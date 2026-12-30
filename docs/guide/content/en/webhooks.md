# Webhooks

## Set the address

This call needs `$TOKEN`, see [sign in from a script](./control-api.md#sign-in-from-a-script).

Each vendor has one webhook address, set on the **Settings** tab of the vendor's page (**Webhook address**) or with:

```sh
curl -H "Authorization: Bearer $TOKEN" -X PUT http://127.0.0.1:4901/_sim/app/sepay \
  -H 'content-type: application/json' \
  -d '{"webhookUrl":"http://127.0.0.1:3000/webhooks/sepay"}'
```

With several [shops](./shops.md), each has its own address: add `?shop=<id>`, and at SePay `&account=<bank account id>`.

Send an empty string to clear it. With no address nothing is sent.

If api-sim runs in Docker (way 1), `127.0.0.1` is the container itself. Use `http://host.docker.internal:3000/...`.

Google is the exception: notices go to the `address` your app gives when it creates a watch channel.

## Which hosts may receive

- A real vendor host never receives.
- A host that resolves to a loopback address may receive.
- Any other host must be listed in `SIM_WEBHOOK_HOSTS` (comma separated).
- With `SIM_VENDOR_DOMAIN` set (a public installation), **only** listed hosts receive, loopback included. The server does not send to itself unless the operator lists it.

The address is checked when saved and again when sending. Redirects are not followed. It must be `http://` or `https://` with no user name.

## How each vendor signs

The signature covers the **exact bytes** of the request body. Verify it on the raw body, before parsing JSON.

| Vendor   | Header                                                    | Computation                                                                                             |
| -------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| SePay    | `authorization: Apikey <webhookApiKey>`                   | Default (`authMode=apikey`). The body is not signed.                                                    |
| SePay    | `x-sepay-signature: sha256=<hex>` and `x-sepay-timestamp` | With `authMode=hmac`: HMAC-SHA256(`webhookSecret`, `<timestamp>.` + body). Timestamp in seconds.        |
| Meta     | `x-hub-signature-256: sha256=<hex>`                       | HMAC-SHA256(`appSecret`, body). Non-ASCII characters in the body are written as `\uXXXX`.               |
| TikTok   | `tiktok-signature: t=<seconds>,s=<hex>`                   | HMAC-SHA256(`clientSecret`, `<seconds>.` + body).                                                       |
| Zalo     | `x-zevent-signature: mac=<hex>`                           | Plain SHA-256 (not HMAC) of `appId` + body + the `timestamp` in the body + `oaSecretKey`.               |
| Booking.com | `authorization: Bearer <token>` or `authorization: Basic ...` | See [Booking.com](./vendors/booking.md). The body is not signed. |
| Telegram | `x-telegram-bot-api-secret-token: <webhookSecretToken>`   | Not a signature: the value your app gave as `secret_token` in `setWebhook`. No header when it is empty. |
| Agoda    | no signature; `authorization: Bearer <token>` with `hookTokenUrl` | See [Agoda](./vendors/agoda.md). |
| Expedia  | HMAC-SHA256: `x-eg-notification-signature-v2` | See [Expedia](./vendors/expedia.md). |
| Traveloka | `authorization: Basic ...` when set | See [Traveloka](./vendors/traveloka.md). The body is not signed. |
| Trip.com | `code: <partnerCode>`, `Basic` or nothing | See [Trip.com](./vendors/trip.md). The body is not signed. |
| KiotViet | `x-hub-signature: sha256=<hex>` | HMAC-SHA256 of the body with the `Secret` of the registration. Key form, encoding and prefix are assumed and can be changed in the settings. |
| Haravan | `x-haravan-hmacsha256` | base64 HMAC-SHA256 of the body, by `webhookSecret`, or by `appSecret` once the app subscribed. |
| Sapo | Not signed | Sapo publishes no signature. `signWebhooks` turns on an assumed one. |
| Dynamics 365 | the header or query pair you set (`webhookAuth`) | Not a signature: Dataverse signs nothing; it sends the key or header you registered |
| Google   | Not signed                                                | There is no body. Recognise the notice by `x-goog-channel-token`.                                       |

SePay with `authMode=none` sends no authentication header. Zalo with `signaturePrefix=false` drops the `mac=` part.

Meta does not send the old SHA-1 header.

The body is built once and stays the same on retries. The time inside a signature is the real time of sending, not the simulated clock.

Verify a Meta signature in Node:

```js
const mac = createHmac("sha256", appSecret).update(rawBody).digest("hex")
const ok = request.headers["x-hub-signature-256"] === `sha256=${mac}`
```

## Retries

When your app answers wrongly, the simulator retries on the vendor's schedule. The schedules of Meta, TikTok, Google and Telegram are **guesses**.

| Vendor   | Counts as received                       | Timeout    | Retry schedule                                    |
| -------- | ---------------------------------------- | ---------- | ------------------------------------------------- |
| SePay    | 200 or 201 with JSON `{"success": true}` | 30 seconds | 1, 1, 2, 3, 5, 8, 13 minutes (published)          |
| Meta     | 200                                      | 5 seconds  | 1s, 1 min, 5 min, 15 min, 1h, 4h, 10h, 20h        |
| Google   | 102, 200, 201, 202, 204                  | 10 seconds | 10s, 1 min, 5 min, 30 min, 1h                     |
| TikTok   | 200                                      | 10 seconds | 1, 5, 30, 120, 360, 720, 1440, 1440 minutes       |
| Zalo     | Any 2xx                                  | 2 seconds  | 30s, 5 min, 15 min, 30 min, 1h                    |
| Booking.com | 200 | 10 seconds | 1, 5, 30 minutes |
| Telegram | Any 2xx                                  | 60 seconds | 10s, 30s, 1 min, 2 min, 5 min, 10 min, 30 min, 1h |
| Agoda    | 2xx without `<errors`                    | 5 seconds  | 15s, 30s, 45s                                      |
| Expedia  | `200`                                    | 10 seconds | 60s, then doubling to 3840s                        |
| Traveloka | 200 with XML `Success` or `Errors` | 10 seconds | 1, 5 min (guess) |
| Trip.com | 200 with a JSON `status` | 10 seconds | 1, 5, 15 min (guess) |
| KiotViet | 200 | 5 seconds | 1 min, 10 min (guess); 400, 401, 403, 404, 405 stop |
| Haravan | 200 | 5 seconds | 19 retries (the spacing is the simulator's own) |
| Sapo | Any 2xx | 5 seconds | No retry |
| Dynamics 365 | Any 2xx | 60 seconds | one, 60s later, only after 502, 503 or 504 |

Notes:

- SePay: connection failures and timeouts are always retried. A non-2xx answer is retried only with `retryOnServerError=true`. A 200 with the wrong body is a failure and is not retried.
- Google: only 500, 502, 503, 504, connection failures and timeouts are retried.
- Zalo: only connection failures and timeouts are retried. A retry carries the `num_retry` header.
- Telegram: any answer that is not 2xx, connection failures and timeouts are retried. A method named in a 2xx answer is carried out ([details](./vendors/telegram.md#updates)).
- The simulator never unsubscribes your webhook after repeated failures.

Switch to fast speed (every delay divided by 60):

```sh
curl -H "Authorization: Bearer $TOKEN" -X PUT http://127.0.0.1:4901/_sim/retry-speed/sepay \
  -H 'content-type: application/json' -d '{"speed":"fast"}'
```

## Simulated clock

Retry schedules run on the simulated clock. Move it forward instead of waiting:

```sh
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/clock \
  -H 'content-type: application/json' -d '{"forwardMs":3600000}'
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/clock \
  -H 'content-type: application/json' -d '{"reset":true}'
```

## Replay and copies

- Each delivery has an id `dlv_...`. Read it from `GET /_sim/state/<vendor>`. The last 200 deliveries per vendor are kept.
- Replay: `POST /_sim/deliveries/<id>/replay`. Same bytes, signature computed again.
- To test duplicate handling use the [`duplicate` mode](./modes.md): the webhook is sent twice.
- Queued retries are not saved. After a restart, unfinished deliveries become `failed`.
