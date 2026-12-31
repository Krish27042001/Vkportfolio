import * as THREE from 'three';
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

  // WebGL support check
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  try { gl = canvas.getContext('webgl2') || canvas.getContext('webgl'); } catch { gl = null; }
  if (!gl) {
    fallback?.classList.add('show');
    canvas.style.display = 'none';
    return;
  }

  // Lenis smooth scroll
  let lenis: Lenis | null = null;
  if (!prefersReduced) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => { lenis?.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 8);

  // Lights (studio feel)
  const ambient = new THREE.AmbientLight(0xffffff, 0.9);
  scene.add(ambient);
  const key = new THREE.DirectionalLight(0xfff6ea, 1.6);
  key.position.set(4, 5, 6);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfd0ff, 0.8);
  fill.position.set(-5, 1, 4);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0x2f5bff, 1.4);
  rim.position.set(-3, 3, -4);
  scene.add(rim);

  // The Orb (one object that morphs by scaling/reshaping across scenes)
  const orbGroup = new THREE.Group();
  scene.add(orbGroup);

  const orbGeo = new THREE.SphereGeometry(1.25, isMobile ? 40 : 72, isMobile ? 40 : 72);
  const orbMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8d4ce,
    metalness: 0.55,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    reflectivity: 1,
    envMapIntensity: 1.1,
  });
  const orb = new THREE.Mesh(orbGeo, orbMat);
  orbGroup.add(orb);

  // wireframe shell
  const wireGeo = new THREE.SphereGeometry(1.42, 18, 18);
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x2f5bff, wireframe: true, transparent: true, opacity: 0.12 });
  const wire = new THREE.Mesh(wireGeo, wireMat);
  orbGroup.add(wire);

  // inner glow core
  const coreGeo = new THREE.SphereGeometry(0.55, 32, 32);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0x2f5bff, transparent: true, opacity: 0.14 });
  const core = new THREE.Mesh(coreGeo, coreMat);
  orbGroup.add(core);

  // Orbiting rings/particles
  const particleCount = isMobile ? 90 : 240;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(particleCount * 3);
  const pBase: number[] = [];
  for (let i = 0; i < particleCount; i++) {
    const r = 1.9 + Math.random() * 1.6;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = r * Math.sin(phi) * Math.sin(theta);
    const z = r * Math.cos(phi) * 0.55;
    pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
    pBase.push(x, y, z);
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({ color: 0x2f5bff, size: isMobile ? 0.03 : 0.025, transparent: true, opacity: 0.55 });
  const points = new THREE.Points(pGeo, pMat);
  orbGroup.add(points);

  // A phone-like block (hidden until work scene) — simple premium shape
  const phoneGroup = new THREE.Group();
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 2.25, 0.1),
    new THREE.MeshPhysicalMaterial({ color: 0x1a1d24, metalness: 0.7, roughness: 0.25, clearcoat: 0.8 })
  );
  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 2.05),
    new THREE.MeshBasicMaterial({ color: 0x4f6ea8 })
  );
  phoneScreen.position.z = 0.055;
  phoneGroup.add(phoneBody);
  phoneGroup.add(phoneScreen);
  phoneGroup.visible = false;
  scene.add(phoneGroup);

  // Funnel ring (for results scene)
  const funnelGroup = new THREE.Group();
  const funnelMat = new THREE.MeshBasicMaterial({ color: 0x7fa0ff, wireframe: true, transparent: true, opacity: 0.18 });
  const f1 = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 0.4, 2.6, 28, 1, true), funnelMat);
  funnelGroup.add(f1);
  funnelGroup.visible = false;
  funnelGroup.position.y = 0.2;
  scene.add(funnelGroup);

  // Positioning by scene
  const layout = () => {
    const mobile = window.matchMedia('(max-width: 768px)').matches;
    if (mobile) {
      orbGroup.position.set(0, 0.9, 0);
      orbGroup.scale.setScalar(0.72);
      phoneGroup.position.set(0, 0.6, 0);
      funnelGroup.position.set(0, 0.4, 0);
    } else {
      orbGroup.position.set(2.1, -0.1, 0);
      orbGroup.scale.setScalar(1);
      phoneGroup.position.set(-1.8, -0.1, 0);
      funnelGroup.position.set(0, 0.2, 0);
    }
  };
  layout();

  // Mouse parallax
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = (e: PointerEvent) => {
    pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  if (!coarse) window.addEventListener('pointermove', onPointer);

  // Scroll-driven scene states
  const setOrbColor = (hex: number, emissive = 0x000000) => {
    orbMat.color.setHex(hex);
    coreMat.color.setHex(emissive);
  };

  const hero = document.getElementById('hero');
  const services = document.getElementById('services');
  const tools = document.getElementById('tools');
  const work = document.getElementById('work');
  const results = document.getElementById('results');
  const contact = document.getElementById('contact');

  // Helper to animate orb state
  const toState = (opts: { x?: number; y?: number; z?: number; s?: number; rx?: number; ry?: number; wire?: number; core?: number; points?: number; color?: number; coreColor?: number; phone?: boolean; funnel?: boolean; pScale?: number }) => {
    const mobile = window.matchMedia('(max-width: 768px)').matches;
    const dx = mobile ? 0 : (opts.x ?? 2.1);
    const dy = mobile ? 0.9 : (opts.y ?? -0.1);
    const ds = (opts.s ?? 1) * (mobile ? 0.72 : 1);
    gsap.to(orbGroup.position, { x: dx, y: dy, z: opts.z ?? 0, duration: 1.2, ease: 'power3.out', overwrite: 'auto' });
    gsap.to(orbGroup.scale, { x: ds, y: ds, z: ds, duration: 1.2, ease: 'power3.out', overwrite: 'auto' });
    gsap.to(orbGroup.rotation, { x: opts.rx ?? 0, y: opts.ry ?? 0, duration: 1.2, ease: 'power3.out', overwrite: 'auto' });
    gsap.to(wireMat, { opacity: opts.wire ?? 0.12, duration: 0.8, overwrite: 'auto' });
    gsap.to(coreMat, { opacity: opts.core ?? 0.14, duration: 0.8, overwrite: 'auto' });
    gsap.to(pMat, { opacity: opts.points ?? 0.55, duration: 0.8, overwrite: 'auto' });
    gsap.to(points.scale, { x: opts.pScale ?? 1, y: opts.pScale ?? 1, z: opts.pScale ?? 1, duration: 1.2, ease: 'power3.out', overwrite: 'auto' });
    if (opts.color) gsap.to(orbMat.color, { r: ((opts.color >> 16) & 255) / 255, g: ((opts.color >> 8) & 255) / 255, b: (opts.color & 255) / 255, duration: 0.9, overwrite: 'auto' });
    if (opts.coreColor) gsap.to(coreMat.color, { r: ((opts.coreColor >> 16) & 255) / 255, g: ((opts.coreColor >> 8) & 255) / 255, b: (opts.coreColor & 255) / 255, duration: 0.9, overwrite: 'auto' });
    phoneGroup.visible = !!opts.phone;
    funnelGroup.visible = !!opts.funnel;
    orb.visible = !opts.phone && !opts.funnel;
    wire.visible = !opts.phone && !opts.funnel;
    core.visible = !opts.phone && !opts.funnel;
    points.visible = !opts.funnel;
  };

  // ScrollTriggers
  if (!prefersReduced) {
    ScrollTrigger.create({ trigger: hero, start: 'top center', end: 'bottom center', onEnter: () => toState({ x: 2.1, y: -0.1, s: 1, wire: 0.12, points: 0.55, pScale: 1, color: 0xd8d4ce, coreColor: 0x2f5bff }), onEnterBack: () => toState({ x: 2.1, y: -0.1, s: 1, wire: 0.12, points: 0.55, pScale: 1, color: 0xd8d4ce, coreColor: 0x2f5bff, phone: false, funnel: false }) });

    ScrollTrigger.create({ trigger: services, start: 'top center', end: 'bottom center',
      onEnter: () => toState({ x: 2.5, y: 0.0, s: 0.78, wire: 0.22, core: 0.32, points: 0.18, pScale: 0.7, color: 0xcfd7e6, coreColor: 0x2f5bff, phone: false, funnel: false }),
      onEnterBack: () => toState({ x: 2.5, y: 0.0, s: 0.78, wire: 0.22, core: 0.32, points: 0.18, pScale: 0.7, color: 0xcfd7e6, coreColor: 0x2f5bff, phone: false, funnel: false })
    });

    ScrollTrigger.create({ trigger: tools, start: 'top center', end: 'bottom center',
      onEnter: () => toState({ x: 0, y: -0.2, s: 0.65, wire: 0.35, core: 0.45, points: 0.08, pScale: 0.4, color: 0xbcc7dd, coreColor: 0x2f5bff, phone: false, funnel: false }),
      onEnterBack: () => toState({ x: 0, y: -0.2, s: 0.65, wire: 0.35, core: 0.45, points: 0.08, pScale: 0.4, color: 0xbcc7dd, coreColor: 0x2f5bff, phone: false, funnel: false })
    });

    ScrollTrigger.create({ trigger: work, start: 'top center', end: 'bottom center',
      onEnter: () => { toState({ x: -2.2, y: -0.1, s: 0.6, points: 0.0, phone: true, funnel: false }); gsap.to(phoneGroup.rotation, { y: -0.35, x: 0.08, duration: 1.2, ease: 'power3.out' }); },
      onEnterBack: () => { toState({ x: -2.2, y: -0.1, s: 0.6, points: 0.0, phone: true, funnel: false }); gsap.to(phoneGroup.rotation, { y: -0.35, x: 0.08, duration: 1.2, ease: 'power3.out' }); }
    });

    ScrollTrigger.create({ trigger: results, start: 'top center', end: 'bottom center',
      onEnter: () => { toState({ x: 0, y: 0.2, s: 1, points: 0.12, phone: false, funnel: true }); gsap.to(funnelGroup.rotation, { y: Math.PI * 2, duration: 12, ease: 'none', repeat: -1 }); },
      onEnterBack: () => { toState({ x: 0, y: 0.2, s: 1, points: 0.12, phone: false, funnel: true }); }
    });

    ScrollTrigger.create({ trigger: contact, start: 'top center', end: 'bottom center',
      onEnter: () => toState({ x: 2.4, y: -0.2, s: 0.85, wire: 0.14, core: 0.2, points: 0.45, pScale: 0.9, color: 0xd8d4ce, coreColor: 0x2f5bff, phone: false, funnel: false }),
      onEnterBack: () => toState({ x: 2.4, y: -0.2, s: 0.85, wire: 0.14, core: 0.2, points: 0.45, pScale: 0.9, color: 0xd8d4ce, coreColor: 0x2f5bff, phone: false, funnel: false })
    });
  } else {
    // static reduced motion placement
    toState({ x: 2.1, y: -0.1, s: 1, wire: 0.12, points: 0.2 });
  }

  // Animate
  const clock = new THREE.Clock();
  let raf = 0;
  const tick = () => {
    const t = clock.getElapsedTime();
    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;

    if (!prefersReduced) {
      orbGroup.rotation.y += 0.0022;
      orbGroup.rotation.x = pointer.y * 0.12;
      orbGroup.rotation.y += pointer.x * 0.002;
      orb.position.y = Math.sin(t * 0.7) * 0.06;
      wire.rotation.y = -t * 0.08;
      wire.rotation.x = t * 0.04;
      points.rotation.y = t * 0.035;
      phoneGroup.position.y = (window.matchMedia('(max-width: 768px)').matches ? 0.6 : -0.1) + Math.sin(t * 0.8) * 0.05;
      if (funnelGroup.visible) funnelGroup.rotation.y = t * 0.18;
    }

    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  tick();

  // Resize
  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.matchMedia('(max-width: 768px)').matches ? 1.5 : 2));
    layout();
    ScrollTrigger.refresh();
  };
  window.addEventListener('resize', onResize);

  // Pause when tab hidden
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); }
    else { clock.getDelta(); raf = requestAnimationFrame(tick); }
  });
}
