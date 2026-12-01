-- Public demo isolation.
-- The landing page signs visitors into two shared demo accounts. The demo
-- admin is staff, but must only ever see sample (is_demo) data: never real
-- workspaces, real staff, or real people's profiles. Real staff are unaffected.

create or replace function public.is_demo_user()
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'email', '') in ('demo.client@example.com', 'demo.admin@example.com');
$$;

-- Staff visibility of an org: real staff see all; the demo admin sees sample orgs only.
create or replace function public.staff_can_see_org(p_org uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.is_staff() and (
    not public.is_demo_user()
    or exists (select 1 from public.organizations o where o.id = p_org and o.is_demo)
  );
$$;

create or replace function public.can_view_order(p_order uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.orders o
    where o.id = p_order
      and (public.is_org_member(o.org_id) or public.staff_can_see_org(o.org_id))
  );
$$;

-- Profiles a demo admin may see: people in sample workspaces only.
create or replace function public.staff_can_see_profile(p_user uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.is_staff() and (
    not public.is_demo_user()
    or exists (
      select 1 from public.memberships m join public.organizations o on o.id = m.org_id
      where m.user_id = p_user and o.is_demo
    )
  );
$$;

revoke execute on function public.is_demo_user(), public.staff_can_see_org(uuid), public.staff_can_see_profile(uuid) from public, anon;
grant execute on function public.is_demo_user(), public.staff_can_see_org(uuid), public.staff_can_see_profile(uuid) to authenticated, service_role;

drop policy "profiles: self, teammates, staff" on public.profiles;
create policy "profiles: self, teammates, staff" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_org_with(id) or public.staff_can_see_profile(id));

drop policy "organizations: members, staff" on public.organizations;
create policy "organizations: members, staff" on public.organizations for select to authenticated
  using (public.is_org_member(id) or public.staff_can_see_org(id));

drop policy "memberships: org members, staff" on public.memberships;
create policy "memberships: org members, staff" on public.memberships for select to authenticated
  using (user_id = (select auth.uid()) or public.is_org_member(org_id) or public.staff_can_see_org(org_id));

drop policy "invitations: org members, staff" on public.invitations;
create policy "invitations: org members, staff" on public.invitations for select to authenticated
  using (public.is_org_member(org_id) or public.staff_can_see_org(org_id));

drop policy "staff: staff, or assigned to my orders" on public.staff_members;
create policy "staff: staff, or assigned to my orders" on public.staff_members for select to authenticated
  using (
    (public.is_staff() and (not public.is_demo_user() or is_demo or user_id = (select auth.uid())))
    or public.is_assigned_to_my_orders(id)
  );

drop policy "brand_profiles: members, staff" on public.brand_profiles;
create policy "brand_profiles: members, staff" on public.brand_profiles for select to authenticated
  using (public.is_org_member(org_id) or public.staff_can_see_org(org_id));

drop policy "orders: members, staff" on public.orders;
create policy "orders: members, staff" on public.orders for select to authenticated
  using (public.is_org_member(org_id) or public.staff_can_see_org(org_id));

drop policy "invoices: members, staff" on public.invoices;
create policy "invoices: members, staff" on public.invoices for select to authenticated
  using (public.is_org_member(org_id) or public.staff_can_see_org(org_id));

drop policy "support_messages: own, staff" on public.support_messages;
create policy "support_messages: own, staff" on public.support_messages for select to authenticated
  using (user_id = (select auth.uid()) or (public.is_staff() and not public.is_demo_user()));
