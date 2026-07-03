// Shared context passed to entities each frame — avoids circular imports.

import type * as THREE from 'three';
import type { World } from './world';
import type { Particles } from './particles';
import type { ToolId } from './const';
import type { Player } from './player';

export interface GameCtx {
  scene: THREE.Scene;
  world: World;
  particles: Particles;
  player: Player;
  abilities: Set<ToolId>;
  elapsed: number;
  toast(msg: string): void;
  caption(speaker: string, text: string, boring?: boolean): void;
  shake(mag: number): void;
  addProjectile(p: Projectile): void;
}

export interface Projectile {
  mesh: THREE.Object3D;
  update(dt: number, ctx: GameCtx): boolean; // false → remove
  hostile: boolean;
  x: number;
  y: number;
  radius: number;
}
