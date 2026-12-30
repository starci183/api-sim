# Sapo

Simulates the admin API of one Sapo store (at Sapo: `https://<store>.mysapo.net/admin/...`): store, orders, transactions, products, customers, private app, OAuth and webhooks made by calls.

Local address: `http://127.0.0.1:4919`. Public: `https://sapo.api-sim.starci.org`.

## The base address of each shop

At Sapo every store has a host of its own. Here the base address of a shop is **Sapo's address plus the shop's id**, such as `http://127.0.0.1:4919/tiem-mau`. An app keeps it in place of `https://<store>.mysapo.net` and calls `/admin/...` as usual. `/admin/...` without the id works too, since the key of a call already says which shop it is. A path naming one shop with the key of another is refused.

Each shop has an account of its own here: name, logo, phone and the domain `<shop id>.mysapo.net`. The domain tells shops apart, and no two share one. The call that reads the shop answers these values; the domain is not the address to call.

## Setup

| Key            | Meaning                                                 |
| -------------- | ------------------------------------------------------- |
| `apiKey`       | API key of the private app                              |
| `apiSecret`    | API secret of the private app (HTTP Basic `key:secret`) |
| `clientId`     | Client id of the OAuth app                              |
| `clientSecret` | Secret of the OAuth app                                 |
| `signWebhooks` | Sign webhooks as assumed (default **off**, see below)   |

A private app needs no approval from Sapo. An OAuth app is registered in the partner portal; the pages do not say whether it is approved. No sandbox is documented.

## Sign-in and permission

- **Private app:** `Authorization: Basic base64(apiKey:apiSecret)`, or `http://apiKey:apiSecret@127.0.0.1:4919/admin/orders.json`.
- **OAuth:** open `GET /tiem-mau/admin/oauth/authorize?client_id=<clientId>&scope=read_orders,write_orders&redirect_uri=<url>`. Allowing returns to `redirect_uri` with `code`, `store`, `timestamp`, `hmac`. `hmac` is base64 HMAC-SHA256 (key `clientSecret`) over the other parameters as `key=value`, sorted, joined with `&`. Trade the code at `POST /admin/oauth/access_token` with `client_id`, `client_secret`, `code` (form or JSON); the `access_token` never expires and goes in `X-Sapo-Access-Token`.

Scopes: `read_orders`, `write_orders`, `read_customers`, `write_customers`, `read_products`. `write_x` includes `read_x`.

## Calls

| Call                                                                                                        | Notes                                                                                                                                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /admin/store.json`                                                                                     |                                                                                                                                                                                                                                                           |
| `GET /admin/orders.json`, `/count.json`, `/{id}.json`, `/{id}/transactions.json`                            | `status` defaults to **open**, also `closed`, `cancelled`, `any`; `financial_status`, `fulfillment_status`, `customer_id`, `ids`, `since_id`, `created_on_min/max`, `modified_on_min/max`, `processed_on_min/max`, `limit` (default 50, max 250), `page`, `fields` |
| `POST /admin/orders/{id}/close.json`, `/open.json`, `/cancel.json`                                          | cancel takes `reason`, `restock`                                                                                                                                                                                                                          |
| `GET /admin/products.json`, `/count.json`, `/{id}.json`, `/{id}/variants.json`, `/admin/variants/{id}.json` |                                                                                                                                                                                                                                                           |
| `GET /admin/customers.json`, `/count.json`, `/{id}.json`; `POST`, `PUT`                                     | a new customer needs a name or an email                                                                                                                                                                                                                   |
| `GET`, `POST`, `PUT`, `DELETE /admin/webhooks.json`, `/{id}.json`; `GET /count.json`                        |                                                                                                                                                                                                                                                           |

A counter sale has `source_name` `pos`, is paid, sent and closed: list it with `status=any`. Money is text (`"320000.00"`). Sapo names no rate limit, so there is none.

## Webhooks

Make a webhook by a call: `POST /admin/webhooks.json` with `{"webhook":{"topic":"orders/create","address":"https://...","format":"json"}}`. `json` only. Each webhook hears its own topic. The address must be on this machine or listed in `SIM_WEBHOOK_HOSTS`, else the try is blocked and written in the log. The **Webhook address** field of the settings is not used for Sapo.

The body is the resource itself, unwrapped. The simulator waits for a 2xx within 5 seconds and never retries.

**Signature: Sapo documents none**, so by default the simulator **signs nothing** and adds no header of its own. Turning `signWebhooks` on adds `X-Sapo-Hmac-Sha256` (base64 HMAC-SHA256 over the body with the secret of the app that made the webhook) and `X-Sapo-Topic`. This is an assumption; do not let an app require it.

Topics sent: `orders/create`, `orders/paid`, `orders/updated`, `orders/cancelled`, `orders/fulfilled`, `order_transactions/create`, `customers/create`, `customers/update`, `products/update`, `app/uninstalled`. Any topic Sapo's page lists can be registered.

## Actions

Tab **Preview**, or `POST /_sim/sapo/<name>`: `web-order`, `pos-sale`, `payment`, `approve`, `ship`, `cancel`, `refund`, `customer`, `product`, `sign-in`, `uninstall` (removes the OAuth app: its tokens and webhooks go; the private key keeps working).

## The five modes

`duplicate`, `slow`, `error`, and `expired`: Sapo has no refresh, so every call answers 401 until the mode changes.

## Assumptions and what is missing

- Webhook signature, headers, bodies and retries are not documented.
- That the private app's key may make webhooks: the page describes them for an installed app.
- Status codes and bodies of a bad key, missing scope and unknown record (401, 403, 404) and `{"errors":"..."}`.
- That a counter sale appears in `GET /admin/orders.json` with `source_name` `pos`.
- The token call accepts form and JSON; the OAuth `signature` parameter is left out.
- The shop bears the name it has in the simulator's shop menu.
- A refund (`refund`) turns a paid order to `refunded` and sends `order_transactions/create` and `orders/updated`.
- [assumed] Approving an order (`approve`): `confirmed` turns `true` and the app is sent exactly `orders/updated`.

Missing: creating and deleting orders and products, refunds by API, fulfilments by API, content, themes, price rules, draft orders, XML.

## Example

```sh
curl -u <apiKey>:<apiSecret> "http://127.0.0.1:4919/tiem-mau/admin/orders.json?status=any"
curl -u <apiKey>:<apiSecret> -H 'content-type: application/json' http://127.0.0.1:4919/admin/webhooks.json \
  -d '{"webhook":{"topic":"orders/create","address":"http://127.0.0.1:3000/webhooks/sapo","format":"json"}}'
```
