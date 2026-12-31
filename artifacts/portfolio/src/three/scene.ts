import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export function initScene3D() {
  const canvas = document.getElementById('webgl') as HTMLCanvasElement | null;
  const fallback = document.getElementById('webgl-fallback');
  if (!canvas) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;

  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  try { gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as any; } catch { gl = null; }
  if (!gl) {
    fallback?.classList.add('show');
    canvas.style.display = 'none';
    return;
  }

  let lenis: Lenis | null = null;
  if (!prefersReduced) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => { lenis?.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07061a, 0.012);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.1, 8.8);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const ambient = new THREE.AmbientLight(0xb8b4ff, 0.35);
  scene.add(ambient);
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(4, 5, 6);
  scene.add(key);
  const rimViolet = new THREE.DirectionalLight(0x7b5cff, 3.0);
  rimViolet.position.set(-5, 2, -3);
  scene.add(rimViolet);
  const rimCyan = new THREE.DirectionalLight(0x29e0ff, 2.4);
  rimCyan.position.set(5, -1, -2);
  scene.add(rimCyan);
  const under = new THREE.PointLight(0xff5c7a, 1.0, 20);
  under.position.set(0, -3, 2);
  scene.add(under);

  // Aurora background plane
  const auroraMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(0x07061a) },
      uColorB: { value: new THREE.Color(0x17104a) },
      uViolet: { value: new THREE.Color(0x7b5cff) },
      uCyan: { value: new THREE.Color(0x29e0ff) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uViolet;
      uniform vec3 uCyan;
      float noise(vec2 p){
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float smoothNoise(vec2 p){
        vec2 i = floor(p);
        vec2 f = fract(p);
        float a = noise(i);
        float b = noise(i + vec2(1.0, 0.0));
        float c = noise(i + vec2(0.0, 1.0));
        float d = noise(i + vec2(1.0, 1.0));
        vec2 u = f*f*(3.0-2.0*f);
        return mix(a, b, u.x) + (c - a)*u.y*(1.0 - u.x) + (d - b)*u.x*u.y;
      }
      void main() {
        vec2 uv = vUv;
        float t = uTime * 0.06;
        float n1 = smoothNoise(uv * 2.2 + vec2(t, -t * 0.6));
        float n2 = smoothNoise(uv * 3.5 + vec2(-t * 0.4, t * 0.8));
        float band = smoothstep(0.15, 0.85, uv.y + n1 * 0.18 - 0.1);
        vec3 base = mix(uColorA, uColorB, band);
        float aur = smoothstep(0.45, 0.9, n1) * smoothstep(0.2, 0.8, n2);
        float aur2 = smoothstep(0.5, 0.95, n2) * (1.0 - smoothstep(0.0, 0.6, uv.y));
        vec3 col = base;
        col += uViolet * aur * 0.55 * (0.6 + 0.4 * sin(t * 2.0 + uv.x * 3.0));
        col += uCyan * aur2 * 0.45 * (0.6 + 0.4 * cos(t * 1.6 + uv.x * 2.0));
        float vign = smoothstep(1.1, 0.2, distance(uv, vec2(0.5, 0.45)));
        col *= 0.75 + vign * 0.35;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const aurora = new THREE.Mesh(new THREE.PlaneGeometry(30, 18, 1, 1), auroraMat);
  aurora.position.set(0, 0, -6);
  scene.add(aurora);

  const heroGroup = new THREE.Group();
  scene.add(heroGroup);

  const placeHero = () => {
    const mobile = window.matchMedia('(max-width: 768px)').matches;
    heroGroup.position.set(mobile ? 0 : 1.95, mobile ? 0.65 : -0.05, 0);
    // ~60% of screen height in view terms: scale orb up
    heroGroup.scale.setScalar(mobile ? 0.82 : 1.08);
  };
  placeHero();

  // Big glass orb
  const orbRadius = 1.75;
  const orbGeo = new THREE.SphereGeometry(orbRadius, isMobile ? 64 : 128, isMobile ? 64 : 128);
  const orbMat = new THREE.MeshPhysicalMaterial({
    color: 0xa89aff,
    metalness: 0.05,
    roughness: 0.05,
    transmission: isMobile ? 0 : 0.94,
    thickness: 1.4,
    ior: 1.45,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 2.0,
    transparent: true,
    opacity: isMobile ? 0.78 : 0.96,
    specularIntensity: 1,
  });
  const orb = new THREE.Mesh(orbGeo, orbMat);
  heroGroup.add(orb);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 48, 48),
    new THREE.MeshBasicMaterial({ color: 0x7b5cff, transparent: true, opacity: 0.24 })
  );
  heroGroup.add(core);
  const core2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0x29e0ff, transparent: true, opacity: 0.4 })
  );
  heroGroup.add(core2);

  const ringMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8e4ff,
    metalness: 1,
    roughness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 2.4,
    iridescence: 0.35,
    iridescenceIOR: 1.3,
  } as any);
  const rings: THREE.Mesh[] = [];
  const ringDefs = [
    { r: 2.25, tube: 0.042, rx: Math.PI / 2, ry: 0.35, rz: 0 },
    { r: 2.5, tube: 0.026, rx: Math.PI / 2.35, ry: -0.65, rz: 0.5 },
    { r: 2.05, tube: 0.02, rx: Math.PI / 1.75, ry: 0.9, rz: -0.3 },
  ];
  ringDefs.forEach((d) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(d.r, d.tube, 28, 180), ringMat);
    ring.rotation.set(d.rx, d.ry, d.rz);
    heroGroup.add(ring);
    rings.push(ring);
  });

  const accentRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.35, 0.012, 16, 160),
    new THREE.MeshBasicMaterial({ color: 0x29e0ff, transparent: true, opacity: 0.75 })
  );
  accentRing.rotation.set(Math.PI / 2.2, 0.2, 0);
  heroGroup.add(accentRing);

  // Orbiting items (logo tiles + post cards)
  const orbitGroup = new THREE.Group();
  heroGroup.add(orbitGroup);

  type OrbitItem = { mesh: THREE.Object3D; radius: number; speed: number; offset: number; y: number; phase: number; };
  const orbitItems: OrbitItem[] = [];

  const makeLabelTexture = (label: string, accent: string) => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#141033';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 220, 220);
    ctx.fillStyle = '#F5F4FF';
    ctx.font = 'bold 64px Manrope, Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 128);
    ctx.fillStyle = accent;
    ctx.fillRect(18, 210, 220, 10);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const tileDefs = [
    { label: 'IG', accent: '#FF5C7A', r: 2.85, y: 0.9, speed: 0.18, offset: 0, size: 0.44 },
    { label: 'YT', accent: '#FF5C7A', r: 3.15, y: -0.55, speed: 0.14, offset: 1.2, size: 0.4 },
    { label: 'LI', accent: '#29E0FF', r: 2.65, y: -1.1, speed: 0.16, offset: 2.4, size: 0.38 },
    { label: 'G', accent: '#7B5CFF', r: 3.35, y: 0.35, speed: 0.12, offset: 3.6, size: 0.42 },
    { label: 'AD', accent: '#29E0FF', r: 2.45, y: 1.35, speed: 0.2, offset: 4.6, size: 0.36 },
  ];

  tileDefs.forEach((def, i) => {
    const geo = new THREE.BoxGeometry(def.size, def.size, def.size * 0.34);
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0x2a2260,
      metalness: 0.15,
      roughness: 0.1,
      transmission: isMobile ? 0 : 0.5,
      thickness: 0.6,
      transparent: true,
      opacity: 0.96,
      clearcoat: 1,
      envMapIntensity: 1.8,
    });
    const face = new THREE.MeshBasicMaterial({ map: makeLabelTexture(def.label, def.accent) });
    const mats = [glass, glass, glass, glass, face, glass];
    const cube = new THREE.Mesh(geo, mats);
    (cube as any).userData = { baseScale: 1, hovered: false, pinned: false, accent: def.accent };
    orbitGroup.add(cube);
    orbitItems.push({ mesh: cube, radius: def.r, speed: def.speed, offset: def.offset, y: def.y, phase: i * 0.4 });
  });

  const postDefs = [
    { w: 0.9, h: 1.15, r: 3.0, y: 0.1, speed: -0.1, offset: 0.6, c1: '#7B5CFF', c2: '#29E0FF' },
    { w: 1.0, h: 0.72, r: 3.5, y: 1.0, speed: -0.08, offset: 2.1, c1: '#FF5C7A', c2: '#7B5CFF' },
    { w: 0.75, h: 1.0, r: 2.8, y: -1.25, speed: -0.13, offset: 4.1, c1: '#29E0FF', c2: '#17104A' },
  ];
  postDefs.forEach((p, i) => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = Math.round(256 * (p.h / p.w));
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 256, c.height);
    g.addColorStop(0, p.c1); g.addColorStop(1, p.c2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = 'rgba(245,244,255,0.9)';
    ctx.fillRect(24, 24, c.width - 48, 10);
    ctx.fillRect(24, 52, (c.width - 48) * 0.6, 10);
    ctx.fillStyle = 'rgba(245,244,255,0.18)';
    ctx.fillRect(24, c.height - 90, c.width - 48, 60);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(p.w, p.h),
      new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, opacity: 0.92, roughness: 0.25, metalness: 0.1, side: THREE.DoubleSide, envMapIntensity: 0.8 })
    );
    (card as any).userData = { pinned: false, hovered: false };
    orbitGroup.add(card);
    orbitItems.push({ mesh: card, radius: p.r, speed: p.speed, offset: p.offset, y: p.y, phase: i });
  });

  // Stars (3 depth layers)
  const starGroup = new THREE.Group();
  scene.add(starGroup);
  const starLayers = [
    { count: isMobile ? 120 : 350, z: -8, size: 0.015, opacity: 0.35 },
    { count: isMobile ? 80 : 220, z: -4, size: 0.022, opacity: 0.55 },
    { count: isMobile ? 40 : 120, z: -2, size: 0.032, opacity: 0.8 },
  ];
  starLayers.forEach((layer) => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(layer.count * 3);
    for (let i = 0; i < layer.count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 18;
      pos[i * 3 + 2] = layer.z + (Math.random() - 0.5) * 2.5;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xf5f4ff, size: layer.size, transparent: true, opacity: layer.opacity, sizeAttenuation: true });
    starGroup.add(new THREE.Points(geo, mat));
  });

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), isMobile ? 0.32 : 0.7, 0.7, 0.22);
  composer.addPass(bloom);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const onPointer = (e: PointerEvent) => {
    pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
    ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
  };
  window.addEventListener('pointermove', onPointer);

  const tileMeshes = orbitItems.map((o) => o.mesh);
  const setHovered = () => {
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(tileMeshes, false);
    const hit = hits[0]?.object;
    orbitItems.forEach((item) => {
      const mesh: any = item.mesh;
      mesh.userData.hovered = hit === mesh;
    });
  };

  window.addEventListener('pointerdown', (e) => {
    ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
    ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(tileMeshes, false);
    const obj = hits[0]?.object as any;
    if (obj) obj.userData.pinned = !obj.userData.pinned;
  });

  // Hero scroll (subtle) - keep hero as the active 3D for now
  if (!prefersReduced) {
    const hero = document.getElementById('hero');
    if (hero) {
      gsap.to(heroGroup.rotation, {
        y: Math.PI * 0.55,
        x: 0.16,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 1 }
      });
      gsap.to(camera.position, {
        z: 7.4,
        y: -0.15,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 1 }
      });
    }
    // fade hero group out as we leave hero so later sections aren't confusing (hero-only build)
    const services = document.getElementById('services');
    if (services) {
      ScrollTrigger.create({
        trigger: services,
        start: 'top 80%',
        end: 'top 30%',
        scrub: true,
        onUpdate: (self) => {
          heroGroup.visible = self.progress < 0.98;
          heroGroup.position.y = (window.matchMedia('(max-width: 768px)').matches ? 0.65 : -0.05) - self.progress * 0.8;
          (auroraMat.uniforms as any).uTime.value += 0; // noop
          heroGroup.traverse((obj: any) => {
            if (obj.material && 'opacity' in obj.material && obj.material.transparent) {
              // don't mess with authored opacities; use visible toggle only
            }
          });
        }
      });
    }
  }

  const clock = new THREE.Clock();
  let raf = 0;
  const renderFrame = () => {
    const t = clock.getElapsedTime();
    pointer.x += (pointer.tx - pointer.x) * 0.035;
    pointer.y += (pointer.ty - pointer.y) * 0.035;

    (auroraMat.uniforms as any).uTime.value = t;

    if (!prefersReduced) {
      orb.position.y = Math.sin(t * 0.7) * 0.08;
      core.scale.setScalar(1 + Math.sin(t * 1.2) * 0.04);
      core2.scale.setScalar(1 + Math.cos(t * 1.6) * 0.06);

      rings[0].rotation.z += 0.0018;
      rings[1].rotation.z -= 0.0014;
      rings[2].rotation.z += 0.0011;
      rings[0].rotation.x = Math.PI / 2 + Math.sin(t * 0.25) * 0.06;
      accentRing.rotation.z -= 0.002;

      heroGroup.rotation.x += ((pointer.y * -0.16) - heroGroup.rotation.x * 0.15) * 0.02;
      heroGroup.rotation.y += (pointer.x * 0.12) * 0.01;

      orbitItems.forEach((item) => {
        const a = t * item.speed + item.offset;
        const bob = Math.sin(t * 0.9 + item.phase) * 0.12;
        item.mesh.position.x = Math.cos(a) * item.radius;
        item.mesh.position.z = Math.sin(a) * item.radius * 0.55;
        item.mesh.position.y = item.y + bob;
        item.mesh.lookAt(camera.position);
        const mesh: any = item.mesh;
        const target = mesh.userData.pinned ? 1.8 : (mesh.userData.hovered ? 1.35 : 1.0);
        const s = THREE.MathUtils.lerp(item.mesh.scale.x, target, 0.08);
        item.mesh.scale.setScalar(s);
      });

      starGroup.rotation.y = t * 0.005;
      starGroup.position.x = pointer.x * 0.15;
      starGroup.position.y = -pointer.y * 0.1;
    }

    if (!coarse) setHovered();
    composer.render();
  };

  const tick = () => {
    renderFrame();
    raf = requestAnimationFrame(tick);
  };

  if (prefersReduced) {
    renderFrame(); // single frame
  } else {
    tick();
  }

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.matchMedia('(max-width: 768px)').matches ? 1.25 : 2));
    placeHero();
    ScrollTrigger.refresh();
  };
  window.addEventListener('resize', onResize);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); }
    else if (!prefersReduced) { clock.getDelta(); raf = requestAnimationFrame(tick); }
  });
}
