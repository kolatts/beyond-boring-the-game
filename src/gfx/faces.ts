// CRT-screen faces drawn to canvas textures — the heart of the character
// designs: dark screen, orange/cream features, deadpan vs. delighted.

import * as THREE from 'three';

const SIZE = 128;

function makeCanvas(draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const ctx = c.getContext('2d')!;
  // screen background with subtle vertical scanline sheen
  ctx.fillStyle = '#161412';
  ctx.fillRect(0, 0, SIZE, SIZE);
  const grad = ctx.createLinearGradient(0, 0, 0, SIZE);
  grad.addColorStop(0, 'rgba(255,255,255,0.07)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SIZE, SIZE);
  draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.38;
    ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = '#ffb040';
  ctx.shadowColor = '#ff9a3c';
  ctx.shadowBlur = 10;
  ctx.fill();
  ctx.restore();
}

/** Brilliant: starburst eyes + huge open smile. */
export function faceBrilliant(): THREE.CanvasTexture {
  return makeCanvas((ctx) => {
    star(ctx, 40, 46, 17);
    star(ctx, 88, 46, 17);
    ctx.beginPath();
    ctx.arc(64, 76, 26, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.closePath();
    ctx.fillStyle = '#ff9a3c';
    ctx.fill();
    ctx.fillStyle = '#e8632c';
    ctx.beginPath();
    ctx.ellipse(64, 96, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Brilliant, mid-effort: determined — angled brows, small grin. */
export function faceBrilliantHurt(): THREE.CanvasTexture {
  return makeCanvas((ctx) => {
    ctx.strokeStyle = '#ffb040';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(28, 40); ctx.lineTo(52, 50); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(100, 40); ctx.lineTo(76, 50); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(30, 60); ctx.lineTo(46, 56); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(98, 60); ctx.lineTo(82, 56); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(48, 88); ctx.quadraticCurveTo(64, 80, 80, 88);
    ctx.stroke();
  });
}

/** Boring/minion deadpan: half-lidded rectangles + flat mouth. */
export function faceDeadpan(eyeColor = '#f5efe0', mouthColor = '#e87722'): THREE.CanvasTexture {
  return makeCanvas((ctx) => {
    ctx.fillStyle = eyeColor;
    ctx.fillRect(26, 46, 26, 10);
    ctx.fillRect(76, 46, 26, 10);
    ctx.fillStyle = '#161412';
    ctx.fillRect(26, 42, 26, 8);
    ctx.fillRect(76, 42, 26, 8);
    ctx.strokeStyle = mouthColor;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(46, 84); ctx.lineTo(82, 84); ctx.stroke();
  });
}

/** Knocked out: X X eyes, small o mouth. */
export function faceKO(): THREE.CanvasTexture {
  return makeCanvas((ctx) => {
    ctx.strokeStyle = '#8a8578';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    const X = (cx: number, cy: number) => {
      ctx.beginPath(); ctx.moveTo(cx - 11, cy - 11); ctx.lineTo(cx + 11, cy + 11); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 11, cy - 11); ctx.lineTo(cx - 11, cy + 11); ctx.stroke();
    };
    X(40, 48); X(88, 48);
    ctx.beginPath(); ctx.arc(64, 86, 8, 0, Math.PI * 2); ctx.stroke();
  });
}

/** Security bot: DENIED visor. */
export function faceDenied(): THREE.CanvasTexture {
  return makeCanvas((ctx) => {
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(10, 40, 108, 14);
    ctx.font = 'bold 21px Consolas, monospace';
    ctx.fillStyle = '#ffd9cf';
    ctx.textAlign = 'center';
    ctx.fillText('DENIED', 64, 88);
  });
}

/** Meeting wraith: hypnotic spiral eyes, droning mouth. */
export function faceWraith(): THREE.CanvasTexture {
  return makeCanvas((ctx) => {
    ctx.strokeStyle = '#bdb7a8';
    ctx.lineWidth = 4;
    const spiral = (cx: number, cy: number) => {
      ctx.beginPath();
      for (let t = 0; t < Math.PI * 5; t += 0.2) {
        const r = 2 + t * 1.7;
        const x = cx + Math.cos(t) * r;
        const y = cy + Math.sin(t) * r;
        if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    spiral(40, 50); spiral(88, 50);
    ctx.beginPath();
    ctx.ellipse(64, 92, 14, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  });
}

/** Architect elite: smug single raised brow + tiny smirk. */
export function faceArchitect(): THREE.CanvasTexture {
  return makeCanvas((ctx) => {
    ctx.fillStyle = '#f5efe0';
    ctx.fillRect(28, 48, 22, 8);
    ctx.fillRect(78, 42, 22, 8);
    ctx.strokeStyle = '#f5efe0';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(76, 32); ctx.lineTo(102, 30); ctx.stroke();
    ctx.strokeStyle = '#e87722';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(52, 86); ctx.quadraticCurveTo(70, 90, 82, 82); ctx.stroke();
  });
}

/** Angry final-boss face: heavy brows, gritted grid mouth. */
export function faceOverlord(): THREE.CanvasTexture {
  return makeCanvas((ctx) => {
    ctx.fillStyle = '#ff5030';
    ctx.save();
    ctx.translate(40, 48); ctx.rotate(0.28);
    ctx.fillRect(-16, -5, 32, 10);
    ctx.restore();
    ctx.save();
    ctx.translate(88, 48); ctx.rotate(-0.28);
    ctx.fillRect(-16, -5, 32, 10);
    ctx.restore();
    ctx.strokeStyle = '#ff5030';
    ctx.lineWidth = 4;
    ctx.strokeRect(40, 76, 48, 16);
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(40 + i * 12, 76); ctx.lineTo(40 + i * 12, 92);
      ctx.stroke();
    }
  });
}

/** Tool badge texture: two-letter mark on dark screen. */
export function faceToolMark(mark: string): THREE.CanvasTexture {
  return makeCanvas((ctx) => {
    ctx.font = 'bold 52px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff9a3c';
    ctx.shadowColor = '#e87722';
    ctx.shadowBlur = 14;
    ctx.fillText(mark, 64, 66);
  });
}
