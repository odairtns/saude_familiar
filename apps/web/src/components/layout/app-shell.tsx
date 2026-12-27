"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Building2,
  Calendar,
  FileHeart,
  FileText,
  HeartPulse,
  Home,
  Menu,
  Pill,
  Plus,
  Shield,
  Stethoscope,
  Syringe,
  UserRound,
  Users,
  UsersRound,
  X
} from "lucide-react";
import { ProfileSwitcher } from "./profile-switcher";
import { useApp } from "@/lib/app-context";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const DESKTOP_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Início",
    items: [{ href: "/", label: "Dashboard", icon: Home }]
  },
  {
    title: "Saúde",
    items: [
      { href: "/exames", label: "Exames e Laudos", icon: FileText },
      { href: "/medicacoes", label: "Medicações", icon: Pill },
      { href: "/vacinas", label: "Vacinas", icon: Syringe },
      { href: "/consultas", label: "Consultas", icon: Calendar },
      { href: "/cirurgias-internacoes", label: "Cirurgias e Internações", icon: Activity }
    ]
  },
  {
    title: "Família e Equipe",
    items: [
      { href: "/perfil", label: "Ficha do Perfil", icon: UserRound },
      { href: "/historico-familiar", label: "Histórico Familiar", icon: UsersRound },
      { href: "/especialistas", label: "Especialistas", icon: Stethoscope },
      { href: "/familia", label: "Núcleo Familiar", icon: Users }
    ]
  },
  {
    title: "Documentos e Conta",
    items: [
      { href: "/dossie", label: "Dossiê PDF", icon: FileHeart },
      { href: "/laboratorios", label: "Laboratórios e Clínicas", icon: Building2 },
      { href: "/privacidade", label: "Privacidade / LGPD", icon: Shield }
    ]
  }
];

const MOBILE_MORE_ITEMS: NavItem[] = [
  { href: "/vacinas", label: "Vacinas", icon: Syringe },
  { href: "/consultas", label: "Consultas e Terapias", icon: Calendar },
  { href: "/perfil", label: "Perfis de Saúde (Pessoas)", icon: UserRound },
  { href: "/especialistas", label: "Especialistas", icon: Stethoscope },
  { href: "/cirurgias-internacoes", label: "Cirurgias e Internações", icon: Activity },
  { href: "/historico-familiar", label: "Histórico Familiar", icon: UsersRound },
  { href: "/familia", label: "Compartilhamento e Núcleos", icon: Users },
  { href: "/laboratorios", label: "Laboratórios e Clínicas", icon: Building2 },
  { href: "/privacidade", label: "Privacidade / LGPD", icon: Shield }
];

const QUICK_ACTIONS = [
  { href: "/exames?novo=1", label: "Novo Exame (PDF/Manual)", icon: FileText },
  { href: "/consultas?novo=1", label: "Nova Consulta", icon: Calendar },
  { href: "/medicacoes?novo=1", label: "Nova Medicação", icon: Pill },
  { href: "/vacinas?novo=1", label: "Nova Vacina", icon: Syringe }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { activeFamily, activeProfile } = useApp();
  const [moreOpen, setMoreOpen] = useState(false);
  const [fabOpen, setFabOpen] = useState(false);

  const normalizedPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  const contextKey = `${activeFamily?.id ?? "none"}:${activeProfile?.id ?? "none"}`;

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Desktop Sidebar: 4 grupos / 12 itens (FR-006a) — compacto para caber acima da dobra em 1440x900 */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white px-3 py-3.5 dark:border-slate-800 dark:bg-slate-900 lg:flex lg:flex-col">
        <Link href="/" className="mb-4 flex items-center gap-2.5 px-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white">
            <HeartPulse className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight">Saúde Familiar</p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">Consulta Rápida</p>
          </div>
        </Link>

        <nav className="flex-1 space-y-3 overflow-y-auto" aria-label="Menu principal">
          {DESKTOP_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = normalizedPath === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-sm font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-teal-500 ${
                        active
                          ? "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
                          : "bg-transparent text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <ProfileSwitcher />
        <main
          key={contextKey}
          className="mx-auto w-full max-w-6xl flex-1 px-4 pb-44 pt-5 lg:pb-10"
        >
          {children}
        </main>
      </div>

      {/* Floating Quick Action Button (+): apenas no Dashboard (FR-006c) */}
      {normalizedPath === "/" && (
        <div className="fixed bottom-20 right-4 z-40 lg:bottom-6 lg:right-6">
          {fabOpen && (
            <div className="mb-2 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
              <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Ações Rápidas
              </p>
              {QUICK_ACTIONS.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.href}
                    type="button"
                    onClick={() => {
                      setFabOpen(false);
                      router.push(action.href);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Icon className="h-4 w-4 text-teal-600" />
                    <span>{action.label}</span>
                  </button>
                );
              })}
            </div>
          )}
          <button
            type="button"
            onClick={() => setFabOpen((v) => !v)}
            aria-label="Ações rápidas: adicionar novo registro"
            className="ml-auto flex items-center gap-1.5 rounded-full bg-teal-600 px-4 py-3 text-xs font-semibold text-white shadow-lg transition hover:bg-teal-700"
          >
            {fabOpen ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
            <span>{fabOpen ? "Fechar" : "Novo"}</span>
          </button>
        </div>
      )}

      {/* Mobile Bottom Nav: 5 itens fixos (FR-006b) */}
      <nav
        aria-label="Navegação mobile"
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white py-1.5 dark:border-slate-800 dark:bg-slate-900 lg:hidden"
      >
        {[
          { href: "/", label: "Início", icon: Home },
          { href: "/exames", label: "Exames", icon: FileText },
          { href: "/medicacoes", label: "Medicações", icon: Pill },
          { href: "/dossie", label: "Resumo", icon: FileHeart }
        ].map((item) => {
          const active = normalizedPath === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium ${
                active ? "text-teal-600 dark:text-teal-400" : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400"
        >
          <Menu className="h-5 w-5" />
          <span>Mais</span>
        </button>
      </nav>

      {/* Mobile "Mais" Drawer */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/40 lg:hidden">
          <div className="w-full rounded-t-3xl bg-white p-5 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">Mais Módulos</h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setMoreOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {MOBILE_MORE_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3 text-sm font-medium text-slate-700 hover:bg-teal-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Icon className="h-4 w-4 text-teal-600" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
