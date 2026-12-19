-- belihaazi.com: the "Let's talk" message box.
-- Run once in Supabase → SQL Editor, after setup.sql. Safe to run again.
--
-- Messages are stored in `messages` and emailed to you through Resend the moment they arrive.
-- Before running, put your Resend API key in the vault (one line, once):
--   select vault.create_secret('re_YOUR_KEY_HERE', 'resend_api_key');
-- Without the key, messages are still stored and can be read in Table Editor → messages.

create extension if not exists pg_net;

create table if not exists messages (
  id         bigint generated always as identity primary key,
  name       text not null,
  email      text not null,
  body       text not null,
  ip_hash    text,
  emailed    boolean not null default false,
  created_at timestamptz not null default now()
);
alter table messages enable row level security;
revoke all on messages from anon, authenticated;

-- the only way in: validated, rate-limited, with the same bot trap as comments
create or replace function send_message(n text, e text, m text, website text default '')
returns boolean language plpgsql security definer set search_path = public as $$
declare h text := _ip_hash(); nn text := btrim(n); ee text := lower(btrim(e)); mm text := btrim(m);
begin
  if coalesce(website, '') <> '' then return true; end if;
  if length(nn) not between 1 and 80 then raise exception 'name must be 1 to 80 characters'; end if;
  if length(ee) > 254 or ee !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'that email does not look right'; end if;
  if length(mm) not between 2 and 4000 then raise exception 'message must be 2 to 4000 characters'; end if;
  if (select count(*) from messages x where x.ip_hash = h and x.created_at > now() - interval '1 hour') >= 3
     or (select count(*) from messages x where x.created_at > now() - interval '1 day') >= 60 then
    raise exception 'too many messages, try again a little later';
  end if;
  insert into messages (name, email, body, ip_hash) values (nn, ee, mm, h);
  return true;
end $$;

revoke all on function send_message(text, text, text, text) from public;
grant execute on function send_message(text, text, text, text) to anon;

-- email each new message on, with Reply-To set to the sender
create or replace function _email_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare k text;
begin
  select decrypted_secret into k from vault.decrypted_secrets where name = 'resend_api_key' limit 1;
  if k is null then return new; end if;
  perform net.http_post(
    url     := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || k, 'Content-Type', 'application/json'),
    body    := jsonb_build_object(
      'from',     'belihaazi.com <messages@belihaazi.com>',
      'to',       jsonb_build_array('utkarsh@1001stories.in'),
      'reply_to', new.email,
      'subject',  'Let''s talk: ' || new.name,
      'text',     new.body || E'\n\n— ' || new.name || ' <' || new.email || E'>\nSent from belihaazi.com')
  );
  update messages set emailed = true where id = new.id;
  return new;
end $$;
revoke all on function _email_message() from public, anon, authenticated;

drop trigger if exists messages_email on messages;
create trigger messages_email after insert on messages for each row execute function _email_message();
