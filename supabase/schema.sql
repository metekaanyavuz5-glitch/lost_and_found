-- Campus Lost & Found — shared schema (profiles / items / claims)
-- Run this once in the Supabase project's SQL editor after the project is created.
-- Also create a public Storage bucket named `item-images` (Dashboard -> Storage -> New bucket -> Public).

-- ============================================================
-- Tables
-- ============================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text,
  created_at timestamptz not null default now()
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('lost', 'found')),
  title text not null,
  description text not null,
  category text not null check (
    category in (
      'Electronics', 'Wallet / Money', 'Keys', 'Bag', 'Clothing',
      'Books', 'ID / Cards', 'Accessories', 'Other'
    )
  ),
  location text not null,
  item_date date not null,
  image_url text not null,
  status text not null default 'open' check (status in ('open', 'claimed', 'returned', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists items_owner_id_idx on public.items (owner_id);
create index if not exists items_status_idx on public.items (status);

create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  claimant_id uuid not null references public.profiles (id) on delete cascade,
  message text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  -- one claim per (item, user) ever — including after a rejection, so a
  -- rejected claimant can't just resubmit.
  unique (item_id, claimant_id)
);

create index if not exists claims_item_id_idx on public.claims (item_id);
create index if not exists claims_claimant_id_idx on public.claims (claimant_id);

-- keep items.updated_at current on every update
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists items_set_updated_at on public.items;
create trigger items_set_updated_at
  before update on public.items
  for each row
  execute function public.set_updated_at();

-- ============================================================
-- Auto-create a profile row right after signup (name filled in later
-- at /profile-setup; email comes straight from auth.users).
-- ============================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ============================================================
-- accept_claim: single atomic operation — the accepted claim, the
-- item, and every other pending claim on that item all move together.
-- SECURITY INVOKER (default) so it still runs as the calling user and
-- is still subject to the RLS policies below.
-- ============================================================

create or replace function public.accept_claim(p_claim_id uuid)
returns void
language plpgsql
as $$
declare
  v_item_id uuid;
begin
  select item_id into v_item_id from public.claims where id = p_claim_id;

  if v_item_id is null then
    raise exception 'Claim not found';
  end if;

  update public.claims set status = 'accepted' where id = p_claim_id;
  update public.items set status = 'claimed' where id = v_item_id;
  update public.claims
    set status = 'rejected'
    where item_id = v_item_id and id <> p_claim_id and status = 'pending';
end;
$$;

-- ============================================================
-- Row Level Security
-- ============================================================

alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.claims enable row level security;

-- profiles: a user can only read/write their own full row (email
-- included) directly — no blanket "authenticated can read everyone"
-- policy. Other people's names are exposed only via the
-- public_profiles view below (no email column at all, so it can't
-- leak regardless of RLS); other people's emails are exposed only via
-- the accepted-claim-gated functions further down. This is what makes
-- "hide the email until accepted" a database-level rule instead of
-- something the app merely chooses not to render.
create policy "users can read their own profile"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

create policy "users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "users can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Safe-to-share subset (id, name — never email) for showing item
-- owners' / claimants' display names anywhere in the UI. A plain view
-- like this runs with its owner's (the migration role's) privileges,
-- so it bypasses the querying user's own-row-only policy above and
-- returns everyone's name — but since email is never a column in the
-- view, it structurally cannot leak through this path.
create or replace view public.public_profiles as
  select id, name from public.profiles;

grant select on public.public_profiles to anon, authenticated;

-- Contact-reveal functions: return a name+email pair only once the
-- specific accepted-claim relationship exists for the calling user.
-- SECURITY DEFINER so they can read across profiles, but each one
-- re-checks the accepted-claim condition itself before returning
-- anything — so this is the actual enforcement, not just a shortcut
-- around RLS.

create or replace function public.get_owner_contact(p_item_id uuid)
returns table (name text, email text)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.claims
    where claims.item_id = p_item_id
      and claims.claimant_id = auth.uid()
      and claims.status = 'accepted'
  ) then
    return;
  end if;

  return query
    select p.name, p.email
    from public.items i
    join public.profiles p on p.id = i.owner_id
    where i.id = p_item_id;
end;
$$;

grant execute on function public.get_owner_contact(uuid) to authenticated;

create or replace function public.get_claimant_contact(p_claim_id uuid)
returns table (name text, email text)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1
    from public.claims c
    join public.items i on i.id = c.item_id
    where c.id = p_claim_id
      and c.status = 'accepted'
      and i.owner_id = auth.uid()
  ) then
    return;
  end if;

  return query
    select p.name, p.email
    from public.claims c
    join public.profiles p on p.id = c.claimant_id
    where c.id = p_claim_id;
end;
$$;

grant execute on function public.get_claimant_contact(uuid) to authenticated;

-- items: browsing is open to everyone (incl. signed-out visitors);
-- only the owner may write.
create policy "items are publicly readable"
  on public.items for select
  using (true);

create policy "authenticated users can create items"
  on public.items for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "owners can update their items"
  on public.items for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- delete only when the item has no pending/accepted claim — everything
-- else must go through "Close Listing" (an update, covered above).
create policy "owners can delete unclaimed items"
  on public.items for delete
  to authenticated
  using (
    owner_id = auth.uid()
    and not exists (
      select 1 from public.claims
      where claims.item_id = items.id
        and claims.status in ('pending', 'accepted')
    )
  );

-- claims: visible to the claimant and to the item's owner only.
create policy "claimants and item owners can read claims"
  on public.claims for select
  to authenticated
  using (
    claimant_id = auth.uid()
    or exists (
      select 1 from public.items
      where items.id = claims.item_id and items.owner_id = auth.uid()
    )
  );

-- only claims on an open `found` item, and never on your own item
-- (claimed/returned/closed items are rejected here too).
create policy "authenticated users can claim open found items"
  on public.claims for insert
  to authenticated
  with check (
    claimant_id = auth.uid()
    and exists (
      select 1 from public.items
      where items.id = claims.item_id
        and items.type = 'found'
        and items.status = 'open'
        and items.owner_id <> auth.uid()
    )
  );

-- only the item owner accepts/rejects (accept_claim() above runs as
-- the owner, so it goes through this same policy).
create policy "item owners can update claims on their items"
  on public.claims for update
  to authenticated
  using (
    exists (
      select 1 from public.items
      where items.id = claims.item_id and items.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.items
      where items.id = claims.item_id and items.owner_id = auth.uid()
    )
  );

-- ============================================================
-- Storage: item-images bucket
-- Create the bucket itself from the Dashboard first (Public ON), then
-- run this section to set its access policies.
-- Path convention: item-images/{user_id}/{unique_filename}
-- ============================================================

create policy "item images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'item-images');

create policy "users can upload to their own item-images folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "users can delete from their own item-images folder"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
