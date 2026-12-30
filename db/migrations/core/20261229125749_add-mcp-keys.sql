-- The access keys a person makes to give to an AI client of the MCP door. Only the SHA-256 of a key's secret is stored, so
-- a key is shown once, when it is made. `slot` numbers the live keys of one account from 1 to 10: a revoked or expired key
-- gives its slot up (null), and the unique constraint on (user_id, slot) is what holds the limit when two calls arrive at once.

create table public.access_keys (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users (id) on delete cascade,
    name varchar(60) not null check (char_length(name) between 1 and 60),
    secret_sha256 varchar(64) not null check (secret_sha256 ~ '^[0-9a-f]{64}$'),
    slot smallint check (slot between 1 and 10),
    created_at timestamptz not null default now(),
    last_used_at timestamptz,
    revoked_at timestamptz,
    expires_at timestamptz,
    constraint access_keys_user_slot_key unique (user_id, slot)
);

create index access_keys_user_created_idx on public.access_keys (user_id, created_at);

alter table public.access_keys enable row level security;
alter table public.access_keys force row level security;

revoke all on table public.access_keys from public, anon, authenticated;
grant select, insert, update on table public.access_keys to core_app;

create policy access_keys_core_app_all on public.access_keys
    for all to core_app using (current_user = 'core_app') with check (current_user = 'core_app');
