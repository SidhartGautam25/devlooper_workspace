"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  apiFetch,
  type AssignableCaller,
  type Task,
  type TaskPriority,
  type TaskResult,
  type TaskStatus,
} from "@/lib/api/client";
import type { TaskNotes } from "@/lib/tasks/notes";

export function useTasks() {
  return useQuery({
    queryKey: ["tasks"],
    queryFn: () => apiFetch<Task[]>("/api/tasks"),
  });
}

export function useAssignableCallers(enabled = true) {
  return useQuery({
    queryKey: ["assignable-callers"],
    queryFn: () => apiFetch<AssignableCaller[]>("/api/tasks/assignees"),
    enabled,
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      title: string;
      description?: string | null;
      assignedToId?: string | null;
      priority?: TaskPriority;
      dueDate?: string | null;
      businessName?: string | null;
      businessTypeId?: string | null;
      languageId?: string | null;
      regionId?: string | null;
      taskGroupId?: string | null;
      baseInstructionId?: string | null;
      contactDetail?: string | null;
      contactPhone?: string | null;
      contactEmail?: string | null;
      notes?: TaskNotes | null;
    }) =>
      apiFetch<Task>("/api/tasks", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
      void queryClient.invalidateQueries({ queryKey: ["employees"] });
      void queryClient.invalidateQueries({ queryKey: ["base-instructions"] });
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...data
    }: {
      id: string;
      title?: string;
      description?: string | null;
      assignedToId?: string | null;
      priority?: TaskPriority;
      dueDate?: string | null;
      status?: TaskStatus;
      businessName?: string | null;
      businessTypeId?: string | null;
      languageId?: string | null;
      regionId?: string | null;
      taskGroupId?: string | null;
      baseInstructionId?: string | null;
      contactDetail?: string | null;
      contactPhone?: string | null;
      contactEmail?: string | null;
      notes?: TaskNotes | null;
      callAudioUrl?: string | null;
      result?: TaskResult | null;
    }) =>
      apiFetch<Task>(`/api/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
      void queryClient.invalidateQueries({ queryKey: ["employees"] });
      void queryClient.invalidateQueries({ queryKey: ["base-instructions"] });
    },
  });
}

export function useUpdateTaskStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { id: string; status: TaskStatus }) =>
      apiFetch<Task>(`/api/tasks/${data.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: data.status }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ id: string; deleted: boolean }>(`/api/tasks/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
      void queryClient.invalidateQueries({ queryKey: ["employees"] });
      void queryClient.invalidateQueries({ queryKey: ["base-instructions"] });
    },
  });
}

export function useUploadTaskAudio() {
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("audio", file);

      const response = await fetch("/api/tasks/audio", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as
        | { success: true; data: { url: string; filename: string } }
        | { success: false; error: string };

      if (!payload.success) {
        throw new Error(payload.error || "Failed to upload audio recording");
      }

      return payload.data;
    },
  });
}
