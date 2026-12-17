"use client";

import {
  BookOpen,
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  Globe,
  Layers,
  ListChecks,
  Lock,
  Mail,
  MapPin,
  Mic,
  Pencil,
  Phone,
  PhoneCall,
  Tag,
  User as UserIcon,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/admin/badge";
import { Modal } from "@/components/admin/modal";
import type { Task } from "@/lib/api/client";
import { normalizeTaskNotes } from "@/lib/tasks/notes";

export function TaskDetailModal({
  task,
  onClose,
  canEdit,
  canAssign,
  canLogCall,
  onEdit,
  onAssign,
  onLogCall,
}: {
  task: Task;
  onClose: () => void;
  canEdit: boolean;
  canAssign: boolean;
  canLogCall: boolean;
  onEdit: () => void;
  onAssign: () => void;
  onLogCall: () => void;
}) {
  const creatorName = task.creatorName || task.createdBy?.name || "—";
  const parsedNotes = normalizeTaskNotes(task.notes);

  return (
    <Modal title={task.title} onClose={onClose} size="2xl">
      <div className="space-y-6 text-sm">
        {/* 1. Status, Priority & Key Dates */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Status
            </p>
            <div className="mt-2">
              <Badge value={task.status} className="text-xs px-3 py-1" />
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Priority
            </p>
            <div className="mt-2">
              <Badge value={task.priority} className="text-xs px-3 py-1" />
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Created Date
            </p>
            <p className="mt-2 flex items-center gap-2 text-base font-medium text-white">
              <Calendar className="h-4 w-4 text-slate-400" />
              {new Date(task.createdAt).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Due Date
            </p>
            <p className="mt-2 flex items-center gap-2 text-base font-medium text-white">
              <Clock className="h-4 w-4 text-slate-400" />
              {task.dueDate
                ? new Date(task.dueDate).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : "No due date"}
            </p>
          </div>
        </div>

        {/* 2. People (Creator & Assignee) */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <UserIcon className="h-3.5 w-3.5 text-indigo-400" />
              Creator
            </p>
            <p className="text-base font-semibold text-white">{creatorName}</p>
            {task.createdBy?.email ? (
              <p className="text-xs text-slate-400">{task.createdBy.email}</p>
            ) : null}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                Assigned Caller
              </p>
              {canAssign ? (
                <button
                  type="button"
                  onClick={onAssign}
                  className="text-xs font-medium text-indigo-400 hover:text-indigo-300 underline"
                >
                  {task.assignedTo ? "Reassign" : "Assign"}
                </button>
              ) : null}
            </div>
            {task.assignedTo ? (
              <>
                <p className="text-base font-semibold text-white">
                  {task.assignedTo.name}
                </p>
                <p className="text-xs text-slate-400">{task.assignedTo.email}</p>
              </>
            ) : (
              <div className="pt-1">
                <Badge value="UNASSIGNED" />
              </div>
            )}
          </div>
        </div>

        {/* 3. Business & Classification */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Business & Classification
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5 text-indigo-400" />
                Business Name
              </span>
              <p className="mt-1 text-sm font-medium text-white">
                {task.businessName || "—"}
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-400">Business Type</span>
              <p className="mt-1 text-sm font-medium text-white">
                {task.businessType?.name || "—"}
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Globe className="h-3.5 w-3.5 text-sky-400" />
                Language
              </span>
              <p className="mt-1 text-sm font-medium text-white">
                {task.language?.name || "—"}
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-amber-400" />
                Region
              </span>
              <p className="mt-1 text-sm font-medium text-white">
                {task.region?.name || "—"}
              </p>
            </div>
          </div>
          {task.taskGroup ? (
            <div className="pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 text-xs font-medium text-purple-300">
                <Layers className="h-3.5 w-3.5" />
                Task Group: {task.taskGroup.name}
              </span>
            </div>
          ) : null}
        </div>

        {/* 4. Contact Details */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Contact Details
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="text-xs text-slate-400">Phone</span>
              {task.contactPhone ? (
                <a
                  href={`tel:${task.contactPhone}`}
                  className="mt-1 flex items-center gap-2 text-base font-medium text-indigo-300 hover:text-indigo-200"
                >
                  <Phone className="h-4 w-4" />
                  {task.contactPhone}
                </a>
              ) : (
                <p className="mt-1 text-sm text-slate-500">—</p>
              )}
            </div>
            <div>
              <span className="text-xs text-slate-400">Email</span>
              {task.contactEmail ? (
                <a
                  href={`mailto:${task.contactEmail}`}
                  className="mt-1 flex items-center gap-2 text-base font-medium text-indigo-300 hover:text-indigo-200 break-all"
                >
                  <Mail className="h-4 w-4 shrink-0" />
                  {task.contactEmail}
                </a>
              ) : (
                <p className="mt-1 text-sm text-slate-500">—</p>
              )}
            </div>
          </div>
          {task.contactDetail ? (
            <div className="pt-1">
              <span className="text-xs text-slate-400">
                Address / Contact Notes
              </span>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                {task.contactDetail}
              </p>
            </div>
          ) : null}
        </div>

        {/* 5. Instructions (2 Layers) */}
        <div className="space-y-3">
          <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" />
                Layer 1: Base Instruction
              </span>
              {task.baseInstruction ? (
                <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                  <Lock className="h-3.5 w-3.5 text-cyan-400" />
                  Admin Managed (Read-Only)
                </span>
              ) : null}
            </div>
            {task.baseInstruction ? (
              <>
                <p className="text-base font-semibold text-white">
                  {task.baseInstruction.name}
                </p>
                {task.baseInstruction.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {task.baseInstruction.tags.map((entry) => (
                      <span
                        key={entry.tag.id}
                        className="inline-flex items-center gap-1 rounded-full border border-teal-500/30 bg-teal-500/10 px-2.5 py-0.5 text-xs text-teal-300"
                      >
                        <Tag className="h-3 w-3" />
                        {entry.tag.name}
                      </span>
                    ))}
                  </div>
                ) : null}
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                  {task.baseInstruction.content}
                </p>
              </>
            ) : (
              <p className="text-sm text-slate-400">
                No base instruction attached to this task.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Layer 2: Task-Specific Instructions
            </span>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
              {task.description ||
                "No additional task-specific instructions provided."}
            </p>
          </div>
        </div>

        {/* 6. Notes for Caller (Talking Points & Links) */}
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <ListChecks className="h-4 w-4" />
            Notes for Caller (Points & Links)
          </p>

          {parsedNotes ? (
            <div className="space-y-4">
              {parsedNotes.points.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Points to Keep in Mind ({parsedNotes.points.length})
                  </p>
                  <ul className="space-y-1.5 rounded-lg border border-slate-800 bg-slate-950/60 p-3.5">
                    {parsedNotes.points.map((point, index) => (
                      <li
                        key={`${index}-${point}`}
                        className="flex items-start gap-2.5 text-sm text-slate-200"
                      >
                        <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-xs font-semibold text-amber-300">
                          {index + 1}
                        </span>
                        <span className="leading-relaxed">{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {parsedNotes.links.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Reference Links ({parsedNotes.links.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {parsedNotes.links.map((link, index) => (
                      <a
                        key={`${index}-${link.url}`}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-sm font-medium text-indigo-300 hover:bg-indigo-500/20 transition"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        <span>{link.label}</span>
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-slate-400">
              No notes or reference links added for this task.
            </p>
          )}
        </div>

        {/* 7. Call Audio Recording & Outcome */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Mic className="h-4 w-4 text-indigo-400" />
              Call Audio Recording & Outcome
            </p>
            {task.result ? (
              <Badge value={task.result} />
            ) : (
              <Badge value="PENDING" />
            )}
          </div>

          {task.callAudioUrl ? (
            <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/70 p-3">
              <p className="text-xs font-medium text-slate-300">
                Recorded Call Audio
              </p>
              <audio
                controls
                preload="metadata"
                src={task.callAudioUrl}
                className="w-full"
              />
            </div>
          ) : (
            <p className="text-sm text-slate-400">
              No call audio recording uploaded yet.
            </p>
          )}

          <div>
            <span className="text-xs text-slate-400">Last Updated</span>
            <p className="mt-1 text-sm text-slate-300">
              {new Date(task.updatedAt).toLocaleString()}
            </p>
          </div>
        </div>

        {/* 7. Actions Footer */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-800 pt-4">
          {canLogCall ? (
            <button
              type="button"
              onClick={onLogCall}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/40 bg-indigo-500/20 px-4 py-2.5 text-sm font-semibold text-indigo-200 hover:bg-indigo-500/30 transition"
            >
              <PhoneCall className="h-4 w-4" />
              Log Call
            </button>
          ) : null}

          {canEdit ? (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 transition"
            >
              <Pencil className="h-4 w-4" />
              Edit Task
            </button>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700 transition"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
