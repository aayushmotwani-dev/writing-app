import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

// The typewriter on the desk. The model comes from models/typewriter.py, where one unit is 10 cm.
// Every key, type bar and the carriage is its own part, so typing moves the same pieces as on a real machine.

export const FINISHES = {
  ivory: { name: "Ivory", shell: 0xe4d8bf, cap: 0xf1e9d8, legend: 0x26221d, accent: 0xd8451c, metal: 0xc99a4b, plate: 0x3a342c, rough: 0.42 },
  graphite: { name: "Graphite", shell: 0x33353a, cap: 0x17181a, legend: 0xf0e8d8, accent: 0xf0602a, metal: 0xb9bcc2, plate: 0xd9d4c8, rough: 0.5 },
  vermilion: { name: "Vermilion", shell: 0xc4351a, cap: 0xf3ead9, legend: 0x2a1a14, accent: 0x1d1d1f, metal: 0xe0dcd2, plate: 0xf6eadb, rough: 0.34 },
  jaipur: { name: "Jaipur", shell: 0x1b4d63, cap: 0xf4e6cf, legend: 0x16394a, accent: 0xe0653a, metal: 0xd9a441, plate: 0xe9c27a, rough: 0.3 },
} as const;
export type FinishId = keyof typeof FINISHES;

export const INKS = ["#1d1a17", "#b3261a", "#1f4e79"];

const COLUMNS = 34;            // characters on one line
const PITCH = 0.056;           // width of one character
const LINE = 0.122;            // height of one line
const PAPER = { w: 2.1, h: 2.97 };
const LEFT = (PAPER.w - COLUMNS * PITCH) / 2;
const PX = 1024 / PAPER.w;     // pixels of the paper picture per unit
const NAMES: Record<string, string> = { "-": "Minus", ";": "Semicolon", "'": "Quote", ",": "Comma", ".": "Period", "/": "Slash", " ": "Space", "\n": "Enter", "\t": "Tab", "\b": "Backspace" };
// Characters that share a key with another one
const SHARED: Record<string, string> = { "!": "1", "@": "2", "#": "3", "₹": "4", "$": "4", "%": "5", "^": "6", "&": "7", "*": "8", "(": "9", ")": "0", ":": ";", '"': "'", "?": "/", "–": "-", "—": "-", _: "-", "’": "'" };
const KEY_CHARS = Object.fromEntries(Object.entries(NAMES).map(([char, name]) => [name, char]));

const ease = (from: number, to: number, speed: number, dt: number) => to + (from - to) * Math.exp(-speed * dt);

export interface MachineEvents {
  onKey: (char: string) => void;
  onReturn: () => void;
  onLamp: () => void;
  onInk: () => void;
  onPaper: () => void;
}

interface Line { text: string; ink: string; bold?: boolean }

/** A room with soft boxes. Everything shiny reflects it. */
function studio(renderer: THREE.WebGLRenderer, light: boolean) {
  const room = new THREE.Scene();
  const panel = (w: number, h: number, x: number, y: number, z: number, power: number, color = 0xffffff) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  room.background = new THREE.Color(light ? 0x9a958c : 0x1c1b1c);
  panel(60, 60, 0, -14, 0, light ? 0.7 : 0.1, 0xfff0dc);
  panel(16, 7, -7, 13, -8, light ? 4 : 5, 0xfff3e2);
  panel(3, 14, 13, 8, -2, light ? 4 : 6, 0xeaf2ff);
  panel(18, 3, 0, 6, 14, light ? 2.4 : 1.8, 0xfff1e0);
  panel(3, 10, -13, 6, 4, light ? 3 : 2.6);
  panel(10, 8, 3, 15, 2, light ? 2.2 : 1.2);
  const maker = new THREE.PMREMGenerator(renderer);
  const map = maker.fromScene(room, 0.02).texture;
  maker.dispose();
  room.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); o.material.dispose(); } });
  return map;
}

function deskShadow() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  // The box itself is drawn outside the picture, only its blurred shadow lands inside
  g.shadowColor = "#000";
  g.shadowOffsetX = 600;
  for (const [blur, alpha, grow] of [[46, 0.75, 6], [18, 0.6, 1], [6, 0.8, -3]]) {
    g.shadowBlur = blur; g.globalAlpha = alpha;
    g.fillRect(70 - grow - 600, 72 - grow, 116 + grow * 2, 108 + grow * 2);
  }
  return new THREE.CanvasTexture(c);
}

export class Machine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(25, 1, 0.5, 60);
  private controls: OrbitControls;
  private key = new THREE.DirectionalLight(0xfff2e2, 2.4);
  private lampLight = new THREE.PointLight(0xffb070, 0, 4);
  private rooms: Partial<Record<"light" | "dark", THREE.Texture>> = {};
  private parts = new Map<string, THREE.Object3D>();
  private materials = new Map<string, THREE.MeshStandardMaterial>();
  private homes = new Map<string, THREE.Vector3>();
  private axes = new Map<string, { axis: THREE.Vector3; swing: number }>();
  private keys = new Map<string, { value: number; hold: number }>();
  private bars = new Map<string, number>();         // seconds since the bar was hit
  private paper: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private paperCanvas = document.createElement("canvas");
  private counterCanvas = document.createElement("canvas");
  private counterTexture: THREE.CanvasTexture;
  private carriage = new THREE.Group();
  private lines: Line[] = [{ text: "", ink: INKS[0] }];
  private ink = 0;
  private inkSlide = 0;
  private x = 0;
  private feed = 0.5;                              // length of paper above the print line
  private roll = 0;
  private lever = 0;
  private spool = 0;
  private ribbon = 0;
  private insert = 0;                              // 0 is no paper, 1 is paper in place
  private wantInsert = 1;
  private queue: (() => void)[] = [];
  private wait = 0;
  private awake = 0;
  private last = 0;
  private frame = 0;
  private moved = true;                            // a part moved, so its shadow did too
  private slow = 0;                                // slow frames in a row
  private visible = true;
  private ready = false;
  private size = { w: 1, h: 1 };
  private home = new THREE.Vector3();
  private returning = false;
  private observer: ResizeObserver;
  private seen: IntersectionObserver;
  // Where the letters meet the paper, and the roller with the sheet on it. Same numbers as in models/typewriter.py
  private print = new THREE.Vector3(0, 1.02, -0.7);
  private radius = 0.194;
  private font = "monospace";

  constructor(private canvas: HTMLCanvasElement, private events: MachineEvents, private calm: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;    // see tick
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    this.key.position.set(-3.4, 6, 3.6);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    Object.assign(this.key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 14 });
    this.key.shadow.bias = -0.0006;
    this.key.shadow.normalBias = 0.012;
    this.key.shadow.radius = 4;
    this.scene.add(this.key, this.lampLight, this.carriage);

    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(7.3, 6.9), new THREE.MeshBasicMaterial({ map: deskShadow(), transparent: true, depthWrite: false, opacity: 0.7 }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    this.scene.add(shadow);

    this.paperCanvas.width = 1024;
    this.paperCanvas.height = Math.round(PAPER.h * PX);
    const map = new THREE.CanvasTexture(this.paperCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    this.paper = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map, roughness: 0.92, side: THREE.DoubleSide }));
    this.paper.castShadow = this.paper.receiveShadow = true;
    this.paper.name = "Paper";
    this.carriage.add(this.paper);

    this.counterCanvas.width = 344;
    this.counterCanvas.height = 92;
    this.counterTexture = new THREE.CanvasTexture(this.counterCanvas);
    this.counterTexture.colorSpace = THREE.SRGBColorSpace;
    this.counterTexture.flipY = false;

    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, { enablePan: false, enableZoom: false, enableDamping: !calm, dampingFactor: 0.08, rotateSpeed: 0.6, minPolarAngle: 0.35, maxPolarAngle: 1.42, minAzimuthAngle: -1.15, maxAzimuthAngle: 1.15 });
    this.controls.target.set(0, 0.66, 0);
    this.controls.addEventListener("change", this.wake);
    this.controls.addEventListener("start", () => { this.returning = false; });
    canvas.style.touchAction = "pan-y";            // one finger up and down still scrolls the page

    canvas.addEventListener("pointerdown", this.down);
    canvas.addEventListener("pointerup", this.up);
    canvas.addEventListener("pointermove", this.hover);
    canvas.addEventListener("dblclick", this.recentre);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas.parentElement!);
    this.seen = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; this.wake(); });
    this.seen.observe(canvas);
  }

  async load() {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const textures = new THREE.TextureLoader();
    const [gltf, ao] = await Promise.all([loader.loadAsync("/desk/typewriter.glb"), textures.loadAsync("/desk/typewriter-ao.webp")]);
    if (this.frame < 0) return;                    // closed while loading
    ao.flipY = false;
    ao.channel = 1;
    const root = gltf.scene;
    root.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = o.receiveShadow = true;
        const m = o.material as THREE.MeshStandardMaterial;
        this.materials.set(m.name, m);
        if (o.geometry.attributes.uv1) { m.aoMap = ao; m.aoMapIntensity = 1; }
      }
    });
    for (const node of [...root.children]) {
      this.parts.set(node.name, node);
      this.homes.set(node.name, node.position.clone());
      const data = node.userData as { axis?: number[]; swing?: number };
      // Blender has z up, three.js has y up
      if (data.axis) this.axes.set(node.name, { axis: new THREE.Vector3(data.axis[0], data.axis[2], -data.axis[1]).normalize(), swing: data.swing ?? 0 });
    }
    for (const name of ["Carriage", "Platen", "Return"]) this.carriage.add(this.parts.get(name)!);
    this.scene.add(root);
    const counter = this.materials.get("counter")!;
    counter.map = this.counterTexture;
    counter.color.set(0xffffff);
    counter.roughness = 0.35;
    this.lampLight.position.copy(this.homes.get("Lamp")!).add(new THREE.Vector3(0, 0.35, 0.1));

    this.font = getComputedStyle(this.canvas).getPropertyValue("--font-typed").trim() || "monospace";
    await document.fonts.load(`40px ${this.font}`).catch(() => {});
    this.ready = true;
    this.resize();
    this.drawPaper();
    this.x = this.carriageTarget();
    this.feed = this.feedTarget();
    if (this.calm) this.insert = this.wantInsert;
    this.wake();
  }

  // ---------- what the page can ask for ----------
  setFinish(id: FinishId) {
    const f = FINISHES[id];
    const set = (name: string, color: number, rough?: number) => { const m = this.materials.get(name); if (m) { m.color.set(color); if (rough !== undefined) m.roughness = rough; } };
    set("shell", f.shell, f.rough);
    set("cap", f.cap); set("legend", f.legend); set("accent", f.accent); set("brass", f.metal); set("wordmark", f.plate);
    this.wake();
  }

  setLight(light: boolean) {
    const id = light ? "light" : "dark";
    this.scene.environment = this.rooms[id] ??= studio(this.renderer, light);
    this.scene.environmentIntensity = light ? 0.85 : 0.72;
    this.key.intensity = light ? 2.6 : 2.1;
    this.lampLight.intensity = light ? 0 : 1.6;
    this.renderer.toneMappingExposure = light ? 1 : 1.02;
    const lamp = this.materials.get("lamp");
    if (lamp) lamp.emissiveIntensity = light ? 0.12 : 2.2;
    this.paper.material.color.set(light ? 0xffffff : 0xf1e8d8);
    this.wake();
  }

  setInk(index: number) { this.ink = index; this.lines[this.lines.length - 1].ink = INKS[index]; this.drawPaper(); this.wake(); }

  setCounter(count: number) {
    const g = this.counterCanvas.getContext("2d")!;
    const { width: w, height: h } = this.counterCanvas;
    const digits = String(Math.min(count, 999999)).padStart(6, "0");
    const cell = w / digits.length;
    g.fillStyle = "#0d0c0b"; g.fillRect(0, 0, w, h);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "600 62px ui-monospace, Consolas, monospace";
    [...digits].forEach((digit, i) => {
      const last = i === digits.length - 1;
      const shade = g.createLinearGradient(0, 0, 0, h);
      const [mid, edge] = last ? ["#e2572c", "#6d2008"] : ["#f3ecdd", "#8d8472"];
      shade.addColorStop(0, edge); shade.addColorStop(0.3, mid); shade.addColorStop(0.7, mid); shade.addColorStop(1, edge);
      g.fillStyle = shade; g.fillRect(i * cell + 2, 0, cell - 4, h);
      g.fillStyle = last ? "#fff6ea" : "#1b1815"; g.fillText(digit, (i + 0.5) * cell, h / 2 + 3);
    });
    this.counterTexture.needsUpdate = true;
    this.wake();
  }

  /** Shows finished text at once, for example the last lines of a book. */
  show(lines: string[]) {
    this.queue = [];
    this.lines = lines.length ? lines.map((text, i) => ({ text, ink: INKS[0], bold: i === 0 })) : [{ text: "", ink: INKS[0] }];
    this.drawPaper();
    this.wake();
  }

  /** Pulls the sheet out and rolls a clean one in. */
  freshSheet() {
    this.queue = [];
    if (this.calm) { this.lines = [{ text: "", ink: INKS[this.ink] }]; this.drawPaper(); this.wake(); return; }
    this.wantInsert = 0;
    this.queue.push(() => {
      this.lines = [{ text: "", ink: INKS[this.ink] }];
      this.drawPaper();
      this.feed = this.feedTarget();
      this.x = this.carriageTarget();
      this.wantInsert = 1;
      this.wait = 0.3;
    });
    this.wait = 0.34;
    this.wake();
  }

  /** Makes the paper say this text. New letters are typed one after the other. */
  write(text: string) {
    const wanted = this.wrap(text);
    this.queue.push(() => {
      const before = this.lines.map((l) => l.text).join("\n");
      const after = wanted.join("\n");
      if (before === after) return;
      const ink = INKS[this.ink];
      this.lines = wanted.map((line, i) => ({ text: line, ink: this.lines[i]?.ink ?? ink }));
      this.drawPaper();
    });
    if (this.calm) this.wait = 0;
    this.wake();
  }

  /** Moves a key and its type bar. */
  press(char: string) {
    const name = this.keyName(char);
    if (!this.parts.has(`K_${name}`)) return;
    if (this.calm) { this.wake(); return; }
    this.keys.set(name, { value: this.keys.get(name)?.value ?? 0, hold: 0.07 });
    if (char !== char.toLowerCase() || char in SHARED) this.keys.set("ShiftL", { value: 0, hold: 0.09 });
    if (this.parts.has(`B_${name}`)) { this.bars.set(`B_${name}`, 0); this.ribbon = 0.09; this.spool += 0.16; }
    if (name === "Enter") this.pull();
    this.wake();
  }

  pull() { this.lever = 1; this.wake(); }

  recentre = () => { this.returning = true; if (this.calm) { this.camera.position.copy(this.home); this.returning = false; this.controls.update(); } this.wake(); };

  /** A picture position for tests: where a part is on the screen. */
  where(name: string) {
    const part = this.parts.get(name);
    if (!part) return null;
    const p = new THREE.Box3().setFromObject(part).getCenter(new THREE.Vector3()).project(this.camera);
    return { x: ((p.x + 1) / 2) * this.size.w, y: ((1 - p.y) / 2) * this.size.h };
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.frame = -1;
    this.observer.disconnect();
    this.seen.disconnect();
    this.controls.dispose();
    for (const [type, fn] of [["pointerdown", this.down], ["pointerup", this.up], ["pointermove", this.hover]] as const) this.canvas.removeEventListener(type, fn);
    this.canvas.removeEventListener("dblclick", this.recentre);
    this.scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
    Object.values(this.rooms).forEach((t) => t.dispose());
    this.renderer.dispose();
  }

  // ---------- paper ----------
  private wrap(text: string) {
    const out: string[] = [];
    for (const paragraph of text.split("\n")) {
      let line = "";
      for (let word of paragraph.split(/(?<= )/)) {
        while (word.length > COLUMNS) {
          if (line) { out.push(line); line = ""; }
          out.push(word.slice(0, COLUMNS)); word = word.slice(COLUMNS);
        }
        if ((line + word).trimEnd().length > COLUMNS) { out.push(line.trimEnd()); line = ""; }
        line += word;
      }
      out.push(line);
    }
    return out.slice(-9);
  }

  private drawPaper() {
    const c = this.paperCanvas, g = c.getContext("2d")!;
    g.fillStyle = "#f7f1e4"; g.fillRect(0, 0, c.width, c.height);
    // Fibres in the paper
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${random() > 0.5 ? "120,96,60" : "255,255,255"},${0.05 + random() * 0.08})`; g.fillRect(random() * c.width, random() * c.height, 1 + random() * 7, 1); }
    g.fillStyle = "rgba(179,38,26,0.35)"; g.fillRect(LEFT * PX - 26, 0, 1.5, c.height);
    g.textAlign = "center"; g.textBaseline = "alphabetic";
    this.lines.forEach((line, row) => {
      const size = Math.round(PITCH * PX * 1.66);
      g.font = `${size}px ${this.font}`;
      const start = this.lineStart(line.text);
      [...line.text].forEach((char, i) => {
        if (char === " ") return;
        // No two letters of a typewriter land exactly the same
        const jitter = Math.sin(row * 91.7 + i * 47.3) * 1.3;
        g.globalAlpha = 0.84 + Math.abs(Math.sin(row * 13.1 + i * 7.7)) * 0.16;
        g.fillStyle = line.ink;
        g.fillText(char, (start + (i + 0.5) * PITCH) * PX, this.lineY(row) * PX + jitter);
      });
      g.globalAlpha = 1;
    });
    this.paper.material.map!.needsUpdate = true;
  }
  private lineStart(text: string) { return PAPER.w / 2 - (text.length * PITCH) / 2; }
  /** Distance from the top edge of the sheet to the bottom of a line */
  private lineY(row: number) { return 0.36 + row * LINE; }
  private feedTarget() { return this.lineY(this.lines.length - 1) - 0.03; }
  private carriageTarget() {
    const text = this.lines[this.lines.length - 1].text;
    return PAPER.w / 2 - (this.lineStart(text) + text.length * PITCH);
  }

  /** The sheet lies on the roller up to the print line and beyond, then stands up behind it. */
  private bendPaper() {
    const steps = 30, below = 0.24, top = this.feed + (this.insert - 1) * 1.1, r = this.radius;
    const g = this.paper.geometry;
    if (!g.attributes.position) {
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((steps + 1) * 6), 3));
      g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((steps + 1) * 4), 2));
      const index: number[] = [];
      for (let i = 0; i < steps; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      g.setIndex(index);
    }
    const position = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    const cy = this.print.y, cz = this.print.z - r + 0.004;
    const bend = 0.42;                              // where the sheet leaves the roller, in radians
    this.paper.visible = top > -below + 0.02;
    let py = 0, pz = 0, angle = bend;
    const straight = Math.max(0, top - bend * r) / (steps - 12);
    for (let i = 0; i <= steps; i++) {
      let t: number;
      if (i <= 12) {
        t = Math.min(top, -below + ((below + bend * r) * i) / 12);
        py = cy + Math.sin(t / r) * r; pz = cz + Math.cos(t / r) * r;
      } else {
        t = bend * r + straight * (i - 12);
        angle = bend + 0.1 * (t - bend * r);
        py += Math.cos(angle) * straight; pz -= Math.sin(angle) * straight;
      }
      for (const side of [0, 1]) {
        position.setXYZ(i * 2 + side, (side - 0.5) * PAPER.w, py, pz);
        uv.setXY(i * 2 + side, side, 1 - Math.max(0, top - t) / PAPER.h);
      }
    }
    position.needsUpdate = uv.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  }

  // ---------- pointer ----------
  private from: { x: number; y: number; name: string | null } | null = null;
  private ray = new THREE.Raycaster();
  private keyName(char: string) { const c = SHARED[char] ?? char; return NAMES[c] ?? c.toUpperCase(); }

  private hit(e: PointerEvent | MouseEvent) {
    if (!this.ready) return null;
    const box = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), this.camera);
    for (const { object } of this.ray.intersectObjects([this.carriage, ...this.parts.values()], true)) {
      let o: THREE.Object3D | null = object;
      while (o) {
        if (o.name === "Paper") return "Paper";
        if (/^(K_|Return|Lamp|Ink|Platen)/.test(o.name) && this.parts.has(o.name)) return o.name;
        if (this.parts.has(o.name)) return null;    // something solid is in front
        o = o.parent;
      }
    }
    return null;
  }
  private down = (e: PointerEvent) => {
    this.from = { x: e.clientX, y: e.clientY, name: this.hit(e) };
    if (this.from.name?.startsWith("K_") && !this.calm) { this.keys.set(this.from.name.slice(2), { value: 0, hold: 0.12 }); this.wake(); }
  };
  private up = (e: PointerEvent) => {
    const from = this.from;
    this.from = null;
    if (!from?.name || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 8) return;
    const { name } = from;
    if (name === "Return") this.events.onReturn();
    else if (name === "Lamp") this.events.onLamp();
    else if (name === "Ink") this.events.onInk();
    else if (name === "Paper") this.events.onPaper();
    else if (name === "Platen") { this.roll += 0.6; this.wake(); }
    else {
      const key = name.slice(2);
      if (key === "Enter") this.events.onReturn();
      else if (!/^(Shift|Lock|Tab)/.test(key)) this.events.onKey(KEY_CHARS[key] ?? key.toLowerCase());
    }
  };
  private hover = (e: PointerEvent) => { if (e.pointerType === "mouse") this.canvas.style.cursor = e.buttons ? "grabbing" : this.hit(e) ? "pointer" : "grab"; };

  // ---------- drawing ----------
  private resize() {
    const box = this.canvas.parentElement!.getBoundingClientRect();
    if (!box.width || !box.height) return;
    this.size = { w: box.width, h: box.height };
    this.renderer.setSize(box.width, box.height, false);
    this.camera.aspect = box.width / box.height;
    // The machine is 3.9 wide with its carriage and about 3.1 high on the screen, paper included
    const half = Math.tan(((this.camera.fov / 2) * Math.PI) / 180);
    const distance = Math.max(3.7 / 2 / half, 4.15 / 2 / (half * this.camera.aspect)) + 0.9;
    const atHome = this.home.lengthSq() === 0 || this.camera.position.distanceTo(this.home) < 0.05;
    this.home.copy(this.controls.target).add(new THREE.Vector3(-0.2, 0.66, 0.92).normalize().multiplyScalar(distance));
    if (atHome) this.camera.position.copy(this.home);
    else this.camera.position.sub(this.controls.target).setLength(distance).add(this.controls.target);
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.wake();
  }

  private wake = () => {
    this.awake = 0.6;
    if (!this.frame && this.ready && this.visible) { this.last = performance.now(); this.frame = requestAnimationFrame(this.tick); }
  };

  // this.frame stays set until the end. Turning the camera calls wake() in the middle of a frame,
  // and that would book one more frame each time: 1, 2, 4, 8 ...
  private tick = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.visible) { this.frame = 0; return; }
    this.step(dt);
    this.renderer.shadowMap.needsUpdate = this.moved;
    this.moved = false;
    this.renderer.render(this.scene, this.camera);
    // A device that stays below 30 pictures a second gets a slightly softer one instead
    this.slow = dt > 0.034 ? this.slow + 1 : 0;
    const ratio = this.renderer.getPixelRatio();
    if (this.slow > 10 && ratio > 0.8) { this.renderer.setPixelRatio(Math.max(0.8, ratio * 0.75)); this.slow = 0; this.awake = Math.max(this.awake, 0.1); }
    this.awake -= dt;
    this.frame = this.awake > 0 || this.queue.length ? requestAnimationFrame(this.tick) : 0;
  };

  /** Moves a value and keeps drawing while it has not arrived. */
  private go(from: number, to: number, speed: number, dt: number) {
    const next = this.calm ? to : ease(from, to, speed, dt);
    if (next !== from) this.moved = true;
    if (Math.abs(next - to) > 0.0005) { this.awake = Math.max(this.awake, 0.1); return next; }
    return to;
  }

  private step(dt: number) {
    this.wait -= dt;
    while (this.queue.length && this.wait <= 0) this.queue.shift()!();

    for (const [name, key] of this.keys) {
      key.hold -= dt;
      key.value = this.go(key.value, key.hold > 0 ? 1 : 0, key.hold > 0 ? 70 : 24, dt);
      const part = this.parts.get(`K_${name}`), home = this.homes.get(`K_${name}`);
      if (part && home) part.position.set(home.x, home.y - 0.085 * key.value, home.z);
      if (key.hold <= 0 && key.value === 0) this.keys.delete(name);
      else this.awake = Math.max(this.awake, 0.1);
    }
    for (const [name, time] of this.bars) {
      const t = time + dt, { axis, swing } = this.axes.get(name)!;
      this.moved = true;
      // Up in 55 ms, back in 110 ms
      const up = t < 0.055 ? (t / 0.055) ** 2 : Math.max(0, 1 - (t - 0.055) / 0.11);
      this.parts.get(name)!.quaternion.setFromAxisAngle(axis, swing * up);
      if (t > 0.17) this.bars.delete(name); else { this.bars.set(name, t); this.awake = Math.max(this.awake, 0.1); }
    }
    this.ribbon -= dt;
    const ribbon = this.parts.get("Ribbon");
    if (ribbon) ribbon.position.y = this.go(ribbon.position.y, this.homes.get("Ribbon")!.y + (this.ribbon > 0 ? 0.075 : 0), 60, dt);

    this.insert = this.go(this.insert, this.wantInsert, 9, dt);
    const feed = this.go(this.feed, this.feedTarget(), 14, dt);
    this.roll += (feed - this.feed) / this.radius;
    this.feed = feed;
    this.x = this.go(this.x, this.carriageTarget(), 20, dt);
    this.carriage.position.x = this.x;
    this.bendPaper();
    const platen = this.parts.get("Platen");
    if (platen) platen.rotation.x = this.go(platen.rotation.x, -this.roll, 16, dt);

    this.lever = this.go(this.lever, 0, 7, dt);
    const lever = this.parts.get("Return");
    if (lever) lever.rotation.y = Math.sin(Math.min(1, this.lever) * Math.PI) * 0.62;

    this.inkSlide = this.go(this.inkSlide, this.ink - 1, 18, dt);
    const ink = this.parts.get("Ink");
    if (ink) ink.position.x = this.homes.get("Ink")!.x + this.inkSlide * 0.115;
    for (const name of ["SpoolL", "SpoolR"]) {
      const part = this.parts.get(name), axis = this.axes.get(name)?.axis;
      if (part && axis) { part.userData.turn = this.go(part.userData.turn ?? 0, this.spool, 12, dt); part.quaternion.setFromAxisAngle(axis, part.userData.turn); }
    }
    if (this.returning) {
      const offset = this.camera.position.clone().sub(this.controls.target), goal = this.home.clone().sub(this.controls.target);
      const a = new THREE.Spherical().setFromVector3(offset), b = new THREE.Spherical().setFromVector3(goal);
      a.theta = this.go(a.theta, b.theta, 7, dt); a.phi = this.go(a.phi, b.phi, 7, dt); a.radius = this.go(a.radius, b.radius, 7, dt);
      this.camera.position.setFromSpherical(a).add(this.controls.target);
      if (a.theta === b.theta && a.phi === b.phi) this.returning = false;
    }
    this.controls.update();
  }
}
