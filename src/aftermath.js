import * as T from "three";
// A second visual state for the avenue, rather than tinting a peaceful street.
export class Aftermath {
  constructor(city) {
    this.city = city;
    this.group = new T.Group();
    city.scene.add(this.group);
    const load = new T.TextureLoader();
    this.intact = city.mats.facade.map;
    this.broken = load.load("/assets/facade-damaged.jpg");
    this.broken.colorSpace = T.SRGBColorSpace;
    this.broken.anisotropy = 4;
    const mat = new T.MeshStandardMaterial({ color: 0x514e44, roughness: 1 });
    const add = (mesh, x, y, z) => {
      mesh.position.set(x, y, z);
      this.group.add(mesh);
      return mesh;
    };
    const sign = (text, w, h, x, y, z, bg = "#354640") => {
      const c = document.createElement("canvas");
      c.width = 640;
      c.height = 200;
      const ctx = c.getContext("2d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 640, 200);
      ctx.strokeStyle = "#aaa58b";
      ctx.lineWidth = 5;
      ctx.strokeRect(12, 12, 616, 176);
      ctx.font = "bold 73px Tahoma";
      ctx.textAlign = "center";
      ctx.fillStyle = "#dbd0ac";
      ctx.fillText(text, 320, 125);
      for (let i = 0; i < 100; i++) {
        ctx.fillStyle = "#292c2550";
        ctx.fillRect(
          Math.random() * 640,
          Math.random() * 200,
          Math.random() * 14,
          1,
        );
      }
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      return add(
        new T.Mesh(
          new T.PlaneGeometry(w, h),
          new T.MeshStandardMaterial({ map: t, side: T.DoubleSide }),
        ),
        x,
        y,
        z,
      );
    };
    sign("پناهگاه", 2.7, 0.8, 23, 3.14, 9.31);
    sign("خیاطی", 4, 1.1, -24, 3.3, 8.34);
    const dial = document.createElement("canvas");
    dial.width = dial.height = 256;
    const ctx = dial.getContext("2d");
    ctx.fillStyle = "#c6bf9e";
    ctx.fillRect(0, 0, 256, 256);
    ctx.translate(128, 128);
    ctx.strokeStyle = "#4b4b3e";
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -104);
      ctx.lineTo(0, -92);
      ctx.stroke();
    }
    for (const [a, l] of [
      [Math.PI * 1.028, 60],
      [Math.PI / 3, 89],
    ]) {
      ctx.save();
      ctx.rotate(a);
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -l);
      ctx.stroke();
      ctx.restore();
    }
    const dialmap = new T.CanvasTexture(dial);
    dialmap.colorSpace = T.SRGBColorSpace;
    add(
      new T.Mesh(
        new T.CircleGeometry(0.65, 32),
        new T.MeshStandardMaterial({ map: dialmap }),
      ),
      -24,
      4.7,
      8.36,
    );
    const boxes = new T.InstancedMesh(
        new T.DodecahedronGeometry(1, 0),
        mat,
        80,
      ),
      o = new T.Object3D();
    for (let i = 0; i < 80; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      o.position.set(
        side * (12 + Math.sin(i * 1.97) * 5),
        0.13 + Math.abs(Math.sin(i)) * 0.14,
        23 + Math.cos(i * 1.83) * 2,
      );
      o.rotation.set(i * 0.3, i * 0.7, i * 0.51);
      o.scale.set(
        0.12 + Math.abs(Math.cos(i * 4)) * 0.6,
        0.11 + Math.abs(Math.sin(i * 2)) * 0.3,
        0.36,
      );
      o.updateMatrix();
      boxes.setMatrixAt(i, o.matrix);
    }
    boxes.castShadow = true;
    boxes.receiveShadow = true;
    this.group.add(boxes);
    const water = new T.MeshStandardMaterial({
      color: 0x4d514b,
      transparent: true,
      opacity: 0.48,
      roughness: 0.13,
      metalness: 0.52,
      depthWrite: false,
    });
    for (let i = 0; i < 9; i++) {
      const puddle = add(
        new T.Mesh(new T.CircleGeometry(1, 13), water),
        -31 + i * 8,
        0.035,
        15 + Math.sin(i * 1.2) * 3.7,
      );
      puddle.rotation.x = -Math.PI / 2;
      puddle.scale.set(
        1.4 + Math.sin(i) * 0.6,
        0.52 + Math.abs(Math.cos(i)) * 0.5,
        1,
      );
    }
    this.fires = [];
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 96;
    const cx = c.getContext("2d");
    const g = cx.createRadialGradient(32, 64, 1, 32, 54, 30);
    g.addColorStop(0, "rgba(255,234,170,.96)");
    g.addColorStop(0.26, "rgba(255,154,60,.76)");
    g.addColorStop(0.6, "rgba(233,78,23,.36)");
    g.addColorStop(1, "rgba(178,55,13,0)");
    cx.fillStyle = g;
    cx.fillRect(0, 0, 64, 96);
    const fireTex = new T.CanvasTexture(c);
    for (const [x, y, z] of [
      [-14, 0.9, 22],
      [30, 0.9, 23],
      [-26, 13, 7.5],
    ]) {
      for (let i = 0; i < 6; i++) {
        const a = add(
          new T.Sprite(
            new T.SpriteMaterial({
              map: fireTex,
              transparent: true,
              depthWrite: false,
              blending: T.AdditiveBlending,
              toneMapped: false,
            }),
          ),
          x + (i - 2.5) * 0.21,
          y,
          z + Math.sin(i) * 0.12,
        );
        a.userData = { i, y };
        this.fires.push(a);
      }
      const light = add(new T.PointLight(0xff963d, 8, 8, 2), x, y + 0.55, z);
      this.fires[this.fires.length - 1].userData.light = light;
    }
    this.group.visible = false;
  }
  set(on) {
    this.group.visible = on;
    this.city.mats.facade.map = on ? this.broken : this.intact;
    this.city.mats.facade.needsUpdate = true;
    this.city.sun.color.set(on ? 0xe7b58d : 0xffcd91);
    this.city.hemi.color.set(on ? 0xc8d5db : 0xffe4ce);
  }
  update(t) {
    if (!this.group.visible) return;
    for (const f of this.fires) {
      const { i, y, light } = f.userData,
        k = Math.sin(t * 5.9 + i * 2.3) * 0.19 + Math.sin(t * 11 + i) * 0.1;
      f.position.y = y + 0.53 + k * 0.2;
      f.scale.set(1.13 + k, 1.88 + k * 1.8, 1);
      f.material.opacity = 0.65 + k;
      if (light) light.intensity = 8 + k * 11;
    }
  }
}
