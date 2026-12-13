"use strict";
/* Player, enemies, projectiles: physics + combat behaviors. */
TFC.newPlayer = function (x, y) {
  return {
    x, y, w: 30, h: 52, vx: 0, vy: 0, face: 1,
    onGround: false, coyote: 0, jumpBuf: 0,
    jumps: 0, state: "idle",
    slideT: 0, slideCd: 0,
    grab: null, // {x,y,dir}
    atkT: 0, atkCd: 0, atkHitDone: false,
    rngCd: 0, specCd: 0, specActive: 0, iframes: 0,
    stagger: 0, dead: false, hurtT: 0
  };
};

TFC.PLAYER_TUNE = {
  runSpeed: 250, accel: 2600, airAccel: 1700, friction: 2200,
  jumpV: 560, doubleV: 500, gravity: 1700, fallMax: 780, jumpCut: 0.45,
  coyote: 0.10, buffer: 0.12,
  slideTime: 0.55, slideSpeed: 340, slideCd: 0.7,
  meleeRange: 62, meleeArc: 64, meleeDmg: [0, 12, 15, 20], meleeTime: 0.28, meleeCd: 0.32,
  rangedDmg: 10, rangedCd: 0.5, rangedSpeed: 520,
  spec1Cd: 14, spec1Time: 1.6, spec1Radius: 170, spec1Dmg: 30,
  spec2Time: 5, lanternRadius: 260
};

TFC.ENEMY_DEFS = {
  crawler: { hp: 24, speed: 70, dmg: 10, w: 34, h: 26, score: "fast attacker" },
  brute:   { hp: 70, speed: 38, dmg: 22, w: 44, h: 58, score: "heavy attacker" },
  shooter: { hp: 30, speed: 0,  dmg: 10, w: 32, h: 48, score: "ranged attacker" },
  shield:  { hp: 55, speed: 45, dmg: 12, w: 36, h: 54, score: "defensive" },
  wisp:    { hp: 34, speed: 90, dmg: 12, w: 28, h: 28, score: "special: drains special cooldown" }
};

TFC.spawnEnemy = function (def, chapterIdx) {
  const base = TFC.ENEMY_DEFS[def.type];
  const hpScale = 1 + chapterIdx * 0.12;
  return {
    type: def.type, x: def.x, y: def.y - base.h, w: base.w, h: base.h,
    vx: 0, vy: 0, face: -1,
    hp: Math.round(base.hp * hpScale), maxHp: Math.round(base.hp * hpScale),
    dmg: base.dmg, speed: base.speed,
    state: "idle", t: Math.random() * 2, atkT: 0, shootCd: 1 + Math.random(),
    hurtT: 0, dead: false, deadT: 0, onGround: false,
    telegraph: 0
  };
};

TFC.spawnBoss = function (bdef, chapterIdx) {
  const stats = bdef.type === "heart"
    ? { hp: 420, dmg: 24, w: 90, h: 130 }
    : { hp: 260, dmg: 20, w: 76, h: 104 };
  return {
    boss: true, type: bdef.type, name: bdef.name,
    x: bdef.x, y: 460 - stats.h, w: stats.w, h: stats.h,
    vx: 0, vy: 0, face: -1,
    hp: stats.hp, maxHp: stats.hp, dmg: stats.dmg,
    state: "intro", t: 0, atkT: 0, phase: 1,
    hurtT: 0, dead: false, deadT: 0, onGround: true,
    telegraph: 0, summonCd: 4, slamCd: 2
  };
};

TFC.newProjectile = function (x, y, vx, friendly, dmg) {
  return { x, y, w: 12, h: 6, vx, friendly, dmg, life: 2.5, dead: false };
};
