-- Waits until no release that runs reads the table: up to 0.1.2 the confirmation and reset mails kept their links in it. Sign-up signs the
-- person in without a mail since then, so nothing writes or reads it.
drop table public.identity_email_tokens;
