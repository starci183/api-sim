-- Waits until no release that runs reads them: up to 0.1.2 the confirmation and reset mails kept their links in the table, and the function
-- stamped the address a link had proven. Sign-up signs the person in without a mail since then, so nothing writes or reads either.
drop table public.identity_email_tokens;
drop function public.be_auth_confirm_user(uuid, timestamp with time zone);
