# Modes

Each vendor has its own mode, so you can test a failing or slow vendor. In the web app, choose it on the vendor's **Try it** tab: **Normal**, **Duplicate**, **10 s slow**, **Error 500**, **Token expired**. Choose **Next time only** or **Until changed**; **Back to normal** turns it off.

| Mode        | API calls from your app               | Webhooks                           |
| ----------- | ------------------------------------- | ---------------------------------- |
| `normal`    | Answered normally                     | Sent normally                      |
| `duplicate` | No change                             | Two copies; one accepted is enough |
| `slow`      | Waits 10 seconds, then answers        | Waits 10 seconds, then sends       |
| `error`     | Answers 500                           | No change                          |
| `expired`   | Token has expired (token routes only) | No change                          |

This call needs `$TOKEN`, see [sign in from a script](./control-api.md#sign-in-from-a-script).

```sh
curl -H "Authorization: Bearer $TOKEN" -X PUT http://127.0.0.1:4901/_sim/mode/meta \
  -H 'content-type: application/json' \
  -d '{"mode":"error","times":1,"errorKind":"after"}'
```

- `errorKind`: `before` (default) answers 500 without doing the work; `after` does the work and then answers 500. Use `after` to test your app repeating an operation that already happened.
- `times`: 1 to 1000, how many uses before returning to `normal`. Omit it to keep the mode.
- `expired`: for Meta, Google, TikTok and Zalo the simulator revokes tokens at once and returns to `normal`; old tokens are refused, so your app must refresh or sign in again. The sample Meta page token is revoked too, until you reset. For SePay and Telegram the mode stays `expired` until you change it (`times` has no effect); at Telegram every call with the token then answers 401. At Haravan the tokens given to apps expire; Sapo has no token that expires.
