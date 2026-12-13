"use strict";
/* ============================================================
   STORY DATA — finalized narrative for Part One (approved scope)
   Canon labels: this file IS the proposed final narrative.
   ============================================================ */
TFC.STORY = {
  hero: { name: "Arman", full: "Sgt. Arman Kaveh", unit: "7th Recon Company, Veyran Army" },
  warden: "VAHMAN — Keeper of the Ninth Seal",
  exile: "SORAYA — the Unwritten",

  chapters: [
    { title: "I — Awakening in the Tomb", sub: "The Forgotten Tomb", music: "tomb",
      card: "Dust. Darkness. The weight of stone above you.\nYou wake on cold rock, rifle gone, radio dead.\nThe way back has collapsed. The only way is down." },
    { title: "II — The Buried Ways", sub: "Collapsed passages", music: "tomb",
      card: "The tomb is larger than any burial ground should be.\nIts corridors run straight as military roads.\nSomeone built this place to move armies — or to stop one." },
    { title: "III — Conflicting Testimonies", sub: "Hall of Pillars", music: "danger",
      card: "Two voices. Two histories.\nOne tells you to seal every door.\nThe other begs you to open them.\nBoth of them know your name." },
    { title: "IV — Relics of War", sub: "Gallery of the Ashen War", music: "danger",
      card: "Armor that never rusted. Banners that never faded.\nThree hundred years ago an Empire burned here —\nand the stones remember what the histories burned." },
    { title: "V — The Way Back", sub: "The road you know changes", music: "danger",
      card: "Your choice has marked the deep roads.\nOld allies turn cold. Old warnings turn warm.\nThe Vault is waking, and it knows which door you touched." },
    { title: "VI — Truth and Exit", sub: "The Heart of the Vault", music: "boss",
      card: "Below everything, a door with no dust on its handle.\nBehind it: the reason armies came here.\nBehind it: the reason you did." }
  ],

  docs: {
    d11: { t: "Field Note — Sgt. Kaveh", b: "If anyone reads this: entry team of four. Collapse at the shaft. Radio dead. Rations for two days. I can hear machinery below us — machinery, in a three-hundred-year-old tomb. That is not possible. I am writing that down so I remember I thought it was not possible." },
    d12: { t: "Burial Registry, fragment", b: "…the fallen of the Ninth Interment, laid in ranks of forty, shields at their feet, as in parade order. No names recorded. The Sealkeeper forbids names. The dead here are not honored. They are counted." },
    d13: { t: "Mason's mark", b: "STRENGTH OF STONE, STRENGTH OF EMPIRE. This passage was widened in the 41st year of the Seal. Width: two supply carts abreast. A tomb does not need supply carts." },
    d21: { t: "Collapsed orders", b: "…hold the Buried Ways at all costs. If the lower galleries fall, the Vault falls. If the Vault falls, the lie falls with it. — Seal Command, final dispatch" },
    d22: { t: "A soldier's scratching", b: "We were told we guard the dead. There are no dead on this level. Only doors. Only locks. Only things behind the locks, scratching back. I want to go home to sunlight." },
    d31: { t: "Sealkeeper's edict", b: "Let no hand open what the Empire has closed. Mercy is a door. Curiosity is a door. Seal them both. What sleeps below is the enemy's work, and the enemy is patient." },
    d32: { t: "Erased plaque, reconstruction", b: "…SORAYA of the Bureau of True Record, who proved the histories false… her name is struck… her office is unmade… let no scribe speak it…" },
    d33: { t: "Kaveh's own hand, torn page", b: "OP REPORT 7-R-19: ridge site. Local shrine damaged during withdrawal. Ordered to log it as enemy action. I logged it as enemy action. I have carried that page for six years. Why is my handwriting on a wall down here?" },
    d41: { t: "Ashen War muster roll", b: "Ninth Legion — strength 12,000. Deployed: the Deep Road. Returned: 0. Cause listed: VICTORY. Some clerk, three hundred years ago, wrote VICTORY over twelve thousand empty beds." },
    d42: { t: "Enemy description, censored", b: "The HOLLOW HOST came from the ████████. They wore ████████ and sang ████████. The Empire answered with ████████. Forgive us. Forgive us. Forgive us." },
    d43: { t: "Engineer's confession", b: "We did not build the Vault to keep the enemy out. We built it to keep the SEED in. The Emperor's weapon worked. That is the part they made us burn. It worked, and we could not turn it off." },
    d51: { t: "Vahman's margin note", b: "Three hundred years I have kept the doors. Tell me, soldier: if the lock is just, why does it need my ghost to guard it? If the truth is poison, why does it need an army to bury it?" },
    d52: { t: "Soraya's last draft", b: "They will call me traitor for writing this. The Empire woke the Hollow first — it cracked the deep places hunting for a weapon, and something answered. Everything after was arithmetic: how many living to pay for one dead truth." },
    d61: { t: "The Ninth Seal, full text", b: "WE SEAL THE SEED. WE SEAL THE RECORD. WE SEAL THE ROAD. Let the Empire be remembered as victim, lest the living refuse to obey the dead. — Last Hand of the Seal" },
    d62: { t: "Arman's final entry", b: "My unit used the old manuals. The old roads. The old doctrine. We marched in the Empire's footprints and called it our own strategy. I came down here following orders. I will walk out following the truth — whatever it costs." }
  },

  secrets: {
    s11: "Sealed ration cache: max health +10. Someone prepared for a long watch.",
    s21: "Broken seal-ring: ranged ammo capacity +2. It still hums faintly.",
    s31: "Soraya's hidden copy: special ability cooldown reduced.",
    s41: "Legionnaire's whetstone: melee damage +1.",
    s51: "Vahman's vigil lamp: health restored fully. The flame never went out."
  },

  /* Dialogue scenes: id -> array of {sp, tx} and optional choice */
  scenes: {
    intro1: [
      { sp: "", tx: "(Darkness. The sound of your own breathing. Dust in your mouth.)" },
      { sp: "ARMAN", tx: "…Ugh. Head… okay. On your feet, soldier. On your—" },
      { sp: "", tx: "(Your lamp flickers on. Vast walls rise on every side. No sky. No exit shaft — only fallen rock where it used to be.)" },
      { sp: "ARMAN", tx: "Team? Sound off! …Nobody. Radio's dead. Right. Solo recon. Just like training. Just… older. And deeper." }
    ],
    ch1_blade: [
      { sp: "ARMAN", tx: "Standard-issue trench blade. Somebody dropped this running — toward the exit, judging by the scratches. First good news: I'm not the first living soul down here." }
    ],
    ch1_end: [
      { sp: "ARMAN", tx: "That door's half open. Beyond it — roads. Roads, underground. Tombs don't need roads. Whatever this place is… it isn't finished with me." }
    ],
    warden1: [
      { sp: "???", tx: "SOLDIER. You walk the Buried Ways with a live heart. That has not happened in three hundred years." },
      { sp: "ARMAN", tx: "Show yourself! …A priest? A recording? What are you?" },
      { sp: "VAHMAN", tx: "I am VAHMAN, Keeper of the Ninth Seal. I keep what the Empire closed. And you, Sgt. Arman Kaveh, have opened your eyes inside the lock itself." },
      { sp: "ARMAN", tx: "How do you know my— …Forget it. Tell me how to get out." },
      { sp: "VAHMAN", tx: "Seal every door you find. Touch nothing that hums. The deep places killed twelve thousand of my generation. Obey, and you will see the sun. I swear it on the Seal." }
    ],
    ch2_end: [
      { sp: "ARMAN", tx: "Pillars ahead — a hall. And singing? No. Wind through broken stone. It only sounds like singing. (It only sounds like singing.)" }
    ],
    exile1: [
      { sp: "???", tx: "Don't listen to the old lock-keeper, soldier. He'll bury you with his precious doors." },
      { sp: "ARMAN", tx: "Another ghost. Great. The tomb comes with commentary." },
      { sp: "SORAYA", tx: "I am SORAYA. I was the Empire's historian — until the Empire deleted me for writing down what it did. Vahman keeps the doors. I keep the receipts." },
      { sp: "SORAYA", tx: "Open the sealed side vault ahead. Read what they burned. Then decide who to believe — the jailer, or the witness." },
      { sp: "VAHMAN", tx: "(from the dark) She will trade your life for her vindication, soldier. Seal the vault. Walk past it. LIVE." }
    ],
    choice_ch3_intro: [
      { sp: "ARMAN", tx: "A side vault. Triple seal, military grade — I know this hardware. My own army still uses it. Inside: papers, maybe. Answers, definitely. And Vahman's warning ringing in my ears." },
      { sp: "", tx: "(The seals hum under your hand. One twist opens it. One step back leaves it forever.)" }
    ],
    ch3_open: [
      { sp: "SORAYA", tx: "You opened it. Good. Look — muster rolls, confessions, your own handwriting on a six-year-old lie. The Empire didn't just lose the war, Arman. It started the war, then buried the beginning." },
      { sp: "VAHMAN", tx: "Foolish, merciful, doomed boy. You have woken what sleeps behind paper walls. Run the long road now — the short road is no longer empty." }
    ],
    ch3_seal: [
      { sp: "VAHMAN", tx: "Wisely done. The vault sleeps. Take the long road with my blessing — it is slower, but the things in the dark do not know your name yet." },
      { sp: "SORAYA", tx: "(quietly) …You chose the lock. I understand. Fear is a kind of loyalty. But the papers will still be there when you stop being afraid, soldier." }
    ],
    ch4_mid: [
      { sp: "ARMAN", tx: "Twelve thousand beds. Cause listed: victory. I've written reports like that. 'Enemy action.' 'Acceptable losses.' Ink covers everything except the ones who carried the stretchers." },
      { sp: "SORAYA", tx: "Now you see. Your army marches in the Empire's footprints — same manuals, same roads, same lies. You damaged a shrine once and called it enemy action. This whole Vault is that shrine, grown enormous." },
      { sp: "VAHMAN", tx: "And yet the Seed is real, soldier. The weapon worked. We could not turn it off. Bury the truth if you must — but do not unbury the weapon." }
    ],
    ch5_reckon: [
      { sp: "ARMAN", tx: "Both of you — quiet. I've got it now. The Vault is a prison AND an archive. A cage with a library inside. You each told me half so I'd fight the other half for you." },
      { sp: "VAHMAN", tx: "…You were always sharper than the other sleepers. Yes. The Seed sleeps below. The record sleeps with it. I guard both, because I no longer trust the living with either." },
      { sp: "SORAYA", tx: "And I trust the living more than the locked dark. Open the Heart, Arman. Carry the record into daylight. Let the living decide what to do with monsters — they're the ones who'll meet them." }
    ],
    ch6_truth: [
      { sp: "", tx: "(The Heart of the Vault. A door with no dust on its handle. Behind it: a machine like a frozen choir — the Seed — and beside it, the full record of the Empire, unburned.)" },
      { sp: "ARMAN", tx: "So that's it. The Empire cracked the deep places hunting a weapon. Something answered — the Hollow. Then the Empire built this place to cage what it woke AND to bury that it woke it. Twelve thousand men paid for the cover story." },
      { sp: "VAHMAN", tx: "Reseal it. Take my oath and walk out. The Seed stays asleep. The lie stays buried. The living stay safe — all it costs is the truth." },
      { sp: "SORAYA", tx: "Open it. Carry the record out. The Seed may wake — I won't lie to you, it may. But the living deserve the truth more than the dead deserve their cover story." },
      { sp: "ARMAN", tx: "…This is mine to carry. Not yours. Mine." }
    ],
    endingA: [
      { sp: "", tx: "(You lay your hand on the Seal. The Heart dims. The singing stops. The doors close behind you like eyelids.)" },
      { sp: "VAHMAN", tx: "It is done. Sleep, soldier. You chose mercy over truth, as I did. May it weigh lighter on you than on me." },
      { sp: "SORAYA", tx: "(fading) …The papers will wait. Paper is patient. When you stop being afraid—" },
      { sp: "ARMAN", tx: "I walked out under the sun with empty hands and a full conscience — no. A half conscience. But the Hollow sleeps. The villages above will never know my name, or what I kept from them. Some nights I wake up screaming. They're safe nights. That's the trade. That's my ending. (…Why did my radio crackle, just now, with a voice that knew I was coming?)" }
    ],
    endingB: [
      { sp: "", tx: "(You break the Seal. Light — real records, real names — floods the Heart. Alarms three hundred years old begin to sing. Something below opens one eye.)" },
      { sp: "SORAYA", tx: "Carry it! Carry it into daylight! Let them read! Let them decide!" },
      { sp: "VAHMAN", tx: "Then run, soldier, and do not stop running. What wakes will remember your face first." },
      { sp: "ARMAN", tx: "I walked out carrying the truth on my back like a wounded man. Villages will read the names. Armies will argue over the Seed. Something is coming up the deep road behind me — I can hear it learning to walk. But nobody will ever again write VICTORY over twelve thousand empty beds. Not while I breathe. (…Why did my radio crackle, just now, with a voice that knew I was coming?)" }
    ]
  },

  choices: {
    ch3: {
      scene: "choice_ch3_intro",
      prompt: "The sealed side vault hums under your hand.",
      options: [
        { id: "open", label: "BREAK the seals — read what they burned.", result: "ch3_open" },
        { id: "seal", label: "LEAVE it sealed — obey Vahman, take the long road.", result: "ch3_seal" }
      ]
    },
    final: {
      scene: "ch6_truth",
      prompt: "The Heart of the Vault waits. Seal it — or open it.",
      options: [
        { id: "seal", label: "RESEAL the Heart — contain the Seed, bury the truth. (Ending A)", result: "endingA" },
        { id: "open", label: "OPEN the Heart — expose the truth, risk the Seed. (Ending B)", result: "endingB" }
      ]
    }
  }
};
