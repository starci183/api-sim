# Telegram

Simulates the Telegram Bot API: long polling, webhooks, keyboards, pictures and files, and groups with privacy mode. The sample holds one bot named "Tiệm Mẫu" (`@tiem_mau_sim_bot`), its private chat with the profile `p-an`, and one group with the bot in it.

Local address: `http://127.0.0.1:4916`. Public: `https://telegram.api-sim.starci.org`.

Your app calls `http://127.0.0.1:4916/bot<token>/<method>` where it called `https://api.telegram.org/bot<token>/<method>`. Most libraries take another address: grammY has `client.apiRoot`, python-telegram-bot has `base_url` and `base_file_url`.

## Settings

Open **Telegram** in the menu, choose the **Settings** tab, change the values and press **Save settings**.

| Key                  | On screen                  | Default   | Meaning                                                                                  |
| -------------------- | -------------------------- | --------- | ---------------------------------------------------------------------------------------- |
| `botToken`           | **Bot token**              | generated | `7000000001:AAsim_...`, in the shape bot libraries check                                 |
| `privacyMode`        | **Privacy mode in groups** | `true`    | In a group the bot sees only what the documentation lists ([below](#groups-and-privacy)) |
| `webhookSecretToken` | **Webhook secret token**   | empty     | Sent as `X-Telegram-Bot-Api-Secret-Token`                                                |

Your app sets the webhook address and the secret token itself with `setWebhook`; both then show here. You may also type them in.

Each shop has a bot of its own; the token in the path says which one is called. The bot carries the name and handle its shop has at Telegram, and a bot of a new shop starts without chats. A bot loaded from a file of shops starts with the private chats written there; groups, buttons and documents have no form in that file. `getFile` finds an old picture too, without its `file_size`: the file of shops does not say it.

## Methods

GET and POST, with parameters in the query, a form, a multipart form or JSON. The answer is `{"ok": true, "result": ...}` or `{"ok": false, "error_code", "description", "parameters"?}`.

| Methods                                                      | Notes                                                                                                                                                |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getMe`                                                      |                                                                                                                                                      |
| `getUpdates`                                                 | `offset` (negative too), `limit` 1 to 100, `timeout`, `allowed_updates`. Answers 409 while a webhook is set                                          |
| `setWebhook`, `deleteWebhook`, `getWebhookInfo`              | `secret_token`, `allowed_updates`, `max_connections`, `drop_pending_updates`                                                                         |
| `sendMessage`                                                | At most 4096 characters; `parse_mode` `HTML`, `MarkdownV2`, `Markdown`, or `entities`; `reply_parameters`; inline and reply keyboards, `force_reply` |
| `sendPhoto`, `sendDocument`                                  | An upload, an address or a `file_id`; a caption of at most 1024 characters                                                                           |
| `sendChatAction`                                             | Lasts 5 seconds or until the next message of the bot                                                                                                 |
| `answerCallbackQuery`                                        | `text` of at most 200 characters, `show_alert`, `url`                                                                                                |
| `editMessageText`, `editMessageReplyMarkup`, `deleteMessage` | Only messages of the bot itself; deleting only within 48 hours                                                                                       |
| `getChat`, `getChatMember`                                   |                                                                                                                                                      |
| `getFile`, then `GET /file/bot<token>/<file_path>`           |                                                                                                                                                      |
| `setMyCommands`, `getMyCommands`                             | With `scope` and `language_code`                                                                                                                     |

Any other method answers 404 as a method that does not exist. The line in **Log** then says that api-sim does not simulate it and names the methods it does. The token is masked everywhere in the log.

More than 20 messages a minute to one group are answered with 429 and `retry_after`.

## Updates

| Update           | When                                                                      |
| ---------------- | ------------------------------------------------------------------------- |
| `message`        | A person writes, sends a picture or answers a message; the bot joins      |
| `callback_query` | A person presses an inline button that carries `callback_data`            |
| `my_chat_member` | The bot is added to a group or removed, or a person blocks or unblocks it |

Updates wait up to 24 hours. Without a webhook your app reads them with `getUpdates`; with one they are sent to it, the waiting ones too. An update goes again until your app answers with a 2xx code.

Your app may answer a webhook with a method, as JSON or a form: `{"method": "sendMessage", "chat_id": ..., "text": "..."}`. It is carried out and stands in the log as a line of its own.

## Groups and privacy

With privacy mode on, the bot sees in a group: commands with its name (`/menu@tiem_mau_sim_bot`), commands without a name once the bot has written in that group, messages that mention it, replies to it, and service messages. When a message is kept from the bot, the screen says so and why.

## Actions

Open **Telegram** in the menu, tab **Try it**: choose an action, fill in the form and press the button that carries its name. Press **Change** above the form to play someone else. Scripts use the API:

| Button on screen   | Action `POST /_sim/telegram/<name>` | Body                                                                    | What it does                                                       |
| ------------------ | ----------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------ |
| **Send a message** | `messages`                          | `{"profileId", "chatId"?, "text"?, "replyToId"?, "image"?, "picture"?}` | A person writes; without `chatId` in the private chat with the bot |
| **Press a button** | `press`                             | `{"buttonId", "profileId"?}`                                            | A person presses an inline button                                  |
| **Start the bot**  | `start`                             | `{"profileId", "payload"?}`                                             | Opens the private chat and sends `/start <payload>`                |
| **Add or remove**  | `membership`                        | `{"groupId", "profileId", "isMember"?}`                                 | Adds the bot to a group or removes it                              |
| **Block the bot**  | `block`                             | `{"profileId", "isBlocked"?}`                                           | Blocks or unblocks the bot                                         |

The answer names the message and, when the bot was not sent anything, why in `result.skipped`: `queued` (no webhook, the update waits for `getUpdates`), `privacy`, `absent` (the bot is not in the chat), `filtered` (not in `allowed_updates`) or `unchanged`.

A person can send your own picture: `image: true` with `picture`, a data URL of a JPEG or PNG of at most 1 MB.

## Example

`/_sim` calls need `$TOKEN`: see [sign in from a script](../control-api.md#sign-in-from-a-script).

```sh
# 1. the bot token: settings.values.botToken
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/telegram
BOT=http://127.0.0.1:4916/bot<botToken>

# 2. wait for an update, for at most 30 seconds
curl "$BOT/getUpdates?timeout=30"

# 3. in another terminal, a customer writes: the call above answers at once
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/telegram/messages \
  -H 'content-type: application/json' -d '{"profileId":"p-an","text":"Hello"}'

# 4. reply with a button
curl "$BOT/sendMessage" -H 'content-type: application/json' \
  -d '{"chat_id":<message.chat.id>,"text":"What would you like?","reply_markup":{"inline_keyboard":[[{"text":"Menu","callback_data":"menu"}]]}}'

# 5. or receive updates by webhook
curl "$BOT/setWebhook" -d url=http://127.0.0.1:3000/webhooks/telegram -d secret_token=my_secret
```

## Where each part comes from

Read on 30/12/2026. Nothing was checked against the real Telegram.

| Part                                                            | Page                                                                                                                                   |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Addresses, ways to send parameters, shape of the answers        | [Making requests](https://core.telegram.org/bots/api#making-requests)                                                                  |
| `getUpdates`, `setWebhook`, `getWebhookInfo`, the secret header | [Getting updates](https://core.telegram.org/bots/api#getting-updates)                                                                  |
| A method in the answer to a webhook                             | [Making requests when getting updates](https://core.telegram.org/bots/api#making-requests-when-getting-updates)                        |
| Messages, keyboards, files, commands, members                   | [Available types](https://core.telegram.org/bots/api#available-types), [methods](https://core.telegram.org/bots/api#available-methods) |
| `HTML`, `MarkdownV2`, `Markdown`                                | [Formatting options](https://core.telegram.org/bots/api#formatting-options)                                                            |
| Editing and deleting                                            | [Updating messages](https://core.telegram.org/bots/api#updating-messages)                                                              |
| Privacy mode, start parameter                                   | [Bot features](https://core.telegram.org/bots/features#privacy-mode)                                                                   |
| 20 messages a minute in a group                                 | [Bots FAQ](https://core.telegram.org/bots/faq#my-bot-is-hitting-limits-how-do-i-avoid-this)                                            |

## Assumptions

The documentation is silent here, and api-sim picks one behaviour. Do not build on it:

- The codes and the words of errors: 400 for a wrong call, 401 for a wrong token, 403 when the bot is blocked or gone, 404 for an unknown method, 409 for `getUpdates` beside a webhook. Only 429 with `retry_after` is documented.
- How long Telegram waits for a webhook (60 seconds here), when it tries again (10 seconds to 1 hour, eight times) and that it then gives up; the words in `last_error_message`; the order of the updates.
- `getUpdates` waits 50 seconds at most, and two calls at once do not disturb each other.
- What is kept: the newest 500 updates, 200 messages a chat, 50 files with 10 MB together. A file above 5 MB, or one pushed out by newer ones, can no longer be downloaded.
- Message numbers run on over all chats, and a button can be answered at any time.

## Known differences

- A webhook address may be `http://` on any port, which the real service does not take, so that your app can run on your own computer.
- A changed privacy mode holds at once. At the real Telegram the bot must be added to the group again.
- A picture or document sent by address is not downloaded: a sample stands in its place.
- Pictures are PNG or JPEG and come in one size.
- The options for notifications, protected content and link previews are accepted and change nothing.
- One bot for each shop, no channels, supergroups, topics, inline mode, payments or edits by a person.
