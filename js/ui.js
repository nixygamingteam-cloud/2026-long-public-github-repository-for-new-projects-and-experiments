"use strict";
/* UI: screens, dialogue, HUD, menus. All offline; every button acts. */
TFC.ui = {
  mode: "title", // title|story|play|pause|dead|chapter|ending
  dlg: null, choice: null, toastT: 0, chapterT: 0,
  pausedFrom: null, chapterCb: null
};

TFC.ui.$ = id => document.getElementById(id);

TFC.ui.show = function (html) {
  const s = TFC.ui.$("screen");
  TFC.ui.$("screenInner").innerHTML = html;
  s.classList.remove("hidden");
  TFC.ui.bindScreenButtons();
};
TFC.ui.hide = function () { TFC.ui.$("screen").classList.add("hidden"); };
TFC.ui.inGame = () => ["play", "pause", "dead"].includes(TFC.ui.mode);

TFC.ui.bindScreenButtons = function () {
  const root = TFC.ui.$("screenInner");
  root.querySelectorAll("[data-act]").forEach(btn => {
    const act = btn.getAttribute("data-act");
    const fn = e => { e.preventDefault(); e.stopPropagation(); TFC.audio.init(); TFC.audio.resume(); TFC.ui.handle(act, btn); };
    btn.addEventListener("click", fn);
    btn.addEventListener("touchend", fn, { passive: false });
  });
};

TFC.ui.handle = function (act, btn) {
  const U = TFC.ui;
  TFC.audio.sfx("interact");
  switch (act) {
    case "new": U.confirmNew(); break;
    case "new-yes": TFC.game.newGame(); break;
    case "new-no": U.title(); break;
    case "continue": TFC.game.continueGame(); break;
    case "settings": U.settings(); break;
    case "settings-back": (U.pausedFrom === "pause") ? U.pause() : U.title(); break;
    case "credits": U.credits(); break;
    case "back": ((U.pausedFrom === "pause") ? U.pause() : U.title()); break;
    case "resume": U.resumeGame(); break;
    case "restart-cp": TFC.game.respawn(); U.resumeGame(); break;
    case "quit-title": TFC.game.toTitle(); break;
    case "retry": TFC.game.respawn(); U.resumeGame(); break;
    case "dlg-next": TFC.game.advanceDialogue(); break;
    case "dlg-skip": TFC.game.skipDialogue(); break;
    case "chapter-go": {
      const cb = U.chapterCb; U.chapterCb = null;
      U.resumeGame();
      if (cb) cb();
      break;
    }
    case "ending-title": TFC.game.toTitle(); break;
    case "pick": {
      if (U.choice) {
        const idx = parseInt(btn.getAttribute("data-i"), 10);
        U.choice.options.forEach((o, i) => o.sel = (i === idx));
        U.renderChoice();
      }
      break;
    }
    case "pick-confirm": {
      if (U.choice) {
        const sel = U.choice.options.find(o => o.sel) || U.choice.options[0];
        const cb = U.choice.cb; U.choice = null;
        TFC.audio.sfx("choice");
        if (cb) cb(sel.id);
      }
      break;
    }
  }
};

/* ---------- Title / menus ---------- */
TFC.ui.title = function () {
  const U = TFC.ui;
  U.mode = "title"; U.pausedFrom = null;
  TFC.audio.stopMusic();
  TFC.ui.hideHud();
  const has = TFC.hasSave();
  U.show(
    `<h1>THE FORGOTTEN</h1><h1>CIVILIZATION</h1>
     <div class="sub">A BURIED TRUTH &middot; ONE CHOICE THAT CHANGES EVERYTHING</div>
     <p class="center" style="font-size:13px">Best played in landscape &middot; Fully offline</p>
     <button class="mbtn" data-act="new">New Game</button>
     <button class="mbtn" data-act="continue" ${has ? "" : "disabled"}>Continue${has ? "" : " (no save yet)"}</button>
     <button class="mbtn" data-act="settings">Settings</button>
     <button class="mbtn" data-act="credits">Credits</button>`
  );
};

TFC.ui.confirmNew = function () {
  const U = TFC.ui;
  if (TFC.hasSave()) {
    U.show(
      `<h2>NEW GAME</h2>
       <p class="center">Starting a new campaign will <b>overwrite your saved progress</b>.</p>
       <button class="mbtn danger" data-act="new-yes">Start New Game (overwrite)</button>
       <button class="mbtn" data-act="new-no">Cancel</button>`
    );
  } else {
    TFC.game.newGame();
  }
};

TFC.ui.settings = function () {
  const U = TFC.ui, s = TFC.settings;
  if (U.mode !== "pause") U.mode = "settings";
  const row = (k, label) =>
    `<div class="setRow"><span>${label}</span><input type="range" min="0" max="100" value="${Math.round(s[k] * 100)}" data-set="${k}"></div>`;
  U.show(
    `<h2>SETTINGS</h2>
     ${row("master", "Master volume")}
     ${row("music", "Music")}
     ${row("sfx", "Effects")}
     <div class="setRow"><span>Text size</span><input type="range" min="80" max="130" value="${Math.round(s.textSize * 100)}" data-set="textSize"></div>
     <div class="setRow"><span>Touch button size</span><input type="range" min="80" max="140" value="${Math.round(s.touchSize * 100)}" data-set="touchSize"></div>
     <button class="mbtn" data-act="settings-back">Back</button>`
  );
  U.$("screenInner").querySelectorAll("[data-set]").forEach(inp => {
    inp.addEventListener("input", () => {
      const k = inp.getAttribute("data-set");
      let v = parseInt(inp.value, 10) / 100;
      if (k === "textSize" || k === "touchSize") v = parseInt(inp.value, 10) / 100;
      TFC.settings[k] = v;
      TFC.audio.settings.master = TFC.settings.master;
      TFC.audio.settings.music = TFC.settings.music;
      TFC.audio.settings.sfx = TFC.settings.sfx;
      TFC.audio.applySettings();
      TFC.saveSettings();
      TFC.game.applyTextSize();
      TFC.game.applyTouchSize();
    });
  });
};

TFC.ui.credits = function () {
  TFC.ui.show(
    `<h2>CREDITS</h2>
     <p class="center">THE FORGOTTEN CIVILIZATION — Episode One</p>
     <div class="credit">Design, story, code &amp; art — built for offline mobile play</div>
     <div class="credit">Engine: custom HTML5 Canvas &middot; Sound: synthesized, no downloads</div>
     <div class="credit">Your progress never leaves this device.</div>
     <button class="mbtn" data-act="back">Back</button>`
  );
};

/* ---------- HUD ---------- */
TFC.ui.hideHud = function () {
  ["hud", "touch"].forEach(id => TFC.ui.$(id).classList.add("hidden"));
  TFC.ui.$("bossWrap").classList.add("hidden");
};
TFC.ui.showHud = function () {
  TFC.ui.$("hud").classList.remove("hidden");
  const touch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  TFC.ui.$("touch").classList.toggle("hidden", !touch);
  if (touch) { TFC.game.applyTouchSize(); }
};

TFC.ui.updateHud = function (p, lvl) {
  const s = TFC.save;
  if (!s) return;
  TFC.ui.$("hpBar").style.width = Math.max(0, (p.hp / p.maxHp) * 100) + "%";
  TFC.ui.$("hpText").textContent = Math.ceil(p.hp) + " / " + p.maxHp;
  TFC.ui.$("ammoText").textContent = s.ranged ? (s.ammo + " / " + s.maxAmmo) : "\u2014";
  const hasSpec = s.spec1 || s.spec2;
  const specReady = p.specCd <= 0 && hasSpec;
  TFC.ui.$("specBar").style.width = hasSpec
    ? (specReady ? "100%" : Math.max(0, 100 - (p.specCd / TFC.PLAYER_TUNE.spec1Cd) * 100) + "%")
    : "0%";
  // objective
  const obj = TFC.ui.$("objective");
  if (lvl.objective && TFC.game.objT > 0) {
    obj.textContent = lvl.objective;
    obj.classList.remove("hidden");
  } else obj.classList.add("hidden");
  // contextual interaction tip + use button
  const tip = TFC.ui.$("interactTip");
  const useBtn = TFC.ui.$("btnUse");
  const near = TFC.game.nearInteractable ? TFC.game.nearInteractable() : null;
  if (near) {
    tip.textContent = near.label;
    tip.classList.remove("hidden");
    if (useBtn) { useBtn.classList.remove("hidden"); useBtn.textContent = near.short; }
  } else {
    tip.classList.add("hidden");
    if (useBtn) useBtn.classList.add("hidden");
  }
  // boss bar
  const bw = TFC.ui.$("bossWrap");
  const b = TFC.game.boss;
  if (b && !b.dead && b.state !== "intro") {
    bw.classList.remove("hidden");
    TFC.ui.$("bossName").textContent = b.name;
    TFC.ui.$("bossBar").style.width = Math.max(0, (b.hp / b.maxHp) * 100) + "%";
  } else bw.classList.add("hidden");
  // toast
  const toast = TFC.ui.$("toast");
  if (TFC.ui.toastT > 0) toast.classList.remove("hidden");
  else toast.classList.add("hidden");
};

TFC.ui.toast = function (msg, dur) {
  TFC.ui.$("toast").textContent = msg;
  TFC.ui.toastT = dur || 2.5;
};

/* ---------- Dialogue ---------- */
TFC.ui.showDialogue = function (lines, onDone) {
  TFC.ui.dlg = { lines: lines.slice(), i: 0, onDone };
  TFC.ui.mode = "story";
  TFC.ui.renderDlg();
};
TFC.ui.renderDlg = function () {
  const d = TFC.ui.dlg;
  if (!d || d.i >= d.lines.length) {
    const cb = d ? d.onDone : null;
    TFC.ui.dlg = null;
    TFC.ui.hide();
    TFC.ui.mode = "play";
    if (cb) cb();
    return;
  }
  const line = d.lines[d.i];
  TFC.ui.show(
    `${line.sp ? `<div class="speaker">${line.sp}</div>` : ""}
     <div id="dlgText">${line.tx}</div>
     <button class="mbtn" data-act="dlg-next">${d.i === d.lines.length - 1 ? "Continue \u25B6" : "Next \u25B6"}</button>
     <button class="mbtn" data-act="dlg-skip" style="font-size:13px;opacity:.7">Skip scene</button>`
  );
  TFC.game.applyTextSize();
};

/* ---------- Choice ---------- */
TFC.ui.showChoice = function (choiceDef, cb) {
  const U = TFC.ui;
  U.mode = "story";
  U.choice = {
    prompt: choiceDef.prompt,
    options: choiceDef.options.map((o, i) => ({ id: o.id, label: o.label, sel: i === 0 })),
    cb
  };
  U.renderChoice();
};
TFC.ui.renderChoice = function () {
  const c = TFC.ui.choice;
  const btns = c.options.map((o, i) =>
    `<button class="mbtn choice${o.sel ? " selected" : ""}" data-act="pick" data-i="${i}">${o.sel ? "\u25C6 " : "\u25C7 "}${o.label}</button>`
  ).join("");
  TFC.ui.show(
    `<h2>A CHOICE THAT MATTERS</h2>
     <p class="center">${c.prompt}</p>
     ${btns}
     <button class="mbtn" data-act="pick-confirm">Confirm choice</button>`
  );
};

/* ---------- Chapter card / death / pause / ending ---------- */
TFC.ui.chapterCard = function (idx, cb) {
  const c = TFC.STORY.chapters[idx];
  TFC.ui.mode = "chapter";
  TFC.ui.chapterT = 3.2;
  TFC.ui.chapterCb = cb || null;
  TFC.audio.sfx("chapter");
  TFC.ui.show(
    `<div class="sub">CHAPTER ${idx + 1} OF 6</div>
     <h2>${c.title}</h2>
     <div class="sub">${c.sub}</div>
     <p class="center" style="white-space:pre-line">${c.card}</p>
     <button class="mbtn" data-act="chapter-go">Begin \u25B6</button>`
  );
};

TFC.ui.pause = function () {
  const U = TFC.ui;
  if (U.mode === "play") {
    U.mode = "pause"; U.pausedFrom = "pause";
    U.show(
      `<h2>PAUSED</h2>
       <button class="mbtn" data-act="resume">Resume</button>
       <button class="mbtn" data-act="settings">Settings</button>
       <button class="mbtn" data-act="restart-cp">Restart from checkpoint</button>
       <button class="mbtn danger" data-act="quit-title">Exit to title</button>`
    );
  } else if (U.mode === "pause") {
    U.resumeGame();
  }
};
TFC.ui.resumeGame = function () {
  TFC.ui.hide();
  TFC.ui.mode = "play";
  TFC.ui.pausedFrom = null;
};

TFC.ui.death = function () {
  TFC.ui.mode = "dead";
  TFC.ui.show(
    `<h2 style="color:#c96a5a">YOU FELL</h2>
     <p class="center">The tomb keeps what it catches — but not your story.<br>Discoveries, upgrades and choices are kept.</p>
     <button class="mbtn" data-act="retry">Return to checkpoint</button>
     <button class="mbtn danger" data-act="quit-title">Exit to title</button>`
  );
};

TFC.ui.ending = function (which) {
  TFC.ui.mode = "ending";
  TFC.audio.stopMusic();
  TFC.audio.startMusic("hope");
  const scene = TFC.STORY.scenes[which];
  const title = which === "endingA" ? "ENDING A — THE SEALED TRUTH" : "ENDING B — THE CARRIED FIRE";
  TFC.ui.show(
    `<div class="sub">EPISODE ONE &middot; COMPLETE</div>
     <h2>${title}</h2>
     <div id="dlgText">${scene.map(l => (l.sp ? `<div class="speaker">${l.sp}</div>` : "") + `<p>${l.tx}</p>`).join("")}</div>
     <p class="center" style="font-size:13px">…to be continued. Something in the deep road is learning to walk.</p>
     <button class="mbtn" data-act="ending-title">Return to title</button>`
  );
};
