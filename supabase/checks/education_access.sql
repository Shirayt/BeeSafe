-- Run after the migrations, in the Supabase SQL editor. Read-only.
-- Every row must report false for every privilege. Separately inspect the
-- Data API exposed schemas in the project settings: private must be absent.
select role_name, table_name,
       has_schema_privilege(role_name, 'private', 'USAGE') as schema_usage,
       has_schema_privilege(role_name, 'private', 'CREATE') as schema_create,
       has_table_privilege(role_name, table_name,
          'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER') as table_access,
       has_any_column_privilege(role_name, table_name,
          'SELECT, INSERT, UPDATE, REFERENCES') as column_access
from (values ('anon'::name), ('authenticated'::name)) as roles(role_name)
cross join (values ('private.login_identities'), ('private.app_sessions')) as tables(table_name);
