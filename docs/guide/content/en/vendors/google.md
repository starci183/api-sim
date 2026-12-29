# Google

Simulates Google OAuth/OpenID sign-in, Calendar, Drive and Sheets. A profile's main calendar id is its email (`primary` works too). Sample data: two events and three files of `an@example.test`, including the spreadsheet `1Pbookings` (tab `Lịch hẹn`).

Local address: `http://127.0.0.1:4913`. Public: `https://google.api-sim.starci.org`.

Further [shops](../shops.md) have their own keys, webhook address and data here; add `?shop=<id>` to the `/_sim` calls below.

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

## Webhook events

| Event              | When                               |
| ------------------ | ---------------------------------- |
| `sync`             | Right after the channel is created |
| `exists`, `change` | A calendar or file changed         |

Google sends no body. A notice has the headers `x-goog-channel-id`, `x-goog-channel-token`, `x-goog-channel-expiration`, `x-goog-resource-id`, `x-goog-resource-uri`, `x-goog-resource-state`, `x-goog-message-number` and goes to the watch channel's `address`.

## Actions

Open **Google** in the menu, tab **Try it**: choose an action, fill in the form and press the button that carries its name. Where a person does the action, the one you play is shown above the form; press **Change** to play someone else. At the right is **What your app received** ([how to read it](../index.md#in-the-web-app)). Scripts use the API:

| Button on screen                     | Action `POST /_sim/google/<name>` | Body                                                       | What it does                            |
| ------------------------------------ | --------------------------------- | ---------------------------------------------------------- | --------------------------------------- |
| **Grant access**                     | `sign-in`                         | `{"requestId", "allow", "profileId"?, "scopes"?}`          | Allow sign-in                           |
| **Save an event**                    | `events`                          | `{"calendarId", "eventId"?, "summary"?, "start"?, "end"?}` | Create or change an event as the person |
| **Cancel an event**                  | `events-delete`                   | `{"calendarId", "eventId"}`                                | Cancel an event                         |
| **Edit a sheet**                     | `cells`                           | `{"spreadsheetId", "tab", "row", "column", "value"}`       | Type in a cell                          |
| **Create a file**, **Delete a file** | `files`, `files-delete`           | `{"profileId", "name", "text"}` / `{"fileId"}`             | Add or delete a file                    |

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

## Known limits

- An `http://` watch address is accepted, though real Google takes HTTPS only.
- Code lifetime, sync tokens, retry schedule and time zone handling are **guesses**.
- Resumable upload is not simulated. Spreadsheets export as text only.
- Drive `q` does not support `or`, `not` or brackets. With `fields`, every field is returned.
- A reversed range (`B2:A1`) reads as empty; the reference does not say what Google does with it.
- `drive.file` reaches only files the app created: there is no file picker, so a person cannot hand it another file or folder.
- Trashing a folder does not trash what is in it (deleting it for good does remove it).
- The answers to a watch that would already have expired, and to a malformed `channels/stop`, are **guesses**.
