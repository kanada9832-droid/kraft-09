import * as THREE from 'three';
import type { HardwareFinishId, LiveTelemetry } from '@/types/config';

export interface GaugeCanvasController {
  texture: THREE.CanvasTexture;
  draw: (pressureBar: number) => void;
  dispose: () => void;
}

export interface OledCanvasController {
  texture: THREE.CanvasTexture;
  draw: (telemetry: LiveTelemetry) => void;
  dispose: () => void;
}

export interface EngravingCanvasController {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  draw: (text: string, hardware: HardwareFinishId) => void;
  dispose: () => void;
}

/** High-precision analog 0-12 bar watch-grade pressure gauge CanvasTexture */
export function createGaugeController(): GaugeCanvasController {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.generateMipmaps = true;

  let lastDrawn = -1;

  const draw = (pressureBar: number) => {
    const quantized = Math.round(pressureBar * 40) / 40;
    if (Math.abs(quantized - lastDrawn) < 0.001) return;
    lastDrawn = quantized;

    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.46;

    ctx.clearRect(0, 0, size, size);

    // Anti-glare matte warm-ivory instrument dial face (high contrast under studio lighting)
    const bgGrad = ctx.createRadialGradient(cx, cy - 20, 14, cx, cy, r + 24);
    bgGrad.addColorStop(0, '#EFECE3');
    bgGrad.addColorStop(0.82, '#E2DDD1');
    bgGrad.addColorStop(1, '#BEB9AC');
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
    ctx.fill();

    // Inner subtle hairline track
    ctx.strokeStyle = 'rgba(20,20,19,0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    // Scale spans 240 deg: start at 150 deg (bottom-left), end at 390 deg (bottom-right)
    const startAngle = (150 * Math.PI) / 180;
    const sweepAngle = (240 * Math.PI) / 180;
    const maxBar = 12;

    // Optimal extraction band: 8.0 - 10.0 bar in high-contrast signal vermilion
    const zoneStart = startAngle + (8 / maxBar) * sweepAngle;
    const zoneEnd = startAngle + (10 / maxBar) * sweepAngle;
    ctx.strokeStyle = '#C93C18';
    ctx.lineWidth = 20;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, zoneStart, zoneEnd);
    ctx.stroke();

    // Major and minor ticks
    for (let i = 0; i <= 24; i++) {
      const bar = i * 0.5;
      const frac = bar / maxBar;
      const ang = startAngle + frac * sweepAngle;
      const isMajor = i % 4 === 0;
      const isMid = i % 2 === 0 && !isMajor;

      const outerR = r * 0.86;
      const innerR = isMajor ? r * 0.65 : isMid ? r * 0.72 : r * 0.78;

      ctx.strokeStyle = bar >= 8 && bar <= 10 ? '#C93C18' : '#141413';
      ctx.lineWidth = isMajor ? 7.5 : isMid ? 4.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * innerR, cy + Math.sin(ang) * innerR);
      ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
      ctx.stroke();

      if (isMajor) {
        const labelR = r * 0.50;
        ctx.fillStyle = bar === 8 || bar === 10 ? '#C93C18' : '#141413';
        ctx.font = '700 38px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(bar), cx + Math.cos(ang) * labelR, cy + Math.sin(ang) * labelR);
      }
    }

    // Dial branding & unit
    ctx.fillStyle = '#141413';
    ctx.font = '700 22px "Manrope", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KRAFT 09', cx, cy - r * 0.25);

    ctx.fillStyle = '#57554F';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText('BAR', cx, cy + r * 0.44);

    // Live numeric mini-readout at bottom
    ctx.fillStyle = pressureBar >= 7.5 ? '#D94E28' : '#141413';
    ctx.font = '600 26px "JetBrains Mono", monospace';
    ctx.fillText(pressureBar.toFixed(1), cx, cy + r * 0.64);

    // Precision tapered needle
    const clampedBar = Math.max(0, Math.min(maxBar, pressureBar));
    const needleAngle = startAngle + (clampedBar / maxBar) * sweepAngle;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(needleAngle);

    // Subtle needle drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.moveTo(-36, -3);
    ctx.lineTo(r * 0.77, 2);
    ctx.lineTo(-36, 9);
    ctx.closePath();
    ctx.fill();

    // Signal orange needle body (bold industrial pointer)
    ctx.fillStyle = '#C93C18';
    ctx.beginPath();
    ctx.moveTo(-44, -9);
    ctx.lineTo(r * 0.79, -3);
    ctx.lineTo(r * 0.79, 3);
    ctx.lineTo(-44, 9);
    ctx.closePath();
    ctx.fill();

    // Machined dark center hub
    ctx.fillStyle = '#141413';
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#CFCAC0';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    texture.needsUpdate = true;
  };

  draw(0);

  return {
    texture,
    draw,
    dispose: () => {
      texture.dispose();
    },
  };
}

/** High-contrast crisp mini-OLED telemetry screen CanvasTexture */
export function createOledController(): OledCanvasController {
  const width = 512;
  const height = 200;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  let lastKey = '';

  const draw = (t: LiveTelemetry) => {
    const secStr = String(Math.floor(t.elapsedSec)).padStart(2, '0');
    const tenths = Math.floor((t.elapsedSec % 1) * 10);
    const barStr = t.pressureBar.toFixed(1);
    const tempStr = t.tempC.toFixed(1);
    const key = `${t.phase}|${secStr}.${tenths}|${barStr}|${tempStr}`;
    if (key === lastKey) return;
    lastKey = key;

    // Deep OLED black with subtle glass vignette
    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, width, height);

    // Subtle hairline border frame
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, width - 16, height - 16);

    // Top status bar
    const isActive = t.phase === 'preinfusion' || t.phase === 'extraction';
    ctx.fillStyle = isActive ? '#E85D35' : t.phase === 'done' ? '#58D68D' : '#8A8984';
    ctx.beginPath();
    ctx.arc(30, 34, 6, 0, Math.PI * 2);
    ctx.fill();

    const statusLabel =
      t.phase === 'preinfusion'
        ? 'ПРЕДСМАЧИВАНИЕ'
        : t.phase === 'extraction'
          ? 'ПРОЛИВ 9.0 БАР'
          : t.phase === 'done'
            ? 'ЦИКЛ ЗАВЕРШЁН'
            : 'PID ГОТОВ';

    ctx.fillStyle = isActive ? '#F5F4F0' : '#B8B6AF';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(statusLabel, 46, 35);

    ctx.fillStyle = '#8E8D87';
    ctx.textAlign = 'right';
    ctx.fillText(`${barStr} BAR`, width - 24, 35);

    // Divider line
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, 58);
    ctx.lineTo(width - 20, 58);
    ctx.stroke();

    // Primary readout: Shot Timer (left) + Boiler Temp (right)
    ctx.textAlign = 'left';
    ctx.fillStyle = isActive ? '#FF6B42' : '#F5F4F0';
    ctx.font = '600 58px "JetBrains Mono", monospace';
    ctx.fillText(`00:${secStr}`, 24, 114);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#F5F4F0';
    ctx.font = '600 44px "JetBrains Mono", monospace';
    ctx.fillText(`${tempStr}°C`, width - 24, 110);

    // Pressure progress bar along bottom
    const barX = 24;
    const barY = 160;
    const barW = width - 48;
    const barH = 14;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(barX, barY, barW, barH);

    const fillFrac = Math.max(0, Math.min(1, t.pressureBar / 9.5));
    ctx.fillStyle = t.phase === 'done' ? '#58D68D' : '#D94E28';
    ctx.fillRect(barX, barY, barW * fillFrac, barH);

    texture.needsUpdate = true;
  };

  draw({ pressureBar: 0, tempC: 93.2, elapsedSec: 0, phase: 'idle' });

  return {
    texture,
    draw,
    dispose: () => {
      texture.dispose();
    },
  };
}

/** Real-time laser engraving CanvasTexture (colorMap + matching etched bumpMap) */
export function createEngravingController(): EngravingCanvasController {
  const width = 1024;
  const height = 224;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 4;

  const paletteMap: Record<
    HardwareFinishId,
    { plateBg: string; border: string; etch: string; sub: string }
  > = {
    matte_brass: {
      plateBg: '#C4A86B',
      border: 'rgba(42, 30, 12, 0.35)',
      etch: '#2C2111',
      sub: 'rgba(44, 33, 17, 0.55)',
    },
    stainless_steel: {
      plateBg: '#CFD3D6',
      border: 'rgba(20, 22, 24, 0.32)',
      etch: '#1B1C1E',
      sub: 'rgba(27, 28, 30, 0.52)',
    },
    black_titanium: {
      plateBg: '#232428',
      border: 'rgba(230, 226, 218, 0.25)',
      etch: '#E6E2DA',
      sub: 'rgba(230, 226, 218, 0.52)',
    },
  };

  const draw = (rawText: string, hardware: HardwareFinishId) => {
    const pal = paletteMap[hardware];
    const displayText = rawText.trim().length > 0 ? rawText.trim().toUpperCase() : 'KRAFT 09';

    // Metallic brushed plate background
    cCtx.fillStyle = pal.plateBg;
    cCtx.fillRect(0, 0, width, height);

    // Subtle horizontal brushed sheen streaks
    for (let y = 0; y < height; y += 3) {
      cCtx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
      cCtx.fillRect(0, y, width, 1.5);
    }

    // Perimeter technical laser hairline & micro corner screws
    cCtx.strokeStyle = pal.border;
    cCtx.lineWidth = 4;
    cCtx.strokeRect(16, 16, width - 32, height - 32);

    const drawScrew = (x: number, y: number) => {
      cCtx.fillStyle = pal.border;
      cCtx.beginPath();
      cCtx.arc(x, y, 8, 0, Math.PI * 2);
      cCtx.fill();
    };
    drawScrew(42, 42);
    drawScrew(width - 42, 42);
    drawScrew(42, height - 42);
    drawScrew(width - 42, height - 42);

    // Bump base (flat raised metal = 200)
    bCtx.fillStyle = '#C8C8C8';
    bCtx.fillRect(0, 0, width, height);
    bCtx.strokeStyle = '#606060';
    bCtx.lineWidth = 4;
    bCtx.strokeRect(16, 16, width - 32, height - 32);

    // Dynamic font sizing so 1-16 chars always sit balanced inside the plate
    const len = displayText.length;
    const fontSize = len <= 8 ? 84 : len <= 12 ? 68 : 54;

    cCtx.fillStyle = pal.etch;
    cCtx.font = `700 ${fontSize}px "JetBrains Mono", "Manrope", monospace`;
    cCtx.textAlign = 'center';
    cCtx.textBaseline = 'middle';
    cCtx.fillText(displayText, width / 2, height / 2 - 4);

    // Micro serial footer etched below main inscription
    cCtx.fillStyle = pal.sub;
    cCtx.font = '500 20px "JetBrains Mono", monospace';
    cCtx.fillText('SER. № 009/26 · 9.0 BAR · PID', width / 2, height - 38);

    // Etched recessed groove in bumpMap (dark = engraved deeper)
    bCtx.fillStyle = '#242424';
    bCtx.font = `700 ${fontSize}px "JetBrains Mono", "Manrope", monospace`;
    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    bCtx.fillText(displayText, width / 2, height / 2 - 4);

    colorMap.needsUpdate = true;
    bumpMap.needsUpdate = true;
  };

  draw('KRAFT 09', 'matte_brass');

  return {
    colorMap,
    bumpMap,
    draw,
    dispose: () => {
      colorMap.dispose();
      bumpMap.dispose();
    },
  };
}
