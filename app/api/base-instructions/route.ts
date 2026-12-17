import { BaseInstructionController } from "@/lib/controllers/BaseInstructionController";

export function GET(request: Request) {
  return BaseInstructionController.list(request);
}

export function POST(request: Request) {
  return BaseInstructionController.create(request);
}
