# Google

Simulates Google OAuth/OpenID sign-in, Calendar, Drive, Sheets and the reviews of a Google Business Profile. A profile's main calendar id is its email (`primary` works too). Sample data: two events and three files of `an@example.test`, including the spreadsheet `1Pbookings` (tab `Lịch hẹn`), and one business location with five reviews.

Local address: `http://127.0.0.1:4913`. Public: `https://google.api-sim.starci.org`.

Further [shops](../shops.md) have their own keys, webhook address and data here, so what an app writes in the calendar or Drive of a person is seen by that shop's app only; add `?shop=<id>` to the `/_sim` calls below.

## Settings

Open **Google** in the menu, choose the **Settings** tab, change the values and press **Save settings**. The **Webhook address** field is not used by Google: notices go to the address your app gives when it creates a watch channel.

| Key            | On screen         | Default   | Meaning                      |
| -------------- | ----------------- | --------- | ---------------------------- |
| `clientId`     | **Client ID**     | generated | Client id (`sim_gc_...`)     |
| `clientSecret` | **Client secret** | generated | Client secret (`sim_gs_...`) |

## Sign-in and consent

`GET /o/oauth2/v2/auth` (`client_id`, `redirect_uri`, `response_type=code`, `scope`, `state`, `access_type=offline`, `code_challenge` S256, `nonce`) redirects to `<web>/google/consent?request=<id>`. On that page, choose who you play and the permissions, then press **Allow** or **Deny** (you must be signed in to api-sim); scripts use the `sign-in` action. `POST /token` exchanges the code for an `access_token` (3599 seconds); `refresh_token` only with `access_type=offline`, `id_token` with the `openid` scope. `POST /revoke` revokes.

## Endpoints

| Method and path                                                                                                                 | What it does                   |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `GET /o/oauth2/v2/auth`, `POST /token`, `POST /revoke`                                                                          | OAuth                          |
| `GET /oauth2/v3/tokeninfo`, `/tokeninfo`, `/oauth2/v3/userinfo`, `/v1/userinfo`                                                 | Token and user info            |
| `GET /calendar/v3/users/me/calendarList`                                                                                        | Calendar list                  |
| `GET, POST /calendar/v3/calendars/:calendarId/events`                                                                           | List and create events         |
| `GET, PATCH, PUT, DELETE .../events/:eventId`                                                                                   | One event                      |
| `POST .../events/watch`, `POST /calendar/v3/channels/stop`                                                                      | Start and stop a watch channel |
| `POST /calendar/v3/freeBusy`                                                                                                    | Busy times                     |
| `GET /drive/v3/about` (`fields` bắt buộc / required)                                                                            | Drive info                     |
| `GET, POST /drive/v3/files`, `POST /upload/drive/v3/files`                                                                      | List, create, upload           |
| `GET, PATCH, DELETE /drive/v3/files/:fileId`, `GET .../export`, `PATCH /upload/drive/v3/files/:fileId`                          | One file                       |
| `GET /drive/v3/changes`, `/changes/startPageToken`, `POST /drive/v3/changes/watch`, `/drive/v3/channels/stop`                   | Changes and watching           |
| `GET /v4/spreadsheets/:spreadsheetId`, `GET .../values:batchGet`, `GET, PUT .../values/:range`, `POST .../values/:range:append` | Sheets                         |
| `GET /v1/accounts`                                                                                                              | Business Profile accounts      |
| `GET /v1/accounts/:accountId/locations`, `GET /v1/locations/:locationId` (`readMask` required)                                  | Business locations             |
| `GET /v4/accounts/:accountId/locations/:locationId/reviews`, `GET .../reviews/:reviewId`                                        | Reviews of a location          |
| `POST /v4/accounts/:accountId/locations:batchGetReviews`                                                                        | Reviews of up to 50 locations  |
| `PUT, DELETE .../reviews/:reviewId/reply`                                                                                       | Reply of the business          |

## Business Profile reviews

Google spreads these calls over three hosts; all of them are the same simulator address: `mybusinessaccountmanagement.googleapis.com` (accounts), `mybusinessbusinessinformation.googleapis.com` (locations) and `mybusiness.googleapis.com` (reviews, version 4.9). Ask for the scope `https://www.googleapis.com/auth/business.manage` on the same sign-in as Calendar, Drive and Sheets. The older `plus.business.manage` opens the review calls only.

1. `GET /v1/accounts` gives `accounts[].name`, `accounts/{a}`. Everybody has their one personal account.
2. `GET /v1/accounts/{a}/locations?readMask=name,title` gives `locations[].name`, `locations/{l}`, without the account. The sample location belongs to `an@example.test`; for the other profiles the answer is `{}`. The location of any other [shop](../shops.md) belongs to whoever signs in at its app. Title, phone and address are what the shop shows under `places.google`.
3. `GET /v4/accounts/{a}/locations/{l}/reviews?pageSize=50&orderBy=updateTime desc` gives `reviews`, `averageRating`, `totalReviewCount` and, while there is more, `nextPageToken`. The other orders are `rating` and `rating desc`.
4. `PUT /v4/accounts/{a}/locations/{l}/reviews/{reviewId}/reply` with `{"comment"}` writes the reply; a second call replaces it. It takes at most 4096 **bytes** of UTF-8, so roughly 1400 to 4000 Vietnamese letters; more answers 400, and a review its customer deleted answers 404.

What to count on when your app polls:

- A field that is empty, zero or false is left out, as Google does: a review of stars only has no `comment`, one without a reply has no `reviewReply`, `isAnonymous` is there only when it is true (then `displayName` is missing), and an empty list is `{}`.
- When the customer changes stars or words, `updateTime` moves to now and the review comes first again; `reviewId`, `createTime` and the reply stay. The same stars and words again change nothing.
- **Your own reply does not move `updateTime` of the review**, only `reviewReply.updateTime`. Google does not say so in words; it is a **guess** from the example in its [reviews reference](https://developers.google.com/my-business/content/reviews-api), where a later reply leaves the review's time alone.
- A page token names the last review you were given. A review that arrives between two pages neither repeats one nor hides one: it is on top the next time you start from the first page. So is a review that is changed before you reach its page.
- 300 calls a minute for the accounts host and for the locations host, then 429 `RESOURCE_EXHAUSTED` until the next minute of the [simulated clock](../control-api.md). The limits page names no number for version 4 of the reviews, so those calls have no limit here.
- Errors have the form `{"error": {"code", "message", "status"}}`. An account or a location that is not behind your token answers 403 `PERMISSION_DENIED`, whether it exists or not; a review that is not there answers 404 `NOT_FOUND`.
- The [modes](../modes.md) work here too: `error` with `after` writes the reply and still answers 500, `expired` breaks the token.

Google sends **no notification** here. The real one goes through Cloud Pub/Sub and is not simulated, so your app has to read the list again.

Each part follows an official page, read on 30 December 2026:

| Part                                                        | Page                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Accounts                                                    | [accounts.list](https://developers.google.com/my-business/reference/accountmanagement/rest/v1/accounts/list), [Account](https://developers.google.com/my-business/reference/accountmanagement/rest/v1/accounts)                                                                                                                                                                                               |
| Locations, `readMask`                                       | [accounts.locations.list](https://developers.google.com/my-business/reference/businessinformation/rest/v1/accounts.locations/list), [locations.get](https://developers.google.com/my-business/reference/businessinformation/rest/v1/locations/get), [Location](https://developers.google.com/my-business/reference/businessinformation/rest/v1/accounts.locations), [field masks](https://google.aip.dev/161) |
| Fields of a review and a reply, star words, 4096 bytes      | [Review](https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews)                                                                                                                                                                                                                                                                                                              |
| List, order, page size, mean and count                      | [reviews.list](https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews/list)                                                                                                                                                                                                                                                                                                   |
| One review, 404 when it is gone                             | [reviews.get](https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews/get), [review data](https://developers.google.com/my-business/content/review-data)                                                                                                                                                                                                                       |
| Several locations                                           | [batchGetReviews](https://developers.google.com/my-business/reference/rest/v4/accounts.locations/batchGetReviews)                                                                                                                                                                                                                                                                                             |
| Write and delete a reply                                    | [updateReply](https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews/updateReply), [deleteReply](https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews/deleteReply)                                                                                                                                                                          |
| Calls a minute, 429                                         | [limits](https://developers.google.com/my-business/content/limits)                                                                                                                                                                                                                                                                                                                                            |
| Form of an error, 403 or 404                                | [AIP-193](https://google.aip.dev/193)                                                                                                                                                                                                                                                                                                                                                                         |
| Page size 0, negative or too large; a token of another list | [AIP-158](https://google.aip.dev/158)                                                                                                                                                                                                                                                                                                                                                                         |
| Empty fields left out                                       | [ProtoJSON](https://protobuf.dev/programming-guides/json/)                                                                                                                                                                                                                                                                                                                                                    |

## Webhook events

| Event              | When                               |
| ------------------ | ---------------------------------- |
| `sync`             | Right after the channel is created |
| `exists`, `change` | A calendar or file changed         |

Google sends no body. A notice has the headers `x-goog-channel-id`, `x-goog-channel-token`, `x-goog-channel-expiration`, `x-goog-resource-id`, `x-goog-resource-uri`, `x-goog-resource-state`, `x-goog-message-number` and goes to the watch channel's `address`.

## Actions

Open **Google** in the menu, tab **Try it**: choose an action, fill in the form and press the button that carries its name. Where a person does the action, the one you play is shown above the form; press **Change** to play someone else. At the right is **What your app received** ([how to read it](../index.md#in-the-web-app)). Scripts use the API:

| Button on screen                     | Action `POST /_sim/google/<name>` | Body                                                       | What it does                                                       |
| ------------------------------------ | --------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------ |
| **Grant access**                     | `sign-in`                         | `{"requestId", "allow", "profileId"?, "scopes"?}`          | Allow sign-in                                                      |
| **Save an event**                    | `events`                          | `{"calendarId", "eventId"?, "summary"?, "start"?, "end"?}` | Create or change an event as the person                            |
| **Cancel an event**                  | `events-delete`                   | `{"calendarId", "eventId"}`                                | Cancel an event                                                    |
| **Edit a sheet**                     | `cells`                           | `{"spreadsheetId", "tab", "row", "column", "value"}`       | Type in a cell                                                     |
| **Create a file**, **Delete a file** | `files`, `files-delete`           | `{"profileId", "name", "text"}` / `{"fileId"}`             | Add or delete a file                                               |
| **Leave a review**                   | `reviews`                         | `{"locationId", "profileId", "stars", "comment"?}`         | Review a location, or replace the one review this person has there |
| **Delete a review**                  | `reviews-delete`                  | `{"locationId", "profileId"}`                              | Take the review back, with its reply                               |

## Example from token to webhook

`/_sim` calls need `$TOKEN`: see [sign in from a script](../control-api.md#sign-in-from-a-script). The vendor's own endpoints take the vendor's token only.

Set your app's webhook address first (port 3000 here; with Docker use `host.docker.internal`).

```sh
# 2. clientId, clientSecret: settings.values
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/google

# 3. open sign-in (read request=... from the Location header)
curl -i "http://127.0.0.1:4913/o/oauth2/v2/auth?client_id=<clientId>&redirect_uri=http://127.0.0.1:3000/callback&response_type=code&scope=https://www.googleapis.com/auth/calendar&access_type=offline&state=s1"

# 4. the person consents; take code from redirectTo
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/google/sign-in -H 'content-type: application/json' \
  -d '{"requestId":"<request>","allow":true,"profileId":"p-an"}'

# 5. exchange the code
curl -X POST http://127.0.0.1:4913/token -d grant_type=authorization_code -d code=<code> \
  -d client_id=<clientId> -d client_secret=<clientSecret> \
  --data-urlencode redirect_uri=http://127.0.0.1:3000/callback

# 6. create a watch channel: a sync notice arrives at once
curl -X POST http://127.0.0.1:4913/calendar/v3/calendars/primary/events/watch \
  -H 'Authorization: Bearer <access_token>' -H 'content-type: application/json' \
  -d '{"id":"watch-1","type":"web_hook","address":"http://127.0.0.1:3000/webhooks/google","token":"my-token"}'

# 7. the person creates an event: an exists notice arrives
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/google/events -H 'content-type: application/json' \
  -d '{"calendarId":"an@example.test","summary":"Hen thu","start":"2030-01-05T09:00:00+07:00","end":"2030-01-05T10:00:00+07:00"}'
```

## Example of a review and its reply

Sign in as `p-an` as above, with `scope=https://www.googleapis.com/auth/business.manage`.

```sh
# 1. the account and the location of the person
curl -H 'Authorization: Bearer <access_token>' 'http://127.0.0.1:4913/v1/accounts?pageSize=20'
curl -H 'Authorization: Bearer <access_token>' 'http://127.0.0.1:4913/v1/accounts/<a>/locations?readMask=name,title&pageSize=100'

# 2. a customer leaves a bad review
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/google/reviews -H 'content-type: application/json' \
  -d '{"locationId":"10000000000000000001","profileId":"p-dung","stars":1,"comment":"Too slow"}'

# 3. your app finds it on top of the list
curl -H 'Authorization: Bearer <access_token>' \
  'http://127.0.0.1:4913/v4/accounts/<a>/locations/10000000000000000001/reviews?pageSize=20&orderBy=updateTime%20desc'

# 4. and answers
curl -X PUT http://127.0.0.1:4913/v4/accounts/<a>/locations/10000000000000000001/reviews/<reviewId>/reply \
  -H 'Authorization: Bearer <access_token>' -H 'content-type: application/json' -d '{"comment":"We are sorry."}'
```

## Known limits

- An `http://` watch address is accepted, though real Google takes HTTPS only.
- Code lifetime, sync tokens, retry schedule and time zone handling are **guesses**.
- Resumable upload is not simulated. Spreadsheets export as text only.
- Drive `q` does not support `or`, `not` or brackets. With `fields`, every field is returned.
- A reversed range (`B2:A1`) reads as empty; the reference does not say what Google does with it.
- `drive.file` reaches only files the app created: there is no file picker, so a person cannot hand it another file or folder.
- Trashing a folder does not trash what is in it (deleting it for good does remove it).
- The answers to a watch that would already have expired, and to a malformed `channels/stop`, are **guesses**.
- Reviews, where Google's pages are silent, these are **assumptions**: a page of 50 when `pageSize` is missing in the list (it is published for the batch call), and at most 50 in the batch call too; 404 for deleting a reply that is not there; 400 for a reply without words, for a token that cannot be read and for a `readMask` that names an unknown field; `parentAccount` answering no accounts; the review keeping its reply when the customer changes it; reviews of equal stars coming newest first; no `displayName` for an anonymous customer; and the wording of the error messages, which come without `details`.
- A reply is approved at once (**assumption**: how long Google takes is not published): `reviewReplyState` is always `APPROVED` in the lists. It is missing when one review is read, as documented, and in the answer to `PUT`, as documented for the newer API. `PENDING`, `REJECTED` and `policyViolation` never occur.
- `profilePhotoUrl`, `reviewReplyUrl` and `reviewMediaItems` are never given. Every location counts as verified.
- Locations have `name`, `title`, `languageCode`, `phoneNumbers` and `storefrontAddress`; other fields of a `readMask` are accepted and missing in the answer. `filter` and `orderBy` on locations answer 400.
- Creating or changing locations, posts, photos, questions, performance numbers and the newer Reviews API (`businessprofilereviews.googleapis.com`) are not simulated.
