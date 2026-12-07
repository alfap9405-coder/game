import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BUILDING_OPTIONS,
  CHARACTER_OPTIONS,
  type BuildingStyleId,
  type CharacterStyleId,
} from '../game/companyEngine';
import {
  buildDenseCityEnvironment,
  getWibPeriod,
  type DenseCityTraffic,
} from './hqCityAssets3D';

export interface CompanyHQ3DProps {
  companyFullName: string;
  ownerFullName: string;
  characterStyle: CharacterStyleId;
  buildingStyle: BuildingStyleId;
  isBankrupt: boolean;
  investorDebt: number;
  floatingPnl: number;
  pulseTrigger: number;
}

function createCompanySignTexture(companyName: string, ownerName: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070c18';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cleanTitle = (companyName || 'NUSANTARA CAPITAL').toUpperCase();
  const fontSize = cleanTitle.length > 22 ? 48 : cleanTitle.length > 16 ? 58 : 68;
  ctx.font = `800 ${fontSize}px Outfit, system-ui, sans-serif`;
  ctx.fillText(cleanTitle, canvas.width / 2, 108);

  ctx.fillStyle = accentHex;
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`CEO · ${(ownerName || 'TRADER').toUpperCase()}`, canvas.width / 2, 184);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWindowFacadeTexture(baseHex: string, glowHex: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0c1629';
  ctx.fillRect(0, 0, 512, 1024);

  const cols = 8;
  const rows = 20;
  const padX = 12;
  const padY = 12;
  const cellW = 512 / cols;
  const cellH = 1024 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = (r * 7 + c * 13) % 5 !== 0;
      ctx.fillStyle = lit ? baseHex : '#132038';
      ctx.globalAlpha = lit ? 0.55 + ((r + c) % 3) * 0.14 : 0.7;
      ctx.fillRect(c * cellW + padX * 0.5, r * cellH + padY * 0.5, cellW - padX, cellH - padY);
      if (lit && (r + c) % 4 === 0) {
        ctx.fillStyle = glowHex;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(c * cellW + padX * 0.5, r * cellH + padY * 0.5, cellW - padX, (cellH - padY) * 0.45);
      }
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildCompanyBuildingGroup(
  style: BuildingStyleId,
  companyName: string,
  ownerName: string,
  maxAniso: number
): THREE.Group {
  const opt = BUILDING_OPTIONS.find((b) => b.id === style) ?? BUILDING_OPTIONS[0];
  const group = new THREE.Group();
  const winTex = createWindowFacadeTexture(opt.facadeColor, opt.accentColor, maxAniso);
  const signTex = createCompanySignTexture(companyName, ownerName, opt.accentColor);

  const podiumMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.2 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: winTex,
    roughness: 0.16,
    metalness: 0.65,
    clearcoat: 0.8,
    clearcoatRoughness: 0.12,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(opt.accentColor),
    roughness: 0.25,
    metalness: 0.85,
  });
  const warmLobbyMat = new THREE.MeshStandardMaterial({
    color: 0x2b1708,
    emissive: 0x92400e,
    emissiveIntensity: 0.48,
    roughness: 0.22,
    metalness: 0.5,
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: 0xffffff,
    emissiveMap: signTex,
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.15,
  });

  if (style === 'glass_tower') {
    const podium = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.4, 6.2), podiumMat);
    podium.position.y = 0.7;
    podium.castShadow = true;
    podium.receiveShadow = true;
    group.add(podium);

    const lowerShaft = new THREE.Mesh(new THREE.BoxGeometry(7.6, 7.5, 5.0), glassMat);
    lowerShaft.position.y = 5.15;
    lowerShaft.castShadow = true;
    group.add(lowerShaft);

    const upperShaft = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.2, 3.8), glassMat);
    upperShaft.position.y = 11.4;
    upperShaft.castShadow = true;
    group.add(upperShaft);

    const crownTrim = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.45, 4.1), accentMat);
    crownTrim.position.y = 14.1;
    group.add(crownTrim);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 3.2, 10), accentMat);
    spire.position.y = 15.8;
    group.add(spire);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 2.2), accentMat);
    canopy.position.set(0, 2.35, 3.7);
    group.add(canopy);

    const doorway = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.0, 0.35), warmLobbyMat);
    doorway.position.set(0, 1.0, 3.05);
    group.add(doorway);

    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.65, 0.26), signMat);
    signBoard.position.set(0, 3.85, 2.68);
    group.add(signBoard);
  } else if (style === 'neoclassic_bank') {
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xd8dee9, roughness: 0.55, metalness: 0.1 });
    const steps = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.65, 7.4), podiumMat);
    steps.position.y = 0.325;
    steps.receiveShadow = true;
    group.add(steps);

    const mainHall = new THREE.Mesh(new THREE.BoxGeometry(9.4, 6.4, 5.8), marbleMat);
    mainHall.position.y = 3.85;
    mainHall.castShadow = true;
    group.add(mainHall);

    for (let i = -2.5; i <= 2.5; i += 1) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 5.6, 14), marbleMat);
      col.position.set(i * 1.55, 3.45, 3.25);
      col.castShadow = true;
      group.add(col);
    }

    const frieze = new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.1, 6.6), accentMat);
    frieze.position.y = 7.25;
    group.add(frieze);

    const roofGeo = new THREE.ConeGeometry(6.2, 2.1, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, podiumMat);
    roof.scale.set(1.25, 1, 0.82);
    roof.position.y = 8.8;
    group.add(roof);

    const portal = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 0.4), warmLobbyMat);
    portal.position.set(0, 1.95, 2.85);
    group.add(portal);

    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.65, 0.26), signMat);
    signBoard.position.set(0, 7.25, 3.46);
    group.add(signBoard);
  } else if (style === 'futuristic_hub') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.4, 1.2, 24), podiumMat);
    base.position.y = 0.6;
    base.receiveShadow = true;
    group.add(base);

    const core = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.3, 11.5, 24), glassMat);
    core.position.y = 6.95;
    core.castShadow = true;
    group.add(core);

    const ringHeights = [4.0, 7.2, 10.4];
    for (const ry of ringHeights) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.35, 12, 32), accentMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      group.add(ring);
    }

    const skyDeck = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 3.2, 0.85, 24), podiumMat);
    skyDeck.position.y = 13.0;
    group.add(skyDeck);

    const portal = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.2, 16), warmLobbyMat);
    portal.position.set(0, 1.7, 3.1);
    group.add(portal);

    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.65, 0.28), signMat);
    signBoard.position.set(0, 4.15, 4.1);
    group.add(signBoard);
  } else {
    const podium = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.8, 5.8), podiumMat);
    podium.position.y = 0.9;
    podium.receiveShadow = true;
    group.add(podium);

    const leftTower = new THREE.Mesh(new THREE.BoxGeometry(3.8, 12.2, 4.2), glassMat);
    leftTower.position.set(-3.1, 7.9, 0);
    leftTower.castShadow = true;
    group.add(leftTower);

    const rightTower = new THREE.Mesh(new THREE.BoxGeometry(3.8, 13.6, 4.2), glassMat);
    rightTower.position.set(3.1, 8.6, 0);
    rightTower.castShadow = true;
    group.add(rightTower);

    const skybridge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.4, 2.4), accentMat);
    skybridge.position.set(0, 8.6, 0.2);
    group.add(skybridge);

    const leftCrown = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.4, 4.4), accentMat);
    leftCrown.position.set(-3.1, 14.1, 0);
    group.add(leftCrown);

    const rightCrown = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.4, 4.4), accentMat);
    rightCrown.position.set(3.1, 15.5, 0);
    group.add(rightCrown);

    const portal = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 0.35), warmLobbyMat);
    portal.position.set(0, 1.0, 2.85);
    group.add(portal);

    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.65, 0.26), signMat);
    signBoard.position.set(0, 3.4, 2.95);
    group.add(signBoard);
  }

  return group;
}

interface CharacterRig {
  root: THREE.Group;
  upperBody: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
}

function buildCharacterRig(style: CharacterStyleId): CharacterRig {
  const opt = CHARACTER_OPTIONS.find((c) => c.id === style) ?? CHARACTER_OPTIONS[0];
  const root = new THREE.Group();

  const suitMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(opt.suitColor),
    roughness: 0.62,
    metalness: 0.12,
  });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(opt.accentColor),
    roughness: 0.28,
    metalness: 0.72,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(opt.skinColor),
    roughness: 0.65,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(opt.hairColor),
    roughness: 0.78,
  });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.35, metalness: 0.25 });

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.18, 0.92, 0);
  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.62, 6, 10), suitMat);
  leftLeg.position.y = -0.38;
  leftLeg.castShadow = true;
  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.36), shoeMat);
  leftShoe.position.set(0, -0.84, 0.06);
  leftLegPivot.add(leftLeg, leftShoe);
  root.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.18, 0.92, 0);
  const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.62, 6, 10), suitMat);
  rightLeg.position.y = -0.38;
  rightLeg.castShadow = true;
  const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.36), shoeMat);
  rightShoe.position.set(0, -0.84, 0.06);
  rightLegPivot.add(rightLeg, rightShoe);
  root.add(rightLegPivot);

  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.92, 0);
  root.add(upperBody);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.78, 0.34), suitMat);
  torso.position.y = 0.42;
  torso.castShadow = true;
  upperBody.add(torso);

  const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 0.06), shirtMat);
  shirtV.position.set(0, 0.54, 0.16);
  upperBody.add(shirtV);

  const tieOrLapel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), accentMat);
  tieOrLapel.position.set(0, 0.48, 0.18);
  upperBody.add(tieOrLapel);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.94, 0);
  upperBody.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 10), skinMat);
  neck.position.y = -0.02;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 16), skinMat);
  head.position.y = 0.2;
  head.castShadow = true;
  headGroup.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.242, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hair.position.set(0, 0.22, -0.02);
  headGroup.add(hair);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
  leftEye.position.set(-0.075, 0.21, 0.205);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.075;
  headGroup.add(leftEye, rightEye);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.41, 0.74, 0);
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.52, 6, 10), suitMat);
  leftArm.position.y = -0.28;
  leftArm.castShadow = true;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
  leftHand.position.y = -0.62;
  leftArmPivot.add(leftArm, leftHand);
  upperBody.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.41, 0.74, 0);
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.52, 6, 10), suitMat);
  rightArm.position.y = -0.28;
  rightArm.castShadow = true;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
  rightHand.position.y = -0.62;
  rightArmPivot.add(rightArm, rightHand);
  upperBody.add(rightArmPivot);

  if (opt.propType === 'briefcase') {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.4), shoeMat);
    bag.position.set(0, -0.78, 0.02);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.08), accentMat);
    clasp.position.set(0, -0.68, 0.02);
    rightArmPivot.add(bag, clasp);
  } else if (opt.propType === 'tablet') {
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.34), shoeMat);
    tablet.position.set(0, -0.64, 0.14);
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.045, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 })
    );
    screen.position.copy(tablet.position);
    rightArmPivot.add(tablet, screen);
  } else if (opt.propType === 'watch') {
    const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.05, 12), accentMat);
    watch.position.y = -0.52;
    leftArmPivot.add(watch);
  } else if (opt.propType === 'headset') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.022, 8, 20, Math.PI), accentMat);
    band.position.y = 0.22;
    headGroup.add(band);
  }

  return {
    root,
    upperBody,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
  };
}

export function CompanyHQ3D(props: CompanyHQ3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  const sceneRef = useRef<THREE.Scene | null>(null);
  const buildingSlotRef = useRef<THREE.Group | null>(null);
  const charSlotRef = useRef<THREE.Group | null>(null);
  const charRigRef = useRef<CharacterRig | null>(null);
  const trafficRef = useRef<DenseCityTraffic | null>(null);
  const maxAnisoRef = useRef<number>(1);
  const celebrateTimerRef = useRef<number>(0);
  const prevPulseRef = useRef<number>(props.pulseTrigger);

  useEffect(() => {
    if (!buildingSlotRef.current || !charSlotRef.current) return;

    const bSlot = buildingSlotRef.current;
    while (bSlot.children.length > 0) {
      bSlot.remove(bSlot.children[0]);
    }
    const nextBuilding = buildCompanyBuildingGroup(
      props.buildingStyle,
      props.companyFullName,
      props.ownerFullName,
      maxAnisoRef.current
    );
    nextBuilding.position.set(0, 0, -2.5);
    bSlot.add(nextBuilding);

    const cSlot = charSlotRef.current;
    while (cSlot.children.length > 0) {
      cSlot.remove(cSlot.children[0]);
    }
    const rig = buildCharacterRig(props.characterStyle);
    rig.root.position.set(0, 0.12, 4.8);
    cSlot.add(rig.root);
    charRigRef.current = rig;
  }, [props.buildingStyle, props.characterStyle, props.companyFullName, props.ownerFullName]);

  useEffect(() => {
    if (props.pulseTrigger !== prevPulseRef.current) {
      prevPulseRef.current = props.pulseTrigger;
      celebrateTimerRef.current = 1.8;
    }
  }, [props.pulseTrigger]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: isSoftwareGl,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    maxAnisoRef.current = renderer.capabilities.getMaxAnisotropy();

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const { period } = getWibPeriod();
    const skyColor =
      period === 'day' ? '#38bdf8' : period === 'dusk' ? '#7c2d12' : '#050a18';
    const fogColor =
      period === 'day' ? '#4e8fd8' : period === 'dusk' ? '#6d2817' : '#050a18';
    const fogDensity = period === 'day' ? 0.0068 : 0.0085;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(skyColor);
    scene.fog = new THREE.FogExp2(fogColor, fogDensity);
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = width / height;
    const isPortrait = aspect < 0.85;
    const camera = new THREE.PerspectiveCamera(48, aspect, 0.1, 190);
    if (isPortrait) {
      camera.position.set(8.8, 8.8, 30.8);
    } else {
      camera.position.set(11.6, 8.8, 31.0);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(isPortrait ? 1.0 : 2.0, isPortrait ? 3.8 : 3.2, isPortrait ? 4.0 : 4.2);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 36;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.update();

    // Lighting (WIB Day / Dusk / Night)
    const hemiSky =
      period === 'day' ? 0xe0f2fe : period === 'dusk' ? 0xfdba74 : 0x38bdf8;
    const hemiGround = period === 'day' ? 0x334155 : 0x0f172a;
    const hemiIntensity = period === 'day' ? 1.35 : period === 'dusk' ? 0.95 : 0.68;
    const hemi = new THREE.HemisphereLight(hemiSky, hemiGround, hemiIntensity);
    scene.add(hemi);

    const sunColor =
      period === 'day' ? 0xfff5e0 : period === 'dusk' ? 0xfb923c : 0x93c5fd;
    const sunIntensity = period === 'day' ? 2.75 : period === 'dusk' ? 2.1 : 1.3;
    const keyLight = new THREE.DirectionalLight(sunColor, sunIntensity);
    keyLight.position.set(16, 26, 18);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -24;
    keyLight.shadow.camera.right = 24;
    keyLight.shadow.camera.top = 26;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 75;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      period === 'dusk' ? 0xfbbf24 : 0x38bdf8,
      period === 'day' ? 1.15 : 1.45
    );
    rimLight.position.set(-16, 14, -12);
    scene.add(rimLight);

    // Dense Metropolitan Financial District & 4-Lane Boulevard
    const { env, traffic } = buildDenseCityEnvironment(maxAnisoRef.current, period);
    scene.add(env);
    trafficRef.current = traffic;

    const bSlot = new THREE.Group();
    const cSlot = new THREE.Group();
    scene.add(bSlot, cSlot);
    buildingSlotRef.current = bSlot;
    charSlotRef.current = cSlot;

    const initBuilding = buildCompanyBuildingGroup(
      propsRef.current.buildingStyle,
      propsRef.current.companyFullName,
      propsRef.current.ownerFullName,
      maxAnisoRef.current
    );
    initBuilding.position.set(0, 0, -2.5);
    bSlot.add(initBuilding);

    const initRig = buildCharacterRig(propsRef.current.characterStyle);
    initRig.root.position.set(0, 0.12, 4.8);
    cSlot.add(initRig.root);
    charRigRef.current = initRig;

    let frameId = 0;
    let disposed = false;
    const startMs = performance.now();
    let lastMs = startMs;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 70);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const nowMs = performance.now();
      const dt = Math.min(0.18, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      const elapsed = (nowMs - startMs) / 1000;
      const state = propsRef.current;

      if (celebrateTimerRef.current > 0) {
        celebrateTimerRef.current = Math.max(0, celebrateTimerRef.current - dt);
      }

      // Animate diverse boulevard traffic with same-lane headway spacing & wheel spin
      const traf = trafficRef.current;
      if (traf) {
        const loopSpan = 104; // [-52, +52]
        for (const v of traf.vehicles) {
          let effectiveSpeed = v.speed;
          for (const other of traf.vehicles) {
            if (other === v || Math.abs(other.laneZ - v.laneZ) > 0.2) continue;
            const rawDiff =
              v.direction === 1
                ? other.group.position.x - v.group.position.x
                : v.group.position.x - other.group.position.x;
            const aheadDist = ((rawDiff % loopSpan) + loopSpan) % loopSpan;
            const minGap = (v.length + other.length) * 0.5 + 2.2;
            if (aheadDist < minGap) {
              effectiveSpeed = 0;
              break;
            }
            if (aheadDist < minGap + 3.0) {
              effectiveSpeed = Math.min(effectiveSpeed, other.speed * 0.9);
            }
          }

          let nextX = v.group.position.x + effectiveSpeed * dt * v.direction;
          if (nextX > 52) nextX -= loopSpan;
          if (nextX < -52) nextX += loopSpan;
          v.group.position.x = nextX;

          const wheelSpin = (effectiveSpeed * dt) / 0.34;
          for (const w of v.wheels) {
            w.rotation.z -= wheelSpin;
          }
        }

        traf.pedestrians.forEach((p, idx) => {
          let nextX = p.root.position.x + p.speed * dt * p.direction;
          if (nextX > 42) nextX = -42;
          if (nextX < -42) nextX = 42;
          p.root.position.x = nextX;
          p.root.rotation.y = p.direction > 0 ? Math.PI / 2 : -Math.PI / 2;

          const stride = elapsed * (7.5 + p.speed * 2.2) + idx * 1.9;
          p.leftLeg.rotation.x = Math.sin(stride) * 0.72;
          p.rightLeg.rotation.x = -Math.sin(stride) * 0.72;
          p.leftArm.rotation.x = -Math.sin(stride) * 0.58;
          p.rightArm.rotation.x = Math.sin(stride) * 0.58;
        });
      }

      const rig = charRigRef.current;
      if (rig) {
        const isWorried = state.isBankrupt || state.investorDebt >= 30000 || state.floatingPnl < -400;
        const isCelebrating = celebrateTimerRef.current > 0 || state.floatingPnl > 250;

        if (isWorried) {
          rig.upperBody.position.y = 0.89 + Math.sin(elapsed * 1.4) * 0.012;
          rig.upperBody.rotation.x = 0.14;
          rig.headGroup.rotation.x = 0.18;
          rig.headGroup.rotation.y = Math.sin(elapsed * 0.9) * 0.12;
          rig.leftArmPivot.rotation.x = -0.08;
          rig.rightArmPivot.rotation.x = -0.08;
        } else if (isCelebrating) {
          rig.upperBody.position.y = 0.92 + Math.abs(Math.sin(elapsed * 4.5)) * 0.06;
          rig.upperBody.rotation.x = -0.03;
          rig.headGroup.rotation.x = -0.06;
          rig.headGroup.rotation.y = Math.sin(elapsed * 2.2) * 0.16;
          rig.leftArmPivot.rotation.z = 0.25 + Math.sin(elapsed * 5) * 0.18;
          rig.rightArmPivot.rotation.x = -1.6 + Math.sin(elapsed * 6) * 0.35;
        } else {
          rig.upperBody.position.y = 0.92 + Math.sin(elapsed * 2.1) * 0.018;
          rig.upperBody.rotation.x = 0.01;
          rig.headGroup.rotation.x = Math.sin(elapsed * 1.1) * 0.04;
          rig.headGroup.rotation.y = Math.sin(elapsed * 0.75) * 0.22;
          rig.leftArmPivot.rotation.x = Math.sin(elapsed * 1.6) * 0.08;
          rig.rightArmPivot.rotation.x = -0.22 + Math.cos(elapsed * 1.6) * 0.08;
        }
        rig.root.rotation.y = Math.sin(elapsed * 0.45) * 0.08;
      }

      controls.update();
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    let lastW = width;
    let lastH = height;
    const onResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      const nextAspect = w / h;
      const portrait = nextAspect < 0.85;
      camera.aspect = nextAspect;
      camera.updateProjectionMatrix();
      if (portrait) {
        camera.position.set(8.8, 8.8, 30.8);
        controls.target.set(1.0, 3.8, 4.0);
      } else {
        camera.position.set(11.6, 8.8, 31.0);
        controls.target.set(2.0, 3.2, 4.2);
      }
      controls.update();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      ro.disconnect();
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="company-hq-3d"
      aria-label={`Markas 3D ${props.companyFullName}`}
      className="absolute inset-0 w-full h-full"
    />
  );
}
