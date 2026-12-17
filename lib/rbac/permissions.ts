import { ForbiddenError } from "@/lib/errors";
import {
  isValidRoleKey,
  ROLE_CONFIG,
  type Permission,
  type RoleDefinition,
  type RoleKey,
} from "@/lib/rbac/roles.config";

export type RoleSubject = {
  role?: string | null;
  roleKey?: string | null;
};

export function resolveUserRoleKey(
  subject?: RoleSubject | null,
): RoleKey | null {
  if (!subject?.role) {
    return null;
  }

  if (subject.role === "SUPERUSER") {
    return "SUPERUSER";
  }

  if (subject.role === "EMPLOYEE") {
    if (subject.roleKey && isValidRoleKey(subject.roleKey)) {
      return subject.roleKey;
    }
    return "LEGACY_EMPLOYEE";
  }

  return null;
}

export function getRoleDefinition(
  subject?: RoleSubject | null,
): RoleDefinition | null {
  const key = resolveUserRoleKey(subject);
  if (!key) return null;
  return ROLE_CONFIG[key];
}

export function roleHasPermission(
  roleKey: RoleKey,
  permission: Permission,
): boolean {
  const permissions: readonly Permission[] = ROLE_CONFIG[roleKey].permissions;
  return permissions.includes(permission);
}

export function hasPermission(
  subject: RoleSubject | null | undefined,
  permission: Permission,
): boolean {
  const key = resolveUserRoleKey(subject);
  if (!key) return false;
  return roleHasPermission(key, permission);
}

export function hasAnyPermission(
  subject: RoleSubject | null | undefined,
  permissions: readonly Permission[],
): boolean {
  return permissions.some((permission) => hasPermission(subject, permission));
}

export function assertPermission(
  subject: RoleSubject | null | undefined,
  permission: Permission,
  message = "You do not have permission to perform this action",
): void {
  if (!hasPermission(subject, permission)) {
    throw new ForbiddenError(message);
  }
}

export function assertAnyPermission(
  subject: RoleSubject | null | undefined,
  permissions: readonly Permission[],
  message = "You do not have permission to perform this action",
): void {
  if (!hasAnyPermission(subject, permissions)) {
    throw new ForbiddenError(message);
  }
}
