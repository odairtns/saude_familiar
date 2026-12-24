import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/lib/app-context";

export const metadata: Metadata = {
  title: "Saúde Familiar — Histórico Clínico e Modo Consulta Rápida",
  description:
    "Plataforma organizacional para acompanhamento de histórico médico, exames, medicações, vacinas e equipe de saúde da família."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
