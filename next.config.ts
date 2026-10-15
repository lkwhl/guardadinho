import { withSerwist } from "@serwist/turbopack";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
};

// PWA via Serwist, integração Turbopack (spec 035, skill pwa-serwist).
export default withSerwist(nextConfig);
