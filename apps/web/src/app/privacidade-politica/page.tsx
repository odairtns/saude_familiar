import React from "react";
import Link from "next/link";
import { ArrowLeft, HeartPulse, Shield } from "lucide-react";

export default function PrivacidadePoliticaPage() {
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
          <div className="flex items-center gap-3">
            <Shield className="h-7 w-7 text-teal-600" />
            <div>
              <h1 className="text-2xl font-bold">Política de Privacidade e LGPD</h1>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018) • Atualizada em 27/12/2026
              </p>
            </div>
          </div>

          <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              1. Isolamento Multi-Tenant e Armazenamento Privado
            </h2>
            <p>
              Todos os registros clínicos e documentos anexados (PDFs e imagens de até 10 MB) ficam
              isolados por núcleo familiar com regras de acesso no servidor (Firebase Security Rules)
              baseadas em papéis (Administrador, Editor e Leitor). Nenhum documento clínico possui URL
              pública aberta sem autenticação.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              2. Base Legal e Consentimento
            </h2>
            <p>
              O tratamento de dados pessoais e dados sensíveis de saúde ocorre exclusivamente mediante
              fornecimento direto e consentimento do titular ou responsável legal, com finalidade
              estritamente organizacional e sem comercialização ou compartilhamento publicitário.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              3. Processamento Opcional por IA (Gemini API)
            </h2>
            <p>
              Ao optar pela leitura automática de exames ou carteirinhas de vacinação, o arquivo é
              enviado temporariamente à API Gemini apenas após sua marcação explícita de ciência. Você
              pode preencher 100% dos dados manualmente sem utilizar IA.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              4. Seus Direitos (Portabilidade, Auditoria e Exclusão)
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Portabilidade:</strong> exportação integral dos dados de cada perfil em arquivo
                JSON estruturado na tela Privacidade e LGPD.
              </li>
              <li>
                <strong>Transparência e Auditoria:</strong> trilha de auditoria imutável registrando
                autor, data/hora e ação realizada no núcleo familiar.
              </li>
              <li>
                <strong>Exclusão Definitiva:</strong> remoção em cascata de perfis individuais ou
                exclusão completa da sua conta de usuário e núcleos exclusivos.
              </li>
            </ul>
          </section>

          <div className="pt-2 text-xs text-slate-600 dark:text-slate-300">
            Consulte também nossos{" "}
            <Link
              href="/termos"
              className="font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              Termos de Uso
            </Link>
            .
          </div>
        </article>
      </div>
    </main>
  );
}
