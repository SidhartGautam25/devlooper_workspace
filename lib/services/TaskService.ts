import {
  Prisma,
  type TaskPriority,
  type TaskResult,
  type TaskStatus,
} from "@prisma/client";
import { BadRequestError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { assertPermission, hasPermission } from "@/lib/rbac/permissions";
import { PERMISSIONS } from "@/lib/rbac/roles.config";
import { storageService } from "@/lib/storage/StorageService";
import { normalizeTaskNotes, type TaskNotes } from "@/lib/tasks/notes";
import { BaseInstructionRepository } from "@/lib/repositories/BaseInstructionRepository";
import { BusinessTypeRepository } from "@/lib/repositories/BusinessTypeRepository";
import { LanguageRepository } from "@/lib/repositories/LanguageRepository";
import { RegionRepository } from "@/lib/repositories/RegionRepository";
import { TaskGroupRepository } from "@/lib/repositories/TaskGroupRepository";
import { TaskRepository } from "@/lib/repositories/TaskRepository";
import { UserRepository } from "@/lib/repositories/UserRepository";
import type { CurrentUser } from "@/lib/types";

async function validateCallerAssignee(assignedToId: string) {
  const assignee = await UserRepository.findById(assignedToId);
  if (
    !assignee ||
    !assignee.isActive ||
    !hasPermission(assignee, PERMISSIONS.TASKS_BE_ASSIGNED)
  ) {
    throw new BadRequestError("Tasks can only be assigned to active Callers");
  }
  return assignee;
}

async function resolveCreatorName(currentUser: CurrentUser): Promise<string | null> {
  const fromSession = currentUser.name?.trim();
  if (fromSession) return fromSession;
  const dbUser = await UserRepository.findById(currentUser.id);
  return dbUser?.name?.trim() || null;
}

export const TaskService = {
  async listTasks(currentUser: CurrentUser) {
    if (hasPermission(currentUser, PERMISSIONS.TASKS_VIEW_ALL)) {
      return TaskRepository.listAll();
    }
    const canViewCreated = hasPermission(
      currentUser,
      PERMISSIONS.TASKS_VIEW_CREATED,
    );
    const canViewAssigned = hasPermission(
      currentUser,
      PERMISSIONS.TASKS_VIEW_ASSIGNED,
    );

    if (canViewCreated && canViewAssigned) {
      return TaskRepository.listByCreatorOrAssignee(currentUser.id);
    }
    if (canViewCreated) {
      return TaskRepository.listByCreator(currentUser.id);
    }
    if (canViewAssigned) {
      return TaskRepository.listByAssignee(currentUser.id);
    }
    throw new ForbiddenError("You cannot view tasks");
  },

  async createTask(
    currentUser: CurrentUser,
    data: {
      title: string;
      description?: string | null;
      assignedToId?: string | null;
      priority?: TaskPriority;
      dueDate?: string | null;
      businessName?: string | null;
      businessTypeId?: string | null;
      languageId?: string | null;
      regionId?: string | null;
      taskGroupId?: string | null;
      baseInstructionId?: string | null;
      contactDetail?: string | null;
      contactPhone?: string | null;
      contactEmail?: string | null;
      notes?: TaskNotes | null;
    },
  ) {
    assertPermission(
      currentUser,
      PERMISSIONS.TASKS_CREATE,
      "You do not have permission to create tasks",
    );

    const title = data.title?.trim();
    if (!title) {
      throw new BadRequestError("Title is required");
    }

    const assignedToId = data.assignedToId?.trim() || null;
    if (assignedToId) {
      assertPermission(
        currentUser,
        PERMISSIONS.TASKS_ASSIGN,
        "You do not have permission to assign tasks",
      );
      await validateCallerAssignee(assignedToId);
    }

    const businessTypeId = data.businessTypeId?.trim() || null;
    if (businessTypeId) {
      const bType = await BusinessTypeRepository.findById(businessTypeId);
      if (!bType) {
        throw new BadRequestError("Selected business type does not exist");
      }
    }

    const languageId = data.languageId?.trim() || null;
    if (languageId) {
      const lang = await LanguageRepository.findById(languageId);
      if (!lang) {
        throw new BadRequestError("Selected language does not exist");
      }
    }

    const regionId = data.regionId?.trim() || null;
    if (regionId) {
      const reg = await RegionRepository.findById(regionId);
      if (!reg) {
        throw new BadRequestError("Selected region does not exist");
      }
    }

    const taskGroupId = data.taskGroupId?.trim() || null;
    if (taskGroupId) {
      const tg = await TaskGroupRepository.findById(taskGroupId);
      if (!tg) {
        throw new BadRequestError("Selected task group does not exist");
      }
    }

    const baseInstructionId = data.baseInstructionId?.trim() || null;
    if (baseInstructionId) {
      const bi = await BaseInstructionRepository.findById(baseInstructionId);
      if (!bi) {
        throw new BadRequestError("Selected base instruction does not exist");
      }
    }

    const creatorName = await resolveCreatorName(currentUser);
    const normalizedNotes =
      data.notes !== undefined ? normalizeTaskNotes(data.notes) : null;

    return TaskRepository.create({
      title,
      description: data.description?.trim() || null,
      priority: data.priority ?? "MEDIUM",
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      businessName: data.businessName?.trim() || null,
      contactDetail: data.contactDetail?.trim() || null,
      contactPhone: data.contactPhone?.trim() || null,
      contactEmail: data.contactEmail?.trim()?.toLowerCase() || null,
      notes: normalizedNotes ? (normalizedNotes as Prisma.InputJsonValue) : Prisma.DbNull,
      callDuration: null,
      callDetail: null,
      callAudioUrl: null,
      result: null,
      creatorName,
      createdBy: { connect: { id: currentUser.id } },
      ...(assignedToId
        ? { assignedTo: { connect: { id: assignedToId } } }
        : {}),
      ...(businessTypeId
        ? { businessType: { connect: { id: businessTypeId } } }
        : {}),
      ...(languageId ? { language: { connect: { id: languageId } } } : {}),
      ...(regionId ? { region: { connect: { id: regionId } } } : {}),
      ...(taskGroupId ? { taskGroup: { connect: { id: taskGroupId } } } : {}),
      ...(baseInstructionId
        ? { baseInstruction: { connect: { id: baseInstructionId } } }
        : {}),
    });
  },

  async updateTask(
    currentUser: CurrentUser,
    taskId: string,
    data: {
      title?: string;
      description?: string | null;
      assignedToId?: string | null;
      priority?: TaskPriority;
      dueDate?: string | null;
      status?: TaskStatus;
      businessName?: string | null;
      businessTypeId?: string | null;
      languageId?: string | null;
      regionId?: string | null;
      taskGroupId?: string | null;
      baseInstructionId?: string | null;
      contactDetail?: string | null;
      contactPhone?: string | null;
      contactEmail?: string | null;
      notes?: TaskNotes | null;
      callAudioUrl?: string | null;
      result?: TaskResult | null;
    },
  ) {
    const task = await TaskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundError("Task not found");
    }

    const canEditAny = hasPermission(currentUser, PERMISSIONS.TASKS_EDIT_ANY);
    const canEditOwn =
      hasPermission(currentUser, PERMISSIONS.TASKS_EDIT_OWN) &&
      task.createdById === currentUser.id;
    const canEditTaskDetails = canEditAny || canEditOwn;
    const isAssignee = task.assignedToId === currentUser.id;
    const canAssignTask =
      hasPermission(currentUser, PERMISSIONS.TASKS_ASSIGN) &&
      (canEditAny || task.createdById === currentUser.id);
    const canEditCallAudio =
      hasPermission(currentUser, PERMISSIONS.TASKS_EDIT_CALL_AUDIO) &&
      (canEditAny || isAssignee);
    const canEditResult =
      hasPermission(currentUser, PERMISSIONS.TASKS_EDIT_RESULT) &&
      (canEditAny || isAssignee);
    const canEditStatus =
      hasPermission(currentUser, PERMISSIONS.TASKS_EDIT_STATUS) &&
      (canEditAny || isAssignee);

    if (
      !canEditTaskDetails &&
      !canAssignTask &&
      !canEditCallAudio &&
      !canEditResult &&
      !canEditStatus
    ) {
      throw new ForbiddenError("You are not authorized to update this task");
    }

    const hasDetailEdits =
      data.title !== undefined ||
      data.description !== undefined ||
      data.businessName !== undefined ||
      data.businessTypeId !== undefined ||
      data.languageId !== undefined ||
      data.regionId !== undefined ||
      data.taskGroupId !== undefined ||
      data.baseInstructionId !== undefined ||
      data.priority !== undefined ||
      data.dueDate !== undefined ||
      data.contactDetail !== undefined ||
      data.contactPhone !== undefined ||
      data.contactEmail !== undefined ||
      data.notes !== undefined;

    const hasAssignmentEdit = data.assignedToId !== undefined;
    const hasCallAudioEdit = data.callAudioUrl !== undefined;
    const hasResultEdit = data.result !== undefined;
    const hasStatusEdit = data.status !== undefined;

    if (hasDetailEdits && !canEditTaskDetails) {
      throw new ForbiddenError(
        "You do not have permission to edit task details",
      );
    }

    if (hasAssignmentEdit && !canAssignTask) {
      throw new ForbiddenError(
        "You do not have permission to assign or reassign this task",
      );
    }

    if (hasCallAudioEdit && !canEditCallAudio) {
      throw new ForbiddenError(
        "Only assigned Callers or Administrators can upload or modify call audio",
      );
    }

    if (hasResultEdit && !canEditResult) {
      throw new ForbiddenError(
        "You do not have permission to update task result",
      );
    }

    if (hasStatusEdit && !canEditStatus) {
      throw new ForbiddenError("You do not have permission to update task status");
    }

    if (data.title !== undefined && !data.title.trim()) {
      throw new BadRequestError("Title cannot be empty");
    }

    let assignedToUpdate = undefined;
    if (data.assignedToId !== undefined) {
      const newAssigneeId = data.assignedToId?.trim() || null;
      if (newAssigneeId) {
        if (newAssigneeId !== task.assignedToId) {
          await validateCallerAssignee(newAssigneeId);
        }
        assignedToUpdate = { connect: { id: newAssigneeId } };
      } else {
        assignedToUpdate = { disconnect: true };
      }
    }

    let businessTypeUpdate = undefined;
    if (data.businessTypeId !== undefined) {
      const newBTypeId = data.businessTypeId?.trim() || null;
      if (newBTypeId) {
        const bType = await BusinessTypeRepository.findById(newBTypeId);
        if (!bType) {
          throw new BadRequestError("Selected business type does not exist");
        }
        businessTypeUpdate = { connect: { id: newBTypeId } };
      } else {
        businessTypeUpdate = { disconnect: true };
      }
    }

    let languageUpdate = undefined;
    if (data.languageId !== undefined) {
      const newLangId = data.languageId?.trim() || null;
      if (newLangId) {
        const lang = await LanguageRepository.findById(newLangId);
        if (!lang) {
          throw new BadRequestError("Selected language does not exist");
        }
        languageUpdate = { connect: { id: newLangId } };
      } else {
        languageUpdate = { disconnect: true };
      }
    }

    let regionUpdate = undefined;
    if (data.regionId !== undefined) {
      const newRegId = data.regionId?.trim() || null;
      if (newRegId) {
        const reg = await RegionRepository.findById(newRegId);
        if (!reg) {
          throw new BadRequestError("Selected region does not exist");
        }
        regionUpdate = { connect: { id: newRegId } };
      } else {
        regionUpdate = { disconnect: true };
      }
    }

    let taskGroupUpdate = undefined;
    if (data.taskGroupId !== undefined) {
      const newTgId = data.taskGroupId?.trim() || null;
      if (newTgId) {
        const tg = await TaskGroupRepository.findById(newTgId);
        if (!tg) {
          throw new BadRequestError("Selected task group does not exist");
        }
        taskGroupUpdate = { connect: { id: newTgId } };
      } else {
        taskGroupUpdate = { disconnect: true };
      }
    }

    let baseInstructionUpdate = undefined;
    if (data.baseInstructionId !== undefined) {
      const newBiId = data.baseInstructionId?.trim() || null;
      if (newBiId) {
        const bi = await BaseInstructionRepository.findById(newBiId);
        if (!bi) {
          throw new BadRequestError("Selected base instruction does not exist");
        }
        baseInstructionUpdate = { connect: { id: newBiId } };
      } else {
        baseInstructionUpdate = { disconnect: true };
      }
    }

    const nextAudioUrl =
      data.callAudioUrl !== undefined
        ? data.callAudioUrl?.trim() || null
        : undefined;

    const normalizedNotes =
      data.notes !== undefined ? normalizeTaskNotes(data.notes) : undefined;

    const updated = await TaskRepository.update(taskId, {
      ...(data.title !== undefined ? { title: data.title.trim() } : {}),
      ...(data.description !== undefined
        ? { description: data.description?.trim() || null }
        : {}),
      ...(data.priority !== undefined ? { priority: data.priority } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.dueDate !== undefined
        ? { dueDate: data.dueDate ? new Date(data.dueDate) : null }
        : {}),
      ...(data.businessName !== undefined
        ? { businessName: data.businessName?.trim() || null }
        : {}),
      ...(data.contactDetail !== undefined
        ? { contactDetail: data.contactDetail?.trim() || null }
        : {}),
      ...(data.contactPhone !== undefined
        ? { contactPhone: data.contactPhone?.trim() || null }
        : {}),
      ...(data.contactEmail !== undefined
        ? { contactEmail: data.contactEmail?.trim()?.toLowerCase() || null }
        : {}),
      ...(normalizedNotes !== undefined
        ? {
            notes: normalizedNotes
              ? (normalizedNotes as Prisma.InputJsonValue)
              : Prisma.DbNull,
          }
        : {}),
      ...(nextAudioUrl !== undefined ? { callAudioUrl: nextAudioUrl } : {}),
      ...(data.result !== undefined ? { result: data.result } : {}),
      ...(assignedToUpdate ? { assignedTo: assignedToUpdate } : {}),
      ...(businessTypeUpdate ? { businessType: businessTypeUpdate } : {}),
      ...(languageUpdate ? { language: languageUpdate } : {}),
      ...(regionUpdate ? { region: regionUpdate } : {}),
      ...(taskGroupUpdate ? { taskGroup: taskGroupUpdate } : {}),
      ...(baseInstructionUpdate
        ? { baseInstruction: baseInstructionUpdate }
        : {}),
    });

    if (
      nextAudioUrl !== undefined &&
      task.callAudioUrl &&
      task.callAudioUrl !== nextAudioUrl
    ) {
      void storageService.deleteFile(task.callAudioUrl).catch(() => {});
    }

    return updated;
  },

  async updateTaskStatus(
    currentUser: CurrentUser,
    taskId: string,
    newStatus: TaskStatus,
  ) {
    const task = await TaskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundError("Task not found");
    }

    const canEditAny = hasPermission(currentUser, PERMISSIONS.TASKS_EDIT_ANY);
    const isOwner = task.assignedToId === currentUser.id;
    const canEditStatus =
      hasPermission(currentUser, PERMISSIONS.TASKS_EDIT_STATUS) &&
      (canEditAny || isOwner);

    if (!canEditStatus) {
      throw new ForbiddenError("You do not have permission to update task status");
    }

    return TaskRepository.updateStatus(taskId, newStatus);
  },

  async deleteTask(currentUser: CurrentUser, taskId: string) {
    const task = await TaskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundError("Task not found");
    }

    const canDeleteAny = hasPermission(
      currentUser,
      PERMISSIONS.TASKS_DELETE_ANY,
    );
    const canDeleteOwn =
      hasPermission(currentUser, PERMISSIONS.TASKS_DELETE_OWN) &&
      task.createdById === currentUser.id;

    if (!canDeleteAny && !canDeleteOwn) {
      throw new ForbiddenError("You are not authorized to delete this task");
    }

    await TaskRepository.delete(taskId);
    if (task.callAudioUrl) {
      void storageService.deleteFile(task.callAudioUrl).catch(() => {});
    }
    return { id: taskId, deleted: true };
  },
};
