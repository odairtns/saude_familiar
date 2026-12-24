"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HeartPulse, LogIn, ShieldCheck, Sparkles, UserPlus } from "lucide-react";
import { NON_DIAGNOSTIC_DISCLAIMER } from "@saude-familiar/core";
import { useApp } from "@/lib/app-context";

export default function LoginPage() {
  const router = useRouter();
  const { user, firebaseReady, enterDemoMode, signInWithGoogle, signInWithEmail, signUpWithEmail } =
    useApp();

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      router.replace("/");
    }
  }, [user, router]);

  async function handleDemo() {
    setError(null);
    setSubmitting(true);
    try {
      await enterDemoMode();
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao entrar no modo demonstração.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível entrar com o Google.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "signup") {
        await signUpWithEmail(name || email.split("@")[0], email, password);
      } else {
        await signInWithEmail(email, password);
      }
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro na autenticação.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-teal-50 via-slate-50 to-emerald-50 p-4 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-md">
            <HeartPulse className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Saúde Familiar</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Histórico clínico organizado e Modo Consulta Rápida para toda a família.
          </p>
        </div>

        <div className="card-surface space-y-5 p-6">
          <button
            type="button"
            onClick={handleDemo}
            disabled={submitting}
            className="btn-primary w-full py-3 text-base"
          >
            <Sparkles className="h-5 w-5" />
            Entrar no Modo Demonstração
          </button>
          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            Teste todos os módulos imediatamente com dados fictícios não sensíveis (sem precisar de conta).
          </p>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            <span className="mx-3 text-xs uppercase tracking-wider text-slate-400">
              ou acesse sua conta
            </span>
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          </div>

          {!firebaseReady && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              Firebase ainda não configurado em <code>.env.local</code>. Use o Modo Demonstração acima
              para validar localmente ou configure as credenciais conforme o README.
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogle}
            disabled={!firebaseReady || submitting}
            className="btn-secondary w-full"
          >
            <LogIn className="h-4 w-4" />
            Continuar com Google
          </button>

          <form onSubmit={handleEmailSubmit} className="space-y-3">
            {mode === "signup" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Nome completo
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                  placeholder="Seu nome"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                E-mail
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="voce@exemplo.com"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Senha
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="Mínimo 6 caracteres"
              />
            </div>
            <button
              type="submit"
              disabled={!firebaseReady || submitting}
              className="btn-secondary w-full"
            >
              {mode === "login" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              {mode === "login" ? "Entrar com E-mail" : "Criar Conta"}
            </button>
          </form>

          <div className="text-center">
            <button
              type="button"
              onClick={() => setMode(mode === "login" ? "signup" : "login")}
              className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              {mode === "login"
                ? "Ainda não tem conta? Criar cadastro"
                : "Já possui conta? Fazer login"}
            </button>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white/80 p-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
          <p>{NON_DIAGNOSTIC_DISCLAIMER}</p>
        </div>
      </div>
    </main>
  );
}
