-- Already applied to the current project. Run it in the SQL Editor only when setting up a new one.
create table public.letter_totals (
  id boolean primary key default true check (id),
  clicks bigint not null default 0,
  visits bigint not null default 0,
  active_seconds bigint not null default 0
);
alter table public.letter_totals enable row level security;
revoke all on public.letter_totals from anon, authenticated;
insert into public.letter_totals default values;

-- The public page can only add to the totals, never read them.
-- shortcut: counts can be faked by anyone with the page's key, add rate limiting if that matters
create function public.letter_count(kind text, seconds integer default 0)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if kind = 'click' then
    update public.letter_totals set clicks = clicks + 1 where id;
  elsif kind = 'visit' then
    update public.letter_totals set visits = visits + 1 where id;
  elsif kind = 'time' and seconds between 1 and 86400 then
    update public.letter_totals set active_seconds = active_seconds + seconds where id;
  else
    raise exception 'invalid event';
  end if;
end $$;
revoke all on function public.letter_count(text, integer) from public, authenticated;
grant execute on function public.letter_count(text, integer) to anon;
