/* Headless logic test for The Forgotten Civilization.
   Stubs the browser APIs, loads the real game scripts, and drives the systems.
   Run from the repository root:  node test/logic-test.js .            */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = process.argv[2] || ".";
const FILES = ["engine.js", "story.js", "levels.js", "entities.js", "ui.js", "main.js"];

/* ---- minimal DOM / browser stubs ---- */
const ctx2d = new Proxy({}, {
  get(t, k) {
    if (k === "canvas") return { width: 960, height: 540 };
    if (k === "createRadialGradient" || k === "createLinearGradient")
      return () => ({ addColorStop() {} });
    if (k === "measureText") return () => ({ width: 10 });
    return () => {};
  },
  set() { return true; }
});

function makeEl(id) {
  const el = {
    id, style: {}, textContent: "", innerHTML: "", classes: new Set(),
    classList: {
      add: c => el.classes.add(c),
      remove: c => el.classes.delete(c),
      contains: c => el.classes.has(c),
      toggle: (c, on) => {
        if (on === undefined) el.classes.has(c) ? el.classes.delete(c) : el.classes.add(c);
        else if (on) el.classes.add(c); else el.classes.delete(c);
      }
    },
    children: [], _handlers: {}, _attrs: {},
    addEventListener(t, f) { (el._handlers[t] = el._handlers[t] || []).push(f); },
    removeEventListener() {},
    getAttribute(k) { return el._attrs[k]; },
    setAttribute(k, v) { el._attrs[k] = v; },
    querySelectorAll() { return []; },
    querySelector() { return null; },
    appendChild(c) { el.children.push(c); },
    getContext() { return ctx2d; }
  };
  return el;
}

const els = {};
["game", "rotate", "screen", "screenInner", "hud", "touch", "hpBar", "hpText",
 "ammoText", "specBar", "objective", "interactTip", "bossWrap", "bossName", "bossBar",
 "pauseBtn", "toast", "btnLeft", "btnRight", "btnJump", "btnAtk", "btnRng", "btnSlide",
 "btnSpec", "btnUse"].forEach(i => els[i] = makeEl(i));

const store = {};
const sandbox = {
  console,
  performance: { now: () => Date.now() },
  setTimeout: (f, ms) => setTimeout(f, Math.min(ms || 0, 0)),
  clearTimeout,
  setInterval: () => 0,
  clearInterval: () => {},
  requestAnimationFrame: () => 0,
  cancelAnimationFrame: () => {},
  localStorage: {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; }
  },
  navigator: { maxTouchPoints: 0 },
  document: {
    getElementById: id => els[id] || (els[id] = makeEl(id)),
    querySelectorAll: () => [],
    querySelector: () => null,
    addEventListener() {},
    createElement: () => makeEl("x"),
    body: makeEl("body")
  },
  innerWidth: 1280,
  innerHeight: 720,
  addEventListener() {},
  Math, Date, JSON, Object, Array, String, Number, Boolean, Error,
  Proxy, parseInt, parseFloat, isNaN, encodeURIComponent
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.AudioContext = undefined;

const context = vm.createContext(sandbox);

/* ---- load the real game scripts in order ---- */
for (const f of FILES) {
  const code = fs.readFileSync(path.join(ROOT, "js", f), "utf8");
  try {
    vm.runInContext(code, context, { filename: f });
  } catch (e) {
    console.log("LOAD FAILED in " + f + ": " + e.message);
    process.exit(1);
  }
}

const TFC = vm.runInContext("TFC", context);

let failures = 0;
const results = [];
function check(name, fn) {
  try { fn(); results.push("PASS  " + name); }
  catch (e) { failures++; results.push("FAIL  " + name + "\n        -> " + e.message); }
}

/* ---------- data integrity ---------- */
check("TFC namespace created", () => { if (!TFC) throw new Error("no TFC"); });
check("6 levels loaded", () => {
  if (TFC.LEVELS.length !== 6) throw new Error("levels=" + TFC.LEVELS.length);
});
check("6 chapters in story", () => {
  if (TFC.STORY.chapters.length !== 6) throw new Error("chapters=" + TFC.STORY.chapters.length);
});

TFC.LEVELS.forEach((lv, i) => {
  check("L" + i + " has spawn, solids, objective, name", () => {
    if (!lv.spawn || !lv.solids || !lv.solids.length) throw new Error("missing core data");
    if (!lv.objective) throw new Error("no objective");
    if (!lv.name) throw new Error("no name");
    if (lv.h > 0 && TFC.LEVELS[i].w < 960) throw new Error("narrower than one screen");
  });
  check("L" + i + " exit in bounds and valid target", () => {
    if (!lv.exit) return;
    if (lv.exit.x < 0 || lv.exit.x + lv.exit.w > lv.w) throw new Error("exit out of bounds");
    if (!(lv.exit.to >= 0 && lv.exit.to < TFC.LEVELS.length)) throw new Error("bad exit target " + lv.exit.to);
  });
  check("L" + i + " exit stands on ground", () => {
    if (!lv.exit) return;
    const foot = { x: lv.exit.x, y: lv.exit.y + lv.exit.h, w: lv.exit.w, h: 8 };
    if (!lv.solids.some(s => TFC.rectsOverlap(foot, s))) throw new Error("exit floats over a pit");
  });
  (lv.docs || []).forEach(d => check("L" + i + " doc " + d.id + " exists", () => {
    if (!TFC.STORY.docs[d.id]) throw new Error("missing doc " + d.id);
  }));
  (lv.secrets || []).forEach(s => check("L" + i + " secret " + s.id + " exists", () => {
    if (!TFC.STORY.secrets[s.id]) throw new Error("missing secret " + s.id);
  }));
  (lv.triggers || []).forEach(tr => {
    if (tr.scene) check("L" + i + " trigger scene " + tr.scene + " exists", () => {
      if (!TFC.STORY.scenes[tr.scene]) throw new Error("missing scene " + tr.scene);
    });
    if (tr.choice) check("L" + i + " trigger choice " + tr.choice + " exists", () => {
      if (!TFC.STORY.choices[tr.choice]) throw new Error("missing choice " + tr.choice);
    });
  });
  (lv.enemies || []).forEach((e, n) => check("L" + i + " enemy " + n + " (" + e.type + ") defined", () => {
    if (!TFC.ENEMY_DEFS[e.type]) throw new Error("unknown enemy type " + e.type);
  }));
  (lv.checkpoints || []).forEach((c, n) => check("L" + i + " checkpoint " + n + " on ground", () => {
    const foot = { x: c.x, y: c.y + 30, w: 20, h: 40 };
    if (!lv.solids.some(s => TFC.rectsOverlap(foot, s))) throw new Error("checkpoint floats");
  }));
});

Object.entries(TFC.STORY.choices).forEach(([id, ch]) => {
  check("choice '" + id + "' has 2+ options", () => {
    if (!ch.options || ch.options.length < 2) throw new Error("too few options");
  });
  ch.options.forEach(o => check("choice " + id + "/" + o.id + " result scene exists", () => {
    if (!TFC.STORY.scenes[o.result]) throw new Error("missing scene " + o.result);
  }));
});
["endingA", "endingB"].forEach(e => check("ending scene '" + e + "' exists", () => {
  if (!TFC.STORY.scenes[e]) throw new Error("missing " + e);
}));

/* ---------- boot ---------- */
check("game init()", () => { TFC.game.init(); });
check("title screen renders", () => { TFC.ui.title(); });
check("new game starts", () => { TFC.game.newGame(); });
check("player exists", () => { if (!TFC.game.p) throw new Error("no player"); });
check("level assigned", () => { if (!TFC.game.lvl) throw new Error("no level"); });
check("chapter 1 spawns enemies", () => {
  if (TFC.game.entities.length === 0) throw new Error("no enemies spawned");
});

/* ---------- gameplay simulation ---------- */
check("600 frames of movement + jump + attack", () => {
  const G = TFC.game, I = TFC.input;
  for (let i = 0; i < 600; i++) {
    I.right = (i % 120) < 90;
    I.left = false;
    I.jumpPressed = (i % 40 === 0);
    I.jumpHeld = (i % 40) < 10;
    I.atkPressed = (i % 25 === 0);
    I.rngPressed = (i % 60 === 0);
    I.specPressed = (i % 90 === 0);
    I.usePressed = (i % 50 === 0);
    G.update(1 / 60);
    G.draw();
    I.consumeFrame();
  }
});
check("player remains inside the level after simulation", () => {
  const p = TFC.game.p;
  if (!p) throw new Error("player vanished");
  if (p.x < -50 || p.x > TFC.game.lvl.w + 50) throw new Error("player x out of bounds: " + p.x);
});

check("player can stand and jump (physics sanity)", () => {
  const G = TFC.game, I = TFC.input;
  G.startChapter(0);
  for (let i = 0; i < 30; i++) { G.update(1 / 60); G.draw(); I.consumeFrame(); }
  const dbg = "y=" + G.p.y.toFixed(1) + " onGround=" + G.p.onGround +
              " jumps=" + G.p.jumps + " coyote=" + G.p.coyote.toFixed(3) +
              " vy=" + G.p.vy.toFixed(1);
  if (!G.p.onGround) throw new Error("player never landed on ground [" + dbg + "]");
  const y0 = G.p.y;
  I.jumpPressed = true; I.jumpHeld = true;
  G.update(1 / 60); I.consumeFrame();
  const d1 = "vy=" + G.p.vy.toFixed(1) + " y=" + G.p.y.toFixed(1) + " jumps=" + G.p.jumps;
  for (let i = 0; i < 10; i++) { G.update(1 / 60); G.draw(); I.consumeFrame(); }
  if (!(G.p.y < y0 - 1)) {
    throw new Error("jump did not raise the player [before: " + dbg + " | first frame: " + d1 +
                    " | after: y=" + G.p.y.toFixed(1) + " y0=" + y0.toFixed(1) + "]");
  }
});

check("walking reaches the chapter 1 exit", () => {
  const G = TFC.game, I = TFC.input;
  G.startChapter(0);
  let reached = false;
  for (let i = 0; i < 4000 && !reached; i++) {
    I.right = true;
    if (i % 30 === 0) { I.jumpPressed = true; I.jumpHeld = true; }
    if (i % 30 > 12) I.jumpHeld = false;
    G.update(1 / 60);
    I.consumeFrame();
    if (TFC.ui.mode === "chapter" || TFC.ui.mode === "story") { reached = true; }
  }
  if (!reached) throw new Error("never reached the exit of chapter 1");
});

check("special abilities execute without error", () => {
  TFC.save.spec1 = true; TFC.save.spec2 = true; TFC.save.ranged = true;
  TFC.game.p.specCd = 0; TFC.game.p.ranged = true;
  TFC.game.specialAbility();
  TFC.game.p.specCd = 0;
  TFC.save.spec1 = false;
  TFC.game.specialAbility();
});

check("ranged attack spends ammo", () => {
  const before = TFC.save.ammo;
  TFC.game.p.rngCd = 0;
  TFC.save.ammo = 3;
  TFC.game.rangedAttack();
  if (TFC.save.ammo !== 2) throw new Error("ammo not spent, was " + TFC.save.ammo);
});

/* ---------- boss ---------- */
check("chapter 4 spawns its boss", () => {
  TFC.game.startChapter(3);
  if (!TFC.game.boss) throw new Error("no boss in chapter 4");
});
check("boss dies when its HP is spent", () => {
  const B = TFC.game.boss;
  B.state = "idle";
  TFC.game.dealEnemyDamage(B, B.maxHp);
  if (!B.dead) throw new Error("boss survived lethal damage");
});
check("chapter 6 spawns the Heart", () => {
  TFC.game.startChapter(5);
  if (!TFC.game.boss) throw new Error("no boss in chapter 6");
  if (TFC.game.boss.maxHp < 100) throw new Error("final boss HP too low");
});

/* ---------- death ---------- */
check("fatal damage kills, respawn revives", () => {
  TFC.game.dealDamage(9999, true);
  if (!TFC.game.p.dead) throw new Error("player did not die");
  TFC.game.respawn();
  if (TFC.game.p.dead) throw new Error("player still dead after respawn");
  if (TFC.game.p.hp <= 0) throw new Error("HP not restored on respawn");
});

/* ---------- persistence ---------- */
check("save/load round-trip keeps progress", () => {
  TFC.save.chapter = 2;
  TFC.save.docs = ["d11", "d21"];
  TFC.save.secrets = ["s11"];
  TFC.save.flags = { "kill_ch1_1450": true };
  TFC.writeSave();
  const back = TFC.loadSave();
  if (!back) throw new Error("nothing loaded");
  if (back.chapter !== 2) throw new Error("chapter lost");
  if (back.docs.length !== 2) throw new Error("docs lost");
  if (!back.flags["kill_ch1_1450"]) throw new Error("flags lost");
});

/* ---------- UI screens ---------- */
check("settings screen renders", () => { TFC.ui.settings(); });
check("credits screen renders", () => { TFC.ui.credits(); });
check("pause screen renders", () => { TFC.ui.mode = "play"; TFC.ui.pause(); });
check("death screen renders", () => { TFC.ui.death(); });
check("chapter card renders", () => { TFC.ui.chapterCard(0, () => {}); });
check("chapter card calls back on Begin", () => {
  let called = false;
  TFC.ui.chapterCard(1, () => { called = true; });
  TFC.ui.handle("chapter-go");
  if (!called) throw new Error("chapter callback never fired");
});
check("ending A renders", () => { TFC.ui.ending("endingA"); });
check("ending B renders", () => { TFC.ui.ending("endingB"); });
check("dialogue renders and advances", () => {
  let done = false;
  TFC.ui.showDialogue(TFC.STORY.scenes.intro1, () => { done = true; });
  let guard = 0;
  while (TFC.ui.dlg && guard++ < 100) TFC.ui.handle("dlg-next");
  if (!done) throw new Error("dialogue did not complete");
});
check("choice screen selects and confirms", () => {
  let picked = null;
  TFC.ui.showChoice(TFC.STORY.choices.ch3, id => { picked = id; });
  if (!TFC.ui.choice) throw new Error("choice not shown");
  TFC.ui.choice.options.forEach(o => o.sel = o.id === "seal");
  TFC.ui.handle("pick-confirm");
  if (picked !== "seal") throw new Error("wrong option returned: " + picked);
});

/* ---------- every chapter boots and runs ---------- */
for (let i = 0; i < 6; i++) {
  check("chapter " + (i + 1) + " boots and survives 180 frames", () => {
    TFC.game.startChapter(i);
    const I = TFC.input;
    for (let f = 0; f < 180; f++) {
      I.right = f % 60 < 45;
      I.jumpPressed = (f % 35 === 0);
      I.jumpHeld = (f % 35) < 12;
      I.atkPressed = (f % 30 === 0);
      TFC.game.update(1 / 60);
      TFC.game.draw();
      I.consumeFrame();
    }
  });
}

console.log(results.join("\n"));
console.log("\n" + (failures === 0 ? "ALL PASS" : failures + " FAILURE(S)") +
            " — " + results.length + " checks");
process.exit(failures === 0 ? 0 : 1);
