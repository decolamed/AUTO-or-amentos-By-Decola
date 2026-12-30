const TRACOS = {
  inicio: "M3 11 12 4l9 7M5.500 9.500V20h13V9.500M10 20v-6h4v6", orcamentos: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5", mais: "M4 7h16M4 12h16M4 17h16", novo: "M12 5v14M5 12h14",
  andamento: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3.500 2", carro: "M4 13l2-5.500A2.500 2.500 0 0 1 8.300 6h7.400A2.500 2.500 0 0 1 18 7.500l2 5.500M4 13h16v5H4zM6 18v2M18 18v2M7.500 15.500h1M15.500 15.500h1",
  servicos: "M14.500 6.500a4 4 0 0 0-5.300 5.300L3.500 17.500l3 3 5.700-5.700a4 4 0 0 0 5.300-5.300l-2.700 2.700-2.500-.500-.500-2.500z", equipe: "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M18 14.500c2.300.800 3.500 2.700 3.500 5.500",
  oficina: "M4 10v10h16V10M3 10l2-6h14l2 6M3 10c0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0 0 3 4.500 3 4.500 0M9.500 20v-5h5v5", cores: "M12 3a9 9 0 1 0 0 18c1.700 0 2-1.200 1.400-2.200-.700-1.300 0-2.800 1.600-2.800H17a4 4 0 0 0 4-4c0-5-4-9-9-9ZM7.500 11.500h.010M10 7.500h.010M15 7.500h.010",
  modulos: "M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM16.750 13.500v6.500M13.500 16.750H20", conta: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.500 20.500c0-4 3.400-6 7.500-6s7.500 2 7.500 6",
  ajuda: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9.500 9.500a2.500 2.500 0 1 1 3.600 2.200c-.800.400-1.100.900-1.100 1.800M12 16.800h.010", guia: "M9 5H6a1 1 0 0 0-1 1v14h14V6a1 1 0 0 0-1-1h-3M9 3.500h6v3H9zM8.500 13.500l2.300 2.300 4.700-4.800",
  lixeira: "M4.500 7h15M9 7V4h6v3M6.500 7l1 13h9l1-13M10 11v5.500M14 11v5.500", sair: "M14 4H5v16h9M10 12h10M16.500 8.500 20 12l-3.500 3.500", baixar: "M12 4v11M7.500 11 12 15.500 16.500 11M5 19.500h14", camera: "M4 8h3.500L9 5.500h6L16.500 8H20v11H4zM12 16.500a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600Z", certo: "M5 12.500l4.500 4.500L19 7.500", seta: "M9 5l7 7-7 7",
} as const;
export type NomeIcone = keyof typeof TRACOS;
export const Icone = ({ nome, className = "size-6", grosso }: { nome: NomeIcone; className?: string; grosso?: boolean }) => (
  <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth={grosso ? 2.8 : 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={TRACOS[nome]} /></svg>
);
