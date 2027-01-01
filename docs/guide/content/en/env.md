# Environment keys

`SIM_*` keys control the simulator. This page lists no secret value.

| Key                    | Default                 | Meaning                                                                                                                                         |
| ---------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `SIM_LISTEN`           | `127.0.0.1`             | Address the API and the vendor ports listen on. Anything but `127.0.0.1` lets other machines in, and the simulator logs a warning.              |
| `SIM_PUBLIC_HOST`      | `127.0.0.1`             | Host written into simulator addresses and accepted in the `Host` header. The web app reads it too.                                              |
| `SIM_VENDOR_BASE_PORT` | `4911` | Port of SePay; the other vendors take the ports after it, as in [the table of ports](./start.md#ports). `0` picks free ports. |
| `SIM_VENDOR_DOMAIN`    | unset                   | A bare domain (such as `example.com`). Vendors are at `https://<vendor>.<domain>`; webhooks go to listed hosts only. A bad value stops the API. |
| `SIM_CONTROL_HOSTS`    | empty                   | Extra host names allowed to call the control API, comma separated.                                                                              |
| `SIM_UI_ORIGIN`        | `http://127.0.0.1:4900` | Address of the web app. Vendor sign-in pages redirect there; a browser on this origin may call the control API.                                 |
| `SIM_OPERATORS`        | empty                   | Who may change what everybody has: account ids, comma separated. Empty: nobody, and each person has shops of their own. `everyone`: one set of shops for all; the local stacks set this. See [who sees what](./server.md#who-sees-what). |
| `SIM_WEBHOOK_HOSTS`    | empty                   | Hosts besides loopback that may receive webhooks, comma separated.                                                                              |
| `SIM_DATA_DIR`         | `.sim` at the repo root | Where simulation data is saved (`state.json`).                                                                                                  |
| `REALTIME_REDIS_URL`   | none, required          | The Redis that carries the events of the live stream to every copy of the API, such as `redis://127.0.0.1:4995`. The password goes apart, in `REALTIME_REDIS_PASSWORD`. |
| `REALTIME_HUB`         | `redis`                 | `memory` is for a single API process only; it then needs no Redis.                                                                              |
| `SIM_API_ORIGIN`       | `http://127.0.0.1:4901` | Web app only: where `/_sim` is forwarded.                                                                                                       |

Like every API key, `<NAME>_FILE` reads the value from a file.

## Other keys you may meet

| Key                   | Meaning                                                                                                              |
| --------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `PORT`                | API port: `4901`, set from `.starcistacks/application-stacks.yaml` under `starci app stack up`.                      |
| `AUTH_SIGNUP_ALLOWED` | Empty: anyone may sign up. `none`: closed. A comma-separated list of emails: only those, also with Google or GitHub. |

The other keys (database, storage, signing key) are listed in `.starcistacks/dev/app/runtime/env/KEYS.md`.

The 10 second delay of the `slow` mode is fixed.
