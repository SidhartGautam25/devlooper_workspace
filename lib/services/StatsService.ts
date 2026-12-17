import { Role } from "@prisma/client";
import { ForbiddenError } from "@/lib/errors";
import { hasPermission } from "@/lib/rbac/permissions";
import { PERMISSIONS } from "@/lib/rbac/roles.config";
import { LeadRepository } from "@/lib/repositories/LeadRepository";
import { TaskRepository } from "@/lib/repositories/TaskRepository";
import { UserRepository } from "@/lib/repositories/UserRepository";
import type { CurrentUser } from "@/lib/types";

export const StatsService = {
  async getOverview(currentUser: CurrentUser) {
    if (hasPermission(currentUser, PERMISSIONS.STATS_VIEW_ALL)) {
      const [totalLeads, totalTasks, completedTasks, employeeCount] =
        await Promise.all([
          LeadRepository.count(),
          TaskRepository.count(),
          TaskRepository.count({ status: "COMPLETED" }),
          UserRepository.countByRole(Role.EMPLOYEE),
        ]);

      return { totalLeads, totalTasks, completedTasks, employeeCount };
    }

    if (hasPermission(currentUser, PERMISSIONS.STATS_VIEW_OWN)) {
      const canViewCreated = hasPermission(
        currentUser,
        PERMISSIONS.TASKS_VIEW_CREATED,
      );
      const canViewAssigned = hasPermission(
        currentUser,
        PERMISSIONS.TASKS_VIEW_ASSIGNED,
      );
      const canViewAssignedLeads = hasPermission(
        currentUser,
        PERMISSIONS.LEADS_VIEW_ASSIGNED,
      );

      const taskScope =
        canViewCreated && canViewAssigned
          ? {
              OR: [
                { createdById: currentUser.id },
                { assignedToId: currentUser.id },
              ],
            }
          : canViewCreated
            ? { createdById: currentUser.id }
            : canViewAssigned
              ? { assignedToId: currentUser.id }
              : null;

      const [totalLeads, totalTasks, completedTasks] = await Promise.all([
        canViewAssignedLeads
          ? LeadRepository.count({ assignedToId: currentUser.id })
          : Promise.resolve(0),
        taskScope ? TaskRepository.count(taskScope) : Promise.resolve(0),
        taskScope
          ? TaskRepository.count({ ...taskScope, status: "COMPLETED" })
          : Promise.resolve(0),
      ]);

      return {
        totalLeads,
        totalTasks,
        completedTasks,
        employeeCount: null,
      };
    }

    throw new ForbiddenError("You cannot view analytics");
  },
};
