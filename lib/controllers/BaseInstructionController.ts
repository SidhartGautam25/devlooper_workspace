import { auth } from "@/auth";
import { handleRouteError, jsonSuccess } from "@/lib/http/response";
import { requireCurrentUser } from "@/lib/http/session";
import { BaseInstructionService } from "@/lib/services/BaseInstructionService";

export const BaseInstructionController = {
  async list(request: Request) {
    try {
      const currentUser = requireCurrentUser(await auth());
      const { searchParams } = new URL(request.url);
      const tagId = searchParams.get("tagId")?.trim() || undefined;
      const tag = searchParams.get("tag")?.trim() || undefined;
      const query = searchParams.get("q")?.trim() || undefined;

      const items = await BaseInstructionService.list(currentUser, {
        tagId,
        tag,
        query,
      });
      return jsonSuccess(items);
    } catch (error) {
      return handleRouteError(error);
    }
  },

  async create(request: Request) {
    try {
      const currentUser = requireCurrentUser(await auth());
      const body = (await request.json()) as {
        name?: string;
        content?: string;
        tagIds?: string[];
        tagNames?: string[];
      };

      const created = await BaseInstructionService.create(currentUser, {
        name: body.name ?? "",
        content: body.content ?? "",
        tagIds: body.tagIds,
        tagNames: body.tagNames,
      });
      return jsonSuccess(created, 201);
    } catch (error) {
      return handleRouteError(error);
    }
  },

  async update(request: Request, id: string) {
    try {
      const currentUser = requireCurrentUser(await auth());
      const body = (await request.json()) as {
        name?: string;
        content?: string;
        tagIds?: string[];
        tagNames?: string[];
      };

      const updated = await BaseInstructionService.update(currentUser, id, body);
      return jsonSuccess(updated);
    } catch (error) {
      return handleRouteError(error);
    }
  },

  async remove(id: string) {
    try {
      const currentUser = requireCurrentUser(await auth());
      const result = await BaseInstructionService.delete(currentUser, id);
      return jsonSuccess(result);
    } catch (error) {
      return handleRouteError(error);
    }
  },
};
