import { Building2, Compass, Plus, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Complaint } from '../types';

export interface CampusBuildingMeta {
  name: string;
  shortLabel: string;
  zone: string;
  position: [number, number, number];
}

export const CAMPUS_BUILDINGS: CampusBuildingMeta[] = [
  {
    name: 'Academic Block A',
    shortLabel: 'Block A',
    zone: 'Lecture Halls & CS Labs',
    position: [-5.2, 0, -2.5],
  },
  {
    name: 'Engineering Block B',
    shortLabel: 'Block B',
    zone: 'Core Labs & Washrooms',
    position: [0.4, 0, -4.4],
  },
  {
    name: 'Innovation Center',
    shortLabel: 'Innovation',
    zone: 'Robotics & Embedded Labs',
    position: [5.6, 0, -2.2],
  },
  {
    name: 'Central Library Annex',
    shortLabel: 'Library',
    zone: 'Reading Halls & Water Coolers',
    position: [-2.4, 0, 2.2],
  },
  {
    name: 'Canteen & Student Center',
    shortLabel: 'Canteen',
    zone: 'Dining & Student Hub',
    position: [2.8, 0, 2.0],
  },
  {
    name: 'Hostel Zone',
    shortLabel: 'Hostels',
    zone: 'Residential Blocks A–C',
    position: [-6.0, 0, 5.4],
  },
  {
    name: 'Transport Bay',
    shortLabel: 'Bus Bay',
    zone: 'Main Gate & Route Shuttles',
    position: [5.8, 0, 5.5],
  },
];

type CameraPresetKey = 'overview' | 'academic' | 'transit';

const CAMERA_PRESETS: Record<
  CameraPresetKey,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  overview: { pos: [12.5, 10.5, 13.5], target: [0, 0.5, 0.5], label: 'Full Campus' },
  academic: { pos: [4.0, 7.5, 5.5], target: [0.2, 0.8, -2.6], label: 'Academic Wing' },
  transit: { pos: [11.0, 6.2, 11.5], target: [1.0, 0.4, 4.8], label: 'Hostel & Bus Bay' },
};

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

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

function createCampusGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep futuristic architectural campus grounds
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle courtyard lawns
    ctx.fillStyle = '#132524';
    ctx.fillRect(48, 48, 928, 700);

    // Illuminated central stone plaza
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(180, 170, 664, 540);

    // Architectural plaza grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 2;
    for (let i = 180; i <= 844; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 170);
      ctx.lineTo(i, 710);
      ctx.stroke();
    }
    for (let j = 170; j <= 710; j += 44) {
      ctx.beginPath();
      ctx.moveTo(180, j);
      ctx.lineTo(844, j);
      ctx.stroke();
    }

    // Perimeter shuttle road
    ctx.fillStyle = '#090d16';
    ctx.fillRect(40, 770, 944, 88);

    // Glowing lane markers
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.setLineDash([24, 18]);
    ctx.beginPath();
    ctx.moveTo(60, 814);
    ctx.lineTo(964, 814);
    ctx.stroke();
    ctx.setLineDash([]);

    // Walkways connecting campus blocks
    ctx.fillStyle = '#334155';
    ctx.fillRect(492, 130, 40, 640);
    ctx.fillRect(160, 448, 704, 34);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

interface BuildingHandle {
  name: string;
  group: THREE.Group;
  beacon: THREE.Mesh;
  ring: THREE.Mesh;
  baseY: number;
}

interface Campus3DMapProps {
  complaints: Complaint[];
  onReportBuilding: (buildingName: string) => void;
  onInspectBuildingTickets: (buildingName: string) => void;
}

export function Campus3DMap({
  complaints,
  onReportBuilding,
  onInspectBuildingTickets,
}: Campus3DMapProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedBuilding, setSelectedBuilding] = useState<string>('Academic Block A');
  const [hoveredBuilding, setHoveredBuilding] = useState<string | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetKey>('overview');
  const [webglFailed, setWebglFailed] = useState(false);

  const buildingStats = useMemo(() => {
    const map: Record<
      string,
      { total: number; open: number; urgent: number; inProgress: number }
    > = {};
    for (const b of CAMPUS_BUILDINGS) {
      map[b.name] = { total: 0, open: 0, urgent: 0, inProgress: 0 };
    }
    for (const c of complaints) {
      const entry = map[c.building];
      if (!entry) continue;
      entry.total += 1;
      if (c.status !== 'Resolved') {
        entry.open += 1;
        if (c.priority === 'Urgent' || c.priority === 'High') entry.urgent += 1;
        if (c.status === 'In Progress') entry.inProgress += 1;
      }
    }
    return map;
  }, [complaints]);

  const statsRef = useRef(buildingStats);
  statsRef.current = buildingStats;

  const selectedRef = useRef(selectedBuilding);
  selectedRef.current = selectedBuilding;

  const presetTriggerRef = useRef<{ key: CameraPresetKey; active: boolean }>({
    key: 'overview',
    active: false,
  });

  const handleSelectPreset = (key: CameraPresetKey) => {
    setCameraPreset(key);
    presetTriggerRef.current = { key, active: true };
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const isSmallScreen = window.innerWidth < 768;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 300);

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isSmallScreen ? 1.5 : 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl && !isSmallScreen;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const handleContextRestored = () => setWebglFailed(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1222);
    scene.fog = new THREE.FogExp2(0x0b1222, 0.026);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 28;
    controls.maxPolarAngle = Math.PI / 2.18;
    controls.minPolarAngle = 0.25;

    controls.addEventListener('start', () => {
      presetTriggerRef.current.active = false;
    });

    // Twilight Architectural Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.9);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.7);
    keyLight.position.set(14, 18, 12);
    keyLight.castShadow = !isSoftwareGl && !isSmallScreen;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 48;
      const d = 15;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-12, 9, -10);
    scene.add(rimLight);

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

    // Ground Base
    const groundTex = createCampusGroundTexture(
      renderer.capabilities.getMaxAnisotropy()
    );
    textures.push(groundTex);

    const groundMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: groundTex,
        roughness: 0.88,
        metalness: 0.08,
      })
    );
    const groundMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(24, 0.4, 20)),
      groundMat
    );
    groundMesh.position.y = -0.2;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Futuristic Architectural Materials
    const matConcrete = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.72,
        metalness: 0.12,
      })
    );
    const matSlateTrim = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.4,
        metalness: 0.45,
      })
    );
    const matWarmBrick = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.78,
        metalness: 0.08,
      })
    );
    const matGlass = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.38,
        roughness: 0.1,
        metalness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
        transparent: true,
        opacity: 0.88,
      })
    );
    const matAluminum = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.22,
        metalness: 0.86,
      })
    );
    const matSolar = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1d4ed8,
        emissive: 0x1e40af,
        emissiveIntensity: 0.25,
        roughness: 0.2,
        metalness: 0.7,
      })
    );
    const matBusBlue = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        roughness: 0.28,
        metalness: 0.4,
      })
    );
    const matHeadlight = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfde047,
        emissiveIntensity: 1.2,
      })
    );
    const matTire = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.85,
        metalness: 0.05,
      })
    );

    const handles: BuildingHandle[] = [];
    const clickableMeshes: THREE.Object3D[] = [];

    const addBeacon = (parent: THREE.Group, topY: number, name: string) => {
      const beaconMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x10b981,
          emissiveIntensity: 0.65,
          roughness: 0.2,
          metalness: 0.4,
        })
      );
      const beacon = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.3, 0)),
        beaconMat
      );
      beacon.position.set(0, topY + 0.95, 0);
      parent.add(beacon);

      const ringMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x10b981,
          emissiveIntensity: 0.4,
          roughness: 0.3,
          metalness: 0.3,
          transparent: true,
          opacity: 0.8,
        })
      );
      const ring = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.48, 0.045, 10, 32)),
        ringMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, topY + 0.45, 0);
      parent.add(ring);

      handles.push({
        name,
        group: parent,
        beacon,
        ring,
        baseY: topY + 0.95,
      });
    };

    const registerBuilding = (group: THREE.Group, name: string) => {
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.buildingName = name;
          child.castShadow = true;
          child.receiveShadow = true;
          clickableMeshes.push(child);
        }
      });
      scene.add(group);
    };

    // 1. Academic Block A
    {
      const g = new THREE.Group();
      g.position.set(...CAMPUS_BUILDINGS[0].position);
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.2, 2.2)), matSlateTrim);
      plinth.position.y = 0.1;
      const wing1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.1, 1.8, 1.8)), matConcrete);
      wing1.position.y = 1.1;
      const glassStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.16, 0.72, 1.2)), matGlass);
      glassStrip.position.y = 1.25;
      const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.1, 0.7)), matAluminum);
      canopy.position.set(0, 0.8, 1.15);
      const roofUnit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.35, 0.8)), matAluminum);
      roofUnit.position.set(-0.6, 2.18, 0);
      g.add(plinth, wing1, glassStrip, canopy, roofUnit);
      addBeacon(g, 2.35, 'Academic Block A');
      registerBuilding(g, 'Academic Block A');
    }

    // 2. Engineering Block B
    {
      const g = new THREE.Group();
      g.position.set(...CAMPUS_BUILDINGS[1].position);
      const mainWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.1, 1.6)), matConcrete);
      mainWing.position.set(0, 1.05, 0);
      const sideWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 1.6, 1.4)), matWarmBrick);
      sideWing.position.set(-1.0, 0.8, 1.1);
      const cornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.35, 0.14, 1.75)), matSlateTrim);
      cornice.position.set(0, 2.15, 0);
      const solar1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.08, 0.7)), matSolar);
      solar1.position.set(0.6, 2.35, 0);
      solar1.rotation.x = 0.22;
      const solar2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.08, 0.7)), matSolar);
      solar2.position.set(-0.7, 2.35, 0);
      solar2.rotation.x = 0.22;
      g.add(mainWing, sideWing, cornice, solar1, solar2);
      addBeacon(g, 2.45, 'Engineering Block B');
      registerBuilding(g, 'Engineering Block B');
    }

    // 3. Innovation Center
    {
      const g = new THREE.Group();
      g.position.set(...CAMPUS_BUILDINGS[2].position);
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.22, 2.4)), matSlateTrim);
      base.position.y = 0.11;
      const core = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 1.7, 1.8)), matGlass);
      core.position.y = 1.07;
      const frameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.7, 0.18, 2.2)), matAluminum);
      frameTop.position.y = 2.0;
      const fin1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 1.75, 2.0)), matAluminum);
      fin1.position.set(-1.25, 1.05, 0);
      const fin2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 1.75, 2.0)), matAluminum);
      fin2.position.set(1.25, 1.05, 0);
      g.add(base, core, frameTop, fin1, fin2);
      addBeacon(g, 2.15, 'Innovation Center');
      registerBuilding(g, 'Innovation Center');
    }

    // 4. Central Library Annex
    {
      const g = new THREE.Group();
      g.position.set(...CAMPUS_BUILDINGS[3].position);
      const steps = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.9, 0.22, 28)), matSlateTrim);
      steps.position.y = 0.11;
      const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 1.5, 1.5, 28)), matWarmBrick);
      drum.position.y = 0.97;
      const glassRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.53, 1.53, 0.55, 28)), matGlass);
      glassRing.position.y = 1.15;
      const roof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.62, 1.62, 0.16, 28)), matAluminum);
      roof.position.y = 1.8;
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.85, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2)),
        matGlass
      );
      dome.position.y = 1.88;
      g.add(steps, drum, glassRing, roof, dome);
      addBeacon(g, 2.75, 'Central Library Annex');
      registerBuilding(g, 'Central Library Annex');
    }

    // 5. Canteen & Student Center
    {
      const g = new THREE.Group();
      g.position.set(...CAMPUS_BUILDINGS[4].position);
      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.18, 2.2)), matSlateTrim);
      deck.position.y = 0.09;
      const hall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 1.1, 1.5)), matConcrete);
      hall.position.set(0, 0.73, -0.15);
      const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 0.14, 2.3)), matAluminum);
      roof.position.y = 1.38;
      roof.rotation.x = -0.06;
      const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.08, 0.65)), matBusBlue);
      awning.position.set(0, 1.05, 0.9);
      g.add(deck, hall, roof, awning);
      addBeacon(g, 1.55, 'Canteen & Student Center');
      registerBuilding(g, 'Canteen & Student Center');
    }

    // 6. Hostel Zone
    {
      const g = new THREE.Group();
      g.position.set(...CAMPUS_BUILDINGS[5].position);
      const block1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 2.3, 1.5)), matWarmBrick);
      block1.position.set(-0.9, 1.15, 0);
      const block2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 1.9, 1.5)), matConcrete);
      block2.position.set(0.9, 0.95, 0.15);
      const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.7, 0.8)), matGlass);
      bridge.position.set(0, 1.1, 0);
      const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.35, 0.35, 0.55, 16)), matAluminum);
      tank.position.set(-0.9, 2.58, 0);
      g.add(block1, block2, bridge, tank);
      addBeacon(g, 2.85, 'Hostel Zone');
      registerBuilding(g, 'Hostel Zone');
    }

    // 7. Transport Bay
    {
      const g = new THREE.Group();
      g.position.set(...CAMPUS_BUILDINGS[6].position);
      const platform = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.16, 2.0)), matSlateTrim);
      platform.position.y = 0.08;
      const shelterRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.1, 1.1)), matAluminum);
      shelterRoof.position.set(0, 1.15, -0.25);
      const postL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 8)), matSlateTrim);
      postL.position.set(-1.1, 0.62, -0.25);
      const postR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 8)), matSlateTrim);
      postR.position.set(1.1, 0.62, -0.25);
      const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 0.22, 0.35)), matWarmBrick);
      bench.position.set(0, 0.27, -0.25);
      g.add(platform, shelterRoof, postL, postR, bench);
      addBeacon(g, 1.35, 'Transport Bay');
      registerBuilding(g, 'Transport Bay');
    }

    // Animated Multi-Part Campus Shuttle with Headlights
    const shuttle = new THREE.Group();
    shuttle.position.set(-9, 0, 7.6);
    {
      const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.62, 0.72)), matBusBlue);
      chassis.position.y = 0.45;
      const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.14, 0.66)), matConcrete);
      roof.position.y = 0.82;
      const windshield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.26, 0.74)), matGlass);
      windshield.position.y = 0.56;
      const acPod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.1, 0.4)), matAluminum);
      acPod.position.y = 0.94;
      const hl1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.12, 0.14)), matHeadlight);
      hl1.position.set(0.84, 0.35, -0.22);
      const hl2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.12, 0.14)), matHeadlight);
      hl2.position.set(0.84, 0.35, 0.22);
      shuttle.add(chassis, roof, windshield, acPod, hl1, hl2);

      const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 14));
      wheelGeo.rotateX(Math.PI / 2);
      const wheelOffsets: [number, number][] = [
        [-0.5, -0.36],
        [0.5, -0.36],
        [-0.5, 0.36],
        [0.5, 0.36],
      ];
      for (const [wx, wz] of wheelOffsets) {
        const w = new THREE.Mesh(wheelGeo, matTire);
        w.position.set(wx, 0.16, wz);
        shuttle.add(w);
      }
      shuttle.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = true;
        }
      });
      scene.add(shuttle);
    }

    // Instanced Perimeter Trees
    {
      const treeCoords: [number, number, number][] = [
        [-9.2, 0, -6.5], [-7.5, 0, -6.8], [-3.0, 0, -6.4], [3.5, 0, -6.6],
        [8.8, 0, -6.2], [9.4, 0, -1.5], [9.0, 0, 2.5], [-9.4, 0, -1.2],
        [-9.2, 0, 2.2], [-4.8, 0, 0.2], [0.2, 0, 0.1], [4.6, 0, 0.4],
        [-0.4, 0, 5.2], [2.4, 0, 5.1], [-8.6, 0, 5.4], [9.2, 0, 5.2],
        [-2.2, 0, -2.5], [3.1, 0, -4.2],
      ];
      const count = treeCoords.length;
      const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.13, 0.65, 8));
      const trunkMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 })
      );
      const canopyGeo = trackGeo(new THREE.DodecahedronGeometry(0.48, 1));
      const canopyMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 })
      );

      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
      const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, count);
      trunks.castShadow = !isSoftwareGl && !isSmallScreen;
      canopies.castShadow = !isSoftwareGl && !isSmallScreen;
      canopies.receiveShadow = true;

      const dummy = new THREE.Object3D();
      const tint = new THREE.Color();
      const greens = [0x15803d, 0x166534, 0x0f766e, 0x22c55e];

      treeCoords.forEach(([x, y, z], idx) => {
        const s = 0.88 + ((idx * 17) % 25) / 100;
        dummy.position.set(x, y + 0.32 * s, z);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        trunks.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(x, y + 0.88 * s, z);
        dummy.scale.set(s, s * 1.1, s);
        dummy.updateMatrix();
        canopies.setMatrixAt(idx, dummy.matrix);

        tint.setHex(greens[idx % greens.length]);
        canopies.setColorAt(idx, tint);
      });

      trunks.computeBoundingSphere();
      canopies.computeBoundingSphere();
      scene.add(trunks, canopies);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastMoveCheck = 0;

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const bName = hits[0].object.userData.buildingName as string | undefined;
        if (bName) setSelectedBuilding(bName);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveCheck < 50) return;
      lastMoveCheck = now;
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const bName = hits[0].object.userData.buildingName as string | undefined;
        setHoveredBuilding(bName ?? null);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredBuilding(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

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

    // Pause when scrolled offscreen for smooth laptop/mobile battery life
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
        if (presetTriggerRef.current.active) {
          const preset = CAMERA_PRESETS[presetTriggerRef.current.key];
          _targetPos.set(...preset.pos);
          _targetLook.set(...preset.target);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 6, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 6, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 6, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 6, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 6, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 6, delta);

          if (camera.position.distanceTo(_targetPos) < 0.08) {
            presetTriggerRef.current.active = false;
          }
        }

        const currentStats = statsRef.current;
        const currentSelected = selectedRef.current;
        handles.forEach((h, idx) => {
          const st = currentStats[h.name];
          let hex = 0x10b981;
          if (st && st.urgent > 0) {
            hex = 0xef4444;
          } else if (st && st.open > 0) {
            hex = 0xf59e0b;
          }
          const bMat = h.beacon.material as THREE.MeshStandardMaterial;
          const rMat = h.ring.material as THREE.MeshStandardMaterial;
          bMat.color.setHex(hex);
          bMat.emissive.setHex(hex);
          rMat.color.setHex(hex);
          rMat.emissive.setHex(hex);

          const isSel = h.name === currentSelected;
          const targetRingScale = isSel ? 1.28 + Math.sin(elapsed * 3) * 0.06 : 1.0;
          const nextRS = THREE.MathUtils.damp(h.ring.scale.x, targetRingScale, 8, delta);
          h.ring.scale.set(nextRS, nextRS, nextRS);

          h.beacon.rotation.y = elapsed * 1.2 + idx * 0.6;
          h.beacon.position.y = h.baseY + Math.sin(elapsed * 2.2 + idx) * 0.09;
        });

        const roadProgress = ((elapsed * 1.9) % 21) - 10.5;
        shuttle.position.x = roadProgress;

        controls.update();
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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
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

  const activeName = hoveredBuilding ?? selectedBuilding;
  const activeMeta =
    CAMPUS_BUILDINGS.find((b) => b.name === activeName) ?? CAMPUS_BUILDINGS[0];
  const activeStats = buildingStats[activeMeta.name] ?? {
    total: 0,
    open: 0,
    urgent: 0,
    inProgress: 0,
  };

  return (
    <section
      id="campus-3d-map"
      aria-label="Interactive 3D Campus Illustration"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm"
    >
      {/* Clean Header Strip */}
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Compass className="w-4 h-4 text-blue-600 shrink-0" />
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-slate-900">
              Animated 3D Campus Twin
            </h2>
            <p className="text-xs text-slate-500">
              Drag to orbit 360° · Scroll to zoom · Click any 3D building to inspect or report issues
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(Object.keys(CAMERA_PRESETS) as CameraPresetKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleSelectPreset(key)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                cameraPreset === key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
        </div>
      </div>

      {/* 3D Canvas Viewport */}
      <div className="relative h-[340px] sm:h-[400px] w-full bg-[#0b1222]">
        {webglFailed ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2 text-white">
            <Building2 className="w-8 h-8 text-slate-400" />
            <p className="text-sm font-medium">3D Campus Preview Unavailable</p>
            <p className="text-xs text-slate-400 max-w-sm">
              WebGL hardware context is disabled in this browser. Use the quick category cards below to report or track issues.
            </p>
          </div>
        ) : (
          <div ref={mountRef} className="w-full h-full touch-none" />
        )}

        {/* Static HUD Legend (no backdrop-blur over WebGL, zero pulsing dots) */}
        <div className="pointer-events-none absolute top-3 left-3 bg-slate-900/90 border border-slate-700 rounded-lg px-3 py-1.5 flex items-center gap-3 text-xs text-slate-200">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-red-500" />
            Urgent
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-amber-500" />
            Open
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-xs bg-emerald-500" />
            Clear
          </span>
        </div>

        {!webglFailed && (
          <button
            type="button"
            onClick={() => handleSelectPreset('overview')}
            aria-label="Reset 3D camera view"
            className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-100 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset View</span>
          </button>
        )}
      </div>

      {/* Selected Building Inspector Bar */}
      <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <span className="text-sm font-semibold text-slate-900">
            {activeMeta.name}
          </span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-slate-500">{activeMeta.zone}</span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-xs font-mono tabular-nums font-medium text-slate-700">
            {activeStats.open} open ({activeStats.urgent} urgent)
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onInspectBuildingTickets(activeMeta.name)}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
          >
            View Building Tickets
          </button>
          <button
            type="button"
            onClick={() => onReportBuilding(activeMeta.name)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Report Here</span>
          </button>
        </div>
      </div>
    </section>
  );
}
