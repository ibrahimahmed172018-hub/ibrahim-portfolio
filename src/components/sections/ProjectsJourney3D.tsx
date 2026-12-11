"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ArrowUpRight, ExternalLink, Github, Layers, Lock } from "lucide-react";
import { PORTFOLIO_DATA, Project } from "@/data/portfolio";
import { ProjectsSection } from "./ProjectsSection";
import { ProjectCaseStudyModal } from "./ProjectCaseStudyModal";

/**
 * Scroll-driven 3D journey through the featured projects:
 * a particle word forms, scatters as you scroll, then the camera flies past
 * floating glass cards (one per project) wrapped in neural-network clusters.
 * Falls back to the classic ProjectsSection without WebGL or with reduced motion.
 */

const PROJECTS = PORTFOLIO_DATA.projects;
const N = PROJECTS.length + 1; // stops: 0 intro, 1..n projects, n+1 outro

const PALETTES: Record<string, string[]> = {
  "game-lounge": ["#10b981", "#22d3ee", "#a3e635"],
  "qaleb-website": ["#14b8a6", "#34d399", "#f59e0b"],
  "mbc-dent": ["#22d3ee", "#3b82f6", "#e0f2fe"],
  "educational-lms": ["#3b82f6", "#6366f1", "#93c5fd"],
  retina: ["#f59e0b", "#f43f5e", "#fde68a"],
  "ismail-portfolio": ["#f43f5e", "#8b5cf6", "#fda4af"],
};
const DEFAULT_PAL = ["#3b82f6", "#60a5fa", "#8b5cf6"];
const pal = (p: Project) => PALETTES[p.id] ?? DEFAULT_PAL;

/* ---------- shaders ---------- */
const POINT_VERT = /* glsl */ `
attribute vec3 aT; attribute vec3 aS; attribute vec3 aC; attribute float aZ; attribute float aR;
uniform float uTime, uEx, uPx, uDrift;
varying vec3 vC; varying float vA;
void main(){
  float e = clamp(uEx*(0.7+aR*0.9),0.,1.); e = e*e*(3.-2.*e);
  vec3 p = mix(aT,aS,e);
  float t = uTime*0.55 + aR*6.2831;
  p += vec3(sin(t+p.y*1.3),cos(t*0.8+p.x),sin(t*0.7+p.z))*(uDrift+0.45*e)*(0.5+aR);
  vec4 mv = modelViewMatrix*vec4(p,1.);
  gl_Position = projectionMatrix*mv;
  gl_PointSize = aZ*uPx*(16./max(-mv.z,0.5));
  vC = aC;
  vA = smoothstep(48.,6.,-mv.z)*smoothstep(0.3,1.5,-mv.z)*(0.62+0.38*sin(t*2.1));
}`;
const POINT_FRAG = /* glsl */ `
varying vec3 vC; varying float vA;
void main(){
  vec2 c = gl_PointCoord-.5; float d = length(c); if(d>.5) discard;
  float a = 1.-d*2.;
  gl_FragColor = vec4(vC*(0.75+a*0.6), a*a*vA);
}`;
const CARD_VERT = /* glsl */ `
uniform float uTime, uBend; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  vUv = uv; vec3 p = position;
  p.z += sin(uv.x*3.1416)*uBend + sin(uv.y*5.+uTime*0.8)*0.025;
  vec4 w = modelMatrix*vec4(p,1.);
  vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-w.xyz);
  gl_Position = projectionMatrix*viewMatrix*w;
}`;
const CARD_FRAG = /* glsl */ `
uniform sampler2D map; uniform float uTime, uGl, uF; uniform vec2 uSz; uniform vec3 uEdge;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
float sdR(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  vec2 p = (vUv-.5)*uSz; float d = sdR(p,uSz*.5,0.18); if(d>0.) discard;
  float band = step(0.9,fract(vUv.y*6.+uTime*2.7))*uGl;
  vec2 o = vec2(0.002+band*0.035+uGl*0.008,0.);
  vec3 c = vec3(texture2D(map,vUv+o).r, texture2D(map,vUv).g, texture2D(map,vUv-o).b);
  float f = pow(1.-abs(dot(normalize(vN),vV)),1.7);
  vec3 ir = .5+.5*cos(6.2831*(vec3(0.,.33,.67)+vUv.x*.45+vUv.y*.3+f*1.3+uTime*.04));
  c = mix(c, ir, 0.06+0.38*f);
  float sw = (vUv.x-vUv.y*0.45)-(fract(uTime*.08)*2.4-.7); c += exp(-sw*sw*110.)*0.18;
  float edge = smoothstep(-0.035,0.,d); c = mix(c, uEdge, edge*0.85);
  gl_FragColor = vec4(c*(0.24+0.72*uF), mix(0.1,0.97,uF));
}`;

/* ---------- helpers ---------- */
type Pt = number[]; // x,y,z, sx,sy,sz, r,g,b, size, rand
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const gau = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (ctx.measureText(t).width > max && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  lines.push(cur);
  return lines;
}

function drawCard(ctx: CanvasRenderingContext2D, p: Project, i: number, font: string, img: HTMLImageElement | null) {
  const W = 1024, H = 640, c = pal(p);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#0b1020";
  ctx.fillRect(0, 0, W, H);
  if (img) {
    const s = Math.max(W / img.width, H / img.height);
    ctx.globalAlpha = 0.6;
    ctx.drawImage(img, (W - img.width * s) / 2, 0, img.width * s, img.height * s);
    ctx.globalAlpha = 1;
  }
  ctx.globalCompositeOperation = "lighter";
  for (let k = 0; k < 6; k++) {
    const x = W * (0.5 + 0.46 * Math.sin(i * 7.1 + k * 1.7));
    const y = H * (0.5 + 0.46 * Math.cos(i * 3.3 + k * 2.1));
    const r = 240 + ((k * 53 + i * 31) % 180);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c[k % 3] + (img ? "55" : "aa"));
    g.addColorStop(1, c[k % 3] + "00");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalCompositeOperation = "source-over";
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, "rgba(5,8,18,.35)");
  shade.addColorStop(1, "rgba(5,8,18,.8)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(148,163,184,.18)";
  for (let y = 24; y < H; y += 24) for (let x = 24; x < W; x += 24) ctx.fillRect(x, y, 2, 2);
  ctx.strokeStyle = "rgba(255,255,255,.3)";
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  ctx.textBaseline = "top";
  ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.font = `600 24px ${font}`;
  ctx.textAlign = "left";
  ctx.fillText(`${String(i + 1).padStart(2, "0")} / ${String(PROJECTS.length).padStart(2, "0")}   ·   ${p.category}`, 56, 56);
  ctx.textAlign = "right";
  ctx.fillText(p.githubUrl === "private" ? "Private · NDA" : "Open source", W - 56, 56);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 92px ${font}`;
  const lines = wrap(ctx, p.title.toUpperCase(), W - 150);
  lines.forEach((l, j) => {
    const y = H / 2 - 30 + (j - (lines.length - 1) / 2) * 96;
    ctx.shadowColor = c[0];
    ctx.shadowBlur = 36;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(l, W / 2, y);
    ctx.shadowBlur = 0;
  });
  ctx.font = `500 26px ${font}`;
  ctx.fillStyle = "rgba(226,232,240,.85)";
  const sub = wrap(ctx, p.subtitle, W - 200).slice(0, 2);
  sub.forEach((l, j) => ctx.fillText(l, W / 2, H / 2 + 40 + lines.length * 34 + j * 34));

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = `600 22px ${font}`;
  let x = 56;
  for (const m of p.metrics) {
    const w = ctx.measureText(m).width + 28;
    if (x + w > W - 56) break;
    ctx.fillStyle = "rgba(15,23,42,.75)";
    ctx.strokeStyle = c[0] + "aa";
    ctx.beginPath();
    ctx.roundRect(x, H - 100, w, 44, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c[0];
    ctx.fillText(m, x + 14, H - 70);
    x += w + 12;
  }
}

function textSample(word: string, font: string) {
  const w = 900, h = 220, c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d");
  if (!x) return [] as [number, number][];
  x.fillStyle = "#fff";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `900 170px ${font}`;
  const m = x.measureText(word).width;
  if (m > w - 40) x.font = `900 ${Math.floor((170 * (w - 40)) / m)}px ${font}`;
  x.fillText(word, w / 2, h / 2);
  const d = x.getImageData(0, 0, w, h).data;
  const pts: [number, number][] = [];
  for (let y = 0; y < h; y += 2) for (let X = 0; X < w; X += 2) if (d[(y * w + X) * 4 + 3] > 128) pts.push([X / w, y / h]);
  return pts;
}

function webglOK() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/* ---------- component ---------- */
export function ProjectsJourney3D() {
  const [mode, setMode] = useState<"pending" | "3d" | "classic">("pending");
  const [active, setActive] = useState(-1);
  const [selected, setSelected] = useState<Project | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const introRef = useRef<HTMLDivElement | null>(null);
  const outroRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setMode(!reduce && webglOK() ? "3d" : "classic");
  }, []);

  useEffect(() => {
    if (mode !== "3d") return;
    const canvas = canvasRef.current, section = sectionRef.current;
    if (!canvas || !section) return;

    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    const DPR = Math.min(window.devicePixelRatio || 1, 1.6);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    } catch {
      setMode("classic");
      return;
    }
    // passthrough colour pipeline: hex colours and textures go to screen as authored
    THREE.ColorManagement.enabled = false;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setPixelRatio(DPR);
    renderer.setClearColor(0x090d16, 1);
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(48, 1, 0.1, 200);
    const font = getComputedStyle(document.body).fontFamily || "Inter, sans-serif";
    const col = new THREE.Color();
    const disposables: { dispose: () => void }[] = [];
    const pmats: THREE.ShaderMaterial[] = [];

    const push = (a: Pt[], x: number, y: number, z: number, sx: number, sy: number, sz: number, hex: string, s: number) => {
      col.set(hex);
      a.push([x, y, z, sx, sy, sz, col.r, col.g, col.b, s, Math.random()]);
    };
    const points = (a: Pt[], drift = 0.018) => {
      const n = a.length, g = new THREE.BufferGeometry();
      const T = new Float32Array(n * 3), S = new Float32Array(n * 3), C = new Float32Array(n * 3), Z = new Float32Array(n), Q = new Float32Array(n);
      a.forEach((p, i) => {
        T.set(p.slice(0, 3), i * 3);
        S.set(p.slice(3, 6), i * 3);
        C.set(p.slice(6, 9), i * 3);
        Z[i] = p[9];
        Q[i] = p[10];
      });
      g.setAttribute("position", new THREE.BufferAttribute(T, 3));
      g.setAttribute("aT", new THREE.BufferAttribute(T, 3));
      g.setAttribute("aS", new THREE.BufferAttribute(S, 3));
      g.setAttribute("aC", new THREE.BufferAttribute(C, 3));
      g.setAttribute("aZ", new THREE.BufferAttribute(Z, 1));
      g.setAttribute("aR", new THREE.BufferAttribute(Q, 1));
      const m = new THREE.ShaderMaterial({
        vertexShader: POINT_VERT, fragmentShader: POINT_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uEx: { value: 0 }, uPx: { value: DPR }, uDrift: { value: drift } },
      });
      pmats.push(m);
      disposables.push(g, m);
      const o = new THREE.Points(g, m);
      o.frustumCulled = false;
      o.renderOrder = 2;
      scene.add(o);
      return o;
    };

    /* particle words at both ends */
    const OZ = -12 - PROJECTS.length * 10 - 8;
    const word = (text: string, cz: number, dir: number) => {
      const s = textSample(text, font);
      const a: Pt[] = [];
      if (!s.length) return points(a);
      const n = small ? 7000 : 10000, Wd = small ? 5.2 : 7.5, asp = 220 / 900;
      const blues = ["#3b82f6", "#60a5fa", "#93c5fd", "#ffffff", "#22d3ee", "#8b5cf6"];
      for (let i = 0; i < n; i++) {
        const q = s[Math.floor(Math.random() * s.length)];
        const x = (q[0] + Math.random() / 450 - 0.5) * Wd, y = (0.5 - q[1] - Math.random() / 110) * Wd * asp + 0.6, z = gau() * 0.06 + cz;
        const d = new THREE.Vector3(gau(), gau(), gau()).normalize().multiplyScalar(rnd(3, 13));
        push(a, x, y, z, x + d.x, y + d.y, z + d.z + dir * rnd(4, 22), blues[i % blues.length], rnd(1.1, 2.4));
      }
      for (let i = 0; i < 1400; i++) {
        const r = rnd(2.5, 6.5), t = Math.random() * 6.2831, x = Math.cos(t) * r * 1.4, y = Math.sin(t) * r * 0.7, z = gau() * 1.5 + cz;
        push(a, x, y, z, x * 2.5, y * 2.5, z + dir * rnd(4, 16), ["#60a5fa", "#8b5cf6", "#ffffff"][i % 3], rnd(0.5, 1.4));
      }
      return points(a);
    };
    let wordIn: THREE.Points | null = null, wordOut: THREE.Points | null = null;
    const buildWords = () => {
      wordIn = word("PROJECTS", 0, -1);
      wordOut = word("LET'S BUILD", OZ, 1);
    };
    if (document.fonts?.ready) document.fonts.ready.then(buildWords);
    else buildWords();

    /* data dust along the flight */
    {
      const a: Pt[] = [];
      for (let i = 0; i < (small ? 3500 : 5000); i++) {
        const x = rnd(-14, 14), y = rnd(-8, 8), z = rnd(12, OZ - 12);
        push(a, x, y, z, x, y, z, ["#60a5fa", "#ffffff", "#8b5cf6"][i % 3], rnd(0.4, 1.2));
      }
      points(a);
    }

    /* glass project cards + neural clusters */
    const H0 = 2.625, W0 = 4.2;
    const cards = PROJECTS.map((p, i) => {
      const cv = document.createElement("canvas");
      cv.width = 1024;
      cv.height = 640;
      const ctx = cv.getContext("2d")!;
      drawCard(ctx, p, i, font, null);
      const tex = new THREE.CanvasTexture(cv);
      tex.minFilter = THREE.LinearFilter;
      tex.anisotropy = 4;
      const img = new Image();
      img.onload = () => {
        drawCard(ctx, p, i, font, img);
        tex.needsUpdate = true;
      };
      img.src = p.image;
      document.fonts?.ready.then(() => {
        drawCard(ctx, p, i, font, img.complete && img.naturalWidth ? img : null);
        tex.needsUpdate = true;
      });
      const m = new THREE.ShaderMaterial({
        vertexShader: CARD_VERT, fragmentShader: CARD_FRAG, transparent: true, side: THREE.DoubleSide,
        uniforms: {
          map: { value: tex }, uTime: { value: 0 }, uBend: { value: 0.1 }, uGl: { value: 0 }, uF: { value: 0 },
          uSz: { value: new THREE.Vector2(W0, H0) }, uEdge: { value: new THREE.Color(pal(p)[0]) },
        },
      });
      const geo = new THREE.PlaneGeometry(W0, H0, 40, 24);
      disposables.push(tex, m, geo);
      const mesh = new THREE.Mesh(geo, m);
      const s = i % 2 ? 1 : -1;
      mesh.position.set(s * 1.7, Math.sin(i * 1.7) * 0.45, -12 - i * 10);
      mesh.rotation.y = -s * 0.3;
      mesh.rotation.z = s * 0.025;
      mesh.renderOrder = 1;
      scene.add(mesh);

      // neural-network cluster: nodes + edges between close nodes
      const nodes: THREE.Vector3[] = [];
      const cp = mesh.position, c = pal(p);
      const a: Pt[] = [];
      const hubs = 7;
      for (let h = 0; h < hubs; h++) {
        const top = h < 5;
        const hx = cp.x + (top ? rnd(-2.1, 2.1) : s * -2.5), hy = cp.y + (top ? 1.7 + rnd(0, 0.6) : rnd(-1.2, 1.2)), hz = cp.z + rnd(-0.8, 0.3);
        const nn = small ? 12 : 18;
        for (let k = 0; k < nn; k++) {
          const v = new THREE.Vector3(hx + gau() * 0.55, hy + gau() * 0.4, hz + gau() * 0.3);
          nodes.push(v);
          push(a, v.x, v.y, v.z, v.x, v.y, v.z, c[k % 3], rnd(1.1, 2.1));
        }
        for (let k = 0; k < (small ? 60 : 100); k++) {
          const x = hx + gau() * 0.7, y = hy + gau() * 0.5, z = hz + gau() * 0.3;
          push(a, x, y, z, x, y, z, c[k % 3], rnd(0.6, 1.4));
        }
      }
      for (let k = 0; k < (small ? 350 : 550); k++) {
        const x = cp.x + gau() * 3.4, y = cp.y + rnd(-3, 3.4), z = cp.z + gau() * 1.6;
        push(a, x, y, z, x, y, z, c[k % 3], rnd(0.4, 1.1));
      }
      points(a, 0.004);
      const seg: number[] = [], segC: number[] = [];
      const ca = new THREE.Color(c[0]), cb = new THREE.Color(c[1]);
      for (let u = 0; u < nodes.length; u++)
        for (let v = u + 1; v < nodes.length; v++) {
          const d = nodes[u].distanceTo(nodes[v]);
          if (d < 0.62 || (d < 1.6 && Math.random() < 0.03)) {
            seg.push(nodes[u].x, nodes[u].y, nodes[u].z, nodes[v].x, nodes[v].y, nodes[v].z);
            segC.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b);
          }
        }
      const lg = new THREE.BufferGeometry();
      lg.setAttribute("position", new THREE.Float32BufferAttribute(seg, 3));
      lg.setAttribute("color", new THREE.Float32BufferAttribute(segC, 3));
      const lm = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false });
      disposables.push(lg, lm);
      const lines = new THREE.LineSegments(lg, lm);
      lines.renderOrder = 2;
      scene.add(lines);
      return { mesh, m, lm, i };
    });

    /* bloom */
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, cam));
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.5, 0.55);
    composer.addPass(bloom);

    /* camera path */
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    let stops: { p: THREE.Vector3; l: THREE.Vector3 }[] = [];
    const buildStops = () => {
      const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
      const asp = w / h, port = asp < 1;
      cam.fov = port ? 62 : 48;
      cam.aspect = asp;
      cam.updateProjectionMatrix();
      const tanH = Math.tan((cam.fov * Math.PI) / 360);
      const dist = Math.max(5.0, (W0 / 2 + 0.3) / (tanH * asp), (H0 / 2 + (port ? 2.1 : 0.6)) / tanH);
      stops = [{ p: V(0, 0.3, port ? 12 : 9.5), l: V(0, 0.2, 0) }];
      cards.forEach((c) => {
        const q = c.mesh.position;
        // desktop: shift the view so every card sits right of centre, clear of the info panel
        stops.push(
          port
            ? { p: V(q.x * 0.92, q.y - 1.0, q.z + dist), l: V(q.x, q.y - 1.05, q.z) }
            : { p: V(q.x - 1.5, q.y + 0.1, q.z + dist), l: V(q.x - 1.25, q.y + 0.15, q.z) },
        );
      });
      stops.push({ p: V(0, 0.3, OZ + (port ? 12 : 9.5)), l: V(0, 0.2, OZ) });
    };
    const resize = () => {
      const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      composer.setPixelRatio(DPR);
      composer.setSize(w, h);
      bloom.resolution.set(w / 2, h / 2);
      buildStops();
    };
    window.addEventListener("resize", resize);
    resize();

    /* input */
    let mx = 0, my = 0, sx = 0, sy = 0;
    const onMove = (e: PointerEvent) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    /* loop: render only while the section is on screen */
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: "100px" });
    io.observe(section);
    let cur = 0, prev = 0, time = 0, last = performance.now(), raf = 0, shown = -2;
    const pos = V(0, 0, 0), look = V(0, 0, 0);
    const ease = (f: number) => {
      const t = Math.min(1, Math.max(0, (f - 0.12) / 0.76));
      return t * t * (3 - 2 * t);
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      time += dt;
      const r = section.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const target = Math.min(N, Math.max(0, (-r.top / span) * N));
      cur += (target - cur) * (1 - Math.pow(0.0015, dt));
      const vel = Math.abs(cur - prev) / Math.max(dt, 0.001);
      prev = cur;
      const i = Math.min(N - 1, Math.floor(cur)), e = ease(cur - i), A = stops[i], B = stops[i + 1];
      pos.lerpVectors(A.p, B.p, e);
      look.lerpVectors(A.l, B.l, e);
      const arc = Math.sin(e * Math.PI);
      pos.y += arc * 0.7;
      pos.x += arc * (i % 2 ? 1.1 : -1.1);
      sx += (mx - sx) * 0.05;
      sy += (my - sy) * 0.05;
      cam.position.set(pos.x + sx * 0.3, pos.y - sy * 0.2, pos.z);
      cam.lookAt(look);
      cam.rotation.z += arc * (i % 2 ? 0.045 : -0.045);
      if (wordIn) (wordIn.material as THREE.ShaderMaterial).uniforms.uEx.value = Math.min(1, cur * 1.25);
      if (wordOut) (wordOut.material as THREE.ShaderMaterial).uniforms.uEx.value = Math.min(1, Math.max(0, (N - cur) * 1.25));
      pmats.forEach((m) => (m.uniforms.uTime.value = time));
      const gl = Math.min(1, vel * 0.3);
      cards.forEach((c) => {
        const u = c.m.uniforms, f = Math.max(0, 1 - Math.abs(cur - (c.i + 1)) * 1.3);
        u.uTime.value = time;
        u.uF.value = f;
        u.uGl.value += (gl - u.uGl.value) * 0.15;
        u.uBend.value = 0.08 + gl * 0.45;
        c.lm.opacity = 0.12 + 0.3 * f + 0.06 * Math.sin(time * 2 + c.i);
        c.mesh.rotation.x = Math.sin(time * 0.5 + c.i) * 0.035;
        c.mesh.position.y = Math.sin(c.i * 1.7) * 0.45 + Math.sin(time * 0.7 + c.i) * 0.07;
      });
      bloom.strength = 0.7 + gl * 0.4;
      composer.render();

      /* HUD */
      if (introRef.current) introRef.current.style.opacity = String(Math.max(0, 1 - cur * 2.5));
      if (outroRef.current) {
        const o = Math.max(0, Math.min(1, (cur - (N - 0.45)) * 2.4));
        outroRef.current.style.opacity = String(o);
        outroRef.current.style.pointerEvents = o > 0.6 ? "auto" : "none";
      }
      if (progressRef.current) progressRef.current.style.transform = `scaleY(${cur / N})`;
      const k = Math.round(cur), near = Math.abs(cur - k) < 0.3;
      const next = k >= 1 && k <= PROJECTS.length && near ? k - 1 : -1;
      if (next !== shown) {
        shown = next;
        setActive(next);
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      disposables.forEach((d) => d.dispose());
      composer.dispose();
      renderer.dispose();
    };
  }, [mode]);

  if (mode === "classic") return <ProjectsSection />;

  const goTo = (k: number) => {
    const s = sectionRef.current;
    if (!s) return;
    const top = s.getBoundingClientRect().top + window.scrollY;
    const span = s.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (k / N) * span, behavior: "smooth" });
  };
  const p = active >= 0 ? PROJECTS[active] : null;

  return (
    <section id="projects" ref={sectionRef} className="relative" style={{ height: `${(N + 1) * 100}vh` }} aria-label="Featured projects">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

        {/* intro */}
        <div ref={introRef} className="pointer-events-none absolute inset-x-0 bottom-[9vh] px-4 text-center">
          <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-widest text-blue-400">
            <Layers className="h-3.5 w-3.5" />
            <span>Featured Engineering Work</span>
          </div>
          <h2 className="mt-2 text-3xl font-extrabold text-white sm:text-5xl">Architected Projects</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-400 sm:text-base">
            {PROJECTS.length} real-world systems. Scroll to fly through them.
          </p>
        </div>

        {/* project info panel */}
        <div
          className={`absolute bottom-4 left-4 right-4 sm:bottom-8 sm:left-8 sm:right-auto sm:w-[420px] rounded-2xl border border-slate-700/60 bg-slate-950/60 p-5 backdrop-blur-xl transition-all duration-300 ${
            p ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
          }`}
          aria-live="polite"
        >
          {p && (
            <>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-blue-400">
                  {String(active + 1).padStart(2, "0")} / {String(PROJECTS.length).padStart(2, "0")}
                </span>
                <span className="rounded-full border border-blue-400/30 bg-blue-500/15 px-2.5 py-0.5 font-semibold text-blue-300">{p.category}</span>
              </div>
              <h3 className="mt-2 text-2xl font-extrabold text-white">{p.title}</h3>
              <p className="text-sm font-semibold text-blue-400">{p.subtitle}</p>
              <p className="mt-2 hidden text-sm leading-relaxed text-slate-300 sm:line-clamp-3">{p.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {p.technologies.slice(0, 5).map((t) => (
                  <span key={t} className="rounded-lg border border-slate-700/70 bg-slate-800/70 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
                    {t}
                  </span>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setSelected(p)}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-700 px-3 text-xs font-bold text-blue-300 hover:border-blue-500"
                >
                  Case study <ArrowUpRight className="h-4 w-4" />
                </button>
                {p.githubUrl === "private" ? (
                  <span className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 text-xs font-semibold text-amber-400">
                    <Lock className="h-3.5 w-3.5" /> Private (NDA)
                  </span>
                ) : (
                  <a
                    href={p.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 text-xs font-semibold text-slate-200 hover:border-blue-500"
                  >
                    <Github className="h-3.5 w-3.5" /> Code
                  </a>
                )}
                <a
                  href={p.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white shadow-md shadow-blue-500/20 hover:bg-blue-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Live Demo
                </a>
              </div>
            </>
          )}
        </div>

        {/* progress rail */}
        <div className="absolute right-3 top-1/2 hidden -translate-y-1/2 flex-col items-center sm:flex">
          <div className="relative flex flex-col">
            <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-slate-700/60" />
            <div ref={progressRef} className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 origin-top bg-blue-500" style={{ transform: "scaleY(0)" }} />
            {Array.from({ length: N + 1 }, (_, k) => (
              <button
                key={k}
                onClick={() => goTo(k)}
                aria-label={k === 0 ? "Projects intro" : k === N ? "End of projects" : PROJECTS[k - 1].title}
                className="relative grid h-8 w-10 place-items-center"
              >
                <i className={`block rounded-full transition-all ${active === k - 1 && k > 0 && k <= PROJECTS.length ? "h-3 w-3 bg-blue-400" : "h-2 w-2 bg-slate-600"}`} />
              </button>
            ))}
          </div>
        </div>

        {/* outro */}
        <div ref={outroRef} className="absolute inset-x-0 bottom-[9vh] px-4 text-center opacity-0">
          <h3 className="text-3xl font-extrabold text-white sm:text-5xl">Your project could be next.</h3>
          <p className="mx-auto mt-3 max-w-lg text-sm text-slate-400 sm:text-base">Open for internships, AI/backend roles and freelance work.</p>
          <a href="#contact" className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white hover:bg-blue-700">
            Get in touch
          </a>
        </div>
      </div>

      <ProjectCaseStudyModal selectedProject={selected} setSelectedProject={setSelected} />
    </section>
  );
}
