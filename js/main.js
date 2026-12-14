"use strict";
/* ============================================================
   THE FORGOTTEN CIVILIZATION — main game loop & systems
   Playable offline. No network dependency.
   ============================================================ */
TFC.game = {
  isPlaying: false,
  frameTime: 0,
  lastTime: null,
  lvl: null,
  p: null,
  entities: [], projectiles: [], particles: [],
  boss: null,
  chat: null,
  choice: null,
  levelIdx: 0,
  enterSeq: null,

  init() {
    TFC.canvas = document.getElementById("game");
    TFC.ctx = TFC.canvas.getContext("2d", { alpha: false });
    TFC.fitCanvas();
    window.addEventListener("resize", () => TFC.fitCanvas());
    TFC.bindInput();
    TFC.audio.init();
    TFC.audio.resume();
    TFC.loadSettings();
    this.applyTouchSize();
    this.resetLevelState();
  },

  resetLevelState() {
    this.entities = []; this.projectiles = []; this.particles = [];
    this.boss = null; this.chat = null; this.choice = null;
  },

  applyTextSize() {
    const scale = TFC.settings.textSize || 1;
    const inner = document.getElementById("screenInner");
    if (inner) inner.style.fontSize = Math.round(16 * scale) + "px";
    document.querySelectorAll("#dlgText, .mbtn, .speaker, .credit").forEach(el => {
      el.style.fontSize = "";
    });
    const dlg = document.getElementById("dlgText");
    if (dlg) dlg.style.fontSize = Math.round(16 * scale) + "px";
  },
  applyTouchSize() {
    const s = TFC.settings.touchSize;
    const root = document.getElementById("touch");
    if (!root) return;
    const scale = s;
    root.querySelectorAll(".tbtn").forEach(btn => {
      const base = btn.classList.contains("big") ? 76 : (btn.classList.contains("small") ? 52 : 64);
      btn.style.width = Math.floor(base * scale) + "px";
      btn.style.height = Math.floor(base * scale) + "px";
    });
    const use = document.getElementById("btnUse");
    if (use) use.style.width = Math.floor(76 * scale) + "px";
  },

  /* ---------- Game start ---------- */
  newGame() {
    const s = TFC.defaultSave();
    s.createdAt = Date.now();
    TFC.save = s;
    TFC.writeSave();
    this.startChapter(0);
  },

  continueGame() {
    const s = TFC.loadSave();
    if (!s) { TFC.ui.toast("No saved campaign found.", 2); return; }
    TFC.save = s;
    TFC.audio.init(); TFC.audio.resume();
    this.startChapter(Math.max(0, s.chapter || 0));
  },

  startChapter(idx) {
    this.levelIdx = idx;
    const lvel = TFC.LEVELS[idx];
    this.lvl = lvel;
    this.p = TFC.newPlayer(lvel.spawn.x, lvel.spawn.y);
    if (TFC.save) {
      this.p.hp = TFC.save.hp; this.p.maxHp = TFC.save.maxHp;
      this.p.ammo = TFC.save.ammo; this.p.maxAmmo = TFC.save.maxAmmo;
      this.p.doubleJump = TFC.save.doubleJump;
      this.p.ranged = TFC.save.ranged;
      this.p.spec1 = TFC.save.spec1; this.p.spec2 = TFC.save.spec2;
      this.p.specCd = TFC.save.specCd || 0;
    }
    this.resetLevelState();
    this._cpSaved = false;
    this._exiting = false;
    // reset per-load trigger state (level defs are shared objects)
    (lvel.triggers || []).forEach(tr => { tr.done = false; });
    // restore persistent discoveries already collected
    const sc = TFC.save || {};
    const docs = sc.docs || [], secs = sc.secrets || [];
    const flags = sc.flags || {};
    (lvel.docs || []).forEach(d => { if (docs.indexOf(d.id) >= 0) d.seen = true; });
    (lvel.secrets || []).forEach(s => { if (secs.indexOf(s.id) >= 0) s.seen = true; });
    (lvel.pickups || []).forEach(pk => { if (flags["pick_" + lvel.name + "_" + pk.x]) pk.taken = true; });
    // spawn regular enemies
    (lvel.enemies || []).forEach(def => {
      if (flags["kill_" + lvel.name + "_" + Math.round(def.x)]) return;
      this.entities.push(TFC.spawnEnemy(def, idx));
    });
    if (lvel.boss) {
      this.boss = TFC.spawnBoss(lvel.boss, idx);
      if (flags["boss_" + lvel.name]) this.boss.dead = true;
    }
    this.resetCamera();
    TFC.ui.hide();
    TFC.ui.mode = "play";
    TFC.isPlaying = true;
    TFC.ui.showHud();
    TFC.audio.startMusic(lvel.music);
    TFC.lastTime = TFC.now();
    TFC.frameTime = 0;
    this.objT = 4.0;
    if (this._rafId) { cancelAnimationFrame(this._rafId); this._rafId = null; }
    this.run();
  },

  toTitle() {
    TFC.isPlaying = false;
    if (this._rafId) { cancelAnimationFrame(this._rafId); this._rafId = null; }
    TFC.audio.stopMusic();
    TFC.ui.hide();
    TFC.ui.hideHud();
    TFC.ui.title();
  },

  /* ---------- Loop ---------- */
  run() {
    if (!TFC.isPlaying) { this._rafId = null; return; }
    const now = TFC.now();
    const dt = Math.min(now - (TFC.lastTime || now), 0.25);
    TFC.lastTime = now;
    TFC.frameTime += dt;
    if (TFC.save) TFC.save.playTime = (TFC.save.playTime || 0) + dt;

    this.update(dt);
    this.draw();
    this._rafId = requestAnimationFrame(() => this.run());
  },

  nearInteractable() {
    if (!this.p || !this.lvl) return null;
    const G = this.p;
    const box = { x: G.x + G.face * 24 - 16, y: G.y + 8, w: 36, h: 20 };
    for (const pk of (this.lvl.pickups || [])) if (!pk.taken && TFC.rectsOverlap(box, pk)) return { label: "Pick up", short: "TAKE" };
    for (const d of (this.lvl.docs || [])) if (!d.seen && TFC.rectsOverlap(box, { x: d.x - 16, y: d.y - 16, w: 32, h: 32 })) return { label: "Read record", short: "READ" };
    for (const s of (this.lvl.secrets || [])) if (!s.seen && TFC.rectsOverlap(box, { x: s.x - 16, y: s.y - 16, w: 32, h: 32 })) return { label: "Search cache", short: "SEARCH" };
    return null;
  },

  /* ---------- Interaction / dialogue ---------- */
  interact() {
    if (!this.p || !this.lvl) return;
    const G = this.p;
    const box = { x: G.x + G.face * 24 - 16, y: G.y + 8, w: 36, h: 20 };
    // pickup
    for (const pk of (this.lvl.pickups || [])) {
      if (!pk.taken && TFC.rectsOverlap(box, pk)) {
        pk.taken = true;
        const s = TFC.save;
        if (s) { (s.flags || (s.flags = {}))["pick_" + this.lvl.name + "_" + pk.x] = true; TFC.writeSave(); }
        this.applyPickup(pk.kind);
        return;
      }
    }
    // doc / secret
    for (const d of (this.lvl.docs || [])) {
      if (!d.seen && TFC.rectsOverlap(box, { x: d.x - 16, y: d.y - 16, w: 32, h: 32 })) {
        d.seen = true;
        if (TFC.STORY.docs[d.id] && !TFC.save.docs.includes(d.id)) TFC.save.docs.push(d.id);
        TFC.audio.sfx("secret");
        TFC.ui.toast("Record found.", 3);
        TFC.writeSave();
        return;
      }
    }
    for (const s of (this.lvl.secrets || [])) {
      if (!s.seen && TFC.rectsOverlap(box, { x: s.x - 16, y: s.y - 16, w: 32, h: 32 })) {
        s.seen = true;
        TFC.save.secrets.push(s.id);
        TFC.audio.sfx("secret");
        TFC.ui.toast(TFC.STORY.secrets[s.id] || "Secret found.", 4);
        TFC.writeSave();
        return;
      }
    }
    // checkpoint activation handled by touch below; interaction mostly for things
  },

  advanceDialogue() {
    if (!TFC.ui.dlg) return;
    TFC.ui.dlg.i++;
    TFC.ui.renderDlg();
  },
  skipDialogue() {
    const d = TFC.ui.dlg;
    if (!d) return;
    d.i = d.lines.length;
    TFC.ui.renderDlg();
  },

  /* ---------- Pickups / progression ---------- */
  applyPickup(kind) {
    const P = this.p;
    const s = TFC.save;
    if (kind === "blade") { TFC.audio.sfx("interact"); TFC.ui.toast("Trench blade acquired.", 3); return; } // tutorial only
    if (kind === "doublejump") { P.jumps = 2; TFC.save.doubleJump = true; TFC.audio.sfx("special"); TFC.ui.toast("Ability unlocked: Double Jump.", 3); return; }
    if (kind === "ranged") { P.ranged = true; TFC.save.ranged = true; TFC.ui.toast("Ranged arm acquired.", 3); return; }
    if (kind === "spec1") { P.spec1 = true; TFC.save.spec1 = true; TFC.ui.toast("Special ability: Burst.", 3); return; }
    if (kind === "spec2") { P.spec2 = true; TFC.save.spec2 = true; TFC.ui.toast("Special ability: Lantern gaze.", 3); return; }
    if (kind === "health") { P.hp = Math.min(P.maxHp, P.hp + 30); TFC.save.hp = P.hp; TFC.audio.sfx("checkpoint"); TFC.ui.toast("Health restored.", 3); return; }
  },

  /* ---------- Combat & damage ---------- */
  dealDamage(amount, force) {
    if (this.p.dead) return;
    if (!force) {
      if (TFC.ui.choice) return;
      if (this.p.iframes > 0 || this.p.stagger > 0) return;
    }
    this.p.hp = Math.max(0, this.p.hp - amount);
    this.p.iframes = 0.9;
    this.p.stagger = 0.18;
    this.p.hurtT = 0.4;
    TFC.audio.sfx("hurt");
    TFC.shake = Math.min(TFC.shake + 6, 14);
    TFC.save.hp = this.p.hp; TFC.writeSave();
    if (this.p.hp <= 0) this.die();
  },

  dealEnemyDamage(ent, amount) {
    ent.hp -= amount;
    ent.hurtT = 0.25;
    TFC.audio.sfx("hitEnemy");
    if (ent.hp <= 0 && !ent.dead) this.killEnemy(ent);
  },

  killEnemy(ent) {
    ent.dead = true; ent.deadT = 0;
    TFC.audio.sfx(ent.boss ? "bossHit" : "enemyDie");
    const s = TFC.save;
    if (s) {
      const f = s.flags || (s.flags = {});
      if (ent.boss) f["boss_" + this.lvl.name] = true;
      else f["kill_" + this.lvl.name + "_" + Math.round(ent.x)] = true;
      TFC.writeSave();
    }
    const ex = ent.x + ent.w / 2, ey = ent.y + ent.h / 2;
    for (let i = 0; i < 8; i++) this.addParticle(ex, ey, ent.boss ? "#e8b4a0" : "#e8dfc8", (Math.random() - 0.5) * 180, (Math.random() - 0.5) * 180, 0.4 + Math.random() * 0.8);
    if (ent.boss) { TFC.shake = 16; TFC.audio.stopMusic(); }
  },

  /* ---------- Death / respawn / checkpoint ---------- */
  die() {
    this.p.dead = true;
    TFC.audio.sfx("die");
    TFC.audio.stopMusic();
    setTimeout(() => TFC.ui.death(), 500);
  },

  respawn() {
    const lvl = this.lvl;
    const cp = lvl.checkpoints[lvl.checkpoints.length - 1] || { x: lvl.spawn.x, y: lvl.spawn.y };
    const s = TFC.save;
    this.p.x = cp.x; this.p.y = cp.y; this.p.vx = 0; this.p.vy = 0;
    this.p.hp = Math.max(10, Math.min(s.hp || 100, s.maxHp || 100));
    this.p.maxHp = s.maxHp || 100;
    this.p.ammo = s.ammo || 6; this.p.maxAmmo = s.maxAmmo || 6;
    this.p.dead = false; this.p.iframes = 1.0; this.p.stagger = 0;
    this.p.state = "idle";
    this._cpSaved = true;
    TFC.save.hp = this.p.hp; TFC.writeSave();
    TFC.ui.mode = "play";
    TFC.audio.startMusic(lvl.music);
    TFC.writeSave();
  },

  /* ---------- Camera ---------- */
  resetCamera() { TFC.camX = this.p.x - TFC.W / 2; TFC.camY = TFC.H / 2 - 60; },
  updateCamera(dt) {
    const targetX = this.p.x - TFC.W / 2;
    const targetY = this.p.y - TFC.H / 2 + 40;
    TFC.camX = TFC.lerp(TFC.camX, targetX, 1 - Math.pow(0.02, dt * 60));
    TFC.camY = TFC.lerp(TFC.camY, targetY, 1 - Math.pow(0.04, dt * 60));
    TFC.camX = TFC.clamp(TFC.camX, 0, this.lvl.w - TFC.W);
    TFC.camY = TFC.clamp(TFC.camY, 0, Math.max(0, this.lvl.h - TFC.H));
  },

  /* ---------- Physics ---------- */
  solidsFor(box) { return this.lvl.solids; },
  collideEntity(ent, solids) {
    // returns contact booleans
    const res = { left: false, right: false, top: false, bottom: false };
    for (const s of solids) {
      if (!TFC.rectsOverlap(ent, s)) continue;
      // penetration depths on each axis
      const overlapX = Math.min(ent.x + ent.w, s.x + s.w) - Math.max(ent.x, s.x);
      const overlapY = Math.min(ent.y + ent.h, s.y + s.h) - Math.max(ent.y, s.y);
      if (overlapX <= 0 || overlapY <= 0) continue;
      if (overlapX < overlapY) {
        // resolve horizontally: push out the way we came from
        if (ent.x + ent.w / 2 < s.x + s.w / 2) { ent.x = s.x - ent.w; res.right = true; }
        else { ent.x = s.x + s.w; res.left = true; }
        ent.vx = 0;
      } else {
        // resolve vertically
        if (ent.y + ent.h / 2 < s.y + s.h / 2) { ent.y = s.y - ent.h; res.bottom = true; }
        else { ent.y = s.y + s.h; res.top = true; }
        ent.vy = 0;
      }
    }
    return res;
  },

  playerMovement(dt, I) {
    const P = this.p;
    const T = TFC.PLAYER_TUNE;
    const isSlide = P.slideT > 0;
    if (P.stagger > 0) {
      P.stagger -= dt; P.vx *= Math.max(0, 1 - dt * 8);
      P.vy += T.gravity * dt;
      P.x += P.vx * dt;
      P.y += P.vy * dt;
      const c = this.collideEntity(P, this.lvl.solids);
      P.onGround = !!c.bottom;
      return;
    }
    if (isSlide) {
      P.slideT -= dt;
      P.vx = P.face * T.slideSpeed * Math.pow(0.4, 1 - P.slideT / T.slideTime);
      if (P.slideT <= 0) { P.slideT = 0; P.slideCd = T.slideCd; }
      P.vy += T.gravity * dt;
      P.x += P.vx * dt;
      P.y += P.vy * dt;
      const c = this.collideEntity(P, this.lvl.solids);
      P.onGround = !!c.bottom;
      return;
    }
    if (P.grab) {
      // hanging from ledge
      const cx = P.grab.x - P.face * P.w / 2;
      P.x = cx; P.y = P.grab.y - P.h;
      P.vx = 0; P.vy = 0; P.onGround = true;
      if (I.left && P.face === 1) { P.face = -1; }
      if (I.right && P.face === -1) { P.face = 1; }
      if (!I.left && !I.right && (I.jumpHeld || I.jumpPressed)) {
        // pull up
        P.grab = null; P.state = "idle"; P.vy = -260; P.vx = P.face * 120;
        TFC.audio.sfx("grab");
        return;
      }
      if (!I.left && !I.right && I.slidePressed) {
        P.grab = null; P.state = "idle"; P.vx = P.face * 60; P.vy = -60;
        return;
      }
      if (I.jumpPressed) {
        P.grab = null; P.state = "fall"; P.vx = P.face * 150; P.vy = -330;
        P.jumps = 1;
        TFC.audio.sfx("jump");
        return;
      }
      return;
    }
    // normal ground/air
    const ax = (I.left ? -1 : 0) + (I.right ? 1 : 0);
    const target = ax * T.runSpeed;
    const acc = P.onGround ? T.accel : T.airAccel;
    P.vx = TFC.lerp(P.vx, target, acc * dt / Math.max(0.01, Math.abs(target - P.vx) + 0.01));
    if (ax === 0 && P.onGround) P.vx *= Math.pow(0.15, dt * 60);
    P.vy += T.gravity * dt;
    if (P.vy > T.fallMax) P.vy = T.fallMax;

    // jump buffer / coyote
    if (I.jumpPressed) P.jumpBuf = T.buffer;
    else if (P.jumpBuf > 0) P.jumpBuf = Math.max(0, P.jumpBuf - dt);
    if (P.onGround) { P.jumps = 0; P.coyote = T.coyote; }
    else P.coyote = Math.max(0, P.coyote - dt);

    const canJump = P.coyote > 0 || P.jumps > 0;
    if (I.jumpPressed && canJump && P.jumpBuf > 0 && P.jumps < 2 && P.vy > -10) {
      // y grows downward: jumping means a negative velocity
      P.vy = (P.onGround || P.jumps === 0) ? -T.jumpV : -T.doubleV;
      P.jumps++;
      P.jumpBuf = 0; P.coyote = 0;
      TFC.audio.sfx(P.jumps === 1 ? "jump" : "doublejump");
      P.state = "jump";
    }
    if (!I.jumpHeld && P.vy < 0) P.vy *= T.jumpCut;

    // slide
    if (I.slidePressed && P.onGround && Math.abs(P.vx) > 60 && P.slideCd <= 0) {
      P.slideT = T.slideTime; P.slideCd = T.slideCd;
      TFC.audio.sfx("slide");
    }

    // --- integrate position, then resolve collisions ---
    P.x += P.vx * dt;
    P.y += P.vy * dt;

    const c = this.collideEntity(P, this.lvl.solids);
    P.onGround = c.bottom;
    if (!c.bottom) P.onGround = false;

    // ledge grab on wall slide
    if (!P.onGround && P.vy > 40 && (c.left || c.right)) {
      const side = c.left ? -1 : 1;
      const ledgeX = c.left ? (this.lvl.solids.find(s => s.x + s.w === P.x) || {}).x : 0;
      // simple: if facing wall, can grab
      if (P.face === side) {
        // validate ledge: solid below the wall edge within short distance
        const testY = P.y + P.h + 4;
        const hasLedge = this.lvl.solids.some(s => {
          const near = Math.abs((c.left ? s.x + s.w : s.x) - (P.x + (c.left ? 0 : P.w))) < 6;
          return near && s.y >= testY && s.y <= testY + 120;
        });
        if (hasLedge) {
          P.grab = { x: c.left ? P.x : P.x + P.w, y: P.y - 4, dir: side };
          P.state = "grab"; TFC.audio.sfx("grab"); return;
        }
      }
    }

    // state label
    if (P.onGround) P.state = Math.abs(P.vx) > 20 ? "run" : "idle";
    else if (P.vy < -30) P.state = "jump";
    else P.state = "fall";
  },

  attack() {
    const P = this.p;
    if (P.atkCd > 0 || P.slideT > 0 || P.grab) return;
    P.atkT = TFC.PLAYER_TUNE.meleeTime;
    P.atkCd = TFC.PLAYER_TUNE.meleeCd;
    P.atkHitDone = false;
    TFC.audio.sfx("swing");
    P.state = "atk";
    setTimeout(() => { P.atkHitDone = true; }, 100);
  },

  rangedAttack() {
    const P = this.p;
    if (!P.ranged || P.rngCd > 0 || P.atkT > 0 || TFC.save.ammo <= 0 || P.grab) return;
    P.rngCd = TFC.PLAYER_TUNE.rangedCd;
    TFC.save.ammo--;
    TFC.audio.sfx("shoot");
    this.projectiles.push(TFC.newProjectile(P.x + P.w / 2, P.y + P.h / 2 - 6, P.face * TFC.PLAYER_TUNE.rangedSpeed, true, TFC.PLAYER_TUNE.rangedDmg));
  },

  specialAbility() {
    const P = this.p;
    const s = TFC.save;
    if ((!s.spec1 && !s.spec2) || P.specCd > 0 || P.grab || P.specActive > 0) return;
    P.specCd = TFC.PLAYER_TUNE.spec1Cd;
    if (s.spec1) {
      P.specActive = TFC.PLAYER_TUNE.spec1Time;
      // Burst: damage all enemies within radius
      const r = TFC.PLAYER_TUNE.spec1Radius;
      for (const e of this.entities) {
        if (e.dead) continue;
        const dx = (e.x + e.w / 2) - (P.x + P.w / 2);
        const dy = (e.y + e.h / 2) - (P.y + P.h / 2);
        if (dx * dx + dy * dy < r * r) {
          this.dealEnemyDamage(e, TFC.PLAYER_TUNE.spec1Dmg);
          const angle = Math.atan2(dy, dx);
          e.vx = Math.cos(angle) * 200;
          e.vy = Math.sin(angle) * 150;
        }
      }
      // burst vs boss
      const B = this.boss;
      if (B && !B.dead) {
        const dx = (B.x + B.w / 2) - (P.x + P.w / 2);
        const dy = (B.y + B.h / 2) - (P.y + P.h / 2);
        if (dx * dx + dy * dy < r * r) {
          this.dealEnemyDamage(B, TFC.PLAYER_TUNE.spec1Dmg);
          B.stagger = 0.6; B.state = "stagger";
          TFC.shake = Math.min(TFC.shake + 6, 14);
        }
      }
    } else if (s.spec2) {
      P.specActive = TFC.PLAYER_TUNE.spec2Time;
      // Lantern gaze: reveal all secrets in the level
      for (const sec of (this.lvl.secrets || [])) {
        if (!sec.seen) {
          sec.seen = true;
          TFC.save.secrets.push(sec.id);
          TFC.audio.sfx("secret");
          TFC.ui.toast("Hidden trace revealed.", 3);
        }
      }
      TFC.writeSave();
    }
    TFC.audio.sfx("special");
    TFC.shake = Math.min(TFC.shake + 4, 10);
  },

  updateEntities(dt, I) {
    const P = this.p;
    // projectiles
    for (const pr of this.projectiles) {
      pr.x += pr.vx * dt; pr.life -= dt;
    }
    this.projectiles = this.projectiles.filter(pr => pr.life > 0 && !pr.dead);

    // projectile vs entities
    for (const pr of this.projectiles) {
      const targets = pr.friendly ? this.entities : [P];
      for (const e of targets) {
        if (e.dead) continue;
        if (TFC.rectsOverlap(pr, e)) {
          pr.dead = true;
          if (pr.friendly) this.dealEnemyDamage(e, pr.dmg);
          else this.dealDamage(pr.dmg);
          break;
        }
      }
      // projectile vs boss
      if (!pr.dead && pr.friendly) {
        const B = this.boss;
        if (B && !B.dead && TFC.rectsOverlap(pr, B)) {
          pr.dead = true;
          this.dealEnemyDamage(B, pr.dmg);
          B.stagger = 0.3; B.state = "stagger";
          TFC.shake = Math.min(TFC.shake + 3, 10);
        }
      }
    }
    // drop projectiles spent this frame
    this.projectiles = this.projectiles.filter(pr => !pr.dead && pr.life > 0);

    // melee hitbox
    if (P.atkT > 0 && !P.atkHitDone) {
      P.atkHitDone = true;
      const mx = P.face > 0 ? P.x + P.w : P.x - TFC.PLAYER_TUNE.meleeRange;
      const mbox = { x: mx, y: P.y + 8, w: TFC.PLAYER_TUNE.meleeRange, h: P.h - 16 };
      for (const e of this.entities) {
        if (e.dead) continue;
        if (TFC.rectsOverlap(mbox, e)) {
          this.dealEnemyDamage(e, TFC.PLAYER_TUNE.meleeDmg[Math.min(3, TFC.save.upgrades.blade || 0)]);
        }
      }
      // melee vs boss
      const B = this.boss;
      if (B && !B.dead && TFC.rectsOverlap(mbox, B)) {
        this.dealEnemyDamage(B, TFC.PLAYER_TUNE.meleeDmg[Math.min(3, TFC.save.upgrades.blade || 0)]);
        B.stagger = 0.4; B.state = "stagger";
        TFC.shake = Math.min(TFC.shake + 4, 10);
      }
    }

    // enemies
    for (const e of this.entities) {
      if (e.dead) { e.deadT += dt; continue; }
      const D = TFC.ENEMY_DEFS[e.type];
      // contact with player
      if (!P.dead && P.iframes <= 0 && P.stagger <= 0 && TFC.rectsOverlap(P, e)) {
        this.dealDamage(e.dmg);
        P.iframes = 0.7;
      }
      // ai
      if (e.type === "crawler") {
        e.t += dt;
        const dir = e.x < P.x ? 1 : -1;
        e.face = dir;
        const tx = e.x + dir * D.speed * dt;
        const test = { x: tx, y: e.y, w: e.w, h: e.h };
        const blocked = this.lvl.solids.some(s => TFC.rectsOverlap(test, s));
        if (!blocked) e.x = tx;
        else { e.face = -dir; e.t = 0; }
        // edge turn
        const floorTest = { x: e.x + (dir > 0 ? e.w - 4 : 4), y: e.y + e.h + 6, w: 6, h: 6 };
        if (!this.lvl.solids.some(s => TFC.rectsOverlap(floorTest, s))) { e.face = -dir; e.t = 0; }
      } else if (e.type === "brute") {
        e.t += dt;
        const dir = Math.abs(e.x - P.x) > 120 ? (e.x < P.x ? 1 : -1) : 0;
        if (e.atkT <= 0 && Math.abs(e.x - P.x) < 160 && Math.abs(e.y - P.y) < 80) {
          e.atkT = 1.0; e.telegraph = 0.6;
        }
        if (e.atkT > 0) {
          e.atkT -= dt; e.telegraph -= dt;
          if (e.atkT <= 0) {
            this.spawnAreaAttack(e.x + (e.face > 0 ? e.w : -40), e.y, e.face * 200, 180, 44, false);
            e.atkT = 2.4;
          }
        } else if (dir !== 0) {
          const tx = e.x + dir * D.speed * dt;
          const test = { x: tx, y: e.y, w: e.w, h: e.h };
          if (!this.lvl.solids.some(s => TFC.rectsOverlap(test, s))) e.x = tx;
        }
        e.face = dir || e.face;
      } else if (e.type === "shooter") {
        e.t += dt;
        if (e.shootCd > 0) e.shootCd -= dt;
        if (e.shootCd <= 0 && Math.abs(e.x - P.x) < 300 && Math.abs(e.y - P.y) < 200) {
          e.shootCd = 1.6;
          this.projectiles.push(TFC.newProjectile(e.x + e.w / 2, e.y + e.h / 2, P.x < e.x ? -260 : 260, false, D.dmg));
        }
      } else if (e.type === "shield") {
        e.t += dt;
        const dir = e.x < P.x ? 1 : -1;
        e.face = dir;
        const tx = e.x + dir * (D.speed * 0.8) * dt;
        const test = { x: tx, y: e.y, w: e.w, h: e.h };
        if (!this.lvl.solids.some(s => TFC.rectsOverlap(test, s))) e.x = tx;
      } else if (e.type === "wisp") {
        e.t += dt * 1.5;
        const ax = Math.sin(e.t) * 60;
        const ay = Math.cos(e.t * 1.3) * 40;
        e.x = P.x / 2 + e.x / 2 + ax * Math.sin(dt); // float toward player slowly
        e.y += (P.y + 26 - e.y) * 0.5 * dt;
      }
      this.applyEnemyGravity(e, dt);
    }

    // boss
    if (this.boss && !this.boss.dead) {
      const B = this.boss;
      if (!P.dead && P.iframes <= 0 && P.stagger <= 0 && B.state !== "intro" && TFC.rectsOverlap(P, B)) {
        this.dealDamage(B.dmg);
        P.iframes = 0.7;
        P.vy = -300; P.vx = -P.face * 150; P.stagger = 0.18;
      }
      this.updateBoss(dt);
    }
    if (this.boss && this.boss.dead) this.boss.deadT += dt;

    this.entities = this.entities.filter(e => !e.dead || e.deadT < 1.0);
  },

  spawnAreaAttack(x, y, vx, range, dmg, friendly) {
    this.projectiles.push({ x, y, w: range, h: 26, vx, friendly, dmg, life: 0.5, dead: false, area: true });
  },

  applyEnemyGravity(e, dt) {
    e.vy += 1700 * dt;
    const c = this.collideEntity(e, this.lvl.solids);
    e.onGround = c.bottom;
    if (!e.onGround) e.y += e.vy * dt;
  },

  updateBoss(dt) {
    const B = this.boss;
    const P = this.p;
    B.t += dt;
    if (B.state === "intro") {
      if (B.t > 2.2) B.state = "idle";
      return;
    }
    // phase 2 at half hp
    if (B.hp <= B.maxHp * 0.5 && B.phase === 1) { B.phase = 2; B.slamCd = 1.0; }

    if (B.state !== "stagger") {
      if (B.atkT > 0) {
        B.atkT -= dt; B.telegraph -= dt;
        if (B.atkT <= 0) this.executeBossAttack(B);
      } else {
        // move toward player slowly
        const dir = P.x < B.x ? -1 : 1;
        B.face = dir;
        const tx = B.x + dir * 55 * dt * (B.phase === 2 ? 1.3 : 1);
        const test = { x: tx, y: B.y, w: B.w, h: B.h };
        if (!this.lvl.solids.some(s => TFC.rectsOverlap(test, s))) B.x = tx;
        // attack timers
        if (B.t > 3 && B.phase === 1) { if (Math.random() < dt * 0.5) { B.atkT = 1.2; B.telegraph = 0.8; } }
        if (B.phase === 2) { if (Math.random() < dt * 0.45) { B.atkT = 1.0; B.telegraph = 0.6; } }
      }
    } else {
      B.stagger -= dt;
      if (B.stagger <= 0) B.state = "idle";
    }
  },

  executeBossAttack(B) {
    if (B.type === "echo") {
      // slam: area under player
      this.spawnAreaAttack(B.x + B.w / 2 - 140, B.y + B.h, 0, 280, B.dmg, false);
      TFC.audio.sfx("bossHit");
      TFC.shake = Math.min(TFC.shake + 6, 14);
      B.state = "recover"; B.stagger = 0.6;
    } else if (B.type === "heart") {
      // pulse radial
      this.spawnAreaAttack(B.x + B.w / 2 - 200, B.y + B.h / 2 - 130, 0, 400, B.dmg * 1.3, false);
      TFC.audio.sfx("bossHit");
      TFC.shake = Math.min(TFC.shake + 8, 16);
      B.state = "recover"; B.stagger = 0.9;
    }
  },

  updateParticles(dt) {
    for (const pr of this.particles) {
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
    }
    this.particles = this.particles.filter(pr => pr.life > 0);
  },

  addParticle(x, y, color, vx, vy, life) {
    this.particles.push({ x, y, vx, vy, color, life });
  },

  triggerZone(dt) {
    const P = this.p;
    if (!this.lvl.triggers) return;
    for (const tr of this.lvl.triggers) {
      const box = { x: tr.x - 10, y: 0, w: 20, h: this.lvl.h };
      if (TFC.rectsOverlap(P, box)) {
        if (tr.scene && !tr.done) { tr.done = true; this.playScene(tr.scene); return; }
        if (tr.choice && !tr.done) { tr.done = true; this.showChoice(tr.choice); return; }
      }
    }
  },

  playScene(sceneId) {
    const lines = TFC.STORY.scenes[sceneId];
    if (!lines) return;
    TFC.audio.stopMusic();
    TFC.ui.showDialogue(lines, () => {
      TFC.audio.startMusic(this.lvl.music);
    });
  },

  showChoice(choiceId) {
    const def = TFC.STORY.choices[choiceId];
    if (!def) return;
    const onPick = (selId) => {
      TFC.save[`choice${choiceId === "ch3" ? "Ch3" : "Final"}`] = selId;
      TFC.writeSave();
      if (selId === "open" && choiceId === "ch3") {
        const lvel = this.lvl;
        if (lvel.docs) lvel.docs.forEach(d => { if (d.requiresOpen && !d.seen) { d.seen = true; if (TFC.STORY.docs[d.id] && !TFC.save.docs.includes(d.id)) TFC.save.docs.push(d.id); } });
        TFC.writeSave();
      }
      const opt = def.options.find(o => o.id === selId);
      if (choiceId === "final") {
        TFC.ui.ending(selId === "seal" ? "endingA" : "endingB");
      } else {
        TFC.ui.resumeGame();
        // play the chosen branch result scene
        if (opt && opt.result && TFC.STORY.scenes[opt.result]) {
          const lines = TFC.STORY.scenes[opt.result];
          TFC.ui.showDialogue(lines, () => TFC.audio.startMusic(this.lvl.music));
        }
      }
    };
    TFC.ui.showChoice(def, onPick);
  },

  update(dt) {
    const I = TFC.input;
    if (TFC.ui.mode !== "play") {
      if (TFC.ui.mode === "pause" && I.usePressed) { TFC.ui.resumeGame(); I.usePressed = false; }
      I.consumeFrame();
      return;
    }
    const P = this.p;
    if (P.dead) { I.consumeFrame(); this.updateParticles(dt); return; }

    this.triggerZone(dt);
    this.playerMovement(dt, I);
    if (I.atkPressed) this.attack();
    if (I.rngPressed) this.rangedAttack();
    if (I.specPressed) this.specialAbility();
    if (I.usePressed) this.interact();
    I.consumeFrame();

    // clamp position
    P.x = TFC.clamp(P.x, 0, this.lvl.w - P.w);

    // death by fall
    if (P.y > this.lvl.h + 60) { this.dealDamage(999, true); }

    // hazard contact damage
    if (!P.dead && P.iframes <= 0) {
      for (const h of (this.lvl.hazards || [])) {
        if (TFC.rectsOverlap(P, h)) {
          this.dealDamage(h.dmg || 15);
          P.iframes = 0.7;
          P.vy = -320; P.vx = -P.face * 160; P.stagger = 0.2;
          break;
        }
      }
    }

    // cooldowns
    if (P.atkCd > 0) P.atkCd -= dt; if (P.atkCd < 0) P.atkCd = 0;
    if (P.atkT > 0) P.atkT -= dt; if (P.atkT < 0) P.atkT = 0;
    if (P.rngCd > 0) P.rngCd -= dt; if (P.rngCd < 0) P.rngCd = 0;
    if (P.specCd > 0) P.specCd -= dt; if (P.specCd < 0) P.specCd = 0;
    if (P.specActive > 0) { P.specActive -= dt; if (P.specActive < 0) P.specActive = 0; }
    if (P.iframes > 0) P.iframes -= dt; if (P.iframes < 0) P.iframes = 0;
    if (P.hurtT > 0) P.hurtT -= dt; if (P.hurtT < 0) P.hurtT = 0;
    if (this.objT > 0) this.objT -= dt;
    if (TFC.ui.toastT > 0) TFC.ui.toastT -= dt;
    if (TFC.ui.chapterT > 0) TFC.ui.chapterT -= dt;
    if (TFC.shake > 0) TFC.shake -= dt * 10; if (TFC.shake < 0) TFC.shake = 0;

    this.updateEntities(dt, I);
    this.updateCamera(dt);
    this.updateParticles(dt);
    if (TFC.ui.updateHud) TFC.ui.updateHud(P, this.lvl);

    // autosave checkpoint
    if (this.lvl.checkpoints) {
      const near = this.lvl.checkpoints.some(c => Math.abs(P.x - c.x) < 60 && Math.abs(P.y - c.y) < 80);
      if (near && !this._cpSaved) {
        this._cpSaved = true;
        TFC.save.hp = P.hp; TFC.save.chapter = this.levelIdx;
        TFC.writeSave();
        TFC.audio.sfx("checkpoint");
        TFC.ui.toast("Checkpoint reached.", 2);
      }
      if (!near) this._cpSaved = false;
    }

    // exit
    const ex = this.lvl.exit;
    if (ex && !this._exiting && TFC.rectsOverlap(P, ex)) {
      const next = ex.to;
      if (next < TFC.LEVELS.length) {
        this._exiting = true;
        TFC.save.chapter = next;
        TFC.writeSave();
        TFC.ui.chapterCard(next, () => { this._exiting = false; this.startChapter(next); });
      }
    }
  },

  /* ---------- Draw ---------- */
  draw() {
    const ctx = TFC.ctx;
    ctx.clearRect(0, 0, TFC.W, TFC.H);
    const lvl = this.lvl; if (!lvl) return;
    const cx = TFC.camX + (TFC.shake ? (Math.random() - 0.5) * TFC.shake : 0);
    const cy = TFC.camY + (TFC.shake ? (Math.random() - 0.5) * TFC.shake : 0);
    ctx.save(); ctx.translate(-cx, -cy);

    // background fog bands
    ctx.fillStyle = "#0a0c11"; ctx.fillRect(0, 0, lvl.w, lvl.h);
    ctx.fillStyle = "rgba(14,18,24,0.35)";
    for (let i = 0; i < lvl.w; i += 340) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 170, lvl.h); ctx.lineTo(i + 340, 0); ctx.fill();
    }

    // solids (architecture)
    ctx.fillStyle = "#5b616d"; // cold limestone
    for (const s of lvl.solids) {
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = "rgba(255,255,255,0.06)"; ctx.lineWidth = 1;
      ctx.strokeRect(s.x + 2, s.y + 2, s.w - 4, s.h - 4);
    }
    // carving accents on walls
    ctx.fillStyle = "rgba(232,223,200,0.05)";
    for (const s of lvl.solids) {
      if (s.h > s.w * 1.5) {
        ctx.fillRect(s.x + s.w - 6, s.y + 10, 4, 40);
        ctx.fillRect(s.x + s.w - 6, s.y + 60, 4, 40);
      }
    }

    // slide zones
    ctx.fillStyle = "rgba(150,180,200,0.08)";
    for (const z of (lvl.slideZones || [])) ctx.fillRect(z.x, z.y, z.w, z.h);

    // hazards
    ctx.fillStyle = "#7d1f1f";
    for (const h of (lvl.hazards || [])) ctx.fillRect(h.x, h.y, h.w, h.h);

    // exit
    const ex = lvl.exit;
    if (ex) {
      ctx.fillStyle = "rgba(140,160,120,0.5)";
      ctx.beginPath(); ctx.arc(ex.x + ex.w / 2, ex.y + ex.h / 2, ex.w / 2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(140,160,120,0.9)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#e8dfc8"; ctx.font = "bold 12px serif"; ctx.fillText("EXIT", ex.x + ex.w / 2 - 14, ex.y + ex.h / 2 + 4);
    }

    // docs / secrets / pickups markers (subtle glow)
    ctx.fillStyle = "rgba(150,180,255,0.25)";
    for (const d of (lvl.docs || [])) if (!d.seen) ctx.beginPath(), ctx.arc(d.x, d.y, 6, 0, Math.PI * 2), ctx.fill();
    ctx.fillStyle = "rgba(90,170,220,0.45)";
    for (const s of (lvl.secrets || [])) if (!s.seen) ctx.beginPath(), ctx.arc(s.x, s.y, 7, 0, Math.PI * 2), ctx.fill();
    ctx.fillStyle = "rgba(200,180,140,0.5)";
    for (const pk of (lvl.pickups || [])) if (!pk.taken) ctx.fillRect(pk.x - 6, pk.y - 6, 12, 12);

    // boss health not drawn here (HUD)

    // projectiles
    for (const pr of this.projectiles) {
      ctx.fillStyle = pr.friendly ? "#9fd08a" : "#e8a090";
      ctx.fillRect(pr.x, pr.y, pr.w, pr.h);
    }

    // entities
    for (const e of this.entities) {
      if (e.dead && e.deadT > 0.5) continue;
      this.drawEntity(e);
    }

    // boss
    if (this.boss && !this.boss.dead) this.drawBoss(this.boss);

    // player
    this.drawPlayer();

    // particles
    for (const pr of this.particles) {
      ctx.globalAlpha = Math.max(0, pr.life);
      ctx.fillStyle = pr.color;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // vignette overlay
    ctx.restore();
    const grad = ctx.createRadialGradient(TFC.W / 2, TFC.H / 2, TFC.W * 0.35, TFC.W / 2, TFC.H / 2, TFC.W * 0.85);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, TFC.W, TFC.H);
  },

  drawEntity(e) {
    const ctx = TFC.ctx;
    const flash = e.hurtT > 0 ? (Math.sin(e.hurtT * 60) > 0 ? 1 : 0) : 1;
    ctx.globalAlpha = flash;
    if (e.type === "crawler") {
      ctx.fillStyle = "#8a8a82"; ctx.fillRect(e.x + 4, e.y + 6, e.w - 8, e.h - 10);
      ctx.fillStyle = "#3d3d38"; ctx.fillRect(e.x + 8, e.y + 10, 8, 6); ctx.fillRect(e.x + e.w - 16, e.y + 10, 8, 6);
    } else if (e.type === "brute") {
      ctx.fillStyle = "#6b5f5f"; ctx.fillRect(e.x, e.y, e.w, e.h);
      ctx.fillStyle = "#4a3e3e"; ctx.fillRect(e.x + 6, e.y + 6, e.w - 12, 20);
    } else if (e.type === "shooter") {
      ctx.fillStyle = "#5a6b7a"; ctx.fillRect(e.x, e.y, e.w, e.h);
      ctx.fillStyle = "#e8a090"; ctx.fillRect(e.x + e.w / 2 - 2, e.y + e.h - 10, 4, 8);
    } else if (e.type === "shield") {
      ctx.fillStyle = "#8a7f7f"; ctx.fillRect(e.x, e.y, e.w, e.h);
      ctx.fillStyle = "#c9b49a"; ctx.fillRect(e.x, e.y + e.h / 2 - 10, e.w, 20); // shield
    } else if (e.type === "wisp") {
      ctx.fillStyle = "#b8cde0"; ctx.beginPath(); ctx.arc(e.x + e.w / 2, e.y + e.h / 2, e.w / 2, 0, Math.PI * 2); ctx.fill();
    }
    // hp bar above
    ctx.fillStyle = "#111"; ctx.fillRect(e.x, e.y - 6, e.w, 4);
    ctx.fillStyle = "#e8a090"; ctx.fillRect(e.x, e.y - 6, e.w * (e.hp / e.maxHp), 4);
    ctx.globalAlpha = 1;
  },

  drawBoss(B) {
    const ctx = TFC.ctx;
    const flash = B.hurtT > 0 ? (Math.sin(B.hurtT * 80) > 0 ? 1 : 0) : 1;
    ctx.globalAlpha = flash;
    ctx.fillStyle = B.type === "heart" ? "#5d1010" : "#7a6e6e";
    ctx.fillRect(B.x, B.y, B.w, B.h);
    ctx.fillStyle = "#222"; ctx.fillRect(B.x + B.w * 0.2, B.y + B.h * 0.18, B.w * 0.6, B.h * 0.35);
    if (B.phase === 2) { ctx.strokeStyle = "#e8a090"; ctx.lineWidth = 3; ctx.strokeRect(B.x + 4, B.y + 4, B.w - 8, B.h - 8); }
    ctx.globalAlpha = 1;
  },

  drawPlayer() {
    const P = this.p;
    const ctx = TFC.ctx;
    const flash = (P.iframes > 0 && Math.sin(P.iframes * 90) > 0) || (P.hurtT > 0 && Math.sin(P.hurtT * 90) > 0);
    ctx.globalAlpha = flash ? 0.45 : 1;
    // body
    ctx.fillStyle = "#b9c2c8"; // military uniform
    ctx.fillRect(P.x + 6, P.y + 8, P.w - 12, P.h - 16);
    ctx.fillStyle = "#6b7280"; ctx.fillRect(P.x + 8, P.y + P.h - 14, P.w - 16, 10); // boots
    // head
    ctx.fillStyle = "#d8c2a6"; ctx.beginPath(); ctx.arc(P.x + P.w / 2, P.y + 12, 10, 0, Math.PI * 2); ctx.fill();
    // facing eye
    ctx.fillStyle = "#1a1a1a"; ctx.fillRect(P.x + P.w / 2 + (P.face > 0 ? 4 : -8), P.y + 10, 3, 3);
    // melee arc when attacking
    if (P.atkT > 0) {
      ctx.strokeStyle = "rgba(232,223,200,0.35)"; ctx.lineWidth = 3;
      const cx = P.face > 0 ? P.x + P.w : P.x;
      ctx.beginPath(); ctx.arc(cx, P.y + P.h / 2, TFC.PLAYER_TUNE.meleeRange, 0, Math.PI); ctx.stroke();
    }
    // special active glow
    if (P.specActive > 0) {
      ctx.strokeStyle = "rgba(90,170,220,0.5)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(P.x + P.w / 2, P.y + P.h / 2, TFC.PLAYER_TUNE.spec1Radius, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
};

/* ---------- Bootstrap ---------- */
window.addEventListener("DOMContentLoaded", () => {
  TFC.game.init();
  TFC.ui.title();
});