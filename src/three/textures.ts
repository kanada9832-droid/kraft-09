import * as THREE from 'three';

export interface ProceduralTextureSet {
  colorMap?: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 2,
  repeatY = 2,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 2;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Fine directional brushed metal streaks (6061-T6 aluminum / AISI 316 steel) */
export function createBrushedMetalTextures(): ProceduralTextureSet {
  const size = 512;
  const rand = makeSeededRandom(109);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#585858';
  rCtx.fillRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i++) {
    const y = rand() * size;
    const x = rand() * size;
    const len = 48 + rand() * 190;
    const shadeR = Math.floor(62 + rand() * 58);
    const shadeB = Math.floor(110 + rand() * 36);
    const alpha = 0.14 + rand() * 0.22;

    rCtx.fillStyle = `rgba(${shadeR},${shadeR},${shadeR},${alpha})`;
    rCtx.fillRect(x, y, len, 1.1);
    if (x + len > size) rCtx.fillRect(x - size, y, len, 1.1);

    bCtx.fillStyle = `rgba(${shadeB},${shadeB},${shadeB},${alpha})`;
    bCtx.fillRect(x, y, len, 1.0);
    if (x + len > size) bCtx.fillRect(x - size, y, len, 1.0);
  }

  const roughnessMap = configureTexture(roughCanvas, false, 3, 3);
  const bumpMap = configureTexture(bumpCanvas, false, 3, 3);

  return {
    roughnessMap,
    bumpMap,
    dispose: () => {
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/** Fine tactile matte powder-coat / ceramic micro-grain */
export function createMatteMicroGrainTextures(seed = 204): ProceduralTextureSet {
  const size = 256;
  const rand = makeSeededRandom(seed);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  const bImg = bCtx.createImageData(size, size);

  for (let i = 0; i < size * size; i++) {
    const n = rand();
    const rv = Math.floor(148 + n * 44);
    const bv = Math.floor(114 + n * 28);
    const idx = i * 4;
    rImg.data[idx] = rv;
    rImg.data[idx + 1] = rv;
    rImg.data[idx + 2] = rv;
    rImg.data[idx + 3] = 255;

    bImg.data[idx] = bv;
    bImg.data[idx + 1] = bv;
    bImg.data[idx + 2] = bv;
    bImg.data[idx + 3] = 255;
  }

  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const roughnessMap = configureTexture(roughCanvas, false, 6, 6);
  const bumpMap = configureTexture(bumpCanvas, false, 6, 6);

  return {
    roughnessMap,
    bumpMap,
    dispose: () => {
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/** Organic architectural hardwood grain (American Walnut or Thermo-Ash) */
export function createWoodTextures(variant: 'walnut' | 'ash'): ProceduralTextureSet {
  const size = 512;
  const rand = makeSeededRandom(variant === 'walnut' ? 401 : 709);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const baseHex = variant === 'walnut' ? '#583723' : '#85603E';
  const darkRgb = variant === 'walnut' ? [54, 30, 18] : [88, 59, 34];
  const lightRgb = variant === 'walnut' ? [116, 78, 52] : [164, 124, 84];

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#929292';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Flowing longitudinal grain bands
  for (let y = 0; y < size; y += 2) {
    const wave =
      Math.sin((y / size) * Math.PI * 10) * 0.5 +
      Math.sin((y / size) * Math.PI * 24 + 1.4) * 0.3 +
      Math.cos((y / size) * Math.PI * 4) * 0.2;
    const t = Math.max(0, Math.min(1, 0.5 + wave * 0.48));
    const r = Math.round(darkRgb[0] + (lightRgb[0] - darkRgb[0]) * t);
    const g = Math.round(darkRgb[1] + (lightRgb[1] - darkRgb[1]) * t);
    const b = Math.round(darkRgb[2] + (lightRgb[2] - darkRgb[2]) * t);
    cCtx.fillStyle = `rgba(${r},${g},${b},0.46)`;
    cCtx.fillRect(0, y, size, 2.2);

    const rv = Math.round(118 + (1 - t) * 58);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(0, y, size, 2.2);

    const bv = Math.round(115 + t * 24);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 2.2);
  }

  // Fine dark open-grain wood pores
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 16 + rand() * 88;
    const thickness = 0.8 + rand() * 1.4;
    const isLight = rand() > 0.72;
    const rgb = isLight ? lightRgb : darkRgb;
    const alpha = 0.14 + rand() * 0.28;

    cCtx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
    cCtx.fillRect(x, y, len, thickness);
    if (x + len > size) cCtx.fillRect(x - size, y, len, thickness);

    const bv = isLight ? 142 : 96;
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},${alpha * 0.9})`;
    bCtx.fillRect(x, y, len, thickness);
  }

  const colorMap = configureTexture(colorCanvas, true, 2, 2);
  const roughnessMap = configureTexture(roughCanvas, false, 2, 2);
  const bumpMap = configureTexture(bumpCanvas, false, 2, 2);

  return {
    colorMap,
    roughnessMap,
    bumpMap,
    dispose: () => {
      colorMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/** Forged carbon chopped-tow composite with multi-angle directional sheen facets */
export function createForgedCarbonTextures(): ProceduralTextureSet {
  const size = 512;
  const rand = makeSeededRandom(909);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#181A1D';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#555555';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#7E7E7E';
  bCtx.fillRect(0, 0, size, size);

  // Overlapping chopped carbon tow shards
  for (let i = 0; i < 420; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const w = 14 + rand() * 44;
    const h = 7 + rand() * 18;
    const angle = rand() * Math.PI;
    const tone = Math.floor(20 + rand() * 44);
    const rough = Math.floor(42 + rand() * 96);
    const bump = Math.floor(108 + rand() * 42);

    const drawShard = (ox: number, oy: number) => {
      cCtx.save();
      cCtx.translate(cx + ox, cy + oy);
      cCtx.rotate(angle);
      cCtx.fillStyle = `rgb(${tone},${tone + 1},${tone + 3})`;
      cCtx.fillRect(-w / 2, -h / 2, w, h);
      // Subtle fiber striations inside shard
      cCtx.fillStyle = `rgba(${tone + 26},${tone + 28},${tone + 32},0.32)`;
      for (let s = -h / 2 + 1; s < h / 2; s += 2.5) {
        cCtx.fillRect(-w / 2, s, w, 0.9);
      }
      cCtx.restore();

      rCtx.save();
      rCtx.translate(cx + ox, cy + oy);
      rCtx.rotate(angle);
      rCtx.fillStyle = `rgb(${rough},${rough},${rough})`;
      rCtx.fillRect(-w / 2, -h / 2, w, h);
      rCtx.restore();

      bCtx.save();
      bCtx.translate(cx + ox, cy + oy);
      bCtx.rotate(angle);
      bCtx.fillStyle = `rgb(${bump},${bump},${bump})`;
      bCtx.fillRect(-w / 2, -h / 2, w, h);
      bCtx.restore();
    };

    drawShard(0, 0);
    if (cx < 50) drawShard(size, 0);
    if (cx > size - 50) drawShard(-size, 0);
    if (cy < 50) drawShard(0, size);
    if (cy > size - 50) drawShard(0, -size);
  }

  const colorMap = configureTexture(colorCanvas, true, 2.5, 2.5);
  const roughnessMap = configureTexture(roughCanvas, false, 2.5, 2.5);
  const bumpMap = configureTexture(bumpCanvas, false, 2.5, 2.5);

  return {
    colorMap,
    roughnessMap,
    bumpMap,
    dispose: () => {
      colorMap.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}
