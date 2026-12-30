# TikTok

Simulates TikTok Login Kit, Display API and Content Posting API. Sample accounts belong to the profiles `p-an` and `p-binh`.

Local address: `http://127.0.0.1:4914`. Public: `https://tiktok.api-sim.starci.org`.

Further [shops](../shops.md) have their own keys, webhook address and data here; add `?shop=<id>` to the `/_sim` calls below. Sign in there as the shop with `"profileId": "shop:<id>"`.

## Settings

Open **TikTok** in the menu, choose the **Settings** tab, change the values and press **Save settings**. The address that receives webhooks is in **Webhook address**; left empty, nothing is sent.

| Key            | On screen                           | Default   | Meaning                                           |
| -------------- | ----------------------------------- | --------- | ------------------------------------------------- |
| `clientKey`    | **Client key**                      | generated | Client key (`sim_ck_...`)                         |
| `clientSecret` | **Client secret**                   | generated | Client secret, also signs webhooks (`sim_cs_...`) |
| `audited`      | **App passed the audit**            | `false`   | Unaudited apps may only post `SELF_ONLY`          |
| `autoFinish`   | **Finish publishing automatically** | `true`    | A post finishes by itself after 5 seconds         |

## Sign-in and consent

`GET /v2/auth/authorize/` (`client_key`, `redirect_uri`, comma separated `scope`, `response_type=code`, `state`, PKCE `S256` with a hex SHA-256 challenge) redirects to `<web>/tiktok/authorize?request=<id>`. On that page, choose who you play and the permissions, then press **Allow** or **Deny** (you must be signed in to api-sim); scripts use the `sign-in` action. `POST /v2/oauth/token/` returns an `access_token` (2 hours) and `refresh_token` (180 days); a refresh kills the old pair. `POST /v2/oauth/revoke/` revokes.

Scopes: `user.info.basic`, `user.info.profile`, `user.info.stats`, `video.list`, `video.publish`, `video.upload`.

## Endpoints

| Method and path                                                              | What it does                                    |
| ---------------------------------------------------------------------------- | ----------------------------------------------- |
| `GET /v2/auth/authorize/`, `POST /v2/oauth/token/`, `POST /v2/oauth/revoke/` | OAuth                                           |
| `GET /v2/user/info/?fields=`                                                 | Account info                                    |
| `POST /v2/video/list/?fields=`, `/v2/video/query/?fields=`                   | Videos                                          |
| `POST /v2/post/publish/creator_info/query/`                                  | What may be posted                              |
| `POST /v2/post/publish/video/init/`, `/inbox/video/init/`                    | Start a post (`PULL_FROM_URL` or `FILE_UPLOAD`) |
| `PUT /upload/video/:id`                                                      | Upload chunks (`content-range`)                 |
| `POST /v2/post/publish/status/fetch/`                                        | Status                                          |

## Webhook events

| Event                     | When                      |
| ------------------------- | ------------------------- |
| `video.publish.completed` | Post finished             |
| `video.upload.failed`     | Post failed               |
| `authorization.removed`   | The person revoked access |

Body: `{"client_key", "event", "create_time", "user_openid", "content"}`; `content` is a JSON string. `share_id` equals `publish_id` (**guess**).

## Actions

Open **TikTok** in the menu, tab **Try it**: choose an action, fill in the form and press the button that carries its name. Where a person does the action, the one you play is shown above the form; press **Change** to play someone else. At the right is **What your app received** ([how to read it](../index.md#in-the-web-app)). Scripts use the API:

| Button on screen  | Action `POST /_sim/tiktok/<name>` | Body                                              | What it does                       |
| ----------------- | --------------------------------- | ------------------------------------------------- | ---------------------------------- |
| **Grant access**  | `sign-in`                         | `{"requestId", "allow", "profileId"?, "scopes"?}` | Allow sign-in                      |
| **Finish a post** | `publish-finish`                  | `{"publishId", "failReason"?}`                    | Finish a post, successfully or not |
| **Revoke access** | `revoke`                          | `{"profileId"}`                                   | The person revokes access          |

## Example from token to webhook

`/_sim` calls need `$TOKEN`: see [sign in from a script](../control-api.md#sign-in-from-a-script). The vendor's own endpoints take the vendor's token only.

Set your app's webhook address first (port 3000 here; with Docker use `host.docker.internal`).

```sh
# 1. webhook
curl -H "Authorization: Bearer $TOKEN" -X PUT http://127.0.0.1:4901/_sim/app/tiktok -H 'content-type: application/json' \
  -d '{"webhookUrl":"http://127.0.0.1:3000/webhooks/tiktok"}'

# 2. clientKey, clientSecret: settings.values
curl -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4901/_sim/state/tiktok

# 3. sign in (read request=... from the Location header)
curl -i "http://127.0.0.1:4914/v2/auth/authorize/?client_key=<clientKey>&redirect_uri=http://127.0.0.1:3000/callback&response_type=code&scope=user.info.basic,video.publish&state=s1"
curl -H "Authorization: Bearer $TOKEN" -X POST http://127.0.0.1:4901/_sim/tiktok/sign-in -H 'content-type: application/json' \
  -d '{"requestId":"<request>","allow":true,"profileId":"p-an"}'

# 4. exchange the code
curl -X POST http://127.0.0.1:4914/v2/oauth/token/ -d client_key=<clientKey> -d client_secret=<clientSecret> \
  -d grant_type=authorization_code -d code=<code> --data-urlencode redirect_uri=http://127.0.0.1:3000/callback

# 5. post a video (unaudited, so SELF_ONLY); video.publish.completed arrives after about 5 seconds
curl -X POST http://127.0.0.1:4914/v2/post/publish/video/init/ \
  -H 'Authorization: Bearer <access_token>' -H 'content-type: application/json' \
  -d '{"post_info":{"privacy_level":"SELF_ONLY","title":"Thu","brand_content_toggle":false,"brand_organic_toggle":false},"source_info":{"source":"PULL_FROM_URL","video_url":"https://example.test/video.mp4"}}'

# 6. ask for the status
curl -X POST http://127.0.0.1:4914/v2/post/publish/status/fetch/ \
  -H 'Authorization: Bearer <access_token>' -H 'content-type: application/json' \
  -d '{"publish_id":"<publish_id>"}'
```

## Known limits

- The `PULL_FROM_URL` address is never fetched.
- Chunks of 5 MB to 64 MB (**guess**), as are the retry schedule and timeout.
- `post.publish.failed` is not sent.
