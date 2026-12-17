import { slugify } from "@/lib/articles/content";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import { assertPermission } from "@/lib/rbac/permissions";
import { PERMISSIONS } from "@/lib/rbac/roles.config";
import { InstructionTagRepository } from "@/lib/repositories/InstructionTagRepository";
import type { CurrentUser } from "@/lib/types";

export const InstructionTagService = {
  async list(currentUser: CurrentUser) {
    assertPermission(
      currentUser,
      PERMISSIONS.BASE_INSTRUCTIONS_VIEW,
      "You do not have permission to view instruction tags",
    );
    return InstructionTagRepository.listAll();
  },

  async create(currentUser: CurrentUser, rawName: string) {
    assertPermission(
      currentUser,
      PERMISSIONS.BASE_INSTRUCTIONS_MANAGE,
      "Only administrators can create instruction tags",
    );

    const name = rawName?.trim();
    if (!name) {
      throw new BadRequestError("Tag name is required");
    }
    if (name.length > 50) {
      throw new BadRequestError("Tag name cannot exceed 50 characters");
    }

    const slug = slugify(name);
    const existingByName = await InstructionTagRepository.findByName(name);
    if (existingByName) {
      throw new BadRequestError(`Instruction tag "${name}" already exists`);
    }
    const existingBySlug = await InstructionTagRepository.findBySlug(slug);
    if (existingBySlug) {
      throw new BadRequestError(
        `Instruction tag "${existingBySlug.name}" already uses slug "${slug}"`,
      );
    }

    return InstructionTagRepository.create({ name, slug });
  },

  async delete(currentUser: CurrentUser, id: string) {
    assertPermission(
      currentUser,
      PERMISSIONS.BASE_INSTRUCTIONS_MANAGE,
      "Only administrators can delete instruction tags",
    );

    const existing = await InstructionTagRepository.findById(id);
    if (!existing) {
      throw new NotFoundError("Instruction tag not found");
    }

    await InstructionTagRepository.delete(id);
    return { id, deleted: true };
  },
};
