import * as T from "three";
const v = new T.Vector3(),
  local = new T.Ray(),
  inv = new T.Matrix4();
// Distance to first solid surface, including starting inside cover. A door is intersected
// in its own coordinates, so its opening isn't treated like a closed axis-aligned box.
export function surface(city, ray, max) {
  let d = max;
  if (!city.shotGrid) {
    city.shotGrid = new Map();
    for (const b of city.shotBoxes)
      for (let x = Math.floor(b.min.x / 12); x <= Math.floor(b.max.x / 12); x++)
        for (
          let z = Math.floor(b.min.z / 12);
          z <= Math.floor(b.max.z / 12);
          z++
        ) {
          let k = x * 1000 + z;
          if (!city.shotGrid.has(k)) city.shotGrid.set(k, []);
          city.shotGrid.get(k).push(b);
        }
  }
  const end = ray.at(max, new T.Vector3()),
    a = ray.origin;
  for (
    let x = Math.floor(Math.min(a.x, end.x) / 12);
    x <= Math.floor(Math.max(a.x, end.x) / 12);
    x++
  )
    for (
      let z = Math.floor(Math.min(a.z, end.z) / 12);
      z <= Math.floor(Math.max(a.z, end.z) / 12);
      z++
    )
      for (const b of city.shotGrid.get(x * 1000 + z) || []) {
        if (b.containsPoint(ray.origin)) return 0;
        if (ray.intersectBox(b, v)) d = Math.min(d, v.distanceTo(ray.origin));
      }
  for (const door of [city.shelterDoor, city.roofDoor]) {
    if (!door) continue;
    let leaf = door.children[0];
    leaf.updateWorldMatrix(true, false);
    let geo = leaf.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    local.copy(ray).applyMatrix4(inv.copy(leaf.matrixWorld).invert());
    if (geo.boundingBox.containsPoint(local.origin)) return 0;
    if (local.intersectBox(geo.boundingBox, v))
      d = Math.min(d, v.applyMatrix4(leaf.matrixWorld).distanceTo(ray.origin));
  }
  return d;
}
export function segment(city, a, b) {
  let vector = b.clone().sub(a),
    len = vector.length();
  if (len < 0.00001) return { blocked: false, end: b.clone() };
  const ray = new T.Ray(a, vector.divideScalar(len)),
    d = surface(city, ray, len);
  return { blocked: d < len - 1e-5, end: ray.at(d, new T.Vector3()) };
}
