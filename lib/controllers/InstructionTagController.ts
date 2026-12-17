import { auth } from "@/auth";
import { handleRouteError, jsonSuccess } from "@/lib/http/response";
import { requireCurrentUser } from "@/lib/http/session";
import { InstructionTagService } from "@/lib/services/InstructionTagService";

export const InstructionTagController = {
  async list() {
    try {
      const currentUser = requireCurrentUser(await auth());
      const tags = await InstructionTagService.list(currentUser);
      return jsonSuccess(tags);
    } catch (error) {
      return handleRouteError(error);
    }
  },

  async create(request: Request) {
    try {
      const currentUser = requireCurrentUser(await auth());
      const body = (await request.json()) as { name?: string };
      const tag = await InstructionTagService.create(
        currentUser,
        body.name ?? "",
      );
      return jsonSuccess(tag, 201);
    } catch (error) {
      return handleRouteError(error);
    }
  },

  async remove(id: string) {
    try {
      const currentUser = requireCurrentUser(await auth());
      const result = await InstructionTagService.delete(currentUser, id);
      return jsonSuccess(result);
    } catch (error) {
      return handleRouteError(error);
    }
  },
};
