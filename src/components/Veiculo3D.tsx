"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Cores } from "@/lib/veiculos/desenho";
import { carro, type Material, type Ponto } from "@/lib/veiculos/geometria";
import type { Categoria } from "@/lib/veiculos/tipos";

const BASE: Record<Material, string> = { lata: "#eceef1", vidro: "#26343f", farol: "#fff4c8", lanterna: "#b3252b", preto: "#24272c", placa: "#dfe2e6" };
type Alvo = { chave: string; malha: THREE.Mesh; base: string };
type Props = { categoria: Categoria; cores: Cores; aoTocar?: (chave: string) => void; aoFalhar: () => void };

/** Pinta os triângulos; várias cores viram faixas diagonais, como no desenho 2D. */
function pintar(a: Alvo, cores: string[] | undefined) {
  const g = a.malha.geometry, pos = g.getAttribute("position"), n = pos.count, dados = new Float32Array(n * 3);
  const lista = (cores?.length ? cores : [a.base]).map((c) => new THREE.Color(c));
  for (let i = 0; i < n; i += 3) {
    let s = 0;
    for (let k = 0; k < 3; k++) s += pos.getX(i + k) + pos.getY(i + k) + (Math.abs(pos.getX(0) - pos.getX(n - 1)) < 30 ? pos.getZ(i + k) : 0);
    const c = lista[lista.length === 1 ? 0 : (((Math.floor(s / 3 / 9) % lista.length) + lista.length) % lista.length)];
    for (let k = 0; k < 3; k++) c.toArray(dados, (i + k) * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(dados, 3));
}

function superficie(m: Ponto[][]) {
  const nu = m.length, nv = m[0].length, g = new THREE.BufferGeometry(), idx: number[] = [];
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(m.flat(2)), 3));
  for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) { const a = i * nv + j; idx.push(a, a + nv, a + 1, a + 1, a + nv, a + nv + 1); }
  g.setIndex(idx); g.computeVertexNormals();
  const solto = g.toNonIndexed(); g.dispose();
  return solto;
}

export default function Veiculo3D({ categoria, cores, aoTocar, aoFalhar }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const cena = useRef<{ alvos: Alvo[]; pedir: () => void; zoom: (f: number) => void; olhar: (a: number, alto?: number) => void } | null>(null);
  const tocar = useRef(aoTocar), falhar = useRef(aoFalhar);
  const [pronto, setPronto] = useState(0);
  useEffect(() => { tocar.current = aoTocar; falhar.current = aoFalhar; });

  useEffect(() => {
    const div = caixa.current!;
    let render: THREE.WebGLRenderer;
    try { render = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { falhar.current(); return; }
    render.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    div.appendChild(render.domElement);
    render.domElement.style.touchAction = "none";
    const c = carro(categoria), mundo = new THREE.Scene(), grupo = new THREE.Group();
    grupo.position.set(-c.L / 2, 0, 0); mundo.add(grupo);
    mundo.add(new THREE.HemisphereLight("#ffffff", "#50555f", 2.1));
    for (const [x, y, z, f] of [[-400, 500, 350, 1.9], [420, 420, -380, 1.3], [0, 260, 600, 0.7]]) { const l = new THREE.DirectionalLight("#ffffff", f); l.position.set(x, y, z); mundo.add(l); }
    const descartar: { dispose: () => void }[] = [], alvos: Alvo[] = [];
    const lata = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.38, metalness: 0.08 });
    const vidro = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.12, metalness: 0.35 });
    const borracha = new THREE.MeshStandardMaterial({ color: "#1a1c20", roughness: 0.9 }), traco = new THREE.LineBasicMaterial({ color: "#2b2f36" });
    descartar.push(lata, vidro, borracha, traco);
    const somar = (chave: string | null, g: THREE.BufferGeometry, base: string, mat: THREE.Material) => {
      const malha = new THREE.Mesh(g, mat); malha.userData.chave = chave; grupo.add(malha); descartar.push(g);
      const alvo = { chave: chave ?? "", malha, base }; pintar(alvo, undefined); if (chave) alvos.push(alvo);
      return malha;
    };
    for (const q of c.paineis) {
      somar(q.decorativo ? null : q.chave, superficie(q.malha), BASE[q.material], q.material === "vidro" ? vidro : lata);
      const u = q.malha.length - 1, v = q.malha[0].length - 1;
      const borda = [...q.malha.map((l) => l[0]), ...q.malha[u], ...q.malha.map((l) => l[v]).reverse(), ...[...q.malha[0]].reverse()];
      const g = new THREE.BufferGeometry().setFromPoints(borda.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      descartar.push(g); grupo.add(new THREE.LineLoop(g, traco));
    }
    const caixaEscura = (x0: number, x1: number, y0: number, y1: number, w: number) => {
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, w); descartar.push(g);
      const m = new THREE.Mesh(g, borracha); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); grupo.add(m);
    };
    const [rf, rt] = [c.rodas[0], c.rodas[1]];
    caixaEscura(14, c.L - 14, c.piso + 2, c.piso + 14, c.W * 0.72);
    caixaEscura(rf.x - 40, rt.x + 30, c.piso + 10, Math.min(c.piso + 38, c.H * 0.42), c.W * 0.6);
    for (const r of c.rodas) {
      const pneu = new THREE.CylinderGeometry(r.raio, r.raio, 20, 40).rotateX(Math.PI / 2).toNonIndexed();
      const aro = new THREE.CylinderGeometry(r.raio * 0.68, r.raio * 0.68, 21.5, 32).rotateX(Math.PI / 2).toNonIndexed();
      const m = somar(null, pneu, "#1a1c20", lata); m.userData.chave = r.chave; m.position.set(r.x, r.y, r.z);
      somar(r.chave, aro, "#c5c9d0", lata).position.set(r.x, r.y, r.z);
      for (let k = 0; k < 5; k++) {
        const g = new THREE.BoxGeometry(r.raio * 0.2, r.raio * 0.34, 22.5); descartar.push(g);
        const b = new THREE.Mesh(g, borracha), a = (k / 5) * 2 * Math.PI;
        b.position.set(r.x + Math.cos(a) * r.raio * 0.42, r.y + Math.sin(a) * r.raio * 0.42, r.z); b.rotation.z = a - Math.PI / 2; b.userData.chave = r.chave; grupo.add(b);
      }
    }
    for (const e of c.espelhos) {
      const g = new THREE.SphereGeometry(1, 20, 14).scale(e.r[0], e.r[1], e.r[2]).toNonIndexed();
      somar(e.chave, g, BASE.lata, lata).position.set(...e.c);
    }
    const sombra = new THREE.CircleGeometry(1, 48), matSombra = new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.35 });
    const s = new THREE.Mesh(sombra, matSombra); s.rotation.x = -Math.PI / 2; s.scale.set(c.L * 0.56, c.W * 0.72, 1); mundo.add(s); descartar.push(sombra, matSombra);

    const camera = new THREE.PerspectiveCamera(32, 1, 10, 6000), controles = new OrbitControls(camera, render.domElement);
    controles.target.set(0, c.H * 0.42, 0); controles.enablePan = false; controles.minDistance = c.L * 0.8; controles.maxDistance = c.L * 4; controles.maxPolarAngle = Math.PI * 0.495;
    let quadro = 0;
    const pedir = () => { if (!quadro) quadro = requestAnimationFrame(() => { quadro = 0; render.render(mundo, camera); }); };
    controles.addEventListener("change", pedir);
    let dist = c.L * 2;
    const olhar = (ang: number, alto = 0.3) => { camera.position.set(-Math.cos(ang) * dist * Math.cos(alto), c.H * 0.42 + Math.sin(alto) * dist, Math.sin(ang) * dist * Math.cos(alto)); controles.update(); pedir(); };
    let primeira = true;
    const medir = () => {
      const w = div.clientWidth, h = div.clientHeight; if (!w || !h) return;
      render.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
      if (primeira) { primeira = false; dist = Math.max(c.L * 1.15 / Math.tan(THREE.MathUtils.degToRad(16)) / 2 / Math.min(1.55, camera.aspect), c.L * 1.3); controles.maxDistance = dist * 1.6; olhar(0.72); }
      pedir();
    };
    const obs = new ResizeObserver(medir); obs.observe(div); medir();
    const zoom = (f: number) => {
      const v = camera.position.clone().sub(controles.target); v.setLength(Math.min(controles.maxDistance, Math.max(controles.minDistance, v.length() * f)));
      camera.position.copy(controles.target).add(v); controles.update(); pedir();
    };
    let inicio: [number, number] | null = null;
    const desce = (e: PointerEvent) => { inicio = e.isPrimary ? [e.clientX, e.clientY] : null; };
    const sobe = (e: PointerEvent) => {
      if (!inicio || Math.hypot(e.clientX - inicio[0], e.clientY - inicio[1]) > 7 || !tocar.current) return;
      const r = render.domElement.getBoundingClientRect(), raio = new THREE.Raycaster();
      raio.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      const achado = raio.intersectObjects(grupo.children, false).find((i) => (i.object as THREE.Mesh).isMesh && i.object.userData.chave !== undefined && i.object.userData.chave !== null);
      if (achado) tocar.current(achado.object.userData.chave as string);
    };
    render.domElement.addEventListener("pointerdown", desce); render.domElement.addEventListener("pointerup", sobe);
    cena.current = { alvos, pedir, zoom, olhar }; setPronto((n) => n + 1);
    return () => {
      cancelAnimationFrame(quadro); obs.disconnect(); controles.dispose(); descartar.forEach((d) => d.dispose()); render.dispose(); render.domElement.remove(); cena.current = null;
    };
  }, [categoria]);

  useEffect(() => { cena.current?.alvos.forEach((a) => pintar(a, cores[a.chave])); cena.current?.pedir(); }, [cores, pronto]);

  const botao = "grid size-11 place-items-center rounded-xl border border-white/30 bg-black/50 text-lg font-bold text-white";
  return (
    <div className="relative overflow-hidden rounded-2xl bg-linear-to-b from-[#34373e] to-[#111214]">
      <div ref={caixa} className="h-72 w-full sm:h-96" role="img" aria-label="Modelo 3D do veículo. Arraste para girar." />
      <div className="absolute right-2 top-2 flex flex-col gap-2">
        <button type="button" className={botao} aria-label="Aproximar" onClick={() => cena.current?.zoom(0.8)}>+</button>
        <button type="button" className={botao} aria-label="Afastar" onClick={() => cena.current?.zoom(1.25)}>−</button>
      </div>
      <div className="flex justify-center gap-2 overflow-x-auto px-2 pb-3">
        {([["Diagonal", 0.72], ["Esquerda", Math.PI / 2], ["Direita", -Math.PI / 2], ["Frente", 0], ["Traseira", Math.PI]] as const).map(([n, a]) => (
          <button key={n} type="button" className="min-h-11 rounded-full border border-white/30 px-3 text-sm font-medium text-white" onClick={() => cena.current?.olhar(a, a === 0.72 ? 0.3 : 0.12)}>{n}</button>
        ))}
      </div>
    </div>
  );
}
