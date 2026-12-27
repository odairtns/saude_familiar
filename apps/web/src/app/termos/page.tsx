import React from "react";
import Link from "next/link";
import { ArrowLeft, HeartPulse, ShieldCheck } from "lucide-react";
import { NON_DIAGNOSTIC_DISCLAIMER } from "@saude-familiar/core";

export default function TermosPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para a entrada
          </Link>
          <div className="flex items-center gap-2 text-sm font-bold text-teal-700 dark:text-teal-400">
            <HeartPulse className="h-5 w-5" />
            Saúde Familiar
          </div>
        </div>

        <article className="card-surface space-y-5 p-6 sm:p-8">
          <div>
            <h1 className="text-2xl font-bold">Termos de Uso</h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Última atualização: 27/12/2026
            </p>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-teal-200 bg-teal-50 p-3.5 text-xs text-teal-900 dark:border-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            <p>{NON_DIAGNOSTIC_DISCLAIMER}</p>
          </div>

          <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              1. Finalidade do Serviço
            </h2>
            <p>
              O Saúde Familiar é uma plataforma organizacional para centralizar fichas de saúde,
              exames, medicações, vacinas, consultas, cirurgias e antecedentes familiares em núcleos
              privados controlados pelos próprios responsáveis.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              2. Responsabilidade sobre Dados e Compartilhamento
            </h2>
            <p>
              O titular da conta é responsável pela veracidade das informações cadastradas e pela
              gestão dos convites enviados em cada núcleo familiar (Administrador, Editor ou Leitor).
              Convites concedem acesso a todos os perfis presentes no núcleo escolhido; para separar
              fichas pessoais de fichas compartilhadas, utilize núcleos independentes.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              3. Leitura Assistida por Inteligência Artificial (Opcional)
            </h2>
            <p>
              O envio de PDFs ou imagens de exames e carteirinhas de vacina para extração automática é
              estritamente opcional, exige consentimento explícito a cada envio e requer conferência
              manual do usuário antes de salvar qualquer dado.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              4. Portabilidade e Encerramento da Conta
            </h2>
            <p>
              Você pode exportar os dados de qualquer perfil em formato JSON ou excluir perfis e sua
              conta completa definitivamente a qualquer momento na página Privacidade e LGPD.
            </p>
          </section>

          <div className="pt-2 text-xs text-slate-600 dark:text-slate-300">
            Leia também nossa{" "}
            <Link
              href="/privacidade-politica"
              className="font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              Política de Privacidade e LGPD
            </Link>
            .
          </div>
        </article>
      </div>
    </main>
  );
}
