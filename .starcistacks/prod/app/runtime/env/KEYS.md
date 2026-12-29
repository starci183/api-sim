# Production environment key roster

This inventory declares names, consumers and mounted file paths. Scaffolding generates the declared encrypted members with placeholder values encrypted to this app's own age recipient. Replace their values through `starci app secret set --env prod/app` after owner provisioning and before creating external secrets. The runtime template tracks no ciphertext; its specs generate members with ephemeral identities in disposable copies. Scaffolding supplies no deployment credential or successful deployment.

| Key | Consumer |
| --- | --- |
| `PORT` | API listener |
| `HTTP_SECURITY_ALLOWED_ORIGINS` | API origin allowlist |
| `CORE_DB_URL` | API least-privilege database connection; reads `CORE_DB_URL_FILE` at `/run/secrets/CORE_DB_URL` |
| `CORE_DB_SCHEMA` | API core database schema |
| `CORE_DB_POOL_MAX` | API core database pool size (default 20) |
| `CORE_DB_ACQUIRE_TIMEOUT` | API core database connection acquire timeout (default 10s) |
| `DB_APP_PASSWORD` | The deploy gives it to the login `core_app`; member `db-app`, granted to no service. `CORE_DB_URL` holds the same password |
| `POSTGRES_PASSWORD` | The db service's superuser password; reads `POSTGRES_PASSWORD_FILE` at `/run/secrets/POSTGRES_PASSWORD` |
| `AUTH_JWT_ISSUER` | API access-token issuer |
| `AUTH_WEB_ORIGIN` | API origin of the web app: where the Google callback lands and the only origin a return address may name |
| `AUTH_JWT_AUDIENCE` | API access-token audience |
| `AUTH_JWT_KEY_ID` | API signing key id, published in the JWKS |
| `AUTH_COOKIE_DOMAIN` | API cookie `Domain` (a bare domain such as `example.com`, no scheme or port); optional while the web and the API share one host, required when they are served on different hosts, because a host-only refresh cookie never reaches the web server's forwarded `Cookie` header |
| `AUTH_COOKIE_NAME` | API refresh cookie name (an RFC 6265 token, default `refresh_token`); optional. Apps that share a parent cookie `Domain` must each set a distinct name, or one app's sign-in overwrites the other's and its refresh cookie reaches the other API |
| `AUTH_JWT_PRIVATE_KEY` | API Ed25519 (EdDSA) signing key; reads `AUTH_JWT_PRIVATE_KEY_FILE` at `/run/secrets/AUTH_JWT_PRIVATE_KEY` |
| `STORAGE_ENDPOINT` | API storage endpoint: the public host of the app's own `storage` service (the ingress routes it to the S3 port, never the console) |
| `STORAGE_REGION` | API storage signing region |
| `STORAGE_BUCKET` | API storage bucket |
| `STORAGE_ACCESS_KEY_ID` | API storage credential; reads `STORAGE_ACCESS_KEY_ID_FILE` at `/run/secrets/STORAGE_ACCESS_KEY_ID` |
| `STORAGE_SECRET_ACCESS_KEY` | API storage credential; reads `STORAGE_SECRET_ACCESS_KEY_FILE` at `/run/secrets/STORAGE_SECRET_ACCESS_KEY` |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURITY` | API outgoing mail server and how its channel is secured (`starttls` is required to succeed, `tls` is implicit TLS) |
| `MAIL_FROM`, `MAIL_FROM_NAME` | API sender address and name of the confirmation and reset mails |
| `MAIL_DEFAULT_LANGUAGE`, `MAIL_CONFIRM_TTL_SECONDS`, `MAIL_RESET_TTL_SECONDS` | API mail language (`vi` or `en`) and link lifetimes; optional |
| `MAIL_USER`, `MAIL_PASSWORD` | API mail server login; optional, the password reads `MAIL_PASSWORD_FILE` at `/run/secrets/MAIL_PASSWORD` |
| `SIM_LISTEN` | API: the address every vendor port binds |
| `SIM_PUBLIC_HOST` | API and web: the host name of the screens |
| `SIM_CONTROL_HOSTS` | API: the further host names the control API answers to |
| `SIM_UI_ORIGIN` | API: the origin of the screens, where a vendor's consent page opens |
| `SIM_VENDOR_DOMAIN` | API: the domain the vendors stand under, each at `https://<vendor>.<domain>` |
| `SIM_WEBHOOK_HOSTS` | API: comma list of the only hosts a webhook may go to; reads `SIM_WEBHOOK_HOSTS_FILE` at `/run/secrets/SIM_WEBHOOK_HOSTS` |
| `SIM_DATA_DIR` | API: the folder of the simulation's state, on the volume `sim-data` |
| `SIM_API_ORIGIN` | Web: where the server side reaches the control API |
| `MP_UI_AUTH` | The mailbox: one line `<user>:<password>`; member `mailbox-auth`, read through `MP_UI_AUTH_FILE` at `/run/secrets/MP_UI_AUTH` |
| `MINIO_ROOT_USER`, `MINIO_ROOT_PASSWORD` | The object store and its loader: member `storage-root`, the same values as `STORAGE_ACCESS_KEY_ID` and `STORAGE_SECRET_ACCESS_KEY`; read through their `_FILE` variables |
| `MP_MAX_MESSAGES`, `MP_SMTP_AUTH_ACCEPT_ANY`, `MP_SMTP_AUTH_ALLOW_INSECURE` | The mailbox: how many mails it keeps, and SMTP inside the stack without a login |
| `DATABASE_URL` | `starci app db migrate` connects as the database's migrator (`core_migrator`), which runs every migration under `SET ROLE core_owner`; the superuser only bootstraps the roles and backs up, and migrate refuses it (`DB_MIGRATE_ROLE`). `starci app db dump` and `contract:emit` read it from the operator's environment |
| `NEXT_PUBLIC_SITE_URL` | Front-end site URL |
| `NEXT_PUBLIC_API_URL` | Front-end auth doors of the API |
| `NEXT_PUBLIC_GRAPHQL_URL` | Front-end GraphQL transport |
| `STATICS_BUCKET`, `STATICS_PREFIX`, `STATICS_PUBLIC` | The `storage-init` job: the bucket, the prefix it mirrors `statics/` into, and whether that prefix alone is publicly readable (`download` or `none`) |
| `NEXT_PUBLIC_STATICS_URL` | Front-end public base of the repo-owned statics: `https://storage.<host>/<bucket>/statics` (the `storage` service, `contexts/media/statics/base-url.yaml`) |

Public front-end configuration is supplied at build time and stays outside sealed custody. Set real values in the `.starcistacks/prod/app/secrets/*.enc` members at the declared paths; their versioned external secrets are `api-sim-prod-app-<member>-v1`. The database deploy workflow reads `DATABASE_URL` from the sealed `database-url` member of its environment; it never enters an API container.
