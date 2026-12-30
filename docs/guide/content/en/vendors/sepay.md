# SePay

Simulates SePay's bank balance notices: transactions, accounts and a webhook when money moves.

Local address: `http://127.0.0.1:4911`. Public: `https://sepay.api-sim.starci.org`.

Further [shops](../shops.md) have their own keys, webhook address and data here; add `?shop=<id>` to the `/_sim` calls below. Each bank account has its own token, webhook address and key: add `&account=<id>`. The two sample accounts share one.

## Settings

Open **SePay** in the menu, choose the **Settings** tab, change the values and press **Save settings**. The address that receives webhooks is in **Webhook address**; left empty, nothing is sent.

| Key                  | On screen                       | Default   | Meaning                                                      |
| -------------------- | ------------------------------- | --------- | ------------------------------------------------------------ |
| `apiToken`           | **API token**                   | generated | Bearer token for the API (`sim_sepay_...`)                   |
| `authMode`           | **Webhook authentication**      | `apikey`  | `none`, `apikey` or `hmac`: how the webhook is authenticated |
| `webhookApiKey`      | **Webhook API key**             | generated | Used with `apikey`                                           |
| `webhookSecret`      | **Webhook secret key**          | generated | Used with `hmac`                                             |
| `eventType`          | **Transactions sent**           | `all`     | `all`, `in`, `out`: which transfers are reported             |
| `codePrefix`         | **Payment code prefix**         | `DH`      | Payment code prefix looked for in the content                |
| `skipWithoutCode`    | **Skip without a payment code** | `false`   | Do not report without a code                                 |
| `retryOnServerError` | **Retry when the app fails**    | `false`   | Retry on a non-2xx answer                                    |

## Sign-in and consent

SePay has no sign-in step. Call the API with `Authorization: Bearer <apiToken>`. More than 2 calls per second get 429 with the header `x-sepay-userapi-retry-after: 1`.

## Endpoints

| Method and path                         | What it does                                                                                                                                                               |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /userapi/transactions/list`        | Transactions. Filters: `account_number`, `transaction_date_min`, `transaction_date_max`, `since_id`, `limit` (at most 5000), `reference_number`, `amount_in`, `amount_out` |
| `GET /userapi/transactions/count`       | Count transactions                                                                                                                                                         |
| `GET /userapi/transactions/details/:id` | One transaction                                                                                                                                                            |
| `GET /userapi/bankaccounts/list`        | Bank accounts                                                                                                                                                              |
| `GET /userapi/bankaccounts/count`       | Count accounts                                                                                                                                                             |
| `GET /userapi/bankaccounts/details/:id` | One account                                                                                                                                                                |

## Webhook events

| Event          | When      |
| -------------- | --------- |
| `transfer.in`  | Money in  |
| `transfer.out` | Money out |

The body has `id`, `gateway`, `transactionDate` (Vietnam time), `accountNumber`, `subAccount`, `code`, `content`, `transferType`, `description`, `transferAmount`, `accumulated`, `referenceCode`. Numbers are numbers, while the API returns strings such as `"150000.00"`.

## Actions

Open **SePay** in the menu, tab **Try it**: fill in the transfer and press **Transfer money**. At the right is **What your app received** ([how to read it](../index.md#in-the-web-app)). Scripts use the API:

| Button on screen   | Action `POST /_sim/sepay/<name>` | Body                                                             | What it does                                                            |
| ------------------ | -------------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **Transfer money** | `transfers`                      | `{"amount", "content", "accountId"?, "direction"?: "in"\|"out"}` | Make a transfer. Sample accounts: id `1` (Vietcombank) and `2` (MBBank) |

While there is no webhook address, the SePay page asks for it on the spot (**Save the address**). Transfers are still recorded and listed under **Recent transfers**.

## Example from token to webhook

`/_sim` calls need `$TOKEN`: see [sign in from a script](../control-api.md#sign-in-from-a-script). The vendor's own endpoints take the vendor's token only.

Set your app's webhook address first (port 3000 here; with Docker use `host.docker.internal`).

```sh
# 1. webhook
curl -H "Authorization: Bearer $TOKEN" -X PUT http://127.0.0.1:4901/_sim/app/sepay -H 'content-type: application/json' \
  -d '{"webhookUrl":"http://127.0.0.1:3000/webhooks/sepay"}'

# 2. apiToken, webhookApiKey: settings.values
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/sepay

# 3. money arrives: the simulator sends the webhook
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/sepay/transfers -H 'content-type: application/json' \
  -d '{"amount":150000,"content":"DH1003 thanh toan"}'

# 4. read it through the API
curl "http://127.0.0.1:4911/userapi/transactions/list?limit=1" -H 'Authorization: Bearer <apiToken>'
```

## Known limits

- `code` and `description` are **guesses**: `code` is the first word starting with `codePrefix`, `description` equals `content`.
- API error answers (401, 404, 500) are **guesses**.
- OAuth2 webhook authentication is not done.
