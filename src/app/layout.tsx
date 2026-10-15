import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, Source_Serif_4 } from "next/font/google";
import { SerwistProvider } from "@serwist/turbopack/react";
import { Toaster } from "sonner";
import "./globals.css";
import { QueryProvider } from "@/components/providers/query-provider";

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
  themeColor: "#14301f",
  width: "device-width",
  initialScale: 1,
  // Conteúdo até as bordas; as barras tratam as safe areas (RF11).
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${ibmPlexSans.variable} ${sourceSerif4.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-bg">
        {/* Service worker só em produção (spec 035): em dev o cache atrapalharia o HMR. */}
        <SerwistProvider swUrl="/serwist/sw.js" disable={process.env.NODE_ENV === "development"}>
          <QueryProvider>
            {children}
            <Toaster position="top-center" richColors />
          </QueryProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
