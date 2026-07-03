// Voxel character + prop builders. Everything is boxes — faithful to the
// art direction: CRT-screen heads, cream/charcoal bodies, orange bobble antennas.

import * as THREE from 'three';
import { C } from '../game/const';
import * as faces from './faces';

const box = (w: number, h: number, d: number, color: number, opts?: { emissive?: number; flat?: boolean }) => {
  const mat = new THREE.MeshLambertMaterial({ color, emissive: opts?.emissive ?? 0x000000 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = true;
  return m;
};

/** Head with screen face on the front (+z). */
function screenHead(w: number, h: number, d: number, shellColor: number, face: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const shell = box(w, h, d, shellColor);
  g.add(shell);
  const screenMat = new THREE.MeshBasicMaterial({ map: face });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.82, h * 0.78), screenMat);
  screen.position.z = d / 2 + 0.012;
  g.add(screen);
  return g;
}

function antenna(color: number = C.orange, stemH = 0.16): THREE.Group {
  const g = new THREE.Group();
  const stem = box(0.05, stemH, 0.05, C.grayDark);
  stem.position.y = stemH / 2;
  const bobbleMat = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.45 });
  const bobble = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), bobbleMat);
  bobble.position.y = stemH + 0.07;
  g.add(stem, bobble);
  return g;
}

export interface RobotRig {
  group: THREE.Group;
  head: THREE.Group;
  body: THREE.Mesh;
  armL: THREE.Mesh;
  armR: THREE.Mesh;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  faceScreen: THREE.Mesh;
  height: number;
}

/** BRILLIANT — the player. Cream body, charcoal joints, orange chest sigil,
 *  starburst-eyed CRT head, orange antenna. ~1.35 units tall. */
export function buildBrilliant(): RobotRig {
  const group = new THREE.Group();

  const legL = box(0.2, 0.34, 0.24, C.grayDark);
  const legR = legL.clone() as THREE.Mesh;
  legL.position.set(-0.15, 0.17, 0);
  legR.position.set(0.15, 0.17, 0);

  const body = box(0.56, 0.42, 0.4, C.paper);
  body.position.y = 0.55;
  const sigil = new THREE.Mesh(
    new THREE.CircleGeometry(0.1, 16),
    new THREE.MeshBasicMaterial({ color: C.orange })
  );
  sigil.position.set(0, 0, 0.205);
  body.add(sigil);

  const armL = box(0.16, 0.4, 0.2, C.paperDim);
  const armR = armL.clone() as THREE.Mesh;
  armL.position.set(-0.38, 0.62, 0);
  armR.position.set(0.38, 0.62, 0);
  // pivot arms from the shoulder
  armL.geometry.translate(0, -0.14, 0);
  armR.geometry.translate(0, -0.14, 0);

  const head = screenHead(0.66, 0.5, 0.5, C.paper, faces.faceBrilliant());
  head.position.y = 1.05;
  head.add(Object.assign(antenna(), { position: new THREE.Vector3(0, 0.25, 0) }));

  group.add(legL, legR, body, armL, armR, head);
  const faceScreen = head.children[1] as THREE.Mesh;
  return { group, head, body, armL, armR, legL, legR, faceScreen, height: 1.35 };
}

/** Paperwork Golem — a shambling stack of overstuffed binders. */
export function buildGolem(): THREE.Group {
  const g = new THREE.Group();
  const colors = [0xcfc9b8, 0xbdb7a4, 0xd8d2c2, 0xb2ab97];
  let y = 0;
  const heights = [0.28, 0.24, 0.26, 0.2];
  for (let i = 0; i < 4; i++) {
    const w = 0.9 - i * 0.1;
    const b = box(w, heights[i], 0.7 - i * 0.08, colors[i % colors.length]);
    b.position.y = y + heights[i] / 2;
    b.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.12;
    y += heights[i];
    g.add(b);
  }
  const head = screenHead(0.44, 0.34, 0.36, C.beige, faces.faceDeadpan('#d8d2c2', '#8a8578'));
  head.position.y = y + 0.18;
  head.name = 'head';
  g.add(head);
  return g;
}

/** Enterprise Architect Elite — tall, smug, carries a Vendor Recommendation. */
export function buildArchitect(): THREE.Group {
  const g = new THREE.Group();
  const legs = box(0.34, 0.5, 0.3, C.grayDark);
  legs.position.y = 0.25;
  const body = box(0.5, 0.55, 0.36, C.officeWallDark);
  body.position.y = 0.78;
  const tie = box(0.09, 0.3, 0.02, C.orange);
  tie.position.set(0, 0.05, 0.19);
  body.add(tie);
  const head = screenHead(0.5, 0.4, 0.4, C.beige, faces.faceArchitect());
  head.position.y = 1.28;
  head.name = 'head';
  const briefcase = box(0.3, 0.24, 0.1, 0x4a463e);
  briefcase.position.set(0.42, 0.55, 0);
  g.add(legs, body, head, briefcase);
  return g;
}

/** Security/Compliance Bot — a wall with a DENIED visor. Dash-only. */
export function buildSecurityBot(): THREE.Group {
  const g = new THREE.Group();
  const base = box(1.0, 1.7, 0.8, 0x5d5952);
  base.position.y = 0.85;
  const stripe = box(1.02, 0.18, 0.82, C.danger);
  stripe.position.y = 1.15;
  const head = screenHead(0.8, 0.5, 0.5, C.grayDark, faces.faceDenied());
  head.position.y = 2.0;
  head.name = 'head';
  const shoulderL = box(0.24, 0.5, 0.5, C.grayDark);
  shoulderL.position.set(-0.62, 1.4, 0);
  const shoulderR = shoulderL.clone() as THREE.Mesh;
  shoulderR.position.x = 0.62;
  g.add(base, stripe, head, shoulderL, shoulderR);
  return g;
}

/** Meeting Wraith — translucent drifting time-thief. */
export function buildWraith(): THREE.Group {
  const g = new THREE.Group();
  const robeMat = new THREE.MeshLambertMaterial({
    color: 0x6e6a60, transparent: true, opacity: 0.72,
  });
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 6), robeMat);
  robe.position.y = 0.5;
  robe.rotation.x = Math.PI; // point down, wide at top
  const head = screenHead(0.5, 0.4, 0.4, 0x7d7970, faces.faceWraith());
  head.position.y = 1.15;
  head.name = 'head';
  const clock = box(0.22, 0.26, 0.06, C.paperDim);
  clock.position.set(0.32, 0.7, 0.1);
  g.add(robe, head, clock);
  return g;
}

/** Tool cage: charcoal bars around a glowing tool core. */
export function buildToolCage(mark: string): { group: THREE.Group; core: THREE.Mesh; bars: THREE.Group } {
  const group = new THREE.Group();
  const bars = new THREE.Group();
  const barMat = new THREE.MeshLambertMaterial({ color: 0x3a3730 });
  for (let i = 0; i <= 4; i++) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.7, 0.07), barMat);
    v.position.set(-0.6 + i * 0.3, 0.85, 0.45);
    const v2 = v.clone();
    v2.position.z = -0.45;
    bars.add(v, v2);
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 1.05), barMat);
  top.position.y = 1.7;
  const bottom = top.clone();
  bottom.position.y = 0.05;
  bars.add(top, bottom);

  const coreMat = new THREE.MeshBasicMaterial({ map: faces.faceToolMark(mark) });
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), coreMat);
  core.position.y = 0.85;

  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.1, 1.2),
    new THREE.MeshLambertMaterial({ color: C.grayDark })
  );
  plate.position.y = -0.02;

  group.add(bars, core, plate);
  return { group, core, bars };
}

/** Exit door: elevator doors with an orange EXIT lintel. */
export function buildExitDoor(): THREE.Group {
  const g = new THREE.Group();
  const frame = box(1.3, 2.3, 0.3, C.grayDark);
  frame.position.y = 1.15;
  const doorL = box(0.5, 1.9, 0.1, 0x7d7970);
  doorL.position.set(-0.27, 1.0, 0.14);
  const doorR = doorL.clone() as THREE.Mesh;
  doorR.position.x = 0.27;
  const seam = box(0.04, 1.9, 0.12, C.ink);
  seam.position.set(0, 1.0, 0.14);
  const lintel = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.28, 0.12),
    new THREE.MeshLambertMaterial({ color: C.ink, emissive: C.orange, emissiveIntensity: 0.9 })
  );
  lintel.position.set(0, 2.45, 0.1);
  g.add(frame, doorL, doorR, seam, lintel);
  return g;
}

/** Checkpoint: the sacred office coffee machine. */
export function buildCheckpoint(): { group: THREE.Group; lamp: THREE.Mesh } {
  const group = new THREE.Group();
  const machine = box(0.55, 0.9, 0.5, 0x4a463e);
  machine.position.y = 0.45;
  const panel = box(0.4, 0.2, 0.04, C.screen);
  panel.position.set(0, 0.72, 0.26);
  const lampMat = new THREE.MeshLambertMaterial({ color: 0x333, emissive: 0x222222 });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), lampMat);
  lamp.position.set(0, 1.0, 0.15);
  const cup = box(0.14, 0.12, 0.14, C.paper);
  cup.position.set(0, 0.36, 0.2);
  group.add(machine, panel, lamp, cup);
  return { group, lamp };
}

/** Compliance signage placard. */
export function buildSign(): THREE.Group {
  const g = new THREE.Group();
  const pole = box(0.08, 1.0, 0.08, C.grayDark);
  pole.position.y = 0.5;
  const plaque = box(0.85, 0.55, 0.06, C.paperDim);
  plaque.position.y = 1.2;
  const lines = new THREE.Mesh(
    new THREE.PlaneGeometry(0.65, 0.35),
    new THREE.MeshBasicMaterial({ map: signLinesTexture() })
  );
  lines.position.set(0, 1.2, 0.04);
  g.add(pole, plaque, lines);
  return g;
}

let _signTex: THREE.CanvasTexture | null = null;
function signLinesTexture(): THREE.CanvasTexture {
  if (_signTex) return _signTex;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d8d2c2';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 14px Consolas, monospace';
  ctx.fillText('NOTICE', 8, 18);
  ctx.fillStyle = '#55524a';
  for (let i = 0; i < 3; i++) ctx.fillRect(8, 28 + i * 10, 112 - i * 30, 4);
  _signTex = new THREE.CanvasTexture(c);
  _signTex.colorSpace = THREE.SRGBColorSpace;
  return _signTex;
}

/** Coffee pickup (heals 1 integrity). */
export function buildCoffee(): THREE.Group {
  const g = new THREE.Group();
  const cupMat = new THREE.MeshLambertMaterial({ color: C.paper, emissive: 0x554433, emissiveIntensity: 0.25 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.3, 10), cupMat);
  cup.position.y = 0.15;
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.05, 10),
    new THREE.MeshLambertMaterial({ color: C.orange })
  );
  lid.position.y = 0.32;
  g.add(cup, lid);
  return g;
}

/** Vendor Recommendation projectile — a spinning beige binder. */
export function buildBinderProjectile(): THREE.Mesh {
  const m = box(0.32, 0.24, 0.08, C.paperDim);
  (m.material as THREE.MeshLambertMaterial).emissive = new THREE.Color(0x443322);
  return m;
}

/** Refactor beam bolt. */
export function buildBeamBolt(): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({ color: C.orangeBright });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.14), mat);
  return m;
}

/** CAB silhouette — a faceless voting shadow behind a long table. */
export function buildSilhouette(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0x2c2a26 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.3), mat);
  body.position.y = 0.35;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.28), mat);
  head.position.y = 0.9;
  g.add(body, head);
  return g;
}

/** The Steering Committee overlord — a fused tower of chairs and quarterly reports. */
export function buildOverlord(): { group: THREE.Group; head: THREE.Group; core: THREE.Mesh } {
  const group = new THREE.Group();
  const base = box(2.6, 1.0, 1.6, 0x4a463e);
  base.position.y = 0.5;
  const mid = box(2.1, 1.2, 1.3, 0x5d5952);
  mid.position.y = 1.6;
  const chest = box(1.7, 1.0, 1.1, 0x6e6a60);
  chest.position.y = 2.7;
  const coreMat = new THREE.MeshLambertMaterial({ color: C.ink, emissive: C.danger, emissiveIntensity: 0.8 });
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.2), coreMat);
  core.position.set(0, 2.7, 0.58);
  const shoulderL = box(0.7, 0.7, 1.0, 0x4a463e);
  shoulderL.position.set(-1.35, 3.0, 0);
  const shoulderR = shoulderL.clone() as THREE.Mesh;
  shoulderR.position.x = 1.35;
  const head = screenHead(1.1, 0.85, 0.85, C.grayDark, faces.faceOverlord());
  head.position.y = 3.9;
  head.add(Object.assign(antenna(C.danger, 0.2), { position: new THREE.Vector3(0, 0.44, 0) }));
  group.add(base, mid, chest, core, shoulderL, shoulderR, head);
  return { group, head, core };
}
