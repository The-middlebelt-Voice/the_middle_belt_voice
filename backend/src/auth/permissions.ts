export const ROLE_NAMES = ["administrator", "editor", "moderator"] as const;

export type RoleName = (typeof ROLE_NAMES)[number];

export const PERMISSIONS = [
  "audit:read",
  "staff:manage",
  "content:manage",
  "magazines:manage",
  "comments:moderate",
  "messages:manage",
  "subscriptions:read",
  "media:manage",
  "settings:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<RoleName, readonly Permission[]> = {
  administrator: PERMISSIONS,
  editor: ["content:manage", "magazines:manage", "media:manage"],
  moderator: ["comments:moderate", "messages:manage"],
};

export function isRoleName(value: string): value is RoleName {
  return ROLE_NAMES.includes(value as RoleName);
}

export function getPermissionsForRole(roleName: string): readonly Permission[] {
  if (!isRoleName(roleName)) {
    return [];
  }

  return ROLE_PERMISSIONS[roleName];
}
