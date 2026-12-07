import * as THREE from 'three';
import { CONTINENT_POLYGONS, WORLD_COUNTRIES, type CountryNode } from '../game/worldData';

export interface WorldTextures {
  mapTex: THREE.CanvasTexture;
  roughnessTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
}

export function createWorldTextures(maxAniso: number): WorldTextures {
  const width = 4096;
  const height = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const rWidth = 2048;
  const rHeight = 1024;
  const rCanvas = document.createElement('canvas');
  rCanvas.width = rWidth;
  rCanvas.height = rHeight;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = rWidth;
  bCanvas.height = rHeight;
  const bCtx = bCanvas.getContext('2d')!;

  const lonToX = (lon: number, w = width) => ((lon + 180) / 360) * w;
  const latToY = (lat: number, h = height) => ((90 - lat) / 180) * h;

  // Deep abyssal ocean base gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
  oceanGrad.addColorStop(0, '#06192e');
  oceanGrad.addColorStop(0.5, '#092440');
  oceanGrad.addColorStop(1, '#06162a');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // Roughness ocean (balanced sheen without harsh white glare blobs)
  rCtx.fillStyle = '#707070';
  rCtx.fillRect(0, 0, rWidth, rHeight);

  // Bump ocean (low sea floor)
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, rWidth, rHeight);

  // Subtle bathymetric graticule grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
  ctx.lineWidth = 1.5;
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = lonToX(lon);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = latToY(lat);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Equator subtle highlight
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, latToY(0));
  ctx.lineTo(width, latToY(0));
  ctx.stroke();

  const traceCrispPoly = (
    targetCtx: CanvasRenderingContext2D,
    pts: Array<[number, number]>,
    w: number,
    h: number
  ) => {
    if (pts.length < 3) return;
    targetCtx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const px = lonToX(pts[i][0], w);
      const py = latToY(pts[i][1], h);
      if (i === 0) targetCtx.moveTo(px, py);
      else targetCtx.lineTo(px, py);
    }
    targetCtx.closePath();
  };

  // Pass 1: Shallow continental shelf & coastal bathymetry rings around all islands/continents
  for (const poly of CONTINENT_POLYGONS) {
    ctx.save();
    traceCrispPoly(ctx, poly.pts, width, height);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(14, 116, 144, 0.34)';
    ctx.lineWidth = 18;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.restore();
  }

  // Pass 2: Draw landmasses with crisp coastlines, topographic highland shading, roughness & bump relief
  for (const poly of CONTINENT_POLYGONS) {
    ctx.save();
    traceCrispPoly(ctx, poly.pts, width, height);
    ctx.lineJoin = 'round';

    ctx.fillStyle = poly.color;
    ctx.fill();

    // Subtle interior topographic highland shading & contour striations
    ctx.save();
    ctx.clip();
    const xs = poly.pts.map(([lon]) => lonToX(lon, width));
    const ys = poly.pts.map(([, lat]) => latToY(lat, height));
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const cx = xs.reduce((a, b) => a + b, 0) / xs.length;
    const cy = ys.reduce((a, b) => a + b, 0) / ys.length;
    const rad = Math.max(36, Math.hypot(maxX - minX, maxY - minY) * 0.45);
    const reliefGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    reliefGrad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    reliefGrad.addColorStop(0.55, 'rgba(148, 163, 184, 0.05)');
    reliefGrad.addColorStop(1, 'rgba(0, 0, 0, 0.24)');
    ctx.fillStyle = reliefGrad;
    ctx.fillRect(minX - 10, minY - 10, maxX - minX + 20, maxY - minY + 20);

    // Inner shoreline contour ring for realistic coastal relief
    traceCrispPoly(ctx, poly.pts, width, height);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = poly.border;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.restore();

    traceCrispPoly(rCtx, poly.pts, rWidth, rHeight);
    rCtx.fillStyle = '#d6d6d6';
    rCtx.fill();

    // 3D Elevation Bump Map: bright interior plateaus & coastal drop-off
    bCtx.save();
    traceCrispPoly(bCtx, poly.pts, rWidth, rHeight);
    bCtx.lineJoin = 'round';
    bCtx.fillStyle = '#a4a4a4';
    bCtx.fill();
    bCtx.strokeStyle = '#606060';
    bCtx.lineWidth = 4;
    bCtx.stroke();
    bCtx.clip();
    const bxs = poly.pts.map(([lon]) => lonToX(lon, rWidth));
    const bys = poly.pts.map(([, lat]) => latToY(lat, rHeight));
    const bcx = bxs.reduce((a, b) => a + b, 0) / bxs.length;
    const bcy = bys.reduce((a, b) => a + b, 0) / bys.length;
    const brad = Math.max(18, Math.hypot(Math.max(...bxs) - Math.min(...bxs), Math.max(...bys) - Math.min(...bys)) * 0.42);
    const bGrad = bCtx.createRadialGradient(bcx, bcy, 2, bcx, bcy, brad);
    bGrad.addColorStop(0, '#f5f5f5');
    bGrad.addColorStop(0.55, '#b8b8b8');
    bGrad.addColorStop(1, '#787878');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(bcx - brad, bcy - brad, brad * 2, brad * 2);
    bCtx.restore();
  }

  // Major economic cities & trade hubs (clean luminous dots without crowded text)
  const extraCities: Array<[number, number, string]> = [
    [-74.0, 40.7, '#38bdf8'],
    [-118.2, 34.0, '#38bdf8'],
    [-87.6, 41.8, '#38bdf8'],
    [-99.1, 19.4, '#34d399'],
    [-58.4, -34.6, '#34d399'],
    [2.35, 48.85, '#60a5fa'],
    [4.47, 51.92, '#60a5fa'],
    [12.5, 41.9, '#60a5fa'],
    [37.6, 55.7, '#f59e0b'],
    [31.2, 30.0, '#fbbf24'],
    [3.4, 6.5, '#fbbf24'],
    [55.3, 25.2, '#fbbf24'],
    [126.9, 37.5, '#fb7185'],
    [114.2, 22.3, '#f59e0b'],
    [112.7, -7.2, '#ef4444'],
    [119.4, -5.1, '#ef4444'],
    [100.5, 13.7, '#22d3ee'],
    [121.0, 14.6, '#22d3ee'],
  ];

  for (const [lon, lat, col] of extraCities) {
    const x = lonToX(lon);
    const y = latToY(lat);
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 16);
    glow.addColorStop(0, col);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Country currency badges positioned by quadrant labelDir so neighboring countries never stack
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  for (const c of WORLD_COUNTRIES) {
    const x = lonToX(c.lon);
    const y = latToY(c.lat);
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 22);
    glow.addColorStop(0, c.baseColor);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();

    const dir = c.labelDir ?? 'NE';
    const label = `${c.code}·${c.currency}`;
    const textW = ctx.measureText(label).width;
    const padX = 8;
    const boxW = textW + padX * 2;
    const boxH = 26;

    let dx = 14;
    let dy = -16;
    let boxX = x + dx;
    let boxY = y + dy - boxH / 2;

    if (dir === 'NW') {
      dx = -14;
      dy = -16;
      boxX = x + dx - boxW;
      boxY = y + dy - boxH / 2;
    } else if (dir === 'SW') {
      dx = -14;
      dy = 18;
      boxX = x + dx - boxW;
      boxY = y + dy - boxH / 2;
    } else if (dir === 'SE') {
      dx = 14;
      dy = 18;
      boxX = x + dx;
      boxY = y + dy - boxH / 2;
    } else if (dir === 'N') {
      dx = 0;
      dy = -26;
      boxX = x - boxW / 2;
      boxY = y + dy - boxH / 2;
    } else if (dir === 'S') {
      dx = 0;
      dy = 26;
      boxX = x - boxW / 2;
      boxY = y + dy - boxH / 2;
    }

    // Thin leader line connecting country beacon dot to its quadrant pill
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();

    // Compact dark rounded badge behind text for clear readability at any zoom
    ctx.fillStyle = 'rgba(4, 10, 22, 0.86)';
    ctx.strokeStyle = c.baseColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.fillText(label, boxX + padX, boxY + boxH / 2 + 1);
  }

  const aniso = Math.min(8, maxAniso);
  const mapTex = new THREE.CanvasTexture(canvas);
  mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = aniso;

  const roughnessTex = new THREE.CanvasTexture(rCanvas);
  roughnessTex.colorSpace = THREE.NoColorSpace;
  roughnessTex.anisotropy = aniso;

  const bumpTex = new THREE.CanvasTexture(bCanvas);
  bumpTex.colorSpace = THREE.NoColorSpace;
  bumpTex.anisotropy = aniso;

  return { mapTex, roughnessTex, bumpTex };
}

export interface SharedWorldMaterials {
  hullDark: THREE.MeshStandardMaterial;
  hullRedLine: THREE.MeshStandardMaterial;
  hullNavy: THREE.MeshStandardMaterial;
  whiteMetal: THREE.MeshStandardMaterial;
  silverMetal: THREE.MeshStandardMaterial;
  glassDark: THREE.MeshStandardMaterial;
  canopyTint: THREE.MeshStandardMaterial;
  exportAccent: THREE.MeshStandardMaterial;
  importAccent: THREE.MeshStandardMaterial;
  copperAccent: THREE.MeshStandardMaterial;
  goldMetal: THREE.MeshStandardMaterial;
  dangerRed: THREE.MeshStandardMaterial;
  asphaltMat: THREE.MeshStandardMaterial;
  concreteMat: THREE.MeshStandardMaterial;
  oliveMilitaryMat: THREE.MeshStandardMaterial;
  navGreen: THREE.MeshBasicMaterial;
  navRed: THREE.MeshBasicMaterial;
  afterburner: THREE.MeshBasicMaterial;
  wakeMat: THREE.MeshBasicMaterial;
  contrailMat: THREE.MeshBasicMaterial;
}

export function createSharedWorldMaterials(): SharedWorldMaterials {
  return {
    hullDark: new THREE.MeshStandardMaterial({ color: 0x162032, roughness: 0.72, metalness: 0.35 }),
    hullRedLine: new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65, metalness: 0.25 }),
    hullNavy: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.58, metalness: 0.55 }),
    whiteMetal: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.35 }),
    silverMetal: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.72 }),
    glassDark: new THREE.MeshStandardMaterial({ color: 0x09111f, roughness: 0.12, metalness: 0.9 }),
    canopyTint: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x92400e,
      emissiveIntensity: 0.28,
      roughness: 0.12,
      metalness: 0.85,
    }),
    exportAccent: new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.3,
      roughness: 0.42,
      metalness: 0.28,
    }),
    importAccent: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.3,
      roughness: 0.4,
      metalness: 0.3,
    }),
    copperAccent: new THREE.MeshStandardMaterial({
      color: 0xea580c,
      emissive: 0x9a3412,
      emissiveIntensity: 0.22,
      roughness: 0.35,
      metalness: 0.65,
    }),
    goldMetal: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.82,
    }),
    dangerRed: new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.5,
    }),
    asphaltMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9, metalness: 0.08 }),
    concreteMat: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82, metalness: 0.12 }),
    oliveMilitaryMat: new THREE.MeshStandardMaterial({ color: 0x3f4d36, roughness: 0.78, metalness: 0.25 }),
    navGreen: new THREE.MeshBasicMaterial({ color: 0x34d399 }),
    navRed: new THREE.MeshBasicMaterial({ color: 0xfb7185 }),
    afterburner: new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
    wakeMat: new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    contrailMat: new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  };
}

// Forward direction for all vehicles is +Z
export function createCargoShipGroup(
  variant: 'EXPORT' | 'IMPORT' | 'TANKER',
  mats: SharedWorldMaterials
): THREE.Group {
  const g = new THREE.Group();

  // 1. Lower anti-fouling red waterline hull
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(0, 0.46);
  lowerShape.lineTo(0.085, 0.28);
  lowerShape.lineTo(0.115, 0.08);
  lowerShape.lineTo(0.11, -0.36);
  lowerShape.lineTo(0.06, -0.4);
  lowerShape.lineTo(-0.06, -0.4);
  lowerShape.lineTo(-0.11, -0.36);
  lowerShape.lineTo(-0.115, 0.08);
  lowerShape.lineTo(-0.085, 0.28);
  lowerShape.closePath();

  const lowerGeo = new THREE.ExtrudeGeometry(lowerShape, { depth: 0.045, bevelEnabled: false });
  lowerGeo.rotateX(Math.PI / 2);
  const lowerHull = new THREE.Mesh(lowerGeo, mats.hullRedLine);
  lowerHull.position.y = 0.045;
  g.add(lowerHull);

  // 2. Upper freeboard hull
  const upperGeo = new THREE.ExtrudeGeometry(lowerShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelSize: 0.01,
    bevelThickness: 0.01,
    bevelSegments: 1,
  });
  upperGeo.rotateX(Math.PI / 2);
  const upperHull = new THREE.Mesh(upperGeo, mats.hullDark);
  upperHull.position.y = 0.12;
  g.add(upperHull);

  // 3. Raised forecastle bow deck & bulwark
  const bowDeck = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.11), mats.hullNavy);
  bowDeck.position.set(0, 0.135, 0.27);
  g.add(bowDeck);

  // 4. Multi-tier stern superstructure bridge with dark bridge windows + radar mast
  const bridgeBase = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.11), mats.whiteMetal);
  bridgeBase.position.set(0, 0.17, -0.27);
  g.add(bridgeBase);

  const bridgeWing = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.035, 0.07), mats.whiteMetal);
  bridgeWing.position.set(0, 0.22, -0.26);
  g.add(bridgeWing);

  const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.075), mats.glassDark);
  bridgeGlass.position.set(0, 0.222, -0.256);
  g.add(bridgeGlass);

  const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.1, 6), mats.silverMetal);
  radarMast.position.set(0, 0.28, -0.26);
  g.add(radarMast);

  const funnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.03, 0.095, 8),
    variant === 'TANKER' ? mats.goldMetal : mats.dangerRed
  );
  funnel.position.set(0, 0.21, -0.35);
  g.add(funnel);

  // 5. Cargo Payload: Tanker cylindrical crude oil tanks OR multi-bay ISO container ship + cranes
  if (variant === 'TANKER') {
    for (const tz of [-0.08, 0.06, 0.2]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.17, 10), mats.copperAccent);
      tank.rotation.z = Math.PI / 2;
      tank.position.set(0, 0.14, tz);
      g.add(tank);
    }
    const pipeline = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.42), mats.silverMetal);
    pipeline.position.set(0, 0.17, 0.04);
    g.add(pipeline);
  } else {
    const bayCols =
      variant === 'EXPORT'
        ? [mats.exportAccent, mats.goldMetal, mats.importAccent, mats.exportAccent]
        : [mats.importAccent, mats.whiteMetal, mats.copperAccent, mats.importAccent];
    const zPositions = [0.16, 0.04, -0.08];
    zPositions.forEach((bz, bi) => {
      for (const bx of [-0.046, 0.046]) {
        const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.042, 0.095), bayCols[(bi + (bx > 0 ? 1 : 0)) % bayCols.length]);
        c1.position.set(bx, 0.145, bz);
        g.add(c1);
        if ((bi + (bx > 0 ? 1 : 0)) % 2 === 0) {
          const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.038, 0.09), bayCols[(bi + 2) % bayCols.length]);
          c2.position.set(bx, 0.185, bz);
          g.add(c2);
        }
      }
    });
    // Cargo crane on deck
    const cranePost = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.11, 6), mats.goldMetal);
    cranePost.position.set(0, 0.17, -0.17);
    g.add(cranePost);
    const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.16), mats.goldMetal);
    craneBoom.position.set(0, 0.225, -0.11);
    craneBoom.rotation.x = -0.25;
    g.add(craneBoom);
  }

  // 6. V-shaped Sea Wake
  for (const sx of [-0.055, 0.055]) {
    const wakeArm = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.44), mats.wakeMat);
    wakeArm.rotation.x = -Math.PI / 2;
    wakeArm.rotation.z = sx > 0 ? -0.18 : 0.18;
    wakeArm.position.set(sx * 1.4, 0.018, -0.6);
    g.add(wakeArm);
  }

  return g;
}

export function createCommercialPlaneGroup(mats: SharedWorldMaterials): THREE.Group {
  const g = new THREE.Group();

  // 1. Sleek Tubular Widebody Fuselage
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.042, 0.56, 12), mats.whiteMetal);
  body.rotation.x = Math.PI / 2;
  g.add(body);

  // Belly accent stripe
  const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.043, 0.46, 10), mats.importAccent);
  belly.rotation.x = Math.PI / 2;
  belly.scale.set(1, 1, 0.42);
  belly.position.y = -0.012;
  g.add(belly);

  // 2. Tapered Nose Radome & Dark Cockpit Windshield
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.16, 12), mats.whiteMetal);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.36;
  g.add(nose);

  const cockpitGlass = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.022, 0.055), mats.glassDark);
  cockpitGlass.position.set(0, 0.025, 0.295);
  cockpitGlass.rotation.x = 0.22;
  g.add(cockpitGlass);

  // Tailcone taper
  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.16, 10), mats.whiteMetal);
  tailCone.rotation.x = -Math.PI / 2;
  tailCone.position.z = -0.36;
  g.add(tailCone);

  // 3. Real Swept Wings with Winglets (ExtrudeGeometry)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.11);
  wingShape.lineTo(0.38, -0.08);
  wingShape.lineTo(0.38, -0.14);
  wingShape.lineTo(0, -0.04);
  wingShape.lineTo(-0.38, -0.14);
  wingShape.lineTo(-0.38, -0.08);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.014, bevelEnabled: false });
  wingGeo.rotateX(Math.PI / 2);
  const wings = new THREE.Mesh(wingGeo, mats.silverMetal);
  wings.position.set(0, -0.008, 0.02);
  g.add(wings);

  // Upturned Winglets + Nav Lights
  for (const sx of [-1, 1]) {
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.055, 0.045), mats.importAccent);
    winglet.position.set(sx * 0.38, 0.018, -0.11);
    winglet.rotation.z = sx * -0.25;
    g.add(winglet);

    const navLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 6, 6),
      sx > 0 ? mats.navGreen : mats.navRed
    );
    navLight.position.set(sx * 0.385, -0.005, -0.09);
    g.add(navLight);
  }

  // 4. Twin Under-Wing High-Bypass Turbofan Engines + Pylons
  for (const sx of [-0.155, 0.155]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.032, 0.07), mats.silverMetal);
    pylon.position.set(sx, -0.025, 0.03);
    g.add(pylon);

    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.023, 0.11, 10), mats.hullNavy);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(sx, -0.04, 0.05);
    g.add(nacelle);

    const intakeRing = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.004, 6, 12), mats.silverMetal);
    intakeRing.position.set(sx, -0.04, 0.105);
    g.add(intakeRing);
  }

  // 5. Swept Vertical Tail Fin + Horizontal Stabilizers
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(-0.11, 0.15);
  finShape.lineTo(-0.17, 0.15);
  finShape.lineTo(-0.1, 0);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.014, bevelEnabled: false });
  finGeo.rotateY(Math.PI / 2);
  const tailV = new THREE.Mesh(finGeo, mats.importAccent);
  tailV.position.set(-0.007, 0.03, -0.23);
  g.add(tailV);

  const stabShape = new THREE.Shape();
  stabShape.moveTo(0, 0.04);
  stabShape.lineTo(0.14, -0.03);
  stabShape.lineTo(0.14, -0.065);
  stabShape.lineTo(0, -0.02);
  stabShape.lineTo(-0.14, -0.065);
  stabShape.lineTo(-0.14, -0.03);
  stabShape.closePath();
  const stabGeo = new THREE.ExtrudeGeometry(stabShape, { depth: 0.01, bevelEnabled: false });
  stabGeo.rotateX(Math.PI / 2);
  const tailH = new THREE.Mesh(stabGeo, mats.silverMetal);
  tailH.position.set(0, 0.01, -0.32);
  g.add(tailH);

  // 6. Twin Engine Condensation Contrails
  for (const sx of [-0.155, 0.155]) {
    const contrail = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.85), mats.contrailMat);
    contrail.rotation.x = -Math.PI / 2;
    contrail.position.set(sx, -0.02, -0.66);
    g.add(contrail);
  }

  return g;
}

export function createAircraftCarrierGroup(mats: SharedWorldMaterials): THREE.Group {
  const g = new THREE.Group();

  // 1. Lower Armored Hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.96), mats.hullDark);
  hull.position.y = 0.055;
  g.add(hull);

  // 2. Angled wide flight deck
  const deckShape = new THREE.Shape();
  deckShape.moveTo(-0.14, 0.52);
  deckShape.lineTo(0.14, 0.52);
  deckShape.lineTo(0.22, -0.08);
  deckShape.lineTo(0.15, -0.5);
  deckShape.lineTo(-0.15, -0.5);
  deckShape.closePath();
  const deckGeo = new THREE.ExtrudeGeometry(deckShape, { depth: 0.035, bevelEnabled: false });
  deckGeo.rotateX(Math.PI / 2);
  const deck = new THREE.Mesh(deckGeo, mats.hullNavy);
  deck.position.y = 0.145;
  g.add(deck);

  // 3. Runway marking stripe + angled landing strip
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.008, 0.84), mats.goldMetal);
  stripe.position.set(-0.02, 0.152, 0.01);
  g.add(stripe);

  // 4. Island command tower & radar mast
  const island = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.19), mats.hullDark);
  island.position.set(0.11, 0.22, -0.05);
  g.add(island);

  const radar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.1, 6), mats.whiteMetal);
  radar.position.set(0.11, 0.34, -0.05);
  g.add(radar);

  // 5. Miniature parked fighter silhouettes on deck
  for (const pz of [0.22, 0.04, -0.24]) {
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 3), mats.silverMetal);
    jet.rotation.x = Math.PI / 2;
    jet.position.set(-0.07, 0.165, pz);
    g.add(jet);
  }

  // 6. Sea wake
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.55), mats.wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.02, -0.75);
  g.add(wake);

  return g;
}

export function createWarshipGroup(mats: SharedWorldMaterials): THREE.Group {
  const g = new THREE.Group();

  // 1. Stealth Destroyer Hull
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 0.38);
  hullShape.lineTo(0.085, 0.1);
  hullShape.lineTo(0.08, -0.34);
  hullShape.lineTo(-0.08, -0.34);
  hullShape.lineTo(-0.085, 0.1);
  hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.085, bevelEnabled: false });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, mats.hullNavy);
  hull.position.y = 0.085;
  g.add(hull);

  // 2. Bridge & phased-array radar mast
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.16), mats.hullDark);
  bridge.position.set(0, 0.14, 0.02);
  g.add(bridge);

  const mast = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.13, 4), mats.whiteMetal);
  mast.position.set(0, 0.25, 0.01);
  g.add(mast);

  // 3. Forward naval turret & gun barrel
  const turret = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.06), mats.hullDark);
  turret.position.set(0, 0.105, 0.21);
  g.add(turret);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), mats.whiteMetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.115, 0.28);
  g.add(barrel);

  // 4. Wake
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.36), mats.wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.02, -0.5);
  g.add(wake);

  return g;
}

export function createFighterJetGroup(mats: SharedWorldMaterials): THREE.Group {
  const g = new THREE.Group();

  // 1. Sleek Stealth Fuselage + Radome Nose
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.036, 0.44, 10), mats.hullNavy);
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.16, 10), mats.hullDark);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.29;
  g.add(nose);

  const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.06, 6), mats.silverMetal);
  pitot.rotation.x = Math.PI / 2;
  pitot.position.z = 0.39;
  g.add(pitot);

  // 2. Forward Canards
  const canardShape = new THREE.Shape();
  canardShape.moveTo(0, 0.04);
  canardShape.lineTo(0.095, -0.02);
  canardShape.lineTo(0.095, -0.045);
  canardShape.lineTo(-0.095, -0.045);
  canardShape.lineTo(-0.095, -0.02);
  canardShape.closePath();
  const canardGeo = new THREE.ExtrudeGeometry(canardShape, { depth: 0.008, bevelEnabled: false });
  canardGeo.rotateX(Math.PI / 2);
  const canards = new THREE.Mesh(canardGeo, mats.silverMetal);
  canards.position.set(0, 0.008, 0.14);
  g.add(canards);

  // 3. Swept Delta Main Wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.13);
  wingShape.lineTo(0.26, -0.1);
  wingShape.lineTo(0.26, -0.17);
  wingShape.lineTo(0, -0.13);
  wingShape.lineTo(-0.26, -0.17);
  wingShape.lineTo(-0.26, -0.1);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.011, bevelEnabled: false });
  wingGeo.rotateX(Math.PI / 2);
  const wings = new THREE.Mesh(wingGeo, mats.hullDark);
  wings.position.set(0, 0.006, -0.01);
  g.add(wings);

  // Wingtip air-to-air missiles & under-wing pylons
  for (const sx of [-0.26, 0.26]) {
    const missileRail = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.14, 6), mats.dangerRed);
    missileRail.rotation.x = Math.PI / 2;
    missileRail.position.set(sx, 0.003, -0.12);
    g.add(missileRail);
  }

  // 4. Side Jet Air Intakes
  for (const sx of [-0.042, 0.042]) {
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.028, 0.14), mats.hullDark);
    intake.position.set(sx, -0.004, 0.05);
    g.add(intake);
  }

  // 5. Iridescent Gold Bubble Canopy
  const canopy = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.095, 6, 8), mats.canopyTint);
  canopy.rotation.x = Math.PI / 2;
  canopy.position.set(0, 0.028, 0.11);
  g.add(canopy);

  // 6. Twin Canted Tail Stabilizers
  for (const sx of [-0.048, 0.048]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.088, 0.095), mats.dangerRed);
    fin.position.set(sx, 0.046, -0.16);
    fin.rotation.z = sx > 0 ? -0.36 : 0.36;
    g.add(fin);
  }

  // 7. Dual Supersonic Afterburner Exhaust Plumes
  for (const sx of [-0.018, 0.018]) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.18, 8), mats.afterburner);
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(sx, 0, -0.3);
    g.add(flame);
  }

  return g;
}

export function createMissileGroup(mats: SharedWorldMaterials): THREE.Group {
  const g = new THREE.Group();

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 8), mats.whiteMetal);
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 8), mats.dangerRed);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.24;
  g.add(nose);

  const finH = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.01, 0.07), mats.dangerRed);
  finH.position.z = -0.14;
  g.add(finH);

  const finV = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.14, 0.07), mats.dangerRed);
  finV.position.z = -0.14;
  g.add(finV);

  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.28, 8), mats.afterburner);
  plume.rotation.x = -Math.PI / 2;
  plume.position.z = -0.32;
  g.add(plume);

  return g;
}

export function createCountryBeaconGroup(
  country: CountryNode,
  mats: SharedWorldMaterials
): { group: THREE.Group; ring: THREE.Mesh; pillar: THREE.Mesh } {
  const group = new THREE.Group();
  group.userData = { countryCode: country.code };

  const col = new THREE.Color(country.baseColor);
  const pillarMat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: col,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.5,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.12, 12), mats.hullDark);
  base.position.y = 0.06;
  group.add(base);

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.72, 10), pillarMat);
  pillar.position.y = 0.44;
  group.add(pillar);

  const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), pillarMat);
  tip.position.y = 0.88;
  group.add(tip);

  const ringMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);

  return { group, ring, pillar };
}

/**
 * 3D Seaport with concrete wharf, gantry cranes, container yard, beacon, and a moored/docked ship ("kapal bersandar").
 */
export function createSeaportGroup(
  dockedType: 'EXPORT' | 'IMPORT' | 'TANKER',
  mats: SharedWorldMaterials
): THREE.Group {
  const g = new THREE.Group();

  // 1. Concrete quay pier
  const pier = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.84), mats.concreteMat);
  pier.position.set(-0.14, 0.03, 0);
  g.add(pier);

  // Finger berth dock
  const berth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.24), mats.concreteMat);
  berth.position.set(0.06, 0.028, 0.18);
  g.add(berth);

  // 2. Twin Red/Gold Gantry Cranes straddling the wharf
  for (const cz of [-0.22, 0.16]) {
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.025), mats.dangerRed);
    legL.position.set(-0.18, 0.14, cz);
    g.add(legL);

    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.025), mats.dangerRed);
    legR.position.set(-0.04, 0.14, cz);
    g.add(legR);

    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.024, 0.035), mats.goldMetal);
    boom.position.set(-0.02, 0.23, cz);
    g.add(boom);
  }

  // 3. Container yard stacks
  for (const [cx, cz, m] of [
    [-0.22, -0.05, mats.exportAccent],
    [-0.22, 0.3, mats.importAccent],
    [-0.14, -0.34, mats.copperAccent],
  ] as const) {
    const stack = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.12), m);
    stack.position.set(cx, 0.085, cz);
    g.add(stack);
  }

  // 4. Harbor lighthouse / signal beacon
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.16, 8), mats.whiteMetal);
  tower.position.set(0.11, 0.12, 0.24);
  g.add(tower);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), mats.navGreen);
  lamp.position.set(0.11, 0.21, 0.24);
  g.add(lamp);

  // 5. Moored/Docked Ship ("Kapal Bersandar") sitting calm at berth with no wake
  const berthedShip = createCargoShipGroup(dockedType, mats);
  // Remove moving wake arms from stationary berthed ship
  berthedShip.children.forEach((child) => {
    if (child instanceof THREE.Mesh && child.geometry instanceof THREE.PlaneGeometry) {
      child.visible = false;
    }
  });
  berthedShip.scale.setScalar(0.84);
  berthedShip.position.set(0.16, 0.01, -0.08);
  g.add(berthedShip);

  return g;
}

/**
 * 3D International Airport with asphalt runway, centerline stripes, glass terminal, and ATC radar tower.
 */
export function createAirportGroup(mats: SharedWorldMaterials): THREE.Group {
  const g = new THREE.Group();

  // 1. Main Runway slab
  const runway = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.92), mats.asphaltMat);
  runway.position.y = 0.018;
  g.add(runway);

  // 2. Runway threshold bars & dashed centerline
  for (const tz of [-0.39, 0.39]) {
    const thresh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.008, 0.045), mats.whiteMetal);
    thresh.position.set(0, 0.038, tz);
    g.add(thresh);
  }
  for (const cz of [-0.24, -0.08, 0.08, 0.24]) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.008, 0.08), mats.goldMetal);
    dash.position.set(0, 0.038, cz);
    g.add(dash);
  }

  // 3. Modern Glass Passenger Terminal Concourse
  const terminal = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.36), mats.silverMetal);
  terminal.position.set(0.22, 0.055, 0);
  g.add(terminal);

  const glassRoof = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.38), mats.importAccent);
  glassRoof.position.set(0.22, 0.098, 0);
  g.add(glassRoof);

  // 4. ATC Control Tower
  const atcShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.22, 8), mats.whiteMetal);
  atcShaft.position.set(0.24, 0.13, -0.26);
  g.add(atcShaft);

  const atcCab = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.034, 0.05, 8), mats.glassDark);
  atcCab.position.set(0.24, 0.25, -0.26);
  g.add(atcCab);

  const atcBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), mats.navGreen);
  atcBeacon.position.set(0.24, 0.295, -0.26);
  g.add(atcBeacon);

  return g;
}

/**
 * 3D Ground Military Force & SAM / Ballistic Missile Battery for active War zones.
 */
export function createMilitaryUnitGroup(mats: SharedWorldMaterials): {
  group: THREE.Group;
  radarDish: THREE.Group;
} {
  const group = new THREE.Group();

  // 1. Armored Command Bunker / Revetment Pad
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.05, 8), mats.hullDark);
  pad.position.y = 0.025;
  group.add(pad);

  // 2. Main Battle Tank (tracked chassis + turret + cannon)
  const tankHull = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.26), mats.oliveMilitaryMat);
  tankHull.position.set(-0.14, 0.085, 0.08);
  group.add(tankHull);

  const turret = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.13), mats.oliveMilitaryMat);
  turret.position.set(-0.14, 0.145, 0.07);
  group.add(turret);

  const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.22, 6), mats.hullNavy);
  cannon.rotation.x = Math.PI / 2 - 0.18;
  cannon.position.set(-0.14, 0.165, 0.22);
  group.add(cannon);

  // 3. Mobile Ballistic Missile Launcher Truck (TEL)
  const truck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.32), mats.oliveMilitaryMat);
  truck.position.set(0.14, 0.09, -0.02);
  group.add(truck);

  const launcher = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.28, 8), mats.dangerRed);
  launcher.rotation.x = Math.PI / 4;
  launcher.position.set(0.14, 0.2, 0.01);
  group.add(launcher);

  // 4. Spinning Air-Defense Radar Dish
  const radarDish = new THREE.Group();
  radarDish.position.set(0, 0.12, -0.2);
  const radarPole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.16, 6), mats.silverMetal);
  radarDish.add(radarPole);
  const dishBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.02), mats.goldMetal);
  dishBar.position.y = 0.09;
  radarDish.add(dishBar);
  group.add(radarDish);

  return { group, radarDish };
}

export interface ExplosionEffect {
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  plume: THREE.Mesh;
  active: boolean;
  age: number;
  duration: number;
}

export function createExplosionGroup(): ExplosionEffect {
  const group = new THREE.Group();
  group.visible = false;

  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xffedd5,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), coreMat);
  core.position.y = 0.14;
  group.add(core);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.36, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  const plumeMat = new THREE.MeshBasicMaterial({
    color: 0xe11d48,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const plume = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), plumeMat);
  plume.position.y = 0.25;
  group.add(plume);

  return {
    group,
    core,
    ring,
    plume,
    active: false,
    age: 0,
    duration: 1.35,
  };
}

