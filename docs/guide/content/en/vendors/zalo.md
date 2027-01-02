# Zalo

Simulates the Zalo Official Account and template messages. Sample OA `4000000000000000001` named "Tiệm Mẫu". The profile `p-an` follows it and wrote recently.

Local address: `http://127.0.0.1:4915`. Public: `https://zalo.api-sim.starci.org`.

Further [shops](../shops.md) have their own keys, webhook address and data here; add `?shop=<id>` to the `/_sim` calls below.

## Settings

Open **Zalo** in the menu, choose the **Settings** tab, change the values and press **Save settings**. The address that receives webhooks is in **Webhook address**; left empty, nothing is sent.

| Key               | On screen            | Default   | Meaning                                        |
| ----------------- | -------------------- | --------- | ---------------------------------------------- |
| `appId`           | **App ID**           | generated | App id (`sim_za_...`)                          |
| `appSecret`       | **App secret key**   | generated | Sent in the `secret_key` header (`sim_zs_...`) |
| `oaSecretKey`     | **OA secret key**    | generated | Signs webhooks (`sim_zk_...`)                  |
| `signaturePrefix` | **Signature prefix** | `true`    | Put `mac=` before the signature                |
| `listSharesMessageId` | **Same message id as the webhook** | `true` | `message_id` in the message lists equals `msg_id` of the webhook |
| `listTooFast` | **Refuse message reads as too many** | `false` | The two message lists answer error `-32` |

## Sign-in and consent

`GET /v4/oa/permission` (`app_id`, `redirect_uri`, `state`, `code_challenge`) redirects to `<web>/zalo/permission?request=<id>`. On that page press **Allow** or **Deny** (you must be signed in to api-sim); scripts use the `sign-in` action. The redirect back carries `code`, `oa_id`, `state`. `POST /v4/oa/access_token` (header `secret_key`) trades a code or `refresh_token` for an `access_token` (`expires_in` `90000`). Each `refresh_token` works once and lives 3 months. API calls send the token in the `access_token` header.

## Endpoints

| Method and path                                                                                         | What it does                                        |
| ------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `GET /v4/oa/permission`, `POST /v4/oa/access_token`                                                     | OAuth                                               |
| `GET /v2.0/oa/getoa`                                                                                    | OA info                                             |
| `GET /v3.0/oa/user/detail`, `GET /v3.0/oa/user/getlist`, `GET /v2.0/oa/getfollowers`                    | Followers (the `data` parameter is JSON)            |
| `POST /v3.0/oa/message/cs`                                                                              | Send a consultation message                         |
| `GET /v2.0/oa/listrecentchat`, `GET /v2.0/oa/conversation` | Read recent messages again: of every customer, or of one |
| `POST /v2.0/oa/upload/image`, `/file`                                                                   | Upload a picture (1 MB) or file (5 MB)              |
| `GET /files/:fileId`                                                                                    | Uploaded files                                      |
| `POST /message/template`, `GET /message/status`, `/message/quota`, `/template/all`, `/template/info/v2` | Template messages (host `business.openapi.zalo.me`) |

## Webhook events

| Event                   | When               |
| ----------------------- | ------------------ |
| `user_send_<kind>`      | Customer writes    |
| `oa_send_<kind>`        | OA writes          |
| `user_seen_message`     | Customer reads     |
| `user_submit_info` | Customer shares the details the OA asked for |
| `follow`, `unfollow`    | Follow, unfollow   |
| `user_received_message` | Template delivered |

The body has `app_id`, `user_id_by_app`, `sender`, `recipient`, `message`, `event_name`, `timestamp`. Sample templates: `500001` (`customer_name`, `date`, `code`), `500002` (`customer_name`, `amount`); `500003` is pending.

`user_seen_message` goes out only when the customer looks at what **your app** sent, once per message, with `message.msg_ids`. In the **Preview** tab a message is seen as soon as it stands on the phone of the person you play. To try a customer who has not looked yet, open **Something else** and turn off **Report seen when the customer opens the chat**.

## Messages with buttons, and asking for details

`POST /v3.0/oa/message/cs` takes two more kinds of message:

- **With buttons**: `message.text` with `attachment.payload.buttons`, five at most. `oa.query.show` and `oa.query.hide` send their `payload` to your app as a `user_send_text` when pressed; `hide` does not show it in the chat. `oa.open.url`, `oa.open.phone` and `oa.open.sms` open something on the customer's phone and send no webhook.
- **Asking for details**: `template_type` is `request_user_info`, with one element of `title`, `subtitle` and `image_url`. When the customer fills it in, your app receives `user_submit_info`, and `GET /v3.0/oa/user/detail` then has `shared_info`.

```json
{
  "recipient": { "user_id": "<user_id>" },
  "message": {
    "text": "How can we help you?",
    "attachment": {
      "type": "template",
      "payload": { "buttons": [{ "title": "Book a visit", "type": "oa.query.show", "payload": "Book a visit" }] }
    }
  }
}
```

## Read recent messages again

An app that missed a webhook reads the messages again with two calls, whose `data` parameter is JSON:

- `GET /v2.0/oa/listrecentchat`, `data={"offset":0,"count":10}`: the messages of every chat.
- `GET /v2.0/oa/conversation`, `data={"user_id":"<user_id>","offset":0,"count":10}`: the messages with one customer.

The newest stands first, `offset` `0` is the newest and `count` is ten at most. Past the last message `data` is `[]`. The list holds what customers sent (`src` `1`) and what the OA sent (`src` `0`).

```json
{
  "data": [
    {
      "src": 1,
      "time": 1800000000000,
      "type": "text",
      "message": "Xin chao",
      "message_id": "...",
      "from_id": "<user_id>",
      "to_id": "4000000000000000001",
      "from_display_name": "...",
      "from_avatar": "",
      "to_display_name": "Tiệm Mẫu",
      "to_avatar": ""
    }
  ],
  "error": 0,
  "message": "Success"
}
```

`type` is `text`, `photo` (with `url`, `thumb`, `description`), `sticker` (with `url`), `location` (with `location`) or `link` (with `links`). Zalo also has `voice`, `GIF` and `links`, which customers cannot send here. `time` follows the simulated clock.

## Actions

Open **Zalo** in the menu, tab **Try it**: choose an action, fill in the form and press the button that carries its name. Where a person does the action, the one you play is shown above the form; press **Change** to play someone else. At the right is **What your app received** ([how to read it](../index.md#in-the-web-app)). Scripts use the API:

| Button on screen    | Action `POST /_sim/zalo/<name>` | Body                                          | What it does                                                              |
| ------------------- | ------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------- |
| **Grant access**    | `sign-in`                       | `{"requestId", "allow"}`                      | Grant access                                                              |
| **Send a message**  | `messages`                      | `{"profileId", "kind"?, "text"?, "picture"?}` | Customer writes; `kind` is `text`, `image`, `sticker`, `file`, `location` |
| **Read the messages** | `read` | `{"profileId"}` | Customer looks at the new messages of the OA |
| **Press a button** | `press` | `{"profileId", "buttonId"}` | Press an `oa.query.show` or `oa.query.hide` button |
| **Share details** | `share-info` | `{"profileId", "messageId", "name", "phone", "address", "ward", "city", "birthday"?, "gender"?}` | Answer the message that asks for details; the birthday is written like `30/10/1999`, the gender is `male` or `female` |
| **Follow the OA**   | `follow`                        | `{"profileId", "following"?}`                 | Follow or unfollow                                                        |
| **Report delivery** | `template-delivered`            | `{"messageId"}`                               | Mark a template as delivered                                              |

## Send a real picture

A customer can send your own picture: the field `picture` is a data URL of a JPEG or PNG of at most 1 MB. Set `kind: image` with it. Without `picture` a sample picture is used. On screen: choose **Send a message**, set **Kind** to **Picture**, then **Choose a picture** under **Your own picture**.

```sh
(printf '{"profileId":"p-an","kind":"image","picture":"data:image/jpeg;base64,'; base64 < photo.jpg | tr -d '\n'; printf '"}') \
  | curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/zalo/messages \
    -H 'content-type: application/json' -d @-
```

The webhook carries only a **URL**, not the bytes:

```json
{
  "app_id": "<appId>",
  "user_id_by_app": "...",
  "sender": { "id": "<user_id>" },
  "recipient": { "id": "4000000000000000001" },
  "message": {
    "msg_id": "...",
    "attachments": [
      {
        "type": "image",
        "payload": { "url": "http://127.0.0.1:4915/files/<id>", "thumbnail": "http://127.0.0.1:4915/files/<id>" }
      }
    ]
  },
  "event_name": "user_send_image",
  "timestamp": "1800000000000"
}
```

Your app should:

1. Check the `x-zevent-signature` signature on the raw body ([signing](../webhooks.md#how-each-vendor-signs)).
2. Answer 200 at once.
3. Only then download the picture with a `GET` on the URL. It needs no token. Only the newest pictures are kept, so download soon.

The URL uses `SIM_PUBLIC_HOST` (default `127.0.0.1`). An app in another container may not reach that address.

## Example from token to webhook

`/_sim` calls need `$TOKEN`: see [sign in from a script](../control-api.md#sign-in-from-a-script). The vendor's own endpoints take the vendor's token only.

Set your app's webhook address first (port 3000 here; with Docker use `host.docker.internal`).

```sh
# 1. webhook
curl -H "Authorization: Bearer $TOKEN" -X PUT http://127.0.0.1:4901/_sim/app/zalo -H 'content-type: application/json' \
  -d '{"webhookUrl":"http://127.0.0.1:3000/webhooks/zalo"}'

# 2. appId, appSecret, oaSecretKey: settings.values
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/zalo

# 3. grant access (read request=... from the Location header)
curl -i "http://127.0.0.1:4915/v4/oa/permission?app_id=<appId>&redirect_uri=http://127.0.0.1:3000/callback&state=s1"
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/zalo/sign-in -H 'content-type: application/json' \
  -d '{"requestId":"<request>","allow":true}'

# 4. exchange the code
curl -X POST http://127.0.0.1:4915/v4/oa/access_token -H 'secret_key: <appSecret>' \
  -d app_id=<appId> -d grant_type=authorization_code -d code=<code>

# 5. a customer writes: the webhook is sent
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/zalo/messages -H 'content-type: application/json' \
  -d '{"profileId":"p-an","text":"Xin chao"}'

# 6. get the user_id, then reply
curl -G http://127.0.0.1:4915/v3.0/oa/user/getlist -H 'access_token: <access_token>' \
  --data-urlencode 'data={"offset":0,"count":10}'
curl -X POST http://127.0.0.1:4915/v3.0/oa/message/cs -H 'access_token: <access_token>' \
  -H 'content-type: application/json' \
  -d '{"recipient":{"user_id":"<user_id>"},"message":{"text":"Chao ban"}}'
```

## Known limits

- Errors are HTTP 200 with a negative `error`, for example `-220` expired token, `-213` not a follower, `-230` past 7 days. The numbers are **guesses**, as is the template quota of 500 a day.
- The newer Zalo template documentation has not been checked again.
- The [documentation of the recent messages](https://docs.zaloplatforms.com/docs/OA/tin-nhan/quan-ly-tin-nhan/lay-thong-tin-tin-nhan-gan-nhat) (read on 2 January 2027) does not say whether `message_id` equals `msg_id` of the webhook. The simulator makes them equal unless told otherwise, which is a **guess**; turn `listSharesMessageId` off to try ids that differ.
- In the message lists these are **guesses** too: a file and a message that asks for details have the `type` `link`, the form of `location`, the error `-201` for a wrong `data` and `-210` for a `count` over 10. The picture of a customer is always empty.
- The event names `oa_send_text` for a message with buttons and `oa_send_list` for the one that asks for details are **guesses**: Zalo does not document them. So are the error codes for a wrong or too long button.
- No webhook unsubscribe on failures.
- The template quota only goes down and does not refill on the next day. Reset the vendor to refill it.
- File upload also accepts `text/plain`. The real Zalo may accept only PDF and Word; this has not been checked again.
