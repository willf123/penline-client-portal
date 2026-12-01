-- =====================================================================
-- Penline client dashboard: initial schema
--
-- Security model
--   * Every table has RLS enabled.
--   * The browser/publishable key (roles anon + authenticated) is READ-ONLY:
--     authenticated users may SELECT rows they're entitled to; anon sees nothing.
--   * All writes go through Next.js Server Actions, which validate input,
--     authorize the caller (and prove access by reading through RLS), then
--     write with the server-only secret key. No INSERT/UPDATE/DELETE is
--     granted to anon/authenticated, so the public API can't mutate data.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
create type public.org_role as enum ('owner', 'admin', 'member', 'viewer');
create type public.staff_role as enum ('admin', 'editor', 'writer');
create type public.order_status as enum (
  'draft', 'submitted', 'in_progress', 'in_review', 'delivered',
  'revision_requested', 'completed', 'on_hold', 'cancelled'
);

create sequence public.order_number_seq start 1001;
create sequence public.invoice_number_seq start 1;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  full_name text not null default '' check (char_length(full_name) <= 120),
  avatar_color text not null default '#4f46e5',
  phone text not null default '',
  timezone text not null default 'America/New_York',
  notification_prefs jsonb not null default '{
    "delivery": {"email": true, "inApp": true},
    "comment":  {"email": true, "inApp": true},
    "status":   {"email": true, "inApp": true},
    "billing":  {"email": true, "inApp": true},
    "product":  {"email": false, "inApp": true}
  }'::jsonb,
  last_active_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  slug text not null unique,
  plan text not null default 'starter' check (plan in ('starter', 'growth', 'scale')),
  status text not null default 'active' check (status in ('active', 'paused', 'churned')),
  balance_cents bigint not null default 0,
  logo_color text not null default '#4f46e5',
  industry text not null default '',
  website text not null default '',
  address text not null default '',
  instructions text not null default '',
  phone text not null default '',
  country text not null default '',
  contact_name text not null default '',
  contact_email text not null default '',
  client_settings jsonb not null default '{}'::jsonb,
  billing jsonb not null default '{"lowBalanceAlerts": true, "autoTopUp": false, "invoiceAttachments": false, "monthlyBudgetCents": 400000}'::jsonb,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.memberships (
  org_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.org_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  email text not null check (email = lower(email)),
  role public.org_role not null default 'member',
  invited_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (org_id, email)
);
create index invitations_email_idx on public.invitations (email);

create table public.staff_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles (id) on delete set null,
  name text not null,
  email text not null unique check (email = lower(email)),
  role public.staff_role not null default 'writer',
  specialties text[] not null default '{}',
  capacity_words integer not null default 10000 check (capacity_words >= 0),
  rating numeric(2, 1) not null default 5.0,
  avatar_color text not null default '#0891b2',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.brand_profiles (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  voice text not null default '',
  tone text[] not null default '{}',
  audience text not null default '',
  dos text[] not null default '{}',
  donts text[] not null default '{}',
  refs text[] not null default '{}',
  is_default boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index brand_profiles_org_idx on public.brand_profiles (org_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number bigint not null unique default nextval('public.order_number_seq'),
  org_id uuid not null references public.organizations (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  title text not null check (char_length(title) between 1 and 200),
  content_type text not null check (content_type in (
    'blog_post', 'seo_article', 'landing_page', 'email_sequence',
    'product_descriptions', 'social_posts', 'whitepaper', 'case_study')),
  status public.order_status not null default 'submitted',
  word_count integer not null check (word_count > 0),
  quantity integer not null default 1 check (quantity > 0),
  turnaround text not null check (turnaround in ('standard', 'express', 'rush')),
  tier text not null check (tier in ('standard', 'premium')),
  add_ons text[] not null default '{}',
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  keywords text[] not null default '{}',
  tone text not null default '',
  audience text not null default '',
  brief text not null default '',
  brand_profile_id uuid references public.brand_profiles (id) on delete set null,
  writer_id uuid references public.staff_members (id) on delete set null,
  editor_id uuid references public.staff_members (id) on delete set null,
  price_cents bigint not null check (price_cents >= 0),
  progress smallint not null default 0 check (progress between 0 and 100),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  due_at timestamptz not null,
  delivered_at timestamptz
);
alter sequence public.order_number_seq owned by public.orders.number;
create index orders_org_idx on public.orders (org_id, created_at desc);
create index orders_status_idx on public.orders (status);
create index orders_writer_idx on public.orders (writer_id);
create index orders_editor_idx on public.orders (editor_id);

create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  type text not null check (type in ('created', 'status', 'comment', 'delivery', 'revision', 'assigned')),
  actor text not null default '',
  message text not null default '',
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, created_at desc);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  author_name text not null default '',
  author_color text not null default '#71717a',
  is_staff boolean not null default false,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index comments_order_idx on public.comments (order_id, created_at);

create table public.deliverables (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  version integer not null check (version > 0),
  title text not null,
  word_count integer not null default 0,
  excerpt text not null default '',
  body text not null default '',
  format text not null default 'md' check (format in ('docx', 'md', 'gdoc')),
  note text,
  delivered_at timestamptz not null default now(),
  unique (order_id, version)
);

create table public.revision_requests (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  deliverable_id uuid references public.deliverables (id) on delete set null,
  notes text not null,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);
create index revision_requests_order_idx on public.revision_requests (order_id);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  org_id uuid not null references public.organizations (id) on delete cascade,
  amount_cents bigint not null check (amount_cents >= 0),
  status text not null default 'open' check (status in ('paid', 'open', 'overdue', 'void')),
  order_ids uuid[] not null default '{}',
  is_demo boolean not null default false,
  issued_at timestamptz not null default now(),
  due_at timestamptz not null default now()
);
create index invoices_org_idx on public.invoices (org_id, issued_at desc);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  audience text not null default 'client' check (audience in ('client', 'staff')),
  kind text not null check (kind in ('delivery', 'comment', 'status', 'billing')),
  title text not null,
  body text not null default '',
  href text not null default '/',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, audience, created_at desc);

create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations (id) on delete set null,
  user_id uuid references public.profiles (id) on delete set null,
  subject text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.app_settings (
  id smallint primary key default 1 check (id = 1),
  rates jsonb not null default '{}'::jsonb,
  auto_assign boolean not null default false,
  overdue_alerts boolean not null default true,
  staff_2fa boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.app_settings (id) values (1);

-- ---------------------------------------------------------------------
-- Helper functions for RLS (security definer avoids policy recursion)
-- ---------------------------------------------------------------------
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.staff_members s where s.user_id = (select auth.uid()));
$$;

create or replace function public.is_org_member(p_org uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.org_id = p_org and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.can_view_order(p_order uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.is_staff() or exists (
    select 1 from public.orders o
    join public.memberships m on m.org_id = o.org_id
    where o.id = p_order and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.shares_org_with(p_user uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.memberships a
    join public.memberships b on a.org_id = b.org_id
    where a.user_id = (select auth.uid()) and b.user_id = p_user
  );
$$;

create or replace function public.is_assigned_to_my_orders(p_staff uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.orders o
    join public.memberships m on m.org_id = o.org_id
    where m.user_id = (select auth.uid()) and (o.writer_id = p_staff or o.editor_id = p_staff)
  );
$$;

-- ---------------------------------------------------------------------
-- New auth user → profile; email change → profile email
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  palette text[] := array['#4f46e5', '#2563eb', '#7c3aed', '#16a34a', '#d97706', '#0891b2', '#db2777'];
begin
  insert into public.profiles (id, email, full_name, avatar_color)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 120),
    palette[1 + floor(random() * array_length(palette, 1))::int]
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_user_email_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- ---------------------------------------------------------------------
-- Privileges: read-only for the public API
-- ---------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated, public;

revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.is_staff(), public.is_org_member(uuid), public.can_view_order(uuid),
  public.shares_org_with(uuid), public.is_assigned_to_my_orders(uuid)
  to authenticated;
revoke execute on function public.handle_new_user(), public.handle_user_email_change() from authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security (SELECT policies only — see header)
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.invitations enable row level security;
alter table public.staff_members enable row level security;
alter table public.brand_profiles enable row level security;
alter table public.orders enable row level security;
alter table public.order_events enable row level security;
alter table public.comments enable row level security;
alter table public.deliverables enable row level security;
alter table public.revision_requests enable row level security;
alter table public.invoices enable row level security;
alter table public.notifications enable row level security;
alter table public.support_messages enable row level security;
alter table public.app_settings enable row level security;

create policy "profiles: self, teammates, staff" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_org_with(id) or public.is_staff());

create policy "organizations: members, staff" on public.organizations for select to authenticated
  using (public.is_org_member(id) or public.is_staff());

create policy "memberships: org members, staff" on public.memberships for select to authenticated
  using (user_id = (select auth.uid()) or public.is_org_member(org_id) or public.is_staff());

create policy "invitations: org members, staff" on public.invitations for select to authenticated
  using (public.is_org_member(org_id) or public.is_staff());

create policy "staff: staff, or assigned to my orders" on public.staff_members for select to authenticated
  using (public.is_staff() or public.is_assigned_to_my_orders(id));

create policy "brand_profiles: members, staff" on public.brand_profiles for select to authenticated
  using (public.is_org_member(org_id) or public.is_staff());

create policy "orders: members, staff" on public.orders for select to authenticated
  using (public.is_org_member(org_id) or public.is_staff());

create policy "order_events: via order" on public.order_events for select to authenticated
  using (public.can_view_order(order_id));

create policy "comments: via order" on public.comments for select to authenticated
  using (public.can_view_order(order_id));

create policy "deliverables: via order" on public.deliverables for select to authenticated
  using (public.can_view_order(order_id));

create policy "revision_requests: via order" on public.revision_requests for select to authenticated
  using (public.can_view_order(order_id));

create policy "invoices: members, staff" on public.invoices for select to authenticated
  using (public.is_org_member(org_id) or public.is_staff());

create policy "notifications: own" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

create policy "support_messages: own, staff" on public.support_messages for select to authenticated
  using (user_id = (select auth.uid()) or public.is_staff());

create policy "app_settings: any signed-in user" on public.app_settings for select to authenticated
  using (true);

-- Realtime: notification badges update live (RLS still applies to subscribers).
alter publication supabase_realtime add table public.notifications;
