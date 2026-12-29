# Dynamics 365 Sales

Simulates the part of the Dataverse Web API (v9.0 to v9.2) that a sales console uses: the client credentials token, leads, contacts, accounts, opportunities, change tracking and webhooks.

Local address: `http://127.0.0.1:4920`. Public: `https://dynamics365.api-sim.starci.org`. Point both your token address (in place of `login.microsoftonline.com`) and your environment address (in place of `<env>.crm.dynamics.com`) here.

## Getting a token

With the real service the customer's own administrator registers an app in Microsoft Entra ID and adds it as an application user of the environment. Here the keys are already made: open **Dynamics 365**, tab **Settings**.

```sh
curl http://127.0.0.1:4920/<tenantId>/oauth2/v2.0/token \
  -d grant_type=client_credentials -d client_id=<clientId> -d client_secret=<clientSecret> \
  -d scope=https://demo.crm.dynamics.com/.default
```

The answer has `token_type`, `expires_in` (3599) and `access_token`. There is no refresh token: ask again. `client_id` and `client_secret` may also go in a Basic header. Send `Authorization: Bearer <token>` on every call.

## Settings

| Key                                | Default         | Meaning                                                 |
| ---------------------------------- | --------------- | ------------------------------------------------------- |
| `tenantId`                         | generated       | The tenant in the token address                         |
| `clientId`, `clientSecret`         | generated       | The application's credentials                           |
| `webhookAuth`                      | `WebhookKey`    | `WebhookKey`, `HttpHeader` or `HttpQueryString`         |
| `webhookAuthName`                  | `x-webhook-key` | The header or query name of the last two                |
| `webhookKey`                       | generated       | The key your app checks                                 |
| `onCreate`, `onUpdate`, `onDelete` | `true`          | Which messages a registered step sends, for every table |

## Calls

| Call                            | Answer                                                                                         |
| ------------------------------- | ---------------------------------------------------------------------------------------------- |
| `GET WhoAmI`                    | Connection test                                                                                |
| `GET <set>`, `GET <set>/$count` | `leads`, `contacts`, `accounts`, `opportunities`                                               |
| `GET <set>(<guid>)`             | One record; `If-None-Match` with its etag answers 304                                          |
| `POST <set>`                    | 204 with `OData-EntityId`, or 201 with the record under `Prefer: return=representation`        |
| `PATCH <set>(<guid>)`           | 204. Without `If-Match` a missing record is created. `If-Match: W/"n"` that is old answers 412 |
| `DELETE <set>(<guid>)`          | 204; lookups that pointed at the record are cleared                                            |

Write a lookup as `"parentcustomerid_account@odata.bind": "accounts(<guid>)"`; read it as `_parentcustomerid_value`. `"<navigation>": null` clears it.

## What the query understands

`$select`; `$filter` with `eq ne gt ge lt le`, `and or not`, parentheses, `contains`, `startswith`, `endswith` (text compares without regard to case); `$orderby`; `$top`; `$count=true`; `$expand` of single-valued lookups, one level, with `($select=...)`; `$skiptoken` and `$deltatoken` as the server gave them. `Prefer`: `odata.maxpagesize` (1 to 5000), `odata.include-annotations`, `odata.track-changes`, `return=representation`.

What Dataverse itself refuses answers **400** (`$skip`, `$search`, unknown columns, a broken `$filter`). What the real Dataverse accepts and api-sim does not answers **501** with a message that starts `api-sim does not simulate:`, never a different result: `$apply`, `any` and `all`, the `Microsoft.Dynamics.CRM.*` functions, filtering through a lookup, column to column comparison, wildcards inside a text, parameter aliases, expanding a collection, `$batch`, `$metadata`, FetchXML, alternate keys, deep insert, other entity sets and columns that are not held.

Columns held: read one record without `$select`.

## Change tracking

Ask with `Prefer: odata.track-changes`; the last page carries `@odata.deltaLink`. Calling it later gives the new and changed records, then the deleted ones, then a new link. `$filter`, `$orderby`, `$expand` and `$top` cannot be used with it. A link older than seven days of simulated time answers 400 `0x80044352`: read everything again.

## Webhooks

Set **Webhook address**. The body is a `RemoteExecutionContext` as JSON (attributes as `key`/`value` pairs, dates as `\/Date(ms)\/`), with the headers `x-ms-dynamics-organization`, `x-ms-dynamics-entity-name`, `x-ms-dynamics-request-name` and `x-ms-correlation-request-id`. **There is no signature**: check the key. `WebhookKey` sends `?code=<key>`. Any 2xx within 60 seconds is success; only 502, 503 and 504 are tried once more.

## Actions

| Action `POST /_sim/dynamics365/<name>` | Body                                                                 | Messages sent                |
| -------------------------------------- | -------------------------------------------------------------------- | ---------------------------- |
| `web-lead`                             | `{"profileId", "subject"?, "company"?, "description"?}`              | Create lead                  |
| `lead-status`                          | `{"leadId", "status"}`                                               | Update lead                  |
| `qualify`                              | `{"leadId", "opportunity"?}`                                         | Create for each, Update lead |
| `contact`, `account`                   | `{"contactId"?, ...}`, `{"accountId"?, ...}`                         | Create or Update             |
| `deal`                                 | `{"opportunityId", "salesstage"?, "estimatedvalue"?, ...}`           | Update opportunity           |
| `close`                                | `{"opportunityId", "outcome", "actualvalue"?}`                       | Update, and Win or Lose      |
| `delete`                               | `{"contactId"}` | Delete                       |

## Stories

Three stories one press plays (`GET /_sim/scenarios?vendor=dynamics365`): `dynamics365-won`, a new lead becomes a won deal; `dynamics365-lost`, a deal lost to a competitor; `dynamics365-contact`, the seller changes a phone number, the app updates the contact and reads the change through change tracking.

## Assumptions

Microsoft's pages do not say these, so the simulator chose: a wrong secret answers 401 `invalid_client`; the error messages and most codes; the status that goes with each code; the retry comes after 60 seconds; how choices, money and lookups are written in a webhook; the message names `Win` and `Lose`, sent beside `Update`; what `qualify` creates and which messages follow; a column that is empty passes `ne` and `not contains`; formatted values use US number and date forms in UTC+7; names that are only required by the app are not enforced by the API; a webhook may go to any port.

## What is missing

Webhook registration through `serviceendpoints` and `sdkmessageprocessingsteps` (use **Settings**), filtering columns and images of a step, synchronous steps that roll back, `QualifyLead`, `WinOpportunity` and `LoseOpportunity` as API calls, request limits and their headers, quotes, orders, invoices, activities, custom tables, certificates, impersonation and cascading deletes.

## A real connection

A real environment needs a Dynamics 365 Sales licence or trial, and the customer's administrator to register the app. No approval of Microsoft as a partner is needed.

Dynamics 365 and its icon are trademarks of Microsoft. api-sim is not affiliated with Microsoft.
