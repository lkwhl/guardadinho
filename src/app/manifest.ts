import type { MetadataRoute } from "next";

/** Manifest do PWA, servido em `/manifest.webmanifest` (spec 035, RF01). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Guardadinho",
    short_name: "Guardadinho",
    description: "Planejamento financeiro pessoal e PJ",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    theme_color: "#14301f",
    background_color: "#f6f7f3",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
