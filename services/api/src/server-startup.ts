import { assertSchemaCompatible, Queryable } from './db/migration-manifest.js';

export async function assertRuntimeRoleIsRestricted(database: Queryable): Promise<void> {
  const result = await database.query(`
    SELECT
      r.rolsuper AS is_superuser,
      r.rolcreatedb AS can_create_database,
      r.rolcreaterole AS can_create_roles,
      r.rolreplication AS can_replicate,
      r.rolbypassrls AS can_bypass_row_level_security,
      has_schema_privilege(current_user, 'public', 'CREATE') AS can_create_public_objects,
      EXISTS (
        SELECT 1
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relkind IN ('r', 'p', 'S')
          AND c.relowner = r.oid
      ) AS owns_public_data_objects,
      EXISTS (
        SELECT 1
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public'
          AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
          AND (
            has_table_privilege(current_user, c.oid, 'TRUNCATE')
            OR has_table_privilege(current_user, c.oid, 'REFERENCES')
            OR has_table_privilege(current_user, c.oid, 'TRIGGER')
          )
      ) AS has_dangerous_table_privileges
    FROM pg_roles r
    WHERE r.rolname = current_user
  `);
  const role = result.rows[0];
  if (
    !role || role.is_superuser || role.can_create_database || role.can_create_roles || role.can_replicate ||
    role.can_bypass_row_level_security || role.can_create_public_objects || role.owns_public_data_objects ||
    role.has_dangerous_table_privileges
  ) {
    throw new Error('API database role is overprivileged. Configure a DML-only runtime role; reserve schema ownership and role/database creation for migrations.');
  }
}

export async function startApiAfterSchemaCheck<T>(
  database: Queryable,
  listen: () => T,
): Promise<T> {
  await assertSchemaCompatible(database);
  if (process.env.NODE_ENV === 'production') {
    await assertRuntimeRoleIsRestricted(database);
  }
  return listen();
}
