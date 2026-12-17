import { InstructionTagController } from "@/lib/controllers/InstructionTagController";

export function GET() {
  return InstructionTagController.list();
}

export function POST(request: Request) {
  return InstructionTagController.create(request);
}
