"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  apiFetch,
  type BaseInstruction,
  type InstructionTag,
} from "@/lib/api/client";

export function useInstructionTags(enabled = true) {
  return useQuery({
    queryKey: ["instruction-tags"],
    queryFn: () => apiFetch<InstructionTag[]>("/api/instruction-tags"),
    enabled,
  });
}

export function useCreateInstructionTag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string }) =>
      apiFetch<InstructionTag>("/api/instruction-tags", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["instruction-tags"] });
      void queryClient.invalidateQueries({ queryKey: ["base-instructions"] });
    },
  });
}

export function useDeleteInstructionTag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ id: string; deleted: boolean }>(
        `/api/instruction-tags/${id}`,
        { method: "DELETE" },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["instruction-tags"] });
      void queryClient.invalidateQueries({ queryKey: ["base-instructions"] });
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}

export function useBaseInstructions(
  filters?: { tagId?: string; q?: string },
  enabled = true,
) {
  const params = new URLSearchParams();
  if (filters?.tagId) params.set("tagId", filters.tagId);
  if (filters?.q?.trim()) params.set("q", filters.q.trim());
  const qs = params.toString();

  return useQuery({
    queryKey: ["base-instructions", filters?.tagId ?? "", filters?.q ?? ""],
    queryFn: () =>
      apiFetch<BaseInstruction[]>(
        `/api/base-instructions${qs ? `?${qs}` : ""}`,
      ),
    enabled,
  });
}

export function useCreateBaseInstruction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      name: string;
      content: string;
      tagIds?: string[];
      tagNames?: string[];
    }) =>
      apiFetch<BaseInstruction>("/api/base-instructions", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["base-instructions"] });
      void queryClient.invalidateQueries({ queryKey: ["instruction-tags"] });
    },
  });
}

export function useUpdateBaseInstruction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...data
    }: {
      id: string;
      name?: string;
      content?: string;
      tagIds?: string[];
      tagNames?: string[];
    }) =>
      apiFetch<BaseInstruction>(`/api/base-instructions/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["base-instructions"] });
      void queryClient.invalidateQueries({ queryKey: ["instruction-tags"] });
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}

export function useDeleteBaseInstruction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ id: string; deleted: boolean }>(
        `/api/base-instructions/${id}`,
        { method: "DELETE" },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["base-instructions"] });
      void queryClient.invalidateQueries({ queryKey: ["instruction-tags"] });
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}
