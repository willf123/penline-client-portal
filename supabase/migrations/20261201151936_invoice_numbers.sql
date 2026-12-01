-- Gap-free-enough, race-safe invoice numbers (INV-2026-0001). Server-only.
create or replace function public.next_invoice_number()
returns text language sql volatile security definer set search_path = ''
as $$
  select 'INV-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.invoice_number_seq')::text, 4, '0');
$$;

revoke execute on function public.next_invoice_number() from public, anon, authenticated;
grant execute on function public.next_invoice_number() to service_role;
