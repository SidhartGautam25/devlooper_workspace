"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";

const sizeClasses = {
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-3xl",
  "2xl": "max-w-4xl",
} as const;

export function Modal({
  title,
  children,
  onClose,
  size = "lg",
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  size?: keyof typeof sizeClasses;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <button
        type="button"
        className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs"
        aria-label="Close modal"
        onClick={onClose}
      />
      <div
        className={`relative z-10 flex max-h-[90vh] w-full ${sizeClasses[size]} flex-col rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl`}
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-800 px-6 py-5">
          <h2 className="text-xl font-semibold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700/80 px-3 py-1.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
          >
            Close
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 sm:p-7">{children}</div>
      </div>
    </div>
  );
}
