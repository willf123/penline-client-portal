-- This project doesn't auto-grant new tables to the API roles, so the
-- server-only secret key (service_role) needs explicit privileges.
-- anon/authenticated stay read-only as set in the initial migration.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;

-- Make sure the signed-in role can reach the schema (SELECT grants were added earlier).
grant usage on schema public to authenticated;
