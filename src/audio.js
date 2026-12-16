import { settings } from "./store.js";
import { tracks } from "./music.js";
class Soundtrack {
  constructor() {
    this.cue = "menu";
    this.pausedScore = false;
  }
  start() {
    if (this.disabled) return;
    try {
      this.unlock();
    } catch (e) {
      console.warn("Audio unavailable", e.message);
      this.disabled = true;
      this.ctx?.close?.().catch(() => {});
      this.ctx = this.out = this.wind = this.scores = null;
    }
  }
  unlock() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      this.ctx = new C();
      this.envelopes = {};
      for (const lang of ["fa", "en"])
        fetch("/audio/" + lang + "/envelopes.json")
          .then((r) => r.json())
          .then((map) => (this.envelopes[lang] = map))
          .catch(() => {});
      this.out = this.ctx.createGain();
      this.out.connect(this.ctx.destination);
      this.scores = new Map();
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          this.scores.forEach((s) => s.el.pause());
          this.voice?.pause();
        } else {
          if (this.voice && this.voiceBusActive)
            this.voice.play().catch(() => {});
          this.musicMix();
        }
      });
      this.sync();
      this.noise = this.ctx.createBuffer(
        1,
        this.ctx.sampleRate * 3,
        this.ctx.sampleRate,
      );
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const w = this.ctx.createBufferSource(),
        f = this.ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 430;
      w.buffer = this.noise;
      w.loop = true;
      this.wind = this.ctx.createGain();
      this.wind.gain.value = 0.055;
      w.connect(f).connect(this.wind).connect(this.out);
      w.start();
    }
    this.ctx.resume().catch(() => {});
    this.sync();
  }
  sync() {
    if (this.out)
      this.out.gain.setTargetAtTime(
        settings.sound ? (settings.volume / 100) * 0.6 : 0,
        this.ctx.currentTime,
        0.05,
      );
    if (this.voice) {
      this.voice.muted = !settings.sound;
      this.voice.volume = settings.volume / 100;
    }
    this.musicMix();
  }
  tone(hz, len, vol, type = "sine", pad = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime,
      o = this.ctx.createOscillator(),
      g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (pad ? 0.8 : 0.013));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(this.out);
    o.start();
    o.stop(t + len + 0.01);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  }
  burst(len, hz, vol, pan = 0) {
    if (!this.ctx || !this.noise) return;
    const t = this.ctx.currentTime,
      s = this.ctx.createBufferSource(),
      f = this.ctx.createBiquadFilter(),
      g = this.ctx.createGain(),
      p = this.ctx.createStereoPanner();
    s.buffer = this.noise;
    s.loop = true;
    f.type = "lowpass";
    f.frequency.setValueAtTime(hz, t);
    f.frequency.exponentialRampToValueAtTime(55, t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    p.pan.value = pan;
    s.connect(f).connect(g).connect(p).connect(this.out);
    s.start();
    s.stop(t + len);
    s.onended = () => {
      s.disconnect();
      f.disconnect();
      g.disconnect();
      p.disconnect();
    };
  }
  emitter(position, frequency = 58) {
    this.stopEmitter();
    if (!this.ctx) return;
    const o = this.ctx.createOscillator(),
      p = this.ctx.createPanner(),
      g = this.ctx.createGain();
    o.type = "triangle";
    o.frequency.value = frequency;
    p.panningModel = "HRTF";
    p.distanceModel = "inverse";
    p.refDistance = 2;
    p.maxDistance = 32;
    p.rolloffFactor = 1.5;
    p.positionX.value = position[0];
    p.positionY.value = position[1];
    p.positionZ.value = position[2];
    g.gain.value = 0.09;
    o.connect(g).connect(p).connect(this.out);
    o.start();
    this.source = { o, p, g };
  }
  stopEmitter() {
    if (this.source) {
      this.source.o.stop();
      Object.values(this.source).forEach((n) => n.disconnect());
      this.source = null;
    }
  }
  listen(pos, yaw) {
    if (!this.ctx || !this.source) return;
    const l = this.ctx.listener;
    if (l.positionX) {
      l.positionX.value = pos.x;
      l.positionY.value = pos.y + 1.5;
      l.positionZ.value = pos.z;
      l.forwardX.value = -Math.sin(yaw);
      l.forwardY.value = 0;
      l.forwardZ.value = -Math.cos(yaw);
    } else if (l.setPosition) {
      l.setPosition(pos.x, pos.y + 1.5, pos.z);
      l.setOrientation(-Math.sin(yaw), 0, -Math.cos(yaw), 0, 1, 0);
    }
  }
  step() {
    this.burst(0.13, 900, 0.18);
  }
  boom() {
    this.burst(3, 2000, 0.8, 0.5);
    this.tone(43, 2, 0.2);
  }
  click() {
    this.burst(0.045, 1100, 0.05);
  }
  mouth(role) {
    if (!this.voiceBusActive || !this.voice || this.line?.role !== role)
      return 0;
    const data = this.envelopes?.[settings.language]?.[this.line.id];
    return data
      ? (data[Math.floor(this.voice.currentTime * 20)] || 0) / 255
      : 0.2;
  }
  musicCue(name) {
    if (!(name in tracks)) return;
    const changed = this.cue !== name;
    this.cue = name;
    this.pausedScore = false;
    if (changed) this.musicMix(true);
    else this.musicMix();
  }
  suspendScore(on) {
    this.pausedScore = on;
    this.musicMix();
  }
  musicMix(restart = false) {
    if (!this.ctx || !this.scores) return;
    const t = this.ctx.currentTime,
      enabled = settings.sound && settings.musicVolume > 0 && !document.hidden;
    if (enabled && !this.scores.has(this.cue)) {
      const el = new Audio();
      el.loop = true;
      el.preload = "none";
      el.src = import.meta.env.BASE_URL + "audio/" + tracks[this.cue];
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      this.ctx.createMediaElementSource(el).connect(gain).connect(this.out);
      this.scores.set(this.cue, { el, gain });
    }
    this.scores.forEach(({ el, gain }, key) => {
      const on = enabled && key === this.cue;
      const level =
        (settings.musicVolume / 100) *
        (this.voiceBusActive ? 0.32 : 1.2) *
        (this.pausedScore ? 0.3 : 1);
      gain.gain.cancelScheduledValues(t);
      gain.gain.setTargetAtTime(on ? level : 0, t, on ? 0.45 : 0.32);
      if (on) {
        clearTimeout(el.stopTimer);
        el.stopTimer = null;
        if (restart) {
          try {
            el.currentTime = 0;
          } catch {}
        }
        if (el.paused) el.play().catch(() => {});
      } else if (!el.paused && !el.stopTimer) {
        el.stopTimer = setTimeout(() => {
          if (
            key !== this.cue ||
            !settings.sound ||
            document.hidden ||
            !settings.musicVolume
          )
            el.pause();
          el.stopTimer = null;
        }, 1400);
      }
    });
  }
  stopVoice() {
    this.voiceVersion = (this.voiceVersion || 0) + 1;
    clearTimeout(this.voiceTimer);
    if (this.voice) {
      this.voice.onended = this.voice.onerror = null;
      this.voice.pause();
      this.voice = null;
    }
    this.voiceBusActive = false;
    this.musicMix();
  }
  speak(line, done) {
    this.stopVoice();
    this.line = line;
    const token = this.voiceVersion,
      finish = () => {
        if (token !== this.voiceVersion) return;
        this.stopVoice();
        done?.();
      };
    const v = (this.voice = new Audio(
      "/audio/" + settings.language + "/" + line.id + ".mp3",
    ));
    v.volume = settings.volume / 100;
    v.muted = !settings.sound;
    v.onended = finish;
    v.onerror = finish;
    this.voiceBusActive = true;
    this.musicMix();
    v.play().catch(() => {
      if (token === this.voiceVersion)
        this.voiceTimer = setTimeout(finish, 1500);
    });
  }
  weather(war) {
    if (this.wind) this.wind.gain.value = war ? 0.15 : 0.055;
  }
}
export const audio = new Soundtrack();
