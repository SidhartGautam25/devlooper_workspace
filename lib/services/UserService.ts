import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import { assertPermission } from "@/lib/rbac/permissions";
import {
  isAssignableEmployeeRole,
  PERMISSIONS,
} from "@/lib/rbac/roles.config";
import { UserRepository } from "@/lib/repositories/UserRepository";
import type { CurrentUser } from "@/lib/types";

function assertCanManageEmployees(currentUser: CurrentUser) {
  assertPermission(
    currentUser,
    PERMISSIONS.EMPLOYEES_MANAGE,
    "Only administrators can manage employees",
  );
}

function normalizeRoleKey(roleKey?: string | null): string | null {
  const trimmed = roleKey?.trim();
  if (!trimmed) return null;
  if (!isAssignableEmployeeRole(trimmed)) {
    throw new BadRequestError(`Invalid access role "${trimmed}"`);
  }
  return trimmed;
}

function validatePassword(password: string) {
  if (password.length < 8) {
    throw new BadRequestError("Password must be at least 8 characters");
  }
}

export const UserService = {
  async listEmployees(currentUser: CurrentUser) {
    assertCanManageEmployees(currentUser);
    return UserRepository.listEmployees();
  },

  async listActiveEmployees(currentUser: CurrentUser) {
    assertCanManageEmployees(currentUser);
    return UserRepository.listActiveEmployees();
  },

  async listAssignableCallers(currentUser: CurrentUser) {
    assertPermission(
      currentUser,
      PERMISSIONS.EMPLOYEES_LIST_ASSIGNEES,
      "You are not authorized to view assignable callers",
    );
    return UserRepository.listAssignableCallers();
  },

  async createEmployee(
    currentUser: CurrentUser,
    data: {
      name: string;
      email: string;
      password: string;
      phone?: string;
      roleKey?: string | null;
      languageId?: string | null;
      regionId?: string | null;
      employeeRoleId?: string | null;
    },
  ) {
    assertCanManageEmployees(currentUser);

    const name = data.name?.trim();
    const email = data.email?.trim().toLowerCase();
    const password = data.password ?? "";
    const phone = data.phone?.trim() || null;
    const roleKey = normalizeRoleKey(data.roleKey);
    const languageId = data.languageId?.trim() || null;
    const regionId = data.regionId?.trim() || null;
    const employeeRoleId = data.employeeRoleId?.trim() || null;

    if (!name || !email || !password) {
      throw new BadRequestError("Name, email, and password are required");
    }

    validatePassword(password);

    const existing = await UserRepository.findByEmail(email);
    if (existing) {
      throw new BadRequestError("An account with this email already exists");
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const employee = await UserRepository.create({
      employeeId: randomUUID(),
      name,
      email,
      phone,
      passwordHash,
      role: Role.EMPLOYEE,
      roleKey,
      isActive: true,
      ...(languageId ? { language: { connect: { id: languageId } } } : {}),
      ...(regionId ? { region: { connect: { id: regionId } } } : {}),
      ...(employeeRoleId
        ? { employeeRole: { connect: { id: employeeRoleId } } }
        : {}),
    });

    return {
      id: employee.id,
      employeeId: employee.employeeId,
      name: employee.name,
      email: employee.email,
      phone: employee.phone,
      roleKey: employee.roleKey,
      languageId: employee.languageId,
      regionId: employee.regionId,
      employeeRoleId: employee.employeeRoleId,
      isActive: employee.isActive,
      role: employee.role,
    };
  },

  async updateEmployee(
    currentUser: CurrentUser,
    employeeId: string,
    data: {
      name?: string;
      phone?: string | null;
      roleKey?: string | null;
      languageId?: string | null;
      regionId?: string | null;
      employeeRoleId?: string | null;
    },
  ) {
    assertCanManageEmployees(currentUser);

    const employee = await UserRepository.findById(employeeId);
    if (!employee || employee.role !== Role.EMPLOYEE) {
      throw new NotFoundError("Employee not found");
    }

    const updateData: Parameters<typeof UserRepository.update>[1] = {};

    if (typeof data.name === "string" && data.name.trim()) {
      updateData.name = data.name.trim();
    }
    if (data.phone !== undefined) {
      updateData.phone = data.phone?.trim() || null;
    }
    if (data.roleKey !== undefined) {
      updateData.roleKey = normalizeRoleKey(data.roleKey);
    }
    if (data.languageId !== undefined) {
      const lid = data.languageId?.trim() || null;
      updateData.language = lid
        ? { connect: { id: lid } }
        : { disconnect: true };
    }
    if (data.regionId !== undefined) {
      const rid = data.regionId?.trim() || null;
      updateData.region = rid ? { connect: { id: rid } } : { disconnect: true };
    }
    if (data.employeeRoleId !== undefined) {
      const erid = data.employeeRoleId?.trim() || null;
      updateData.employeeRole = erid
        ? { connect: { id: erid } }
        : { disconnect: true };
    }

    const updated = await UserRepository.update(employeeId, updateData);
    return {
      id: updated.id,
      employeeId: updated.employeeId,
      name: updated.name,
      email: updated.email,
      phone: updated.phone,
      roleKey: updated.roleKey,
      languageId: updated.languageId,
      regionId: updated.regionId,
      employeeRoleId: updated.employeeRoleId,
      isActive: updated.isActive,
      role: updated.role,
    };
  },

  async resetEmployeePassword(
    currentUser: CurrentUser,
    employeeId: string,
    newPassword: string,
  ) {
    assertCanManageEmployees(currentUser);
    validatePassword(newPassword);

    const employee = await UserRepository.findById(employeeId);
    if (!employee || employee.role !== Role.EMPLOYEE) {
      throw new NotFoundError("Employee not found");
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await UserRepository.updatePassword(employeeId, passwordHash);
    return { id: employeeId, reset: true };
  },

  async toggleEmployeeActive(
    currentUser: CurrentUser,
    employeeId: string,
    isActive: boolean,
  ) {
    assertCanManageEmployees(currentUser);

    const employee = await UserRepository.findById(employeeId);
    if (!employee || employee.role !== Role.EMPLOYEE) {
      throw new NotFoundError("Employee not found");
    }

    const updated = await UserRepository.toggleActive(employeeId, isActive);
    return {
      id: updated.id,
      isActive: updated.isActive,
    };
  },
};
