import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, Source_Serif_4 } from "next/font/google";
import { SerwistProvider } from "@serwist/turbopack/react";
import "./globals.css";
import { QueryProvider } from "@/components/providers/query-provider";
import { Snackbar } from "@/components/ui/snackbar";
import { COR_BARRA, SCRIPT_TEMA } from "@/lib/tema";

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-ibm-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const sourceSerif4 = Source_Serif_4({
  variable: "--font-source-serif-4",
  subsets: ["latin"],
  weight: ["600"],
});

export const metadata: Metadata = {
  title: "Guardadinho",
  description: "Planejamento financeiro pessoal e PJ",
  applicationName: "Guardadinho",
  // iOS: "Adicionar à Tela de Início" abre sem barra do navegador (RF02, spec 035).
  appleWebApp: {
    capable: true,
    title: "Guardadinho",
    statusBarStyle: "black-translucent",
  },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  // Valor inicial; o script de tema troca pela cor do tema efetivo (spec 038, RF05).
  themeColor: COR_BARRA.light,
  width: "device-width",
  initialScale: 1,
  // Conteúdo até as bordas; as barras tratam as safe areas (RF11, spec 035).
  viewportFit: "cover",
  // Teclado do sistema encolhe o layout, mantendo a ação visível (spec 038, RF39).
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      // O script de tema grava data-theme antes da hidratação (spec 038, RF04).
      suppressHydrationWarning
      className={`${ibmPlexSans.variable} ${sourceSerif4.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body className="min-h-full flex flex-col bg-surface-app">
        {/* Service worker só em produção (spec 035): em dev o cache atrapalharia o HMR. */}
        <SerwistProvider swUrl="/serwist/sw.js" disable={process.env.NODE_ENV === "development"}>
          <QueryProvider>
            {children}
            <Snackbar />
          </QueryProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
