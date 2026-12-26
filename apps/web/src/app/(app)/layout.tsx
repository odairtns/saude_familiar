"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/lib/app-context";

export default function ProtectedAppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, initError, activeFamily, refreshData, logout } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <p className="text-sm text-slate-500">Carregando Saúde Familiar...</p>
      </div>
    );
  }

  if (initError && !activeFamily) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm dark:border-rose-900 dark:bg-slate-900">
          <h2 className="text-base font-bold text-rose-700 dark:text-rose-400">
            Não foi possível carregar seu núcleo familiar
          </h2>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{initError}</p>
          <div className="mt-4 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => void refreshData()}
              className="btn-primary text-xs"
            >
              Tentar novamente
            </button>
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.replace("/login");
              }}
              className="btn-secondary text-xs"
            >
              Sair
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  return <AppShell>{children}</AppShell>;
}
