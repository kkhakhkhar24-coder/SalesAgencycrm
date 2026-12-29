export const PERMISSIONS = [
  "dashboard:view",
  "products:manage",
  "inventory:manage",
  "sales:manage",
  "purchases:manage",
  "customers:manage",
  "suppliers:manage",
  "payments:manage",
  "expenses:manage",
  "reports:view",
  "users:manage",
  "settings:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_NAMES = [
  "SUPER_ADMIN",
  "ADMIN",
  "MANAGER",
  "ACCOUNTANT",
  "STAFF",
] as const;

export type RoleName = (typeof ROLE_NAMES)[number];

export const ROLE_LABELS: Record<RoleName, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  MANAGER: "Manager",
  ACCOUNTANT: "Accountant",
  STAFF: "Staff",
};

export const DEFAULT_ROLE_PERMISSIONS: Record<RoleName, Permission[]> = {
  SUPER_ADMIN: [...PERMISSIONS],
  ADMIN: [
    "dashboard:view",
    "products:manage",
    "inventory:manage",
    "sales:manage",
    "purchases:manage",
    "customers:manage",
    "suppliers:manage",
    "payments:manage",
    "expenses:manage",
    "reports:view",
    "users:manage",
    "settings:manage",
  ],
  MANAGER: [
    "dashboard:view",
    "products:manage",
    "inventory:manage",
    "sales:manage",
    "purchases:manage",
    "customers:manage",
    "suppliers:manage",
    "payments:manage",
    "expenses:manage",
    "reports:view",
  ],
  ACCOUNTANT: [
    "dashboard:view",
    "sales:manage",
    "purchases:manage",
    "customers:manage",
    "suppliers:manage",
    "payments:manage",
    "expenses:manage",
    "reports:view",
  ],
  STAFF: [
    "dashboard:view",
    "inventory:manage",
    "sales:manage",
    "customers:manage",
  ],
};

export function hasPermission(
  role: string,
  userPermissions: string[] | undefined,
  required: Permission
): boolean {
  if (role === "SUPER_ADMIN") return true;
  if (userPermissions && userPermissions.includes(required)) return true;
  const defaults = DEFAULT_ROLE_PERMISSIONS[role as RoleName];
  return defaults ? defaults.includes(required) : false;
}
