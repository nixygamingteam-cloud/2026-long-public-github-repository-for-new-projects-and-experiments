"use strict";
/* Level data: 6 connected chapters. Units = pixels. Ground y grows downward. */
TFC.LEVELS = [];
(function () {
  const S = (x, y, w, h) => ({ x, y, w, h });
  const G = 460; // common ground top

  // ---------- CHAPTER 1: Forgotten Tomb ----------
  TFC.LEVELS.push({
    name: "ch1", w: 4200, h: 540,
    spawn: { x: 80, y: 300 },
    music: "tomb", objective: "Find a way forward through the tomb",
    solids: [
      S(-100, G, 900, 200), S(900, G, 260, 200), S(1250, G, 700, 200),
      S(2050, G, 500, 200), S(2650, G, 700, 200), S(3450, G, 900, 200),
      S(300, 360, 140, 20), S(560, 300, 140, 20),            // tutorial steps
      S(1350, 350, 120, 20), S(1560, 300, 120, 20),          // jump gaps
      S(2150, 350, 200, 20), S(2450, 320, 120, 20),
      S(2800, 340, 150, 20), S(3050, 290, 150, 20),          // climb to secret
      S(3250, 360, 130, 20),
      S(900, 380, 60, 80), S(1190, 380, 60, 80),              // gap walls (collapse visual)
      S(2650, 300, 40, 160),                                  // low ceiling -> slide tutorial
      S(2690, 380, 200, 20),
    ],
    slideZones: [{ x: 2650, y: 360, w: 240, h: 100 }],
    hazards: [
      { x: 1000, y: 444, w: 160, h: 16, dmg: 20, kind: "rubble" },
      { x: 2300, y: 444, w: 120, h: 16, dmg: 20, kind: "spike" }
    ],
    enemies: [
      { type: "crawler", x: 1450, y: 380 },
      { type: "crawler", x: 2200, y: 380 }
    ],
    checkpoints: [{ x: 120, y: 400 }, { x: 1320, y: 400 }, { x: 2700, y: 400 }],
    docs: [{ x: 620, y: 250, id: "d11" }, { x: 1600, y: 250, id: "d12" }],
    secrets: [{ x: 3110, y: 230, id: "s11" }],
    pickups: [{ x: 700, y: 250, kind: "blade" }],
    triggers: [
      { x: 60, scene: "intro1" },
      { x: 680, scene: "ch1_blade", flag: "blade_seen" },
      { x: 3980, scene: "ch1_end" }
    ],
    exit: { x: 4050, y: 340, w: 60, h: 120, to: 1 }
  });

  // ---------- CHAPTER 2: Buried Ways ----------
  TFC.LEVELS.push({
    name: "ch2", w: 4800, h: 540,
    spawn: { x: 80, y: 300 },
    music: "tomb", objective: "Cross the Buried Ways and learn the deep roads",
    solids: [
      S(-100, G, 700, 200), S(700, G, 300, 200), S(1100, G, 500, 200),
      S(1700, G, 400, 200), S(2200, G, 500, 200), S(2800, G, 600, 200),
      S(3500, G, 600, 200), S(4200, G, 800, 200),
      S(750, 350, 120, 20), S(950, 300, 120, 20),
      S(1750, 340, 150, 20), S(1980, 290, 130, 20),          // ledge-grab wall
      S(2110, 200, 40, 260),                                  // tall wall with ledge
      S(2300, 340, 150, 20), S(2550, 300, 140, 20),
      S(2900, 350, 140, 20), S(3150, 300, 140, 20), S(3350, 350, 120, 20),
      S(3600, 340, 140, 20), S(3850, 290, 140, 20),
      S(2900, 380, 40, 80), S(3230, 250, 200, 20),            // slide tunnel
      S(3230, 300, 30, 160),
    ],
    slideZones: [{ x: 2900, y: 300, w: 360, h: 160 }],
    hazards: [
      { x: 1200, y: 444, w: 200, h: 16, dmg: 20, kind: "spike" },
      { x: 2400, y: 300, w: 24, h: 140, dmg: 15, kind: "blade" },
      { x: 3000, y: 444, w: 140, h: 16, dmg: 20, kind: "spike" }
    ],
    enemies: [
      { type: "crawler", x: 1300, y: 380 },
      { type: "crawler", x: 2350, y: 380 },
      { type: "brute", x: 2950, y: 380 },
      { type: "crawler", x: 3700, y: 380 }
    ],
    checkpoints: [{ x: 100, y: 400 }, { x: 1650, y: 400 }, { x: 2750, y: 400 }, { x: 3550, y: 400 }],
    docs: [{ x: 1000, y: 250, id: "d21" }, { x: 3400, y: 290, id: "d22" }],
    secrets: [{ x: 2030, y: 150, id: "s21" }],
    pickups: [{ x: 2000, y: 240, kind: "doublejump" }],
    triggers: [
      { x: 3900, scene: "warden1" },
      { x: 4500, scene: "ch2_end" }
    ],
    exit: { x: 4650, y: 340, w: 60, h: 120, to: 2 }
  });

  // ---------- CHAPTER 3: Hall of Pillars ----------
  TFC.LEVELS.push({
    name: "ch3", w: 5200, h: 540,
    spawn: { x: 80, y: 300 },
    music: "danger", objective: "Decide the fate of the sealed side vault",
    solids: [
      S(-100, G, 800, 200), S(800, G, 400, 200), S(1300, G, 600, 200),
      S(2000, G, 500, 200), S(2600, G, 500, 200), S(3200, G, 600, 200),
      S(3900, G, 500, 200), S(4500, G, 900, 200),
      S(850, 340, 140, 20), S(1100, 290, 140, 20),
      S(2050, 340, 150, 20), S(2300, 290, 140, 20),
      S(2650, 340, 140, 20), S(2900, 290, 120, 20),
      S(3300, 340, 150, 20), S(3550, 290, 140, 20),
      S(3950, 340, 150, 20),
      // vault chamber (choice room)
      S(4400, 180, 300, 40), S(4400, 180, 40, 280), S(4660, 180, 40, 280),
    ],
    hazards: [
      { x: 1400, y: 444, w: 160, h: 16, dmg: 20, kind: "spike" },
      { x: 2700, y: 300, w: 24, h: 140, dmg: 15, kind: "blade" },
      { x: 3350, y: 444, w: 160, h: 16, dmg: 20, kind: "spike" }
    ],
    enemies: [
      { type: "crawler", x: 1450, y: 380 },
      { type: "brute", x: 2100, y: 380 },
      { type: "shooter", x: 2350, y: 230 },
      { type: "shield", x: 2750, y: 380 },
      { type: "crawler", x: 3400, y: 380 },
      { type: "shooter", x: 3600, y: 230 }
    ],
    checkpoints: [{ x: 100, y: 400 }, { x: 1350, y: 400 }, { x: 2550, y: 400 }, { x: 3250, y: 400 }],
    docs: [
      { x: 1150, y: 240, id: "d31" },
      { x: 2950, y: 240, id: "d32" },
      { x: 4520, y: 380, id: "d33", requiresOpen: true }
    ],
    secrets: [{ x: 1170, y: 150, id: "s31" }],
    pickups: [
      { x: 900, y: 290, kind: "ranged" },
      { x: 2100, y: 290, kind: "spec1" }
    ],
    triggers: [
      { x: 400, scene: "exile1" },
      { x: 4430, choice: "ch3" }
    ],
    exit: { x: 5050, y: 340, w: 60, h: 120, to: 3 },
    vaultDoor: { x: 4430, y: 300, w: 240, h: 160 }
  });

  // ---------- CHAPTER 4: Gallery of the Ashen War ----------
  TFC.LEVELS.push({
    name: "ch4", w: 5600, h: 540,
    spawn: { x: 80, y: 300 },
    music: "danger", objective: "Cross the war gallery and face the Echo",
    solids: [
      S(-100, G, 700, 200), S(700, G, 400, 200), S(1200, G, 500, 200),
      S(1800, G, 400, 200), S(2300, G, 500, 200), S(2900, G, 400, 200),
      S(3400, G, 500, 200), S(4000, G, 500, 200), S(4600, G, 900, 200),
      S(750, 340, 140, 20), S(1000, 290, 130, 20),
      S(1850, 340, 140, 20), S(2080, 290, 130, 20),
      S(2950, 340, 140, 20), S(3180, 290, 130, 20),
      S(3450, 340, 150, 20), S(3700, 290, 140, 20),
      S(4050, 340, 150, 20), S(4300, 290, 140, 20),
    ],
    hazards: [
      { x: 1300, y: 444, w: 180, h: 16, dmg: 25, kind: "spike" },
      { x: 2400, y: 300, w: 24, h: 140, dmg: 15, kind: "blade" },
      { x: 3000, y: 300, w: 24, h: 140, dmg: 15, kind: "blade" },
      { x: 4100, y: 444, w: 160, h: 16, dmg: 25, kind: "spike" }
    ],
    enemies: [
      { type: "shield", x: 900, y: 380 },
      { type: "shooter", x: 1450, y: 380 },
      { type: "brute", x: 2000, y: 380 },
      { type: "wisp", x: 2500, y: 320 },
      { type: "shooter", x: 3100, y: 230 },
      { type: "shield", x: 3600, y: 380 },
      { type: "brute", x: 4200, y: 380 }
    ],
    checkpoints: [{ x: 100, y: 400 }, { x: 1750, y: 400 }, { x: 2850, y: 400 }, { x: 3950, y: 400 }],
    docs: [{ x: 1050, y: 240, id: "d41" }, { x: 3230, y: 240, id: "d42" }, { x: 4350, y: 240, id: "d43" }],
    secrets: [{ x: 2130, y: 230, id: "s41" }],
    pickups: [{ x: 1900, y: 290, kind: "spec2" }, { x: 3500, y: 290, kind: "health" }],
    triggers: [{ x: 2500, scene: "ch4_mid" }],
    exit: { x: 5350, y: 340, w: 60, h: 120, to: 4 },
    boss: { type: "echo", x: 4800, name: "ECHO OF THE WAR" }
  });

  // ---------- CHAPTER 5: The Way Back ----------
  TFC.LEVELS.push({
    name: "ch5", w: 5400, h: 540,
    spawn: { x: 80, y: 300 },
    music: "danger", objective: "Survive the changed road and reach the Heart",
    solids: [
      S(-100, G, 800, 200), S(800, G, 400, 200), S(1300, G, 500, 200),
      S(1900, G, 500, 200), S(2500, G, 500, 200), S(3100, G, 500, 200),
      S(3700, G, 500, 200), S(4300, G, 900, 200),
      S(850, 340, 140, 20), S(1100, 290, 130, 20),
      S(1950, 340, 150, 20), S(2200, 290, 130, 20),
      S(2550, 340, 150, 20), S(2800, 290, 130, 20),
      S(3150, 340, 150, 20), S(3400, 290, 130, 20),
      S(3750, 340, 150, 20), S(4000, 290, 130, 20),
    ],
    hazards: [
      { x: 1400, y: 444, w: 180, h: 16, dmg: 25, kind: "spike" },
      { x: 2600, y: 300, w: 24, h: 140, dmg: 18, kind: "blade" },
      { x: 3200, y: 444, w: 180, h: 16, dmg: 25, kind: "spike" },
      { x: 3800, y: 300, w: 24, h: 140, dmg: 18, kind: "blade" }
    ],
    enemies: [
      { type: "crawler", x: 1450, y: 380 },
      { type: "brute", x: 2000, y: 380 },
      { type: "wisp", x: 2650, y: 320 },
      { type: "shield", x: 3250, y: 380 },
      { type: "shooter", x: 3500, y: 230 },
      { type: "brute", x: 3850, y: 380 },
      { type: "wisp", x: 4100, y: 320 }
    ],
    checkpoints: [{ x: 100, y: 400 }, { x: 1850, y: 400 }, { x: 3050, y: 400 }, { x: 3650, y: 400 }],
    docs: [{ x: 1150, y: 240, id: "d51" }, { x: 3450, y: 240, id: "d52" }],
    secrets: [{ x: 2850, y: 230, id: "s51" }],
    pickups: [{ x: 2000, y: 290, kind: "health" }],
    triggers: [{ x: 500, scene: "ch5_reckon" }],
    exit: { x: 5150, y: 340, w: 60, h: 120, to: 5 }
  });

  // ---------- CHAPTER 6: Heart of the Vault ----------
  TFC.LEVELS.push({
    name: "ch6", w: 4200, h: 540,
    spawn: { x: 80, y: 300 },
    music: "boss", objective: "Enter the Heart and decide",
    solids: [
      S(-100, G, 800, 200), S(800, G, 400, 200), S(1300, G, 500, 200),
      S(1900, G, 500, 200), S(2500, G, 900, 200), S(3500, G, 800, 200),
      S(850, 340, 140, 20), S(1100, 290, 130, 20),
      S(1950, 340, 150, 20), S(2200, 290, 130, 20),
      S(2600, 340, 160, 20), S(2900, 290, 140, 20),
    ],
    hazards: [
      { x: 1400, y: 444, w: 160, h: 16, dmg: 25, kind: "spike" },
      { x: 2000, y: 300, w: 24, h: 140, dmg: 18, kind: "blade" }
    ],
    enemies: [
      { type: "wisp", x: 1450, y: 320 },
      { type: "brute", x: 2000, y: 380 },
      { type: "shield", x: 2650, y: 380 },
      { type: "shooter", x: 2950, y: 230 }
    ],
    checkpoints: [{ x: 100, y: 400 }, { x: 1350, y: 400 }, { x: 2550, y: 400 }],
    docs: [{ x: 1150, y: 240, id: "d61" }, { x: 2250, y: 240, id: "d62" }],
    secrets: [],
    pickups: [{ x: 2600, y: 290, kind: "health" }],
    triggers: [{ x: 3400, scene: "ch6_truth" }, { x: 3600, choice: "final" }],
    exit: null,
    boss: { type: "heart", x: 3100, name: "THE SEALED HEART" }
  });
})();
