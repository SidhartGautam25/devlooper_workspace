import path from "path";
import { auth } from "@/auth";
import { storageService } from "@/lib/storage/StorageService";
import { handleRouteError, jsonSuccess } from "@/lib/http/response";
import { requireCurrentUser } from "@/lib/http/session";
import { assertPermission } from "@/lib/rbac/permissions";
import { PERMISSIONS } from "@/lib/rbac/roles.config";
import { BadRequestError } from "@/lib/errors";

const ALLOWED_AUDIO_EXTS = new Set([
  ".mp3",
  ".wav",
  ".ogg",
  ".webm",
  ".m4a",
  ".mp4",
  ".aac",
  ".flac",
  ".opus",
]);
const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB

export const UploadController = {
  async upload(request: Request) {
    try {
      const contentType = request.headers.get("content-type") || "";
      if (!contentType.includes("multipart/form-data")) {
        throw new BadRequestError("Content-Type must be multipart/form-data");
      }

      const formData = await request.formData();
      const configuredFolder = (
        process.env.FTP_REMOTE_PATH ||
        process.env.NEXT_PUBLIC_FTP_REMOTE_PATH ||
        "images"
      ).replace(/^\/+|\/+$/g, "");
      const folder = (formData.get("folder") as string) || configuredFolder;

      // Accept "image" or "file" for single upload
      const singleFile =
        (formData.get("image") as File | null) ||
        (formData.get("file") as File | null);

      // Check for multiple files ("gallery" or "files")
      const galleryFiles = [
        ...(formData.getAll("gallery") as File[]),
        ...(formData.getAll("files") as File[]),
      ].filter((f) => f && f.size > 0);

      // If gallery files provided, upload all
      if (galleryFiles.length > 0) {
        const results = await Promise.all(
          galleryFiles.map((file) => storageService.uploadFile(file, folder)),
        );

        return jsonSuccess(
          {
            files: results,
            urls: results.map((r) => r.url),
          },
          201,
        );
      }

      // Single file upload
      if (!singleFile || singleFile.size === 0) {
        throw new BadRequestError("No valid file provided for upload");
      }

      const uploadResult = await storageService.uploadFile(singleFile, folder);

      return jsonSuccess(
        {
          url: uploadResult.url,
          filename: uploadResult.filename,
          logs: uploadResult.logs,
        },
        201,
      );
    } catch (error) {
      return handleRouteError(error);
    }
  },

  async uploadTaskAudio(request: Request) {
    try {
      const currentUser = requireCurrentUser(await auth());
      assertPermission(
        currentUser,
        PERMISSIONS.TASKS_EDIT_CALL_AUDIO,
        "Only Callers or Administrators can upload call audio recordings",
      );

      const contentType = request.headers.get("content-type") || "";
      if (!contentType.includes("multipart/form-data")) {
        throw new BadRequestError("Content-Type must be multipart/form-data");
      }

      const formData = await request.formData();
      const audioFile =
        (formData.get("audio") as File | null) ||
        (formData.get("file") as File | null);

      if (!audioFile || audioFile.size === 0) {
        throw new BadRequestError("Please select a valid audio recording file");
      }

      if (audioFile.size > MAX_AUDIO_BYTES) {
        throw new BadRequestError(
          "Audio recording cannot exceed 25 MB",
        );
      }

      const ext = path.extname(audioFile.name || "").toLowerCase();
      const isAudioMime =
        audioFile.type.startsWith("audio/") || audioFile.type === "video/webm";
      if (!ALLOWED_AUDIO_EXTS.has(ext) && !isAudioMime) {
        throw new BadRequestError(
          "Unsupported audio format. Please upload MP3, WAV, M4A, OGG, WEBM, AAC, FLAC, or OPUS.",
        );
      }

      const uploadResult = await storageService.uploadFile(
        audioFile,
        undefined,
        audioFile.name || "call-recording.webm",
      );

      return jsonSuccess(
        {
          url: uploadResult.url,
          filename: uploadResult.filename,
        },
        201,
      );
    } catch (error) {
      return handleRouteError(error);
    }
  },

  async delete(request: Request) {
    try {
      let fileUrlOrName = "";

      const contentType = request.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const body = (await request.json()) as {
          fileUrlOrName?: string;
          file?: string;
          url?: string;
        };
        fileUrlOrName = body.fileUrlOrName || body.file || body.url || "";
      } else {
        const { searchParams } = new URL(request.url);
        fileUrlOrName =
          searchParams.get("fileUrlOrName") ||
          searchParams.get("file") ||
          searchParams.get("url") ||
          "";
      }

      if (!fileUrlOrName) {
        throw new BadRequestError("fileUrlOrName parameter is required");
      }

      await storageService.deleteFile(fileUrlOrName);
      return jsonSuccess({
        deleted: true,
        fileUrlOrName,
      });
    } catch (error) {
      return handleRouteError(error);
    }
  },
};
