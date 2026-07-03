// Level world: parses ASCII tilemaps into collision data + instanced voxel
// meshes, and handles the "liberation" recolor when a tool is rescued.

import * as THREE from 'three';
import { C, TILE } from './const';
import type { LevelDef } from './levels';

export const enum Tile {
  Empty = 0,
  Solid = 1,
  OneWay = 2,
  Hazard = 3,
  Paperwork = 4,   // hurts on touch; refactor beam converts to Refactored
  Refactored = 5,  // safe solid platform
}

export interface EntitySpawn {
  kind: 'player' | 'golem' | 'architect' | 'secbot' | 'wraith' | 'tool' | 'exit' | 'checkpoint' | 'sign' | 'coffee';
  x: number;
  y: number;
  signIndex?: number;
}

interface TileInstance {
  index: number; // instance index in the InstancedMesh
  x: number;
  y: number;
  baseColor: THREE.Color;
}

export class World {
  width = 0;
  height = 0;
  grid: Tile[][] = []; // [y][x], y=0 at bottom
  spawns: EntitySpawn[] = [];
  blocks!: THREE.InstancedMesh;
  private instances: TileInstance[] = [];
  private tileToInstance = new Map<number, TileInstance>();
  group = new THREE.Group();
  liberatedZones: { x: number; y: number; r: number }[] = [];
  private refactors: {
    timer: number;
    original: { x: number; y: number }[];
    bridge: { x: number; y: number }[];
    instances: TileInstance[];
  }[] = [];
  onPaperworkRevert: ((x: number, y: number) => void) | null = null;

  constructor(def: LevelDef) {
    this.parse(def);
    this.buildMeshes(def);
  }

  private key(x: number, y: number): number { return y * this.width + x; }

  private parse(def: LevelDef): void {
    const rows = def.rows;
    this.height = rows.length;
    this.width = Math.max(...rows.map((r) => r.length));
    this.grid = Array.from({ length: this.height }, () => new Array<Tile>(this.width).fill(Tile.Empty));
    let signIndex = 0;
    for (let ry = 0; ry < rows.length; ry++) {
      const y = this.height - 1 - ry; // rows listed top-to-bottom
      const row = rows[ry];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        switch (ch) {
          case '#': this.grid[y][x] = Tile.Solid; break;
          case '=': this.grid[y][x] = Tile.OneWay; break;
          case '^': this.grid[y][x] = Tile.Hazard; break;
          case '%': this.grid[y][x] = Tile.Paperwork; break;
          case 'S': this.spawns.push({ kind: 'player', x, y }); break;
          case 'E': this.spawns.push({ kind: 'exit', x, y }); break;
          case 'C': this.spawns.push({ kind: 'checkpoint', x, y }); break;
          case 'T': this.spawns.push({ kind: 'tool', x, y }); break;
          case 'G': this.spawns.push({ kind: 'golem', x, y }); break;
          case 'A': this.spawns.push({ kind: 'architect', x, y }); break;
          case 'B': this.spawns.push({ kind: 'secbot', x, y }); break;
          case 'W': this.spawns.push({ kind: 'wraith', x, y }); break;
          case '+': this.spawns.push({ kind: 'coffee', x, y }); break;
          case '!': this.spawns.push({ kind: 'sign', x, y, signIndex: signIndex++ }); break;
        }
      }
    }
  }

  tileAt(x: number, y: number): Tile {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    if (tx < 0 || tx >= this.width) return Tile.Solid; // walls at level edges
    if (ty < 0) return Tile.Empty; // fall out of world
    if (ty >= this.height) return Tile.Empty;
    return this.grid[ty][tx];
  }

  isSolid(t: Tile): boolean {
    return t === Tile.Solid || t === Tile.Paperwork || t === Tile.Refactored;
  }

  /**
   * Refactor Beam hit: flood-fill the connected paperwork group at (tx,ty),
   * dissolve it, and rebuild it as a flat refactored bridge extending from the
   * hit point in `dir` at row `ty`. Blockers become infrastructure.
   * Returns the new bridge tile coordinates (for particle bursts).
   */
  refactorGroup(tx: number, ty: number, dir: number): { x: number; y: number }[] {
    if (this.grid[ty]?.[tx] !== Tile.Paperwork) return [];

    // flood fill the paperwork group
    const group: { x: number; y: number }[] = [];
    const seen = new Set<number>();
    const stack = [[tx, ty]];
    while (stack.length && group.length < 40) {
      const [x, y] = stack.pop()!;
      const k = this.key(x, y);
      if (seen.has(k)) continue;
      seen.add(k);
      if (this.grid[y]?.[x] !== Tile.Paperwork) continue;
      group.push({ x, y });
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }

    // remove group tiles from the grid; collect their render instances
    const freed: TileInstance[] = [];
    for (const g of group) {
      this.grid[g.y][g.x] = Tile.Empty;
      const inst = this.tileToInstance.get(this.key(g.x, g.y));
      if (inst) {
        freed.push(inst);
        this.tileToInstance.delete(this.key(g.x, g.y));
      }
    }

    // lay the bridge: same row as the hit, marching in `dir`
    const bridge: { x: number; y: number }[] = [];
    let bx = tx;
    for (let i = 0; i < group.length; i++) {
      if (bx < 0 || bx >= this.width) break;
      const t = this.grid[ty][bx];
      if (t === Tile.Solid || t === Tile.Refactored) break;
      this.grid[ty][bx] = Tile.Refactored;
      bridge.push({ x: bx, y: ty });
      bx += dir;
    }

    // re-point freed instances at the bridge tiles; hide leftovers
    const m = new THREE.Matrix4();
    const warm = new THREE.Color(C.refactored);
    freed.forEach((inst, i) => {
      if (i < bridge.length) {
        const b = bridge[i];
        m.setPosition(b.x + 0.5, b.y + 0.5, 0);
        this.blocks.setMatrixAt(inst.index, m);
        this.blocks.setColorAt(inst.index, warm);
        inst.x = b.x; inst.y = b.y;
        inst.baseColor = warm.clone();
        this.tileToInstance.set(this.key(b.x, b.y), inst);
      } else {
        m.makeScale(0.001, 0.001, 0.001).setPosition(0, -999, 0);
        this.blocks.setMatrixAt(inst.index, m);
      }
    });
    this.blocks.instanceMatrix.needsUpdate = true;
    if (this.blocks.instanceColor) this.blocks.instanceColor.needsUpdate = true;

    // Refactored infrastructure is temporary. The paperwork reasserts itself.
    this.refactors.push({ timer: 8, original: group, bridge, instances: freed });
    return bridge;
  }

  /** Tick bridge timers; expired bridges revert to the original paperwork.
   *  `avoid` (the player's AABB) postpones a revert that would entomb them. */
  update(dt: number, avoid?: { x: number; y: number; w: number; h: number }): void {
    for (let i = this.refactors.length - 1; i >= 0; i--) {
      const rf = this.refactors[i];
      rf.timer -= dt;
      if (rf.timer > 0) continue;
      if (avoid && rf.original.some((o) =>
        o.x + 1 > avoid.x - avoid.w / 2 && o.x < avoid.x + avoid.w / 2 &&
        o.y + 1 > avoid.y && o.y < avoid.y + avoid.h)) {
        rf.timer = 0.5;
        continue;
      }
      this.refactors.splice(i, 1);
      // clear bridge tiles (only if still ours)
      for (const b of rf.bridge) {
        if (this.grid[b.y][b.x] === Tile.Refactored) this.grid[b.y][b.x] = Tile.Empty;
        this.tileToInstance.delete(this.key(b.x, b.y));
      }
      // restore the paperwork formation
      const m = new THREE.Matrix4();
      const col = new THREE.Color();
      rf.original.forEach((o, j) => {
        this.grid[o.y][o.x] = Tile.Paperwork;
        const inst = rf.instances[j];
        if (inst) {
          m.identity().setPosition(o.x + 0.5, o.y + 0.5, 0);
          this.blocks.setMatrixAt(inst.index, m);
          col.setHex(C.paperwork).offsetHSL(0, 0, ((o.x * 7 + o.y * 13) % 5) * 0.015 - 0.03);
          this.blocks.setColorAt(inst.index, col);
          inst.x = o.x; inst.y = o.y;
          inst.baseColor = col.clone();
          this.tileToInstance.set(this.key(o.x, o.y), inst);
        }
      });
      this.blocks.instanceMatrix.needsUpdate = true;
      if (this.blocks.instanceColor) this.blocks.instanceColor.needsUpdate = true;
      const first = rf.original[0];
      if (first) this.onPaperworkRevert?.(first.x + 0.5, first.y + 0.5);
    }
  }

  private buildMeshes(def: LevelDef): void {
    // Count block-rendered tiles
    const blockTiles: { x: number; y: number; t: Tile }[] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const t = this.grid[y][x];
        if (t === Tile.Solid || t === Tile.Paperwork) blockTiles.push({ x, y, t });
      }
    }

    const geo = new THREE.BoxGeometry(TILE, TILE, TILE);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.blocks = new THREE.InstancedMesh(geo, mat, blockTiles.length);
    this.blocks.receiveShadow = true;
    this.blocks.castShadow = true;

    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    blockTiles.forEach(({ x, y, t }, i) => {
      m.setPosition(x + 0.5, y + 0.5, 0);
      this.blocks.setMatrixAt(i, m);
      if (t === Tile.Paperwork) {
        col.setHex(C.paperwork);
        // paper stacks get slight per-tile tint variation
        col.offsetHSL(0, 0, ((x * 7 + y * 13) % 5) * 0.015 - 0.03);
      } else {
        const isTop = y + 1 >= this.height || !this.isSolid(this.grid[y + 1]?.[x] ?? Tile.Empty);
        col.setHex(isTop ? C.officeFloor : C.officeWall);
        col.offsetHSL(0, 0, ((x * 3 + y * 5) % 7) * 0.01 - 0.03);
        if (def.accentTiles) col.lerp(new THREE.Color(def.accentTiles), 0.12);
      }
      this.blocks.setColorAt(i, col);
      const inst: TileInstance = { index: i, x, y, baseColor: col.clone() };
      this.instances.push(inst);
      this.tileToInstance.set(this.key(x, y), inst);
    });
    this.group.add(this.blocks);

    // One-way platforms: thin desks
    const oneWayMat = new THREE.MeshLambertMaterial({ color: 0x7a7266 });
    const oneWayGeo = new THREE.BoxGeometry(TILE, 0.22, TILE * 0.9);
    const oneWays: THREE.Vector3[] = [];
    for (let y = 0; y < this.height; y++)
      for (let x = 0; x < this.width; x++)
        if (this.grid[y][x] === Tile.OneWay) oneWays.push(new THREE.Vector3(x + 0.5, y + 0.89, 0));
    if (oneWays.length) {
      const im = new THREE.InstancedMesh(oneWayGeo, oneWayMat, oneWays.length);
      oneWays.forEach((p, i) => { m.setPosition(p.x, p.y, p.z); im.setMatrixAt(i, m); });
      im.castShadow = true;
      this.group.add(im);
    }

    // Hazards: shredder teeth
    const hazMat = new THREE.MeshLambertMaterial({ color: C.grayDark, emissive: C.danger, emissiveIntensity: 0.35 });
    const hazGeo = new THREE.ConeGeometry(0.16, 0.5, 4);
    const hazards: THREE.Vector3[] = [];
    for (let y = 0; y < this.height; y++)
      for (let x = 0; x < this.width; x++)
        if (this.grid[y][x] === Tile.Hazard) hazards.push(new THREE.Vector3(x, y, 0));
    if (hazards.length) {
      const im = new THREE.InstancedMesh(hazGeo, hazMat, hazards.length * 3);
      let i = 0;
      for (const p of hazards) {
        for (let k = 0; k < 3; k++) {
          m.setPosition(p.x + 0.2 + k * 0.3, p.y + 0.25, 0);
          im.setMatrixAt(i++, m);
        }
      }
      this.group.add(im);
    }

    this.buildBackdrop(def);
  }

  /** Parallax office backdrop: cubicle silhouettes, fluorescent strips, back wall. */
  private buildBackdrop(def: LevelDef): void {
    const w = this.width;
    const h = Math.max(this.height, 14);

    // Back wall
    const wallMat = new THREE.MeshLambertMaterial({ color: def.wallColor ?? 0x716c61 });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.5, h * 3), wallMat);
    wall.position.set(w / 2, h / 2, -8);
    this.group.add(wall);

    // Foundation slab below the floor line — gives the office a base so the
    // area under the ground doesn't read as void (pits still read as pits).
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(w + 30, 8, 3),
      new THREE.MeshLambertMaterial({ color: 0x59554c })
    );
    slab.position.set(w / 2, -4.2, -1.8);
    this.group.add(slab);

    // Cubicle silhouette rows (two depths for parallax feel)
    const rows: { z: number; color: number; step: number; hmin: number; hvar: number }[] = [
      { z: -6.5, color: 0x615c52, step: 4, hmin: 2, hvar: 3 },
      { z: -4, color: 0x565247, step: 3, hmin: 1.2, hvar: 2 },
    ];
    for (const r of rows) {
      const boxes: THREE.Matrix4[] = [];
      const rnd = (n: number) => ((Math.sin(n * 127.1) * 43758.5453) % 1 + 1) % 1;
      for (let x = 0; x < w; x += r.step) {
        const bh = r.hmin + rnd(x + r.z) * r.hvar;
        const bw = r.step * (0.5 + rnd(x * 2) * 0.45);
        const mm = new THREE.Matrix4()
          .makeScale(bw, bh, 1.2)
          .setPosition(x + bw / 2, bh / 2, r.z);
        boxes.push(mm);
      }
      const im = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshLambertMaterial({ color: r.color }),
        boxes.length
      );
      boxes.forEach((mm, i) => im.setMatrixAt(i, mm));
      this.group.add(im);
    }

    // Fluorescent light strips along the ceiling line
    const stripMat = new THREE.MeshBasicMaterial({ color: C.fluor });
    const stripGeo = new THREE.BoxGeometry(1.6, 0.1, 0.5);
    const count = Math.floor(w / 5);
    if (count > 0) {
      const im = new THREE.InstancedMesh(stripGeo, stripMat, count);
      const m = new THREE.Matrix4();
      for (let i = 0; i < count; i++) {
        m.setPosition(2.5 + i * 5, h - 0.6, -2);
        im.setMatrixAt(i, m);
      }
      this.group.add(im);
    }
  }

  /** Recolor tiles within radius of (cx, cy) to liberated warm tones. */
  liberate(cx: number, cy: number, radius: number): void {
    this.liberatedZones.push({ x: cx, y: cy, r: radius });
    const warm = new THREE.Color(C.liberated);
    const tmp = new THREE.Color();
    for (const inst of this.instances) {
      const d = Math.hypot(inst.x + 0.5 - cx, inst.y + 0.5 - cy);
      if (d > radius) continue;
      const t = Math.max(0.25, 1 - d / radius);
      tmp.copy(inst.baseColor).lerp(warm, t * 0.85);
      this.blocks.setColorAt(inst.index, tmp);
    }
    if (this.blocks.instanceColor) this.blocks.instanceColor.needsUpdate = true;
  }
}
