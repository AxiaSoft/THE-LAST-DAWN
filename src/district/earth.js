import * as T from "three";
// A triangulated slag embankment from the disused quarry siding. The same index
// order goes to the renderer, Rapier and portable barycentric height lookup.
export function earth(f) {
  f.group("common");
  let x = -60,
    z = 14.2,
    w = 10,
    d = 6,
    n = 12,
    m = 8,
    P = [],
    I = [],
    uv = [],
    ys = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      let u = i / n,
        v = j / m,
        h =
          0.005 +
          Math.sin(u * Math.PI) ** 2 *
            Math.sin(v * Math.PI) ** 2 *
            (0.65 + 0.14 * Math.sin(u * 8 + v * 5));
      ys.push(h);
      P.push(x + w * u, h, z + d * v);
      uv.push((x + w * u) / 2.5, (z + d * v) / 2.5);
    }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      let a = j * (n + 1) + i;
      I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
    }
  function shape(p, k, uvs) {
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    g.setIndex(k);
    g.computeVertexNormals();
    return g;
  }
  f.piece(shape(P, I, uv), "soil", 0, 0, 0, undefined, "slag bank");
  let field = {
    x,
    z,
    w,
    d,
    n,
    m,
    ys,
    height(X, Z) {
      if (X < x || Z < z || X > x + w || Z > z + d) return -Infinity;
      let u = ((X - x) / w) * n,
        v = ((Z - z) / d) * m,
        i = Math.min(n - 1, Math.floor(u)),
        j = Math.min(m - 1, Math.floor(v)),
        a = u - i,
        b = v - j,
        q = j * (n + 1) + i;
      return a + b <= 1
        ? ys[q] * (1 - a - b) + ys[q + 1] * a + ys[q + n + 1] * b
        : ys[q + 1] * (1 - b) +
            ys[q + n + 1] * (1 - a) +
            ys[q + n + 2] * (a + b - 1);
    },
  };
  f.city.fields = [field];
  f.city.physics.terrain(field, P, I);
  f.group("skyline");
  for (let side of [-1, 1]) {
    P = [];
    I = [];
    uv = [];
    for (let j = 0; j < 4; j++)
      for (let i = 0; i <= 36; i++) {
        let X = -200 + i * 11,
          h =
            (j === 0
              ? 0
              : j === 3
                ? 5
                : 17 + (Math.sin(i * 0.7 + side) + Math.cos(i * 0.26)) * 7) +
            (j === 2 ? 8 : 0),
          Z = side * (75 + j * 15);
        P.push(X, h - 1, Z);
        uv.push(X / 8, Z / 8);
        if (j < 3 && i < 36) {
          let q = j * 37 + i;
          I.push(
            ...(side > 0
              ? [q, q + 37, q + 1, q + 1, q + 37, q + 38]
              : [q, q + 1, q + 37, q + 1, q + 38, q + 37]),
          );
        }
      }
    f.piece(shape(P, I, uv), "slate", 0, 0, 0, undefined, "quarry ridge");
  }
}
