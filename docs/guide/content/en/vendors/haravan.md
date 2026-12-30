# Haravan

Simulates Haravan's commerce API: shop, orders, customers, products, tokens, OAuth sign-in and signed webhooks.

Local address: `http://127.0.0.1:4918`. Public: `https://haravan.api-sim.starci.org`. Base paths: `/com` (data), `/connect` (sign-in), `/api/subscribe` (webhook subscription). At Haravan these are `apis.haravan.com`, `accounts.haravan.com` and `webhook.haravan.com`; point all three at this one port.

Haravan has no separate sandbox; development stores run on the live hosts. A private token is made by the store owner and needs no approval from Haravan. Apps in Haravan's app store have their own requirements, and the pages do not say whether installing by link needs approval first.

## Setup

Open **Haravan** in the menu, tab **Settings**. The webhook address is the field **Webhook address**.

| Key             | Meaning                                                               |
| --------------- | --------------------------------------------------------------------- |
| `accessToken`   | The store's private token: call with `Authorization: Bearer <token>`  |
| `webhookSecret` | Signs the webhook the store sets itself                               |
| `appId`         | Client id of the OAuth app                                            |
| `appSecret`     | Client secret; also signs webhooks once the app has subscribed        |
| `verifyToken`   | Verify token of the app's webhook subscription                        |

Each shop has its own token, keys, webhook and data. The token of a call says which shop it is.

Each shop has an account of its own here: name, logo, phone and the domain `<shop id>.myharavan.com`. The domain tells shops apart, and no two share one. The call that reads the shop answers these values; the domain is not the address to call.

## Sign-in and permission

**Private token:** use `accessToken` as it is.

**OAuth:** open `GET /connect/authorize?response_type=code&client_id=<appId>&redirect_uri=<url>&scope=<space separated>&state=<any>`. The simulator's permission page opens; allowing sends the browser back to `redirect_uri` with `code` (ten minutes, once). Trade it at `POST /connect/token` (form: `grant_type=authorization_code`, `client_id`, `client_secret`, `code`, `redirect_uri`). `offline_access` adds a `refresh_token`, `grant_service` makes the token very long-lived, `openid` adds an `id_token`. `GET /connect/userinfo` and `POST /connect/revocation` exist too.

Scopes: `com.read_orders`, `com.write_orders`, `com.read_customers`, `com.read_products`, `wh_api`. A missing scope answers 403.

## Calls

| Call                                                                                                  | Notes                                                                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /com/shop.json`                                                                                  |                                                                                                                                                                                           |
| `GET /com/orders.json`, `/count.json`, `/{id}.json`                                                   | `ids`, `limit` (max 50), `page`, `since_id`, `created_at_min/max`, `updated_at_min/max`, `processed_at_min/max`, `financial_status`, `fulfillment_status`, `status`, `fields`, `order`     |
| `POST /com/orders/{id}/confirm.json`, `/cancel.json`, `/close.json`, `/open.json`; `PUT /{id}.json`  | cancel takes `reason`, `note`, `restock`; update changes `note`, `tags`                                                                                                                   |
| `GET /com/customers.json`, `/count.json`, `/search.json`, `/{id}.json`                                |                                                                                                                                                                                           |
| `GET /com/products.json`, `/count.json`, `/{id}.json`, `/{id}/variants.json`, `/com/variants/{id}.json` |                                                                                                                                                                                           |
| `GET`, `POST`, `DELETE /api/subscribe`                                                                | needs `wh_api`                                                                                                                                                                            |

Rate limit: a bucket of 80 calls per shop that leaks 4 a second, header `X-Haravan-Api-Call-Limit`. Over it: 429 with `Retry-After: 2.0`. Errors look like `{"errors":{"base":["..."]}}`.

## Webhooks

The body is the resource itself (order, customer, product), unwrapped. Headers: `X-Haravan-Hmacsha256` (base64 of HMAC-SHA256 over the exact body bytes), `X-Haravan-Topic`, `X-Haravan-Org-Id`.

- No app subscribed: the key is `webhookSecret`.
- After `POST /api/subscribe`: the key is `appSecret`. First the simulator calls `GET <address>?hub.mode=subscribe&hub.verify_token=<verifyToken>&hub.challenge=<text>`; the app answers 200 with the challenge, or 401 for a wrong token.

Only 200 within 5 seconds counts. Otherwise it is sent again 19 times over about 48 hours; when a notice of the app fails every one of them, the subscription is removed.

| Topic                                                                                    | When                       |
| ---------------------------------------------------------------------------------------- | -------------------------- |
| `orders/create`, `orders/paid`, `orders/updated`, `orders/cancelled`, `orders/fulfilled` | orders                     |
| `customers/create`, `customers/update`, `products/update`                                | customers, products        |
| `app/uninstalled`                                                                        | the owner removes the app  |

## Actions

Tab **Preview**, or `POST /_sim/haravan/<name>`: `web-order`, `pos-sale` (a counter sale is an order with `source_name` `pos`, possibly without a customer), `payment`, `confirm`, `ship`, `cancel`, `refund`, `customer`, `product`, `sign-in`, `uninstall`.

## The five modes

`duplicate` sends a webhook twice, `slow` answers late, `error` answers 500, `expired` ends OAuth tokens (with a refresh token the app can renew; with only the private token every call answers 401 until the mode changes).

## Assumptions and what is missing

Haravan does not document these; do not build an app that depends on them:

- Order and customer topic names (`orders/create`, `orders/paid`, ...) come from third-party code; the pages name only `app/uninstalled`, `products/update`, `shop/update`.
- Webhook bodies, and `X-Haravan-Topic` and `X-Haravan-Org-Id` on every topic.
- The spacing of retries.
- The default `status` of the order list is `any`; the largest `limit` of customers and products is 50; the default order is newest first.
- The `id_token` is signed HS256 with `appSecret`; the real one is signed with a key pair.
- The shop bears the name it has in the simulator's shop menu.
- [assumed] A counter sale (`pos-sale`) is paid, `fulfilled` and verified at once, and sends `orders/create`, `orders/paid` and `orders/fulfilled`.
- A refund (`refund`) turns a paid order to `refunded` and sends `orders/updated`.

Missing: creating and deleting orders, writing customers and products by API, inventory, refunds by API, transactions as resources, themes, app billing.

## Example

```sh
# private token: settings.values.accessToken
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/haravan
curl -H "Authorization: Bearer <accessToken>" "http://127.0.0.1:4918/com/orders.json?status=any"
```
