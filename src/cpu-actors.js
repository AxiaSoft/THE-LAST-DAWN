// CPU triangle pipeline: animated skin, texture UVs, perspective correction, near clipping,
// and one depth buffer for both the characters and their props. No billboard limbs.
import * as T from "three";
const temp = new T.Vector3(),
  vp = new T.Matrix4(),
  mv = new T.Matrix4(),
  textures = new WeakMap();
function texData(map) {
  if (!map?.image?.width) return null;
  let d = textures.get(map);
  if (!d) {
    let c = document.createElement("canvas"),
      s = Math.min(768, map.image.width);
    c.width = c.height = s;
    let ctx = c.getContext("2d");
    ctx.drawImage(map.image, 0, 0, s, s);
    d = { size: s, data: ctx.getImageData(0, 0, s, s).data };
    textures.set(map, d);
  }
  return d;
}
export function drawCast(r) {
  const g = r.game;
  if (!g.exchange) return;
  let c = r.c,
    W = c.canvas.width,
    H = c.canvas.height;
  if (r.w !== W || r.h !== H) {
    r.w = W;
    r.h = H;
    r.layer = document.createElement("canvas");
    r.layer.width = W;
    r.layer.height = H;
    r.cx = r.layer.getContext("2d");
    r.im = r.cx.createImageData(W, H);
    r.depth = new Float32Array(W * H);
  }
  let pixels = r.im.data,
    Z = r.depth;
  pixels.fill(0);
  Z.fill(0);
  g.cam.updateMatrixWorld();
  vp.copy(g.cam.matrixWorldInverse);
  let fy = (H * g.cam.projectionMatrix.elements[5]) / 2;
  const project = ([x, y, d, u, v]) => [
    W / 2 + (fy * x) / d,
    H / 2 - (fy * y) / d,
    1 / d,
    u / d,
    v / d,
  ];
  function tri(A, B, C, mat, tx, light) {
    const [ax, ay, az, au, av] = A,
      [bx, by, bz, bu, bv] = B,
      [cx, cy, cz, cu, cv] = C;
    let det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 0.035) return;
    let l = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      right = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx))),
      t = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      bottom = Math.min(H - 1, Math.floor(Math.max(ay, by, cy)));
    if (l > right || t > bottom) return;
    const x1 = (by - cy) / det,
      y1 = (cx - bx) / det,
      x2 = (cy - ay) / det,
      y2 = (ax - cx) / det;
    let rgb = (mat.userData.cpuRGB ??= mat.color.getHex());
    let cr = (rgb >> 16) * light,
      cg = ((rgb >> 8) & 255) * light,
      cb = (rgb & 255) * light;
    for (let y = t; y <= bottom; y++) {
      let a = x1 * (l - cx) + y1 * (y - cy),
        b = x2 * (l - cx) + y2 * (y - cy);
      for (let x = l, j = y * W + l; x <= right; x++, j++, a += x1, b += x2) {
        let k = 1 - a - b;
        if (k < -0.00001 || a < -0.00001 || b < -0.00001) continue;
        let z = a * az + b * bz + k * cz;
        if (z <= Z[j]) continue;
        let R = cr,
          G = cg,
          Bb = cb;
        if (tx) {
          let u = (a * au + b * bu + k * cu) / z,
            v = (a * av + b * bv + k * cv) / z;
          if (mat.map.wrapS === T.RepeatWrapping) {
            u *= mat.map.repeat.x;
            u -= Math.floor(u);
          }
          if (mat.map.wrapT === T.RepeatWrapping) {
            v *= mat.map.repeat.y;
            v -= Math.floor(v);
          }
          if (mat.map.flipY) v = 1 - v;
          let ti =
            4 *
            (Math.min(tx.size - 1, Math.max(0, Math.floor(v * tx.size))) *
              tx.size +
              Math.min(tx.size - 1, Math.max(0, Math.floor(u * tx.size))));
          if (mat.alphaTest && tx.data[ti + 3] < mat.alphaTest * 255) continue;
          R *= tx.data[ti] / 255;
          G *= tx.data[ti + 1] / 255;
          Bb *= tx.data[ti + 2] / 255;
        }
        Z[j] = z;
        let i = j * 4;
        pixels[i] = R;
        pixels[i + 1] = G;
        pixels[i + 2] = Bb;
        pixels[i + 3] = 255;
      }
    }
  }
  function mesh(o) {
    if (!o.isMesh || !o.visible) return;
    const geo = o.geometry,
      pos = geo.attributes.position,
      uv = geo.attributes.uv,
      idx = geo.index?.array,
      mat = o.material,
      tx = texData(mat.map);
    o.updateWorldMatrix(true, false);
    mv.multiplyMatrices(vp, o.matrixWorld);
    const vv = [],
      screen = [];
    for (let i = 0; i < pos.count; i++) {
      if (o.isSkinnedMesh) o.getVertexPosition(i, temp);
      else temp.fromBufferAttribute(pos, i);
      temp.applyMatrix4(mv);
      let p = [temp.x, temp.y, -temp.z, uv?.getX(i) || 0, uv?.getY(i) || 0];
      vv.push(p);
      screen.push(p[2] >= 0.055 ? project(p) : null);
    }
    for (let i = 0, N = idx?.length || pos.count; i < N; i += 3) {
      let a = idx ? idx[i] : i,
        b = idx ? idx[i + 1] : i + 1,
        c = idx ? idx[i + 2] : i + 2,
        A = vv[a],
        B = vv[b],
        C = vv[c];
      if (!screen[a] && !screen[b] && !screen[c]) continue;
      let ux = B[0] - A[0],
        uy = B[1] - A[1],
        uz = B[2] - A[2],
        vx = C[0] - A[0],
        vy = C[1] - A[1],
        vz = C[2] - A[2],
        nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx,
        len = Math.hypot(nx, ny, nz) || 1;
      let light =
        0.79 + 0.27 * Math.abs((nx * -0.35 + ny * 0.7 + nz * 0.57) / len);
      if (screen[a] && screen[b] && screen[c])
        tri(screen[a], screen[b], screen[c], mat, tx, light);
      else {
        let out = [],
          prev = C;
        for (let pt of [A, B, C]) {
          if (prev[2] >= 0.055 !== pt[2] >= 0.055) {
            let f = (0.055 - prev[2]) / (pt[2] - prev[2]);
            out.push(project(prev.map((v, k) => v + (pt[k] - v) * f)));
          }
          if (pt[2] >= 0.055) out.push(project(pt));
          prev = pt;
        }
        for (let j = 1; j < out.length - 1; j++)
          tri(out[0], out[j], out[j + 1], mat, tx, light);
      }
    }
  }
  const fr = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(g.cam.projectionMatrix, vp),
  );
  for (let { m, root, sphere } of g.city.drawCells)
    if (
      root.visible &&
      (m.userData.packet?.visible ?? true) &&
      fr.intersectsSphere(sphere)
    )
      mesh(m);
  function group(o) {
    if (!o?.visible) return;
    o.updateWorldMatrix(true, false);
    o.updateMatrixWorld(true);
    o.traverseVisible(mesh);
  }
  group(g.city.shelterDoor);
  group(g.city.entry);
  group(g.dawn?.train);
  const actors = [
    g.player,
    ...new Set([...Object.values(g.cast.people), ...g.exchange.enemies]),
  ];
  for (const a of actors) {
    if (a.root.visible && a.model.visible) group(a.model);
  }
  group(g.dawn?.root);
  group(g.sets?.group);
  if (g.sets?.dad.root.visible) group(g.sets.dad.model);
  group(g.exchange.kit);
  if (g.city.letter.parent === g.scene) group(g.city.letter);
  group(g.transport?.bus);
  if (g.props?.paper.parent === g.scene) group(g.props.paper);
  group(g.exchange.viewRig);
  r.cx.putImageData(r.im, 0, 0);
  c.drawImage(r.layer, 0, 0);
  for (const tr of g.exchange.traces) {
    const start = tr.a.clone().applyMatrix4(vp),
      end = tr.b.clone().applyMatrix4(vp);
    if (start.z > -0.055 || end.z > -0.055) continue;
    let A = project([start.x, start.y, -start.z, 0, 0]),
      B = project([end.x, end.y, -end.z, 0, 0]),
      n = Math.min(1600, Math.ceil(Math.hypot(A[0] - B[0], A[1] - B[1])));
    c.fillStyle = "#f7cc8b";
    for (let i = 0; i <= n; i++) {
      let f = i / (n || 1),
        x = Math.round(A[0] + f * (B[0] - A[0])),
        y = Math.round(A[1] + f * (B[1] - A[1]));
      if (
        x >= 0 &&
        x < W &&
        y >= 0 &&
        y < H &&
        Z[y * W + x] <= A[2] + f * (B[2] - A[2]) + 0.001
      )
        c.fillRect(x, y, 1.2, 1.2);
    }
  }
}
