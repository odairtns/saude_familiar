"use client";

import React from "react";
import { LogOut, Moon, Sun, WifiOff } from "lucide-react";
import { useApp } from "@/lib/app-context";

const PROFILE_BADGE_COLORS = [
  "bg-teal-600 text-white",
  "bg-indigo-600 text-white",
  "bg-amber-600 text-white",
  "bg-rose-600 text-white",
  "bg-emerald-600 text-white",
  "bg-violet-600 text-white"
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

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

  const headerTitle =
    profiles.length === 1 &&
    profiles[0].profileType === "adult" &&
    profiles[0].relationship === "Titular (Eu)" &&
    Object.keys(activeFamily?.members ?? {}).length <= 1
      ? `Meu Histórico — ${profiles[0].name.split(" ")[0]}`
      : activeFamily?.name || "Saúde Familiar";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-6xl items-start justify-between gap-2 px-4 py-2.5 sm:items-center sm:gap-3">
        <div className="min-w-0 flex-1">
          <p
            className="truncate text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400"
            title={headerTitle}
          >
            {headerTitle}
          </p>
          {profiles.length > 0 && (
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {profiles.map((profile, idx) => {
                const selected = profile.id === activeProfile?.id;
                const avatarColor = PROFILE_BADGE_COLORS[idx % PROFILE_BADGE_COLORS.length];
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => selectProfile(profile.id)}
                    aria-pressed={selected}
                    className={`inline-flex max-w-[165px] items-center gap-1.5 rounded-full border px-2 py-1 text-xs font-medium transition sm:max-w-none sm:px-2.5 sm:py-1 ${
                      selected
                        ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                        selected ? "bg-white/20 text-white" : avatarColor
                      }`}
                    >
                      {getInitials(profile.name)}
                    </span>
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
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 sm:px-2.5 sm:text-xs"
          >
            {theme === "light" ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            <span>{theme === "light" ? "Escuro" : "Claro"}</span>
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            aria-label="Sair da conta"
            title="Sair da conta"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 sm:px-2.5 sm:text-xs"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sair</span>
          </button>
        </div>
      </div>
    </header>
  );
}
