import { ArrowDown, ArrowRight, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { NavView } from '../types';

interface Hero3DSceneProps {
  openComplaintsCount: number;
  pendingLabsCount: number;
  upcomingEventsCount: number;
  onNavigate: (view: NavView) => void;
  onScrollToCampusMap: () => void;
}

interface FloatingItemHandle {
  id: string;
  label: string;
  targetView: NavView;
  group: THREE.Group;
  basePos: THREE.Vector3;
  phase: number;
  rotSpeed: [number, number];
  hovered: boolean;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createLaptopScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 320);

    // Top bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 42);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(20, 14, 90, 14);

    // Cards
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 62, 145, 76);
    ctx.fillRect(184, 62, 145, 76);
    ctx.fillRect(344, 62, 145, 76);

    ctx.fillStyle = '#2563eb';
    ctx.fillRect(38, 78, 48, 10);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(198, 78, 48, 10);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(358, 78, 48, 10);

    // Chart bars
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 158, 464, 136);
    const barHeights = [54, 82, 46, 98, 72, 105, 64, 88];
    barHeights.forEach((h, i) => {
      ctx.fillStyle = i % 2 === 0 ? '#3b82f6' : '#0ea5e9';
      ctx.fillRect(52 + i * 52, 274 - h, 28, h);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function Hero3DScene({
  openComplaintsCount,
  pendingLabsCount,
  upcomingEventsCount,
  onNavigate,
  onScrollToCampusMap,
}: Hero3DSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredObj, setHoveredObj] = useState<{ label: string; view: NavView } | null>(
    null
  );
  const [webglFailed, setWebglFailed] = useState(false);

  const onNavigateRef = useRef(onNavigate);
  onNavigateRef.current = onNavigate;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const isSmallScreen = window.innerWidth < 768;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 320);

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isSmallScreen ? 1.5 : 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl && !isSmallScreen;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => setWebglFailed(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x070d1b, 0.042);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 0.6, 10.5);

    // 3-Point Futuristic Studio Lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.8);
    keyLight.position.set(7, 9, 8);
    keyLight.castShadow = !isSoftwareGl && !isSmallScreen;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.3);
    rimLight.position.set(-7, 4, -5);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight(0x2563eb, 4.5, 16, 1.6);
    accentPoint.position.set(2.2, 0.5, 2.5);
    scene.add(accentPoint);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    // PBR Materials
    const matAluminum = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.22,
        metalness: 0.85,
      })
    );
    const matDarkAlloy = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.45,
        metalness: 0.5,
      })
    );
    const matGold = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.2,
        metalness: 0.9,
      })
    );
    const matCobalt = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        roughness: 0.3,
        metalness: 0.35,
      })
    );
    const matPaper = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.85,
        metalness: 0.02,
      })
    );
    const matGlassFlask = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.55,
      })
    );
    const matLiquid = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.65,
        roughness: 0.2,
      })
    );
    const matCeramic = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.25,
        metalness: 0.05,
      })
    );
    const matCoffee = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x451a03,
        roughness: 0.15,
      })
    );

    const screenTex = createLaptopScreenTexture(
      renderer.capabilities.getMaxAnisotropy()
    );
    textures.push(screenTex);
    const matScreen = trackMat(
      new THREE.MeshStandardMaterial({
        map: screenTex,
        emissive: 0xffffff,
        emissiveMap: screenTex,
        emissiveIntensity: 0.75,
        roughness: 0.2,
      })
    );

    // Master diorama group offset to the right on desktop, centered below text on mobile
    const stageGroup = new THREE.Group();
    stageGroup.position.set(isSmallScreen ? 0 : 2.35, isSmallScreen ? -0.35 : 0.05, 0);
    scene.add(stageGroup);

    // Central Futuristic Orbital Core
    const coreGroup = new THREE.Group();
    stageGroup.add(coreGroup);

    const corePrism = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.88, 0)),
      trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x3b82f6,
          emissive: 0x1d4ed8,
          emissiveIntensity: 0.4,
          roughness: 0.15,
          metalness: 0.35,
          clearcoat: 1,
        })
      )
    );
    coreGroup.add(corePrism);

    const ring1 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.55, 0.04, 14, 64)),
      matAluminum
    );
    ring1.rotation.x = Math.PI / 3;
    const ring2 = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.95, 0.03, 14, 64)),
      matCobalt
    );
    ring2.rotation.y = Math.PI / 4;
    coreGroup.add(ring1, ring2);

    // Floating College Life Objects (all multi-part THREE.Groups)
    const items: FloatingItemHandle[] = [];
    const clickableMeshes: THREE.Object3D[] = [];

    const registerItem = (
      id: string,
      label: string,
      targetView: NavView,
      group: THREE.Group,
      basePos: THREE.Vector3,
      phase: number,
      rotSpeed: [number, number]
    ) => {
      group.position.copy(basePos);
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.heroItemId = id;
          child.castShadow = true;
          clickableMeshes.push(child);
        }
      });
      stageGroup.add(group);
      items.push({
        id,
        label,
        targetView,
        group,
        basePos,
        phase,
        rotSpeed,
        hovered: false,
      });
    };

    // 1. Graduation Cap (Mortarboard)
    {
      const g = new THREE.Group();
      const crown = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.45, 0.52, 0.34, 24)),
        matDarkAlloy
      );
      const board = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.18, 0.07, 1.18)),
        matDarkAlloy
      );
      board.position.y = 0.2;
      board.rotation.y = Math.PI / 4;
      const button = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.07, 12, 12)),
        matGold
      );
      button.position.y = 0.26;
      const tasselCord = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 8)),
        matGold
      );
      tasselCord.position.set(0.42, 0.05, 0.42);
      tasselCord.rotation.z = -0.35;
      const tasselEnd = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.07, 0.18, 12)),
        matGold
      );
      tasselEnd.position.set(0.51, -0.22, 0.42);
      g.add(crown, board, button, tasselCord, tasselEnd);
      registerItem(
        'cap',
        'Academics & Labs',
        'assignments',
        g,
        new THREE.Vector3(-1.95, 1.45, 0.8),
        0.2,
        [0.18, 0.42]
      );
    }

    // 2. Engineering Laptop
    {
      const g = new THREE.Group();
      const base = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.25, 0.06, 0.86)),
        matAluminum
      );
      const keyboard = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.06, 0.02, 0.56)),
        matDarkAlloy
      );
      keyboard.position.set(0, 0.035, -0.04);
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.03, -0.42);
      lidPivot.rotation.x = -0.35;
      const lid = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.25, 0.82, 0.05)),
        matAluminum
      );
      lid.position.set(0, 0.41, 0);
      const screen = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(1.14, 0.72)),
        matScreen
      );
      screen.position.set(0, 0.41, 0.028);
      lidPivot.add(lid, screen);
      g.add(base, keyboard, lidPivot);
      registerItem(
        'laptop',
        'Complaint Tracker',
        'tracking',
        g,
        new THREE.Vector3(2.05, 1.25, 0.6),
        1.4,
        [0.12, -0.35]
      );
    }

    // 3. Open Textbook / Notice Journal
    {
      const g = new THREE.Group();
      const spine = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 0.14, 1.02)),
        matCobalt
      );
      const coverL = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.75, 0.05, 1.0)),
        matCobalt
      );
      coverL.position.set(-0.4, 0.06, 0);
      coverL.rotation.z = -0.18;
      const coverR = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.75, 0.05, 1.0)),
        matCobalt
      );
      coverR.position.set(0.4, 0.06, 0);
      coverR.rotation.z = 0.18;
      const pagesL = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.68, 0.1, 0.92)),
        matPaper
      );
      pagesL.position.set(-0.37, 0.12, 0);
      pagesL.rotation.z = -0.18;
      const pagesR = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.68, 0.1, 0.92)),
        matPaper
      );
      pagesR.position.set(0.37, 0.12, 0);
      pagesR.rotation.z = 0.18;
      const ribbon = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, 0.02, 1.15)),
        matGold
      );
      ribbon.position.set(0.18, 0.18, 0.06);
      ribbon.rotation.z = 0.18;
      g.add(spine, coverL, coverR, pagesL, pagesR, ribbon);
      registerItem(
        'book',
        'Notice Board',
        'notices',
        g,
        new THREE.Vector3(-2.15, -1.25, 0.5),
        2.5,
        [0.15, 0.32]
      );
    }

    // 4. Lab Flask (LatheGeometry)
    {
      const g = new THREE.Group();
      const pts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.44, 0.0),
        new THREE.Vector2(0.48, 0.12),
        new THREE.Vector2(0.17, 0.72),
        new THREE.Vector2(0.17, 1.05),
        new THREE.Vector2(0.22, 1.1),
      ];
      const flaskGeo = trackGeo(new THREE.LatheGeometry(pts, 28));
      const flask = new THREE.Mesh(flaskGeo, matGlassFlask);
      flask.position.y = -0.45;

      const liquidPts = [
        new THREE.Vector2(0.0, 0.02),
        new THREE.Vector2(0.39, 0.02),
        new THREE.Vector2(0.41, 0.12),
        new THREE.Vector2(0.29, 0.38),
        new THREE.Vector2(0.0, 0.38),
      ];
      const liquid = new THREE.Mesh(
        trackGeo(new THREE.LatheGeometry(liquidPts, 24)),
        matLiquid
      );
      liquid.position.y = -0.45;

      const collar = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.19, 0.035, 10, 24)),
        matAluminum
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.62;
      g.add(liquid, flask, collar);
      registerItem(
        'flask',
        'Events & Hackathons',
        'events',
        g,
        new THREE.Vector3(2.1, -1.2, 0.75),
        3.6,
        [0.12, 0.38]
      );
    }

    // 5. Ceramic Coffee Mug (Campus Life)
    {
      const g = new THREE.Group();
      const mugBody = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.32, 0.28, 0.66, 24)),
        matCeramic
      );
      const coffeeTop = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 24)),
        matCoffee
      );
      coffeeTop.position.y = 0.28;
      const handle = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.17, 0.04, 10, 20, Math.PI)),
        matCeramic
      );
      handle.rotation.z = -Math.PI / 2;
      handle.position.set(0.31, 0, 0);
      const stripe = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.315, 0.02, 8, 24)),
        matCobalt
      );
      stripe.rotation.x = Math.PI / 2;
      stripe.position.y = 0.14;
      g.add(mugBody, coffeeTop, handle, stripe);
      registerItem(
        'mug',
        'Student Suggestions',
        'suggestions',
        g,
        new THREE.Vector3(0.05, 2.15, -0.4),
        4.8,
        [0.2, 0.45]
      );
    }

    // Ambient Depth Star / Tech Dust Field
    {
      const particleCount = isSmallScreen ? 75 : 140;
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 18;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2;
      }
      const pGeo = trackGeo(new THREE.BufferGeometry());
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const pMat = trackMat(
        new THREE.PointsMaterial({
          color: 0x93c5fd,
          size: 0.06,
          transparent: true,
          opacity: 0.65,
        })
      );
      const particles = new THREE.Points(pGeo, pMat);
      scene.add(particles);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer parallax & click raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let targetParallaxX = 0;
    let targetParallaxY = 0;
    let lastHoverTs = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      targetParallaxX = nx * 0.45;
      targetParallaxY = ny * 0.25;

      const now = performance.now();
      if (now - lastHoverTs < 45) return;
      lastHoverTs = now;

      pointer.set(nx, ny);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const hitId = hits[0]?.object.userData.heroItemId as string | undefined;

      let matched: FloatingItemHandle | null = null;
      items.forEach((it) => {
        const isHit = it.id === hitId;
        it.hovered = isHit;
        if (isHit) matched = it;
      });

      if (matched) {
        const m = matched as FloatingItemHandle;
        setHoveredObj({ label: m.label, view: m.targetView });
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredObj(null);
        renderer.domElement.style.cursor = 'default';
      }
    };

    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const hitId = hits[0]?.object.userData.heroItemId as string | undefined;
      if (hitId) {
        const found = items.find((it) => it.id === hitId);
        if (found) onNavigateRef.current(found.targetView);
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('click', handleClick);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 280);
        const h = Math.max(entry.contentRect.height, 260);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Pause rendering when scrolled offscreen for battery/laptop optimization
    let inViewport = true;
    const io = new IntersectionObserver(
      (entries) => {
        inViewport = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (sync && state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (inViewport) {
        // Smooth camera parallax
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          targetParallaxX,
          4,
          delta
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          0.6 + targetParallaxY,
          4,
          delta
        );
        camera.lookAt(0, 0, 0);

        // Rotate central holographic campus prism & orbital rings
        corePrism.rotation.y = elapsed * 0.55;
        corePrism.rotation.x = Math.sin(elapsed * 0.6) * 0.25;
        ring1.rotation.z = elapsed * 0.35;
        ring2.rotation.x = elapsed * 0.28;

        // Animate floating college objects
        for (const item of items) {
          item.group.position.y =
            item.basePos.y + Math.sin(elapsed * 1.4 + item.phase) * 0.2;
          item.group.rotation.x =
            Math.sin(elapsed * 0.7 + item.phase) * item.rotSpeed[0];
          item.group.rotation.y += delta * item.rotSpeed[1];

          const targetScale = item.hovered ? 1.16 : 1.0;
          const nextS = THREE.MathUtils.damp(
            item.group.scale.x,
            targetScale,
            10,
            delta
          );
          item.group.scale.setScalar(nextS);
        }

        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      io.disconnect();
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('click', handleClick);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      aria-label="CampusDesk 3D Hero"
      className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#070d1b] text-white min-h-[420px] lg:min-h-[440px] flex items-stretch"
    >
      {/* Interactive 3D Canvas Layer */}
      {!webglFailed ? (
        <div
          ref={mountRef}
          className="absolute inset-0 w-full h-full z-0"
          aria-hidden="true"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#070d1b] via-[#0f172a] to-[#172554]"
        />
      )}

      {/* Subtle Left Contrast Gradient Scrim for 4.5:1+ Legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070d1b]/95 via-[#070d1b]/75 to-transparent lg:w-3/4 z-[1]"
      />

      {/* Semantic Foreground Content */}
      <div className="relative z-10 w-full p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8 pointer-events-none">
        <div className="max-w-xl space-y-4 pointer-events-auto">
          <p className="text-xs font-medium tracking-wide text-sky-400">
            CampusDesk · Smart Student Problem-Solving Workspace
          </p>

          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight text-balance">
            Every campus issue resolved, from labs and hostels to shuttle routes.
          </h2>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg">
            Report facility issues in seconds, inspect live building status in 3D, check practical deadlines, and register for upcoming hackathons.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <Plus className="w-4 h-4" />
              <span>Report a Problem</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-100 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Track Tickets</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onScrollToCampusMap}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-sky-300 hover:text-sky-200 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Explore 3D Campus</span>
              <ArrowDown className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bottom Unboxed Summary Strip + Hovered 3D Object Hint */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-800/90 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
            <span>{openComplaintsCount} open tickets</span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span>{pendingLabsCount} pending labs</span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span>{upcomingEventsCount} campus events</span>
          </div>

          <div className="text-xs text-sky-300 font-medium">
            {hoveredObj
              ? `Click to open: ${hoveredObj.label}`
              : 'Hover or click floating 3D objects to jump to a section'}
          </div>
        </div>
      </div>
    </section>
  );
}
