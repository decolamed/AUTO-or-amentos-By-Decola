import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Auto Orçamentos", short_name: "Orçamentos", lang: "pt-BR", start_url: "/", display: "standalone",
    background_color: "#111214", theme_color: "#111214",
    icons: [192, 512].map((n) => ({ src: `/icones/icone-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })),
  };
}
