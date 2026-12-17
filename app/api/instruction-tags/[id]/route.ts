import { InstructionTagController } from "@/lib/controllers/InstructionTagController";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return InstructionTagController.remove(id);
}
