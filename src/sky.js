// Both renderers sample the same full-sphere sky. No finite horizon cylinder, cap,
// mirrored strip, or camera translation/parallax; longitude wraps at the actual seam.
import * as T from "three";
export function skyWorld(city) {
  const scene = city.scene;
  let active = 0;
  const tex = ["dusk", "night"].map((name, id) => {
    const m = new T.TextureLoader().load(`/assets/${name}-360.jpg`, () => {
      if (active === id) scene.background = m;
    });
    m.colorSpace = T.SRGBColorSpace;
    m.mapping = T.EquirectangularReflectionMapping;
    m.wrapS = T.RepeatWrapping;
    return m;
  });
  city.setSky = (night) => {
    active = night ? 1 : 0;
    city.sky = tex[active];
    if (city.sky.image) scene.background = city.sky;
  };
  scene.backgroundRotation.y = 0;
  return tex[0];
}
export function cpuSky(r, cam) {
  const ctx = r.c,
    W = ctx.canvas.width,
    H = ctx.canvas.height,
    img = r.game.city.sky.image;
  if (!img?.naturalWidth) return;
  if (r.skyImg !== img) {
    r.skyImg = img;
    r.skyKey = null;
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext("2d");
    x.drawImage(img, 0, 0);
    r.skyPixels = x.getImageData(0, 0, c.width, c.height).data;
    r.skyCanvas = document.createElement("canvas");
    r.skyCanvas.width = 224;
    r.skyCanvas.height = 144;
    r.sc = r.skyCanvas.getContext("2d");
    r.skyOut = r.sc.createImageData(224, 144);
  }
  let key =
    cam.quaternion
      .toArray()
      .map((n) => n.toFixed(4))
      .join(":") +
    cam.aspect +
    r.game.city.war;
  if (key !== r.skyKey) {
    r.skyKey = key;
    const o = r.skyOut.data,
      w = 224,
      h = 144,
      f = Math.tan((cam.fov * Math.PI) / 360),
      m = cam.matrixWorld.elements,
      l = r.game.city.war ? 0.76 : 1;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let X = ((2 * (x + 0.5)) / w - 1) * f * cam.aspect,
          Y = (1 - (2 * (y + 0.5)) / h) * f,
          a = m[0] * X + m[4] * Y - m[8],
          b = m[1] * X + m[5] * Y - m[9],
          c = m[2] * X + m[6] * Y - m[10],
          u = 0.5 + Math.atan2(c, a) / (2 * Math.PI),
          v =
            0.5 -
            Math.asin(Math.max(-1, Math.min(1, b / Math.hypot(X, Y, 1)))) /
              Math.PI,
          i =
            4 *
            ((Math.floor(u * img.width) % img.width) +
              Math.min(img.height - 1, Math.floor(v * img.height)) * img.width),
          j = 4 * (x + y * w);
        o[j] = r.skyPixels[i] * l;
        o[j + 1] = r.skyPixels[i + 1] * l;
        o[j + 2] = r.skyPixels[i + 2] * l;
        o[j + 3] = 255;
      }
    r.sc.putImageData(r.skyOut, 0, 0);
  }
  ctx.drawImage(r.skyCanvas, 0, 0, W, H);
}
