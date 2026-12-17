"use client";

import { useMemo } from "react";
import { Briefcase, CheckCircle2, Users, UsersRound } from "lucide-react";
import { useAdminUser } from "@/components/admin/admin-user-context";
import { hasAnyPermission, hasPermission } from "@/lib/rbac/permissions";
import { PERMISSIONS } from "@/lib/rbac/roles.config";
import { useStats } from "@/lib/hooks/use-stats";
import { useTasks } from "@/lib/hooks/use-tasks";
import { useLeads } from "@/lib/hooks/use-leads";
import { Badge } from "@/components/admin/badge";

export function OverviewView() {
  const user = useAdminUser();
  const canViewAllStats = hasPermission(user, PERMISSIONS.STATS_VIEW_ALL);
  const canViewLeads = hasAnyPermission(user, [
    PERMISSIONS.LEADS_VIEW_ALL,
    PERMISSIONS.LEADS_VIEW_ASSIGNED,
  ]);
  const canViewAllTasks = hasPermission(user, PERMISSIONS.TASKS_VIEW_ALL);
  const canViewCreatedTasks = hasPermission(
    user,
    PERMISSIONS.TASKS_VIEW_CREATED,
  );
  const canManageEmployees = hasPermission(user, PERMISSIONS.EMPLOYEES_MANAGE);

  const { data: stats, isLoading } = useStats();
  const { data: tasks = [] } = useTasks();
  const { data: leads = [] } = useLeads(canViewLeads);

  const cards = useMemo(
    () => [
      ...(canViewLeads
        ? [
            {
              label: canViewAllStats ? "Total leads" : "My leads",
              value: stats?.totalLeads ?? 0,
              icon: UsersRound,
            },
          ]
        : []),
      {
        label: canViewAllTasks
          ? "Total tasks"
          : canViewCreatedTasks
            ? "My created tasks"
            : "My assigned tasks",
        value: stats?.totalTasks ?? 0,
        icon: Briefcase,
      },
      {
        label: "Completed tasks",
        value: stats?.completedTasks ?? 0,
        icon: CheckCircle2,
      },
      ...(canManageEmployees
        ? [
            {
              label: "Employees",
              value: stats?.employeeCount ?? 0,
              icon: Users,
            },
          ]
        : []),
    ],
    [
      canManageEmployees,
      canViewAllStats,
      canViewAllTasks,
      canViewCreatedTasks,
      canViewLeads,
      stats,
    ],
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-white">
          Overview
        </h2>
        <p className="mt-1.5 text-base text-slate-400">
          {canViewAllStats
            ? "Workspace-wide delivery and pipeline at a glance."
            : canViewCreatedTasks
              ? "Tasks you created and their execution progress."
              : "Your assigned work and pipeline."}
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-800 bg-[#1E293B] p-6"
            >
              <div className="flex items-center justify-between">
                <p className="text-base text-slate-300">{card.label}</p>
                <Icon className="h-5 w-5 text-indigo-300" />
              </div>
              <p className="mt-3 text-4xl font-semibold text-white">
                {isLoading ? "—" : card.value}
              </p>
            </div>
          );
        })}
      </div>

      <div
        className={`grid gap-5 ${canViewLeads ? "lg:grid-cols-2" : "lg:grid-cols-1"}`}
      >
        <section className="rounded-2xl border border-slate-800 bg-[#1E293B] p-6">
          <h3 className="text-base font-semibold text-white">Recent tasks</h3>
          <ul className="mt-4 space-y-3.5">
            {tasks.slice(0, 5).map((task) => (
              <li
                key={task.id}
                className="flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-base font-medium text-slate-100">
                    {task.title}
                  </p>
                  <p className="text-sm text-slate-400">
                    {task.assignedTo ? task.assignedTo.name : "Unassigned"}
                  </p>
                </div>
                <Badge value={task.status} />
              </li>
            ))}
            {tasks.length === 0 ? (
              <li className="text-sm text-slate-400">No tasks yet.</li>
            ) : null}
          </ul>
        </section>
        {canViewLeads ? (
          <section className="rounded-2xl border border-slate-800 bg-[#1E293B] p-6">
            <h3 className="text-base font-semibold text-white">Recent leads</h3>
            <ul className="mt-4 space-y-3.5">
              {leads.slice(0, 5).map((lead) => (
                <li
                  key={lead.id}
                  className="flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-base font-medium text-slate-100">
                      {lead.name}
                    </p>
                    <p className="text-sm text-slate-400">
                      {lead.service ?? lead.source ?? "—"}
                    </p>
                  </div>
                  <Badge value={lead.status} />
                </li>
              ))}
              {leads.length === 0 ? (
                <li className="text-sm text-slate-400">No leads yet.</li>
              ) : null}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}
