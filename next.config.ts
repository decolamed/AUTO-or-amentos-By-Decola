import { execSync } from "node:child_process";
import type { NextConfig } from "next";

// O código do commit identifica a versão publicada.
function versao() {
  try { return execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch { return ""; }
}

const config: NextConfig = {
  env: { VERSAO_APP: versao() },
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Referrer-Policy", value: "strict-origin" },
      ],
    }];
  },
};
export default config;
