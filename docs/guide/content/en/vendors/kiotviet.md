# KiotViet

Simulates the Public API of KiotViet retail and its webhooks. KiotViet FnB is another product and is not here. The sample store is called `tiemmau` and has two branches, three products, two customers, one invoice and one order.

Local address: `http://127.0.0.1:4917`. Public: `https://kiotviet.api-sim.starci.org`. This one port stands in for both `id.kiotviet.vn` (token) and `public.kiotapi.com` (API).

## Getting a key

Here the keys exist already: open **KiotViet** in the menu, tab **Settings**, and copy the store name, the client id and the secret. Every simulated shop has its own.

At the real KiotViet the store owner makes the keys under the store settings, **API connection**, and the store needs the plan that includes the Public API (the top one).

`POST /connect/token`, `Content-Type: application/x-www-form-urlencoded`, body `scopes=PublicApi.Access&grant_type=client_credentials&client_id=…&client_secret=…`. A token lives 24 hours; there is no refresh token. Every API call sends `Retailer: <store name>` and `Authorization: Bearer <token>`.

The store name (the `Retailer` header, `tiemmau` by default) and the name of the main branch are the shop's account at KiotViet: one set for each shop, and no two shops hold the same store name.

| Key                 | On screen               | Default   | Meaning                                                 |
| ------------------- | ----------------------- | --------- | ------------------------------------------------------- |
| `clientId`          | **Client ID**           | generated | `sim_kv_…`                                              |
| `clientSecret`      | **Client secret**       | generated | `sim_ks_…`                                              |
| `apiOn`             | **API connection**      | `true`    | Off: no token is given and calls get 401                |
| `allowOrders`       | **Allow orders**        | `true`    | Off: order calls get the setting's message              |
| `signatureKey`      | **Signing key**         | `decoded` | `decoded`: the bytes behind the Base64; `text`: the text |
| `signatureEncoding` | **Signature encoding**  | `hex`     | `hex` or `base64`                                       |
| `signaturePrefix`   | **`sha256=` prefix**    | `true`    | `sha256=` before the digest                             |

## Calls

Lists take `currentItem` (from 0) and `pageSize` (default 20, at most 100) and answer `total`, `pageSize`, `data`; they also take `orderBy`, `orderDirection` and `lastModifiedFrom`.

| Method and path                                                                       | What it does                               |
| ------------------------------------------------------------------------------------- | ------------------------------------------ |
| `GET /branches`, `/users`, `/BankAccounts`, `/settings`, `/categories`                | Branches, staff, accounts, settings, categories |
| `GET /products`, `/products/{id}`, `/products/code/{code}`, `/productOnHands`         | Products and stock (read only)             |
| `GET /customers`, `/customers/{id}`, `/customers/code/{code}`, `/customers/group`     | Customers and their groups                 |
| `POST /customers`, `PUT /customers/{id}`, `DELETE /customers/{id}`                    | Add, change, delete                        |
| `GET /invoices`, `/invoices/{id}`, `/invoices/code/{code}`, `POST /invoices`          | Invoices                                   |
| `PUT /invoices/{id}`                                                                  | Changes `status`, `soldById`, `description` |
| `DELETE /invoices`                                                                    | Cancels; `id` and `isVoidPayment` are in the body |
| `POST /payments`                                                                      | Collects a debt of an invoice              |
| `GET /orders`, `/orders/{id}`, `/orders/code/{code}`, `POST`, `PUT`, `DELETE`         | Orders; `makeInvoice: true` makes the invoice at once |
| `POST /webhooks`, `GET /webhooks`, `GET /webhooks/{id}`, `DELETE /webhooks/{id}`      | Webhook registrations                      |

## Webhooks

KiotViet has no field for a webhook address: the app registers by call, one registration per event type. api-sim refuses a second registration of the same type; this is our assumption, the documents of KiotViet do not say.

```json
{ "Webhook": { "Type": "invoice.update", "Url": "http://127.0.0.1:3000/webhook", "IsActive": true, "Secret": "YS1tYWRlLXVwLXNlY3JldA==" } }
```

`Secret` is a random text of 8 characters or more, Base64-encoded. The simulator takes `http` addresses too, for local use.

| Type              | When                                           |
| ----------------- | ---------------------------------------------- |
| `invoice.update`  | A sale, a cancel, a change, a payment          |
| `order.update`    | An order is taken, changed, completed, cancelled |
| `customer.update` | A customer is added or changed, or their totals |
| `customer.delete` | A customer is deleted; the body is only `{"RemoveId":[…]}` |
| `product.update`  | A price changes                                |
| `stock.update`    | A sale, a cancel, an order, goods received     |

The other types of KiotViet can be registered but are never sent. Bodies use PascalCase keys: `Id`, `Attempt`, `Notifications[{Action, Data[]}]`. The header `X-Hub-Signature` is the HMAC SHA-256 of the exact body bytes with `Secret`; a registration without one gets no header. Answering 200 within 5 seconds counts as received; 400, 401, 403, 404 or 405 is not sent again.

## Actions

Open **KiotViet** in the menu, tab **Try**, or call `POST /_sim/kiotviet/<name>`.

| Action            | Body                                                              | What it does          |
| ----------------- | ----------------------------------------------------------------- | --------------------- |
| `sell`            | `{"branchId", "productId", "quantity", "customerId"?, "method"?}` | The cashier sells     |
| `cancel-invoice`  | `{"invoiceId"}`                                                   | Cancels an invoice    |
| `take-order`      | `{"branchId", "productId", "quantity", "customerId"?}`            | Takes an order        |
| `complete-order`  | `{"orderId"}`                                                     | The order becomes an invoice |
| `add-customer`    | `{"name", "contactNumber"?, "address"?, "comments"?}`             | Adds a customer       |
| `edit-customer`   | `{"customerId", "name"?, …}`                                      | Changes a customer    |
| `delete-customer` | `{"customerId"}`                                                  | Deletes a customer    |
| `change-price`    | `{"productId", "basePrice"}`                                      | Changes a price       |
| `receive-stock`   | `{"branchId", "productId", "quantity"}`                           | Receives goods        |

## Assumptions

KiotViet does not publish the following; the simulator chose. A green test here is no proof for the real KiotViet:

- **The signature**: whether the HMAC key is the decoded bytes or the Base64 text, whether the digest is hex or Base64, and whether it has a `sha256=` prefix. Hence the three settings. Capture one real delivery from a real store before relying on it.
- The body and codes of errors (`responseStatus`), 429 after 5000 GET calls an hour per store, the errors of the token call.
- At most two retries, after 1 and 10 minutes; `Attempt` counts 1, 2, 3 with the sends (how the real KiotViet counts is assumed).
- `Action` is `<type>.<retailerId>`; the order status numbers (1 draft, 2 delivering, 3 done, 4 cancelled); the way times and array parameters are written.
- A second registration of a type is refused.

## Missing

Price books, product and category writes, bulk calls, suppliers, purchases, transfers, returns, cashbook, vouchers, e-invoices, delivery partners, QR payments. `PUT /invoices/{id}` does not change the lines.

The KiotViet name and logo belong to their owner.
