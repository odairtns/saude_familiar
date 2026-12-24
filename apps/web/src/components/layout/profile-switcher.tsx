"use client";

import React from "react";
import { Baby, LogOut, Moon, Sun, User, WifiOff } from "lucide-react";
import { useApp } from "@/lib/app-context";

export function ProfileSwitcher() {
  const {
    activeFamily,
    profiles,
    activeProfile,
    selectProfile,
    isDemo,
    isOffline,
    theme,
    toggleTheme,
    logout
  } = useApp();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-3 overflow-x-auto">
          <div className="shrink-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              {activeFamily?.name || "Saúde Familiar"}
            </p>
            <div className="mt-1 flex items-center gap-2">
              {profiles.map((profile) => {
                const selected = profile.id === activeProfile?.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => selectProfile(profile.id)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      selected
                        ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {profile.profileType === "child" ? (
                      <Baby className="h-3.5 w-3.5" />
                    ) : (
                      <User className="h-3.5 w-3.5" />
                    )}
                    <span>{profile.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isDemo && (
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
              Modo Demo
            </span>
          )}
          {isOffline && (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              title="Sem conexão — exibindo dados em cache"
            >
              <WifiOff className="h-3.5 w-3.5" />
              Offline
            </span>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Alternar tema claro ou escuro"
            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            aria-label="Sair"
            title="Sair"
            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
