# Meta (Facebook, Instagram)

Simulates the Graph API for Facebook Login, a Page, Messenger, Instagram and lead forms. There is one sample Page `100900000000001`, Instagram account `17840000000000001` and lead form `200900000000001`.

Local address: `http://127.0.0.1:4912`. Public: `https://meta.api-sim.starci.org`.

Further [shops](../shops.md) have their own keys, webhook address and data here; add `?shop=<id>` to the `/_sim` calls below.

## Settings

Open **Facebook & Instagram** in the menu, choose the **Settings** tab, change the values and press **Save settings**. The address that receives webhooks is in **Webhook address**; left empty, nothing is sent.

| Key                  | On screen                      | Default           | Meaning                                                           |
| -------------------- | ------------------------------ | ----------------- | ----------------------------------------------------------------- |
| `appId`              | **App ID**                     | `900000000000001` | App id                                                            |
| `appSecret`          | **App secret**                 | generated         | Exchanges codes and signs webhooks                                |
| `verifyToken`        | **Verify token**               | generated         | Sent in the webhook verification                                  |
| `pageToken`          | **Page token**                 | generated         | A sample Page token with every permission, to skip sign-in        |
| `instagramCommentId` | **Instagram comment id field** | `id`              | `id` or `comment_id`: field name in the Instagram comment webhook |

## Sign-in and consent

1. Your app opens `GET /v23.0/dialog/oauth?client_id&redirect_uri&state&scope`. The simulator redirects to `<web>/meta/login?request=<id>`.
2. On that page, choose who you play, the Pages and the permissions, then press **Allow** (or **Deny**). The browser goes back to `redirect_uri` with a `code` (valid 10 minutes). The page needs you signed in to api-sim. Scripts use the `sign-in` action; its result holds `redirectTo`.
3. `GET /v23.0/oauth/access_token?client_id&client_secret&redirect_uri&code` returns a user token (1 hour); `grant_type=fb_exchange_token` trades it for a 60 day token.
4. `GET /v23.0/me/accounts` returns the Page token.

The `/vNN.N` prefix is optional. Send the token in `Authorization: Bearer` or `OAuth`, or as the `access_token` parameter.

Permissions: `pages_show_list`, `pages_messaging`, `pages_read_engagement`, `pages_read_user_content`, `pages_manage_posts`, `pages_manage_engagement`, `pages_manage_metadata`, `instagram_basic`, `instagram_manage_messages`, `instagram_manage_comments`, `instagram_content_publish`, `leads_retrieval`.

## Endpoints

| Method and path                                                                                   | What it does                                                                   |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `GET /dialog/oauth`                                                                               | Start sign-in                                                                  |
| `GET /oauth/access_token`, `GET /debug_token`                                                     | Exchange, extend, inspect tokens                                               |
| `GET /me`, `GET /me/accounts`                                                                     | User and Pages                                                                 |
| `POST /` (`batch`, up to 50)                                                                     | Batch calls                                                                    |
| `GET /{page}`, `POST /{page}/messages`                                                            | Page; send a message (private reply to a comment, `HUMAN_AGENT` within 7 days) |
| `GET /{page}/conversations`                                                                       | Conversations (`platform=instagram`, `user_id`)                                |
| `GET /{page}/feed`, `published_posts`, `scheduled_posts`; `POST /{page}/feed`, `photos`, `videos` | Read and publish posts                                                         |
| `GET/POST/DELETE /{page}/subscribed_apps`                                                         | Subscribe webhook fields                                                       |
| `GET /{page}/leadgen_forms`, `GET /{form}`, `GET /{form}/leads`, `GET /{lead}`                    | Lead forms                                                                     |
| `GET /{ig}`, `GET/POST /{ig}/media`, `POST /{ig}/media_publish`, `GET /{container}`               | Instagram                                                                      |
| `GET/POST/DELETE /{post}`, `/{post}/comments`, `/{comment}`, `/{comment}/replies`                 | Posts and comments                                                             |
| `GET /{conversation}`, `GET /{psid}`                                                              | One conversation, one person                                                   |
| `GET /_media/:file`                                                                               | Pictures that were sent                                                        |

## Webhook events

| Event                                 | When                                                         |
| ------------------------------------- | ------------------------------------------------------------ |
| `messages`, `message_echoes`          | Customer writes; Page writes                                 |
| `message_deliveries`, `message_reads` | Delivered; read                                              |
| `feed`                                | Page posts and comments                                      |
| `comments`                            | New Instagram comments (edits, hiding and removals are not reported) |
| `leadgen`                             | New lead                                                     |

Before any webhook, your app must subscribe fields: every field of a Page that Meta's `subscribed_apps` reference lists (`feed`, `messages`, `messaging_referrals`, `leadgen`, …) is taken, and `comments`. With none subscribed **nothing is sent**. When subscribing with a webhook set, the simulator makes the `GET` verification (`hub.mode=subscribe`, `hub.verify_token`, `hub.challenge`); answer with `hub.challenge`. Body: `{"object": "page"|"instagram", "entry": [...]}`.

## Actions

Open **Facebook & Instagram** in the menu, tab **Try it**: choose an action, fill in the form and press the button that carries its name. Where a person does the action, the one you play is shown above the form; press **Change** to play someone else. At the right is **What your app received** ([how to read it](../index.md#in-the-web-app)). Scripts use the API:

| Button on screen                          | Action `POST /_sim/meta/<name>`    | Body                                                                  | What it does                                                        |
| ----------------------------------------- | ---------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------- |
| **Send a message**                        | `messages`                         | `{"profileId", "text", "platform"?, "image"?, "picture"?, "pageId"?, "quickReply"?}` | A customer writes (`picture`: JPEG or PNG up to 1 MB as a data URL) |
| **Read the messages**, **Block the Page** | `read`, `block`                    | `{"conversationId", "blocked"?}`                                      | Customer reads; customer blocks                                     |
| **Comment**                               | `comments`                         | `{"postId", "profileId", "message", "parentId"?}`                     | A customer comments                                                 |
| **Edit a comment**, **Delete a comment**  | `comments-edit`, `comments-delete` | `{"commentId", "message"?}`                                           | Edit or delete a comment                                            |
| **Reply as the Page**, **Hide a comment** | `comments-reply`, `comments-hide` | `{"commentId", "message"}`, `{"commentId", "hidden"?}` | The owner of the Page replies, hides or shows again; your app receives `feed` with `verb` `add`, `hide` or `unhide` |
| **Like a post** | `likes` | `{"profileId", "postId"}` | Like a post, or take the like back |
| **Publish a post**                        | `posts`                            | `{"message", "platform"?, "image"?, "picture"?, "pageId"?}`                       | Publish a post                                                      |
| **Fill in a lead form**                   | `leads`                            | `{"profileId", "formId"?}`                                            | A customer submits a lead                                           |
| **Grant access**                          | `sign-in`                          | `{"requestId", "allow", "profileId"?, "pageIds"?, "scopes"?}`         | Allow or refuse sign-in                                             |
| **Verify the webhook**                    | `verify`                           | `{}`                                                                  | Run the webhook verification                                        |

## Quick replies, typing and seen

A message of the Page may carry `message.quick_replies` (text buttons, at most 13; a title is cut at 20 characters). The customer sees them under the last message; a tap sends the title as a message and the webhook carries `message.quick_reply.payload`. `sender_action` `typing_on` shows the typing dots for up to 20 seconds, `typing_off` removes them, and `mark_seen` shows the customer's message as seen. Treating an answer of the Page as seen is an assumption of the simulator.

A like of a Page post sends a `feed` event with `item: "reaction"`, `reaction_type: "like"` and `verb: "add"` or `"remove"`; Instagram sends none.

## Send a real picture

A customer can send your own picture: the field `picture` is a data URL of a JPEG or PNG of at most 1 MB. Set `image: true` with it. Without `picture` a sample picture is used. On screen: choose **Send a message**, tick **Add a sample picture**, then **Choose a picture** under **Your own picture**. Your app must subscribe `messages` first.

```sh
(printf '{"profileId":"p-an","image":true,"picture":"data:image/jpeg;base64,'; base64 < photo.jpg | tr -d '\n'; printf '"}') \
  | curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/meta/messages \
    -H 'content-type: application/json' -d @-
```

The webhook carries only a **URL**, not the bytes:

```json
{
  "object": "page",
  "entry": [
    {
      "id": "100900000000001",
      "time": 1800000000000,
      "messaging": [
        {
          "sender": { "id": "<PSID>" },
          "recipient": { "id": "100900000000001" },
          "timestamp": 1800000000000,
          "message": {
            "mid": "m_...",
            "attachments": [{ "type": "image", "payload": { "url": "http://127.0.0.1:4912/_media/<name>.jpg" } }]
          }
        }
      ]
    }
  ]
}
```

Your app should:

1. Check the `x-hub-signature-256` signature on the raw body ([signing](../webhooks.md#how-each-vendor-signs)).
2. Answer 200 at once.
3. Only then download the picture with a `GET` on the URL. It needs no token. Only the newest pictures are kept, so download soon.

The URL uses `SIM_PUBLIC_HOST` (default `127.0.0.1`). An app in another container may not reach that address.

## Example from token to webhook

`/_sim` calls need `$TOKEN`: see [sign in from a script](../control-api.md#sign-in-from-a-script). The vendor's own endpoints take the vendor's token only.

Set your app's webhook address first (port 3000 here; with Docker use `host.docker.internal`).

```sh
# 1. webhook
curl -H "Authorization: Bearer $TOKEN" -X PUT http://127.0.0.1:4901/_sim/app/meta -H 'content-type: application/json' \
  -d '{"webhookUrl":"http://127.0.0.1:3000/webhooks/meta"}'

# 2. appId, appSecret, verifyToken, pageToken: settings.values
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/meta

# 3. your app subscribes to messages (your webhook must echo hub.challenge)
curl -X POST "http://127.0.0.1:4912/v23.0/100900000000001/subscribed_apps?subscribed_fields=messages" \
  -H 'Authorization: Bearer <pageToken>'

# 4. a customer writes: the webhook is sent
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/meta/messages -H 'content-type: application/json' \
  -d '{"profileId":"p-an","text":"Xin chao"}'

# 5. get the PSID, then reply
curl "http://127.0.0.1:4912/v23.0/100900000000001/conversations?fields=participants" \
  -H 'Authorization: Bearer <pageToken>'
curl -X POST http://127.0.0.1:4912/v23.0/100900000000001/messages \
  -H 'Authorization: Bearer <pageToken>' -H 'content-type: application/json' \
  -d '{"recipient":{"id":"<PSID>"},"message":{"text":"Chao ban"}}'
```

## Known limits

- The retry schedule and HTTP status codes of errors are **guesses**. Rate limits (10000 per app, 4800 per Page, 600 sends per hour) are invented.
- Instagram video stays `IN_PROGRESS` for 30 seconds (invented).
- No auto-unsubscribe after repeated webhook failures; no SHA-1 signature.
