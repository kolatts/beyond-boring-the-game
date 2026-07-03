// A running level: scene graph, entity updates, collisions, camera, win/lose.

import * as THREE from 'three';
import { C, MAX_HP, TOOL_NAMES, type ToolId } from './const';
import type { LevelDef } from './levels';
import { World } from './world';
import { Player } from './player';
import { Particles } from './particles';
import { Golem, Architect, SecurityBot, Wraith, makeBeamBolt, type Enemy } from './enemies';
import { CabBoss, SteeringBoss, type Boss } from './boss';
import * as models from '../gfx/models';
import type { GameCtx, Projectile } from './ctx';
import type { InputState } from '../input';

export interface UIBridge {
  setIntegrity(hp: number, max: number): void;
  setTools(tools: Set<ToolId>): void;
  toast(msg: string): void;
  caption(speaker: string, text: string, boring?: boolean): void;
  onToolRescued(tool: ToolId): void;
  onComplete(): void;
}

interface Prop {
  kind: 'sign' | 'checkpoint' | 'coffee' | 'tool' | 'exit';
  x: number; y: number;
  mesh: THREE.Object3D;
  data?: number;      // sign index
  used?: boolean;
  cooldown?: number;
  lamp?: THREE.Mesh;
  core?: THREE.Mesh;
  bars?: THREE.Group;
}

const TOOL_MARKS: Record<ToolId, string> = { copilot: '>_', codex: 'fx', claude: '*✱' };

export class GameSession {
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  private world: World;
  private player = new Player();
  private particles: Particles;
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private props: Prop[] = [];
  private boss: Boss | null = null;
  private ctx: GameCtx;
  private def: LevelDef;
  private ui: UIBridge;
  private checkpoint: { x: number; y: number };
  private elapsed = 0;
  private shakeMag = 0;
  private wraithSlowNoted = false;
  private completing = false;
  private respawning = false;
  private liberateLight: THREE.PointLight | null = null;
  private exitLintel: THREE.Mesh | null = null;
  private keyLight!: THREE.DirectionalLight;
  abilities: Set<ToolId>;

  constructor(def: LevelDef, abilities: Set<ToolId>, ui: UIBridge) {
    this.def = def;
    this.ui = ui;
    this.abilities = new Set(abilities);
    this.world = new World(def);
    this.scene.add(this.world.group);
    this.particles = new Particles(this.scene);

    // lighting: bright fluorescent office wash + a keylight with soft shadows
    const hemi = new THREE.HemisphereLight(0xf7faf0, 0x7d7869, 1.5);
    this.scene.add(hemi);
    this.keyLight = new THREE.DirectionalLight(0xfff6e0, 1.9);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    const sc = this.keyLight.shadow.camera;
    sc.left = -20; sc.right = 20; sc.top = 14; sc.bottom = -12;
    sc.near = 1; sc.far = 60;
    this.keyLight.shadow.bias = -0.002;
    this.scene.add(this.keyLight, this.keyLight.target);
    this.scene.background = new THREE.Color(def.wallColor ?? 0x767163);
    const fog = def.fog ?? { color: def.wallColor ?? 0x767163, near: 14, far: 46 };
    this.scene.fog = new THREE.Fog(fog.color, fog.near, fog.far);

    this.camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 120);

    // spawn everything
    const spawn = this.world.spawns.find((s) => s.kind === 'player');
    this.checkpoint = { x: (spawn?.x ?? 2) + 0.5, y: spawn?.y ?? 3 };
    this.player.spawnAt(this.checkpoint.x, this.checkpoint.y);
    this.scene.add(this.player.mesh);

    this.ctx = {
      scene: this.scene,
      world: this.world,
      particles: this.particles,
      player: this.player,
      abilities: this.abilities,
      elapsed: 0,
      toast: (m) => ui.toast(m),
      caption: (s, t, b) => ui.caption(s, t, b),
      shake: (m) => (this.shakeMag = Math.max(this.shakeMag, m)),
      addProjectile: (p) => {
        this.projectiles.push(p);
        this.scene.add(p.mesh);
      },
    };

    for (const s of this.world.spawns) {
      switch (s.kind) {
        case 'golem': this.addEnemy(new Golem(s.x, s.y, this.world)); break;
        case 'architect': this.addEnemy(new Architect(s.x, s.y, this.world)); break;
        case 'secbot': this.addEnemy(new SecurityBot(s.x, s.y, this.world)); break;
        case 'wraith': this.addEnemy(new Wraith(s.x, s.y)); break;
        case 'sign': {
          const m = models.buildSign();
          m.position.set(s.x + 0.5, s.y, 0.6);
          this.scene.add(m);
          this.props.push({ kind: 'sign', x: s.x + 0.5, y: s.y, mesh: m, data: s.signIndex, cooldown: 0 });
          break;
        }
        case 'checkpoint': {
          const { group, lamp } = models.buildCheckpoint();
          group.position.set(s.x + 0.5, s.y, -0.4);
          this.scene.add(group);
          this.props.push({ kind: 'checkpoint', x: s.x + 0.5, y: s.y, mesh: group, lamp });
          break;
        }
        case 'coffee': {
          const m = models.buildCoffee();
          m.position.set(s.x + 0.5, s.y + 0.2, 0);
          this.scene.add(m);
          this.props.push({ kind: 'coffee', x: s.x + 0.5, y: s.y + 0.4, mesh: m });
          break;
        }
        case 'tool': {
          if (!def.tool) break;
          const { group, core, bars } = models.buildToolCage(TOOL_MARKS[def.tool]);
          group.position.set(s.x + 0.5, s.y, 0);
          this.scene.add(group);
          this.props.push({ kind: 'tool', x: s.x + 0.5, y: s.y + 0.8, mesh: group, core, bars });
          break;
        }
        case 'exit': {
          const m = models.buildExitDoor();
          m.position.set(s.x + 0.5, s.y, -0.35);
          this.scene.add(m);
          this.exitLintel = m.children[4] as THREE.Mesh;
          this.props.push({ kind: 'exit', x: s.x + 0.5, y: s.y + 1, mesh: m });
          break;
        }
      }
    }

    if (def.boss === 'cab') this.boss = new CabBoss(this.world.width);
    if (def.boss === 'steering') this.boss = new SteeringBoss(this.world.width);
    if (this.boss) {
      this.scene.add(this.boss.group);
      this.lockExit(true);
    }

    this.player.onHurt = (hp) => ui.setIntegrity(hp, MAX_HP);
    this.player.onDeath = () => this.handleDeath();
    this.world.onPaperworkRevert = (x, y) => {
      this.particles.burst(x, y, 12, C.paperwork, { speed: 3, up: 2 });
      ui.toast('THE PAPERWORK REASSERTS ITSELF');
    };

    ui.setIntegrity(this.player.hp, MAX_HP);
    ui.setTools(this.abilities);

    // arrival quip
    window.setTimeout(() => ui.caption('BRILLIANT', def.quip), 600);
  }

  private addEnemy(e: Enemy): void {
    this.enemies.push(e);
    this.scene.add(e.mesh);
  }

  private lockExit(locked: boolean): void {
    if (!this.exitLintel) return;
    const mat = this.exitLintel.material as THREE.MeshLambertMaterial;
    mat.emissive.setHex(locked ? C.danger : C.orange);
  }

  private handleDeath(): void {
    if (this.respawning) return;
    this.respawning = true;
    const fullDeath = this.player.hp <= 0;
    if (fullDeath) {
      this.ui.toast('PLACED ON A PERFORMANCE IMPROVEMENT PLAN');
      this.player.hp = MAX_HP;
    }
    window.setTimeout(() => {
      this.player.spawnAt(this.checkpoint.x, this.checkpoint.y);
      this.ui.setIntegrity(this.player.hp, MAX_HP);
      this.respawning = false;
    }, fullDeath ? 900 : 350);
  }

  update(dt: number, input: InputState): void {
    if (this.completing) return;
    this.elapsed += dt;
    this.ctx.elapsed = this.elapsed;

    // Refactor beam
    if (input.beamPressed && this.abilities.has('codex')) {
      this.ctx.addProjectile(makeBeamBolt(this.player.x + this.player.facing * 0.5, this.player.cy, this.player.facing));
    }

    if (!this.respawning) this.player.update(dt, input, this.world, this.ctx);

    // wraith slow aura
    let slowed = false;
    for (const e of this.enemies) {
      if (e instanceof Wraith && e.alive) {
        if (Math.hypot(e.x - this.player.x, e.y - this.player.cy) < 3) slowed = true;
      }
    }
    this.player.setSlow(slowed ? 0.55 : 1);
    if (slowed && !this.wraithSlowNoted) {
      this.wraithSlowNoted = true;
      this.ui.caption('MEETING WRAITH', 'Quick sync? It\'ll be quick. It will not be quick.', true);
    } else if (!slowed) {
      this.wraithSlowNoted = false;
    }

    // enemies
    for (const e of this.enemies) {
      e.update(dt, this.ctx);
      if (!e.alive || this.player.dead || this.respawning) continue;
      // stomp check: player falling onto top of enemy
      const p = this.player;
      const overlapX = Math.abs(p.x - e.x) < (e.w / 2 + 0.28);
      const feet = p.y;
      const top = e.y + e.h;
      if (overlapX && p.vy < -1 && feet > top - 0.5 && feet < top + 0.35) {
        if (e.stomp(this.ctx)) {
          p.stompBounce(input.jumpHeld);
          this.ctx.shake(0.12);
        }
        continue;
      }
      if (e.hostileContact && overlapX && p.cy > e.y - 0.2 && feet < top - 0.3 && !p.invulnerable) {
        p.hurt(this.ctx, e.x);
      }
    }

    // boss
    if (this.boss) {
      this.boss.update(dt, this.ctx);
      const hb = this.boss.headBox();
      const p = this.player;
      if (hb && p.vy < -1 &&
          Math.abs(p.x - hb.x) < hb.w / 2 + 0.28 &&
          p.y > hb.y - 0.4 && p.y < hb.y + hb.h) {
        this.boss.stompHead(this.ctx);
        p.stompBounce(input.jumpHeld);
      }
      if (this.boss.defeated) this.lockExit(false);
    }

    // projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      const keep = pr.update(dt, this.ctx);
      if (pr.hostile && !this.player.invulnerable && !this.respawning) {
        if (Math.hypot(pr.x - this.player.x, pr.y - this.player.cy) < pr.radius + 0.45) {
          this.player.hurt(this.ctx, pr.x);
          this.scene.remove(pr.mesh);
          this.projectiles.splice(i, 1);
          continue;
        }
      }
      if (!keep) {
        this.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    this.world.update(dt, { x: this.player.x, y: this.player.y, w: 0.6, h: 1.3 });
    this.updateProps(dt);
    this.particles.update(dt);
    this.updateCamera(dt);
  }

  private updateProps(dt: number): void {
    const p = this.player;
    for (const prop of this.props) {
      if (prop.cooldown !== undefined) prop.cooldown = Math.max(0, prop.cooldown - dt);
      const d = Math.hypot(p.x - prop.x, p.cy - prop.y);
      switch (prop.kind) {
        case 'sign':
          if (d < 1.6 && prop.cooldown === 0) {
            prop.cooldown = 6;
            const text = this.def.signs[prop.data ?? 0] ?? 'THIS SIGN IS PENDING APPROVAL';
            this.ui.caption('NOTICE', text, true);
          }
          break;
        case 'checkpoint':
          if (d < 1.2 && !prop.used) {
            prop.used = true;
            this.checkpoint = { x: prop.x, y: prop.y };
            if (prop.lamp) {
              const m = prop.lamp.material as THREE.MeshLambertMaterial;
              m.emissive.setHex(C.orange);
              m.color.setHex(C.orange);
            }
            this.particles.burst(prop.x, prop.y + 1, 10, C.orange, { speed: 2, up: 2.5 });
            this.ui.toast('CHECKPOINT: COFFEE ACQUIRED');
          }
          break;
        case 'coffee':
          if (d < 0.9 && !prop.used) {
            prop.used = true;
            prop.mesh.visible = false;
            this.player.hp = Math.min(MAX_HP, this.player.hp + 1);
            this.ui.setIntegrity(this.player.hp, MAX_HP);
            this.particles.burst(prop.x, prop.y + 0.4, 10, 0xd9a066, { speed: 3, up: 3 });
            this.ui.toast('+1 INTEGRITY (it\'s the good creamer)');
          } else if (!prop.used) {
            prop.mesh.rotation.y += dt * 2;
            prop.mesh.position.y = prop.y - 0.2 + Math.sin(this.elapsed * 3 + prop.x) * 0.08;
          }
          break;
        case 'tool':
          if (prop.core) {
            prop.core.rotation.y += dt * 1.5;
            prop.core.position.y = 0.85 + Math.sin(this.elapsed * 2.5) * 0.08;
          }
          if (d < 1.8 && !prop.used && this.def.tool) {
            prop.used = true;
            this.rescueTool(prop);
          }
          break;
        case 'exit':
          if (d < 1.1 && !this.completing) {
            if (this.boss && !this.boss.defeated) {
              if (prop.cooldown === 0) {
                prop.cooldown = 5;
                this.ui.caption('DOOR', 'Exit permits are issued only after the agenda concludes.', true);
              }
            } else {
              this.complete();
            }
          }
          break;
      }
    }
  }

  private rescueTool(prop: Prop): void {
    const tool = this.def.tool!;
    this.abilities.add(tool);
    // cage bars fly off
    if (prop.bars) {
      prop.bars.visible = false;
      this.particles.burst(prop.x, prop.y + 0.6, 30, 0x3a3730, { speed: 7, up: 6 });
    }
    this.particles.burst(prop.x, prop.y + 0.6, 50, C.orangeBright, { speed: 8, up: 7, life: 1.3 });
    this.ctx.shake(0.35);

    // THE LIBERATION: color floods back into the world
    this.world.liberate(prop.x, prop.y, 16);
    this.liberateLight = new THREE.PointLight(C.orangeBright, 60, 26, 1.6);
    this.liberateLight.position.set(prop.x, prop.y + 3, 3);
    this.scene.add(this.liberateLight);

    this.ui.toast(`${TOOL_NAMES[tool]} FREED`);
    if (this.def.toolQuip) this.ui.caption(TOOL_NAMES[tool], this.def.toolQuip);
    this.ui.setTools(this.abilities);
    this.ui.onToolRescued(tool);
  }

  private complete(): void {
    this.completing = true;
    this.ui.caption('BRILLIANT', this.def.outro);
    this.particles.burst(this.player.x, this.player.cy, 30, C.orangeBright, { speed: 6, up: 6 });
    window.setTimeout(() => this.ui.onComplete(), 1600);
  }

  private updateCamera(dt: number): void {
    const p = this.player;
    const lookAhead = p.facing * 1.8;
    const targetX = THREE.MathUtils.clamp(p.x + lookAhead, 8, this.world.width - 8);
    const targetY = Math.max(p.cy + 1.6, 5);

    const cam = this.camera;
    const k = 1 - Math.exp(-dt * 5);
    cam.position.x += (targetX - cam.position.x) * k;
    cam.position.y += (targetY - cam.position.y) * k * 0.8;
    cam.position.z = 13.5;

    // screen shake
    this.shakeMag = Math.max(0, this.shakeMag - dt * 1.2);
    if (this.shakeMag > 0.01) {
      cam.position.x += (Math.random() - 0.5) * this.shakeMag;
      cam.position.y += (Math.random() - 0.5) * this.shakeMag;
    }

    cam.lookAt(cam.position.x, cam.position.y - 1.4, 0);

    // keylight tracks the camera so the shadow frustum stays tight
    this.keyLight.position.set(cam.position.x + 4, cam.position.y + 14, 6);
    this.keyLight.target.position.set(cam.position.x, cam.position.y - 2, 0);

    if (this.liberateLight && this.liberateLight.intensity > 8) {
      this.liberateLight.intensity -= dt * 14;
    }
  }

  /** Playtest introspection/driving (window.__bbti). */
  snapshot(): { x: number; y: number; hp: number; abilities: string[]; bossDefeated: boolean | null; completing: boolean } {
    return {
      x: this.player.x, y: this.player.y, hp: this.player.hp,
      abilities: [...this.abilities],
      bossDefeated: this.boss ? this.boss.defeated : null,
      completing: this.completing,
    };
  }

  teleport(x: number, y: number): void {
    this.player.spawnAt(x, y);
  }

  resize(w: number, h: number): void {
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  dispose(): void {
    this.scene.traverse((o: THREE.Object3D) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
  }
}
