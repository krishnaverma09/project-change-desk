import {
  AmbientLight, BoxGeometry, Color, DirectionalLight, GridHelper, Group,
  Mesh, MeshStandardMaterial, OrthographicCamera, Scene, WebGLRenderer,
} from "three";
import { gsap } from "gsap";

export function mountFacade(host: HTMLElement, initial: boolean) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  const scene = new Scene();
  const camera = new OrthographicCamera(-5, 5, 4, -4, 0.1, 50);
  camera.position.set(9, 6.5, 12);
  camera.lookAt(0, 1.28, 0);
  scene.add(new AmbientLight(0xfff0d8, 2));
  const sun = new DirectionalLight(0xffe2c0, 2.65);
  sun.position.set(-4, 8, 7);
  scene.add(sun);

  const model = new Group();
  scene.add(model);
  const clay = new MeshStandardMaterial({ color: initial ? "#9e4b32" : "#bdab88", roughness: 0.9 });
  const stone = new MeshStandardMaterial({ color: "#aaa28b", roughness: 0.95 });
  const metal = new MeshStandardMaterial({ color: "#222b24", roughness: 0.76 });
  const glass = new MeshStandardMaterial({ color: "#465743", roughness: 0.4 });
  const roof = new MeshStandardMaterial({ color: "#bdb49b", roughness: 0.9 });
  const materials = [clay, stone, metal, glass, roof];
  const geometries: BoxGeometry[] = [];

  function block(w: number, h: number, d: number, x: number, y: number, z: number, material: MeshStandardMaterial) {
    const geometry = new BoxGeometry(w, h, d);
    geometries.push(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    model.add(mesh);
  }

  block(7.1, 0.18, 4.8, 0, -0.10, 0.03, stone);
  block(5.9, 0.25, 3.6, 0, 0.13, 0.05, metal);
  block(4.9, 2.8, 2.7, -0.1, 1.65, -0.1, metal);
  block(5.04, 0.16, 2.84, -0.1, 3.11, -0.1, roof);
  block(1.45, 1.85, 2, 2.62, 1.14, -0.18, stone);
  block(1.55, 0.14, 2.1, 2.62, 2.13, -0.18, roof);
  block(4.86, 2.5, 0.045, -0.1, 1.66, 1.27, glass);

  for (let i = 0; i <= 12; i++) {
    block(0.17, 2.66, 0.24, -2.43 + i * 0.389, 1.63, 1.41, clay);
  }
  for (const height of [0.42, 1.25, 2.08, 2.92]) {
    block(4.95, 0.09, 0.23, -0.1, height, 1.44, clay);
    block(0.13, 0.07, 2.62, -2.59, height, -0.08, clay);
  }
  block(1.32, 1.55, 0.09, 2.62, 1.07, 0.86, metal);
  for (const x of [2.21, 2.61, 3.01]) block(0.31, 1.22, 0.05, x, 1.02, 0.92, glass);
  const grid = new GridHelper(13, 22, 0x696a52, 0x42483a);
  grid.position.y = -0.21;
  scene.add(grid);

  let disposed = false;
  let visible = true;
  let tween: gsap.core.Tween | undefined;
  const motion = { value: initial ? 1 : 0 };
  const limestone = new Color("#bdab88");
  const terracotta = new Color("#9e4b32");
  const draw = () => {
    if (disposed || !visible) return;
    clay.color.copy(limestone).lerp(terracotta, motion.value);
    renderer.render(scene, camera);
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    const halfWidth = Math.max(4.35, 3.0 * w / h);
    const halfHeight = halfWidth * h / w;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    draw();
  };
  const sizes = new ResizeObserver(resize);
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) { tween?.resume(); draw(); }
    else tween?.pause();
  });
  const lost = (event: Event) => {
    event.preventDefault();
    host.dataset.ready = "false";
  };
  const restored = () => { resize(); host.dataset.ready = "true"; };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  host.append(canvas);
  sizes.observe(host);
  viewport.observe(host);
  resize();
  host.dataset.ready = "true";

  return {
    update(revised: boolean) {
      tween?.kill();
      tween = gsap.to(motion, { value: revised ? 1 : 0, duration: 0.55, ease: "power2.out", onUpdate: draw, paused: !visible });
    },
    dispose() {
      disposed = true;
      tween?.kill();
      sizes.disconnect();
      viewport.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      grid.geometry.dispose();
      grid.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      delete host.dataset.ready;
    },
  };
}
