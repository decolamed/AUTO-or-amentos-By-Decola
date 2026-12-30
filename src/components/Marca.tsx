const Carro = ({ className }: { className: string }) => (
  <svg viewBox="0 0 120 52" aria-hidden className={className} fill="none" stroke="#ff2a32" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 22 34 7Q36 4 40 4H80Q84 4 86 7L98 22" /><path d="M22 22Q10 24 10 34V42H110V34Q110 24 98 22Z" /><path d="M22 31 38 34M98 31 82 34M48 35H72M18 42V48M102 42V48" />
  </svg>
);
export function Marca({ grande, compacta }: { grande?: boolean; compacta?: boolean }) {
  return (
    <div className={grande ? "text-center" : "flex items-center gap-2.5"}>
      <Carro className={grande ? "mx-auto w-28" : "w-11 shrink-0"} />
      <p className={`font-titulo font-extrabold uppercase italic leading-[.9] text-white ${grande ? "mt-3 text-5xl" : "text-lg"} ${compacta ? "hidden lg:block" : ""}`}>Auto{grande ? <br /> : " "}Orçamentos</p>
    </div>
  );
}
