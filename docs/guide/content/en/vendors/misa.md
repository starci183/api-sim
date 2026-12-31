# MISA AMIS Accounting

A simulation of the AMIS accounting open API (`/amiskt/v1`). Writing is a **request**: api-sim answers `Request queued` at once and calls the app back about two seconds later. No call reads booked vouchers or invoices, because MISA publishes none.

Local address: `http://127.0.0.1:4921`; every path starts `/apis/amiskt/v1/`. Public: `https://misa.api-sim.starci.org`. Real host: `developer.misa.vn`.

## Getting a key

Here the keys are generated: open **MISA AMIS**, tab **Settings**, copy the **ClientID** and the **Access code**, and put your callback address in **Webhook address**. In real life MISA has to approve the integration before it issues a ClientID, and the customer's AMIS administrator has to turn on the API connection and take an `access_code`. Every shop has its own ClientID, access code, books and callback address.

`POST /apis/amiskt/v1/token`, header `ClientID`, body `{"access_code", "org_company_code"}`. The token lasts 24 hours and has no refresh: ask again when it ends. Later calls send `ClientID` and `X-MISA-AccessToken`.

## Endpoints

| Path (after `/apis/amiskt/v1/`)                                        | What it does                                                                |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `POST token`                                                           | Get a token                                                                 |
| `POST get_dictionary`, `get_dictionary_delete`, `save_dictionary`      | Catalogues: read, read the removed, write                                   |
| `POST save`, `DELETE delete`                                           | Send and delete voucher requests (at most 500 lines)                        |
| `POST get_voucher_request_status`                                      | Status of up to 50 `org_refid`: 0 not booked, 1 booked, 2 booking, 3 failed |
| `POST get_list_acc_obj_debt`                                           | Debts (`data_type` 0 receivable, 1 payable)                                 |
| `POST get_list_inventory_balance`, `get_list_inventory_balance_delete` | Stock                                                                       |
| `POST get_call_back_detail_error`                                      | Undelivered callbacks                                                       |
| `POST get_company_info`                                                | Who the books belong to                                                     |

`save` checks the required fields of voucher types 20, 13, 11, 5 and 1; other types need only `voucher_type`, `org_refid` and `reftype`. A booked request can be neither changed nor deleted (`IsCreatedVoucher`).

Answers are `{"Success", "ErrorCode", "ErrorMessage", "Data"}`. Calls a token may make in 60 seconds: token 10, `delete` and the removed lists 100, the rest 200; beyond that `TooManyRequests` with `RetryAt`.

## Company information

`POST /apis/amiskt/v1/get_company_info`, headers `ClientID` and `X-MISA-AccessToken`, body `{"branch_id"}`: a unit of the organisation list (`get_dictionary`, `data_type` 6), or null for the company itself. `Data` is a **string**, here the JSON text of `{"company_name", "company_address", "company_tax_code"}`, so read it a second time. 200 calls in 60 seconds. Source: [MISA AMIS Accounting, open API](https://developer.misa.vn/products-openapi/AMISKT), read on 31 December 2026.

## Callback

The body holds `success`, `app_id`, `error_code`, `error_message`, `signature`, `data_type` (1 save, 2 delete, 7 catalogue), `org_company_code`, and `data`, a JSON **string**. `signature` is the hex HMAC-SHA256 of that exact string, keyed with the ClientID. The app answers HTTP 200 `{"Success": true, "ErrorMessage": ""}`. api-sim does not send again, because MISA publishes no retry schedule.

MISA sends nothing when the accountant books, refuses or deletes a voucher (its documentation has no such notice), so do not wait for one: call `get_voucher_request_status` when the app needs to know.

## What the books start with

The names are made up. `get_dictionary` answers them, with the field names of MISA's page:

| `data_type` | Catalogue | What a new shop holds |
| --- | --- | --- |
| 1 | Customers, vendors, employees | A company, a person, a supplier, a walk-in guest (`KL`) and two booking channels (`KENH01`, `KENH02`) |
| 5 | Accounts (`account_id`, `account_number`, `account_name`, `parent_id`) | Part of the common Vietnamese chart: 111, 112, 131, 133, 331, 333, 511 and 711, some with accounts under them |
| 8 | Bank accounts (`bank_account_id`, `bank_account_number`, `account_holder`, `bank_name`, `bank_branch_name`) | Two |

A shop somebody made by hand starts with the accounts and its branch, and no customer or bank account. Books that already exist keep what they hold until the shop is reset.

## Actions

The **Preview** tab is the accountant's desk: the vouchers the app asked for, each with its state, and what the app sent and received. It also plays the accountant and the AMIS administrator: book, fail to book, delete a voucher, add, change and remove customers and items, book a debt, move stock, cut the connection, and make the next request fail or lose its callback. Scripts use `POST /_sim/misa/<name>`: `book`, `fail-booking`, `unbook`, `add-customer`, `add-bank-account`, `edit-customer`, `remove-customer`, `add-item`, `edit-item`, `remove-item`, `debt`, `stock-move`, `connection`, `next-processing`. `add-bank-account` takes `{"number", "bankName", "holder"?, "branchName"?}`: the books of a shop made by hand, or loaded from a file, start with no bank account. No action sends a callback: MISA answers only the app's own calls.

To fail a booking on the screen, press the origin number of the request, then choose the option to report a failed booking under **Other jobs** beside the window.

## Assumptions

MISA does not publish these; api-sim chose them:

- HTTP 200 for business errors, 401 for token errors, 429 over the limit; a wrong `access_code` answers `InvalidParam`.
- Processing takes about two seconds; times are Vietnam time without a zone; status 2 has an empty name.
- Sending an `org_refid` that is not booked again overwrites it; deleting a voucher puts the status back to 0.
- `get_company_info`: MISA says `Data` is a string and names no field in it. The three fields, and `InvalidParam` for an unknown `branch_id`, are api-sim's choice; check them against a real answer.
- The shape of `data` for catalogue callbacks, the id field names of catalogues other than customers and items, and the answer of `get_call_back_detail_error` (it lists the callbacks lost by the switch or for want of an address, and those the app refused).

## Not there

Of the token and connection flow: blocking a ClientID after repeated failures (`KeyBlocked`, `KeyPermanentlyBlocked`). Also field checks of purchase, warehouse and payment vouchers, and `get_list_acc_obj_debt_delete`, which MISA names in its rate limits and documents nowhere else.
