const bindings = {
  KeyW: "w",
  ArrowUp: "w",
  KeyA: "a",
  ArrowLeft: "a",
  KeyS: "s",
  ArrowDown: "s",
  KeyD: "d",
  ArrowRight: "d",
  KeyC: "c",
  KeyE: "e",
  KeyF: "f",
  KeyQ: "fire",
  Space: " ",
  ShiftLeft: "shift",
  ShiftRight: "shift",
  ControlLeft: "control",
  ControlRight: "control",
  AltLeft: "alt",
  AltRight: "alt",
  Escape: "escape",
};
export class Input {
  constructor(g, canvas) {
    this.g = g;
    this.canvas = canvas;
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-label", "Game world");
    this.mq = matchMedia("(pointer:coarse)");
    this.device(this.mq.matches);
    this.mq.addEventListener("change", (e) => this.device(e.matches));
    this.held = new Set();
    const set = (e) =>
      bindings[e.code] ||
      { ص: "w", ش: "a", س: "s", ی: "d", ث: "e", ب: "f" }[e.key] ||
      e.key.toLowerCase();
    addEventListener("keydown", (e) => {
      if (g.mode !== "play") return;
      const k = set(e);
      if (!Object.values(bindings).includes(k)) return;
      e.preventDefault();
      if (k === "escape") {
        if (!e.repeat) g.pause();
        return;
      }
      if (k === "fire") {
        if (!e.repeat) g.exchange.shoot();
        return;
      }
      if (k === "e" || k === "f") {
        if (!e.repeat)
          k === "e"
            ? g.interact()
            : g.exchange.active
              ? g.exchange.shoot()
              : g.combat.evade();
        return;
      }
      this.held.add(e.code);
      g.player.keys.add(k);
    });
    addEventListener("keyup", (e) => {
      this.held.delete(e.code);
      const k = set(e);
      if (![...this.held].some((c) => bindings[c] === k))
        g.player.keys.delete(k);
    });
    const clear = () => {
      this.held.clear();
      g.player.keys.clear();
      this.drag = null;
    };
    addEventListener("blur", () => {
      clear();
      if (g.mode === "play") g.pause();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        clear();
        if (g.mode === "play") g.pause();
      }
    });
    document.addEventListener("pointerlockchange", () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === canvas;
      this.suppressLook = performance.now() + 180;
      if (was && !this.locked && g.mode === "play") g.pause();
      if (this.locked && !["play", "cinema"].includes(g.mode)) this.release();
    });
    canvas.addEventListener("pointerdown", (e) => {
      if (g.mode !== "play") return;
      this.device(e.pointerType === "touch");
      canvas.focus({ preventScroll: true });
      if (this.touch) {
        this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
        canvas.setPointerCapture(e.pointerId);
      } else if (!this.locked && !this.denied) this.capture();
      else if (e.button === 0) {
        if (!g.exchange.shoot()) g.combat.evade();
      }
    });
    document.addEventListener("mousemove", (e) => {
      if (
        performance.now() < (this.suppressLook || 0) ||
        Math.abs(e.movementX) > 350 ||
        Math.abs(e.movementY) > 350
      )
        return;
      if (
        g.mode === "play" &&
        !this.touch &&
        (this.locked || e.target === canvas)
      )
        g.camera.rotate(e.movementX, e.movementY);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (this.touch && this.drag?.id === e.pointerId && g.mode === "play") {
        g.camera.rotate(e.clientX - this.drag.x, e.clientY - this.drag.y);
        this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
      }
    });
    canvas.onpointercancel = canvas.onpointerup = () => (this.drag = null);
    const joystick = document.querySelector("#joystick");
    const knob = document.querySelector("#joystickKnob");
    let joystickPointer = null;
    const releaseJoystick = () => {
      joystickPointer = null;
      joystick?.classList.remove("active");
      if (knob) knob.style.transform = "translate(0, 0)";
      for (const key of ["w", "a", "s", "d"]) g.player.keys.delete(key);
    };
    const moveJoystick = (e) => {
      if (joystickPointer !== e.pointerId) return;
      e.preventDefault();
      const rect = joystick.getBoundingClientRect();
      const radius = rect.width * 0.34;
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      const length = Math.hypot(dx, dy) || 1;
      const scale = Math.min(1, radius / length);
      const x = dx * scale;
      const y = dy * scale;
      knob.style.transform = `translate(${x}px, ${y}px)`;
      const nx = x / radius;
      const ny = y / radius;
      for (const [key, on] of [["a", nx < -0.28], ["d", nx > 0.28], ["w", ny < -0.28], ["s", ny > 0.28]]) {
        if (on) g.player.keys.add(key);
        else g.player.keys.delete(key);
      }
    };
    joystick?.addEventListener("pointerdown", (e) => {
      if (g.mode !== "play") return;
      e.preventDefault();
      joystickPointer = e.pointerId;
      joystick.classList.add("active");
      joystick.setPointerCapture(e.pointerId);
      moveJoystick(e);
    });
    joystick?.addEventListener("pointermove", moveJoystick);
    joystick?.addEventListener("pointerup", releaseJoystick);
    joystick?.addEventListener("pointercancel", releaseJoystick);
    joystick?.addEventListener("lostpointercapture", releaseJoystick);
    for (const b of document.querySelectorAll("[data-k]")) {
      b.onpointerdown = (e) => {
        if (g.mode !== "play") return;
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        g.player.keys.add(b.dataset.k);
      };
      b.onpointerup = b.onpointercancel = () =>
        g.player.keys.delete(b.dataset.k);
    }
    document.querySelector("#touchfight").onclick = () => {
      if (!g.exchange.shoot()) g.combat.evade();
    };
    document.querySelector("#fullscreenToggle").onclick = async () => {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
          screen.orientation?.unlock?.();
        } else {
          const root = document.documentElement;
          const enter = root.requestFullscreen || root.webkitRequestFullscreen;
          try {
            await enter?.call(root, { navigationUI: "hide" });
          } catch {
            await enter?.call(root);
          }
          if (document.fullscreenElement && screen.orientation?.lock)
            await screen.orientation.lock("landscape");
        }
      } catch {
        // Some mobile browsers only allow fullscreen or orientation changes from browser UI.
      }
    };
  }
  device(t) {
    this.touch = t;
    document.body.classList.toggle("touchgame", t);
  }
  capture() {
    this.suppressLook = performance.now() + 180;
    if (this.touch) return;
    this.canvas.focus({ preventScroll: true });
    if (
      !document.pointerLockElement &&
      !this.denied &&
      navigator.userActivation?.isActive
    ) {
      try {
        this.canvas.requestPointerLock?.()?.catch((err) => {
          if (err.name === "SecurityError") this.denied = true;
        });
      } catch {
        this.denied = true;
      }
    }
  }
  release() {
    this.held.clear();
    this.g.player.keys.clear();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }
}
