import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export const baseInstructionInclude = {
  tags: {
    include: {
      tag: {
        select: { id: true, name: true, slug: true },
      },
    },
    orderBy: {
      tag: { name: "asc" },
    },
  },
  _count: {
    select: { tasks: true },
  },
} satisfies Prisma.BaseInstructionInclude;

export type BaseInstructionRecord = Prisma.BaseInstructionGetPayload<{
  include: typeof baseInstructionInclude;
}>;

export const BaseInstructionRepository = {
  listAll(filters?: { tagId?: string; tag?: string; query?: string }) {
    const where: Prisma.BaseInstructionWhereInput = {};

    if (filters?.tagId) {
      where.tags = {
        some: { tagId: filters.tagId },
      };
    } else if (filters?.tag) {
      where.tags = {
        some: {
          tag: {
            OR: [{ slug: filters.tag }, { name: filters.tag }],
          },
        },
      };
    }

    if (filters?.query) {
      const q = filters.query.trim();
      if (q) {
        where.OR = [
          { name: { contains: q } },
          { content: { contains: q } },
          {
            tags: {
              some: {
                tag: { name: { contains: q } },
              },
            },
          },
        ];
      }
    }

    return prisma.baseInstruction.findMany({
      where,
      include: baseInstructionInclude,
      orderBy: [{ updatedAt: "desc" }, { name: "asc" }],
    });
  },

  findById(id: string) {
    return prisma.baseInstruction.findUnique({
      where: { id },
      include: baseInstructionInclude,
    });
  },

  findByName(name: string) {
    return prisma.baseInstruction.findUnique({
      where: { name },
    });
  },

  create(data: { name: string; content: string; tagIds: string[] }) {
    return prisma.baseInstruction.create({
      data: {
        name: data.name,
        content: data.content,
        ...(data.tagIds.length > 0
          ? {
              tags: {
                create: data.tagIds.map((tagId) => ({ tagId })),
              },
            }
          : {}),
      },
      include: baseInstructionInclude,
    });
  },

  update(
    id: string,
    data: {
      name?: string;
      content?: string;
      tagIds?: string[];
    },
  ) {
    return prisma.baseInstruction.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.content !== undefined ? { content: data.content } : {}),
        ...(data.tagIds !== undefined
          ? {
              tags: {
                deleteMany: {},
                create: data.tagIds.map((tagId) => ({ tagId })),
              },
            }
          : {}),
      },
      include: baseInstructionInclude,
    });
  },

  delete(id: string) {
    return prisma.baseInstruction.delete({ where: { id } });
  },
};
