import { cpuSky } from "./sky.js";
import { drawCast } from "./cpu-actors.js";
// Low-feature renderer: projects the same collision world and live actors without a GPU.
import * as T from "three";
export class CanvasFallback {
  constructor(game) {
    this.game = game;
    this.domElement = document.createElement("canvas");
    this.c = this.domElement.getContext("2d");
    this.shadowMap = {};
  }
  setPixelRatio() {}
  setSize(w, h) {
    const scale = Math.min(1, 780 / w, 520 / h);
    this.domElement.width = Math.round(w * scale);
    this.domElement.height = Math.round(h * scale);
    this.domElement.style.width = w + "px";
    this.domElement.style.height = h + "px";
  }
  render(scene, camera) {
    const {
      c,
      domElement: { width: w, height: h },
    } = this;
    c.fillStyle = "#9ca6a0";
    c.fillRect(0, 0, w, h);
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#6f858a");
    sky.addColorStop(0.5, "#e7c59c");
    sky.addColorStop(1, "#6a695b");
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    camera.updateMatrixWorld();
    cpuSky(this, camera);
    drawCast(this);
  }
}
