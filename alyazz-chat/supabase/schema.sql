create sequence public.aly_seq start 100001;
create table public.profiles(
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,20}$'),
  code text unique not null default ('ALY-'||nextval('public.aly_seq')),
  bio text not null default '' check (length(bio)<=160)
);
create table public.messages(
  id bigint generated always as identity primary key,
  sender uuid not null default auth.uid() references public.profiles on delete cascade,
  recipient uuid not null references public.profiles on delete cascade,
  body text not null check (length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index on public.messages(sender,created_at);
create index on public.messages(recipient,created_at);

create function public.new_user() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into public.profiles(id,username)
  values(new.id, lower(new.raw_user_meta_data->>'username'));
  return new;
end $$;
create trigger on_signup after insert on auth.users
for each row execute function public.new_user();

alter table public.profiles enable row level security;
alter table public.messages enable row level security;

revoke all on public.profiles, public.messages from anon, authenticated;
grant select, update(username,bio) on public.profiles to authenticated;
grant select, insert(recipient,body), update(read_at) on public.messages to authenticated;
grant select on public.profiles to service_role;

create policy p_read on public.profiles for select to authenticated using (true);
create policy p_edit on public.profiles for update to authenticated
  using (id=auth.uid()) with check (id=auth.uid());
create policy m_read on public.messages for select to authenticated
  using (auth.uid() in (sender,recipient));
create policy m_send on public.messages for insert to authenticated
  with check (sender=auth.uid() and recipient<>auth.uid());
create policy m_mark on public.messages for update to authenticated
  using (recipient=auth.uid()) with check (recipient=auth.uid());

alter publication supabase_realtime add table public.messages;
