"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  HeartPulse,
  KeyRound,
  LogIn,
  ShieldCheck,
  Sparkles,
  UserPlus
} from "lucide-react";
import { NON_DIAGNOSTIC_DISCLAIMER, mapFirebaseAuthError } from "@saude-familiar/core";
import { useApp } from "@/lib/app-context";

export default function LoginPage() {
  const router = useRouter();
  const {
    user,
    firebaseReady,
    enterDemoMode,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword
  } = useApp();

  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      router.replace("/");
    }
  }, [user, router]);

  function switchMode(next: "login" | "signup" | "reset") {
    setMode(next);
    setError(null);
    setInfo(null);
  }

  async function handleDemo() {
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      await enterDemoMode();
      router.replace("/");
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      router.replace("/");
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (mode === "reset") {
        await resetPassword(email);
        setInfo(
          "Se houver uma conta associada a este e-mail, enviamos um link de redefinição de senha."
        );
        return;
      }
      if (mode === "signup") {
        await signUpWithEmail(name, email, password);
      } else {
        await signInWithEmail(email, password);
      }
      router.replace("/");
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-teal-50 via-slate-50 to-emerald-50 px-4 py-4 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <div className="w-full max-w-md space-y-3">
        <div className="text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-md">
            <HeartPulse className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Saúde Familiar</h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
            Histórico clínico organizado e Modo Consulta Rápida para você e sua família.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-1.5 text-[11px] font-medium text-teal-800 dark:text-teal-300">
            <span className="rounded-full bg-teal-100/80 px-2.5 py-0.5 dark:bg-teal-950/70">
              Núcleos isolados
            </span>
            <span className="rounded-full bg-teal-100/80 px-2.5 py-0.5 dark:bg-teal-950/70">
              Papéis Leitor / Editor
            </span>
            <span className="rounded-full bg-teal-100/80 px-2.5 py-0.5 dark:bg-teal-950/70">
              Trilha de Auditoria
            </span>
          </div>
        </div>

        <div className="card-surface space-y-3.5 p-5">
          {!firebaseReady && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              Firebase ainda não configurado em <code>.env.local</code>. Use o Modo Demonstração
              abaixo para validar localmente ou configure as credenciais conforme o README.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
            >
              {error}
            </div>
          )}

          {info && (
            <div
              role="status"
              className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-800 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200"
            >
              {info}
            </div>
          )}

          <form onSubmit={handleEmailSubmit} className="space-y-3">
            {mode === "signup" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-200">
                  Nome completo
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                  placeholder="Seu nome completo"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-200">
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

            {mode !== "reset" && (
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    Senha
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => switchMode("reset")}
                      className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                    >
                      Esqueci minha senha
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-field pr-10"
                    placeholder="Mínimo 6 caracteres"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    title={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={!firebaseReady || submitting}
              className="btn-primary w-full py-2.5"
            >
              {mode === "login" && <LogIn className="h-4 w-4" />}
              {mode === "signup" && <UserPlus className="h-4 w-4" />}
              {mode === "reset" && <KeyRound className="h-4 w-4" />}
              {submitting
                ? "Aguarde..."
                : mode === "login"
                  ? "Entrar com E-mail"
                  : mode === "signup"
                    ? "Criar Conta"
                    : "Enviar link de recuperação"}
            </button>
          </form>

          {mode !== "reset" && (
            <button
              type="button"
              onClick={handleGoogle}
              disabled={!firebaseReady || submitting}
              className="btn-secondary w-full"
            >
              <LogIn className="h-4 w-4" />
              Continuar com Google
            </button>
          )}

          <div className="text-center">
            {mode === "login" ? (
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-300"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Ainda não tem conta? Criar cadastro gratuito
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
              >
                Já possui conta? Fazer login
              </button>
            )}
          </div>

          <div className="relative flex items-center py-0.5">
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            <span className="mx-3 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {mode === "signup" ? "ou teste antes de criar conta" : "ou explore sem conta"}
            </span>
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={handleDemo}
              disabled={submitting}
              className="btn-secondary w-full border-teal-200 text-teal-800 hover:bg-teal-50 dark:border-teal-900 dark:text-teal-300 dark:hover:bg-teal-950/40"
            >
              <Sparkles className="h-4 w-4 text-teal-600" />
              Entrar no Modo Demonstração
            </button>
            <p className="text-center text-[11px] text-slate-600 dark:text-slate-400">
              Explore com dados fictícios não sensíveis, sem precisar cadastrar conta.
            </p>
          </div>

          <p className="text-center text-[11px] text-slate-600 dark:text-slate-400">
            Ao utilizar o aplicativo, você concorda com os{" "}
            <Link
              href="/termos"
              className="font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              Termos de Uso
            </Link>{" "}
            e a{" "}
            <Link
              href="/privacidade-politica"
              className="font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              Política de Privacidade (LGPD)
            </Link>
            .
          </p>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white/80 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
          <p>{NON_DIAGNOSTIC_DISCLAIMER}</p>
        </div>
      </div>
    </main>
  );
}
