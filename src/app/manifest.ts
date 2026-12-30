import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Auto Orçamentos", short_name: "Orçamentos", lang: "pt-BR", id: "/", start_url: "/", scope: "/", display: "standalone",
    background_color: "#111214", theme_color: "#111214",
    icons: [192, 512].flatMap((n) => (["any", "maskable"] as const).map((purpose) => ({ src: `/icones/icone-${n}.png`, sizes: `${n}x${n}`, type: "image/png", purpose }))),
  };
}
