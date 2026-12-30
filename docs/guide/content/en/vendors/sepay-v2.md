# SePay API v2

SePay's newer read API, served beside [v1](./sepay.md): same port, same token, same data. v1 is unchanged.

Local address: `http://127.0.0.1:4911/v2/`. Public: `https://sepay.api-sim.starci.org/v2/`. Real host: `https://userapi.sepay.vn/v2`. Send the header `Authorization: Bearer <API token>`.

| Path                             | What it does                                 |
| -------------------------------- | -------------------------------------------- |
| `GET /v2/transactions`           | Transactions, with filters, sorting, paging  |
| `GET /v2/transactions/{id}`      | One transaction                              |
| `GET /v2/bank-accounts`          | Bank accounts                                |
| `GET /v2/bank-accounts/{id}`     | One account                                  |

Unlike v1: ids are UUIDs, amounts are whole numbers, paging uses `page` and `per_page` (20 by default, 100 at most) with `meta.pagination`, and an error carries `error_code` under a real HTTP status (401, 404, 422, 429). Three calls a second are allowed; beyond that 429 with `Retry-After`.

## Assumptions

SePay does not publish these, so api-sim chose:

- A customer of v2 gets the same webhook as v1, with an integer `id`. Do not compare it with a v2 UUID.
- `webhook_success` is 1 once the app accepted the webhook, 0 when an address is set and no try has succeeded, `null` with no address.
- The UUIDs are made from the simulated data, so they stay the same between restarts.
- An unknown path under `/v2/` answers 404 as JSON.

## Not there

Virtual accounts (`/bank-accounts/{id}/va`), BIDV orders and terminals.
