import { TaskController } from "@/lib/controllers/TaskController";

export function GET() {
  return TaskController.listAssignees();
}
