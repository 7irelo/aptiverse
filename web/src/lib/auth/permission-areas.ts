/**
 * Pages that need an API permission on top of the role area (landing.ts).
 * The proxy only knows roles (the session cookie carries no permissions),
 * so pages check these with checkAreaAccess from guards.ts, which reads the
 * permissions from GET /me. The API enforces the same permissions on every
 * call; this keeps the UI from offering what the account cannot do.
 */
export const PERMISSION_AREAS: readonly {
  prefix: string;
  permission: string;
}[] = [
  { prefix: "/parent/students", permission: "family.parent" },
  { prefix: "/dashboard/settings/family", permission: "family.student" },
];

function inArea(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** The permission a path needs, or null when the role area is enough. */
export function requiredPermission(path: string): string | null {
  const pathname = path.split(/[?#]/)[0] ?? path;
  return (
    PERMISSION_AREAS.find((area) => inArea(pathname, area.prefix))
      ?.permission ?? null
  );
}

/** True when a user holding `permissions` may open `path`. */
export function permissionMayOpen(
  permissions: readonly string[],
  path: string,
): boolean {
  const needed = requiredPermission(path);
  return needed === null || permissions.includes(needed);
}
