"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Cores } from "@/lib/veiculos/desenho";
import { carro, type Material, type Ponto } from "@/lib/veiculos/geometria";
import type { Categoria } from "@/lib/veiculos/tipos";

const BASE: Record<Material, string> = { lata: "#e9ecef", vidro: "#0d151c", farol: "#e8f0f6", lanterna: "#a5121b", preto: "#16181c", placa: "#e6e8eb", cromo: "#9aa1ab" };
type Tinta = { quantas: { value: number }; tons: { value: THREE.Color[] } };
type Alvo = { chave: string; tinta: Tinta; base: string };
type Props = { categoria: Categoria; cores: Cores; aoTocar?: (chave: string) => void; aoFalhar: () => void };

/** Material cuja cor pode ser única ou em faixas diagonais nítidas, como no desenho 2D. */
function material(base: string, op: THREE.MeshPhysicalMaterialParameters): [THREE.MeshPhysicalMaterial, Tinta] {
  const tinta: Tinta = { quantas: { value: 1 }, tons: { value: Array.from({ length: 6 }, () => new THREE.Color(base)) } };
  const m = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2, ...op });
  m.onBeforeCompile = (s) => {
    s.uniforms.quantas = tinta.quantas; s.uniforms.tons = tinta.tons;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLocal;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocal = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vLocal;\nuniform int quantas;\nuniform vec3 tons[6];")
      .replace("#include <color_fragment>", `int qual = 0;
        if (quantas > 1) qual = int(mod(floor((vLocal.x + vLocal.y + vLocal.z * 0.6) / 8.0), float(quantas)));
        for (int i = 0; i < 6; i++) if (i == qual) diffuseColor.rgb = tons[i];`);
  };
  m.customProgramCacheKey = () => "faixas";
  return [m, tinta];
}
function pintar(a: Alvo, cores: string[] | undefined) {
  const l = (cores?.length ? cores : [a.base]).slice(0, 6);
  a.tinta.quantas.value = l.length; l.forEach((c, i) => a.tinta.tons.value[i].set(c));
}

function superficie(m: Ponto[][]) {
  const nu = m.length, nv = m[0].length, g = new THREE.BufferGeometry(), idx: number[] = [];
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(m.flat(2)), 3));
  for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) { const a = i * nv + j; idx.push(a, a + nv, a + 1, a + 1, a + nv, a + nv + 1); }
  g.setIndex(idx); g.computeVertexNormals();
  return g;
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
    const pmrem = new THREE.PMREMGenerator(render), sala = new RoomEnvironment(), reflexo = pmrem.fromScene(sala, 0.03);
    mundo.environment = reflexo.texture; mundo.environmentIntensity = 0.42; pmrem.dispose(); sala.dispose();
    render.toneMapping = THREE.NeutralToneMapping; render.toneMappingExposure = 0.95;
    for (const [x, y, z, f] of [[-400, 500, 350, 1.35], [420, 420, -380, 0.8], [0, 260, 600, 0.45]]) { const l = new THREE.DirectionalLight("#ffffff", f); l.position.set(x, y, z); mundo.add(l); }
    const descartar: { dispose: () => void }[] = [reflexo], alvos: Alvo[] = [];
    const TIPO: Record<Material, THREE.MeshPhysicalMaterialParameters> = {
      lata: { roughness: 0.42, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 }, vidro: { roughness: 0.05, metalness: 0.2, clearcoat: 1 },
      farol: { roughness: 0.08, metalness: 0.35, clearcoat: 1 }, lanterna: { roughness: 0.15, clearcoat: 1 }, preto: { roughness: 0.75 }, placa: { roughness: 0.6 }, cromo: { roughness: 0.25, metalness: 0.8 },
    };
    const borracha = new THREE.MeshStandardMaterial({ color: "#131518", roughness: 0.92 }), traco = new THREE.LineBasicMaterial({ color: "#15181d" }), vinco = new THREE.LineBasicMaterial({ color: "#59606b", transparent: true, opacity: 0.5 });
    descartar.push(borracha, traco, vinco);
    const somar = (chave: string | null, g: THREE.BufferGeometry, tipo: Material, base = BASE[tipo]) => {
      const [mat, tinta] = material(base, TIPO[tipo]), malha = new THREE.Mesh(g, mat); malha.userData.chave = chave; grupo.add(malha); descartar.push(g, mat);
      const alvo = { chave: chave ?? "", tinta, base }; pintar(alvo, undefined); if (chave) alvos.push(alvo);
      return malha;
    };
    const linha = (pts: Ponto[], fechada: boolean, m: THREE.LineBasicMaterial) => {
      const g = new THREE.BufferGeometry().setFromPoints(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))); descartar.push(g);
      grupo.add(fechada ? new THREE.LineLoop(g, m) : new THREE.Line(g, m));
    };
    for (const q of c.paineis) {
      somar(q.decorativo ? null : q.chave, superficie(q.malha), q.material);
      const u = q.malha.length - 1, v = q.malha[0].length - 1;
      linha([...q.malha.map((l) => l[0]), ...q.malha[u], ...q.malha.map((l) => l[v]).reverse(), ...[...q.malha[0]].reverse()], true, traco);
    }
    for (const l of c.linhas) linha(l.pts, false, vinco);
    const caixaEscura = (x0: number, x1: number, y0: number, y1: number, w: number) => {
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, w); descartar.push(g);
      const m = new THREE.Mesh(g, borracha); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); grupo.add(m);
    };
    const [rf, rt] = [c.rodas[0], c.rodas[1]];
    caixaEscura(14, c.L - 14, c.piso + 2, c.piso + 14, c.W * 0.72);
    caixaEscura(rf.x - 40, rt.x + 30, c.piso + 10, Math.min(c.piso + 38, c.H * 0.42), c.W * 0.6);
    for (const r of c.rodas) {
      const fora = Math.sign(r.z), face = r.z + fora * 10.5, pneu = new THREE.TorusGeometry(r.raio * 0.83, r.raio * 0.19, 14, 48).scale(1, 1, 1.75);
      const mp = new THREE.Mesh(pneu, borracha); mp.position.set(r.x, r.y, r.z); mp.userData.chave = r.chave; grupo.add(mp); descartar.push(pneu);
      const fundo = new THREE.CylinderGeometry(r.raio * 0.74, r.raio * 0.74, 14, 40).rotateX(Math.PI / 2);
      const mf = new THREE.Mesh(fundo, borracha); mf.position.set(r.x, r.y, r.z); mf.userData.chave = r.chave; grupo.add(mf); descartar.push(fundo);
      somar(r.chave, new THREE.TorusGeometry(r.raio * 0.69, r.raio * 0.045, 10, 48), "cromo", "#c9ced6").position.set(r.x, r.y, face - fora * 1.5);
      for (let k = 0; k < 5; k++) for (const lado of [-1, 1]) {
        const a = (k / 5) * 2 * Math.PI + Math.PI / 2, g = new THREE.BoxGeometry(r.raio * 0.6, r.raio * 0.085, 3);
        const b = somar(r.chave, g, "cromo", "#c9ced6"), d = a + lado * 0.17;
        b.position.set(r.x + Math.cos(d) * r.raio * 0.38, r.y + Math.sin(d) * r.raio * 0.38, face - fora * 2.5); b.rotation.z = a - lado * 0.02;
      }
      const cubo = somar(r.chave, new THREE.CylinderGeometry(r.raio * 0.13, r.raio * 0.15, 4, 24).rotateX(Math.PI / 2), "cromo", "#aab0ba"); cubo.position.set(r.x, r.y, face - fora * 2);
    }
    for (const e of c.espelhos) somar(e.chave, new THREE.SphereGeometry(1, 24, 16).scale(e.r[0], e.r[1], e.r[2]), "lata").position.set(...e.c);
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
      <div ref={caixa} className="h-72 w-full sm:h-96 lg:h-[28rem]" role="img" aria-label="Modelo 3D do veículo. Arraste para girar." />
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
