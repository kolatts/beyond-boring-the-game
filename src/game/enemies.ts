// Enemy roster. All enemies share the stomp contract: if the player lands on
// the top of their hitbox while falling, `stomp()` is called — 80s rules.

import * as THREE from 'three';
import { C } from './const';
import { Tile, type World } from './world';
import type { GameCtx, Projectile } from './ctx';
import * as models from '../gfx/models';
import { faceKO } from '../gfx/faces';

export interface Enemy {
  x: number; y: number; w: number; h: number;
  alive: boolean;
  mesh: THREE.Object3D;
  /** true if the enemy damages the player on body contact */
  hostileContact: boolean;
  update(dt: number, ctx: GameCtx): void;
  /** returns true if the stomp connected (player should bounce) */
  stomp(ctx: GameCtx): boolean;
}

function groundY(world: World, x: number, y: number): number {
  // snap an entity down to the floor below (x,y)
  let ty = Math.floor(y);
  while (ty > 0 && !world.isSolid(world.grid[ty - 1]?.[Math.floor(x)] ?? Tile.Empty)) ty--;
  return ty;
}

abstract class Walker implements Enemy {
  x: number; y: number;
  abstract w: number;
  abstract h: number;
  alive = true;
  abstract mesh: THREE.Object3D;
  hostileContact = true;
  protected dir = -1;
  protected speed = 1.4;

  constructor(x: number, y: number) {
    this.x = x + 0.5;
    this.y = y;
  }

  protected patrol(dt: number, world: World): void {
    const nx = this.x + this.dir * this.speed * dt;
    const aheadX = nx + this.dir * this.w * 0.5;
    const wallAhead = world.isSolid(world.tileAt(aheadX, this.y + 0.5));
    const floorAhead = world.isSolid(world.tileAt(aheadX, this.y - 0.5)) ||
      world.tileAt(aheadX, this.y - 0.5) === Tile.OneWay;
    if (wallAhead || !floorAhead) {
      this.dir *= -1;
    } else {
      this.x = nx;
    }
    this.mesh.position.set(this.x, this.y, 0);
    this.mesh.rotation.y = this.dir === 1 ? 0.3 : Math.PI - 0.3;
  }

  abstract update(dt: number, ctx: GameCtx): void;
  abstract stomp(ctx: GameCtx): boolean;
}

/** Paperwork Golem — takes 2 stomps; regenerates if you walk away mid-process. */
export class Golem extends Walker {
  w = 0.85; h = 1.5;
  mesh: THREE.Group;
  private stage = 0; // 0 = whole, 1 = squashed once
  private regenTimer = 0;
  private koTimer = 0;

  constructor(x: number, y: number, world: World) {
    super(x, y);
    this.y = groundY(world, this.x, y);
    this.speed = 1.1;
    this.mesh = models.buildGolem();
    this.mesh.position.set(this.x, this.y, 0);
  }

  update(dt: number, ctx: GameCtx): void {
    if (!this.alive) {
      this.koTimer -= dt;
      this.mesh.scale.y = Math.max(0.05, this.mesh.scale.y - dt * 2);
      this.mesh.position.y = this.y;
      if (this.koTimer <= 0) this.mesh.visible = false;
      return;
    }
    if (this.stage === 1) {
      this.regenTimer -= dt;
      if (this.regenTimer <= 0) {
        this.stage = 0;
        this.h = 1.5;
        this.mesh.scale.y = 1;
        ctx.particles.burst(this.x, this.y + 1, 8, C.paperwork, { speed: 2, up: 2 });
        ctx.toast('THE PAPERWORK REGENERATED');
      }
    }
    this.patrol(dt, ctx.world);
    // shamble
    this.mesh.rotation.z = Math.sin(ctx.elapsed * 6) * 0.05;
  }

  stomp(ctx: GameCtx): boolean {
    if (!this.alive) return false;
    if (this.stage === 0) {
      this.stage = 1;
      this.regenTimer = 7;
      this.h = 0.9;
      this.mesh.scale.y = 0.55;
      ctx.particles.burst(this.x, this.y + 1, 14, C.paperwork, { speed: 5, up: 4 });
    } else {
      this.alive = false;
      this.koTimer = 1.2;
      this.hostileContact = false;
      ctx.particles.burst(this.x, this.y + 0.8, 22, C.paperwork, { speed: 7, up: 5 });
      const head = this.mesh.getObjectByName('head');
      if (head) {
        const screen = head.children[1] as THREE.Mesh;
        (screen.material as THREE.MeshBasicMaterial).map = faceKO();
      }
    }
    return true;
  }
}

/** Enterprise Architect Elite — patrols and lobs Vendor Recommendations. */
export class Architect extends Walker {
  w = 0.6; h = 1.55;
  mesh: THREE.Group;
  private throwTimer = 2 + Math.random() * 1.5;

  constructor(x: number, y: number, world: World) {
    super(x, y);
    this.y = groundY(world, this.x, y);
    this.speed = 1.8;
    this.mesh = models.buildArchitect();
    this.mesh.position.set(this.x, this.y, 0);
  }

  update(dt: number, ctx: GameCtx): void {
    if (!this.alive) return;
    this.patrol(dt, ctx.world);
    this.throwTimer -= dt;
    const dx = ctx.player.x - this.x;
    if (this.throwTimer <= 0 && Math.abs(dx) < 11 && Math.abs(ctx.player.cy - this.y) < 5) {
      this.throwTimer = 2.6 + Math.random();
      this.dir = Math.sign(dx) || 1;
      ctx.addProjectile(makeBinder(this.x, this.y + 1.4, Math.sign(dx) * 5.5, 6));
    }
  }

  stomp(ctx: GameCtx): boolean {
    if (!this.alive) return false;
    this.alive = false;
    this.hostileContact = false;
    ctx.particles.burst(this.x, this.y + 1, 18, 0x8d897c, { speed: 6, up: 4 });
    ctx.toast('VENDOR RELATIONSHIP TERMINATED');
    const head = this.mesh.getObjectByName('head');
    if (head) (head.children[1] as THREE.Mesh && ((head.children[1] as THREE.Mesh).material as THREE.MeshBasicMaterial)).map = faceKO();
    this.mesh.rotation.z = 1.4;
    this.mesh.position.y = this.y + 0.2;
    return true;
  }
}

/** Security/Compliance Bot — an ability gate. Solid wall + field; dash through it. */
export class SecurityBot implements Enemy {
  x: number; y: number;
  w = 1.1; h = 2.4;
  alive = true;
  mesh: THREE.Group;
  hostileContact = true;
  private field: THREE.Mesh;

  constructor(x: number, y: number, world: World) {
    this.x = x + 0.5;
    this.y = groundY(world, this.x, y);
    this.mesh = models.buildSecurityBot();
    this.mesh.position.set(this.x, this.y, 0);
    const fieldMat = new THREE.MeshBasicMaterial({
      color: 0xff4030, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide,
    });
    this.field = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 12), fieldMat);
    this.field.position.set(0, 6, 0);
    this.mesh.add(this.field);
  }

  update(dt: number, ctx: GameCtx): void {
    if (!this.alive) {
      this.mesh.rotation.z += (1.5 - this.mesh.rotation.z) * dt * 6;
      return;
    }
    void dt;
    const p = ctx.player;
    const dx = p.x - this.x;
    // The field: blocks everything except a dashing player.
    if (Math.abs(dx) < this.w / 2 + 0.3 && p.dashTime <= 0) {
      // push player out
      const push = Math.sign(dx) || 1;
      p.x = this.x + push * (this.w / 2 + 0.31);
      if (Math.abs(p.vx) > 2) p.vx = push * 2;
    }
    if (Math.abs(dx) < this.w / 2 + 0.35 && p.dashTime > 0 && this.alive) {
      // dashed through — knocked out
      this.alive = false;
      this.hostileContact = false;
      this.field.visible = false;
      ctx.particles.burst(this.x, this.y + 1.5, 26, 0xff5030, { speed: 8, up: 5 });
      ctx.shake(0.3);
      ctx.toast('ACCESS: GRANTED (FORCIBLY)');
      const head = this.mesh.getObjectByName('head');
      if (head) ((head.children[1] as THREE.Mesh).material as THREE.MeshBasicMaterial).map = faceKO();
    }
    // menacing hum
    this.field.material = this.field.material; // no-op, field pulses via opacity
    (this.field.material as THREE.MeshBasicMaterial).opacity = 0.12 + Math.sin(ctx.elapsed * 5) * 0.05;
  }

  stomp(): boolean { return false; } // helmet. no stomping compliance.
}

/** Meeting Wraith — doesn't hurt; drains your speed. Stomp to disperse. */
export class Wraith implements Enemy {
  x: number; y: number;
  w = 0.8; h = 1.4;
  alive = true;
  mesh: THREE.Group;
  hostileContact = false;
  private baseX: number;
  private baseY: number;
  private t = Math.random() * 10;

  constructor(x: number, y: number) {
    this.x = this.baseX = x + 0.5;
    this.y = this.baseY = y + 0.6;
    this.mesh = models.buildWraith();
  }

  update(dt: number, ctx: GameCtx): void {
    if (!this.alive) return;
    this.t += dt;
    // drift lazily toward the player, like someone "just looping you in"
    const dx = ctx.player.x - this.baseX;
    if (Math.abs(dx) < 7) this.baseX += Math.sign(dx) * dt * 0.6;
    this.x = this.baseX + Math.sin(this.t * 1.3) * 0.8;
    this.y = this.baseY + Math.sin(this.t * 2.1) * 0.35;
    this.mesh.position.set(this.x, this.y, 0);
    this.mesh.rotation.y = Math.sin(this.t) * 0.4;
  }

  stomp(ctx: GameCtx): boolean {
    if (!this.alive) return false;
    this.alive = false;
    this.mesh.visible = false;
    ctx.particles.burst(this.x, this.y + 0.7, 20, 0x8d897c, { speed: 5, up: 3, life: 0.9 });
    ctx.toast('MEETING DECLINED');
    return true;
  }
}

/** Vendor Recommendation — an arcing binder that matches nothing you need. */
export function makeBinder(x: number, y: number, vx: number, vy: number): Projectile {
  const mesh = models.buildBinderProjectile();
  mesh.position.set(x, y, 0);
  let px = x, py = y, pvx = vx, pvy = vy;
  return {
    mesh, hostile: true, x, y, radius: 0.28,
    update(dt: number, ctx: GameCtx): boolean {
      pvy -= 16 * dt;
      px += pvx * dt;
      py += pvy * dt;
      this.x = px; this.y = py;
      mesh.position.set(px, py, 0);
      mesh.rotation.z += dt * 8;
      if (py < -4 || ctx.world.isSolid(ctx.world.tileAt(px, py))) {
        ctx.particles.burst(px, py, 5, C.paperwork, { speed: 2, up: 1.5, life: 0.4 });
        return false;
      }
      return true;
    },
  };
}

/** Refactor Beam bolt — flies flat, converts the first paperwork it hits. */
export function makeBeamBolt(x: number, y: number, dir: number): Projectile {
  const mesh = models.buildBeamBolt();
  mesh.position.set(x, y, 0);
  let px = x;
  let traveled = 0;
  return {
    mesh, hostile: false, x, y, radius: 0.2,
    update(dt: number, ctx: GameCtx): boolean {
      const step = dir * 22 * dt;
      px += step;
      traveled += Math.abs(step);
      this.x = px;
      mesh.position.set(px, y, 0);
      ctx.particles.burst(px, y, 1, C.orangeBright, { speed: 0.5, up: 0.2, life: 0.25, scale: 0.7 });
      const t = ctx.world.tileAt(px + dir * 0.3, y);
      if (t === Tile.Paperwork) {
        const tx = Math.floor(px + dir * 0.3);
        const ty = Math.floor(y);
        const converted = ctx.world.refactorGroup(tx, ty, dir);
        for (const c of converted) ctx.particles.burst(c.x + 0.5, c.y + 0.5, 4, C.orange, { speed: 3, up: 2 });
        ctx.shake(0.15);
        ctx.toast('PAPERWORK → INFRASTRUCTURE');
        return false;
      }
      if (ctx.world.isSolid(t) || traveled > 12) {
        ctx.particles.burst(px, y, 4, C.orangeBright, { speed: 2, up: 1, life: 0.3 });
        return false;
      }
      return true;
    },
  };
}
