import { prisma } from "@/lib/db";

export const InstructionTagRepository = {
  listAll() {
    return prisma.instructionTag.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { baseInstructions: true },
        },
      },
    });
  },

  findById(id: string) {
    return prisma.instructionTag.findUnique({ where: { id } });
  },

  findByIds(ids: string[]) {
    if (ids.length === 0) return Promise.resolve([]);
    return prisma.instructionTag.findMany({
      where: { id: { in: ids } },
    });
  },

  findByName(name: string) {
    return prisma.instructionTag.findUnique({ where: { name } });
  },

  findBySlug(slug: string) {
    return prisma.instructionTag.findUnique({ where: { slug } });
  },

  create(data: { name: string; slug: string }) {
    return prisma.instructionTag.create({
      data,
      include: {
        _count: {
          select: { baseInstructions: true },
        },
      },
    });
  },

  upsertBySlug(data: { name: string; slug: string }) {
    return prisma.instructionTag.upsert({
      where: { slug: data.slug },
      update: {},
      create: data,
    });
  },

  delete(id: string) {
    return prisma.instructionTag.delete({ where: { id } });
  },
};
