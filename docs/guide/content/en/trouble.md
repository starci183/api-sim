# Troubleshooting

Control API errors look like `{"code": ..., "kind": ..., "message": ..., "params": ...}`.

| Message                                                                           | Cause                                              | Fix                                                      |
| --------------------------------------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------- |
| `Forbidden: unknown Host`                                                         | A vendor port was called with an unknown host name | Use `127.0.0.1`, or set `SIM_PUBLIC_HOST`                |
| `You need to sign in to do this.` (401)                                           | A `/_sim` call without a token, or an expired one  | [Sign in again](./control-api.md#sign-in-from-a-script)  |
| `The origin of the request is not allowed.`                                       | `POST /auth/login` without `Origin`                | Add `-H 'Origin: http://localhost:4900'`                 |
| `This address may not sign up.`                                                   | `AUTH_SIGNUP_ALLOWED` does not list this email     | Add it, or unset the key                                 |
| `This email already has an account. Sign in, or use another email.` | Somebody signed up with this email before | Sign in, or sign up with another email |
| `Unknown Host.`                                                                   | `/_sim` was called with an unknown host name       | Add it to `SIM_CONTROL_HOSTS`                            |
| `Calls from another site are refused.`                                            | Another web page called `/_sim` from a browser     | Call from a server or the command line                   |
| `This Origin may not call the control API.`                                       | The `Origin` is not the web app                    | Set `SIM_UI_ORIGIN`                                      |
| `This is a host of a real vendor; the simulator never sends a webhook there.`     | The webhook points at a real vendor                | Point it at your app                                     |
| `This host may not receive webhooks; list it in SIM_WEBHOOK_HOSTS to allow it.`   | The host is not listed                             | Add it to `SIM_WEBHOOK_HOSTS`                            |
| `The host of the webhook address cannot be resolved.`                             | The name does not resolve                          | Check the address (in Docker use `host.docker.internal`) |
| `The webhook address must start with http:// or https:// and carry no user name.` | Bad address                                        | Fix the address                                          |
| `There is no setting "key".`                                                      | Wrong setting name                                 | Read `fields` at `GET /_sim/state/<vendor>`              |
| `No action "x" at "sepay".`                                                       | Wrong action name                                  | See the vendor page                                      |
| `No vendor "x".`                                                                  | Wrong vendor id                                    | `sepay`, `meta`, `google`, `tiktok`, `zalo`, `telegram`, `haravan`, `sapo`  |
| `At least one profile must remain.`                                               | Deleting the last profile                          | Create another one first                                 |

## It does not start

A busy port or a missing tool: run `npx starci app stack doctor --env dev/app` (way 2), or check that Docker runs and ports 4900 to 4994 are free (way 1).

## No webhook arrives

In the web app, repeat the action on the **Try it** tab: **Done, and no webhook was sent** appears under the button with the reason. Or check in turn:

1. Is the address set? Without it `deliveryIds` is `[]`.
2. Meta: did your app call `POST /{page}/subscribed_apps`? With no subscribed field nothing is sent.
3. SePay: `eventType` or `skipWithoutCode` may skip the transaction; see `skipped` in the data.
4. Google: did your app create a watch channel?
5. Read the log: `curl -H "Authorization: Bearer $TOKEN" "http://127.0.0.1:4901/_sim/log?vendor=meta&kind=webhook"`.

## An app in Docker receives nothing

Inside a container, `127.0.0.1` is the container itself. When api-sim runs with Compose, use `http://host.docker.internal:<port>/...`.
