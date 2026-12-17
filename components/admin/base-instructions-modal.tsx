"use client";

import { useMemo, useState } from "react";
import { BookOpen, Pencil, Plus, Search, Tag, Trash2 } from "lucide-react";
import { Modal } from "@/components/admin/modal";
import {
  useBaseInstructions,
  useCreateBaseInstruction,
  useCreateInstructionTag,
  useDeleteBaseInstruction,
  useDeleteInstructionTag,
  useInstructionTags,
  useUpdateBaseInstruction,
} from "@/lib/hooks/use-base-instructions";
import type { BaseInstruction } from "@/lib/api/client";

const inputClass =
  "mt-1 w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-3 py-2 text-sm text-white placeholder-slate-500 shadow-inner outline-none transition focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400";

export function BaseInstructionsModal({
  onClose,
}: {
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"instructions" | "tags">("instructions");
  const [editing, setEditing] = useState<BaseInstruction | null>(null);
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [inlineTagName, setInlineTagName] = useState("");
  const [newTagName, setNewTagName] = useState("");
  const [filterTagId, setFilterTagId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data: tags = [] } = useInstructionTags();
  const { data: baseInstructions = [], isLoading } = useBaseInstructions();

  const createInstruction = useCreateBaseInstruction();
  const updateInstruction = useUpdateBaseInstruction();
  const deleteInstruction = useDeleteBaseInstruction();
  const createTag = useCreateInstructionTag();
  const deleteTag = useDeleteInstructionTag();

  const resetForm = () => {
    setEditing(null);
    setName("");
    setContent("");
    setSelectedTagIds([]);
    setInlineTagName("");
    setError(null);
  };

  const startEdit = (item: BaseInstruction) => {
    setEditing(item);
    setName(item.name);
    setContent(item.content);
    setSelectedTagIds(item.tags.map((t) => t.id));
    setError(null);
  };

  const toggleTagId = (id: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleAddInlineTag = async () => {
    const trimmed = inlineTagName.trim();
    if (!trimmed) return;
    setError(null);
    try {
      const existing = tags.find(
        (t) => t.name.toLowerCase() === trimmed.toLowerCase(),
      );
      if (existing) {
        if (!selectedTagIds.includes(existing.id)) {
          setSelectedTagIds((prev) => [...prev, existing.id]);
        }
        setInlineTagName("");
        return;
      }
      const created = await createTag.mutateAsync({ name: trimmed });
      setSelectedTagIds((prev) => [...prev, created.id]);
      setInlineTagName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create tag");
    }
  };

  const filteredInstructions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return baseInstructions.filter((item) => {
      const matchesTag =
        !filterTagId || item.tags.some((t) => t.id === filterTagId);
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        item.tags.some((t) => t.name.toLowerCase().includes(q));
      return matchesTag && matchesQuery;
    });
  }, [baseInstructions, filterTagId, searchQuery]);

  return (
    <Modal title="Manage Base Instructions & Tags" onClose={onClose} size="xl">
      <div className="space-y-5 text-sm">
        {/* Tabs */}
        <div className="flex border-b border-slate-800">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setTab("instructions");
            }}
            className={`flex items-center gap-1.5 border-b-2 px-3.5 py-2 text-xs font-semibold transition ${
              tab === "instructions"
                ? "border-cyan-400 text-cyan-300"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Base Instructions ({baseInstructions.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setTab("tags");
            }}
            className={`flex items-center gap-1.5 border-b-2 px-3.5 py-2 text-xs font-semibold transition ${
              tab === "tags"
                ? "border-teal-400 text-teal-300"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            Instruction Tags ({tags.length})
          </button>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        ) : null}

        {tab === "instructions" ? (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setError(null);
                try {
                  if (editing) {
                    await updateInstruction.mutateAsync({
                      id: editing.id,
                      name: name.trim(),
                      content: content.trim(),
                      tagIds: selectedTagIds,
                    });
                  } else {
                    await createInstruction.mutateAsync({
                      name: name.trim(),
                      content: content.trim(),
                      tagIds: selectedTagIds,
                    });
                  }
                  resetForm();
                } catch (err) {
                  setError(
                    err instanceof Error
                      ? err.message
                      : "Failed to save base instruction",
                  );
                }
              }}
              className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3.5"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  {editing
                    ? `Edit Base Instruction: ${editing.name}`
                    : "Create Base Instruction"}
                </p>
                {editing ? (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="text-xs text-slate-400 hover:text-white underline"
                  >
                    Cancel edit
                  </button>
                ) : null}
              </div>

              <div>
                <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-300">
                  Base Instruction Name *
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. SaaS Discovery Script, Outbound Intro"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-300">
                  Base Instruction Content / Metadata *
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={4}
                  placeholder="Standard greeting, qualification questions, compliance checklist, escalation rules..."
                  className={inputClass}
                  required
                />
              </div>

              {/* Tag Selection & Inline Creation */}
              <div className="space-y-2">
                <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-300">
                  Instruction Tags (for grouping & querying)
                </label>
                {tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((tag) => {
                      const active = selectedTagIds.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => toggleTagId(tag.id)}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            active
                              ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-200"
                              : "border-slate-700 bg-slate-800/80 text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          <Tag className="h-3 w-3" />
                          {tag.name}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    No tags yet. Create one below to group base instructions.
                  </p>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inlineTagName}
                    onChange={(e) => setInlineTagName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleAddInlineTag();
                      }
                    }}
                    placeholder="Create & attach tag (e.g. SaaS, Cold Call)"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => void handleAddInlineTag()}
                    disabled={createTag.isPending || !inlineTagName.trim()}
                    className="mt-1 shrink-0 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50 transition"
                  >
                    + Tag
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  createInstruction.isPending || updateInstruction.isPending
                }
                className="w-full rounded-xl bg-cyan-600 py-2 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-60 transition"
              >
                {editing
                  ? updateInstruction.isPending
                    ? "Saving changes…"
                    : "Save Base Instruction"
                  : createInstruction.isPending
                    ? "Creating…"
                    : "Create Base Instruction"}
              </button>
            </form>

            {/* Filter & Query Saved Base Instructions */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Saved Base Instructions ({filteredInstructions.length})
                </p>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, text, or tag..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/90 py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                  />
                </div>
                <select
                  value={filterTagId}
                  onChange={(e) => setFilterTagId(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-xs text-white outline-none focus:border-cyan-400"
                >
                  <option value="">All Instruction Tags</option>
                  {tags.map((t) => (
                    <option key={t.id} value={t.id}>
                      Tag: {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-900/60">
                {isLoading ? (
                  <p className="p-4 text-center text-xs text-slate-400">
                    Loading base instructions…
                  </p>
                ) : null}

                {filteredInstructions.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 p-3 text-xs hover:bg-slate-800/30 transition"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-white">
                          {item.name}
                        </span>
                        <span className="rounded bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300 border border-cyan-500/20">
                          {item._count?.tasks ?? 0} tasks
                        </span>
                      </div>

                      {item.tags.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {item.tags.map((tag) => (
                            <span
                              key={tag.id}
                              className="inline-flex items-center gap-1 rounded-full bg-teal-500/10 px-2 py-0.5 text-[10px] text-teal-300 border border-teal-500/20"
                            >
                              <Tag className="h-2.5 w-2.5" />
                              {tag.name}
                            </span>
                          ))}
                        </div>
                      ) : null}

                      <p className="text-slate-300 whitespace-pre-wrap line-clamp-3">
                        {item.content}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-cyan-300 transition"
                        title="Edit base instruction"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteInstruction.mutateAsync(item.id);
                            if (editing?.id === item.id) resetForm();
                          } catch (err) {
                            setError(
                              err instanceof Error
                                ? err.message
                                : "Failed to delete base instruction",
                            );
                          }
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition"
                        title="Delete base instruction"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {!isLoading && filteredInstructions.length === 0 ? (
                  <p className="p-4 text-center text-xs text-slate-500">
                    No base instructions match your filter.
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setError(null);
                if (!newTagName.trim()) return;
                try {
                  await createTag.mutateAsync({ name: newTagName.trim() });
                  setNewTagName("");
                } catch (err) {
                  setError(
                    err instanceof Error
                      ? err.message
                      : "Failed to create instruction tag",
                  );
                }
              }}
              className="space-y-2"
            >
              <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                Add Instruction Tag
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="e.g. SaaS, Follow-up, Enterprise"
                  className={inputClass}
                  required
                />
                <button
                  type="submit"
                  disabled={createTag.isPending || !newTagName.trim()}
                  className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-500 disabled:opacity-50 transition"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </div>
            </form>

            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
                Existing Instruction Tags ({tags.length})
              </p>
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-900/60">
                {tags.map((tag) => (
                  <div
                    key={tag.id}
                    className="flex items-center justify-between px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <span className="font-medium text-white">{tag.name}</span>
                      <span className="ml-2 rounded-full border border-teal-500/20 bg-teal-500/10 px-2 py-0.5 text-[10px] text-teal-300">
                        {tag._count?.baseInstructions ?? 0} base instructions
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteTag.mutateAsync(tag.id);
                        } catch (err) {
                          setError(
                            err instanceof Error
                              ? err.message
                              : "Failed to delete tag",
                          );
                        }
                      }}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                {tags.length === 0 ? (
                  <p className="p-4 text-center text-xs text-slate-500">
                    No instruction tags created yet.
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
