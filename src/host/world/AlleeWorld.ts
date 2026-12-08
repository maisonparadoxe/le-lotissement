// L'allée des Tilleuls en 2,5D (Three.js) : décor en maquette, figurines de
// papier, lumière de jour, de soir et de nuit. Repris de la maquette validée
// (prototypes/maquette-hd2d.html). L'héroïne s'y déplace à la manette du
// téléphone ; l'écran signale au moteur le lieu dont elle est proche.

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { HorizontalTiltShiftShader } from 'three/examples/jsm/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/examples/jsm/shaders/VerticalTiltShiftShader.js';
import type { CharId } from '../../../shared/types.ts';
import { figurineAlban, figurineAliceDos, figurineAliceFace, figurineBeatrice } from './figurines.ts';

export type Moment = 'jour' | 'soir' | 'nuit';

export interface WorldSpot {
  id: string;
  label: string;
  x: number;
  z: number;
}

/** Personnage posé dans le décor : à une place fixe, ou à côté de l'héroïne. */
export interface WorldActor {
  id: CharId;
  x?: number;
  z?: number;
}

// Où l'héroïne peut marcher : l'allée, les trottoirs et le bas-côté avant les haies.
const ZONE = { x0: -18.5, x1: 18.5, z0: -1.15, z1: 3.6 };
const VITESSE = 3.4;
const RAYON_LIEU = 1.9;

interface Figurine {
  g: THREE.Group;
  m: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  depth: THREE.MeshDepthMaterial;
  phase: number;
  sens: number;
}

const GRADE = {
  uniforms: { tDiffuse: { value: null }, nuit: { value: 0 }, soir: { value: 0 }, temps: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float nuit; uniform float soir; uniform float temps; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      vec3 jour = mix(vec3(l), c, 1.18) * vec3(1.04, 1.0, 0.93);
      jour = mix(jour, jour * vec3(1.12, 0.9, 0.74), soir);
      // nuit : encre bleutée ; seuls le bordeaux et la lumière chaude gardent leur couleur
      float rouge = smoothstep(0.02, 0.10, c.r - max(c.g, c.b) * 1.35) * step(c.g, c.b * 1.1);
      float chaud = smoothstep(0.75, 1.2, l) * smoothstep(0.05, 0.25, c.r - c.b);
      vec3 mono = vec3(smoothstep(0.015, 0.8, l)) * vec3(0.76, 0.84, 1.0);
      vec3 n = mix(mono, c * vec3(1.15, 0.95, 0.9), chaud);
      n = mix(n, c * (0.5 / max(c.r, 0.02)), clamp(rouge * 1.3, 0.0, 1.0));
      vec3 col = mix(jour, n, nuit);
      vec2 d = vUv - 0.5; col *= 1.0 - dot(d, d) * mix(0.55, 1.4, nuit);
      col += (hash(vUv * 900.0 + temps) - 0.5) * mix(0.025, 0.045, nuit);
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export class AlleeWorld {
  onNear: (spot: string | null) => void = () => {};
  onArrive: (spot: string) => void = () => {};

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 300);
  private composer: EffectComposer;
  private grade: ShaderPass;
  private bloom: UnrealBloomPass;
  private tiltH: ShaderPass;
  private tiltV: ShaderPass;
  private rampe: THREE.DataTexture;
  private encreMat = new THREE.MeshBasicMaterial({ color: 0x15100f, side: THREE.BackSide });
  private ciel!: THREE.HemisphereLight;
  private soleil!: THREE.DirectionalLight;
  private fenetres: { mat: THREE.MeshToonMaterial; lit: boolean }[] = [];
  private lanternes: { mat: THREE.MeshToonMaterial; l: THREE.PointLight }[] = [];
  private eau!: THREE.MeshToonMaterial;
  private verre!: THREE.MeshToonMaterial;
  private lumPiscine!: THREE.PointLight;
  private figurines = new Map<string, Figurine>();
  private vuesAlice: Record<'dos' | 'face', THREE.CanvasTexture>;
  private vueAlice: 'dos' | 'face' = 'dos';
  private label: HTMLDivElement;
  private ro: ResizeObserver;
  private raf = 0;
  private horloge = new THREE.Clock();
  private calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private cible = new THREE.Vector3(0, 0.2, -1.6);
  private touches = new Set<string>();
  private onKeyDown = (e: KeyboardEvent) => this.cle(e, true);
  private onKeyUp = (e: KeyboardEvent) => this.cle(e, false);

  private moment: Moment = 'jour';
  private nuitVal = 0;
  private soirVal = 0;
  private alice = { x: -12, z: 1.2, visible: false, marche: false };
  private pad = { x: 0, z: 0 };
  private but: { x: number; z: number; spot?: string } | null = null;
  private spots: WorldSpot[] = [];
  private explorer = false;
  private proche: string | null = null;
  private acteurs: WorldActor[] = [];
  private regard: [number, number] = [2, -1.6];

  constructor(private container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.className = 'world-canvas';
    container.prepend(this.renderer.domElement);

    this.label = document.createElement('div');
    this.label.className = 'world-label';
    this.label.hidden = true;
    container.appendChild(this.label);

    this.rampe = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
    this.rampe.minFilter = this.rampe.magFilter = THREE.NearestFilter;
    this.rampe.needsUpdate = true;

    this.construire();
    const alice = this.figurine('alice', figurineAliceDos(), 2.35);
    this.vuesAlice = { dos: alice.mat.map as THREE.CanvasTexture, face: this.texture(figurineAliceFace()) };
    alice.g.visible = false;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.grade = new ShaderPass(GRADE);
    this.composer.addPass(this.grade);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(512, 288), 0.18, 0.5, 0.82);
    this.composer.addPass(this.bloom);
    this.tiltH = new ShaderPass(HorizontalTiltShiftShader);
    this.tiltV = new ShaderPass(VerticalTiltShiftShader);
    this.tiltH.uniforms.r.value = this.tiltV.uniforms.r.value = 0.6;
    this.composer.addPass(this.tiltH);
    this.composer.addPass(this.tiltV);
    this.composer.addPass(new OutputPass());

    this.ro = new ResizeObserver(() => this.taille());
    this.ro.observe(container);
    this.taille();
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.setMoment('jour');
    this.boucle();
  }

  // ── Réglages depuis la scène en cours
  setMoment(m: Moment) {
    this.moment = m;
    const nuit = m === 'nuit';
    const soir = m === 'soir';
    const fond = nuit ? 0x0b0d14 : soir ? 0xe7b98c : 0xbfd3df;
    this.scene.background = new THREE.Color(fond);
    this.scene.fog = new THREE.Fog(fond, nuit ? 22 : 40, nuit ? 60 : 110);
    this.ciel.intensity = nuit ? 0.12 : soir ? 0.8 : 1.2;
    this.ciel.color.set(nuit ? 0x7d8db8 : soir ? 0xffd9b0 : 0xfff4dd);
    this.soleil.intensity = nuit ? 0.22 : soir ? 1.7 : 2.6;
    this.soleil.color.set(nuit ? 0x8fa3d6 : soir ? 0xffb070 : 0xfff0d6);
    this.soleil.position.set(nuit ? 10 : soir ? 22 : -14, nuit ? 20 : soir ? 7 : 20, 12);
    for (const { mat, l } of this.lanternes) {
      mat.emissiveIntensity = nuit ? 1.3 : soir ? 0.6 : 0;
      l.intensity = nuit ? 9 : soir ? 3 : 0;
    }
    for (const f of this.fenetres) f.mat.emissiveIntensity = f.lit ? (nuit ? 1.6 : soir ? 0.7 : 0) : 0;
    this.eau.emissiveIntensity = nuit ? 1.1 : 0.15;
    this.verre.emissiveIntensity = nuit ? 0.8 : 0.1;
    this.lumPiscine.intensity = nuit ? 18 : 0;
    this.bloom.strength = nuit ? 0.5 : 0.18;
    for (const f of this.figurines.values()) f.mat.color.set(nuit ? 0xd0d0d0 : 0xffffff);
  }

  /** L'héroïne est-elle dans l'allée ? (Pas la nuit, où elle observe depuis chez elle.) */
  setAlice(visible: boolean) {
    this.alice.visible = visible;
    const f = this.figurines.get('alice')!;
    f.g.visible = visible;
  }

  /** Les autres personnages présents dans le décor. */
  setActeurs(acteurs: WorldActor[]) {
    this.acteurs = acteurs;
    const presents = new Set(acteurs.map((a) => a.id));
    for (const [id, f] of this.figurines) if (id !== 'alice') f.g.visible = presents.has(id as CharId);
    let cote = -1;
    for (const a of acteurs) {
      const f = this.figurines.get(a.id) ?? this.creerActeur(a.id);
      if (!f) continue;
      f.g.visible = true;
      if (a.x !== undefined && a.z !== undefined) f.g.position.set(a.x, 0, a.z);
      else {
        // à côté de l'héroïne, comme quelqu'un qui vient à sa rencontre
        f.g.position.set(this.borne(this.alice.x + cote * 1.7, this.alice.z - 0.3).x, 0, this.alice.z - 0.3);
        cote = -cote;
      }
    }
  }

  /** Les lieux d'exploration ; vide quand on ne peut pas se déplacer. */
  setExploration(spots: WorldSpot[]) {
    this.spots = spots;
    this.explorer = spots.length > 0;
    if (!this.explorer) {
      this.but = null;
      this.pad = { x: 0, z: 0 };
      this.signaler(null);
    }
  }

  /** Où regarder quand l'héroïne n'est pas là. */
  setRegard(x: number, z: number) {
    this.regard = [x, z];
  }

  setPad(x: number, z: number) {
    if (!this.explorer) return;
    this.pad = { x: Math.max(-1, Math.min(1, x)), z: Math.max(-1, Math.min(1, z)) };
    if (x || z) this.but = null;
  }

  /** L'héroïne va d'elle-même jusqu'au lieu choisi (raccourci « Lieux »). */
  allerA(spotId: string) {
    const sp = this.spots.find((s) => s.id === spotId);
    if (!sp || !this.explorer) return;
    const dx = this.alice.x - sp.x;
    const dz = this.alice.z - sp.z;
    const d = Math.hypot(dx, dz) || 1;
    this.but = { ...this.borne(sp.x + (dx / d) * 1.1, sp.z + (dz / d) * 1.1), spot: sp.id };
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.composer.dispose();
    this.renderer.dispose();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        for (const m of [o.material].flat()) {
          (m as THREE.MeshBasicMaterial).map?.dispose();
          m.dispose();
        }
      }
    });
    this.renderer.domElement.remove();
    this.label.remove();
  }

  // ── Construction du décor
  private toon(color: number, opts: THREE.MeshToonMaterialParameters = {}) {
    return new THREE.MeshToonMaterial({ color, gradientMap: this.rampe, ...opts });
  }

  private piece(
    geom: THREE.BufferGeometry,
    color: number,
    pos: [number, number, number],
    opts: { mat?: THREE.Material; rot?: [number, number, number]; scale?: [number, number, number]; shadow?: boolean; outline?: boolean; trait?: number } = {},
  ) {
    const m = new THREE.Mesh(geom, opts.mat ?? this.toon(color));
    m.position.set(...pos);
    if (opts.rot) m.rotation.set(...opts.rot);
    if (opts.scale) m.scale.set(...opts.scale);
    m.castShadow = opts.shadow !== false;
    m.receiveShadow = true;
    if (opts.outline !== false) {
      // contour d'encre : une coque retournée, légèrement plus grande
      const o = new THREE.Mesh(geom, this.encreMat);
      o.scale.setScalar(1 + (opts.trait ?? 0.04));
      m.add(o);
    }
    this.scene.add(m);
    return m;
  }

  private construire() {
    const boite = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
    const plat = (w: number, d: number, color: number, pos: [number, number, number]) =>
      this.piece(new THREE.PlaneGeometry(w, d), color, pos, { rot: [-Math.PI / 2, 0, 0], outline: false, shadow: false });
    plat(120, 80, 0x7aa35a, [0, 0, -10]);
    plat(60, 3.4, 0xd9c7a2, [0, 0.01, 0.4]);
    plat(60, 0.5, 0xbfb6a6, [0, 0.02, -1.55]);
    plat(60, 0.5, 0xbfb6a6, [0, 0.02, 2.35]);

    const maison = (o: { x: number; z: number; w?: number; h?: number; d?: number; mur: number; toit: number; volets?: number; toitPlat?: boolean; allumees?: number[] }) => {
      const { x, z, w = 5.2, h = 3.2, d = 4.2, mur, toit, volets, toitPlat = false, allumees = [] } = o;
      this.piece(boite(w, h, d), mur, [x, h / 2, z]);
      if (toitPlat) this.piece(boite(w + 0.3, 0.25, d + 0.3), toit, [x, h + 0.12, z]);
      else
        this.piece(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 1.9, 4), toit, [x, h + 0.95, z], {
          rot: [0, Math.PI / 4, 0],
          scale: [w / Math.max(w, d), 1, d / Math.max(w, d)],
          trait: 0.03,
        });
      const cols = toitPlat ? [-1.4, 1.4] : [-1.5, 0, 1.5];
      let i = 0;
      for (const fy of [1.0, 2.35])
        for (const fx of cols) {
          const lit = allumees.includes(i++);
          const mat = this.toon(0x2b3440, { emissive: 0xffc46b, emissiveIntensity: 0 });
          this.piece(boite(toitPlat ? 1.6 : 0.7, 0.8, 0.08), 0, [x + fx, fy, z + d / 2 + 0.03], { mat, trait: 0.08 });
          this.fenetres.push({ mat, lit });
          if (volets) for (const s of [-1, 1]) this.piece(boite(0.32, 0.86, 0.06), volets, [x + fx + s * 0.55, fy, z + d / 2 + 0.05], { trait: 0.08 });
        }
      this.piece(boite(0.9, 1.6, 0.1), 0x4a3a30, [x + (toitPlat ? 0 : -2.1), 0.8, z + d / 2 + 0.04], { trait: 0.06 });
    };
    maison({ x: -7, z: -6.2, mur: 0xf2ead8, toit: 0xb5583c, volets: 0x7f9a7a, allumees: [4] }); // n°11, Béatrice
    maison({ x: 2, z: -6.2, mur: 0xd8d2c4, toit: 0xa45a44, volets: 0x8a8a86, allumees: [3] }); // n°9, Alice
    maison({ x: 11.5, z: -6.8, w: 6.4, h: 3.4, mur: 0xffffff, toit: 0xe8e8e8, toitPlat: true, allumees: [2, 3] }); // n°14, Delaunay
    maison({ x: -15.5, z: -6.4, mur: 0xefe3cf, toit: 0xb86a48, volets: 0xb98a5a });
    for (let k = 0; k < 6; k++) this.piece(new THREE.SphereGeometry(0.16, 8, 6), 0xd8323f, [-8.7 + k * 0.7, 0.25, -3.9], { trait: 0.12 }); // géraniums

    // pavillon de la piscine, au fond
    this.eau = this.toon(0x2fb6b3, { emissive: 0x2fd0cc, emissiveIntensity: 0.15 });
    this.piece(new THREE.PlaneGeometry(5, 2.6), 0, [-2.6, 0.03, -13.5], { mat: this.eau, rot: [-Math.PI / 2, 0, 0], outline: false });
    this.verre = this.toon(0x9fe0dd, { transparent: true, opacity: 0.55, emissive: 0x2fd0cc, emissiveIntensity: 0.1 });
    this.piece(boite(3.2, 2.2, 2.4), 0, [-2.6, 1.1, -16.3], { mat: this.verre });
    this.piece(boite(3.5, 0.18, 2.7), 0x2a2a2e, [-2.6, 2.3, -16.3]);

    const haie = (x: number, z: number, w: number, h = 1.1) => this.piece(boite(w, h, 0.9), 0x3f6b39, [x, h / 2, z], { trait: 0.03 });
    haie(-9.5, -2.6, 4.5);
    haie(-4.4, -2.6, 2.6);
    haie(4.6, -2.6, 2.8);
    haie(9.2, -2.6, 3.6);
    haie(-17, -2.6, 5);
    for (const x of [-14, -6, 2, 10, 18]) haie(x, 4.6, 6.4, 1.3); // premier plan, flou
    const tilleul = (x: number, z: number, s = 1) => {
      this.piece(new THREE.CylinderGeometry(0.16 * s, 0.22 * s, 2.2 * s, 6), 0x5a4030, [x, 1.1 * s, z]);
      for (const [dx, dy, dz, r] of [
        [0, 2.9, 0, 1.15],
        [0.6, 2.5, 0.2, 0.85],
        [-0.6, 2.6, -0.1, 0.9],
        [0.1, 3.5, -0.2, 0.75],
      ])
        this.piece(new THREE.IcosahedronGeometry(r * s, 0), 0x58864a, [x + dx * s, dy * s, z + dz * s], { trait: 0.05 });
    };
    for (const x of [-12.5, -3.2, 6.6, 15.5]) tilleul(x, -1.95);
    tilleul(-19, -12, 1.4);
    tilleul(7, -13.5, 1.5);
    tilleul(18, -12.5, 1.3);
    tilleul(-10, -15, 1.6);
    // portail et plaque de l'entrée
    this.piece(boite(0.8, 1.9, 0.8), 0xcfc4b0, [-20, 0.95, -1.8]);
    this.piece(boite(0.8, 1.9, 0.8), 0xcfc4b0, [-20, 0.95, 2.6]);
    this.piece(boite(0.5, 0.32, 0.05), 0xc9a04a, [-19.58, 1.25, -1.8], { trait: 0.1 });

    const lampadaire = (x: number) => {
      this.piece(new THREE.CylinderGeometry(0.06, 0.08, 3.4, 6), 0x1c1c1f, [x, 1.7, -1.55]);
      const mat = this.toon(0x3a3a3a, { emissive: 0xffc46b, emissiveIntensity: 0 });
      this.piece(boite(0.36, 0.46, 0.36), 0, [x, 3.55, -1.55], { mat, trait: 0.08 });
      const l = new THREE.PointLight(0xffb85c, 0, 9, 1.6);
      l.position.set(x, 3.3, -1.3);
      this.scene.add(l);
      this.lanternes.push({ mat, l });
    };
    for (const x of [-9, 0.5, 8.8]) lampadaire(x);
    this.lumPiscine = new THREE.PointLight(0x3fe0dc, 0, 10, 1.4);
    this.lumPiscine.position.set(-2.6, 1.2, -13.5);
    this.scene.add(this.lumPiscine);

    this.ciel = new THREE.HemisphereLight(0xfff4dd, 0x6f7f55, 1.2);
    this.scene.add(this.ciel);
    this.soleil = new THREE.DirectionalLight(0xfff0d6, 2.6);
    this.soleil.castShadow = true;
    this.soleil.shadow.mapSize.set(2048, 2048);
    Object.assign(this.soleil.shadow.camera, { left: -26, right: 26, top: 22, bottom: -14, near: 1, far: 70 });
    this.soleil.shadow.bias = -0.0005;
    this.scene.add(this.soleil);
  }

  // ── Figurines
  private texture(canvas: HTMLCanvasElement) {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  private figurine(id: string, canvas: HTMLCanvasElement, hauteur: number): Figurine {
    const tex = this.texture(canvas);
    const geo = new THREE.PlaneGeometry((hauteur * canvas.width) / canvas.height, hauteur);
    geo.translate(0, hauteur / 2, 0);
    const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    m.customDepthMaterial = depth;
    const ombre = new THREE.Mesh(
      new THREE.CircleGeometry(hauteur * 0.17, 20),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }),
    );
    ombre.rotation.x = -Math.PI / 2;
    ombre.position.y = 0.03;
    const g = new THREE.Group();
    g.add(m, ombre);
    this.scene.add(g);
    const f = { g, m, mat, depth, phase: Math.random() * 6, sens: 1 };
    this.figurines.set(id, f);
    return f;
  }

  private creerActeur(id: CharId): Figurine | null {
    if (id === 'beatrice') return this.figurine(id, figurineBeatrice(), 2.3);
    if (id === 'alban') return this.figurine(id, figurineAlban(), 2.45);
    return null; // Paul et Monica n'apparaissent pas dans l'allée pour l'instant
  }

  // ── Déplacements
  private cle(e: KeyboardEvent, bas: boolean) {
    const DIRS: Record<string, true> = { ArrowLeft: true, ArrowRight: true, ArrowUp: true, ArrowDown: true };
    if (!DIRS[e.key] || !this.explorer) return;
    if ((e.target as HTMLElement).closest?.('input, textarea')) return;
    e.preventDefault();
    if (bas) this.touches.add(e.key);
    else this.touches.delete(e.key);
    if (bas) this.but = null;
  }

  private borne(x: number, z: number) {
    return { x: Math.min(ZONE.x1, Math.max(ZONE.x0, x)), z: Math.min(ZONE.z1, Math.max(ZONE.z0, z)) };
  }

  private signaler(id: string | null) {
    if (id === this.proche) return;
    this.proche = id;
    this.onNear(id);
  }

  private deplacer(dt: number) {
    const alice = this.figurines.get('alice')!;
    let vx = this.pad.x;
    let vz = this.pad.z;
    if (this.touches.has('ArrowLeft')) vx -= 1;
    if (this.touches.has('ArrowRight')) vx += 1;
    if (this.touches.has('ArrowUp')) vz -= 1;
    if (this.touches.has('ArrowDown')) vz += 1;
    if (!vx && !vz && this.but) {
      const dx = this.but.x - this.alice.x;
      const dz = this.but.z - this.alice.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.06) {
        const spot = this.but.spot;
        this.but = null;
        if (spot) {
          this.signaler(spot);
          this.onArrive(spot);
        }
      } else {
        const k = Math.min(1, d / (VITESSE * dt));
        vx = (dx / d) * k;
        vz = (dz / d) * k;
      }
    }
    const n = Math.hypot(vx, vz);
    this.alice.marche = this.explorer && this.alice.visible && n > 0.05;
    if (!this.alice.marche) return;
    if (n > 1) {
      vx /= n;
      vz /= n;
    }
    let x = this.alice.x + vx * VITESSE * dt;
    let z = this.alice.z + vz * VITESSE * dt;
    // on ne traverse pas les autres personnages
    for (const [id, f] of this.figurines) {
      if (id === 'alice' || !f.g.visible) continue;
      const dx = x - f.g.position.x;
      const dz = z - f.g.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.7) {
        x = f.g.position.x + (dx / (d || 1)) * 0.7;
        z = f.g.position.z + (dz / (d || 1)) * 0.7;
      }
    }
    ({ x: this.alice.x, z: this.alice.z } = this.borne(x, z));
    // la figurine se retourne comme une carte : de dos en s'éloignant, de face en revenant
    const vue = Math.abs(vz) > Math.abs(vx) * 0.6 ? (vz > 0 ? 'face' : 'dos') : this.vueAlice;
    const sens = Math.abs(vx) > 0.05 ? Math.sign(vx) * (vue === 'dos' ? 1 : -1) : alice.sens;
    if (vue !== this.vueAlice) {
      this.vueAlice = vue;
      alice.mat.map = this.vuesAlice[vue];
      alice.depth.map = this.vuesAlice[vue];
      alice.mat.needsUpdate = alice.depth.needsUpdate = true;
      alice.m.scale.x = 0.05 * sens;
    }
    if (sens !== alice.sens) {
      alice.sens = sens;
      alice.m.scale.x = 0.05 * sens;
    }
  }

  private lieuProche(): WorldSpot | null {
    if (!this.explorer || !this.alice.visible) return null;
    let best: WorldSpot | null = null;
    let d0 = RAYON_LIEU;
    for (const sp of this.spots) {
      const d = Math.hypot(sp.x - this.alice.x, sp.z - this.alice.z);
      if (d < d0) {
        best = sp;
        d0 = d;
      }
    }
    return best;
  }

  // ── Rendu
  private taille() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.tiltH.uniforms.h.value = 2.2 / w;
    this.tiltV.uniforms.v.value = 2.2 / h;
  }

  private boucle = () => {
    const dt = Math.min(this.horloge.getDelta(), 0.05);
    const t = this.horloge.elapsedTime;
    this.deplacer(dt);
    const alice = this.figurines.get('alice')!;
    alice.g.position.set(this.alice.x, 0, this.alice.z);

    // la caméra suit l'héroïne, ou regarde entre elle et son interlocuteur
    let fx = this.alice.visible ? this.alice.x : this.regard[0];
    let fz = this.alice.visible ? this.alice.z : this.regard[1];
    const autres = this.acteurs.map((a) => this.figurines.get(a.id)).filter((f): f is Figurine => !!f && f.g.visible);
    if (autres.length && !this.explorer) {
      for (const f of autres) {
        fx += f.g.position.x;
        fz += f.g.position.z;
      }
      fx /= autres.length + 1;
      fz /= autres.length + 1;
    }
    this.cible.x += (Math.min(12, Math.max(-12, fx)) - this.cible.x) * 0.06;
    this.cible.z += (-1.6 + fz * 0.25 - this.cible.z) * 0.06;
    const derive = this.calme ? 0 : Math.sin(t * 0.15) * 0.3;
    this.camera.position.set(this.cible.x + derive, 7.2, this.cible.z + 15.5);
    this.camera.lookAt(this.cible);

    for (const f of this.figurines.values()) {
      f.m.rotation.y = Math.atan2(this.camera.position.x - f.g.position.x, this.camera.position.z - f.g.position.z);
      f.m.rotation.z = this.calme ? 0 : Math.sin(t * 1.3 + f.phase) * 0.012;
      f.m.scale.y = this.calme ? 1 : 1 + Math.sin(t * 1.9 + f.phase) * 0.006;
      f.m.position.y = 0;
      f.m.scale.x += (f.sens - f.m.scale.x) * 0.25;
    }
    if (this.alice.marche && !this.calme) {
      alice.m.rotation.z = Math.sin(t * 13) * 0.07;
      alice.m.position.y = Math.abs(Math.sin(t * 13)) * 0.08;
    }

    // étiquette au-dessus du lieu le plus proche
    const sp = this.lieuProche();
    if (!this.but) this.signaler(sp?.id ?? null);
    this.label.hidden = !sp;
    if (sp) {
      const p = new THREE.Vector3(sp.x, 2.75, sp.z).project(this.camera);
      this.label.style.left = `${(p.x + 1) * 50}%`;
      this.label.style.top = `${(1 - p.y) * 50}%`;
      if (this.label.dataset.id !== sp.id) {
        this.label.dataset.id = sp.id;
        this.label.textContent = sp.label;
      }
    }

    const nuit = this.moment === 'nuit' ? 1 : 0;
    const soir = this.moment === 'soir' ? 1 : 0;
    this.nuitVal += (nuit - this.nuitVal) * 0.08;
    this.soirVal += (soir - this.soirVal) * 0.08;
    this.grade.uniforms.nuit.value = this.nuitVal;
    this.grade.uniforms.soir.value = this.soirVal;
    this.grade.uniforms.temps.value = t % 10;
    this.composer.render();
    this.raf = requestAnimationFrame(this.boucle);
  };
}
