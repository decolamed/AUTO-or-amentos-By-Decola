"use client";
import { useState } from "react";
import { CATEGORIAS, nomePeca, type Categoria } from "@/lib/veiculos/tipos";
import { MapaVeiculo } from "./MapaVeiculo";

const VAZIO = {};
/** Consulta dos desenhos: tocar em uma peça mostra o nome dela. */
export function MapaCategorias() {
  const [cat, setCat] = useState<Categoria>("hatch"), [peca, setPeca] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <label className="block"><span className="rotulo">Tipo de veículo</span><select className="campo" value={cat} onChange={(e) => { setCat(e.target.value as Categoria); setPeca(null); }}>{Object.entries(CATEGORIAS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      <MapaVeiculo categoria={cat} cores={peca ? { [peca]: ["#d90a12"] } : VAZIO} selecionada={peca} aoTocar={setPeca} />
      <p aria-live="polite" className="text-center font-semibold">{peca && nomePeca(peca)}</p>
    </div>
  );
}
