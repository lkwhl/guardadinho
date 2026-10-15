import { randomUUID } from "node:crypto";
import { createSerwistRoute } from "@serwist/turbopack";

// Revisão da página offline: muda a cada deploy na Vercel, para o precache
// ser renovado (RF06, spec 035).
const revisao = process.env.VERCEL_GIT_COMMIT_SHA ?? randomUUID();

/** Serve `/serwist/sw.js` gerado a partir de `src/app/sw.ts` (spec 035). */
export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } =
  createSerwistRoute({
    swSrc: "src/app/sw.ts",
    useNativeEsbuild: true,
    additionalPrecacheEntries: [{ url: "/offline", revision: revisao }],
  });
