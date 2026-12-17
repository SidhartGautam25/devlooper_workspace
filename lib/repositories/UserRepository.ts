import type { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { roleHasPermission } from "@/lib/rbac/permissions";
import { getRoleKeysWithPermission, PERMISSIONS } from "@/lib/rbac/roles.config";

export const UserRepository = {
  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  },

  findById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  },

  listEmployees() {
    return prisma.user.findMany({
      where: { role: "EMPLOYEE" },
      select: {
        id: true,
        employeeId: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        roleKey: true,
        isActive: true,
        languageId: true,
        language: {
          select: { id: true, name: true },
        },
        regionId: true,
        region: {
          select: { id: true, name: true },
        },
        employeeRoleId: true,
        employeeRole: {
          select: { id: true, name: true },
        },
        createdAt: true,
        _count: {
          select: {
            assignedTasks: true,
            createdTasks: true,
            assignedLeads: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  listActiveEmployees() {
    return prisma.user.findMany({
      where: { role: "EMPLOYEE", isActive: true },
      select: {
        id: true,
        name: true,
        email: true,
        roleKey: true,
        isActive: true,
      },
      orderBy: { name: "asc" },
    });
  },

  listAssignableCallers() {
    const eligibleRoleKeys = getRoleKeysWithPermission(
      PERMISSIONS.TASKS_BE_ASSIGNED,
    );
    const includeSuperuser = roleHasPermission(
      "SUPERUSER",
      PERMISSIONS.TASKS_BE_ASSIGNED,
    );

    const orFilters: Prisma.UserWhereInput[] = [];
    if (eligibleRoleKeys.length > 0) {
      orFilters.push({
        role: "EMPLOYEE",
        roleKey: { in: eligibleRoleKeys },
      });
    }
    if (includeSuperuser) {
      orFilters.push({ role: "SUPERUSER" });
    }

    if (orFilters.length === 0) {
      return Promise.resolve([]);
    }

    return prisma.user.findMany({
      where: {
        isActive: true,
        OR: orFilters,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        roleKey: true,
        isActive: true,
      },
      orderBy: { name: "asc" },
    });
  },

  countByRole(role: Role) {
    return prisma.user.count({ where: { role } });
  },

  listAuthors() {
    return prisma.user.findMany({
      where: { role: "SUPERUSER", isActive: true },
      select: {
        id: true,
        name: true,
        email: true,
      },
      orderBy: { name: "asc" },
    });
  },

  create(data: Prisma.UserCreateInput) {
    return prisma.user.create({ data });
  },

  updatePassword(id: string, passwordHash: string) {
    return prisma.user.update({
      where: { id },
      data: { passwordHash },
    });
  },

  toggleActive(id: string, isActive: boolean) {
    return prisma.user.update({
      where: { id },
      data: { isActive },
    });
  },

  update(id: string, data: Prisma.UserUpdateInput) {
    return prisma.user.update({
      where: { id },
      data,
    });
  },
};
