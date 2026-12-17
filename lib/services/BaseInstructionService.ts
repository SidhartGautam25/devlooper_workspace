import { slugify } from "@/lib/articles/content";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import { assertPermission } from "@/lib/rbac/permissions";
import { PERMISSIONS } from "@/lib/rbac/roles.config";
import {
  BaseInstructionRepository,
  type BaseInstructionRecord,
} from "@/lib/repositories/BaseInstructionRepository";
import { InstructionTagRepository } from "@/lib/repositories/InstructionTagRepository";
import type { CurrentUser } from "@/lib/types";

export function formatBaseInstruction(record: BaseInstructionRecord) {
  return {
    id: record.id,
    name: record.name,
    content: record.content,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    tags: record.tags.map((entry) => entry.tag),
    _count: record._count,
  };
}

async function resolveTagIds(
  tagIds?: string[],
  tagNames?: string[],
): Promise<string[]> {
  const uniqueIds = new Set(
    (tagIds ?? []).map((id) => id.trim()).filter(Boolean),
  );

  if (uniqueIds.size > 0) {
    const existing = await InstructionTagRepository.findByIds([...uniqueIds]);
    if (existing.length !== uniqueIds.size) {
      throw new BadRequestError("One or more instruction tags were not found");
    }
  }

  for (const rawName of tagNames ?? []) {
    const name = rawName.trim();
    if (!name) continue;
    if (name.length > 50) {
      throw new BadRequestError("Tag name cannot exceed 50 characters");
    }
    const slug = slugify(name);
    const byName = await InstructionTagRepository.findByName(name);
    if (byName) {
      uniqueIds.add(byName.id);
      continue;
    }
    const tag = await InstructionTagRepository.upsertBySlug({ name, slug });
    uniqueIds.add(tag.id);
  }

  return [...uniqueIds];
}

export const BaseInstructionService = {
  async list(
    currentUser: CurrentUser,
    filters?: { tagId?: string; tag?: string; query?: string },
  ) {
    assertPermission(
      currentUser,
      PERMISSIONS.BASE_INSTRUCTIONS_VIEW,
      "You do not have permission to view base instructions",
    );
    const rows = await BaseInstructionRepository.listAll(filters);
    return rows.map(formatBaseInstruction);
  },

  async create(
    currentUser: CurrentUser,
    data: {
      name: string;
      content: string;
      tagIds?: string[];
      tagNames?: string[];
    },
  ) {
    assertPermission(
      currentUser,
      PERMISSIONS.BASE_INSTRUCTIONS_MANAGE,
      "Only administrators can create base instructions",
    );

    const name = data.name?.trim();
    const content = data.content?.trim();

    if (!name) {
      throw new BadRequestError("Base instruction name is required");
    }
    if (name.length > 120) {
      throw new BadRequestError(
        "Base instruction name cannot exceed 120 characters",
      );
    }
    if (!content) {
      throw new BadRequestError("Base instruction content is required");
    }

    const existing = await BaseInstructionRepository.findByName(name);
    if (existing) {
      throw new BadRequestError(
        `A base instruction named "${name}" already exists`,
      );
    }

    const tagIds = await resolveTagIds(data.tagIds, data.tagNames);
    const created = await BaseInstructionRepository.create({
      name,
      content,
      tagIds,
    });
    return formatBaseInstruction(created);
  },

  async update(
    currentUser: CurrentUser,
    id: string,
    data: {
      name?: string;
      content?: string;
      tagIds?: string[];
      tagNames?: string[];
    },
  ) {
    assertPermission(
      currentUser,
      PERMISSIONS.BASE_INSTRUCTIONS_MANAGE,
      "Only administrators can update base instructions",
    );

    const existing = await BaseInstructionRepository.findById(id);
    if (!existing) {
      throw new NotFoundError("Base instruction not found");
    }

    let nextName: string | undefined;
    if (data.name !== undefined) {
      const trimmed = data.name.trim();
      if (!trimmed) {
        throw new BadRequestError("Base instruction name cannot be empty");
      }
      if (trimmed.length > 120) {
        throw new BadRequestError(
          "Base instruction name cannot exceed 120 characters",
        );
      }
      const duplicate = await BaseInstructionRepository.findByName(trimmed);
      if (duplicate && duplicate.id !== id) {
        throw new BadRequestError(
          `A base instruction named "${trimmed}" already exists`,
        );
      }
      nextName = trimmed;
    }

    let nextContent: string | undefined;
    if (data.content !== undefined) {
      const trimmed = data.content.trim();
      if (!trimmed) {
        throw new BadRequestError("Base instruction content cannot be empty");
      }
      nextContent = trimmed;
    }

    let nextTagIds: string[] | undefined;
    if (data.tagIds !== undefined || data.tagNames !== undefined) {
      nextTagIds = await resolveTagIds(data.tagIds, data.tagNames);
    }

    const updated = await BaseInstructionRepository.update(id, {
      ...(nextName !== undefined ? { name: nextName } : {}),
      ...(nextContent !== undefined ? { content: nextContent } : {}),
      ...(nextTagIds !== undefined ? { tagIds: nextTagIds } : {}),
    });
    return formatBaseInstruction(updated);
  },

  async delete(currentUser: CurrentUser, id: string) {
    assertPermission(
      currentUser,
      PERMISSIONS.BASE_INSTRUCTIONS_MANAGE,
      "Only administrators can delete base instructions",
    );

    const existing = await BaseInstructionRepository.findById(id);
    if (!existing) {
      throw new NotFoundError("Base instruction not found");
    }

    await BaseInstructionRepository.delete(id);
    return { id, deleted: true };
  },
};
