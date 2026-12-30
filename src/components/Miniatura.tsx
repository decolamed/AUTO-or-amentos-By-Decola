import { svgTexto } from "@/lib/veiculos/desenho";
import { ESTILOS, GRUPOS, type Categoria, type Grupo } from "@/lib/veiculos/tipos";

const cache = new Map<Categoria, string>();
/** Desenho lateral como imagem: leve mesmo em listas longas. */
export function Miniatura({ categoria, className }: { categoria: Categoria; className?: string }) {
  let src = cache.get(categoria);
  if (!src) cache.set(categoria, (src = `data:image/svg+xml,${encodeURIComponent(svgTexto(categoria, "esquerda", {}, 320))}`));
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" decoding="async" className={`object-contain ${className ?? ""}`} />;
}
export const estilosDo = (g: Grupo) => (Object.keys(ESTILOS) as Categoria[]).filter((c) => ESTILOS[c][1] === g);
export const OpcoesDesenho = () => <>{(Object.keys(GRUPOS) as Grupo[]).map((g) => <optgroup key={g} label={GRUPOS[g]}>{estilosDo(g).map((c) => <option key={c} value={c}>{ESTILOS[c][0]}</option>)}</optgroup>)}</>;
