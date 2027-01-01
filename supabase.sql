-- Run in Supabase SQL Editor. Safe to re-run.
create table if not exists public.letter_totals (
  id boolean primary key default true check (id),
  clicks bigint not null default 0 check (clicks >= 0),
  visits bigint not null default 0 check (visits >= 0),
  active_seconds bigint not null default 0 check (active_seconds >= 0)
);
insert into public.letter_totals (id) values (true) on conflict (id) do nothing;
alter table public.letter_totals enable row level security;

-- Signed-in dashboard users can read aggregate totals.
drop policy if exists "Dashboard users can read letter totals" on public.letter_totals;
create policy "Dashboard users can read letter totals"
on public.letter_totals for select to authenticated using (true);

-- Browser roles cannot directly change table rows.
revoke all on table public.letter_totals from anon, authenticated;
grant select on table public.letter_totals to authenticated;

-- Public page can only increment aggregate counters via this RPC.
create or replace function public.letter_count(kind text, seconds integer default 0)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if kind = 'click' then
    update public.letter_totals set clicks = clicks + 1 where id = true;
  elsif kind = 'visit' then
    update public.letter_totals set visits = visits + 1 where id = true;
  elsif kind = 'time' and seconds between 1 and 30 then
    update public.letter_totals set active_seconds = active_seconds + seconds where id = true;
  else
    raise exception 'invalid analytics event';
  end if;
end;
$$;
revoke all on function public.letter_count(text, integer) from public, authenticated;
grant execute on function public.letter_count(text, integer) to anon;

-- Create the dashboard account in Supabase Dashboard > Authentication > Users.
-- Do not enable public sign-ups for this dashboard.
