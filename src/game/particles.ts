// Tiny pooled particle system — voxel confetti for stomps, rescues, dashes.

import * as THREE from 'three';

const MAX = 220;

interface P {
  active: boolean;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  life: number; maxLife: number;
  scale: number;
  spin: number;
}

export class Particles {
  mesh: THREE.InstancedMesh;
  private pool: P[] = [];
  private dummy = new THREE.Object3D();
  private colors: THREE.Color[] = [];

  constructor(scene: THREE.Scene) {
    const geo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < MAX; i++) {
      this.pool.push({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, scale: 1, spin: 0 });
      this.colors.push(new THREE.Color(0xffffff));
      this.dummy.position.set(0, -999, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.colors[i]);
    }
    scene.add(this.mesh);
  }

  burst(x: number, y: number, count: number, color: number, opts?: { speed?: number; up?: number; life?: number; scale?: number }): void {
    const speed = opts?.speed ?? 4;
    const up = opts?.up ?? 3;
    let spawned = 0;
    for (const p of this.pool) {
      if (spawned >= count) break;
      if (p.active) continue;
      p.active = true;
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.6);
      p.x = x; p.y = y; p.z = Math.random() * 0.6 - 0.3;
      p.vx = Math.cos(a) * s;
      p.vy = Math.abs(Math.sin(a)) * s * 0.6 + up * (0.5 + Math.random() * 0.5);
      p.vz = (Math.random() - 0.5) * 2;
      p.maxLife = p.life = (opts?.life ?? 0.7) * (0.6 + Math.random() * 0.6);
      p.scale = (opts?.scale ?? 1) * (0.6 + Math.random() * 0.8);
      p.spin = (Math.random() - 0.5) * 10;
      const idx = this.pool.indexOf(p);
      this.colors[idx].setHex(color).offsetHSL(0, 0, (Math.random() - 0.5) * 0.15);
      this.mesh.setColorAt(idx, this.colors[idx]);
      spawned++;
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number): void {
    this.pool.forEach((p, i) => {
      if (!p.active) return;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0.001);
      } else {
        p.vy -= 18 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        this.dummy.position.set(p.x, p.y, p.z);
        const s = p.scale * Math.max(0.05, p.life / p.maxLife);
        this.dummy.scale.setScalar(s);
        this.dummy.rotation.set(p.spin * p.life, p.spin * p.life * 0.7, 0);
      }
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
