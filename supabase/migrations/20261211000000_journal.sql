-- SLO Drip training journal.
--
-- Security model (enforced by the database, not just the app):
--   - Row Level Security: a person can only ever see or change their own entries.
--   - Two-step verification is required: every journal read or write, and account
--     deletion, needs a session that finished MFA (JWT claim aal = 'aal2'). A bug in the
--     app, or a stolen password alone, cannot reach anyone's journal.
--   - Data minimization: a date, the workout id, the level, done or not, effort (1-10) and
--     short notes. No location, no body measurements. Every field is bounded.
--   - Account deletion removes the sign-in and, by cascade, every journal entry.
--   - Anonymous visitors get no access at all.

create table public.journal_entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry_date  date not null,
  workout_id  text not null check (workout_id ~ '^[a-z0-9-]{1,64}$'),
  level       text not null check (level in ('amateur', 'bro', 'athlete')),
  completed   boolean not null default false,
  effort      smallint check (effort between 1 and 10),
  notes       text not null default '' check (char_length(notes) <= 2000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- One entry per person per day; the app updates it instead of adding duplicates.
  unique (user_id, entry_date),
  -- No entries for the far past or future (typos, scripted junk).
  check (entry_date between date '2020-01-01' and date '2100-12-31')
);

comment on table public.journal_entries is
  'One training-journal entry per person per day. Owner-only, MFA-only (see policies).';

-- Keep updated_at honest, and never let an update move an entry to another person.
create function public.journal_entries_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.user_id := old.user_id;
  new.created_at := old.created_at;
  return new;
end;
$$;

create trigger journal_entries_touch
  before update on public.journal_entries
  for each row execute function public.journal_entries_touch();

-- ---------------------------------------------------------------- Access rules

alter table public.journal_entries enable row level security;
-- Table owners bypass RLS unless forced; force it so no path skips the rules.
alter table public.journal_entries force row level security;

-- Anonymous visitors: nothing.
revoke all on public.journal_entries from anon;
-- Signed-in people: only these four operations, still filtered by the policies below.
revoke all on public.journal_entries from authenticated;
grant select, insert, update, delete on public.journal_entries to authenticated;

-- Owner only.
create policy "journal: owner can read"
  on public.journal_entries for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "journal: owner can add"
  on public.journal_entries for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "journal: owner can edit"
  on public.journal_entries for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "journal: owner can delete"
  on public.journal_entries for delete to authenticated
  using ((select auth.uid()) = user_id);

-- MFA required. RESTRICTIVE means it must pass in addition to the owner policies above.
create policy "journal: two-step verification required"
  on public.journal_entries as restrictive for all to authenticated
  using ((select auth.jwt() ->> 'aal') = 'aal2')
  with check ((select auth.jwt() ->> 'aal') = 'aal2');

-- ---------------------------------------------------------------- Account deletion

-- Deletes the caller's own account and, by cascade, all of their journal entries.
-- Runs with the owner's rights (it must delete from auth.users), so it checks the caller
-- itself: signed in, MFA completed, and it can only ever delete the caller.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    raise exception 'Two-step verification required' using errcode = '42501';
  end if;
  delete from auth.users where id = me;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
