"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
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
  Plus,
  Search,
  ShieldCheck,
  Tag,
  Trash2,
  Upload,
  User as UserIcon,
  XCircle,
} from "lucide-react";
import { useAdminUser } from "@/components/admin/admin-user-context";
import { Badge } from "@/components/admin/badge";
import { BaseInstructionsModal } from "@/components/admin/base-instructions-modal";
import { Modal } from "@/components/admin/modal";
import { TaskDetailModal } from "@/components/admin/task-detail-modal";
import { hasPermission } from "@/lib/rbac/permissions";
import { PERMISSIONS } from "@/lib/rbac/roles.config";
import {
  normalizeTaskNotes,
  sanitizeNoteUrl,
  type TaskNoteLink,
  type TaskNotes,
} from "@/lib/tasks/notes";
import {
  useBaseInstructions,
  useInstructionTags,
} from "@/lib/hooks/use-base-instructions";
import {
  useBusinessTypes,
  useCreateBusinessType,
  useDeleteBusinessType,
} from "@/lib/hooks/use-business-types";
import {
  useCreateLanguage,
  useDeleteLanguage,
  useLanguages,
} from "@/lib/hooks/use-languages";
import {
  useCreateRegion,
  useDeleteRegion,
  useRegions,
} from "@/lib/hooks/use-regions";
import { useCreateRole, useDeleteRole, useRoles } from "@/lib/hooks/use-roles";
import {
  useCreateTaskGroup,
  useDeleteTaskGroup,
  useTaskGroups,
} from "@/lib/hooks/use-task-groups";
import {
  useAssignableCallers,
  useCreateTask,
  useDeleteTask,
  useTasks,
  useUpdateTask,
  useUpdateTaskStatus,
  useUploadTaskAudio,
} from "@/lib/hooks/use-tasks";
import type {
  Task,
  TaskPriority,
  TaskResult,
  TaskStatus,
} from "@/lib/api/client";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 shadow-inner outline-none transition focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400";

const statuses: Array<TaskStatus | "ALL"> = [
  "ALL",
  "TODO",
  "IN_PROGRESS",
  "REVIEW",
  "COMPLETED",
];
const priorities: Array<TaskPriority | "ALL"> = [
  "ALL",
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
];
type TaskResultFilter = TaskResult | "PENDING" | "ALL";
const allStatuses: TaskStatus[] = [
  "TODO",
  "IN_PROGRESS",
  "REVIEW",
  "COMPLETED",
];

export function TasksView() {
  const user = useAdminUser();
  const canViewAll = hasPermission(user, PERMISSIONS.TASKS_VIEW_ALL);
  const canViewCreated = hasPermission(user, PERMISSIONS.TASKS_VIEW_CREATED);
  const canCreateTask = hasPermission(user, PERMISSIONS.TASKS_CREATE);
  const canManageOptions = hasPermission(user, PERMISSIONS.TASK_OPTIONS_MANAGE);
  const canListAssignees = hasPermission(
    user,
    PERMISSIONS.EMPLOYEES_LIST_ASSIGNEES,
  );
  const canEditAny = hasPermission(user, PERMISSIONS.TASKS_EDIT_ANY);
  const canEditOwn = hasPermission(user, PERMISSIONS.TASKS_EDIT_OWN);
  const canDeleteAny = hasPermission(user, PERMISSIONS.TASKS_DELETE_ANY);
  const canDeleteOwn = hasPermission(user, PERMISSIONS.TASKS_DELETE_OWN);
  const canAssign = hasPermission(user, PERMISSIONS.TASKS_ASSIGN);
  const canEditCallAudio = hasPermission(
    user,
    PERMISSIONS.TASKS_EDIT_CALL_AUDIO,
  );
  const canEditResult = hasPermission(user, PERMISSIONS.TASKS_EDIT_RESULT);
  const canEditStatus = hasPermission(user, PERMISSIONS.TASKS_EDIT_STATUS);
  const canManageBaseInstructions = hasPermission(
    user,
    PERMISSIONS.BASE_INSTRUCTIONS_MANAGE,
  );
  const canViewBaseInstructions = hasPermission(
    user,
    PERMISSIONS.BASE_INSTRUCTIONS_VIEW,
  );

  const { data: tasks = [], isLoading } = useTasks();
  const { data: assignableCallers = [] } =
    useAssignableCallers(canListAssignees);
  const { data: businessTypes = [] } = useBusinessTypes();
  const { data: languages = [] } = useLanguages();
  const { data: regions = [] } = useRegions();
  const { data: taskGroups = [] } = useTaskGroups();
  const { data: roles = [] } = useRoles();
  const { data: baseInstructions = [] } = useBaseInstructions(
    undefined,
    canViewBaseInstructions,
  );
  const { data: instructionTags = [] } = useInstructionTags(
    canViewBaseInstructions,
  );

  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const updateStatus = useUpdateTaskStatus();
  const deleteTask = useDeleteTask();
  const uploadTaskAudio = useUploadTaskAudio();

  const createBusinessType = useCreateBusinessType();
  const deleteBusinessType = useDeleteBusinessType();

  const createLanguage = useCreateLanguage();
  const deleteLanguage = useDeleteLanguage();

  const createRegion = useCreateRegion();
  const deleteRegion = useDeleteRegion();

  const createRole = useCreateRole();
  const deleteRole = useDeleteRole();

  const createTaskGroup = useCreateTaskGroup();
  const deleteTaskGroup = useDeleteTaskGroup();

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<(typeof statuses)[number]>("ALL");
  const [priorityFilter, setPriorityFilter] =
    useState<(typeof priorities)[number]>("ALL");
  const [resultFilter, setResultFilter] = useState<TaskResultFilter>("ALL");
  const [bTypeFilter, setBTypeFilter] = useState<string>("ALL");
  const [languageFilter, setLanguageFilter] = useState<string>("ALL");
  const [regionFilter, setRegionFilter] = useState<string>("ALL");
  const [taskGroupFilter, setTaskGroupFilter] = useState<string>("ALL");
  const [instructionTagFilter, setInstructionTagFilter] =
    useState<string>("ALL");

  // Modals state
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [baseInstructionsOpen, setBaseInstructionsOpen] = useState(false);
  const [instructionsTask, setInstructionsTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [manageOptionsOpen, setManageOptionsOpen] = useState(false);
  const [manageOptionsTab, setManageOptionsTab] = useState<
    "btypes" | "languages" | "regions" | "roles" | "taskgroups"
  >("btypes");
  const [logCallTask, setLogCallTask] = useState<Task | null>(null);
  const [logCallAudioUrl, setLogCallAudioUrl] = useState<string | null>(null);
  const [reassignTask, setReassignTask] = useState<Task | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newBTypeName, setNewBTypeName] = useState("");
  const [newLangName, setNewLangName] = useState("");
  const [newRegName, setNewRegName] = useState("");
  const [newRoleName, setNewRoleName] = useState("");

  // New task group creation states
  const [newTgName, setNewTgName] = useState("");
  const [newTgBusinessName, setNewTgBusinessName] = useState("");
  const [newTgBusinessTypeId, setNewTgBusinessTypeId] = useState("");
  const [newTgLanguageId, setNewTgLanguageId] = useState("");
  const [newTgRegionId, setNewTgRegionId] = useState("");
  const [newTgPriority, setNewTgPriority] = useState<TaskPriority>("MEDIUM");
  const [newTgAssignedToId, setNewTgAssignedToId] = useState("");
  const [newTgDescription, setNewTgDescription] = useState("");

  // Form states for Create Task modal (supports quick-fill from task groups)
  const [selectedTaskGroupId, setSelectedTaskGroupId] = useState("");
  const [formBaseInstructionId, setFormBaseInstructionId] = useState("");
  const [formBaseTagFilter, setFormBaseTagFilter] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formBusinessName, setFormBusinessName] = useState("");
  const [formBusinessTypeId, setFormBusinessTypeId] = useState("");
  const [formLanguageId, setFormLanguageId] = useState("");
  const [formRegionId, setFormRegionId] = useState("");
  const [formPriority, setFormPriority] = useState<TaskPriority>("MEDIUM");
  const [formAssignedToId, setFormAssignedToId] = useState("");
  const [formDueDate, setFormDueDate] = useState("");
  const [formContactPhone, setFormContactPhone] = useState("");
  const [formContactEmail, setFormContactEmail] = useState("");
  const [formContactDetail, setFormContactDetail] = useState("");
  const [formNotePoints, setFormNotePoints] = useState<string[]>([]);
  const [formNoteLinks, setFormNoteLinks] = useState<TaskNoteLink[]>([]);
  const [newPointText, setNewPointText] = useState("");
  const [newLinkLabel, setNewLinkLabel] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");

  const resetTaskForm = () => {
    setEditingTask(null);
    setSelectedTaskGroupId("");
    setFormBaseInstructionId("");
    setFormBaseTagFilter("");
    setFormTitle("");
    setFormDescription("");
    setFormBusinessName("");
    setFormBusinessTypeId("");
    setFormLanguageId("");
    setFormRegionId("");
    setFormPriority("MEDIUM");
    setFormAssignedToId("");
    setFormDueDate("");
    setFormContactPhone("");
    setFormContactEmail("");
    setFormContactDetail("");
    setFormNotePoints([]);
    setFormNoteLinks([]);
    setNewPointText("");
    setNewLinkLabel("");
    setNewLinkUrl("");
    setError(null);
  };

  const openEditModal = (task: Task) => {
    const parsedNotes = normalizeTaskNotes(task.notes);
    setEditingTask(task);
    setSelectedTaskGroupId(task.taskGroupId ?? "");
    setFormBaseInstructionId(task.baseInstructionId ?? "");
    setFormBaseTagFilter("");
    setFormTitle(task.title);
    setFormDescription(task.description ?? "");
    setFormBusinessName(task.businessName ?? "");
    setFormBusinessTypeId(task.businessTypeId ?? "");
    setFormLanguageId(task.languageId ?? "");
    setFormRegionId(task.regionId ?? "");
    setFormPriority(task.priority);
    setFormAssignedToId(task.assignedToId ?? "");
    setFormDueDate(
      task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : "",
    );
    setFormContactPhone(task.contactPhone ?? "");
    setFormContactEmail(task.contactEmail ?? "");
    setFormContactDetail(task.contactDetail ?? "");
    setFormNotePoints(parsedNotes?.points ?? []);
    setFormNoteLinks(parsedNotes?.links ?? []);
    setNewPointText("");
    setNewLinkLabel("");
    setNewLinkUrl("");
    setError(null);
    setTaskModalOpen(true);
  };

  const openLogCallModal = (task: Task) => {
    setError(null);
    setLogCallAudioUrl(task.callAudioUrl ?? null);
    setLogCallTask(task);
  };

  const handleAddNotePoint = () => {
    const trimmed = newPointText.trim();
    if (!trimmed) return;
    setFormNotePoints((prev) => [...prev, trimmed]);
    setNewPointText("");
  };

  const handleAddNoteLink = () => {
    const safeUrl = sanitizeNoteUrl(newLinkUrl);
    if (!safeUrl) {
      setError("Please enter a valid http/https link URL");
      return;
    }
    setError(null);
    setFormNoteLinks((prev) => [
      ...prev,
      { label: newLinkLabel.trim() || safeUrl, url: safeUrl },
    ]);
    setNewLinkLabel("");
    setNewLinkUrl("");
  };

  const handleApplyTaskGroup = (tgId: string) => {
    setSelectedTaskGroupId(tgId);
    if (!tgId) return;
    const tg = taskGroups.find((g) => g.id === tgId);
    if (!tg) return;
    if (tg.businessName) setFormBusinessName(tg.businessName);
    if (tg.businessTypeId) setFormBusinessTypeId(tg.businessTypeId);
    if (tg.languageId) setFormLanguageId(tg.languageId);
    if (tg.regionId) setFormRegionId(tg.regionId);
    if (tg.priority) setFormPriority(tg.priority);
    if (tg.assignedToId) setFormAssignedToId(tg.assignedToId);
    if (tg.description) setFormDescription(tg.description);
  };

  const filtered = useMemo(() => {
    return tasks.filter((task) => {
      const matchStatus =
        statusFilter === "ALL" || task.status === statusFilter;
      const matchPriority =
        priorityFilter === "ALL" || task.priority === priorityFilter;
      const matchBType =
        bTypeFilter === "ALL" || task.businessTypeId === bTypeFilter;
      const matchLanguage =
        languageFilter === "ALL" || task.languageId === languageFilter;
      const matchRegion =
        regionFilter === "ALL" || task.regionId === regionFilter;
      const matchTaskGroup =
        taskGroupFilter === "ALL" || task.taskGroupId === taskGroupFilter;
      const matchInstructionTag =
        instructionTagFilter === "ALL" ||
        Boolean(
          task.baseInstruction?.tags?.some(
            (entry) => entry.tag.id === instructionTagFilter,
          ),
        );

      let matchResult = true;
      if (resultFilter === "PENDING") {
        matchResult = task.result === null;
      } else if (resultFilter !== "ALL") {
        matchResult = task.result === resultFilter;
      }

      const query = search.trim().toLowerCase();
      const parsedTaskNotes = normalizeTaskNotes(task.notes);
      const matchSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        (task.description && task.description.toLowerCase().includes(query)) ||
        (parsedTaskNotes &&
          (parsedTaskNotes.points.some((p) =>
            p.toLowerCase().includes(query),
          ) ||
            parsedTaskNotes.links.some(
              (l) =>
                l.label.toLowerCase().includes(query) ||
                l.url.toLowerCase().includes(query),
            ))) ||
        (task.baseInstruction &&
          (task.baseInstruction.name.toLowerCase().includes(query) ||
            task.baseInstruction.content.toLowerCase().includes(query) ||
            task.baseInstruction.tags.some((t) =>
              t.tag.name.toLowerCase().includes(query),
            ))) ||
        (task.businessName &&
          task.businessName.toLowerCase().includes(query)) ||
        (task.contactPhone &&
          task.contactPhone.toLowerCase().includes(query)) ||
        (task.contactEmail &&
          task.contactEmail.toLowerCase().includes(query)) ||
        (task.businessType &&
          task.businessType.name.toLowerCase().includes(query)) ||
        (task.language && task.language.name.toLowerCase().includes(query)) ||
        (task.region && task.region.name.toLowerCase().includes(query)) ||
        (task.taskGroup && task.taskGroup.name.toLowerCase().includes(query)) ||
        (task.assignedTo && task.assignedTo.name.toLowerCase().includes(query)) ||
        (task.creatorName && task.creatorName.toLowerCase().includes(query)) ||
        (task.createdBy && task.createdBy.name.toLowerCase().includes(query));

      return (
        matchStatus &&
        matchPriority &&
        matchBType &&
        matchLanguage &&
        matchRegion &&
        matchTaskGroup &&
        matchInstructionTag &&
        matchResult &&
        matchSearch
      );
    });
  }, [
    bTypeFilter,
    instructionTagFilter,
    languageFilter,
    priorityFilter,
    regionFilter,
    resultFilter,
    search,
    statusFilter,
    taskGroupFilter,
    tasks,
  ]);

  const filteredModalBaseInstructions = useMemo(() => {
    if (!formBaseTagFilter) return baseInstructions;
    return baseInstructions.filter((item) =>
      item.tags.some((t) => t.id === formBaseTagFilter),
    );
  }, [baseInstructions, formBaseTagFilter]);

  const selectedBaseInstruction = useMemo(() => {
    if (!formBaseInstructionId) return null;
    return (
      baseInstructions.find((item) => item.id === formBaseInstructionId) ??
      (editingTask?.baseInstruction?.id === formBaseInstructionId
        ? {
            id: editingTask.baseInstruction.id,
            name: editingTask.baseInstruction.name,
            content: editingTask.baseInstruction.content,
            tags: editingTask.baseInstruction.tags.map((t) => t.tag),
          }
        : null)
    );
  }, [baseInstructions, editingTask, formBaseInstructionId]);

  return (
    <div className="space-y-6">
      {/* Top Header & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-white">
            {canViewAll
              ? "Tasks & Operations"
              : canViewCreated
                ? "My Created Tasks"
                : "My Assigned Tasks"}
          </h2>
          <p className="mt-1.5 text-base text-slate-400">
            {canViewAll
              ? "Assign leads and client tasks, track call duration, and monitor outcomes."
              : canViewCreated
                ? "Create and manage your tasks, and assign them to callers."
                : "Execute your assigned tasks, record call details, and log outcomes."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canManageOptions ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setManageOptionsTab("btypes");
                  setManageOptionsOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700/80 transition"
              >
                <Tag className="h-4 w-4 text-indigo-400" />
                Business Types
              </button>

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setManageOptionsTab("languages");
                  setManageOptionsOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700/80 transition"
              >
                <Globe className="h-4 w-4 text-sky-400" />
                Languages
              </button>

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setManageOptionsTab("regions");
                  setManageOptionsOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-700/80 transition"
              >
                <MapPin className="h-4 w-4 text-amber-400" />
                Regions
              </button>

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setManageOptionsTab("taskgroups");
                  setManageOptionsOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-purple-500/30 bg-purple-500/10 px-3.5 py-2.5 text-sm font-medium text-purple-300 hover:bg-purple-500/20 transition"
              >
                <Layers className="h-4 w-4 text-purple-400" />
                Task Groups
              </button>
            </>
          ) : null}

          {canManageBaseInstructions ? (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setBaseInstructionsOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2.5 text-sm font-medium text-cyan-300 hover:bg-cyan-500/20 transition"
            >
              <BookOpen className="h-4 w-4 text-cyan-400" />
              Base Instructions
            </button>
          ) : null}

          {canCreateTask ? (
            <button
              type="button"
              onClick={() => {
                resetTaskForm();
                setTaskModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-400 transition"
            >
              <Plus className="h-4 w-4" />
              Create Task
            </button>
          ) : null}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid gap-3 rounded-2xl border border-slate-800/80 bg-[#131B2E]/80 p-4 backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
        {/* Search */}
        <div className="relative sm:col-span-2 lg:col-span-2 xl:col-span-2">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
            <Search className="h-4 w-4" />
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, business, instructions, creator, caller..."
            className="w-full rounded-xl border border-slate-700 bg-slate-800/90 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-400"
          />
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as typeof statusFilter)
          }
          className="rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400"
        >
          {statuses.map((status) => (
            <option key={status} value={status}>
              Status: {status.replaceAll("_", " ")}
            </option>
          ))}
        </select>

        {/* Priority Filter */}
        <select
          value={priorityFilter}
          onChange={(e) =>
            setPriorityFilter(e.target.value as typeof priorityFilter)
          }
          className="rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400"
        >
          {priorities.map((priority) => (
            <option key={priority} value={priority}>
              Priority: {priority}
            </option>
          ))}
        </select>

        {/* Business Type Filter */}
        <select
          value={bTypeFilter}
          onChange={(e) => setBTypeFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400"
        >
          <option value="ALL">All Business Types</option>
          {businessTypes.map((bt) => (
            <option key={bt.id} value={bt.id}>
              {bt.name}
            </option>
          ))}
        </select>

        {/* Language Filter */}
        <select
          value={languageFilter}
          onChange={(e) => setLanguageFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400"
        >
          <option value="ALL">All Languages</option>
          {languages.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>

        {/* Region Filter */}
        <select
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400"
        >
          <option value="ALL">All Regions</option>
          {regions.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>

        {/* Task Group Filter */}
        <select
          value={taskGroupFilter}
          onChange={(e) => setTaskGroupFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400"
        >
          <option value="ALL">All Task Groups</option>
          {taskGroups.map((tg) => (
            <option key={tg.id} value={tg.id}>
              {tg.name}
            </option>
          ))}
        </select>

        {/* Call Result Filter */}
        <select
          value={resultFilter}
          onChange={(e) =>
            setResultFilter(e.target.value as typeof resultFilter)
          }
          className="rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400"
        >
          <option value="ALL">All Results</option>
          <option value="PENDING">Result: Pending</option>
          <option value="PASS">Result: PASS</option>
          <option value="FAIL">Result: FAIL</option>
        </select>

        {/* Instruction Tag Filter */}
        <select
          value={instructionTagFilter}
          onChange={(e) => setInstructionTagFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
        >
          <option value="ALL">All Instruction Tags</option>
          {instructionTags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              Tag: {tag.name}
            </option>
          ))}
        </select>
      </div>

      {/* Main Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#131B2E]/90 shadow-xl backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="min-w-[1520px] w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-900/60 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="min-w-[320px] px-5 py-4">Task & Business</th>
                <th className="min-w-[220px] px-5 py-4">Contact Details</th>
                <th className="min-w-[150px] px-5 py-4">Creator</th>
                <th className="min-w-[210px] px-5 py-4">Assignee</th>
                <th className="min-w-[140px] px-5 py-4">Created Date</th>
                <th className="min-w-[150px] px-5 py-4">Priority & Due</th>
                <th className="min-w-[230px] px-5 py-4">Call Audio & Result</th>
                <th className="min-w-[160px] px-5 py-4">Status</th>
                <th className="min-w-[230px] px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {isLoading ? (
                <tr>
                  <td
                    className="px-5 py-10 text-center text-base text-slate-400"
                    colSpan={9}
                  >
                    Loading tasks…
                  </td>
                </tr>
              ) : null}

              {filtered.map((task) => {
                const isCreator = task.createdById === user.id;
                const isAssignee = task.assignedToId === user.id;
                const canEditThisTask = canEditAny || (canEditOwn && isCreator);
                const canDeleteThisTask =
                  canDeleteAny || (canDeleteOwn && isCreator);
                const canAssignThisTask =
                  canAssign && (canEditAny || isCreator);
                const canLogCall =
                  (canEditCallAudio || canEditResult) &&
                  (canEditAny || isAssignee);
                const canChangeStatus =
                  canEditStatus && (canEditAny || isAssignee);
                const displayCreator =
                  task.creatorName || task.createdBy?.name || "—";
                const taskNotes = normalizeTaskNotes(task.notes);

                return (
                  <tr
                    key={task.id}
                    onClick={() => setSelectedTask(task)}
                    className="cursor-pointer hover:bg-slate-800/40 transition"
                  >
                    {/* Task & Business */}
                    <td className="px-5 py-4 align-top">
                      <p className="text-base font-semibold text-white hover:text-indigo-300 transition">
                        {task.title}
                      </p>
                      {task.businessName ||
                      task.businessType ||
                      task.language ||
                      task.region ||
                      task.taskGroup ? (
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-indigo-300">
                          {task.taskGroup ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-purple-500/10 px-2 py-0.5 text-xs font-medium text-purple-300 border border-purple-500/20">
                              <Layers className="h-3.5 w-3.5" />
                              {task.taskGroup.name}
                            </span>
                          ) : null}
                          {task.businessName ? (
                            <span className="flex items-center gap-1.5 text-sm text-slate-200">
                              <Building2 className="h-3.5 w-3.5 text-indigo-400" />
                              {task.businessName}
                            </span>
                          ) : null}
                          {task.businessType ? (
                            <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-xs font-medium text-indigo-300 border border-indigo-500/20">
                              {task.businessType.name}
                            </span>
                          ) : null}
                          {task.language ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/10 px-2 py-0.5 text-xs font-medium text-sky-300 border border-sky-500/20">
                              <Globe className="h-3.5 w-3.5" />
                              {task.language.name}
                            </span>
                          ) : null}
                          {task.region ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-300 border border-amber-500/20">
                              <MapPin className="h-3.5 w-3.5" />
                              {task.region.name}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                      {task.baseInstruction ? (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-xs font-medium text-cyan-300">
                            <BookOpen className="h-3.5 w-3.5" />
                            Base: {task.baseInstruction.name}
                          </span>
                          {task.baseInstruction.tags.map((entry) => (
                            <span
                              key={entry.tag.id}
                              className="inline-flex items-center gap-1 rounded-full border border-teal-500/20 bg-teal-500/10 px-2 py-0.5 text-xs text-teal-300"
                            >
                              <Tag className="h-3 w-3" />
                              {entry.tag.name}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      {task.description ? (
                        <p className="mt-2 max-w-sm text-sm text-slate-300 line-clamp-2">
                          {task.description}
                        </p>
                      ) : null}
                      {taskNotes ? (
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-amber-300">
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-medium">
                            <ListChecks className="h-3.5 w-3.5" />
                            {taskNotes.points.length}{" "}
                            {taskNotes.points.length === 1 ? "point" : "points"}
                            {" · "}
                            {taskNotes.links.length}{" "}
                            {taskNotes.links.length === 1 ? "link" : "links"}
                          </span>
                        </div>
                      ) : null}
                      {task.baseInstruction || task.description ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setInstructionsTask(task);
                          }}
                          className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 underline underline-offset-2"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          View Instructions
                        </button>
                      ) : null}
                    </td>

                    {/* Contact Details */}
                    <td className="px-5 py-4 align-top text-sm text-slate-300 space-y-1.5">
                      {task.contactPhone ? (
                        <a
                          href={`tel:${task.contactPhone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-2 text-slate-200 hover:text-indigo-400 transition"
                        >
                          <Phone className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                          <span>{task.contactPhone}</span>
                        </a>
                      ) : null}
                      {task.contactEmail ? (
                        <a
                          href={`mailto:${task.contactEmail}`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-2 text-slate-200 hover:text-indigo-400 transition break-all"
                        >
                          <Mail className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                          <span>{task.contactEmail}</span>
                        </a>
                      ) : null}
                      {task.contactDetail ? (
                        <p className="text-xs text-slate-400 italic max-w-[210px] truncate">
                          {task.contactDetail}
                        </p>
                      ) : null}
                      {!task.contactPhone &&
                      !task.contactEmail &&
                      !task.contactDetail ? (
                        <span className="text-slate-500">—</span>
                      ) : null}
                    </td>

                    {/* Creator */}
                    <td className="px-5 py-4 align-top">
                      <div className="flex items-center gap-2 text-sm text-slate-200">
                        <UserIcon className="h-4 w-4 shrink-0 text-indigo-400" />
                        <span className="font-medium">{displayCreator}</span>
                      </div>
                    </td>

                    {/* Assignee */}
                    <td className="px-5 py-4 align-top">
                      {task.assignedTo ? (
                        <div className="space-y-0.5">
                          <p className="font-medium text-white text-sm">
                            {task.assignedTo.name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {task.assignedTo.email}
                          </p>
                        </div>
                      ) : (
                        <Badge value="UNASSIGNED" />
                      )}
                      {canAssignThisTask ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setError(null);
                            setReassignTask(task);
                          }}
                          className="mt-1.5 block text-xs font-medium text-indigo-400 hover:text-indigo-300 underline underline-offset-2"
                        >
                          {task.assignedTo ? "Reassign" : "Assign now"}
                        </button>
                      ) : null}
                    </td>

                    {/* Created Date */}
                    <td className="px-5 py-4 align-top text-sm text-slate-300 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-slate-500" />
                        <span>
                          {new Date(task.createdAt).toLocaleDateString(
                            undefined,
                            {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            },
                          )}
                        </span>
                      </div>
                    </td>

                    {/* Priority & Due */}
                    <td className="px-5 py-4 align-top space-y-1.5">
                      <div>
                        <Badge value={task.priority} />
                      </div>
                      {task.dueDate ? (
                        <p className="flex items-center gap-1.5 text-xs text-slate-300">
                          <Clock className="h-3.5 w-3.5 text-slate-500" />
                          Due: {new Date(task.dueDate).toLocaleDateString()}
                        </p>
                      ) : null}
                    </td>

                    {/* Call Audio & Result */}
                    <td
                      className="px-5 py-4 align-top space-y-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div>
                        {task.result ? (
                          <Badge value={task.result} />
                        ) : (
                          <Badge value="PENDING" />
                        )}
                      </div>

                      {task.callAudioUrl ? (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-300">
                            <Mic className="h-3.5 w-3.5" />
                            Call Recording
                          </span>
                          <audio
                            controls
                            preload="none"
                            src={task.callAudioUrl}
                            className="h-8 w-48"
                          />
                        </div>
                      ) : null}
                    </td>

                    {/* Status */}
                    <td
                      className="px-5 py-4 align-top"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {canChangeStatus ? (
                        <select
                          value={task.status}
                          onChange={(e) =>
                            updateStatus.mutate({
                              id: task.id,
                              status: e.target.value as TaskStatus,
                            })
                          }
                          className="rounded-lg border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-sm text-white outline-none focus:border-indigo-400"
                        >
                          {allStatuses.map((st) => (
                            <option key={st} value={st}>
                              {st.replaceAll("_", " ")}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Badge value={task.status} />
                      )}
                    </td>

                    {/* Actions */}
                    <td
                      className="px-5 py-4 align-top text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center justify-end gap-2">
                        {canLogCall ? (
                          <button
                            type="button"
                            onClick={() => openLogCallModal(task)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500/20 px-3 py-1.5 text-xs font-medium text-indigo-300 hover:bg-indigo-500/30 transition border border-indigo-500/30"
                          >
                            <PhoneCall className="h-3.5 w-3.5" />
                            Update Call
                          </button>
                        ) : null}

                        {canEditThisTask ? (
                          <button
                            type="button"
                            onClick={() => openEditModal(task)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        ) : null}

                        {canDeleteThisTask ? (
                          <button
                            type="button"
                            onClick={() => deleteTask.mutate(task.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/10 transition"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!isLoading && filtered.length === 0 ? (
                <tr>
                  <td
                    className="px-5 py-12 text-center text-base text-slate-400"
                    colSpan={9}
                  >
                    No tasks match the selected criteria.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {/* 1. Modal: Create / Edit Task */}
      {taskModalOpen ? (
        <Modal
          title={
            editingTask ? `Edit Task: ${editingTask.title}` : "Create New Task"
          }
          size="xl"
          onClose={() => {
            resetTaskForm();
            setTaskModalOpen(false);
          }}
        >
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setError(null);

              const pendingPoints = [
                ...formNotePoints,
                ...(newPointText.trim() ? [newPointText.trim()] : []),
              ];
              const pendingLinks = [...formNoteLinks];
              if (newLinkUrl.trim()) {
                const safePendingUrl = sanitizeNoteUrl(newLinkUrl);
                if (!safePendingUrl) {
                  setError("Please enter a valid http/https link URL");
                  return;
                }
                pendingLinks.push({
                  label: newLinkLabel.trim() || safePendingUrl,
                  url: safePendingUrl,
                });
              }

              const builtNotes: TaskNotes | null =
                pendingPoints.length > 0 || pendingLinks.length > 0
                  ? { points: pendingPoints, links: pendingLinks }
                  : null;

              const payload = {
                title: formTitle.trim(),
                description: formDescription.trim() || null,
                businessName: formBusinessName.trim() || null,
                businessTypeId: formBusinessTypeId || null,
                languageId: formLanguageId || null,
                regionId: formRegionId || null,
                taskGroupId: selectedTaskGroupId || null,
                baseInstructionId: formBaseInstructionId || null,
                contactPhone: formContactPhone.trim() || null,
                contactEmail: formContactEmail.trim() || null,
                contactDetail: formContactDetail.trim() || null,
                notes: builtNotes,
                ...(canAssign
                  ? { assignedToId: formAssignedToId || null }
                  : {}),
                priority: formPriority,
                dueDate: formDueDate || null,
              };

              try {
                if (editingTask) {
                  await updateTask.mutateAsync({
                    id: editingTask.id,
                    ...payload,
                  });
                } else {
                  await createTask.mutateAsync(payload);
                }
                resetTaskForm();
                setTaskModalOpen(false);
              } catch (err) {
                setError(
                  err instanceof Error
                    ? err.message
                    : editingTask
                      ? "Unable to update task"
                      : "Unable to create task",
                );
              }
            }}
          >
            {/* Auto-filled Creator */}
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                Creator (Auto-filled)
              </label>
              <input
                type="text"
                readOnly
                disabled
                value={
                  editingTask
                    ? editingTask.creatorName ||
                      editingTask.createdBy?.name ||
                      "—"
                    : user.name || user.email || "Current User"
                }
                className={`${inputClass} opacity-70 cursor-not-allowed`}
              />
            </div>

            {/* Quick Fill from Task Group */}
            {taskGroups.length > 0 ? (
              <div className="rounded-xl border border-purple-500/30 bg-purple-500/10 p-3">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5" />
                    Quick Fill from Task Group
                  </label>
                  {selectedTaskGroupId ? (
                    <span className="text-[11px] text-purple-400 font-medium">
                      Preset applied
                    </span>
                  ) : null}
                </div>
                <select
                  value={selectedTaskGroupId}
                  onChange={(e) => handleApplyTaskGroup(e.target.value)}
                  className="w-full rounded-lg border border-purple-500/40 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-purple-400"
                >
                  <option value="">-- Choose a Task Group (Optional) --</option>
                  {taskGroups.map((tg) => (
                    <option key={tg.id} value={tg.id}>
                      {tg.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-purple-300/80">
                  Selecting a group auto-fills predefined values below to speed
                  up creation.
                </p>
              </div>
            ) : null}

            {/* Title */}
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                Task Title *
              </label>
              <input
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                required
                placeholder="e.g. Inbound Qualification Call"
                className={inputClass}
              />
            </div>

            {/* Business Info Grid */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Business Name
                </label>
                <input
                  value={formBusinessName}
                  onChange={(e) => setFormBusinessName(e.target.value)}
                  placeholder="e.g. Acme Corporation"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Business Type
                </label>
                <select
                  value={formBusinessTypeId}
                  onChange={(e) => setFormBusinessTypeId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">-- Select Business Type --</option>
                  {businessTypes.map((bt) => (
                    <option key={bt.id} value={bt.id}>
                      {bt.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Language & Region Grid */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Language
                </label>
                <select
                  value={formLanguageId}
                  onChange={(e) => setFormLanguageId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">-- Select Language (Optional) --</option>
                  {languages.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Region
                </label>
                <select
                  value={formRegionId}
                  onChange={(e) => setFormRegionId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">-- Select Region (Optional) --</option>
                  {regions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Contact Details Grid */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Contact Phone
                </label>
                <input
                  value={formContactPhone}
                  onChange={(e) => setFormContactPhone(e.target.value)}
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Contact Email
                </label>
                <input
                  value={formContactEmail}
                  onChange={(e) => setFormContactEmail(e.target.value)}
                  type="email"
                  placeholder="contact@business.com"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Contact Notes */}
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                Contact Address / Detail
              </label>
              <input
                value={formContactDetail}
                onChange={(e) => setFormContactDetail(e.target.value)}
                placeholder="Key contact person, address, or phone extensions"
                className={inputClass}
              />
            </div>

            {/* Assignment & Priority Grid */}
            <div className="grid gap-3 sm:grid-cols-2">
              {canAssign ? (
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                    Assign To Caller (Optional)
                  </label>
                  <select
                    value={formAssignedToId}
                    onChange={(e) => setFormAssignedToId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">-- Leave Unassigned --</option>
                    {editingTask?.assignedTo &&
                    !assignableCallers.some(
                      (c) => c.id === editingTask.assignedToId,
                    ) ? (
                      <option value={editingTask.assignedTo.id}>
                        {editingTask.assignedTo.name} (
                        {editingTask.assignedTo.email}) — Current
                      </option>
                    ) : null}
                    {assignableCallers.map((caller) => (
                      <option key={caller.id} value={caller.id}>
                        {caller.name} ({caller.email})
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Only employees with the Caller role can be assigned tasks.
                  </p>
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Priority
                </label>
                <select
                  value={formPriority}
                  onChange={(e) =>
                    setFormPriority(e.target.value as TaskPriority)
                  }
                  className={inputClass}
                >
                  {priorities
                    .filter((p) => p !== "ALL")
                    .map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            {/* Due Date & Description */}
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                Due Date
              </label>
              <input
                value={formDueDate}
                onChange={(e) => setFormDueDate(e.target.value)}
                type="date"
                className={inputClass}
              />
            </div>

            {/* Layer 1: Base Instruction (Admin-managed, read-only to creators) */}
            {canViewBaseInstructions ? (
              <div className="space-y-2.5 rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5" />
                    Layer 1: Base Instruction (Optional)
                  </label>
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400">
                    <Lock className="h-3 w-3 text-cyan-400" />
                    Read-only template
                  </span>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <select
                    value={formBaseTagFilter}
                    onChange={(e) => setFormBaseTagFilter(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-white outline-none focus:border-cyan-400"
                  >
                    <option value="">Filter by Tag: All Tags</option>
                    {instructionTags.map((tag) => (
                      <option key={tag.id} value={tag.id}>
                        Tag: {tag.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={formBaseInstructionId}
                    onChange={(e) => setFormBaseInstructionId(e.target.value)}
                    className="rounded-lg border border-cyan-500/40 bg-slate-900 px-2.5 py-2 text-xs text-white outline-none focus:border-cyan-400"
                  >
                    <option value="">-- No Base Instruction --</option>
                    {editingTask?.baseInstruction &&
                    !filteredModalBaseInstructions.some(
                      (item) => item.id === editingTask.baseInstructionId,
                    ) ? (
                      <option value={editingTask.baseInstruction.id}>
                        {editingTask.baseInstruction.name} (Current)
                      </option>
                    ) : null}
                    {filteredModalBaseInstructions.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedBaseInstruction ? (
                  <div className="rounded-lg border border-cyan-500/20 bg-slate-950/70 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">
                        {selectedBaseInstruction.name}
                      </span>
                      {selectedBaseInstruction.tags.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {selectedBaseInstruction.tags.map((tag) => (
                            <span
                              key={tag.id}
                              className="inline-flex items-center gap-0.5 rounded-full border border-teal-500/30 bg-teal-500/10 px-2 py-0.5 text-[10px] text-teal-300"
                            >
                              <Tag className="h-2.5 w-2.5" />
                              {tag.name}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <p className="max-h-36 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-slate-300">
                      {selectedBaseInstruction.content}
                    </p>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">
                    Choose an admin-created base instruction so you only need to
                    write task-specific additions below.
                  </p>
                )}
              </div>
            ) : null}

            {/* Layer 2: Task-Specific Instructions */}
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                {selectedBaseInstruction
                  ? "Layer 2: Task-Specific Instructions (Editable)"
                  : "Instructions / Description"}
              </label>
              <textarea
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                rows={3}
                placeholder={
                  selectedBaseInstruction
                    ? "Add only task-specific notes or overrides on top of the Base Instruction..."
                    : "Specific guidance for the assigned employee..."
                }
                className={inputClass}
              />
            </div>

            {/* Notes for Caller (Talking Points & Links) */}
            <div className="space-y-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <ListChecks className="h-4 w-4" />
                  Notes for Caller (Points & Reference Links)
                </label>
                <span className="text-xs text-slate-400">
                  Shown to the Caller while talking to the lead
                </span>
              </div>

              {/* Talking Points List */}
              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-300">
                  Talking Points ({formNotePoints.length})
                </p>

                {formNotePoints.length > 0 ? (
                  <ul className="space-y-2">
                    {formNotePoints.map((point, index) => (
                      <li key={`${index}-${point}`} className="flex gap-2">
                        <span className="mt-2 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-xs font-semibold text-amber-300">
                          {index + 1}
                        </span>
                        <input
                          type="text"
                          value={point}
                          onChange={(e) =>
                            setFormNotePoints((prev) =>
                              prev.map((p, idx) =>
                                idx === index ? e.target.value : p,
                              ),
                            )
                          }
                          className="w-full rounded-xl border border-slate-700/80 bg-slate-800/90 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setFormNotePoints((prev) =>
                              prev.filter((_, idx) => idx !== index),
                            )
                          }
                          className="shrink-0 rounded-xl border border-rose-500/30 px-2.5 text-rose-300 hover:bg-rose-500/10 transition"
                          title="Remove point"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPointText}
                    onChange={(e) => setNewPointText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddNotePoint();
                      }
                    }}
                    placeholder="Add a key point for the caller to mention..."
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={handleAddNotePoint}
                    disabled={!newPointText.trim()}
                    className="mt-1.5 shrink-0 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 disabled:opacity-50 transition"
                  >
                    + Add Point
                  </button>
                </div>
              </div>

              {/* Reference Links List */}
              <div className="space-y-2 border-t border-amber-500/20 pt-3">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-300">
                  Reference Links ({formNoteLinks.length})
                </p>

                {formNoteLinks.length > 0 ? (
                  <div className="space-y-2">
                    {formNoteLinks.map((link, index) => (
                      <div
                        key={`${index}-${link.url}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-sm"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-white truncate">
                            {link.label}
                          </p>
                          <p className="text-xs text-indigo-300 truncate">
                            {link.url}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setFormNoteLinks((prev) =>
                              prev.filter((_, idx) => idx !== index),
                            )
                          }
                          className="shrink-0 rounded-lg p-1.5 text-rose-300 hover:bg-rose-500/10 transition"
                          title="Remove link"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                  <input
                    type="text"
                    value={newLinkLabel}
                    onChange={(e) => setNewLinkLabel(e.target.value)}
                    placeholder="Link label (e.g. Pricing Deck)"
                    className={inputClass}
                  />
                  <input
                    type="text"
                    value={newLinkUrl}
                    onChange={(e) => setNewLinkUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddNoteLink();
                      }
                    }}
                    placeholder="https://example.com/deck"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={handleAddNoteLink}
                    disabled={!newLinkUrl.trim()}
                    className="mt-1.5 shrink-0 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-2 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20 disabled:opacity-50 transition"
                  >
                    + Add Link
                  </button>
                </div>
              </div>
            </div>

            {/* Call audio, result & status notice */}
            <div className="rounded-xl border border-slate-700/60 bg-slate-900/60 p-3 text-xs text-slate-400">
              <span className="font-semibold text-slate-300">
                Call Audio, Result & Status:
              </span>{" "}
              Managed exclusively by the assigned Caller (or Admin). Task
              Creators cannot upload call audio or modify Result or Status.
            </div>

            {error ? (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={createTask.isPending || updateTask.isPending}
              className="w-full rounded-xl bg-indigo-500 py-2.5 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-60 transition"
            >
              {editingTask
                ? updateTask.isPending
                  ? "Saving changes…"
                  : "Save Task Changes"
                : createTask.isPending
                  ? "Creating task…"
                  : "Create Task"}
            </button>
          </form>
        </Modal>
      ) : null}

      {/* 2. Modal: Manage Options (Superuser: Business Types, Languages, Regions) */}
      {manageOptionsOpen ? (
        <Modal
          title="Manage Options"
          size="xl"
          onClose={() => setManageOptionsOpen(false)}
        >
          <div className="space-y-4">
            {/* Tabs */}
            <div className="flex border-b border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setManageOptionsTab("btypes");
                }}
                className={`flex items-center gap-1.5 border-b-2 px-3.5 py-2 text-xs font-semibold transition ${
                  manageOptionsTab === "btypes"
                    ? "border-indigo-500 text-indigo-400"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <Tag className="h-3.5 w-3.5" />
                Business Types ({businessTypes.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setManageOptionsTab("languages");
                }}
                className={`flex items-center gap-1.5 border-b-2 px-3.5 py-2 text-xs font-semibold transition ${
                  manageOptionsTab === "languages"
                    ? "border-sky-500 text-sky-400"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                Languages ({languages.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setManageOptionsTab("regions");
                }}
                className={`flex items-center gap-1.5 border-b-2 px-3.5 py-2 text-xs font-semibold transition ${
                  manageOptionsTab === "regions"
                    ? "border-amber-500 text-amber-400"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                Regions ({regions.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setManageOptionsTab("roles");
                }}
                className={`flex items-center gap-1.5 border-b-2 px-3.5 py-2 text-xs font-semibold transition ${
                  manageOptionsTab === "roles"
                    ? "border-emerald-500 text-emerald-400"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Roles ({roles.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setManageOptionsTab("taskgroups");
                }}
                className={`flex items-center gap-1.5 border-b-2 px-3.5 py-2 text-xs font-semibold transition ${
                  manageOptionsTab === "taskgroups"
                    ? "border-purple-500 text-purple-400"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Task Groups ({taskGroups.length})
              </button>
            </div>

            {error ? (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </div>
            ) : null}

            {/* TAB 1: Business Types */}
            {manageOptionsTab === "btypes" ? (
              <div className="space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setError(null);
                    if (!newBTypeName.trim()) return;

                    try {
                      await createBusinessType.mutateAsync({
                        name: newBTypeName.trim(),
                      });
                      setNewBTypeName("");
                    } catch (err) {
                      setError(
                        err instanceof Error
                          ? err.message
                          : "Failed to create business type",
                      );
                    }
                  }}
                  className="space-y-2"
                >
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                    Add New Business Type
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newBTypeName}
                      onChange={(e) => setNewBTypeName(e.target.value)}
                      placeholder="e.g. Healthcare, Fintech, Real Estate"
                      className={inputClass}
                      required
                    />
                    <button
                      type="submit"
                      disabled={createBusinessType.isPending}
                      className="shrink-0 self-end rounded-xl bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-60 transition"
                    >
                      {createBusinessType.isPending ? "Adding…" : "Add"}
                    </button>
                  </div>
                </form>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-2">
                    Available Business Types ({businessTypes.length})
                  </p>
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-900/60">
                    {businessTypes.map((bt) => (
                      <div
                        key={bt.id}
                        className="flex items-center justify-between px-3.5 py-2.5 text-sm"
                      >
                        <div>
                          <span className="font-medium text-white">
                            {bt.name}
                          </span>
                          {bt._count?.tasks ? (
                            <span className="ml-2 text-xs text-slate-400">
                              ({bt._count.tasks}{" "}
                              {bt._count.tasks === 1 ? "task" : "tasks"})
                            </span>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteBusinessType.mutateAsync(bt.id);
                            } catch (err) {
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : "Failed to delete business type",
                              );
                            }
                          }}
                          className="rounded-lg p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {businessTypes.length === 0 ? (
                      <p className="p-4 text-center text-xs text-slate-500">
                        No business types created yet. Add one above.
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            {/* TAB 2: Languages */}
            {manageOptionsTab === "languages" ? (
              <div className="space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setError(null);
                    if (!newLangName.trim()) return;

                    try {
                      await createLanguage.mutateAsync({
                        name: newLangName.trim(),
                      });
                      setNewLangName("");
                    } catch (err) {
                      setError(
                        err instanceof Error
                          ? err.message
                          : "Failed to create language",
                      );
                    }
                  }}
                  className="space-y-2"
                >
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                    Add New Language
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newLangName}
                      onChange={(e) => setNewLangName(e.target.value)}
                      placeholder="e.g. English, Spanish, German, Hindi"
                      className={inputClass}
                      required
                    />
                    <button
                      type="submit"
                      disabled={createLanguage.isPending}
                      className="shrink-0 self-end rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60 transition"
                    >
                      {createLanguage.isPending ? "Adding…" : "Add"}
                    </button>
                  </div>
                </form>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-2">
                    Available Languages ({languages.length})
                  </p>
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-900/60">
                    {languages.map((lang) => (
                      <div
                        key={lang.id}
                        className="flex items-center justify-between px-3.5 py-2.5 text-sm"
                      >
                        <div>
                          <span className="font-medium text-white">
                            {lang.name}
                          </span>
                          <span className="ml-2 text-xs text-slate-400">
                            ({lang._count?.tasks ?? 0} tasks,{" "}
                            {lang._count?.employees ?? 0} employees)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteLanguage.mutateAsync(lang.id);
                            } catch (err) {
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : "Failed to delete language",
                              );
                            }
                          }}
                          className="rounded-lg p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {languages.length === 0 ? (
                      <p className="p-4 text-center text-xs text-slate-500">
                        No languages created yet. Add one above.
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            {/* TAB 3: Regions */}
            {manageOptionsTab === "regions" ? (
              <div className="space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setError(null);
                    if (!newRegName.trim()) return;

                    try {
                      await createRegion.mutateAsync({
                        name: newRegName.trim(),
                      });
                      setNewRegName("");
                    } catch (err) {
                      setError(
                        err instanceof Error
                          ? err.message
                          : "Failed to create region",
                      );
                    }
                  }}
                  className="space-y-2"
                >
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                    Add New Region
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newRegName}
                      onChange={(e) => setNewRegName(e.target.value)}
                      placeholder="e.g. North America, Europe, Asia Pacific"
                      className={inputClass}
                      required
                    />
                    <button
                      type="submit"
                      disabled={createRegion.isPending}
                      className="shrink-0 self-end rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-400 disabled:opacity-60 transition"
                    >
                      {createRegion.isPending ? "Adding…" : "Add"}
                    </button>
                  </div>
                </form>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-2">
                    Available Regions ({regions.length})
                  </p>
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-900/60">
                    {regions.map((reg) => (
                      <div
                        key={reg.id}
                        className="flex items-center justify-between px-3.5 py-2.5 text-sm"
                      >
                        <div>
                          <span className="font-medium text-white">
                            {reg.name}
                          </span>
                          <span className="ml-2 text-xs text-slate-400">
                            ({reg._count?.tasks ?? 0} tasks,{" "}
                            {reg._count?.employees ?? 0} employees)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteRegion.mutateAsync(reg.id);
                            } catch (err) {
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : "Failed to delete region",
                              );
                            }
                          }}
                          className="rounded-lg p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {regions.length === 0 ? (
                      <p className="p-4 text-center text-xs text-slate-500">
                        No regions created yet. Add one above.
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            {/* TAB 4: Roles */}
            {manageOptionsTab === "roles" ? (
              <div className="space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setError(null);
                    if (!newRoleName.trim()) return;

                    try {
                      await createRole.mutateAsync({
                        name: newRoleName.trim(),
                      });
                      setNewRoleName("");
                    } catch (err) {
                      setError(
                        err instanceof Error
                          ? err.message
                          : "Failed to create role",
                      );
                    }
                  }}
                  className="space-y-2"
                >
                  <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                    Add New Role
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newRoleName}
                      onChange={(e) => setNewRoleName(e.target.value)}
                      placeholder="e.g. Sales Representative, Technical Support"
                      className={inputClass}
                      required
                    />
                    <button
                      type="submit"
                      disabled={createRole.isPending}
                      className="shrink-0 self-end rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400 disabled:opacity-60 transition"
                    >
                      {createRole.isPending ? "Adding…" : "Add"}
                    </button>
                  </div>
                </form>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-2">
                    Available Roles ({roles.length})
                  </p>
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-900/60">
                    {roles.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between p-3 text-sm hover:bg-slate-800/40 transition"
                      >
                        <div>
                          <span className="font-medium text-white">
                            {r.name}
                          </span>
                          <span className="ml-2 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300 border border-emerald-500/20">
                            {r._count?.employees ?? 0} employees
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteRole.mutateAsync(r.id);
                            } catch (err) {
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : "Failed to delete role",
                              );
                            }
                          }}
                          className="rounded-lg p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {roles.length === 0 ? (
                      <p className="p-4 text-center text-xs text-slate-500">
                        No roles created yet. Add one above.
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            {/* TAB 5: Task Groups */}
            {manageOptionsTab === "taskgroups" ? (
              <div className="space-y-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setError(null);
                    if (!newTgName.trim()) return;

                    try {
                      await createTaskGroup.mutateAsync({
                        name: newTgName.trim(),
                        businessName: newTgBusinessName.trim() || null,
                        businessTypeId: newTgBusinessTypeId || null,
                        languageId: newTgLanguageId || null,
                        regionId: newTgRegionId || null,
                        priority: newTgPriority,
                        assignedToId: newTgAssignedToId || null,
                        description: newTgDescription.trim() || null,
                      });
                      setNewTgName("");
                      setNewTgBusinessName("");
                      setNewTgBusinessTypeId("");
                      setNewTgLanguageId("");
                      setNewTgRegionId("");
                      setNewTgPriority("MEDIUM");
                      setNewTgAssignedToId("");
                      setNewTgDescription("");
                    } catch (err) {
                      setError(
                        err instanceof Error
                          ? err.message
                          : "Failed to create task group",
                      );
                    }
                  }}
                  className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3.5"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">
                    Configure New Task Group (Preset)
                  </p>

                  <div>
                    <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-300">
                      Group Name *
                    </label>
                    <input
                      type="text"
                      value={newTgName}
                      onChange={(e) => setNewTgName(e.target.value)}
                      placeholder="e.g. US Tech Inbound Leads, UK Real Estate"
                      className={inputClass}
                      required
                    />
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-300">
                        Default Business Name
                      </label>
                      <input
                        type="text"
                        value={newTgBusinessName}
                        onChange={(e) => setNewTgBusinessName(e.target.value)}
                        placeholder="Optional preset business name"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-300">
                        Default Business Type
                      </label>
                      <select
                        value={newTgBusinessTypeId}
                        onChange={(e) => setNewTgBusinessTypeId(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">-- None --</option>
                        {businessTypes.map((bt) => (
                          <option key={bt.id} value={bt.id}>
                            {bt.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-300">
                        Default Language
                      </label>
                      <select
                        value={newTgLanguageId}
                        onChange={(e) => setNewTgLanguageId(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">-- None --</option>
                        {languages.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-300">
                        Default Region
                      </label>
                      <select
                        value={newTgRegionId}
                        onChange={(e) => setNewTgRegionId(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">-- None --</option>
                        {regions.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-300">
                        Default Priority
                      </label>
                      <select
                        value={newTgPriority}
                        onChange={(e) =>
                          setNewTgPriority(e.target.value as TaskPriority)
                        }
                        className={inputClass}
                      >
                        {priorities
                          .filter((p) => p !== "ALL")
                          .map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-300">
                        Default Assignee
                      </label>
                      <select
                        value={newTgAssignedToId}
                        onChange={(e) => setNewTgAssignedToId(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">-- None --</option>
                        {assignableCallers.map((caller) => (
                          <option key={caller.id} value={caller.id}>
                            {caller.name} ({caller.email})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-300">
                      Default Instructions / Description
                    </label>
                    <textarea
                      value={newTgDescription}
                      onChange={(e) => setNewTgDescription(e.target.value)}
                      rows={2}
                      placeholder="Template instructions to automatically pre-fill for tasks in this group..."
                      className={inputClass}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={createTaskGroup.isPending}
                    className="w-full rounded-xl bg-purple-600 py-2 text-xs font-semibold text-white hover:bg-purple-500 disabled:opacity-60 transition"
                  >
                    {createTaskGroup.isPending
                      ? "Creating task group…"
                      : "Create Task Group"}
                  </button>
                </form>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400 mb-2">
                    Configured Task Groups ({taskGroups.length})
                  </p>
                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-900/60">
                    {taskGroups.map((tg) => (
                      <div
                        key={tg.id}
                        className="flex items-start justify-between p-3 text-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white text-sm">
                              {tg.name}
                            </span>
                            <span className="rounded bg-purple-500/10 px-1.5 py-0.5 text-[10px] font-medium text-purple-300 border border-purple-500/20">
                              {tg._count?.tasks ?? 0} tasks
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                            {tg.businessType ? (
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">
                                Type: {tg.businessType.name}
                              </span>
                            ) : null}
                            {tg.language ? (
                              <span className="rounded bg-sky-500/10 px-1.5 py-0.5 text-sky-300">
                                🌐 {tg.language.name}
                              </span>
                            ) : null}
                            {tg.region ? (
                              <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-amber-300">
                                📍 {tg.region.name}
                              </span>
                            ) : null}
                            {tg.priority ? (
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-indigo-300">
                                {tg.priority}
                              </span>
                            ) : null}
                            {tg.assignedTo ? (
                              <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-emerald-300">
                                👤 {tg.assignedTo.name}
                              </span>
                            ) : null}
                          </div>
                          {tg.description ? (
                            <p className="text-[11px] text-slate-400 italic line-clamp-1">
                              &ldquo;{tg.description}&rdquo;
                            </p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteTaskGroup.mutateAsync(tg.id);
                            } catch (err) {
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : "Failed to delete task group",
                              );
                            }
                          }}
                          className="rounded-lg p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition ml-2"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                    {taskGroups.length === 0 ? (
                      <p className="p-4 text-center text-xs text-slate-500">
                        No task groups configured yet. Add your first preset
                        above.
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </Modal>
      ) : null}

      {/* 3. Modal: Update Call Audio, Result & Status (Caller / Admin) */}
      {logCallTask &&
      (canEditCallAudio || canEditResult) &&
      (canEditAny || logCallTask.assignedToId === user.id) ? (
        <Modal
          title={`Update Call: ${logCallTask.title}`}
          size="xl"
          onClose={() => setLogCallTask(null)}
        >
          <form
            className="space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              setError(null);

              try {
                await updateTask.mutateAsync({
                  id: logCallTask.id,
                  ...(canEditCallAudio
                    ? { callAudioUrl: logCallAudioUrl }
                    : {}),
                  ...(canEditResult
                    ? { result: (form.get("result") as TaskResult) || null }
                    : {}),
                  ...(canEditStatus
                    ? {
                        status:
                          (form.get("status") as TaskStatus) ||
                          logCallTask.status,
                      }
                    : {}),
                });
                setLogCallTask(null);
              } catch (err) {
                setError(
                  err instanceof Error
                    ? err.message
                    : "Failed to update call outcome",
                );
              }
            }}
          >
            {/* Task summary, Notes & 2-layer instructions */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-300 space-y-3">
              <div className="space-y-1">
                <p className="text-base font-semibold text-white">
                  {logCallTask.businessName || logCallTask.title}
                </p>
                {logCallTask.contactPhone ? (
                  <p>Phone: {logCallTask.contactPhone}</p>
                ) : null}
                {logCallTask.contactEmail ? (
                  <p>Email: {logCallTask.contactEmail}</p>
                ) : null}
              </div>

              {(() => {
                const callerNotes = normalizeTaskNotes(logCallTask.notes);
                if (!callerNotes) return null;
                return (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 space-y-2.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <ListChecks className="h-4 w-4" />
                      Notes to Keep in Mind
                    </p>
                    {callerNotes.points.length > 0 ? (
                      <ul className="space-y-1.5 text-sm text-slate-200">
                        {callerNotes.points.map((point, idx) => (
                          <li
                            key={`${idx}-${point}`}
                            className="flex items-start gap-2"
                          >
                            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-xs font-semibold text-amber-300">
                              {idx + 1}
                            </span>
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {callerNotes.links.length > 0 ? (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {callerNotes.links.map((link, idx) => (
                          <a
                            key={`${idx}-${link.url}`}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20 transition"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            {link.label}
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })()}

              {logCallTask.baseInstruction ? (
                <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5" />
                    Base Instruction: {logCallTask.baseInstruction.name}
                  </p>
                  <p className="max-h-32 overflow-y-auto whitespace-pre-wrap text-sm text-slate-300">
                    {logCallTask.baseInstruction.content}
                  </p>
                </div>
              ) : null}

              {logCallTask.description ? (
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Task-Specific Instructions
                  </p>
                  <p className="max-h-32 overflow-y-auto whitespace-pre-wrap text-sm text-slate-200">
                    {logCallTask.description}
                  </p>
                </div>
              ) : null}
            </div>

            {/* Call Audio Recording Upload (Caller / Admin only) */}
            {canEditCallAudio ? (
              <div className="space-y-3 rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                    <Mic className="h-4 w-4" />
                    Call Audio Recording (Optional)
                  </label>
                  <span className="text-xs text-slate-400">
                    MP3, WAV, M4A, OGG, WEBM · max 25 MB
                  </span>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-4 py-2.5 text-sm font-medium text-indigo-200 hover:bg-indigo-500/25 transition">
                  <Upload className="h-4 w-4" />
                  <span>
                    {uploadTaskAudio.isPending
                      ? "Uploading audio…"
                      : logCallAudioUrl
                        ? "Replace Audio Recording"
                        : "Upload Audio Recording"}
                  </span>
                  <input
                    type="file"
                    accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm,.aac,.flac,.opus"
                    className="hidden"
                    disabled={uploadTaskAudio.isPending}
                    onChange={async (event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (!file) return;
                      setError(null);
                      try {
                        const result = await uploadTaskAudio.mutateAsync(file);
                        setLogCallAudioUrl(result.url);
                      } catch (err) {
                        setError(
                          err instanceof Error
                            ? err.message
                            : "Audio upload failed",
                        );
                      }
                    }}
                  />
                </label>

                {logCallAudioUrl ? (
                  <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-emerald-300">
                        Audio attached
                      </span>
                      <button
                        type="button"
                        onClick={() => setLogCallAudioUrl(null)}
                        className="text-xs text-rose-300 hover:text-rose-200 underline"
                      >
                        Remove audio
                      </button>
                    </div>
                    <audio
                      controls
                      preload="metadata"
                      src={logCallAudioUrl}
                      className="w-full"
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Result (PASS / FAIL) */}
            {canEditResult ? (
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-slate-300 mb-1.5">
                  Call Outcome (Result) *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-sm font-medium text-emerald-300 cursor-pointer hover:bg-emerald-500/20 transition">
                    <input
                      type="radio"
                      name="result"
                      value="PASS"
                      defaultChecked={logCallTask.result === "PASS"}
                      required
                      className="accent-emerald-500"
                    />
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span>PASS</span>
                  </label>

                  <label className="flex items-center gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm font-medium text-rose-300 cursor-pointer hover:bg-rose-500/20 transition">
                    <input
                      type="radio"
                      name="result"
                      value="FAIL"
                      defaultChecked={logCallTask.result === "FAIL"}
                      required
                      className="accent-rose-500"
                    />
                    <XCircle className="h-4 w-4 text-rose-400" />
                    <span>FAIL</span>
                  </label>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-400 flex items-center justify-between">
                <span>Current Result (Caller/Admin only)</span>
                <Badge value={logCallTask.result ?? "PENDING"} />
              </div>
            )}

            {/* Task Status */}
            {canEditStatus ? (
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                  Update Task Status
                </label>
                <select
                  name="status"
                  defaultValue={
                    logCallTask.status === "TODO"
                      ? "IN_PROGRESS"
                      : logCallTask.status
                  }
                  className={inputClass}
                >
                  {allStatuses.map((st) => (
                    <option key={st} value={st}>
                      {st.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-400 flex items-center justify-between">
                <span>Current Status (Caller/Admin only)</span>
                <Badge value={logCallTask.status} />
              </div>
            )}

            {error ? (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={updateTask.isPending || uploadTaskAudio.isPending}
              className="w-full rounded-xl bg-indigo-500 py-2.5 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-60 transition"
            >
              {updateTask.isPending ? "Saving…" : "Save Call Outcome"}
            </button>
          </form>
        </Modal>
      ) : null}

      {/* 4. Modal: Assign / Reassign Caller */}
      {reassignTask &&
      canAssign &&
      (canEditAny || reassignTask.createdById === user.id) ? (
        <Modal
          title={`Assign Task: ${reassignTask.title}`}
          onClose={() => setReassignTask(null)}
        >
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              setError(null);

              try {
                await updateTask.mutateAsync({
                  id: reassignTask.id,
                  assignedToId: String(form.get("assignedToId") ?? "") || null,
                });
                setReassignTask(null);
              } catch (err) {
                setError(
                  err instanceof Error
                    ? err.message
                    : "Failed to reassign task",
                );
              }
            }}
          >
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-slate-300">
                Select Caller
              </label>
              <select
                name="assignedToId"
                defaultValue={reassignTask.assignedToId ?? ""}
                className={inputClass}
              >
                <option value="">-- Unassigned --</option>
                {assignableCallers.map((caller) => (
                  <option key={caller.id} value={caller.id}>
                    {caller.name} ({caller.email})
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-slate-400">
                {reassignTask.assignedTo
                  ? `Currently assigned to ${reassignTask.assignedTo.name}.`
                  : "Currently unassigned."}{" "}
                Only active Callers appear here.
              </p>
            </div>

            {error ? (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={updateTask.isPending}
              className="w-full rounded-xl bg-indigo-500 py-2.5 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-60 transition"
            >
              {updateTask.isPending
                ? "Updating assignment…"
                : "Save Assignment"}
            </button>
          </form>
        </Modal>
      ) : null}

      {/* 5. Modal: Manage Base Instructions & Tags (Admin) */}
      {baseInstructionsOpen && canManageBaseInstructions ? (
        <BaseInstructionsModal onClose={() => setBaseInstructionsOpen(false)} />
      ) : null}

      {/* 7. Modal: View 2-Layer Task Instructions */}
      {instructionsTask ? (
        <Modal
          title={`Instructions: ${instructionsTask.title}`}
          onClose={() => setInstructionsTask(null)}
        >
          <div className="space-y-4">
            {/* Layer 1: Base Instruction */}
            <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" />
                  Layer 1: Base Instruction
                </span>
                {instructionsTask.baseInstruction ? (
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                    <Lock className="h-3 w-3 text-cyan-400" />
                    Admin Managed
                  </span>
                ) : null}
              </div>

              {instructionsTask.baseInstruction ? (
                <>
                  <p className="text-sm font-semibold text-white">
                    {instructionsTask.baseInstruction.name}
                  </p>
                  {instructionsTask.baseInstruction.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {instructionsTask.baseInstruction.tags.map((entry) => (
                        <span
                          key={entry.tag.id}
                          className="inline-flex items-center gap-1 rounded-full border border-teal-500/30 bg-teal-500/10 px-2 py-0.5 text-[10px] text-teal-300"
                        >
                          <Tag className="h-2.5 w-2.5" />
                          {entry.tag.name}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                    {instructionsTask.baseInstruction.content}
                  </p>
                </>
              ) : (
                <p className="text-xs text-slate-400">
                  No base instruction attached to this task.
                </p>
              )}
            </div>

            {/* Layer 2: Task-Specific Instructions */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Layer 2: Task-Specific Instructions
              </span>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                {instructionsTask.description ||
                  "No additional task-specific instructions provided."}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setInstructionsTask(null)}
              className="w-full rounded-xl bg-slate-800 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700 transition"
            >
              Close
            </button>
          </div>
        </Modal>
      ) : null}

      {/* 8. Modal: Full Task Details (click any task row) */}
      {selectedTask ? (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          canEdit={
            canEditAny || (canEditOwn && selectedTask.createdById === user.id)
          }
          canAssign={
            canAssign && (canEditAny || selectedTask.createdById === user.id)
          }
          canLogCall={
            (canEditCallAudio || canEditResult) &&
            (canEditAny || selectedTask.assignedToId === user.id)
          }
          onEdit={() => {
            const target = selectedTask;
            setSelectedTask(null);
            openEditModal(target);
          }}
          onAssign={() => {
            const target = selectedTask;
            setSelectedTask(null);
            setError(null);
            setReassignTask(target);
          }}
          onLogCall={() => {
            const target = selectedTask;
            setSelectedTask(null);
            openLogCallModal(target);
          }}
        />
      ) : null}
    </div>
  );
}
