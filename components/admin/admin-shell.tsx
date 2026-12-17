"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Briefcase,
  LayoutDashboard,
  LogOut,
  Newspaper,
  Users,
  UsersRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getRoleDefinition,
  hasAnyPermission,
} from "@/lib/rbac/permissions";
import { PERMISSIONS, type Permission } from "@/lib/rbac/roles.config";
import {
  AdminUserProvider,
  useAdminUser,
  type AdminUser,
} from "@/components/admin/admin-user-context";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  requiredPermissions?: readonly Permission[];
};

const nav: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/tasks", label: "Tasks", icon: Briefcase },
  {
    href: "/admin/leads",
    label: "Leads",
    icon: UsersRound,
    requiredPermissions: [
      PERMISSIONS.LEADS_VIEW_ALL,
      PERMISSIONS.LEADS_VIEW_ASSIGNED,
    ],
  },
  {
    href: "/admin/articles",
    label: "Articles",
    icon: Newspaper,
    requiredPermissions: [PERMISSIONS.ARTICLES_MANAGE],
  },
  {
    href: "/admin/employees",
    label: "Employees",
    icon: Users,
    requiredPermissions: [PERMISSIONS.EMPLOYEES_MANAGE],
  },
];

export function AdminShell({
  user,
  children,
}: {
  user: AdminUser;
  children: ReactNode;
}) {
  return (
    <AdminUserProvider user={user}>
      <AdminShellInner>{children}</AdminShellInner>
    </AdminUserProvider>
  );
}

function AdminShellInner({ children }: { children: ReactNode }) {
  const user = useAdminUser();
  const pathname = usePathname();
  const roleDef = getRoleDefinition(user);
  const visibleNav = nav.filter(
    (item) =>
      !item.requiredPermissions ||
      hasAnyPermission(user, item.requiredPermissions),
  );

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100">
      <div className="flex min-h-screen">
        <aside className="hidden w-72 shrink-0 border-r border-slate-800 bg-[#1E293B] md:sticky md:top-0 md:flex md:h-screen md:flex-col">
          <div className="shrink-0 border-b border-slate-800 px-6 py-7">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-400">
              DevLooper Studio
            </p>
            <h1 className="mt-1.5 text-xl font-bold text-white">
              Workspace Console
            </h1>
          </div>
          <nav className="flex flex-1 flex-col gap-2 overflow-y-auto overscroll-contain p-4">
            {visibleNav.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3.5 rounded-xl px-4 py-3 text-[15px] font-medium transition",
                    active
                      ? "bg-indigo-500/20 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white",
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-4 border-b border-slate-800 bg-[#1E293B] px-5 py-4 sm:px-8">
            <div className="flex items-center gap-2 md:hidden">
              {visibleNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-2.5 py-1.5 text-sm text-slate-300 hover:bg-slate-800"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="ml-auto flex items-center gap-4">
              <div className="text-right">
                <p className="text-base font-medium text-white">{user.name}</p>
                <p className="text-xs text-slate-400">
                  <span className="font-medium text-indigo-400">
                    {roleDef?.label ?? user.role}
                  </span>
                  {user.role !== "SUPERUSER" ? (
                    <span
                      className="ml-2 font-mono text-slate-400 select-all"
                      title={user.employeeId || user.id}
                    >
                      · ID: {(user.employeeId || user.id).slice(0, 8)}
                    </span>
                  ) : null}
                </p>
              </div>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/admin/login" })}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-100 hover:bg-slate-700"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </header>
          <main className="flex-1 p-5 sm:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
