import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { EconomicEvent } from '../game/forexEngine';
import {
  WORLD_COUNTRIES,
  SEAPORTS,
  AIRPORTS,
  SEA_ROUTES,
  AIR_ROUTES,
  NAVAL_PATROL_ZONES,
  latLonToVector3Tuple,
} from '../game/worldData';
import {
  stepShipsTraffic,
  stepAirlinersTraffic,
  computeFlightAltitude,
  type ShipTrafficState,
  type AirlinerTrafficState,
} from '../game/worldTraffic';
import {
  createWorldTextures,
  createSharedWorldMaterials,
  createCargoShipGroup,
  createCommercialPlaneGroup,
  createAircraftCarrierGroup,
  createWarshipGroup,
  createFighterJetGroup,
  createMissileGroup,
  createCountryBeaconGroup,
  createSeaportGroup,
  createAirportGroup,
  createMilitaryUnitGroup,
  createExplosionGroup,
  type ExplosionEffect,
} from './worldModels3D';

export interface WorldSceneProps {
  gameState: 'title' | 'playing' | 'paused' | 'gameover';
  activeEvents: EconomicEvent[];
  selectedCountryCode: string | null;
  focusTarget: { lat: number; lon: number; nonce: number } | null;
  onSelectCountry: (countryCode: string) => void;
  onMissileImpact?: (lat: number, lon: number) => void;
  pulseTrigger: number;
}

const GLOBE_R = 16;

// Pre-allocated scratch math objects (Zero-GC in animation loop)
const _up = new THREE.Vector3(0, 1, 0);
const _zAxis = new THREE.Vector3(0, 0, 1);
const _posPrev = new THREE.Vector3();
const _posA = new THREE.Vector3();
const _posB = new THREE.Vector3();
const _norm = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _fwd2 = new THREE.Vector3();
const _right = new THREE.Vector3();
const _trueUp = new THREE.Vector3();
const _delta = new THREE.Vector3();
const _sA = new THREE.Vector3();
const _sB = new THREE.Vector3();
const _sNorm = new THREE.Vector3();
const _sFwd = new THREE.Vector3();
const _sRight = new THREE.Vector3();
const _rotMat = new THREE.Matrix4();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _targetQuat = new THREE.Quaternion();
const _qBank = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

// Build a tight spherical CatmullRomCurve3 along great-circle intermediate points so routes never cut across islands
function buildSphericalCurve(
  waypoints: Array<[number, number]>,
  closed: boolean = false
): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < waypoints.length; i++) {
    const [lonA, latA] = waypoints[i];
    const [ax, ay, az] = latLonToVector3Tuple(latA, lonA, GLOBE_R);
    const vA = new THREE.Vector3(ax, ay, az);
    pts.push(vA);

    if (i < waypoints.length - 1) {
      const [lonB, latB] = waypoints[i + 1];
      const [bx, by, bz] = latLonToVector3Tuple(latB, lonB, GLOBE_R);
      const vB = new THREE.Vector3(bx, by, bz);
      const mid1 = vA.clone().lerp(vB, 0.33).normalize().multiplyScalar(GLOBE_R);
      const mid2 = vA.clone().lerp(vB, 0.67).normalize().multiplyScalar(GLOBE_R);
      pts.push(mid1, mid2);
    }
  }
  return new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', 0.2);
}

function sampleCurveAtRadius(
  curve: THREE.CatmullRomCurve3,
  t: number,
  radius: number,
  out: THREE.Vector3
) {
  const clamped = curve.closed ? ((t % 1) + 1) % 1 : Math.max(0, Math.min(1, t));
  curve.getPointAt(clamped, out);
  out.normalize().multiplyScalar(radius);
}

/**
 * Samples a spherical route with lateral traffic-separation offset (starboard vs port corridor).
 * Uses dedicated scratch vectors so it never aliases _posPrev/_posA/_posB.
 */
function sampleCurveWithLaneOffset(
  curve: THREE.CatmullRomCurve3,
  t: number,
  radius: number,
  laneOffsetSigned: number,
  out: THREE.Vector3
) {
  const clamped = curve.closed ? ((t % 1) + 1) % 1 : Math.max(0, Math.min(1, t));
  curve.getPointAt(clamped, _sA);
  if (Math.abs(laneOffsetSigned) > 1e-5) {
    const tAhead = Math.min(1, clamped + 0.01);
    const tBehind = Math.max(0, clamped - 0.01);
    curve.getPointAt(tBehind, _sB);
    curve.getPointAt(tAhead, out);
    _sNorm.copy(_sA).normalize();
    _sFwd.copy(out).sub(_sB);
    _sFwd.addScaledVector(_sNorm, -_sFwd.dot(_sNorm));
    if (_sFwd.lengthSq() > 1e-8) {
      _sFwd.normalize();
      _sRight.crossVectors(_sNorm, _sFwd).normalize();
      _sA.addScaledVector(_sRight, laneOffsetSigned);
    }
  }
  out.copy(_sA).normalize().multiplyScalar(radius);
}

function computeCurvatureBankAngle(
  posPrev: THREE.Vector3,
  posNow: THREE.Vector3,
  posAhead: THREE.Vector3,
  maxBank: number
): number {
  _norm.copy(posNow).normalize();
  _fwd.copy(posNow).sub(posPrev);
  _fwd2.copy(posAhead).sub(posNow);
  if (_fwd.lengthSq() < 1e-9 || _fwd2.lengthSq() < 1e-9) return 0;

  _fwd.addScaledVector(_norm, -_fwd.dot(_norm)).normalize();
  _fwd2.addScaledVector(_norm, -_fwd2.dot(_norm)).normalize();
  _right.crossVectors(_norm, _fwd).normalize();

  const turn = _fwd2.dot(_right);
  return THREE.MathUtils.clamp(-turn * maxBank * 3.8, -maxBank, maxBank);
}

function orientGroupOnSphere(
  group: THREE.Object3D,
  pos: THREE.Vector3,
  ahead: THREE.Vector3,
  bankAngle: number = 0,
  slerpAlpha: number = 1
) {
  group.position.copy(pos);
  _norm.copy(pos).normalize();
  _delta.copy(ahead).sub(pos);
  _fwd.copy(_delta);
  if (_fwd.lengthSq() < 1e-8) {
    _fwd.set(0, 0, 1);
  }
  _fwd.addScaledVector(_norm, -_fwd.dot(_norm));
  if (_fwd.lengthSq() < 1e-8) {
    _fwd.set(0, 0, 1);
  }
  _fwd.normalize();
  _right.crossVectors(_norm, _fwd).normalize();

  const deltaLen = _delta.length();
  const climbDot = deltaLen > 1e-6 ? THREE.MathUtils.clamp(_delta.divideScalar(deltaLen).dot(_norm), -0.45, 0.45) : 0;
  _fwd.addScaledVector(_norm, climbDot * 0.65).normalize();
  _trueUp.crossVectors(_right, _fwd).negate().normalize();

  _rotMat.makeBasis(_right, _trueUp, _fwd);
  _targetQuat.setFromRotationMatrix(_rotMat);
  if (bankAngle !== 0) {
    _qBank.setFromAxisAngle(_zAxis, bankAngle);
    _targetQuat.multiply(_qBank);
  }
  if (slerpAlpha >= 0.999) {
    group.quaternion.copy(_targetQuat);
  } else {
    group.quaternion.slerp(_targetQuat, slerpAlpha);
  }
}

interface MovingUnit {
  group: THREE.Group;
  curve: THREE.CatmullRomCurve3;
  progress: number;
  speed: number;
  altitude: number;
  bankCurrent: number;
  maxBank: number;
}

interface JetUnit {
  group: THREE.Group;
  baseLat: number;
  baseLon: number;
  curLat: number;
  curLon: number;
  orbitRadiusDeg: number;
  phase: number;
  speed: number;
  altitude: number;
  bankCurrent: number;
}

interface MissileUnit {
  group: THREE.Group;
  progress: number;
  speed: number;
}

export function ForexWorld3D({
  gameState,
  activeEvents,
  selectedCountryCode,
  focusTarget,
  onSelectCountry,
  onMissileImpact,
  pulseTrigger,
}: WorldSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    gameState,
    activeEvents,
    selectedCountryCode,
    focusTarget,
    onSelectCountry,
    onMissileImpact,
    pulseTrigger,
  });

  stateRef.current = {
    gameState,
    activeEvents,
    selectedCountryCode,
    focusTarget,
    onSelectCountry,
    onMissileImpact,
    pulseTrigger,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: isSoftwareGl,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040812);
    scene.fog = new THREE.FogExp2(0x040812, 0.0045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const aspect = width / height;
    const baseDist = aspect < 0.85 ? 58 : 48;
    const camera = new THREE.PerspectiveCamera(44, aspect, 0.15, 260);
    const [initCamX, initCamY, initCamZ] = latLonToVector3Tuple(12, 95, baseDist);
    camera.position.set(initCamX, initCamY, initCamZ);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 18.2;
    controls.maxDistance = 76;
    controls.zoomSpeed = 0.9;
    controls.rotateSpeed = 0.65;
    controls.target.set(0, 0, 0);

    let userInteracting = false;
    let cameraFocusVec: THREE.Vector3 | null = null;
    let lastFocusNonce = stateRef.current.focusTarget?.nonce ?? 0;

    controls.addEventListener('start', () => {
      userInteracting = true;
      cameraFocusVec = null;
    });

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x09111e, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff2d6, 2.3);
    keyLight.position.set(34, 24, 32);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.1);
    rimLight.position.set(-34, -14, -26);
    scene.add(rimLight);

    // 1. 3D Topographic World Earth Sphere & Atmosphere
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { mapTex, roughnessTex, bumpTex } = createWorldTextures(maxAniso);
    const mats = createSharedWorldMaterials();

    const earthGeo = new THREE.SphereGeometry(GLOBE_R, 64, 48);
    const earthMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: mapTex,
      roughnessMap: roughnessTex,
      bumpMap: bumpTex,
      bumpScale: 0.36,
      roughness: 0.88,
      metalness: 0.14,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earthMesh);

    const atmoGeo = new THREE.SphereGeometry(GLOBE_R + 0.55, 48, 32);
    const atmoMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.12,
      side: THREE.BackSide,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(atmoGeo, atmoMat));

    // Orbital Starfield
    const STAR_COUNT = 260;
    const starGeo = new THREE.OctahedronGeometry(0.14, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const starsMesh = new THREE.InstancedMesh(starGeo, starMat, STAR_COUNT);
    for (let i = 0; i < STAR_COUNT; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const dist = 70 + Math.random() * 55;
      _posA.set(
        dist * Math.sin(phi) * Math.cos(theta),
        dist * Math.cos(phi),
        dist * Math.sin(phi) * Math.sin(theta)
      );
      const s = 0.5 + Math.random() * 1.1;
      _scale.set(s, s, s);
      _quat.identity();
      _mat4.compose(_posA, _quat, _scale);
      starsMesh.setMatrixAt(i, _mat4);
      _color.setHSL(0.56 + Math.random() * 0.1, 0.35, 0.65 + Math.random() * 0.3);
      starsMesh.setColorAt(i, _color);
    }
    starsMesh.instanceMatrix.needsUpdate = true;
    if (starsMesh.instanceColor) starsMesh.instanceColor.needsUpdate = true;
    starsMesh.computeBoundingSphere();
    scene.add(starsMesh);

    // Precompute smooth spherical Catmull-Rom curves & dual-lane shipping guides
    const seaCurves = SEA_ROUTES.map((r) => ({
      def: r,
      curve: buildSphericalCurve(r.waypoints, false),
    }));
    const airCurves = AIR_ROUTES.map((r) => ({
      def: r,
      curve: buildSphericalCurve(r.waypoints, false),
    }));
    const navalCurves = NAVAL_PATROL_ZONES.map((z) => ({
      def: z,
      curve: buildSphericalCurve(z.waypoints, true),
    }));

    const routeLineMatSea = new THREE.LineBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.24,
    });
    const routeLineMatTanker = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.26,
    });
    const SEA_LANE_OFFSET = 0.11;
    for (const sc of seaCurves) {
      const mat = sc.def.vesselType === 'TANKER' ? routeLineMatTanker : routeLineMatSea;
      for (const laneSign of [-1, 1] as const) {
        const pts: THREE.Vector3[] = [];
        const steps = 96;
        for (let i = 0; i <= steps; i++) {
          sampleCurveWithLaneOffset(sc.curve, i / steps, GLOBE_R + 0.04, laneSign * SEA_LANE_OFFSET, _posA);
          pts.push(_posA.clone());
        }
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
      }
    }

    const AIR_LANE_OFFSET = 0.12;
    const routeLineMatAir = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
    });
    for (const ac of airCurves) {
      const pts: THREE.Vector3[] = [];
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const alt = computeFlightAltitude(t, 1, 1.24);
        sampleCurveWithLaneOffset(ac.curve, t, GLOBE_R + alt, AIR_LANE_OFFSET, _posA);
        pts.push(_posA.clone());
      }
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), routeLineMatAir));
    }

    // 2. Country Beacons
    const countryRigs: Array<{
      code: string;
      lat: number;
      lon: number;
      group: THREE.Group;
      ring: THREE.Mesh;
      pillar: THREE.Mesh;
    }> = [];
    const interactables: THREE.Object3D[] = [];

    for (const c of WORLD_COUNTRIES) {
      const beacon = createCountryBeaconGroup(c, mats);
      beacon.group.scale.setScalar(0.84);
      const [bx, by, bz] = latLonToVector3Tuple(c.lat, c.lon, GLOBE_R);
      beacon.group.position.set(bx, by, bz);
      _norm.set(bx, by, bz).normalize();
      beacon.group.quaternion.setFromUnitVectors(_up, _norm);
      scene.add(beacon.group);
      countryRigs.push({ code: c.code, lat: c.lat, lon: c.lon, ...beacon });
      interactables.push(beacon.group);
    }

    // 2B. 3D Seaports with Cranes & Moored/Docked Ships ("Kapal Bersandar")
    for (const port of SEAPORTS) {
      const portGroup = createSeaportGroup(port.dockedType, mats);
      portGroup.scale.setScalar(0.84);
      const [px, py, pz] = latLonToVector3Tuple(port.lat, port.lon, GLOBE_R + 0.01);
      portGroup.position.set(px, py, pz);
      _norm.set(px, py, pz).normalize();
      portGroup.quaternion.setFromUnitVectors(_up, _norm);
      portGroup.rotateY((port.headingDeg * Math.PI) / 180);
      scene.add(portGroup);
    }

    // 2C. 3D International Airports with Runways, Terminals & ATC Towers
    for (const ap of AIRPORTS) {
      const airportGroup = createAirportGroup(mats);
      airportGroup.scale.setScalar(0.84);
      const [ax, ay, az] = latLonToVector3Tuple(ap.lat, ap.lon, GLOBE_R + 0.012);
      airportGroup.position.set(ax, ay, az);
      _norm.set(ax, ay, az).normalize();
      airportGroup.quaternion.setFromUnitVectors(_up, _norm);
      airportGroup.rotateY((ap.runwayDeg * Math.PI) / 180);
      scene.add(airportGroup);
    }

    // 3. Maritime Export / Import / Crude Oil Tanker Ships (14 ships with IMO lane separation & port docking)
    const shipStates: ShipTrafficState[] = [];
    const shipGroups: THREE.Group[] = [];
    const shipBucketCount = new Map<string, number>();
    for (let i = 0; i < 14; i++) {
      const routeIdx = i % seaCurves.length;
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const bucketKey = `${routeIdx}_${dir}`;
      const slotIdx = shipBucketCount.get(bucketKey) ?? 0;
      shipBucketCount.set(bucketKey, slotIdx + 1);

      const startProg = dir === 1 ? (0.14 + slotIdx * 0.34) % 0.85 : (0.86 - slotIdx * 0.34 + 0.85) % 0.85 + 0.1;
      const shipGroup = createCargoShipGroup(seaCurves[routeIdx].def.vesselType, mats);
      scene.add(shipGroup);
      shipGroups.push(shipGroup);
      shipStates.push({
        id: i,
        routeIdx,
        progress: Math.max(0.06, Math.min(0.94, startProg)),
        dir,
        laneSign: dir,
        speed: 0.019 + (i % 3) * 0.003,
        phase: 'SAILING',
        phaseTimer: 0,
        dockDuration: 3.2 + (i % 3) * 1.1,
        bankCurrent: 0,
      });
    }

    // 4. Commercial Widebody Airliners (12 planes with RVSM separation & Airport runway parking)
    const airlinerStates: AirlinerTrafficState[] = [];
    const airlinerGroups: THREE.Group[] = [];
    const airBucketCount = new Map<string, number>();
    for (let i = 0; i < 12; i++) {
      const routeIdx = i % airCurves.length;
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const bucketKey = `${routeIdx}_${dir}`;
      const slotIdx = airBucketCount.get(bucketKey) ?? 0;
      airBucketCount.set(bucketKey, slotIdx + 1);

      const startProg = dir === 1 ? (0.12 + slotIdx * 0.38) % 0.82 : 0.88 - ((slotIdx * 0.38) % 0.72);
      const planeGroup = createCommercialPlaneGroup(mats);
      scene.add(planeGroup);
      airlinerGroups.push(planeGroup);
      airlinerStates.push({
        id: i,
        routeIdx,
        progress: Math.max(0.05, Math.min(0.95, startProg)),
        dir,
        laneSign: dir,
        speed: 0.044 + (i % 3) * 0.008,
        phase: 'CRUISE',
        phaseTimer: 0,
        parkDuration: 2.6 + (i % 3) * 0.9,
        bankCurrent: 0,
        baseCruiseAlt: 1.16 + (i % 2) * 0.14,
      });
    }

    // 5. Naval Armada: Aircraft Carriers & Stealth Warships
    const navalFleet: MovingUnit[] = [];
    navalCurves.forEach((nc, idx) => {
      const vessel = nc.def.carrier ? createAircraftCarrierGroup(mats) : createWarshipGroup(mats);
      scene.add(vessel);
      navalFleet.push({
        group: vessel,
        curve: nc.curve,
        progress: (idx * 0.22) % 1,
        speed: nc.def.carrier ? 0.016 : 0.026,
        altitude: 0.03,
        bankCurrent: 0,
        maxBank: 0.12,
      });
      if (nc.def.carrier) {
        const escort = createWarshipGroup(mats);
        scene.add(escort);
        navalFleet.push({
          group: escort,
          curve: nc.curve,
          progress: (idx * 0.22 + 0.14) % 1,
          speed: 0.022,
          altitude: 0.03,
          bankCurrent: 0,
          maxBank: 0.15,
        });
      }
    });

    // 6. Supersonic Fighter Jets (Smoothly scramble to active WAR zone without teleporting)
    const jetConfigs: Array<{ lat: number; lon: number; rad: number }> = [
      { lat: 26, lon: 51, rad: 6.8 }, // Persian Gulf
      { lat: 23, lon: 123, rad: 7.2 }, // Western Pacific
      { lat: 35, lon: 22, rad: 6.2 }, // Eastern Mediterranean
      { lat: 49, lon: 28, rad: 6.0 }, // Eastern Europe
      { lat: 16, lon: 42, rad: 5.5 }, // Red Sea
      { lat: -4, lon: 108, rad: 6.2 }, // Java Sea / Malacca
    ];
    const fighterJets: JetUnit[] = jetConfigs.map((jc, idx) => {
      const jet = createFighterJetGroup(mats);
      scene.add(jet);
      return {
        group: jet,
        baseLat: jc.lat,
        baseLon: jc.lon,
        curLat: jc.lat,
        curLon: jc.lon,
        orbitRadiusDeg: jc.rad,
        phase: idx * 1.15,
        speed: 1.05 + (idx % 3) * 0.2,
        altitude: 0.96 + (idx % 2) * 0.16,
        bankCurrent: -0.45,
      };
    });

    // 7. Ground Military Batteries (Deployed at War Origin & Target Defense Perimeter)
    const militaryBatteries = [0, 1].map(() => {
      const unit = createMilitaryUnitGroup(mats);
      unit.group.visible = false;
      unit.group.scale.setScalar(0.01);
      scene.add(unit.group);
      return { ...unit, scaleCur: 0.01 };
    });

    // 8. Ballistic / Cruise Missiles Pool + Trajectory Arc Line (Active ONLY during WAR)
    const missiles: MissileUnit[] = [];
    for (let i = 0; i < 4; i++) {
      const m = createMissileGroup(mats);
      m.visible = false;
      scene.add(m);
      missiles.push({
        group: m,
        progress: (0.15 + i * 0.24) % 1,
        speed: 0.34,
      });
    }

    const ARC_POINTS = 32;
    const missileArcPositions = new Float32Array(ARC_POINTS * 3);
    const missileArcGeo = new THREE.BufferGeometry();
    missileArcGeo.setAttribute('position', new THREE.BufferAttribute(missileArcPositions, 3));
    const missileArcMat = new THREE.LineBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.55,
    });
    const missileArcLine = new THREE.Line(missileArcGeo, missileArcMat);
    missileArcLine.visible = false;
    missileArcLine.frustumCulled = false;
    scene.add(missileArcLine);

    // 9. Missile Impact Explosion Pool
    const explosionPool: ExplosionEffect[] = [];
    let explosionCursor = 0;
    for (let i = 0; i < 6; i++) {
      const ex = createExplosionGroup();
      scene.add(ex.group);
      explosionPool.push(ex);
    }

    const spawnExplosion = (lat: number, lon: number) => {
      const ex = explosionPool[explosionCursor];
      explosionCursor = (explosionCursor + 1) % explosionPool.length;
      const [exX, exY, exZ] = latLonToVector3Tuple(lat, lon, GLOBE_R + 0.04);
      ex.group.position.set(exX, exY, exZ);
      _norm.set(exX, exY, exZ).normalize();
      ex.group.quaternion.setFromUnitVectors(_up, _norm);
      ex.active = true;
      ex.age = 0;
      ex.group.visible = true;
    };

    // 10. Tsunami Shockwave 3D Wave Crests
    const tsunamiAnchor = new THREE.Group();
    tsunamiAnchor.visible = false;
    scene.add(tsunamiAnchor);
    const tsunamiRings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const waveMat = new THREE.MeshBasicMaterial({
        color: i === 0 ? 0x38bdf8 : i === 1 ? 0x67e8f9 : 0xe0f2fe,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 8, 40), waveMat);
      rMesh.rotation.x = Math.PI / 2;
      rMesh.position.y = 0.04;
      tsunamiAnchor.add(rMesh);
      tsunamiRings.push(rMesh);
    }

    // 11. Orbital Market / Economic Particles
    const PARTICLE_COUNT = 56;
    const particleGeo = new THREE.OctahedronGeometry(0.14, 0);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, PARTICLE_COUNT);
    particleMesh.frustumCulled = false;
    scene.add(particleMesh);

    const particleAngles = new Float32Array(PARTICLE_COUNT * 2);
    const particleHeight = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particleAngles[i * 2] = (Math.random() - 0.5) * 140;
      particleAngles[i * 2 + 1] = (Math.random() - 0.5) * 360;
      particleHeight[i] = 1.6 + Math.random() * 2.5;
    }

    // Raycasting Country Beacons
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (stateRef.current.gameState !== 'playing') return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 8) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactables, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData?.countryCode) {
          obj = obj.parent;
        }
        if (obj?.userData?.countryCode) {
          stateRef.current.onSelectCountry(obj.userData.countryCode);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    let lastW = width;
    let lastH = height;
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    });
    ro.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let lastTimeMs = performance.now();
    const startTimeMs = lastTimeMs;
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 45);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    let tourLon = 275;
    let wasTitle = stateRef.current.gameState === 'title';
    let lastWarId: string | null = null;
    let lastImpactSoundMs = 0;

    function tick() {
      if (disposed) return;
      const nowMs = performance.now();
      const rawDt = (nowMs - lastTimeMs) / 1000;
      lastTimeMs = nowMs;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      const elapsed = (nowMs - startTimeMs) / 1000;

      const {
        gameState: gs,
        activeEvents: events,
        selectedCountryCode: selCode,
        focusTarget: fTarget,
      } = stateRef.current;

      const warEvent = events.find((e) => e.visualEffect === 'WAR') || null;
      const tsunamiEvent = events.find((e) => e.visualEffect === 'TSUNAMI') || null;
      const tradeBoom = events.some((e) => e.visualEffect === 'TRADE_BOOM');
      const aviationBoom = events.some((e) => e.visualEffect === 'AVIATION_BOOM');
      const isPortrait = camera.aspect < 0.85;
      const preferredDist = isPortrait ? 62 : 46;

      if (gs === 'title') {
        wasTitle = true;
        tourLon = (tourLon + dt * 7.5) % 360;
        const [cx, cy, cz] = latLonToVector3Tuple(14 + Math.sin(elapsed * 0.35) * 9, tourLon - 180, isPortrait ? 60 : 50);
        _posA.set(cx, cy, cz);
        camera.position.lerp(_posA, 1 - Math.exp(-3.5 * dt));
        camera.lookAt(isPortrait ? 0 : -4.2, 0, 0);
      } else {
        if (wasTitle) {
          wasTitle = false;
          userInteracting = false;
          controls.target.set(0, 0, 0);
          const [px, py, pz] = latLonToVector3Tuple(12, 100, preferredDist);
          cameraFocusVec = new THREE.Vector3(px, py, pz);
        }
        if (fTarget && fTarget.nonce !== lastFocusNonce) {
          lastFocusNonce = fTarget.nonce;
          userInteracting = false;
          const [fx, fy, fz] = latLonToVector3Tuple(fTarget.lat, fTarget.lon, isPortrait ? 44 : 33);
          cameraFocusVec = new THREE.Vector3(fx, fy, fz);
        }
        if (cameraFocusVec && !userInteracting) {
          camera.position.lerp(cameraFocusVec, 1 - Math.exp(-4.5 * dt));
          if (camera.position.distanceTo(cameraFocusVec) < 0.4) {
            cameraFocusVec = null;
          }
        }
        controls.update();
      }

      // 1. Country Beacons
      for (const rig of countryRigs) {
        const isSel = selCode === rig.code;
        const hasEvent = events.some((e) => e.countryCode === rig.code);
        const targetScale = isSel ? 1.55 : hasEvent ? 1.35 : 1.0;
        rig.pillar.scale.y = THREE.MathUtils.damp(rig.pillar.scale.y, targetScale, 7, dt);
        const rMat = rig.ring.material as THREE.MeshBasicMaterial;
        rMat.opacity = isSel ? 0.92 : hasEvent ? 0.78 : 0.38;
        const ringPulse = hasEvent ? 1 + 0.35 * Math.sin(elapsed * 6) : isSel ? 1.2 : 1.0;
        rig.ring.scale.setScalar(ringPulse);
      }

      // 2. Cargo Ships & Tankers (IMO dual-lane separation + headway spacing + port docking)
      const shipSpeedMult = tradeBoom ? 1.45 : tsunamiEvent ? 0.75 : 1.0;
      stepShipsTraffic(shipStates, dt, shipSpeedMult);
      for (let i = 0; i < shipStates.length; i++) {
        const st = shipStates[i];
        const shipGroup = shipGroups[i];
        const curve = seaCurves[st.routeIdx].curve;
        const laneOff = st.laneSign * SEA_LANE_OFFSET;
        const headingDir = st.phase === 'TURNING' ? -st.dir : st.dir;

        const prevProg = Math.max(0, Math.min(1, st.progress - headingDir * 0.015));
        const aheadProg = Math.max(0, Math.min(1, st.progress + headingDir * 0.015));

        sampleCurveWithLaneOffset(curve, prevProg, GLOBE_R + 0.025, laneOff, _posPrev);
        sampleCurveWithLaneOffset(curve, st.progress, GLOBE_R + 0.025, laneOff, _posA);
        sampleCurveWithLaneOffset(curve, aheadProg, GLOBE_R + 0.025, laneOff, _posB);

        // Fallback tangent if sitting directly at endpoint (progress 0 or 1)
        if (_posA.distanceToSquared(_posB) < 1e-8) {
          const fallbackProg = st.progress <= 0.01 ? 0.02 : 0.98;
          sampleCurveWithLaneOffset(curve, fallbackProg, GLOBE_R + 0.025, laneOff, _posB);
          if ((st.progress > 0.5 && headingDir === 1) || (st.progress <= 0.5 && headingDir === -1)) {
            _delta.copy(_posA).sub(_posB);
            _posB.copy(_posA).add(_delta);
          }
        }

        const targetBank =
          st.phase === 'DOCKED' || st.phase === 'TURNING'
            ? 0
            : computeCurvatureBankAngle(_posPrev, _posA, _posB, 0.16);
        st.bankCurrent = THREE.MathUtils.damp(st.bankCurrent, targetBank, 5, dt);
        const slerpAlpha = st.phase === 'TURNING' ? 1 - Math.exp(-3.8 * dt) : 1 - Math.exp(-9 * dt);
        orientGroupOnSphere(shipGroup, _posA, _posB, st.bankCurrent, slerpAlpha);
      }

      // 3. Commercial Airliners (Airport runways, RVSM vertical & lateral corridor separation, zero pop-in)
      const airSpeedMult = aviationBoom ? 1.3 : warEvent ? 0.85 : 1.0;
      stepAirlinersTraffic(airlinerStates, dt, airSpeedMult);
      for (let i = 0; i < airlinerStates.length; i++) {
        const pl = airlinerStates[i];
        const planeGroup = airlinerGroups[i];
        const curve = airCurves[pl.routeIdx].curve;
        const laneOff = pl.laneSign * AIR_LANE_OFFSET;
        const headingDir = pl.phase === 'PARKED' ? -pl.dir : pl.dir;

        const prevProg = Math.max(0, Math.min(1, pl.progress - headingDir * 0.02));
        const aheadProg = Math.max(0, Math.min(1, pl.progress + headingDir * 0.02));

        const rPrev = GLOBE_R + computeFlightAltitude(prevProg, pl.dir, pl.baseCruiseAlt);
        const rNow = GLOBE_R + computeFlightAltitude(pl.progress, pl.dir, pl.baseCruiseAlt);
        const rAhead = GLOBE_R + computeFlightAltitude(aheadProg, pl.dir, pl.baseCruiseAlt);

        sampleCurveWithLaneOffset(curve, prevProg, rPrev, laneOff, _posPrev);
        sampleCurveWithLaneOffset(curve, pl.progress, rNow, laneOff, _posA);
        sampleCurveWithLaneOffset(curve, aheadProg, rAhead, laneOff, _posB);

        const targetBank = pl.phase === 'PARKED' ? 0 : computeCurvatureBankAngle(_posPrev, _posA, _posB, 0.42);
        pl.bankCurrent = THREE.MathUtils.damp(pl.bankCurrent, targetBank, 6, dt);
        const slerpAlpha = pl.phase === 'PARKED' ? 1 - Math.exp(-4 * dt) : 1 - Math.exp(-10 * dt);
        orientGroupOnSphere(planeGroup, _posA, _posB, pl.bankCurrent, slerpAlpha);
      }

      // 4. Naval Fleet (Aircraft Carriers & Stealth Warships)
      const navalSpeedMult = warEvent ? 1.5 : 1.0;
      for (const vessel of navalFleet) {
        vessel.progress = (vessel.progress + vessel.speed * navalSpeedMult * dt) % 1;
        const prevProg = (vessel.progress - 0.015 + 1) % 1;
        const aheadProg = (vessel.progress + 0.015) % 1;
        sampleCurveAtRadius(vessel.curve, prevProg, GLOBE_R + vessel.altitude, _posPrev);
        sampleCurveAtRadius(vessel.curve, vessel.progress, GLOBE_R + vessel.altitude, _posA);
        sampleCurveAtRadius(vessel.curve, aheadProg, GLOBE_R + vessel.altitude, _posB);
        const targetBank = computeCurvatureBankAngle(_posPrev, _posA, _posB, vessel.maxBank);
        vessel.bankCurrent = THREE.MathUtils.damp(vessel.bankCurrent, targetBank, 4, dt);
        orientGroupOnSphere(vessel.group, _posA, _posB, vessel.bankCurrent);
      }

      // 5. Supersonic Fighter Jets (Smooth Flight Scramble to active WAR theater — zero teleportation)
      const jetSpeedMult = warEvent ? 1.7 : 1.0;
      for (let i = 0; i < fighterJets.length; i++) {
        const jet = fighterJets[i];
        jet.phase += jet.speed * jetSpeedMult * dt;
        const targetLat = warEvent && i < 3 ? warEvent.lat + (i === 1 ? 3 : i === 2 ? -2 : 0.5) : jet.baseLat;
        const targetLon = warEvent && i < 3 ? warEvent.lon + (i === 1 ? 4 : i === 2 ? -3.5 : 1) : jet.baseLon;

        jet.curLat = THREE.MathUtils.damp(jet.curLat, targetLat, 0.85, dt);
        jet.curLon = THREE.MathUtils.damp(jet.curLon, targetLon, 0.85, dt);

        const evalJetPos = (ph: number, out: THREE.Vector3) => {
          const lat = jet.curLat + Math.sin(ph) * jet.orbitRadiusDeg * 0.85 + Math.sin(ph * 2) * 1.4;
          const lon = jet.curLon + Math.cos(ph) * jet.orbitRadiusDeg * 1.3;
          const alt = jet.altitude + Math.sin(ph * 2) * 0.14;
          const [x, y, z] = latLonToVector3Tuple(lat, lon, GLOBE_R + alt);
          out.set(x, y, z);
        };

        evalJetPos(jet.phase - 0.07, _posPrev);
        evalJetPos(jet.phase, _posA);
        evalJetPos(jet.phase + 0.07, _posB);

        const targetBank = computeCurvatureBankAngle(_posPrev, _posA, _posB, 0.72);
        jet.bankCurrent = THREE.MathUtils.damp(jet.bankCurrent, targetBank, 7, dt);
        orientGroupOnSphere(jet.group, _posA, _posB, jet.bankCurrent);
      }

      // 6. Ground Military Forces (Tanks + Ballistic Missile Launchers + Spinning Radar during WAR)
      const warLat = warEvent?.lat ?? 24.7;
      const warLon = warEvent?.lon ?? 48.0;
      const warTargetLat = warEvent?.targetLat ?? 31.0;
      const warTargetLon = warEvent?.targetLon ?? 35.5;

      const batteryCoords: Array<[number, number, number, number]> = [
        [warLat, warLon, warTargetLat, warTargetLon],
        [warTargetLat, warTargetLon, warLat, warLon],
      ];
      for (let bIdx = 0; bIdx < militaryBatteries.length; bIdx++) {
        const bat = militaryBatteries[bIdx];
        const targetSc = warEvent ? 1.18 : 0.0;
        bat.scaleCur = THREE.MathUtils.damp(bat.scaleCur, targetSc, 6, dt);
        if (bat.scaleCur < 0.02) {
          bat.group.visible = false;
        } else {
          bat.group.visible = true;
          bat.group.scale.setScalar(bat.scaleCur);
          const [bLat, bLon, aimLat, aimLon] = batteryCoords[bIdx];
          const [bx, by, bz] = latLonToVector3Tuple(bLat, bLon, GLOBE_R + 0.02);
          const [ax, ay, az] = latLonToVector3Tuple(aimLat, aimLon, GLOBE_R + 0.02);
          _posA.set(bx, by, bz);
          _posB.set(ax, ay, az);
          orientGroupOnSphere(bat.group, _posA, _posB);
          bat.radarDish.rotation.y += dt * 3.8;
        }
      }

      // 7. Ballistic Missiles & Landing Explosions (ONLY launched during WAR!)
      if (warEvent) {
        if (lastWarId !== warEvent.id) {
          lastWarId = warEvent.id;
          // Stagger first salvo so viewer sees immediate launch + rapid first impact
          for (let i = 0; i < missiles.length; i++) {
            missiles[i].progress = (0.2 + i * 0.23) % 1;
          }
        }

        // Update curved red trajectory guide arc
        const [sx0, sy0, sz0] = latLonToVector3Tuple(warLat, warLon, GLOBE_R + 0.14);
        const [ex0, ey0, ez0] = latLonToVector3Tuple(warTargetLat, warTargetLon, GLOBE_R + 0.14);
        for (let k = 0; k < ARC_POINTS; k++) {
          const u = k / (ARC_POINTS - 1);
          const lift = Math.sin(u * Math.PI) * 3.5;
          _posA.set(sx0, sy0, sz0).lerp(_posB.set(ex0, ey0, ez0), u).normalize().multiplyScalar(GLOBE_R + 0.14 + lift);
          missileArcPositions[k * 3] = _posA.x;
          missileArcPositions[k * 3 + 1] = _posA.y;
          missileArcPositions[k * 3 + 2] = _posA.z;
        }
        missileArcGeo.attributes.position.needsUpdate = true;
        missileArcLine.visible = true;
        missileArcMat.opacity = 0.4 + 0.25 * Math.sin(elapsed * 5);

        for (let i = 0; i < missiles.length; i++) {
          const m = missiles[i];
          m.group.visible = true;
          const sLat = warLat + (i % 2) * 1.4;
          const sLon = warLon + (i % 3) * 1.2;
          const eLat = warTargetLat + ((i % 2) - 0.5) * 1.5;
          const eLon = warTargetLon + ((i % 3) - 1) * 1.4;

          m.progress += m.speed * dt;
          if (m.progress >= 1) {
            m.progress -= 1;
            spawnExplosion(eLat, eLon);
            if (nowMs - lastImpactSoundMs > 420) {
              lastImpactSoundMs = nowMs;
              stateRef.current.onMissileImpact?.(eLat, eLon);
            }
          }

          const tNow = m.progress;
          const tNext = Math.min(1, tNow + 0.03);
          const [sx, sy, sz] = latLonToVector3Tuple(sLat, sLon, GLOBE_R + 0.16);
          const [ex, ey, ez] = latLonToVector3Tuple(eLat, eLon, GLOBE_R + 0.16);
          const liftNow = Math.sin(tNow * Math.PI) * 3.5;
          const liftNext = Math.sin(tNext * Math.PI) * 3.5;

          _posA.set(sx, sy, sz).lerp(_right.set(ex, ey, ez), tNow).normalize().multiplyScalar(GLOBE_R + 0.16 + liftNow);
          _posB.set(sx, sy, sz).lerp(_right.set(ex, ey, ez), tNext).normalize().multiplyScalar(GLOBE_R + 0.16 + liftNext);
          orientGroupOnSphere(m.group, _posA, _posB);
        }
      } else {
        lastWarId = null;
        missileArcLine.visible = false;
        for (const m of missiles) {
          m.group.visible = false;
        }
      }

      // 8. Animate Active Impact Explosions
      for (const ex of explosionPool) {
        if (!ex.active) continue;
        ex.age += dt;
        const p = ex.age / ex.duration;
        if (p >= 1) {
          ex.active = false;
          ex.group.visible = false;
          continue;
        }
        const coreSc = 0.35 + Math.sin(Math.min(1, p * 1.4) * Math.PI) * 2.15;
        ex.core.scale.setScalar(coreSc);
        (ex.core.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p * 1.15);

        const ringSc = 0.4 + p * 4.4;
        ex.ring.scale.set(ringSc, ringSc, 1);
        (ex.ring.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.9;

        const plumeSc = 0.55 + p * 2.3;
        ex.plume.scale.set(plumeSc, plumeSc * (1 + p * 0.6), plumeSc);
        ex.plume.position.y = 0.18 + p * 0.78;
        (ex.plume.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.68;
      }

      // 9. Tsunami Shockwave Rings
      if (tsunamiEvent) {
        tsunamiAnchor.visible = true;
        const [tx, ty, tz] = latLonToVector3Tuple(tsunamiEvent.lat, tsunamiEvent.lon, GLOBE_R + 0.05);
        tsunamiAnchor.position.set(tx, ty, tz);
        _norm.set(tx, ty, tz).normalize();
        tsunamiAnchor.quaternion.setFromUnitVectors(_up, _norm);

        for (let i = 0; i < tsunamiRings.length; i++) {
          const phase = (elapsed * 0.65 + i * 0.33) % 1;
          const sc = 0.7 + phase * 4.4;
          tsunamiRings[i].scale.set(sc, sc, 1 + Math.sin(phase * Math.PI) * 1.6);
          tsunamiRings[i].position.y = Math.sin(phase * Math.PI) * 0.14;
          const rMat = tsunamiRings[i].material as THREE.MeshBasicMaterial;
          rMat.opacity = (1 - phase) * 0.72;
        }
      } else {
        tsunamiAnchor.visible = false;
      }

      // 10. Orbital Market Particles
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        particleAngles[i * 2 + 1] += dt * (4 + (i % 4) * 1.5);
        const [px, py, pz] = latLonToVector3Tuple(
          particleAngles[i * 2],
          particleAngles[i * 2 + 1],
          GLOBE_R + particleHeight[i]
        );
        _posA.set(px, py, pz);
        const s = 0.55 + 0.3 * Math.sin(elapsed * 2.5 + i);
        _scale.set(s, s, s);
        _quat.identity();
        _mat4.compose(_posA, _quat, _scale);
        particleMesh.setMatrixAt(i, _mat4);

        if (warEvent) _color.setHex(0xfb7185);
        else if (tsunamiEvent) _color.setHex(0x22d3ee);
        else if (tradeBoom) _color.setHex(0x34d399);
        else _color.setHex(0xfbbf24);
        particleMesh.setColorAt(i, _color);
      }
      particleMesh.instanceMatrix.needsUpdate = true;
      if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;

      renderer.render(scene, camera);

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
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      mapTex.dispose();
      roughnessTex.dispose();
      bumpTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="three-world-canvas"
      className="fixed inset-0 w-full h-full z-0"
      aria-label="Peta Bola Dunia 3D FX Empire"
    />
  );
}
