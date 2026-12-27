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
    loading,
    isDemo,
    isOffline,
    theme,
    toggleTheme,
    logout
  } = useApp();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-6xl items-start justify-between gap-2 px-4 py-2.5 sm:items-center sm:gap-3">
        <div className="min-w-0 flex-1">
          <p
            className="truncate text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400"
            title={activeFamily?.name || "Saúde Familiar"}
          >
            {activeFamily?.name || "Saúde Familiar"}
          </p>
          {profiles.length > 0 && (
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {profiles.map((profile) => {
                const selected = !loading && profile.id === activeProfile?.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => selectProfile(profile.id)}
                    aria-pressed={selected}
                    className={`inline-flex max-w-[160px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition sm:max-w-none sm:px-3 sm:py-1.5 ${
                      selected
                        ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {profile.profileType === "child" ? (
                      <Baby className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <User className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="truncate">{profile.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {isDemo && (
            <span className="hidden rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200 sm:inline-block">
              Modo Demo
            </span>
          )}
          {isOffline && (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              title="Sem conexão — exibindo dados em cache"
            >
              <WifiOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Offline</span>
            </span>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Mudar para tema escuro" : "Mudar para tema claro"}
            title={theme === "light" ? "Mudar para tema escuro" : "Mudar para tema claro"}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            <span className="hidden sm:inline">{theme === "light" ? "Escuro" : "Claro"}</span>
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            aria-label="Sair da conta"
            title="Sair da conta"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </div>
    </header>
  );
}
