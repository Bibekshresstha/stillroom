import {
  CanvasTexture,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  Shape,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/**
 * Material study: White Oak, Walnut and Ebonized Ash as bevelled sample
 * slabs (with the drilled hole of a real finish sample), grain generated in
 * the shader, lit like a small studio. The DOM links on top stay the real
 * controls; this canvas is aria-hidden and ignores the pointer.
 *
 *  - Slabs turn slowly as the band scrolls through the viewport (scrubbed).
 *  - Hover or focus on a finish lifts its slab toward the camera.
 *  - Rendering stops off-screen and in hidden tabs; DPR is capped at 2.
 */

type Finish = {
  light: string;
  dark: string;
  rings: number;
  figure: number;
  pores: number;
  roughness: number;
  seed: number;
};

const FINISHES: Finish[] = [
  // White Oak: pale, open grain with visible pores.
  { light: "#CBBA9A", dark: "#9D8160", rings: 26, figure: 0.62, pores: 0.65, roughness: 0.62, seed: 0.0 },
  // Walnut: deep brown, softer contrast, tighter figure.
  { light: "#64412C", dark: "#2B190E", rings: 17, figure: 0.78, pores: 0.3, roughness: 0.5, seed: 3.7 },
  // Ebonized Ash: near black; the grain reads lighter through the stain.
  { light: "#26211D", dark: "#4E463E", rings: 15, figure: 0.9, pores: 0.6, roughness: 0.4, seed: 7.3 },
];

// Slab proportions match the CSS chips (aspect 5:8).
const W = 1;
const H = 1.6;

const WOOD_GLSL = /* glsl */ `
  uniform vec3 uLight;
  uniform vec3 uDark;
  uniform float uRings;
  uniform float uFigure;
  uniform float uPores;
  uniform float uSeed;
  varying vec3 vWood;

  float hash13(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }
  float vnoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), f.x), mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x), mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float sum = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      sum += amp * vnoise(p);
      p = p * 2.03 + 17.1;
      amp *= 0.5;
    }
    return sum;
  }
  // Flat-sawn board: growth rings are cylinders around a log axis behind the
  // board, tilted slightly so the rings arch into cathedral figure.
  vec3 woodColor(vec3 p) {
    vec3 q = p + vec3(uSeed, uSeed * 0.37, 0.0);
    vec2 axis = vec2(0.32 + q.y * 0.11, -1.35);
    float warp = fbm(vec3(q.x * 2.2, q.y * 0.45, q.z * 2.2)) * 0.22;
    float r = length(vec2(q.x, q.z) - axis) + warp;
    float ring = fract(r * uRings);
    float late = smoothstep(0.62, 0.92, ring) * (1.0 - smoothstep(0.96, 1.0, ring));
    float fiber = vnoise(vec3(q.x * 140.0, q.y * 3.2, q.z * 140.0));
    float pore = smoothstep(0.74, 0.9, vnoise(vec3(q.x * 320.0, q.y * 11.0, q.z * 320.0))) * (1.0 - late);
    vec3 col = mix(uLight, uDark, clamp(late * uFigure + (fiber - 0.5) * 0.18, 0.0, 1.0));
    col *= mix(0.94, 1.05, fiber);
    col = mix(col, uDark * 0.8, pore * uPores);
    return col;
  }
`;

function woodMaterial(finish: Finish): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: finish.roughness, metalness: 0 });
  const uniforms = {
    uLight: { value: new Color(finish.light) },
    uDark: { value: new Color(finish.dark) },
    uRings: { value: finish.rings },
    uFigure: { value: finish.figure },
    uPores: { value: finish.pores },
    uSeed: { value: finish.seed },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWood;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWood = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${WOOD_GLSL}`)
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = woodColor(vWood);");
  };
  // Same shader for all three; only uniform values differ.
  material.customProgramCacheKey = () => "stillroom-wood";
  return material;
}

/** Rounded sample board with a drilled hole, extruded with a small bevel. */
function slabGeometry(): ExtrudeGeometry {
  const r = 0.045;
  const x = -W / 2;
  const y = -H / 2;
  const shape = new Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + W - r, y);
  shape.quadraticCurveTo(x + W, y, x + W, y + r);
  shape.lineTo(x + W, y + H - r);
  shape.quadraticCurveTo(x + W, y + H, x + W - r, y + H);
  shape.lineTo(x + r, y + H);
  shape.quadraticCurveTo(x, y + H, x, y + H - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  const hole = new Path();
  hole.absarc(0, H / 2 - 0.14, 0.05, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 4,
    curveSegments: 24,
  });
  geometry.center();
  return geometry;
}

/** Soft elliptical contact shadow, drawn once into a small canvas. */
function shadowTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // A circle squashed into an ellipse that fills the canvas edge to edge.
    ctx.translate(64, 32);
    ctx.scale(1, 0.5);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 63);
    g.addColorStop(0, "rgba(0,0,0,0.8)");
    g.addColorStop(0.4, "rgba(0,0,0,0.38)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-64, -64, 128, 128);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function isSoftwareRenderer(renderer: WebGLRenderer): boolean {
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

export function mountMaterialStudy(stage: HTMLElement): (() => void) | null {
  const chips = [...stage.querySelectorAll<HTMLElement>("[data-study-chip]")];
  if (chips.length !== FINISHES.length) return null;

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "low-power",
      failIfMajorPerformanceCaveat: true,
    });
  } catch {
    return null;
  }
  // A software rasteriser would cost battery and frames for a decorative scene.
  if (isSoftwareRenderer(renderer)) {
    renderer.dispose();
    renderer.forceContextLoss();
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  stage.prepend(canvas);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04).texture;
  scene.environment = environment;
  scene.environmentIntensity = 0.45;

  const key = new DirectionalLight(0xfff1e0, 2.4);
  key.position.set(-4, 6, 7);
  const rim = new DirectionalLight(0xffffff, 0.7);
  rim.position.set(5, 2, -4);
  scene.add(key, rim);

  const camera = new PerspectiveCamera(26, 1, 0.1, 100);
  camera.position.set(0, 0.55, 12);
  camera.lookAt(0, 0, 0);

  const geometry = slabGeometry();
  const shadowGeometry = new PlaneGeometry(1, 1);
  const shadowMap = shadowTexture();
  const materials: MeshStandardMaterial[] = [];
  const shadowMaterials: MeshBasicMaterial[] = [];

  const slabs = FINISHES.map((finish) => {
    const material = woodMaterial(finish);
    materials.push(material);
    const mesh = new Mesh(geometry, material);
    const holder = new Group();
    holder.add(mesh);
    const shadowMaterial = new MeshBasicMaterial({
      map: shadowMap,
      color: 0x2a1f16,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    shadowMaterials.push(shadowMaterial);
    const shadow = new Mesh(shadowGeometry, shadowMaterial);
    scene.add(holder, shadow);
    return { holder, mesh, shadow, shadowMaterial, size: 1, base: new Vector3(), lift: 0, liftTarget: 0, turn: 0 };
  });

  /* Layout: place each slab exactly where its CSS chip sits on screen. */

  const ray = new Vector3();
  const toWorld = (sx: number, sy: number, width: number, height: number) => {
    ray.set((sx / width) * 2 - 1, -(sy / height) * 2 + 1, 0.5).unproject(camera);
    ray.sub(camera.position).normalize();
    const t = -camera.position.z / ray.z;
    return camera.position.clone().addScaledVector(ray, t);
  };

  const layout = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
    chips.forEach((chip, i) => {
      const slab = slabs[i];
      if (!slab) return;
      const c = chip.getBoundingClientRect();
      // Measure without the chip's CSS tilt: use its layout box.
      const width = chip.offsetWidth;
      const cx = c.left + c.width / 2 - rect.left;
      const cy = c.top + c.height / 2 - rect.top;
      const left = toWorld(cx - width / 2, cy, rect.width, rect.height);
      const right = toWorld(cx + width / 2, cy, rect.width, rect.height);
      const center = toWorld(cx, cy, rect.width, rect.height);
      // A little narrower than the chip so turning slabs never touch.
      slab.size = (left.distanceTo(right) / W) * 0.86;
      slab.base.copy(center);
      slab.mesh.scale.setScalar(slab.size);
      slab.shadow.scale.set(slab.size * 1.2, slab.size * 0.3, 1);
    });
    dirty = true;
  };

  /* Interaction: the DOM links drive the lift. */

  let active = -1;
  const indexOf = (target: EventTarget | null) => {
    const link = target instanceof Element ? target.closest<HTMLElement>("[data-study-link]") : null;
    return link ? Number(link.dataset.studyLink) : -1;
  };
  const setActive = (i: number) => {
    active = i;
    slabs.forEach((slab, n) => (slab.liftTarget = n === i ? 1 : 0));
    wake();
  };
  const onOver = (e: Event) => setActive(indexOf(e.target));
  const onOut = (e: Event) => {
    const next = indexOf((e as PointerEvent | FocusEvent).relatedTarget);
    if (next !== active) setActive(next);
  };
  stage.addEventListener("pointerover", onOver);
  stage.addEventListener("pointerout", onOut);
  stage.addEventListener("focusin", onOver);
  stage.addEventListener("focusout", onOut);

  /* Frame loop: scroll progress -> turn; lift eased; idle when settled. */

  let visible = false;
  let running = false;
  let dirty = true;
  let last = 0;
  let drawn = false;
  let breathing = 0;

  const scrollProgress = () => {
    const r = stage.getBoundingClientRect();
    const vh = window.innerHeight;
    return MathUtils.clamp((vh - r.top) / (vh + r.height), 0, 1);
  };

  const frame = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
    last = now;
    const ease = 1 - Math.exp(-dt * 3.2);
    const progress = scrollProgress();
    breathing += dt;
    let moving = false;

    slabs.forEach((slab, i) => {
      // Each slab turns on its own phase as the band scrolls past.
      const turnTarget = (progress - 0.5) * 1.15 + (i - 1) * 0.16 + Math.sin(breathing * 0.35 + i * 1.7) * 0.012;
      slab.turn += (turnTarget - slab.turn) * ease;
      slab.lift += (slab.liftTarget - slab.lift) * (1 - Math.exp(-dt * 6));
      if (Math.abs(turnTarget - slab.turn) > 0.0005 || Math.abs(slab.liftTarget - slab.lift) > 0.001) moving = true;

      const lift = slab.lift;
      slab.holder.position.set(slab.base.x, slab.base.y + lift * 0.06 * slab.size, lift * 0.55 * slab.size);
      slab.holder.rotation.set(-0.06 + lift * 0.05, slab.turn * (1 - lift * 0.75), (i - 1) * -0.025 * (1 - lift));
      const bottom = slab.base.y - (H / 2) * slab.size;
      slab.shadow.position.set(slab.base.x, bottom - 0.02 * slab.size, -0.08 * slab.size);
      slab.shadow.scale.set(slab.size * (1.2 + lift * 0.3), slab.size * (0.3 + lift * 0.08), 1);
      slab.shadowMaterial.opacity = 0.55 - lift * 0.3;
    });

    if (moving || dirty) {
      renderer.render(scene, camera);
      dirty = false;
      if (!drawn) {
        drawn = true;
        stage.dataset.mode = "3d";
      }
    }
  };

  const wake = () => {
    if (visible && !document.hidden && !running) {
      running = true;
      last = 0;
      renderer.setAnimationLoop(frame);
    }
  };
  const sleep = () => {
    running = false;
    renderer.setAnimationLoop(null);
  };

  const onScreen = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    if (visible) wake();
    else sleep();
  });
  onScreen.observe(stage);
  const onVisibility = () => (document.hidden ? sleep() : wake());
  document.addEventListener("visibilitychange", onVisibility);
  const resize = new ResizeObserver(() => {
    layout();
    wake();
  });
  resize.observe(stage);

  layout();
  // Compile shaders now so the first visible frame doesn't stall.
  renderer.compile(scene, camera);

  return () => {
    sleep();
    onScreen.disconnect();
    resize.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    stage.removeEventListener("pointerover", onOver);
    stage.removeEventListener("pointerout", onOut);
    stage.removeEventListener("focusin", onOver);
    stage.removeEventListener("focusout", onOut);
    geometry.dispose();
    shadowGeometry.dispose();
    shadowMap.dispose();
    materials.forEach((m) => m.dispose());
    shadowMaterials.forEach((m) => m.dispose());
    environment.dispose();
    pmrem.dispose();
    room.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    delete stage.dataset.mode;
  };
}
