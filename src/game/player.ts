// BRILLIANT — the player. Position is the feet-center. AABB vs. tile grid,
// tuned for 80s-platformer feel: coyote time, jump buffer, stomp bounces.

import * as THREE from 'three';
import {
  AIR_ACCEL, COYOTE_TIME, DASH_COOLDOWN, DASH_SPEED, DASH_TIME,
  DOUBLE_JUMP_VEL, FRICTION, GRAVITY, HURT_ITIME, JUMP_BUFFER, JUMP_VEL,
  MAX_FALL, MAX_HP, RUN_ACCEL, RUN_SPEED, C,
} from './const';
import { buildBrilliant, type RobotRig } from '../gfx/models';
import { faceBrilliant, faceBrilliantHurt } from '../gfx/faces';
import { Tile, type World } from './world';
import type { InputState } from '../input';
import type { GameCtx } from './ctx';

const W = 0.56;
const H = 1.3;

export class Player {
  x = 2; y = 3;
  vx = 0; vy = 0;
  hp = MAX_HP;
  grounded = false;
  facing = 1;
  dead = false;

  private coyote = 0;
  private jumpBuf = 0;
  private jumpsUsed = 0;
  private iTime = 0;
  dashTime = 0;
  private dashCd = 0;
  private slowFactor = 1;
  private landSquash = 0;
  private runPhase = 0;
  private wasFalling = 0;

  rig: RobotRig;
  private faceNormal: THREE.Texture;
  private faceHurt: THREE.Texture;
  onHurt: ((hp: number) => void) | null = null;
  onDeath: (() => void) | null = null;

  constructor() {
    this.rig = buildBrilliant();
    this.faceNormal = faceBrilliant();
    this.faceHurt = faceBrilliantHurt();
  }

  get mesh(): THREE.Group { return this.rig.group; }
  get cx(): number { return this.x; }
  get cy(): number { return this.y + H / 2; }
  get invulnerable(): boolean { return this.iTime > 0 || this.dashTime > 0; }

  setSlow(f: number): void { this.slowFactor = f; }

  spawnAt(x: number, y: number): void {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.dead = false;
    this.dashTime = 0;
    this.iTime = 1.2;
    this.mesh.position.set(x, y, 0);
  }

  update(dt: number, input: InputState, world: World, ctx: GameCtx): void {
    if (this.dead) return;

    this.coyote -= dt;
    this.jumpBuf -= dt;
    this.iTime -= dt;
    this.dashCd -= dt;
    this.landSquash = Math.max(0, this.landSquash - dt * 4);

    const canDouble = ctx.abilities.has('copilot');
    const canDash = ctx.abilities.has('claude');

    // ── Dash ──
    if (input.dashPressed && canDash && this.dashCd <= 0 && this.dashTime <= 0) {
      this.dashTime = DASH_TIME;
      this.dashCd = DASH_COOLDOWN;
      this.vy = 0;
      ctx.particles.burst(this.x, this.cy, 10, C.orangeBright, { speed: 3, up: 1, life: 0.4 });
      ctx.shake(0.12);
    }

    if (this.dashTime > 0) {
      this.dashTime -= dt;
      this.vx = this.facing * DASH_SPEED;
      this.vy = 0;
      if (Math.random() < 0.6) ctx.particles.burst(this.x - this.facing * 0.4, this.cy, 1, C.orange, { speed: 1, up: 0.5, life: 0.3 });
    } else {
      // ── Horizontal ──
      const maxSpeed = RUN_SPEED * this.slowFactor;
      const accel = this.grounded ? RUN_ACCEL : AIR_ACCEL;
      if (input.left && !input.right) {
        this.vx = Math.max(this.vx - accel * dt, -maxSpeed);
        this.facing = -1;
      } else if (input.right && !input.left) {
        this.vx = Math.min(this.vx + accel * dt, maxSpeed);
        this.facing = 1;
      } else {
        const f = FRICTION * dt * (this.grounded ? 1 : 0.35);
        if (Math.abs(this.vx) <= f) this.vx = 0;
        else this.vx -= Math.sign(this.vx) * f;
      }

      // ── Jump ──
      if (input.jumpPressed) this.jumpBuf = JUMP_BUFFER;
      if (this.jumpBuf > 0) {
        if (this.grounded || this.coyote > 0) {
          this.vy = JUMP_VEL;
          this.grounded = false;
          this.coyote = 0;
          this.jumpBuf = 0;
          this.jumpsUsed = 1;
          ctx.particles.burst(this.x, this.y, 5, 0xbbb6a8, { speed: 2, up: 1, life: 0.35 });
        } else if (canDouble && this.jumpsUsed === 1) {
          this.vy = DOUBLE_JUMP_VEL;
          this.jumpsUsed = 2;
          this.jumpBuf = 0;
          ctx.particles.burst(this.x, this.y + 0.2, 10, C.orangeBright, { speed: 3, up: 2, life: 0.45 });
        }
      }
      // variable jump height
      if (!input.jumpHeld && this.vy > 4) this.vy = 4;

      this.vy = Math.max(this.vy + GRAVITY * dt, MAX_FALL);
    }

    this.moveAndCollide(dt, world, ctx);

    // hazard tiles at feet
    const feetTile = world.tileAt(this.x, this.y + 0.1);
    if (feetTile === Tile.Hazard && this.iTime <= 0) this.hurt(ctx, this.x);

    // fell out of the world
    if (this.y < -6) {
      this.hurt(ctx, this.x, true);
    }

    this.animate(dt);
  }

  private aabbSolid(world: World, x: number, y: number, vyForOneWay = 0, prevFeet = 0): boolean {
    // sample corners of the box at feet position (x,y)
    const pts: [number, number][] = [
      [x - W / 2 + 0.02, y + 0.02], [x + W / 2 - 0.02, y + 0.02],
      [x - W / 2 + 0.02, y + H - 0.02], [x + W / 2 - 0.02, y + H - 0.02],
      [x - W / 2 + 0.02, y + H / 2], [x + W / 2 - 0.02, y + H / 2],
    ];
    for (const [px, py] of pts) {
      const t = world.tileAt(px, py);
      if (world.isSolid(t)) return true;
      if (t === Tile.OneWay && vyForOneWay < 0) {
        // one-way: only solid falling onto its top quarter, feet were above
        const top = Math.floor(py) + 0.9;
        if (py >= top - 0.25 && prevFeet >= top - 0.05 && py <= top + 0.15) return true;
      }
    }
    return false;
  }

  private moveAndCollide(dt: number, world: World, ctx: GameCtx): void {
    const prevFeet = this.y;

    // X axis
    let nx = this.x + this.vx * dt;
    if (this.aabbSolid(world, nx, this.y)) {
      const dir = Math.sign(this.vx);
      // step to wall
      while (!this.aabbSolid(world, this.x + dir * 0.02, this.y) && Math.abs(nx - this.x) > 0.02) this.x += dir * 0.02;
      this.paperworkCheck(world, ctx, this.x + dir * (W / 2 + 0.06), this.cy);
      this.vx = 0;
      nx = this.x;
    }
    this.x = nx;

    // Y axis
    let ny = this.y + this.vy * dt;
    this.grounded = false;
    if (this.aabbSolid(world, this.x, ny, this.vy, prevFeet)) {
      const dir = Math.sign(this.vy);
      while (!this.aabbSolid(world, this.x, this.y + dir * 0.02, this.vy, prevFeet) && Math.abs(ny - this.y) > 0.02) this.y += dir * 0.02;
      if (this.vy < 0) {
        this.grounded = true;
        this.jumpsUsed = 0;
        this.coyote = COYOTE_TIME;
        if (this.wasFalling < -9) {
          this.landSquash = 1;
          ctx.particles.burst(this.x, this.y, 6, 0xa39d8e, { speed: 2.5, up: 1, life: 0.3 });
        }
        // standing on paperwork hurts
        this.paperworkCheck(world, ctx, this.x, this.y - 0.15);
      } else {
        this.paperworkCheck(world, ctx, this.x, this.y + H + 0.1);
      }
      this.vy = 0;
      ny = this.y;
    }
    this.wasFalling = this.vy;
    this.y = ny;

    this.mesh.position.set(this.x, this.y, 0);
  }

  private paperworkCheck(world: World, ctx: GameCtx, px: number, py: number): void {
    if (world.tileAt(px, py) === Tile.Paperwork && this.iTime <= 0 && this.dashTime <= 0) {
      this.hurt(ctx, px);
    }
  }

  hurt(ctx: GameCtx, fromX: number, isFall = false): void {
    if (this.invulnerable && !isFall) return;
    this.hp -= 1;
    this.iTime = HURT_ITIME;
    ctx.shake(0.25);
    ctx.particles.burst(this.x, this.cy, 12, C.danger, { speed: 5, up: 3 });
    this.onHurt?.(this.hp);
    if (this.hp <= 0) {
      this.dead = true;
      this.onDeath?.();
      return;
    }
    if (isFall) {
      this.onDeath?.(); // respawn at checkpoint, keep remaining hp
    } else {
      this.vx = (this.x < fromX ? -1 : 1) * 6;
      this.vy = 7;
      this.grounded = false;
    }
  }

  stompBounce(held: boolean): void {
    this.vy = held ? 14.5 : 10.5;
    this.grounded = false;
    this.jumpsUsed = 1;
  }

  private animate(dt: number): void {
    const r = this.rig;
    r.group.rotation.y = this.facing === 1 ? 0.22 : Math.PI - 0.22;

    const speed = Math.abs(this.vx);
    if (this.grounded && speed > 0.5) {
      this.runPhase += dt * speed * 2.2;
      const s = Math.sin(this.runPhase);
      r.legL.rotation.x = s * 0.9;
      r.legR.rotation.x = -s * 0.9;
      r.armL.rotation.x = -s * 0.8;
      r.armR.rotation.x = s * 0.8;
      r.group.position.y += Math.abs(Math.sin(this.runPhase)) * 0.04;
    } else if (!this.grounded) {
      r.legL.rotation.x = 0.5;
      r.legR.rotation.x = -0.3;
      r.armL.rotation.x = this.vy > 0 ? -2.6 : -0.6;
      r.armR.rotation.x = this.vy > 0 ? -2.6 : -0.6;
    } else {
      r.legL.rotation.x = r.legR.rotation.x = 0;
      r.armL.rotation.x = r.armR.rotation.x = 0;
      // idle bob
      this.runPhase += dt * 2;
      r.body.position.y = 0.55 + Math.sin(this.runPhase) * 0.012;
    }

    // squash & stretch
    let sy = 1, sx = 1;
    if (this.dashTime > 0) { sy = 0.72; sx = 1.3; }
    else if (!this.grounded) { sy = this.vy > 3 ? 1.14 : 1.05; sx = 0.94; }
    else if (this.landSquash > 0) { sy = 1 - this.landSquash * 0.22; sx = 1 + this.landSquash * 0.18; }
    r.group.scale.x += (sx - r.group.scale.x) * Math.min(1, dt * 18);
    r.group.scale.y += (sy - r.group.scale.y) * Math.min(1, dt * 18);
    r.group.scale.z = r.group.scale.x;

    // hurt flash + face swap
    const hurtFace = this.iTime > HURT_ITIME - 0.5;
    (this.rig.faceScreen.material as THREE.MeshBasicMaterial).map = hurtFace ? this.faceHurt : this.faceNormal;
    const blink = this.iTime > 0 && Math.floor(this.iTime * 14) % 2 === 0;
    r.group.visible = !blink;
  }
}
