import * as THREE from 'three';

export type VehicleKind =
  | 'alphard'
  | 'avanza'
  | 'fortuner'
  | 'bmw'
  | 'audi'
  | 'ferrari'
  | 'bus';

export interface VehicleInstance {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  kind: VehicleKind;
  laneZ: number;
  direction: 1 | -1;
  speed: number;
  length: number;
}

export interface WalkingPedestrian {
  root: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  speed: number;
  direction: 1 | -1;
  baseZ: number;
}

export interface DenseCityTraffic {
  vehicles: VehicleInstance[];
  pedestrians: WalkingPedestrian[];
}

export type WibPeriod = 'day' | 'dusk' | 'night';

export function getWibPeriod(): { hour: number; period: WibPeriod } {
  const now = new Date();
  const hour = (now.getUTCHours() + 7) % 24;
  if (hour >= 6 && hour < 17) return { hour, period: 'day' };
  if (hour === 17) return { hour, period: 'dusk' };
  return { hour, period: 'night' };
}

function createWindowGridTexture(
  baseHex: string,
  warmHex: string,
  isNight: boolean,
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = isNight ? '#0a1222' : '#1e293b';
  ctx.fillRect(0, 0, 512, 1024);

  const cols = 8;
  const rows = 22;
  const cellW = 512 / cols;
  const cellH = 1024 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hash = (r * 17 + c * 31) % 11;
      const lit = isNight ? hash % 3 !== 0 : hash % 5 !== 0;
      if (lit) {
        ctx.fillStyle = hash % 4 === 0 ? warmHex : baseHex;
        ctx.globalAlpha = isNight ? 0.78 : 0.62;
      } else {
        ctx.fillStyle = isNight ? '#0f1b30' : '#334155';
        ctx.globalAlpha = 0.85;
      }
      ctx.fillRect(c * cellW + 5, r * cellH + 5, cellW - 10, cellH - 10);
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createCityGroundTexture(isNight: boolean, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = isNight ? '#0d1422' : '#1f2937';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2200; i++) {
    const x = (i * 89) % 512;
    const y = (i * 157) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = isNight ? 'rgba(148,163,184,0.08)' : 'rgba(148,163,184,0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createCourtyardPaverTexture(isNight: boolean, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = isNight ? '#1b263b' : '#475569';
  ctx.fillRect(0, 0, 512, 512);

  const cols = 8;
  const rows = 8;
  const w = 512 / cols;
  const h = 512 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = (r * 3 + c * 5) % 3;
      ctx.fillStyle =
        shade === 0
          ? isNight
            ? '#22304a'
            : '#526277'
          : shade === 1
          ? isNight
            ? '#1d2940'
            : '#4a586d'
          : isNight
          ? '#263552'
          : '#5a6b82';
      ctx.fillRect(c * w + 2, r * h + 2, w - 4, h - 4);
    }
  }

  // Subtle gold/granite accent border lines
  ctx.strokeStyle = isNight ? 'rgba(245, 158, 11, 0.22)' : 'rgba(251, 191, 36, 0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 496);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createParkingLotTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181e28';
  ctx.fillRect(0, 0, 512, 512);

  // Fine asphalt speckle
  for (let i = 0; i < 2400; i++) {
    const x = (i * 67) % 512;
    const y = (i * 131) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.16)';
    ctx.fillRect(x, y, 2, 2);
  }

  // 4 perpendicular stall lines in upper half (z = -4.5 .. +3.2)
  ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
  const stallXs = [16, 136, 256, 376, 496];
  for (const sx of stallXs) {
    ctx.fillRect(sx - 3, 55, 6, 215);
  }
  // Rear bay top line
  ctx.fillRect(14, 55, 484, 6);

  // Yellow safety border along front driveway apron
  ctx.fillStyle = '#eab308';
  ctx.fillRect(12, 492, 488, 10);

  // 'P' driveway marker
  ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.75)';
  ctx.lineWidth = 4;
  ctx.fillRect(105, 360, 56, 56);
  ctx.strokeRect(105, 360, 56, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('P', 133, 389);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createAsphaltRoadTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141923';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2000; i++) {
    const x = (i * 73) % 512;
    const y = (i * 139) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Center double yellow divider
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 250, 512, 4);
  ctx.fillRect(0, 258, 512, 4);

  // Dashed lane lines for 4 lanes
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  for (let x = 16; x < 512; x += 64) {
    ctx.fillRect(x, 124, 34, 4);
    ctx.fillRect(x, 384, 34, 4);
  }

  // Edge white lines
  ctx.fillStyle = 'rgba(248, 250, 252, 0.58)';
  ctx.fillRect(0, 10, 512, 4);
  ctx.fillRect(0, 498, 512, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(9, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSidewalkTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3b495e';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.4)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  // Subtle yellow tactile paving strip along sidewalk
  ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
  ctx.fillRect(0, 210, 256, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createBusSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TRANS KOTA · SCBD', 128, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildDetailedVehicle(
  kind: VehicleKind,
  paintHex: number,
  isNight: boolean,
  isParked = false
): { group: THREE.Group; wheels: THREE.Object3D[]; length: number } {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    metalness: kind === 'bus' ? 0.25 : 0.72,
    roughness: kind === 'bus' ? 0.42 : 0.18,
    clearcoat: kind === 'bus' ? 0.3 : 0.92,
    clearcoatRoughness: 0.1,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b172a,
    metalness: 0.2,
    roughness: 0.08,
    clearcoat: 1,
    opacity: 0.9,
    transparent: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7, metalness: 0.2 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: isParked ? 0xcbd5e1 : 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: isParked ? 0.12 : isNight ? 2.4 : 0.85,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: isParked ? 0.15 : isNight ? 1.8 : 0.7,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x090d14, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.22 });

  const addWheel = (wx: number, wy: number, wz: number, radius: number, width: number) => {
    const wPivot = new THREE.Group();
    wPivot.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.02, 12),
      rimMat
    );
    rim.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.04, 8),
      trimMat
    );
    hub.rotation.x = Math.PI / 2;
    wPivot.add(tire, rim, hub);
    group.add(wPivot);
    wheels.push(wPivot);
  };

  const addMirrorsAndLights = (
    frontX: number,
    rearX: number,
    lightY: number,
    halfW: number,
    mirrorX?: number,
    mirrorY?: number
  ) => {
    for (const sz of [-halfW * 0.68, halfW * 0.68]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.34), headlightMat);
      hl.position.set(frontX + 0.02, lightY, sz);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.36), taillightMat);
      tl.position.set(rearX - 0.02, lightY + 0.04, sz);
      group.add(hl, tl);
    }
    if (mirrorX !== undefined && mirrorY !== undefined) {
      for (const sz of [-halfW - 0.08, halfW + 0.08]) {
        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.16), paintMat);
        mirror.position.set(mirrorX, mirrorY, sz);
        group.add(mirror);
      }
    }
  };

  let totalLength = 4.5;

  if (kind === 'bus') {
    totalLength = 9.0;
    const busAccentMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.3 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.28, 2.36), trimMat);
    chassis.position.y = 0.5;
    const bodyLower = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.05, 2.34), paintMat);
    bodyLower.position.y = 1.15;
    bodyLower.castShadow = true;

    const beltStripe = new THREE.Mesh(new THREE.BoxGeometry(8.84, 0.16, 2.38), busAccentMat);
    beltStripe.position.y = 1.68;

    const glassBand = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.1, 2.26), glassMat);
    glassBand.position.y = 2.28;

    for (let px = -3.8; px <= 3.8; px += 1.25) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.12, 2.32), paintMat);
      pillar.position.set(px, 2.28, 0);
      group.add(pillar);
    }

    const roof = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.26, 2.32), paintMat);
    roof.position.y = 2.95;

    for (const ax of [-1.6, 1.4]) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.24, 1.3), chromeMat);
      ac.position.set(ax, 3.18, 0);
      group.add(ac);
    }

    const ledSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.32, 1.5),
      new THREE.MeshBasicMaterial({ map: createBusSignTexture() })
    );
    ledSign.position.set(4.36, 2.86, 0);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 2.38), trimMat);
    bumper.position.set(4.42, 0.58, 0);

    group.add(chassis, bodyLower, beltStripe, glassBand, roof, ledSign, bumper);
    addMirrorsAndLights(4.42, -4.42, 0.85, 1.14, 4.15, 2.15);

    for (const wx of [-2.9, 2.65]) {
      addWheel(wx, 0.44, 1.14, 0.44, 0.3);
      addWheel(wx, 0.44, -1.14, 0.44, 0.3);
    }
  } else if (kind === 'alphard') {
    totalLength = 4.95;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.78, 1.88), paintMat);
    lower.position.y = 0.72;
    lower.castShadow = true;

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.76, 1.78), glassMat);
    cabin.position.set(-0.32, 1.46, 0);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.14, 1.76), paintMat);
    roof.position.set(-0.38, 1.88, 0);

    const frontHood = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.46, 1.84), paintMat);
    frontHood.position.set(1.9, 0.92, 0);
    const chromeGrille = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 1.18), chromeMat);
    chromeGrille.position.set(2.42, 0.72, 0);

    for (const sz of [-0.89, 0.89]) {
      const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.76, 0.08), paintMat);
      cPillar.position.set(-2.05, 1.46, sz);
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.76, 0.08), trimMat);
      bPillar.position.set(-0.1, 1.46, sz);
      group.add(cPillar, bPillar);
    }

    const rearSpoiler = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 1.66), paintMat);
    rearSpoiler.position.set(-2.22, 1.88, 0);

    group.add(lower, cabin, roof, frontHood, chromeGrille, rearSpoiler);
    addMirrorsAndLights(2.42, -2.42, 0.86, 0.92, 1.15, 1.2);
    for (const wx of [-1.48, 1.48]) {
      addWheel(wx, 0.34, 0.92, 0.34, 0.24);
      addWheel(wx, 0.34, -0.92, 0.34, 0.24);
    }
  } else if (kind === 'avanza') {
    totalLength = 4.35;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.66, 1.72), paintMat);
    lower.position.y = 0.64;
    lower.castShadow = true;

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.62, 1.56), glassMat);
    cabin.position.set(-0.4, 1.24, 0);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.12, 1.52), paintMat);
    roof.position.set(-0.48, 1.58, 0);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.95), trimMat);
    grille.position.set(2.12, 0.64, 0);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.2, 1.74), trimMat);
    bumper.position.y = 0.34;

    group.add(lower, cabin, roof, grille, bumper);
    addMirrorsAndLights(2.12, -2.12, 0.74, 0.82, 0.72, 1.05);
    for (const wx of [-1.28, 1.28]) {
      addWheel(wx, 0.31, 0.84, 0.31, 0.22);
      addWheel(wx, 0.31, -0.84, 0.31, 0.22);
    }
  } else if (kind === 'fortuner') {
    totalLength = 4.8;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(4.72, 0.76, 1.88), paintMat);
    lower.position.y = 0.8;
    lower.castShadow = true;

    const skidGuard = new THREE.Mesh(new THREE.BoxGeometry(4.82, 0.24, 1.92), trimMat);
    skidGuard.position.y = 0.44;

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.66, 1.68), glassMat);
    cabin.position.set(-0.48, 1.46, 0);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.12, 1.64), paintMat);
    roof.position.set(-0.56, 1.82, 0);

    for (const rz of [-0.64, 0.64]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.08), chromeMat);
      rail.position.set(-0.55, 1.92, rz);
      group.add(rail);
    }
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 1.08), chromeMat);
    grille.position.set(2.36, 0.86, 0);

    group.add(lower, skidGuard, cabin, roof, grille);
    addMirrorsAndLights(2.36, -2.36, 0.94, 0.9, 0.82, 1.22);
    for (const wx of [-1.42, 1.42]) {
      addWheel(wx, 0.39, 0.94, 0.39, 0.28);
      addWheel(wx, 0.39, -0.94, 0.39, 0.28);
    }
  } else if (kind === 'ferrari') {
    totalLength = 4.55;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.42, 1.92), paintMat);
    lower.position.y = 0.44;
    lower.castShadow = true;

    const frontNose = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.26, 1.84), paintMat);
    frontNose.position.set(1.58, 0.4, 0);
    frontNose.rotation.z = -0.09;

    const splitter = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 1.92), trimMat);
    splitter.position.set(2.1, 0.22, 0);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.44, 1.46), glassMat);
    canopy.position.set(-0.08, 0.84, 0);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 1.38), paintMat);
    roof.position.set(-0.22, 1.07, 0);

    for (const vz of [-0.95, 0.95]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.24, 0.06), trimMat);
      vent.position.set(-0.75, 0.52, vz);
      group.add(vent);
    }
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 1.82), trimMat);
    wing.position.set(-2.05, 0.92, 0);
    const wingStrut = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.9), trimMat);
    wingStrut.position.set(-2.05, 0.78, 0);

    group.add(lower, frontNose, splitter, canopy, roof, wing, wingStrut);
    addMirrorsAndLights(2.24, -2.22, 0.5, 0.92, 0.65, 0.78);
    for (const wx of [-1.36, 1.36]) {
      addWheel(wx, 0.31, 0.94, 0.31, 0.28);
      addWheel(wx, 0.31, -0.94, 0.31, 0.28);
    }
  } else {
    totalLength = 4.65;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.56, 1.82), paintMat);
    lower.position.y = 0.58;
    lower.castShadow = true;

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.36, 1.78), paintMat);
    hood.position.set(1.52, 0.7, 0);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.5, 1.56), glassMat);
    cabin.position.set(-0.28, 1.1, 0);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 1.48), paintMat);
    roof.position.set(-0.35, 1.36, 0);

    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.32, 1.76), paintMat);
    trunk.position.set(-1.82, 0.74, 0);

    if (kind === 'bmw') {
      for (const gz of [-0.2, 0.2]) {
        const kidney = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.32), trimMat);
        kidney.position.set(2.28, 0.62, gz);
        const rimFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.36), chromeMat);
        rimFrame.position.set(2.26, 0.62, gz);
        group.add(rimFrame, kidney);
      }
    } else {
      const singleframe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 0.92), trimMat);
      singleframe.position.set(2.28, 0.6, 0);
      const chromeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.98), chromeMat);
      chromeTrim.position.set(2.26, 0.6, 0);
      group.add(chromeTrim, singleframe);
    }

    group.add(lower, hood, cabin, roof, trunk);
    addMirrorsAndLights(2.28, -2.28, 0.66, 0.86, 0.62, 0.96);
    for (const wx of [-1.4, 1.4]) {
      addWheel(wx, 0.33, 0.88, 0.33, 0.24);
      addWheel(wx, 0.33, -0.88, 0.33, 0.24);
    }
  }

  return { group, wheels, length: totalLength };
}

interface NpcPreset {
  gender: 'female' | 'male';
  uniformed: boolean;
  topColor: number;
  bottomColor: number;
  accentColor: number;
  skinColor: number;
  hairColor: number;
  hairStyle: 'long' | 'bob' | 'ponytail' | 'short' | 'cap';
  skirt?: boolean;
  prop?: 'tote' | 'backpack' | 'briefcase' | 'none';
}

const NPC_PRESETS: NpcPreset[] = [
  // 1. Cewek berseragam kantor (blazer navy, rok, lanyard ID, rambut panjang)
  {
    gender: 'female',
    uniformed: true,
    topColor: 0x1e3a8a,
    bottomColor: 0x0f172a,
    accentColor: 0x38bdf8,
    skinColor: 0xedc8ac,
    hairColor: 0x261a14,
    hairStyle: 'long',
    skirt: true,
    prop: 'tote',
  },
  // 2. Cowok berseragam sekuriti perusahaan (topi pet, sabuk/lencana perak)
  {
    gender: 'male',
    uniformed: true,
    topColor: 0x1e293b,
    bottomColor: 0x0f172a,
    accentColor: 0xcbd5e1,
    skinColor: 0xd9a882,
    hairColor: 0x171717,
    hairStyle: 'cap',
    prop: 'none',
  },
  // 3. Cewek tidak berseragam / kasual (kardigan koral, celana gelap, bob)
  {
    gender: 'female',
    uniformed: false,
    topColor: 0xf43f5e,
    bottomColor: 0x334155,
    accentColor: 0xfef3c7,
    skinColor: 0xf1cfb4,
    hairColor: 0x3f2a1d,
    hairStyle: 'bob',
    skirt: false,
    prop: 'tote',
  },
  // 4. Cowok tidak berseragam / kasual (jaket bomber hijau zaitun, jeans, ransel)
  {
    gender: 'male',
    uniformed: false,
    topColor: 0x3f6212,
    bottomColor: 0x1d4ed8,
    accentColor: 0xf8fafc,
    skinColor: 0xe2b594,
    hairColor: 0x1c1917,
    hairStyle: 'short',
    prop: 'backpack',
  },
  // 5. Cewek berseragam staf resepsionis/bank (kemeja putih & rompi zamrud, kuncir)
  {
    gender: 'female',
    uniformed: true,
    topColor: 0x047857,
    bottomColor: 0x1e293b,
    accentColor: 0xfbbf24,
    skinColor: 0xe6be9e,
    hairColor: 0x1e1b18,
    hairStyle: 'ponytail',
    skirt: true,
    prop: 'none',
  },
  // 6. Cowok berseragam kantor (kemeja biru muda & dasi biru tua + lanyard)
  {
    gender: 'male',
    uniformed: true,
    topColor: 0x0284c7,
    bottomColor: 0x1e293b,
    accentColor: 0x0f172a,
    skinColor: 0xdfb18b,
    hairColor: 0x27272a,
    hairStyle: 'short',
    prop: 'briefcase',
  },
  // 7. Cewek tidak berseragam / kasual (blus pastel biru langit + rok krem)
  {
    gender: 'female',
    uniformed: false,
    topColor: 0x38bdf8,
    bottomColor: 0xd6d3d1,
    accentColor: 0xf472b6,
    skinColor: 0xf3d1b7,
    hairColor: 0x18181b,
    hairStyle: 'long',
    skirt: true,
    prop: 'tote',
  },
  // 8. Cowok tidak berseragam / kasual (hoodie merah marun, celana chino krem, ransel)
  {
    gender: 'male',
    uniformed: false,
    topColor: 0x9f1239,
    bottomColor: 0xa8a29e,
    accentColor: 0xe2e8f0,
    skinColor: 0xd7a47f,
    hairColor: 0x171717,
    hairStyle: 'short',
    prop: 'backpack',
  },
  // 9. Cewek tidak berseragam / kasual (blazer krem + celana hitam + kuncir)
  {
    gender: 'female',
    uniformed: false,
    topColor: 0xf59e0b,
    bottomColor: 0x111827,
    accentColor: 0xffffff,
    skinColor: 0xe7bfa0,
    hairColor: 0x3b2314,
    hairStyle: 'ponytail',
    skirt: false,
    prop: 'tote',
  },
  // 10. Cowok berseragam kurir / staf lapangan (polo oranye + celana gelap + topi)
  {
    gender: 'male',
    uniformed: true,
    topColor: 0xd97706,
    bottomColor: 0x1e293b,
    accentColor: 0xf8fafc,
    skinColor: 0xdda880,
    hairColor: 0x1f2937,
    hairStyle: 'cap',
    prop: 'backpack',
  },
];

function buildCityNpcPedestrian(
  preset: NpcPreset
): {
  root: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
} {
  const root = new THREE.Group();
  const isFemale = preset.gender === 'female';

  const topMat = new THREE.MeshStandardMaterial({ color: preset.topColor, roughness: 0.62 });
  const bottomMat = new THREE.MeshStandardMaterial({ color: preset.bottomColor, roughness: 0.68 });
  const accentMat = new THREE.MeshStandardMaterial({ color: preset.accentColor, roughness: 0.35, metalness: 0.25 });
  const skinMat = new THREE.MeshStandardMaterial({ color: preset.skinColor, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: preset.hairColor, roughness: 0.78 });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: preset.uniformed ? 0x090d16 : 0xe2e8f0,
    roughness: 0.45,
  });

  const hipSpread = isFemale ? 0.14 : 0.17;
  const legRadius = isFemale ? 0.088 : 0.105;

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-hipSpread, 0.9, 0);
  const leftLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(legRadius, 0.6, 6, 10),
    preset.skirt ? skinMat : bottomMat
  );
  leftLeg.position.y = -0.36;
  leftLeg.castShadow = true;
  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.32), shoeMat);
  leftShoe.position.set(0, -0.82, 0.05);
  leftLegPivot.add(leftLeg, leftShoe);
  root.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(hipSpread, 0.9, 0);
  const rightLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(legRadius, 0.6, 6, 10),
    preset.skirt ? skinMat : bottomMat
  );
  rightLeg.position.y = -0.36;
  rightLeg.castShadow = true;
  const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.32), shoeMat);
  rightShoe.position.set(0, -0.82, 0.05);
  rightLegPivot.add(rightLeg, rightShoe);
  root.add(rightLegPivot);

  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.9, 0);
  root.add(upperBody);

  // Skirt silhouette for female NPCs wearing skirt
  if (isFemale && preset.skirt) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.31, 0.42, 14), bottomMat);
    skirt.position.y = -0.08;
    skirt.castShadow = true;
    upperBody.add(skirt);
  }

  const torsoW = isFemale ? 0.48 : 0.6;
  const torsoD = isFemale ? 0.28 : 0.33;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoW, 0.72, torsoD), topMat);
  torso.position.y = 0.38;
  torso.castShadow = true;
  upperBody.add(torso);

  // Uniform details: collar + ID lanyard or security badge
  if (preset.uniformed) {
    const collar = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.28, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
    );
    collar.position.set(0, 0.58, torsoD * 0.5 + 0.01);
    const lanyard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.04), accentMat);
    lanyard.position.set(0.1, 0.38, torsoD * 0.5 + 0.02);
    upperBody.add(collar, lanyard);
  }

  // Head + Hair variations
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.86, 0);
  upperBody.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 10), skinMat);
  neck.position.y = -0.02;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), skinMat);
  head.position.y = 0.19;
  head.castShadow = true;
  headGroup.add(neck, head);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
  leftEye.position.set(-0.07, 0.2, 0.19);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.07;
  headGroup.add(leftEye, rightEye);

  // Hair / Cap styles
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.224, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    preset.hairStyle === 'cap' ? topMat : hairMat
  );
  hairCap.position.set(0, 0.21, -0.02);
  headGroup.add(hairCap);

  if (preset.hairStyle === 'long') {
    const backSweep = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.18), hairMat);
    backSweep.position.set(0, 0.04, -0.14);
    headGroup.add(backSweep);
  } else if (preset.hairStyle === 'bob') {
    const bobSweep = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.22), hairMat);
    bobSweep.position.set(0, 0.1, -0.1);
    headGroup.add(bobSweep);
  } else if (preset.hairStyle === 'ponytail') {
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), hairMat);
    knot.position.set(0, 0.25, -0.22);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 8), hairMat);
    tail.position.set(0, 0.08, -0.25);
    tail.rotation.x = 0.22;
    headGroup.add(knot, tail);
  } else if (preset.hairStyle === 'cap') {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.18), bottomMat);
    visor.position.set(0, 0.26, 0.2);
    headGroup.add(visor);
  }

  // Arms
  const armX = torsoW * 0.5 + 0.09;
  const armRadius = isFemale ? 0.072 : 0.086;

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-armX, 0.68, 0);
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(armRadius, 0.48, 6, 10), topMat);
  leftArm.position.y = -0.26;
  leftArm.castShadow = true;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), skinMat);
  leftHand.position.y = -0.58;
  leftArmPivot.add(leftArm, leftHand);
  upperBody.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(armX, 0.68, 0);
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(armRadius, 0.48, 6, 10), topMat);
  rightArm.position.y = -0.26;
  rightArm.castShadow = true;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), skinMat);
  rightHand.position.y = -0.58;
  rightArmPivot.add(rightArm, rightHand);
  upperBody.add(rightArmPivot);

  // Bags & Props
  if (preset.prop === 'tote') {
    const tote = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.3), accentMat);
    tote.position.set(0, -0.72, 0.04);
    rightArmPivot.add(tote);
  } else if (preset.prop === 'briefcase') {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.36), bottomMat);
    bag.position.set(0, -0.7, 0.02);
    rightArmPivot.add(bag);
  } else if (preset.prop === 'backpack') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.18), bottomMat);
    pack.position.set(0, 0.4, -torsoD * 0.5 - 0.1);
    upperBody.add(pack);
  }

  return { root, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot };
}

function buildCityStreetLamp(
  poleMat: THREE.Material,
  lampGlowMat: THREE.Material,
  facingRoadDir: 1 | -1
): THREE.Group {
  const lamp = new THREE.Group();
  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.65, 10), poleMat);
  basePlinth.position.y = 0.325;

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 5.4, 10), poleMat);
  pole.position.y = 2.9;

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 1.6), poleMat);
  arm.position.set(0, 5.55, facingRoadDir * 0.72);
  arm.rotation.x = facingRoadDir * -0.14;

  const headHousing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.65), poleMat);
  headHousing.position.set(0, 5.64, facingRoadDir * 1.45);

  const ledLens = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.52), lampGlowMat);
  ledLens.position.set(0, 5.56, facingRoadDir * 1.45);

  lamp.add(basePlinth, pole, arm, headHousing, ledLens);
  return lamp;
}

function addHedgeRow(
  env: THREE.Group,
  xStart: number,
  xEnd: number,
  zPos: number,
  hedgeBaseMat: THREE.Material,
  foliageMats: THREE.Material[],
  curbMat: THREE.Material,
  alongZ = false,
  fixedCoord = 0
) {
  const len = Math.abs(xEnd - xStart);
  const center = (xStart + xEnd) / 2;
  const grp = new THREE.Group();

  // Concrete planter curb
  const curb = new THREE.Mesh(
    alongZ ? new THREE.BoxGeometry(0.75, 0.22, len) : new THREE.BoxGeometry(len, 0.22, 0.75),
    curbMat
  );
  curb.position.set(alongZ ? fixedCoord : center, 0.16 + 0.11, alongZ ? center : zPos);
  curb.receiveShadow = true;
  grp.add(curb);

  // Dense trimmed boxwood hedge core
  const hedgeCore = new THREE.Mesh(
    alongZ ? new THREE.BoxGeometry(0.58, 0.56, len - 0.15) : new THREE.BoxGeometry(len - 0.15, 0.56, 0.58),
    hedgeBaseMat
  );
  hedgeCore.position.set(alongZ ? fixedCoord : center, 0.16 + 0.46, alongZ ? center : zPos);
  hedgeCore.castShadow = true;
  grp.add(hedgeCore);

  // Organic layered leafy shrub clusters on top & sides
  const steps = Math.max(2, Math.floor(len / 0.85));
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0.5 : i / steps;
    const pos = Math.min(xStart, xEnd) + 0.35 + t * Math.max(0.2, len - 0.7);
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.36 + (i % 3) * 0.05, 0),
      foliageMats[i % foliageMats.length]
    );
    bush.position.set(
      alongZ ? fixedCoord + ((i % 2) - 0.5) * 0.08 : pos,
      0.72 + (i % 2) * 0.08,
      alongZ ? pos : zPos + ((i % 2) - 0.5) * 0.08
    );
    bush.rotation.set(i * 0.6, i * 1.1, 0);
    bush.castShadow = true;
    grp.add(bush);
  }

  env.add(grp);
}

function addWroughtIronFenceRun(
  env: THREE.Group,
  x1: number,
  x2: number,
  zPos: number,
  pillarMat: THREE.Material,
  ironMat: THREE.Material,
  alongZ = false,
  fixedCoord = 0
) {
  const start = Math.min(x1, x2);
  const end = Math.max(x1, x2);
  const span = end - start;
  const grp = new THREE.Group();

  // Horizontal top & bottom steel rails
  const mid = (start + end) / 2;
  for (const ry of [0.42, 1.18]) {
    const rail = new THREE.Mesh(
      alongZ ? new THREE.BoxGeometry(0.06, 0.06, span) : new THREE.BoxGeometry(span, 0.06, 0.06),
      ironMat
    );
    rail.position.set(alongZ ? fixedCoord : mid, 0.16 + ry, alongZ ? mid : zPos);
    grp.add(rail);
  }

  // Stone pillars at intervals
  const pillarCount = Math.max(2, Math.round(span / 2.6) + 1);
  for (let i = 0; i < pillarCount; i++) {
    const pPos = start + (i / (pillarCount - 1)) * span;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.38, 0.36), pillarMat);
    pillar.position.set(alongZ ? fixedCoord : pPos, 0.16 + 0.69, alongZ ? pPos : zPos);
    pillar.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.44), ironMat);
    cap.position.set(alongZ ? fixedCoord : pPos, 0.16 + 1.42, alongZ ? pPos : zPos);
    grp.add(pillar, cap);
  }

  // Vertical iron pickets
  const picketCount = Math.floor(span / 0.34);
  for (let i = 1; i < picketCount; i++) {
    const pkPos = start + i * 0.34;
    const picket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.92, 0.04), ironMat);
    picket.position.set(alongZ ? fixedCoord : pkPos, 0.16 + 0.78, alongZ ? pkPos : zPos);
    grp.add(picket);
  }

  env.add(grp);
}

function addCityCurbGuardRail(
  env: THREE.Group,
  x1: number,
  x2: number,
  zPos: number,
  railMat: THREE.Material
) {
  const len = Math.abs(x2 - x1);
  const mid = (x1 + x2) / 2;
  const grp = new THREE.Group();

  for (const ry of [0.42, 0.78]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), railMat);
    bar.position.set(mid, 0.16 + ry, zPos);
    grp.add(bar);
  }

  const posts = Math.max(2, Math.floor(len / 2.2) + 1);
  for (let i = 0; i < posts; i++) {
    const px = Math.min(x1, x2) + (i / (posts - 1)) * len;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.85, 8), railMat);
    post.position.set(px, 0.16 + 0.425, zPos);
    grp.add(post);
  }

  env.add(grp);
}

export function buildDenseCityEnvironment(
  maxAniso: number,
  period: WibPeriod
): { env: THREE.Group; traffic: DenseCityTraffic } {
  const isNight = period === 'night';
  const env = new THREE.Group();

  // Base urban textured ground (replaces flat solid floor)
  const groundTex = createCityGroundTexture(isNight, maxAniso);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(145, 145),
    new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.88,
      metalness: 0.06,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  env.add(ground);

  // Company Courtyard Floor (textured granite paving stones)
  const courtyardTex = createCourtyardPaverTexture(isNight, maxAniso);
  const hqCourtyard = new THREE.Mesh(
    new THREE.BoxGeometry(11.8, 0.14, 13.2),
    new THREE.MeshStandardMaterial({
      map: courtyardTex,
      roughness: 0.58,
      metalness: 0.14,
    })
  );
  hqCourtyard.position.set(-0.2, 0.07, 1.0);
  hqCourtyard.receiveShadow = true;
  env.add(hqCourtyard);

  // Decorative Stone Medallion beneath Hero CEO
  const walkwayPad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.6, 0.16, 32),
    new THREE.MeshStandardMaterial({ color: isNight ? 0x1e293b : 0x334155, roughness: 0.45, metalness: 0.28 })
  );
  walkwayPad.position.set(0, 0.08, 4.8);
  walkwayPad.receiveShadow = true;
  const padTrim = new THREE.Mesh(
    new THREE.TorusGeometry(3.45, 0.07, 8, 36),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.82, roughness: 0.25 })
  );
  padTrim.rotation.x = Math.PI / 2;
  padTrim.position.set(0, 0.165, 4.8);
  env.add(walkwayPad, padTrim);

  // Company Parking Lot (Right flank x = 5.7 .. 15.7, z = -4.5 .. 7.6)
  const parkingTex = createParkingLotTexture(maxAniso);
  const parkingLot = new THREE.Mesh(
    new THREE.BoxGeometry(10.0, 0.13, 12.1),
    new THREE.MeshStandardMaterial({
      map: parkingTex,
      roughness: 0.82,
      metalness: 0.08,
    })
  );
  parkingLot.position.set(10.7, 0.065, 1.55);
  parkingLot.receiveShadow = true;
  env.add(parkingLot);

  // Concrete Wheel Stops + 4 Parked Cars in Stalls
  const curbMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x334155 : 0x64748b, roughness: 0.78 });
  const parkedSpecs: Array<{ kind: VehicleKind; color: number; x: number }> = [
    { kind: 'alphard', color: 0xf8fafc, x: 7.0 },
    { kind: 'bmw', color: 0x1d4ed8, x: 9.45 },
    { kind: 'fortuner', color: 0x475569, x: 11.9 },
    { kind: 'ferrari', color: 0xdc2626, x: 14.35 },
  ];
  for (const pCar of parkedSpecs) {
    const wheelStop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.22), curbMat);
    wheelStop.position.set(pCar.x, 0.2, -1.65);
    env.add(wheelStop);

    const built = buildDetailedVehicle(pCar.kind, pCar.color, isNight, true);
    built.group.position.set(pCar.x, 0.13, 0.85);
    built.group.rotation.y = -Math.PI / 2; // Face +Z toward driveway
    env.add(built.group);
  }

  // Security Booth (Pos Satpam) & Automated Striped Boom Barrier at Parking Gate (x = 5.8..10.4)
  const boothMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.4 });
  const boothGlass = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, opacity: 0.45, transparent: true, roughness: 0.1 });
  const guardBooth = new THREE.Group();
  guardBooth.position.set(5.9, 0.14, 6.2);
  const boothBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), boothMat);
  boothBase.position.y = 0.55;
  const boothWindow = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.9, 1.02), boothGlass);
  boothWindow.position.y = 1.55;
  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.14, 1.35), boothMat);
  boothRoof.position.y = 2.08;
  guardBooth.add(boothBase, boothWindow, boothRoof);
  env.add(guardBooth);

  // Parking boom barrier arm (slightly raised / open for VIP access)
  const gateHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.95, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 })
  );
  gateHousing.position.set(6.75, 0.62, 7.35);
  const boomArm = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.08, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  );
  boomArm.position.set(8.35, 1.02, 7.35);
  env.add(gateHousing, boomArm);

  // Company Perimeter Wrought-Iron Fence & Entrance Gate Lanterns (z = 7.55)
  const fencePillarMat = new THREE.MeshStandardMaterial({ color: isNight ? 0x263144 : 0x475569, roughness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.28 });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: isNight ? 2.0 : 0.7,
  });

  // Left compound fence & right courtyard fence (leaving grand pedestrian entrance x = -2.2..2.2 and driveway x = 6.6..10.4)
  addWroughtIronFenceRun(env, -5.8, -2.2, 7.55, fencePillarMat, ironMat);
  addWroughtIronFenceRun(env, 2.2, 5.8, 7.55, fencePillarMat, ironMat);
  addWroughtIronFenceRun(env, 10.6, 15.6, 7.55, fencePillarMat, ironMat);
  addWroughtIronFenceRun(env, -4.4, 7.55, 15.6, fencePillarMat, ironMat, true, 15.6);

  // Glowing gate column lanterns flanking pedestrian entrance
  for (const gx of [-2.2, 2.2]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.24), lanternGlowMat);
    lamp.position.set(gx, 1.72, 7.55);
    env.add(lamp);
  }

  // Hedges & Bushes (Semak-semak Pagar Perusahaan & Semak Pagar Kota)
  const hedgeBaseMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.88 });
  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }),
  ];

  // HQ perimeter hedges behind/along fence
  addHedgeRow(env, -5.6, -2.45, 7.1, hedgeBaseMat, foliageMats, curbMat);
  addHedgeRow(env, 2.45, 5.4, 7.1, hedgeBaseMat, foliageMats, curbMat);
  addHedgeRow(env, 10.85, 15.3, 7.1, hedgeBaseMat, foliageMats, curbMat);
  addHedgeRow(env, -4.0, 6.8, 15.1, hedgeBaseMat, foliageMats, curbMat, true, 15.15);

  // Sidewalks flanking the 4-lane boulevard (North sidewalk z = 9.2, South sidewalk z = 22.8)
  const swTex = createSidewalkTexture(maxAniso);
  const swMat = new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.78 });
  const northSidewalk = new THREE.Mesh(new THREE.BoxGeometry(130, 0.16, 3.0), swMat);
  northSidewalk.position.set(0, 0.08, 9.2);
  northSidewalk.receiveShadow = true;

  const southSidewalk = new THREE.Mesh(new THREE.BoxGeometry(130, 0.16, 3.0), swMat);
  southSidewalk.position.set(0, 0.08, 22.8);
  southSidewalk.receiveShadow = true;
  env.add(northSidewalk, southSidewalk);

  // Parking Lot Driveway Apron bridging North Sidewalk into Boulevard (x = 6.7..10.5, z = 7.7..10.7)
  const drivewayApron = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.17, 3.1),
    new THREE.MeshStandardMaterial({ color: 0x181e28, roughness: 0.85 })
  );
  drivewayApron.position.set(8.6, 0.085, 9.2);
  env.add(drivewayApron);

  // City Curb Guardrails & City Hedge Strips (Pagar & Semak Pagar Kota) along North & South Sidewalks
  const cityRailMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.82, roughness: 0.25 });
  // North curb (skipping crosswalk -9.2..-5.8 and parking driveway 6.4..10.8)
  addCityCurbGuardRail(env, -42, -9.4, 10.52, cityRailMat);
  addCityCurbGuardRail(env, -5.6, 6.2, 10.52, cityRailMat);
  addCityCurbGuardRail(env, 11.0, 42, 10.52, cityRailMat);
  addHedgeRow(env, -36, -18.5, 10.22, hedgeBaseMat, foliageMats, curbMat);
  addHedgeRow(env, -5.2, 5.6, 10.22, hedgeBaseMat, foliageMats, curbMat);
  addHedgeRow(env, 11.4, 34, 10.22, hedgeBaseMat, foliageMats, curbMat);

  // South curb (skipping crosswalk -9.2..-5.8)
  addCityCurbGuardRail(env, -42, -9.4, 21.48, cityRailMat);
  addCityCurbGuardRail(env, -5.6, 42, 21.48, cityRailMat);
  addHedgeRow(env, -34, -10.2, 21.82, hedgeBaseMat, foliageMats, curbMat);
  addHedgeRow(env, -5.0, 34, 21.82, hedgeBaseMat, foliageMats, curbMat);

  // 4-Lane Asphalt Boulevard (z = 10.7..21.3, center z = 16.0)
  const roadTex = createAsphaltRoadTexture(maxAniso);
  const roadMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 10.8),
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.85, metalness: 0.06 })
  );
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.set(0, 0.03, 16.0);
  roadMesh.receiveShadow = true;
  env.add(roadMesh);

  // Zebra crosswalk at x = -7.5
  const zebraMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  for (let zz = 11.4; zz <= 20.6; zz += 1.15) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 0.5), zebraMat);
    stripe.position.set(-7.5, 0.04, zz);
    env.add(stripe);
  }

  // City Bus Stop Shelter (Halte Bus) on Left North Sidewalk (x = -15.5)
  const shelterMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.3 });
  const shelterGlass = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    opacity: 0.35,
    transparent: true,
    roughness: 0.1,
  });
  const shelter = new THREE.Group();
  shelter.position.set(-15.5, 0.16, 8.45);
  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 1.4), shelterMat);
  sRoof.position.y = 2.3;
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.2, 0.08), shelterGlass);
  sBack.position.set(0, 1.15, -0.62);
  const sBench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 0.42), shelterMat);
  sBench.position.set(0, 0.24, -0.3);
  shelter.add(sRoof, sBack, sBench);
  env.add(shelter);

  // Dense City Skyline — Packed Adjoining Buildings
  const texBlue = createWindowGridTexture('#38bdf8', '#fde68a', isNight, maxAniso);
  const texAmber = createWindowGridTexture('#60a5fa', '#fbbf24', isNight, maxAniso);
  const texTeal = createWindowGridTexture('#2dd4bf', '#f8fafc', isNight, maxAniso);

  const glassMats = [
    new THREE.MeshStandardMaterial({
      map: texBlue,
      emissive: isNight ? 0x1e3a8a : 0x000000,
      emissiveMap: texBlue,
      emissiveIntensity: isNight ? 0.55 : 0,
      roughness: 0.22,
      metalness: 0.55,
    }),
    new THREE.MeshStandardMaterial({
      map: texAmber,
      emissive: isNight ? 0x78350f : 0x000000,
      emissiveMap: texAmber,
      emissiveIntensity: isNight ? 0.48 : 0,
      roughness: 0.25,
      metalness: 0.48,
    }),
    new THREE.MeshStandardMaterial({
      map: texTeal,
      emissive: isNight ? 0x0f766e : 0x000000,
      emissiveMap: texTeal,
      emissiveIntensity: isNight ? 0.45 : 0,
      roughness: 0.25,
      metalness: 0.5,
    }),
  ];
  const concreteMat = new THREE.MeshStandardMaterial({
    color: isNight ? 0x172033 : 0x334155,
    roughness: 0.72,
    metalness: 0.15,
  });
  const crownGlowColors = [0x38bdf8, 0xf59e0b, 0x10b981, 0xf43f5e];

  const addDenseBuilding = (x: number, z: number, w: number, h: number, d: number, idx: number) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(x, 0, z);

    const podiumH = 2.6 + (idx % 3) * 0.6;
    const podium = new THREE.Mesh(new THREE.BoxGeometry(w, podiumH, d), concreteMat);
    podium.position.y = podiumH / 2;
    podium.receiveShadow = true;
    bGrp.add(podium);

    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.92, h - podiumH, d * 0.9),
      glassMats[idx % glassMats.length]
    );
    shaft.position.y = podiumH + (h - podiumH) / 2;
    shaft.castShadow = true;
    bGrp.add(shaft);

    if (idx % 2 === 0) {
      const upperH = 3.2 + (idx % 4) * 1.1;
      const upper = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.72, upperH, d * 0.72),
        glassMats[(idx + 1) % glassMats.length]
      );
      upper.position.y = h + upperH / 2;
      bGrp.add(upper);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.74, 0.26, d * 0.74),
        new THREE.MeshStandardMaterial({
          color: crownGlowColors[idx % crownGlowColors.length],
          emissive: crownGlowColors[idx % crownGlowColors.length],
          emissiveIntensity: isNight ? 1.4 : 0.4,
        })
      );
      trim.position.y = h + upperH + 0.1;
      bGrp.add(trim);
    } else {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 4.0, 6), concreteMat);
      mast.position.y = h + 2.0;
      bGrp.add(mast);
    }

    env.add(bGrp);
  };

  // Adjoining streetfront buildings packed shoulder-to-shoulder (right flank starts flush beside parking lot at x = 15.7)
  const denseBlocks: Array<[number, number, number, number, number]> = [
    // Left flank adjoining HQ courtyard
    [-10.2, -2.5, 8.2, 16.5, 7.4],
    [-18.5, -2.2, 8.2, 22.5, 7.6],
    [-26.8, -2.8, 8.2, 18.5, 7.4],
    [-35.2, -2.4, 8.4, 26.0, 7.8],
    [-43.8, -2.6, 8.4, 20.0, 7.6],
    // Right flank adjoining HQ Parking Lot (starts flush at x = 15.7)
    [19.9, -2.5, 8.4, 19.5, 7.4],
    [28.4, -2.2, 8.4, 25.0, 7.6],
    [36.9, -2.8, 8.4, 18.0, 7.4],
    [45.4, -2.4, 8.4, 27.0, 7.8],
    // Second row directly behind HQ & Parking Lot (tightly packed skyline)
    [-34.0, -13.5, 8.8, 28.0, 8.2],
    [-24.8, -13.2, 8.8, 33.0, 8.4],
    [-15.6, -13.8, 8.6, 25.0, 8.2],
    [-6.4, -14.2, 9.0, 36.0, 8.6],
    [3.2, -14.0, 9.2, 31.0, 8.6],
    [12.8, -13.6, 8.8, 38.0, 8.4],
    [22.2, -13.4, 9.0, 29.5, 8.4],
    [31.8, -13.8, 9.0, 34.0, 8.2],
    [41.0, -13.6, 8.8, 26.0, 8.0],
    // Deep horizon skyscrapers
    [-22.0, -25.0, 10.5, 42.0, 9.5],
    [-9.5, -26.0, 11.0, 46.0, 10.0],
    [4.0, -25.5, 10.5, 44.0, 9.8],
    [17.5, -25.0, 11.0, 40.0, 9.5],
    [30.5, -25.5, 10.0, 37.0, 9.0],
    // Across the boulevard row (south side behind camera)
    [-28.0, 36.5, 9.0, 22.0, 8.0],
    [-16.0, 36.5, 9.5, 28.0, 8.5],
    [-4.0, 37.0, 9.2, 24.0, 8.5],
    [8.0, 36.5, 9.5, 30.0, 8.5],
    [20.0, 36.5, 9.0, 25.0, 8.0],
  ];

  denseBlocks.forEach(([bx, bz, bw, bh, bd], idx) => {
    addDenseBuilding(bx, bz, bw, bh, bd, idx);
  });

  // City Streetlight Poles along both sidewalks
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.28 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: isNight ? 2.6 : 0.9,
  });

  const northLampXs = [-38, -26, -15, -5.8, 5.8, 16.5, 27, 38];
  for (const lx of northLampXs) {
    const northLamp = buildCityStreetLamp(poleMat, lampGlowMat, 1);
    northLamp.position.set(lx, 0.16, 8.35);
    env.add(northLamp);
  }
  const southLampXs = [-34, -22, -11, -1, 15, 26, 37];
  for (const lx of southLampXs) {
    const southLamp = buildCityStreetLamp(poleMat, lampGlowMat, -1);
    southLamp.position.set(lx, 0.16, 23.85);
    env.add(southLamp);
  }

  // Ornamental Shade Trees along Compound & Sidewalk
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.72 });
  const treeCoords: Array<[number, number]> = [
    [-5.0, 5.8],
    [4.8, 5.8],
    [-20.5, 7.25],
    [20.5, 7.25],
    [-30.0, 7.25],
    [30.0, 7.25],
  ];
  for (const [tx, tz] of treeCoords) {
    const tree = new THREE.Group();
    tree.position.set(tx, 0.16, tz);
    const planter = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 1.15), concreteMat);
    planter.position.y = 0.21;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 1.4, 8), trunkMat);
    trunk.position.y = 1.05;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), leafMat);
    crown.position.y = 2.2;
    crown.castShadow = true;
    tree.add(planter, trunk, crown);
    env.add(tree);
  }

  // Moving 4-Lane Boulevard Traffic: Alphard, Avanza, Fortuner, BMW, Audi, Ferrari, Bus Kota
  const vehicleSchedule: Array<{
    kind: VehicleKind;
    color: number;
    laneZ: number;
    dir: 1 | -1;
    x: number;
    speed: number;
  }> = [
    // Eastbound (+X, z = 17.4 & 19.9)
    { kind: 'alphard', color: 0xf8fafc, laneZ: 17.4, dir: 1, x: -34, speed: 6.2 },
    { kind: 'bmw', color: 0x1d4ed8, laneZ: 17.4, dir: 1, x: -12, speed: 7.4 },
    { kind: 'ferrari', color: 0xdc2626, laneZ: 17.4, dir: 1, x: 9, speed: 9.2 },
    { kind: 'fortuner', color: 0x1e293b, laneZ: 17.4, dir: 1, x: 30, speed: 6.8 },
    { kind: 'bus', color: 0x0284c7, laneZ: 19.9, dir: 1, x: -14, speed: 4.8 },
    { kind: 'avanza', color: 0x94a3b8, laneZ: 19.9, dir: 1, x: 4, speed: 5.8 },
    { kind: 'audi', color: 0x475569, laneZ: 19.9, dir: 1, x: 24, speed: 6.9 },
    // Westbound (-X, z = 12.1 & 14.5)
    { kind: 'audi', color: 0xe2e8f0, laneZ: 14.5, dir: -1, x: 34, speed: 7.2 },
    { kind: 'fortuner', color: 0xf1f5f9, laneZ: 14.5, dir: -1, x: 13, speed: 6.4 },
    { kind: 'ferrari', color: 0xfbbf24, laneZ: 14.5, dir: -1, x: -7, speed: 9.0 },
    { kind: 'bmw', color: 0x0f172a, laneZ: 14.5, dir: -1, x: -29, speed: 7.5 },
    { kind: 'bus', color: 0x2563eb, laneZ: 12.1, dir: -1, x: 17, speed: 4.9 },
    { kind: 'alphard', color: 0x111827, laneZ: 12.1, dir: -1, x: -1, speed: 6.0 },
    { kind: 'avanza', color: 0x334155, laneZ: 12.1, dir: -1, x: -22, speed: 5.9 },
  ];

  const vehicles: VehicleInstance[] = vehicleSchedule.map((spec) => {
    const built = buildDetailedVehicle(spec.kind, spec.color, isNight, false);
    built.group.position.set(spec.x, 0.03, spec.laneZ);
    if (spec.dir === -1) built.group.rotation.y = Math.PI;
    env.add(built.group);
    return {
      group: built.group,
      wheels: built.wheels,
      kind: spec.kind,
      laneZ: spec.laneZ,
      direction: spec.dir,
      speed: spec.speed,
      length: built.length,
    };
  });

  // 10 Diverse Walking NPCs (Male & Female, Uniformed & Casual) along North & South Sidewalks
  const pedestrians: WalkingPedestrian[] = [];
  NPC_PRESETS.forEach((preset, i) => {
    const rig = buildCityNpcPedestrian(preset);
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    const baseZ = i < 7 ? 8.85 + (i % 2) * 0.75 : 22.3 + (i % 2) * 0.65;
    rig.root.scale.setScalar(0.88);
    rig.root.position.set(-22 + i * 5.2, 0.16, baseZ);
    rig.root.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    env.add(rig.root);
    pedestrians.push({
      root: rig.root,
      leftLeg: rig.leftLegPivot,
      rightLeg: rig.rightLegPivot,
      leftArm: rig.leftArmPivot,
      rightArm: rig.rightArmPivot,
      speed: 1.55 + (i % 3) * 0.35,
      direction: dir,
      baseZ,
    });
  });

  return { env, traffic: { vehicles, pedestrians } };
}
