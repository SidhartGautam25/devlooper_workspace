import type { Role } from "@prisma/client";

export type CurrentUser = {
  id: string;
  role: Role;
  roleKey?: string | null;
  name?: string | null;
  email?: string | null;
};
