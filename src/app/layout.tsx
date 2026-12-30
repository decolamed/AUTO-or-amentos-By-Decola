import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import { Atualizador } from "@/components/Atualizador";
import { Confirmacao } from "@/components/Confirmacao";
import { CAPTURA } from "@/components/captura";

const texto = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--fonte-texto" });
const titulo = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "700", "800"], style: ["normal", "italic"], variable: "--fonte-titulo" });

export const metadata: Metadata = {
  metadataBase: new URL("https://autoorcamentos.vercel.app"),
  title: { default: "Auto Orçamentos", template: "%s | Auto Orçamentos" },
  description: "Orçamentos de funilaria e pintura, by Decola.",
  icons: { icon: "/icones/icone-192.png", apple: "/icones/icone-192.png" },
  appleWebApp: { capable: true, title: "Auto Orçamentos", statusBarStyle: "black" },
  robots: { index: false },
};
export const viewport: Viewport = { themeColor: "#111214" };

export default function Raiz({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR" className={`${texto.variable} ${titulo.variable}`}><body><script dangerouslySetInnerHTML={{ __html: CAPTURA }} /><Atualizador />{children}<Confirmacao /></body></html>;
}
