// Bosses. CAB: win by making the paperwork look complete, not by fighting.
// Steering Committee: three phases, one per rescued tool ability.

import * as THREE from 'three';
import { C } from './const';
import type { GameCtx } from './ctx';
import * as models from '../gfx/models';
import { makeBinder } from './enemies';
import { faceKO } from '../gfx/faces';

export interface Boss {
  group: THREE.Group;
  defeated: boolean;
  update(dt: number, ctx: GameCtx): void;
  /** stompable head hitbox, when vulnerable; null otherwise */
  headBox(): { x: number; y: number; w: number; h: number } | null;
  stompHead(ctx: GameCtx): void;
}

// ── THE CHANGE ADVISORY BOARD ──────────────────────────────────────────
// Twelve silhouettes vote NO forever. Collect the stamp, carry it to the
// podium, make the paperwork LOOK complete. Three times.

export class CabBoss implements Boss {
  group = new THREE.Group();
  defeated = false;
  private silhouettes: THREE.Group[] = [];
  private podium: THREE.Group;
  private stamp: THREE.Group;
  private stampSpots: { x: number; y: number }[];
  private carrying = false;
  private progress = 0;
  private voteTimer = 2.5;
  private podiumX: number;
  private introShown = false;

  constructor(worldWidth: number) {
    // dais + table at the right side (clear of the exit door)
    const daisX = worldWidth - 16;
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(11, 0.5, 1.6),
      new THREE.MeshLambertMaterial({ color: 0x4a463e })
    );
    table.position.set(daisX + 5.5, 2.2, 0);
    const daisBase = new THREE.Mesh(
      new THREE.BoxGeometry(12, 1.4, 3),
      new THREE.MeshLambertMaterial({ color: 0x3a3730 })
    );
    daisBase.position.set(daisX + 5.5, 0.7, -0.5);
    this.group.add(table, daisBase);

    for (let i = 0; i < 12; i++) {
      const s = models.buildSilhouette();
      s.position.set(daisX + 0.8 + i * 0.9, 1.4, -0.6);
      this.silhouettes.push(s);
      this.group.add(s);
    }

    // podium on the left
    this.podiumX = 5;
    this.podium = new THREE.Group();
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.3, 0.9),
      new THREE.MeshLambertMaterial({ color: 0x5d5952 })
    );
    stand.position.y = 0.65;
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.12, 1.0),
      new THREE.MeshLambertMaterial({ color: C.orange, emissive: C.orange, emissiveIntensity: 0.4 })
    );
    tray.position.y = 1.36;
    this.podium.add(stand, tray);
    this.podium.position.set(this.podiumX, 2, 0);
    this.group.add(this.podium);

    // the stamp
    this.stamp = new THREE.Group();
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.4, 8),
      new THREE.MeshLambertMaterial({ color: 0x4a463e })
    );
    handle.position.y = 0.45;
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.22, 0.4),
      new THREE.MeshLambertMaterial({ color: C.orange, emissive: C.orange, emissiveIntensity: 0.5 })
    );
    head.position.y = 0.2;
    this.stamp.add(handle, head);
    this.group.add(this.stamp);

    // hover above the arena platforms (see L4 map: y3 @13-17, y5 @21-25, y3 @29-33)
    this.stampSpots = [
      { x: 15, y: 4.7 },
      { x: 23, y: 6.9 },
      { x: 31, y: 4.7 },
    ];
    this.placeStamp(0);
  }

  private placeStamp(i: number): void {
    const s = this.stampSpots[i % this.stampSpots.length];
    this.stamp.position.set(s.x, s.y, 0);
    this.stamp.visible = true;
  }

  update(dt: number, ctx: GameCtx): void {
    if (!this.introShown) {
      this.introShown = true;
      ctx.caption('CAB', 'This change lacks a completed FORM-7. All twelve of us object. Simultaneously. Differently.', true);
    }
    const p = ctx.player;

    // idle vote animation
    this.silhouettes.forEach((s, i) => {
      if (this.defeated) { s.rotation.z = 0.5; return; }
      s.position.y = 1.4 + Math.sin(ctx.elapsed * 2 + i) * 0.06;
      s.rotation.z = Math.sin(ctx.elapsed * 1.3 + i * 2) * 0.12;
    });

    if (this.defeated) return;

    // stamp pickup
    if (!this.carrying && this.stamp.visible) {
      this.stamp.rotation.y += dt * 2;
      const d = Math.hypot(p.x - this.stamp.position.x, p.cy - this.stamp.position.y);
      if (d < 0.9) {
        this.carrying = true;
        ctx.toast('STAMP ACQUIRED. MAKE IT LOOK COMPLETE.');
        ctx.particles.burst(this.stamp.position.x, this.stamp.position.y, 12, C.orange);
      }
    }
    if (this.carrying) {
      this.stamp.position.set(p.x, p.cy + 1.2, 0);
      this.stamp.rotation.y += dt * 5;
      // deliver to podium
      if (Math.hypot(p.x - this.podiumX, p.y - 2) < 1.3) {
        this.carrying = false;
        this.progress++;
        ctx.particles.burst(this.podiumX, 3.4, 30, C.orangeBright, { speed: 6, up: 5 });
        ctx.shake(0.25);
        if (this.progress >= 3) {
          this.win(ctx);
        } else {
          ctx.toast(`PAPERWORK ${this.progress}/3 — LOOKS ${this.progress === 1 ? 'PARTIALLY' : 'NEARLY'} COMPLETE`);
          ctx.caption('CAB', this.progress === 1
            ? 'Objection: the font implies confidence. Resubmit.'
            : 'Objection withdrawn. New objection: the withdrawal was not minuted.', true);
          this.placeStamp(this.progress);
        }
      }
    }

    // votes = lobbed binders, faster as progress rises
    this.voteTimer -= dt;
    if (this.voteTimer <= 0) {
      this.voteTimer = Math.max(0.9, 2.2 - this.progress * 0.45) + Math.random() * 0.5;
      const s = this.silhouettes[Math.floor(Math.random() * 12)];
      const wp = new THREE.Vector3();
      s.getWorldPosition(wp);
      const dx = p.x - wp.x;
      const vx = THREE.MathUtils.clamp(dx * 0.55, -9, 9);
      ctx.addProjectile(makeBinder(wp.x, wp.y + 1, vx, 7.5));
    }
  }

  private win(ctx: GameCtx): void {
    this.defeated = true;
    this.stamp.visible = false;
    ctx.toast('MOTION CARRIES — PAPERWORK LOOKS COMPLETE');
    ctx.caption('CAB', 'The paperwork appears complete. CAB approves the paperwork. CAB has not looked at the software.', true);
    ctx.particles.burst(this.podiumX + 10, 4, 60, C.orangeBright, { speed: 10, up: 7, life: 1.2 });
    ctx.shake(0.4);
  }

  headBox(): null { return null; }
  stompHead(): void { /* not stompable — it's bureaucracy */ }
}

// ── THE STEERING COMMITTEE ─────────────────────────────────────────────
// Fused Waterfall Overlord / CAB / Quarterly Review. Six stomps, three
// phases: reach it (Copilot), rebuild through it (Codex), break it (Claude).

export class SteeringBoss implements Boss {
  group = new THREE.Group();
  defeated = false;
  private overlord: ReturnType<typeof models.buildOverlord>;
  private hp = 6;
  private bossX: number;
  private headBob = 0;
  private vulnerable = false;
  private cycleTimer = 3;
  private attackTimer = 2;
  private shield: THREE.Mesh;
  private phaseAnnounced = 0;
  private hitFlash = 0;
  private dashHitCd = 0;

  constructor(worldWidth: number) {
    this.bossX = worldWidth - 9;
    this.overlord = models.buildOverlord();
    this.overlord.group.position.set(this.bossX, 1, 0);
    this.overlord.group.scale.setScalar(1.35);
    this.group.add(this.overlord.group);

    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0xff4030, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide,
    });
    this.shield = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 12, 24, 1, true), shieldMat);
    this.shield.position.set(this.bossX, 6, 0);
    this.shield.visible = false;
    this.group.add(this.shield);
  }

  private phase(): 1 | 2 | 3 {
    if (this.hp > 4) return 1;
    if (this.hp > 2) return 2;
    return 3;
  }

  update(dt: number, ctx: GameCtx): void {
    if (this.defeated) return;
    const p = ctx.player;
    const phase = this.phase();

    if (this.phaseAnnounced < phase) {
      this.phaseAnnounced = phase;
      if (phase === 1) ctx.caption('STEERING COMMITTEE', 'This escalation was not on the agenda. Adding it to Q3. Of next year.', true);
      if (phase === 2) ctx.caption('STEERING COMMITTEE', 'Deploying defensive paperwork. Refactor THIS.', true);
      if (phase === 3) {
        this.shield.visible = true;
        ctx.caption('STEERING COMMITTEE', 'FINAL FORM: full compliance field. No tool has ever been approved fast enough to breach it.', true);
      }
    }

    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.headBob += dt;

    // vulnerability cycle: head leans down within reach, then rises
    this.cycleTimer -= dt;
    if (this.cycleTimer <= 0) {
      this.vulnerable = !this.vulnerable;
      this.cycleTimer = this.vulnerable ? 3.2 : 2.2;
      if (this.vulnerable) ctx.toast('THE COMMITTEE LEANS IN TO REVIEW YOU');
    }

    // phase 2 the committee only half-bows — you need the refactored paperwork
    // bridge (or a platform) to reach the head; phases 1/3 bow into ground reach
    const targetHeadY = this.vulnerable ? (phase === 2 ? 5.2 : 2.6) : 3.9;
    this.overlord.head.position.y += (targetHeadY - this.overlord.head.position.y) * Math.min(1, dt * 4);
    this.overlord.head.rotation.x = this.vulnerable ? 0.35 : Math.sin(this.headBob) * 0.05;
    this.overlord.group.position.y = 1 + Math.sin(this.headBob * 0.8) * 0.05;

    // attacks
    this.attackTimer -= dt;
    if (this.attackTimer <= 0) {
      this.attackTimer = phase === 1 ? 2.6 : phase === 2 ? 2.0 : 1.5;
      const wp = new THREE.Vector3();
      this.overlord.head.getWorldPosition(wp);
      const dx = p.x - wp.x;
      // lob a quarterly report; phase 3 lobs two
      ctx.addProjectile(makeBinder(wp.x, wp.y + 0.6, THREE.MathUtils.clamp(dx * 0.5, -10, -3), 7));
      if (phase >= 2) ctx.addProjectile(makeBinder(wp.x, wp.y + 0.6, THREE.MathUtils.clamp(dx * 0.7, -11, -4), 9.5));
      ctx.shake(0.08);
    }

    // phase 3 shield: push non-dashing player out; dashing THROUGH the
    // committee is the only thing that hurts it now
    this.dashHitCd -= dt;
    if (phase === 3 && !this.defeated) {
      (this.shield.material as THREE.MeshBasicMaterial).opacity = 0.14 + Math.sin(ctx.elapsed * 6) * 0.05;
      const dx = p.x - this.bossX;
      if (Math.abs(dx) < 4.4 && p.dashTime <= 0) {
        p.x = this.bossX + Math.sign(dx || -1) * 4.45;
        if (Math.abs(p.vx) > 2) p.vx = Math.sign(dx || -1) * 2;
      }
      if (Math.abs(dx) < 2.6 && p.dashTime > 0 && this.dashHitCd <= 0) {
        this.dashHitCd = 1.2;
        this.stompHead(ctx); // a dash through the committee counts
      }
    }

    // body contact hurts (dashing through is exempt)
    if (Math.abs(p.x - this.bossX) < 2.2 && p.cy < 4 && !p.invulnerable && p.dashTime <= 0) {
      p.hurt(ctx, this.bossX);
    }

    this.overlord.core.material = this.overlord.core.material;
    (this.overlord.core.material as THREE.MeshLambertMaterial).emissiveIntensity =
      this.hitFlash > 0 ? 2.5 : 0.8 + Math.sin(ctx.elapsed * 3) * 0.2;
  }

  headBox(): { x: number; y: number; w: number; h: number } | null {
    if (this.defeated || !this.vulnerable || this.phase() === 3) return null;
    const wp = new THREE.Vector3();
    this.overlord.head.getWorldPosition(wp);
    return { x: wp.x, y: wp.y - 0.5, w: 1.6, h: 1.2 };
  }

  stompHead(ctx: GameCtx): void {
    if (this.defeated) return;
    this.hp--;
    this.hitFlash = 0.4;
    this.vulnerable = false;
    this.cycleTimer = 2.4;
    ctx.shake(0.35);
    const wp = new THREE.Vector3();
    this.overlord.head.getWorldPosition(wp);
    ctx.particles.burst(wp.x, wp.y + 0.5, 25, C.orangeBright, { speed: 8, up: 6 });
    ctx.toast(`COMMITTEE INTEGRITY: ${this.hp}/6`);
    if (this.hp <= 0) {
      this.defeated = true;
      this.shield.visible = false;
      const screen = this.overlord.head.children[1] as THREE.Mesh;
      (screen.material as THREE.MeshBasicMaterial).map = faceKO();
      this.overlord.group.rotation.z = -0.25;
      ctx.particles.burst(this.bossX, 5, 80, C.orangeBright, { speed: 12, up: 9, life: 1.5 });
      ctx.shake(0.6);
      ctx.caption('STEERING COMMITTEE', 'CAB does not approve software. CAB approves paperwork about software…', true);
      window.setTimeout(() => ctx.caption('BRILLIANT', 'Noted. SHIPPED ANYWAY.'), 2600);
    }
  }
}
