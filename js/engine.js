"use strict";
/* ============================================================
   THE FORGOTTEN CIVILIZATION — core engine
   Canvas side-view platformer: loop, physics, input, audio, save.
   Offline-first. No network calls anywhere.
   ============================================================ */
const TFC = window.TFC = window.TFC || {};

TFC.SAVE_KEY = "tfc_save_v1";
TFC.SETTINGS_KEY = "tfc_settings_v1";

/* ---------- Canvas ---------- */
TFC.canvas = null;
TFC.ctx = null;
TFC.W = 960; TFC.H = 540;
TFC.camX = 0; TFC.camY = 0;
TFC.shake = 0;

TFC.fitCanvas = function () {
  const c = TFC.canvas;
  const ww = window.innerWidth, wh = window.innerHeight;
  const scale = Math.min(ww / TFC.W, wh / TFC.H);
  c.style.width = Math.floor(TFC.W * scale) + "px";
  c.style.height = Math.floor(TFC.H * scale) + "px";
  const portrait = wh > ww;
  document.getElementById("rotate").classList.toggle("hidden", !portrait);
};

/* ---------- Input (keyboard + touch) ---------- */
TFC.input = {
  left: false, right: false,
  jumpHeld: false, jumpPressed: false,
  atkPressed: false, rngPressed: false,
  slidePressed: false, specPressed: false,
  usePressed: false,
  consumeFrame() {
    TFC.input.jumpPressed = false;
    TFC.input.atkPressed = false;
    TFC.input.rngPressed = false;
    TFC.input.slidePressed = false;
    TFC.input.specPressed = false;
    TFC.input.usePressed = false;
  }
};

TFC.bindInput = function () {
  const I = TFC.input;
  const key = (code, down) => {
    switch (code) {
      case "ArrowLeft": case "KeyA": I.left = down; break;
      case "ArrowRight": case "KeyD": I.right = down; break;
      case "Space": case "KeyJ": case "ArrowUp": case "KeyW":
        if (down && !I.jumpHeld) I.jumpPressed = true;
        I.jumpHeld = down; break;
      case "KeyK": case "KeyX": if (down) I.atkPressed = true; break;
      case "KeyL": case "KeyC": if (down) I.rngPressed = true; break;
      case "ShiftLeft": case "ShiftRight": case "KeyS": case "ArrowDown":
        if (down) I.slidePressed = true; break;
      case "KeyE": case "KeyQ": if (down) I.specPressed = true; break;
      case "Enter": case "KeyF": if (down) I.usePressed = true; break;
    }
    if (down && ["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(code)) {
      // avoid page scroll on desktop test
    }
  };
  window.addEventListener("keydown", e => key(e.code, true));
  window.addEventListener("keyup", e => key(e.code, false));

  const hold = (id, on, off) => {
    const el = document.getElementById(id);
    if (!el) return;
    const start = e => { e.preventDefault(); el.classList.add("active"); on(); };
    const end = e => { e.preventDefault(); el.classList.remove("active"); if (off) off(); };
    el.addEventListener("touchstart", start, { passive: false });
    el.addEventListener("touchend", end, { passive: false });
    el.addEventListener("touchcancel", end, { passive: false });
    el.addEventListener("mousedown", start);
    el.addEventListener("mouseup", end);
    el.addEventListener("mouseleave", () => { el.classList.remove("active"); if (off) off(); });
  };
  hold("btnLeft", () => I.left = true, () => I.left = false);
  hold("btnRight", () => I.right = true, () => I.right = false);
  hold("btnJump", () => { if (!I.jumpHeld) I.jumpPressed = true; I.jumpHeld = true; }, () => I.jumpHeld = false);
  hold("btnAtk", () => I.atkPressed = true, () => {});
  hold("btnRng", () => I.rngPressed = true, () => {});
  hold("btnSlide", () => I.slidePressed = true, () => {});
  hold("btnSpec", () => I.specPressed = true, () => {});
  hold("btnUse", () => I.usePressed = true, () => {});

  // pause button (HUD)
  const pb = document.getElementById("pauseBtn");
  if (pb) {
    const doPause = e => { e.preventDefault(); e.stopPropagation(); TFC.audio.init(); TFC.audio.resume(); TFC.ui.pause(); };
    pb.addEventListener("click", doPause);
    pb.addEventListener("touchend", doPause, { passive: false });
  }
};

/* ---------- Audio (WebAudio synth, no assets) ---------- */
TFC.audio = {
  ctx: null, master: null, musicGain: null, sfxGain: null,
  settings: { master: 0.8, music: 0.6, sfx: 0.8 },
  musicTimer: null, musicStep: 0,
  init() {
    if (TFC.audio.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = new AC();
      TFC.audio.ctx = c;
      TFC.audio.master = c.createGain();
      TFC.audio.master.connect(c.destination);
      TFC.audio.musicGain = c.createGain();
      TFC.audio.musicGain.connect(TFC.audio.master);
      TFC.audio.sfxGain = c.createGain();
      TFC.audio.sfxGain.connect(TFC.audio.master);
      TFC.audio.applySettings();
    } catch (e) { /* audio unavailable: play silent */ }
  },
  resume() { if (TFC.audio.ctx && TFC.audio.ctx.state === "suspended") TFC.audio.ctx.resume(); },
  applySettings() {
    const s = TFC.audio.settings, A = TFC.audio;
    if (!A.ctx) return;
    A.master.gain.value = s.master;
    A.musicGain.gain.value = s.music * 0.5;
    A.sfxGain.gain.value = s.sfx;
  },
  tone(freq, dur, type, vol, slideTo) {
    const A = TFC.audio;
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    const o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(A.sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  },
  sfx(name) {
    const T = TFC.audio.tone;
    switch (name) {
      case "jump": T(300, .15, "square", .10, 560); break;
      case "doublejump": T(440, .16, "square", .10, 880); break;
      case "land": T(140, .08, "sine", .12, 70); break;
      case "swing": T(700, .07, "sawtooth", .05, 300); break;
      case "hit": T(220, .12, "sawtooth", .16, 90); break;
      case "hitEnemy": T(520, .09, "square", .13, 200); break;
      case "shoot": T(880, .12, "sawtooth", .10, 220); break;
      case "hurt": T(180, .25, "sawtooth", .2, 60); break;
      case "die": T(300, .6, "sawtooth", .2, 40); break;
      case "slide": T(240, .2, "sine", .08, 120); break;
      case "grab": T(500, .1, "sine", .12, 700); break;
      case "checkpoint": T(392, .3, "sine", .15); setTimeout(() => T(587, .4, "sine", .15), 140); break;
      case "secret": T(523, .2, "sine", .14); setTimeout(() => T(659, .2, "sine", .14), 110); setTimeout(() => T(784, .35, "sine", .14), 220); break;
      case "interact": T(600, .1, "triangle", .12, 900); break;
      case "enemyDie": T(340, .3, "square", .12, 70); break;
      case "bossHit": T(150, .2, "sawtooth", .2, 60); break;
      case "special": T(200, .4, "sine", .16, 900); break;
      case "choice": T(660, .15, "triangle", .12); break;
      case "chapter": T(330, .5, "sine", .14); setTimeout(() => T(440, .5, "sine", .14), 220); setTimeout(() => T(554, .7, "sine", .14), 440); break;
      case "rumble": T(60, .5, "sawtooth", .18, 35); break;
    }
  },
  startMusic(mode) {
    const A = TFC.audio;
    A.stopMusic();
    if (!A.ctx) return;
    // Generative dark ambient: slow minor drone pattern.
    const scales = {
      tomb: [110, 130.8, 146.8, 164.8, 196],
      danger: [98, 110, 123.5, 146.8, 174.6],
      boss: [82.4, 98, 110, 130.8, 155.5],
      hope: [130.8, 146.8, 164.8, 196, 220]
    };
    const notes = scales[mode] || scales.tomb;
    A.musicStep = 0;
    const tick = () => {
      if (!A.ctx) return;
      const n = notes[A.musicStep % notes.length];
      const t = A.ctx.currentTime;
      const o = A.ctx.createOscillator(), g = A.ctx.createGain();
      o.type = "triangle";
      o.frequency.value = (A.musicStep % 5 === 3) ? n * 1.5 : n;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 1.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
      o.connect(g); g.connect(A.musicGain);
      o.start(t); o.stop(t + 3.6);
      A.musicStep++;
    };
    tick();
    A.musicTimer = setInterval(tick, 2600);
  },
  stopMusic() {
    if (TFC.audio.musicTimer) { clearInterval(TFC.audio.musicTimer); TFC.audio.musicTimer = null; }
  }
};

/* ---------- Settings ---------- */
TFC.settings = { master: .8, music: .6, sfx: .8, textSize: 1, touchSize: 1 };
TFC.loadSettings = function () {
  try {
    const raw = localStorage.getItem(TFC.SETTINGS_KEY);
    if (raw) Object.assign(TFC.settings, JSON.parse(raw));
  } catch (e) {}
  TFC.audio.settings.master = TFC.settings.master;
  TFC.audio.settings.music = TFC.settings.music;
  TFC.audio.settings.sfx = TFC.settings.sfx;
};
TFC.saveSettings = function () {
  try { localStorage.setItem(TFC.SETTINGS_KEY, JSON.stringify(TFC.settings)); } catch (e) {}
};

/* ---------- Save (offline localStorage) ---------- */
TFC.defaultSave = function () {
  return {
    v: 1, chapter: 0, seq: 0,
    px: 0, py: 0,
    hp: 100, maxHp: 100, ammo: 6, maxAmmo: 6,
    doubleJump: false, ranged: false, spec1: false, spec2: false,
    specCd: 0, upgrades: { blade: 0 },
    flags: {}, docs: [], secrets: [],
    choiceCh3: null, finalChoice: null,
    playTime: 0, createdAt: Date.now()
  };
};
TFC.save = null;
TFC.loadSave = function () {
  try {
    const raw = localStorage.getItem(TFC.SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || s.v !== 1) return null;
    return s;
  } catch (e) { return null; }
};
TFC.writeSave = function () {
  try { localStorage.setItem(TFC.SAVE_KEY, JSON.stringify(TFC.save)); } catch (e) {}
};
TFC.hasSave = function () { return !!TFC.loadSave(); };
TFC.wipeSave = function () { try { localStorage.removeItem(TFC.SAVE_KEY); } catch (e) {} };

/* ---------- Math helpers ---------- */
TFC.clamp = (v, a, b) => v < a ? a : (v > b ? b : v);
TFC.lerp = (a, b, t) => a + (b - a) * t;
TFC.rectsOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
TFC.now = () => performance.now() / 1000;
