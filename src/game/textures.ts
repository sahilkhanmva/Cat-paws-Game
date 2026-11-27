import * as THREE from 'three';
import { BiomeId } from './types';

export interface ProceduralTextureLibrary {
  groundTextures: Record<BiomeId, THREE.CanvasTexture>;
  hazardStripes: THREE.CanvasTexture;
  crateWood: THREE.CanvasTexture;
  awningStripes: THREE.CanvasTexture;
  buildingWindows: THREE.CanvasTexture;
  neonWindows: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAniso);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function createRailwayTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  // Warm gravel ballast
  ctx.fillStyle = '#6c635b';
  ctx.fillRect(0, 0, 512, 512);

  // Pebble grain
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 512;
    const y = (i * 197) % 512;
    ctx.fillStyle = i % 3 === 0 ? '#7d7369' : i % 3 === 1 ? '#574f48' : '#8d8277';
    ctx.fillRect(x, y, 4, 4);
  }

  // Three lane track beds
  const laneCenters = [88, 256, 424];
  for (const cx of laneCenters) {
    // Dark bed
    ctx.fillStyle = '#4f4842';
    ctx.fillRect(cx - 56, 0, 112, 512);
    // Wooden sleepers
    for (let y = 8; y < 512; y += 32) {
      ctx.fillStyle = '#6b4226';
      ctx.fillRect(cx - 52, y, 104, 14);
      ctx.fillStyle = '#52301a';
      ctx.fillRect(cx - 52, y + 10, 104, 4);
    }
    // Steel rails
    ctx.fillStyle = '#c8d4e0';
    ctx.fillRect(cx - 38, 0, 9, 512);
    ctx.fillRect(cx + 29, 0, 9, 512);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 35, 0, 3, 512);
    ctx.fillRect(cx + 32, 0, 3, 512);
  }

  // Outer safety yellow edges
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 14, 512);
  ctx.fillRect(498, 0, 14, 512);

  return finalizeTexture(c, maxAniso, 1, 3);
}

function createCityRoadTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#3b4252';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 1200; i++) {
    const x = (i * 97) % 512;
    const y = (i * 163) % 512;
    ctx.fillStyle = i % 2 === 0 ? '#444c5e' : '#323846';
    ctx.fillRect(x, y, 3, 3);
  }

  // Sidewalk curbs
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 20, 512);
  ctx.fillRect(492, 0, 20, 512);

  // Dashed lane lines between lanes
  ctx.fillStyle = '#fde047';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(168, y, 8, 36);
    ctx.fillRect(336, y, 8, 36);
  }

  // Subtle tire wear sheen in center of each lane
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fillRect(58, 0, 62, 512);
  ctx.fillRect(225, 0, 62, 512);
  ctx.fillRect(392, 0, 62, 512);

  return finalizeTexture(c, maxAniso, 1, 3);
}

function createFishMarketTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#8b6f56';
  ctx.fillRect(0, 0, 512, 512);

  // Coastal harbor wood planks & cobble border
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? '#9c7d61' : '#85674d';
    ctx.fillRect(24, y, 464, 29);
    ctx.fillStyle = '#5c4430';
    ctx.fillRect(24, y + 29, 464, 3);
  }

  // Painted nautical lane stripes
  ctx.fillStyle = '#38bdf8';
  for (let y = 10; y < 512; y += 64) {
    ctx.fillRect(168, y, 8, 38);
    ctx.fillRect(336, y, 8, 38);
  }

  // Stone quay edges
  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 0, 24, 512);
  ctx.fillRect(488, 0, 24, 512);
  return finalizeTexture(c, maxAniso, 1, 3);
}

function createTunnelTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#253147';
  ctx.fillRect(0, 0, 512, 512);

  // Concrete subway tiles
  ctx.strokeStyle = '#1b2436';
  ctx.lineWidth = 3;
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Cyan guide strips
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(168, 0, 6, 512);
  ctx.fillRect(338, 0, 6, 512);

  // Amber safety edges
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(8, 0, 12, 512);
  ctx.fillRect(492, 0, 12, 512);

  return finalizeTexture(c, maxAniso, 1, 3);
}

function createRooftopTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 0, 512, 512);

  // Concrete roof panels
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      ctx.fillStyle = (x + y) % 128 === 0 ? '#708096' : '#5e6d82';
      ctx.fillRect(x + 2, y + 2, 60, 60);
    }
  }

  // Bright orange parkour lane runners
  ctx.fillStyle = '#fb923c';
  for (let y = 12; y < 512; y += 64) {
    ctx.fillRect(167, y, 8, 36);
    ctx.fillRect(337, y, 8, 36);
  }
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 16, 512);
  ctx.fillRect(496, 0, 16, 512);

  return finalizeTexture(c, maxAniso, 1, 3);
}

function createNeonTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#181832';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle dark tech grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Glowing magenta & cyan lane trims
  ctx.fillStyle = '#e879f9';
  ctx.fillRect(8, 0, 10, 512);
  ctx.fillRect(494, 0, 10, 512);

  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(168, 0, 7, 512);
  ctx.fillRect(337, 0, 7, 512);

  return finalizeTexture(c, maxAniso, 1, 3);
}

function createCrazyStreetsTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#4c3575';
  ctx.fillRect(0, 0, 512, 512);

  // Festive checkerboard edges
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = (y / 32) % 2 === 0 ? '#facc15' : '#ec4899';
    ctx.fillRect(0, y, 22, 32);
    ctx.fillRect(490, y, 22, 32);
  }

  // Bright carnival lane chevrons
  ctx.fillStyle = '#fef08a';
  for (let y = 12; y < 512; y += 64) {
    ctx.fillRect(168, y, 8, 36);
    ctx.fillRect(336, y, 8, 36);
  }
  return finalizeTexture(c, maxAniso, 1, 3);
}

function createHazardStripesTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#18181b';
  for (let i = -256; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 32, 0);
    ctx.lineTo(i + 160, 256);
    ctx.lineTo(i + 128, 256);
    ctx.closePath();
    ctx.fill();
  }
  return finalizeTexture(c, maxAniso, 2, 1);
}

function createCrateWoodTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#b4743b';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#995e2b';
  for (let y = 0; y < 256; y += 42) {
    ctx.fillRect(0, y, 256, 4);
  }
  ctx.strokeStyle = '#7c481c';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 238, 238);
  ctx.beginPath();
  ctx.moveTo(18, 18);
  ctx.lineTo(238, 238);
  ctx.stroke();
  return finalizeTexture(c, maxAniso, 1, 1);
}

function createAwningStripesTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  for (let x = 0; x < 256; x += 64) {
    ctx.fillStyle = (x / 64) % 2 === 0 ? '#ef4444' : '#fffbeb';
    ctx.fillRect(x, 0, 64, 256);
  }
  return finalizeTexture(c, maxAniso, 2, 1);
}

function createBuildingWindowsTexture(maxAniso: number, neon: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = neon ? '#161630' : '#d6dce6';
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 22; y < 490; y += 54) {
    for (let x = 22; x < 235; x += 56) {
      const lit = (x * 7 + y * 13) % 5 !== 0;
      if (neon) {
        ctx.fillStyle = lit ? ((x + y) % 3 === 0 ? '#38bdf8' : '#f472b6') : '#232347';
      } else {
        ctx.fillStyle = lit ? '#fef08a' : '#475569';
      }
      ctx.fillRect(x, y, 34, 34);
      ctx.strokeStyle = neon ? '#0f172a' : '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, 34, 34);
    }
  }
  return finalizeTexture(c, maxAniso, 1, 1);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 12, 24, 0.56)');
  grad.addColorStop(0.55, 'rgba(10, 12, 24, 0.24)');
  grad.addColorStop(1, 'rgba(10, 12, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextureLibrary(maxAniso: number): ProceduralTextureLibrary {
  const groundTextures: Record<BiomeId, THREE.CanvasTexture> = {
    railway: createRailwayTexture(maxAniso),
    city: createCityRoadTexture(maxAniso),
    fishMarket: createFishMarketTexture(maxAniso),
    tunnel: createTunnelTexture(maxAniso),
    rooftop: createRooftopTexture(maxAniso),
    neonCity: createNeonTexture(maxAniso),
    crazyStreets: createCrazyStreetsTexture(maxAniso),
  };

  const hazardStripes = createHazardStripesTexture(maxAniso);
  const crateWood = createCrateWoodTexture(maxAniso);
  const awningStripes = createAwningStripesTexture(maxAniso);
  const buildingWindows = createBuildingWindowsTexture(maxAniso, false);
  const neonWindows = createBuildingWindowsTexture(maxAniso, true);
  const contactShadow = createContactShadowTexture();

  const all = [
    ...Object.values(groundTextures),
    hazardStripes,
    crateWood,
    awningStripes,
    buildingWindows,
    neonWindows,
    contactShadow,
  ];

  return {
    groundTextures,
    hazardStripes,
    crateWood,
    awningStripes,
    buildingWindows,
    neonWindows,
    contactShadow,
    dispose: () => {
      for (const tex of all) tex.dispose();
    },
  };
}
