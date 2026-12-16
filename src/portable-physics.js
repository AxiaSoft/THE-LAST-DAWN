// A small, synchronous character controller for hosts where Wasm is disabled. Uses the
// same world colliders, door enable flags, step heights and checkpoints as the native path.
export class PortablePhysics {
  constructor() {
    this.portable = true;
    this.shapes = [];
    this.controller = { computedGrounded: () => this.ground };
    this.ground = false;
  }
  box(x, y, z, w, h, d) {
    const b = {
      l: x - w / 2,
      r: x + w / 2,
      b: y - h / 2,
      t: y + h / 2,
      n: z - d / 2,
      f: z + d / 2,
      on: true,
      setTranslation(p) {
        this.l = p.x - w / 2;
        this.r = p.x + w / 2;
        this.b = p.y - h / 2;
        this.t = p.y + h / 2;
        this.n = p.z - d / 2;
        this.f = p.z + d / 2;
      },
      setEnabled(v) {
        this.on = v;
      },
    };
    this.shapes.push(b);
    return b;
  }
  terrain(field) {
    (this.fields ??= []).push(field);
  }
  ramp(r) {
    (this.ramps ??= []).push(r);
  }
  spawn(p) {
    this.p = { x: p.x, y: p.y + 0.88, z: p.z };
    this.ground = false;
  }
  move(v) {
    const p = this.p,
      rad = 0.29,
      height = 1.73,
      eps = 0.001;
    let foot = p.y - 0.88;
    const over = (x, z, b) =>
      x + rad > b.l && x - rad < b.r && z + rad > b.n && z - rad < b.f;
    for (const axis of ["x", "z"]) {
      if (!v[axis]) continue;
      const next = { ...p, [axis]: p[axis] + v[axis] };
      let blocked = false,
        step = foot;
      for (const b of this.shapes) {
        if (
          !b.on ||
          !over(next.x, next.z, b) ||
          b.t <= foot + eps ||
          b.b >= foot + height - eps
        )
          continue;
        if (this.ground && b.t - foot < 0.22) {
          step = Math.max(step, b.t);
          continue;
        }
        blocked = true;
        break;
      }
      if (!blocked) {
        p[axis] = next[axis];
        foot = step;
      }
    }
    const old = foot;
    foot += v.y;
    this.ground = false;
    for (const b of this.shapes) {
      if (!b.on || !over(p.x, p.z, b)) continue;
      if (v.y <= 0 && old >= b.t - 0.012 && foot <= b.t + eps) {
        foot = Math.max(foot, b.t);
        this.ground = true;
      } else if (v.y > 0 && old + height <= b.b + eps && foot + height > b.b)
        foot = Math.min(foot, b.b - height);
    }
    for (let r of this.ramps || [])
      if (
        Math.abs(p.x - r.x) < r.w / 2 + 0.04 &&
        p.z <= r.lowZ &&
        p.z >= r.highZ
      ) {
        let y = (r.h * (r.lowZ - p.z)) / (r.lowZ - r.highZ);
        if (old >= y - 0.23 && foot <= y + 0.06 && v.y <= 0) {
          foot = y;
          this.ground = true;
        }
      }
    for (let field of this.fields || []) {
      let h = field.height(p.x, p.z);
      if (
        Number.isFinite(h) &&
        v.y <= 0 &&
        old >= h - 0.22 &&
        foot <= h + 0.05
      ) {
        foot = Math.max(foot, h);
        this.ground = true;
      }
    }
    p.y = foot + 0.88;
    return p;
  }
  dispose() {
    this.shapes = [];
  }
}
