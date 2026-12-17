import { UploadController } from "@/lib/controllers/UploadController";

export async function POST(request: Request) {
  return UploadController.uploadTaskAudio(request);
}
