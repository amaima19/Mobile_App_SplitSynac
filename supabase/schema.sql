-- TABLES (money is stored in paisa)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz default now()
);

create table public.group_members (
  group_id uuid references public.groups(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  primary key (group_id, user_id)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null,
  amount bigint not null check (amount > 0),
  date date not null default current_date,
  paid_by uuid not null references public.profiles(id),
  shared_by uuid[] not null,
  created_at timestamptz default now()
);

create table public.settlements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  from_user uuid not null references public.profiles(id),
  to_user uuid not null references public.profiles(id),
  amount bigint not null check (amount > 0),
  created_at timestamptz default now()
);

-- AUTO-CREATE A PROFILE WHEN SOMEONE REGISTERS
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', 'User'), lower(new.email));
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- SECURITY (Row Level Security)
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.expenses enable row level security;
alter table public.settlements enable row level security;

create or replace function public.is_group_member(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.group_members
    where group_id = gid and user_id = auth.uid()
  );
$$;

create policy "profiles: signed-in users can read"
  on public.profiles for select to authenticated using (true);

create policy "groups: members can read"
  on public.groups for select to authenticated
  using (created_by = auth.uid() or public.is_group_member(id));
create policy "groups: user can create"
  on public.groups for insert to authenticated
  with check (created_by = auth.uid());

create policy "members: members can read"
  on public.group_members for select to authenticated
  using (public.is_group_member(group_id));
create policy "members: only creator can add"
  on public.group_members for insert to authenticated
  with check (exists (
    select 1 from public.groups g
    where g.id = group_id and g.created_by = auth.uid()
  ));

create policy "expenses: members can read"
  on public.expenses for select to authenticated
  using (public.is_group_member(group_id));
create policy "expenses: members can add"
  on public.expenses for insert to authenticated
  with check (public.is_group_member(group_id));

create policy "settlements: members can read"
  on public.settlements for select to authenticated
  using (public.is_group_member(group_id));
create policy "settlements: members can add"
  on public.settlements for insert to authenticated
  with check (public.is_group_member(group_id));

-- PERMISSIONS AND REAL-TIME
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

alter publication supabase_realtime
  add table public.expenses, public.settlements, public.group_members;

create policy "groups: creator can delete"
  on public.groups for delete to authenticated
  using (created_by = auth.uid());