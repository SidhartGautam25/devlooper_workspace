/**
 * Central Role-Based Access Control (RBAC) Configuration
 *
 * HOW TO ADD A NEW ROLE:
 * 1. Add a new key to `ROLE_CONFIG` below (e.g. `TASK_SUPERVISOR`).
 * 2. Set `assignableToEmployees: true` so admins can assign it in the Employees console.
 * 3. Pick the granular powers from `PERMISSIONS` in the `permissions` array.
 * 4. Save — backend APIs, task visibility, assignee filtering, and UI controls adapt automatically.
 */

export const PERMISSIONS = {
  // Task visibility
  TASKS_VIEW_ALL: "tasks:view_all",
  TASKS_VIEW_CREATED: "tasks:view_created",
  TASKS_VIEW_ASSIGNED: "tasks:view_assigned",

  // Task lifecycle & ownership
  TASKS_CREATE: "tasks:create",
  TASKS_EDIT_ANY: "tasks:edit_any",
  TASKS_EDIT_OWN: "tasks:edit_own",
  TASKS_DELETE_ANY: "tasks:delete_any",
  TASKS_DELETE_OWN: "tasks:delete_own",
  TASKS_ASSIGN: "tasks:assign",

  // Task execution (call details, result & status)
  TASKS_EDIT_CALL_DETAILS: "tasks:edit_call_details",
  TASKS_EDIT_RESULT: "tasks:edit_result",
  TASKS_EDIT_STATUS: "tasks:edit_status",
  TASKS_BE_ASSIGNED: "tasks:be_assigned",

  // Task metadata & presets
  TASK_OPTIONS_MANAGE: "task_options:manage",
  BASE_INSTRUCTIONS_MANAGE: "base_instructions:manage",
  BASE_INSTRUCTIONS_VIEW: "base_instructions:view",

  // Leads
  LEADS_VIEW_ALL: "leads:view_all",
  LEADS_VIEW_ASSIGNED: "leads:view_assigned",
  LEADS_CREATE: "leads:create",
  LEADS_ASSIGN: "leads:assign",
  LEADS_UPDATE_ANY: "leads:update_any",
  LEADS_UPDATE_ASSIGNED: "leads:update_assigned",

  // Articles & Tech Stacks
  ARTICLES_MANAGE: "articles:manage",

  // Employees & Assignees
  EMPLOYEES_MANAGE: "employees:manage",
  EMPLOYEES_LIST_ASSIGNEES: "employees:list_assignees",

  // Dashboard Stats
  STATS_VIEW_ALL: "stats:view_all",
  STATS_VIEW_OWN: "stats:view_own",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export type RoleBadgeColor = "purple" | "indigo" | "emerald" | "amber" | "slate";

export type RoleDefinition = {
  key: string;
  label: string;
  description: string;
  assignableToEmployees: boolean;
  badgeColor: RoleBadgeColor;
  permissions: readonly Permission[];
};

export const ROLE_CONFIG = {
  SUPERUSER: {
    key: "SUPERUSER",
    label: "Admin (Superuser)",
    description:
      "Full administrative access across tasks, employees, leads, and articles.",
    assignableToEmployees: false,
    badgeColor: "purple",
    permissions: [
      PERMISSIONS.TASKS_VIEW_ALL,
      PERMISSIONS.TASKS_CREATE,
      PERMISSIONS.TASKS_EDIT_ANY,
      PERMISSIONS.TASKS_DELETE_ANY,
      PERMISSIONS.TASKS_ASSIGN,
      PERMISSIONS.TASKS_EDIT_CALL_DETAILS,
      PERMISSIONS.TASKS_EDIT_RESULT,
      PERMISSIONS.TASKS_EDIT_STATUS,
      PERMISSIONS.TASK_OPTIONS_MANAGE,
      PERMISSIONS.BASE_INSTRUCTIONS_MANAGE,
      PERMISSIONS.BASE_INSTRUCTIONS_VIEW,
      PERMISSIONS.LEADS_VIEW_ALL,
      PERMISSIONS.LEADS_CREATE,
      PERMISSIONS.LEADS_ASSIGN,
      PERMISSIONS.LEADS_UPDATE_ANY,
      PERMISSIONS.ARTICLES_MANAGE,
      PERMISSIONS.EMPLOYEES_MANAGE,
      PERMISSIONS.EMPLOYEES_LIST_ASSIGNEES,
      PERMISSIONS.STATS_VIEW_ALL,
    ],
  },

  TASK_CREATOR: {
    key: "TASK_CREATOR",
    label: "Task Creator",
    description:
      "Creates tasks, views and edits or deletes own created tasks (including call details), and assigns callers. Cannot edit status or outcome result.",
    assignableToEmployees: true,
    badgeColor: "indigo",
    permissions: [
      PERMISSIONS.TASKS_VIEW_CREATED,
      PERMISSIONS.TASKS_CREATE,
      PERMISSIONS.TASKS_EDIT_OWN,
      PERMISSIONS.TASKS_DELETE_OWN,
      PERMISSIONS.TASKS_ASSIGN,
      PERMISSIONS.TASKS_EDIT_CALL_DETAILS,
      PERMISSIONS.BASE_INSTRUCTIONS_VIEW,
      PERMISSIONS.EMPLOYEES_LIST_ASSIGNEES,
      PERMISSIONS.STATS_VIEW_OWN,
    ],
  },

  CALLER: {
    key: "CALLER",
    label: "Caller",
    description:
      "Task executor who views assigned tasks and updates call details, outcome result, and task status.",
    assignableToEmployees: true,
    badgeColor: "emerald",
    permissions: [
      PERMISSIONS.TASKS_VIEW_ASSIGNED,
      PERMISSIONS.TASKS_EDIT_CALL_DETAILS,
      PERMISSIONS.TASKS_EDIT_RESULT,
      PERMISSIONS.TASKS_EDIT_STATUS,
      PERMISSIONS.TASKS_BE_ASSIGNED,
      PERMISSIONS.BASE_INSTRUCTIONS_VIEW,
      PERMISSIONS.LEADS_VIEW_ASSIGNED,
      PERMISSIONS.LEADS_UPDATE_ASSIGNED,
      PERMISSIONS.STATS_VIEW_OWN,
    ],
  },

  /**
   * Backward-compatible fallback for existing EMPLOYEE records in production
   * that were created before `roleKey` existed (roleKey is null).
   * Intentionally excludes `TASKS_BE_ASSIGNED` so only explicit Callers appear
   * in the task assignee list.
   */
  LEGACY_EMPLOYEE: {
    key: "LEGACY_EMPLOYEE",
    label: "Employee (Standard)",
    description:
      "Legacy fallback for existing employees without an assigned access role.",
    assignableToEmployees: false,
    badgeColor: "slate",
    permissions: [
      PERMISSIONS.TASKS_VIEW_ASSIGNED,
      PERMISSIONS.TASKS_EDIT_CALL_DETAILS,
      PERMISSIONS.TASKS_EDIT_RESULT,
      PERMISSIONS.TASKS_EDIT_STATUS,
      PERMISSIONS.BASE_INSTRUCTIONS_VIEW,
      PERMISSIONS.LEADS_VIEW_ASSIGNED,
      PERMISSIONS.LEADS_UPDATE_ASSIGNED,
      PERMISSIONS.STATS_VIEW_OWN,
    ],
  },
} as const satisfies Record<string, RoleDefinition>;

export type RoleKey = keyof typeof ROLE_CONFIG;

export function isValidRoleKey(value: string): value is RoleKey {
  return Object.prototype.hasOwnProperty.call(ROLE_CONFIG, value);
}

export function getAssignableEmployeeRoles(): RoleDefinition[] {
  return Object.values(ROLE_CONFIG).filter(
    (role) => role.assignableToEmployees,
  );
}

export function isAssignableEmployeeRole(value: string): value is RoleKey {
  if (!isValidRoleKey(value)) return false;
  return ROLE_CONFIG[value].assignableToEmployees;
}

export function getRoleKeysWithPermission(permission: Permission): RoleKey[] {
  return (Object.values(ROLE_CONFIG) as RoleDefinition[])
    .filter((role) => role.permissions.includes(permission))
    .map((role) => role.key as RoleKey);
}
