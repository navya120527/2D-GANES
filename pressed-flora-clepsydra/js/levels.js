/**
 * Level Definitions Module — Pressed-Flora Clepsydra
 * Level 1: The Quiet Conservatory (Easy Tutorial)
 * Level 2: The Spore Chamber (Easy with Increased Challenge)
 */
(function (global) {
  "use strict";

  const PFC = (global.PFC = global.PFC || {});

  const LEVELS = [
    // =========================================================================
    // LEVEL 1: THE QUIET CONSERVATORY
    // =========================================================================
    {
      level: 1,
      name: "The Quiet Conservatory",
      remainingTime: 135,
      objective: "Align Vessels V1 (60) & V2 (40), open Gate G1, and reach the Exit.",
      tutorialMessages: [
        "Observe the target vessel level.",
        "Adjust the clepsydra carefully.",
        "Avoid unnecessary mechanical noise.",
        "Wait for the correct moment to open the gate.",
        "Complete the puzzle without waking the sentry."
      ],
      vessels: [
        { id: "V1", label: "Moon-Lily Vessel", x: 380, y: 155, level: 30, target: 60, min: 0, max: 100, connectedTo: ["V2"] },
        { id: "V2", label: "Nightshade Vessel", x: 640, y: 155, level: 70, target: 40, min: 0, max: 100, connectedTo: ["V1"] }
      ],
      clepsydras: [
        { id: "C1", label: "Transfer V2 \u2192 V1", x: 510, y: 205, fromId: "V2", toId: "V1", step: 10 }
      ],
      gates: [
        { id: "G1", label: "Conservatory Gate", x: 920, y: 330, width: 28, height: 110, requiredVessels: ["V1", "V2"], leverX: 875, leverY: 285 }
      ],
      sentries: [
        { id: "SN1", x: 560, y: 385, minX: 330, maxX: 850, speed: 68, dir: 1, radius: 22, detectionRadius: 145 }
      ],
      safeZones: [
        { id: "SZ1", label: "Lantern Alcove", x: 220, y: 525, radius: 52 }
      ],
      sporeClouds: [
        { x: 740, y: 515, baseX: 740, baseY: 515, ampX: 90, ampY: 25, freq: 0.55, radius: 58 }
      ]
    },

    // =========================================================================
    // LEVEL 2: THE SPORE CHAMBER
    // =========================================================================
    {
      level: 2,
      name: "The Spore Chamber",
      remainingTime: 155,
      objective: "Align all 3 vessels, open Gate G1 then Gate G2, and reach the Exit.",
      tutorialMessages: [
        "Align V1 & V2 to unlock Gate G1, then align V3 to unlock Gate G2. Rest at Lanterns to clear spores!"
      ],
      vessels: [
        { id: "V1", label: "Fern Vessel", x: 310, y: 150, level: 20, target: 50, min: 0, max: 100, connectedTo: ["V2"] },
        { id: "V2", label: "Orchid Vessel", x: 530, y: 150, level: 80, target: 50, min: 0, max: 100, connectedTo: ["V1", "V3"] },
        { id: "V3", label: "Belladonna Vessel", x: 780, y: 150, level: 30, target: 60, min: 0, max: 100, connectedTo: ["V2"] }
      ],
      clepsydras: [
        { id: "C1", label: "Transfer V2 \u2192 V1", x: 420, y: 205, fromId: "V2", toId: "V1", step: 10 },
        { id: "C2", label: "Pulse V3 (+10)", x: 780, y: 270, fromId: null, toId: "V3", step: 10 }
      ],
      gates: [
        { id: "G1", label: "Inner Gate", x: 670, y: 330, width: 28, height: 110, requiredVessels: ["V1", "V2"], leverX: 625, leverY: 285 },
        { id: "G2", label: "Chamber Exit Gate", x: 1010, y: 330, width: 28, height: 110, requiredVessels: ["V3"], leverX: 965, leverY: 285 }
      ],
      sentries: [
        { id: "SN1", x: 450, y: 385, minX: 280, maxX: 635, speed: 76, dir: 1, radius: 22, detectionRadius: 150 },
        { id: "SN2", x: 840, y: 385, minX: 725, maxX: 975, speed: 72, dir: -1, radius: 22, detectionRadius: 145 }
      ],
      safeZones: [
        { id: "SZ1", label: "West Lantern", x: 215, y: 525, radius: 48 },
        { id: "SZ2", label: "East Lantern", x: 745, y: 525, radius: 48 }
      ],
      sporeClouds: [
        { x: 480, y: 515, baseX: 480, baseY: 515, ampX: 110, ampY: 35, freq: 0.7, radius: 64 },
        { x: 900, y: 505, baseX: 900, baseY: 505, ampX: 85, ampY: 45, freq: 0.85, radius: 62 }
      ]
    }
  ];

  function createSpores() {
    const arr = [];
    for (let i = 0; i < 42; i++) {
      arr.push({
        x: 60 + Math.random() * 1160,
        y: 80 + Math.random() * 540,
        vx: 10 + Math.random() * 18,
        vy: -6 + Math.random() * 12,
        radius: 2 + Math.random() * 2.5,
        alpha: 0.35 + Math.random() * 0.45
      });
    }
    return arr;
  }

  function loadLevel(state, levelNum) {
    const idx = Math.max(0, Math.min(LEVELS.length - 1, levelNum - 1));
    const cfg = LEVELS[idx];

    state.currentLevel = cfg.level;
    state.levelName = cfg.name;
    state.remainingTime = cfg.remainingTime;
    state.objectiveText = cfg.objective;
    state.clepsydraPressure = 25;
    state.noiseLevel = 0;
    state.sentryAwareness = 0;
    state.sporeContamination = 0;
    state.playerProgress = 0;
    state.currentCheckpoint = 0;
    state.warningFlash = 0;
    state.failureReason = "";

    state.player.x = 110;
    state.player.y = 385;
    state.player.moving = false;
    state.player.inSafeZone = false;

    state.vessels = cfg.vessels.map(function (v) {
      return {
        id: v.id,
        label: v.label,
        x: v.x,
        y: v.y,
        width: 72,
        height: 112,
        level: v.level,
        visualLevel: v.level,
        target: v.target,
        min: v.min,
        max: v.max,
        connectedTo: v.connectedTo.slice(),
        aligned: v.level === v.target,
        btnPlus: { id: v.id + "-plus", x: v.x + 82, y: v.y + 18, width: 32, height: 32, label: "+" },
        btnMinus: { id: v.id + "-minus", x: v.x + 82, y: v.y + 58, width: 32, height: 32, label: "-" }
      };
    });

    state.clepsydras = cfg.clepsydras.map(function (c) {
      return {
        id: c.id,
        label: c.label,
        x: c.x,
        y: c.y,
        width: 144,
        height: 42,
        fromId: c.fromId,
        toId: c.toId,
        step: c.step,
        pulse: 0
      };
    });

    state.gates = cfg.gates.map(function (g) {
      return {
        id: g.id,
        label: g.label,
        x: g.x,
        y: g.y,
        width: g.width,
        height: g.height,
        requiredVessels: g.requiredVessels.slice(),
        lever: { id: g.id + "-lever", x: g.leverX, y: g.leverY, width: 92, height: 34, label: "OPEN " + g.id },
        isOpen: false,
        openAnim: 0
      };
    });

    state.sentries = cfg.sentries.map(function (sn) {
      return {
        id: sn.id,
        x: sn.x,
        y: sn.y,
        minX: sn.minX,
        maxX: sn.maxX,
        speed: sn.speed,
        dir: sn.dir,
        radius: sn.radius,
        detectionRadius: sn.detectionRadius,
        awareness: 0,
        aiState: PFC.SENTRY_STATE.PATROLLING,
        breathTimer: 0
      };
    });

    state.safeZones = cfg.safeZones.map(function (sz) {
      return { id: sz.id, label: sz.label, x: sz.x, y: sz.y, radius: sz.radius };
    });

    state.sporeClouds = cfg.sporeClouds.map(function (sc) {
      return Object.assign({}, sc);
    });

    if (state.spores.length === 0) {
      state.spores = createSpores();
    }

    state.tutorialMessages = cfg.tutorialMessages.slice();
    state.tutorialIndex = 0;
    state.tutorialTimer = 0;
    state.statusMessage = state.tutorialMessages[0] || cfg.objective;
    syncDerivedState(state);
  }

  function syncDerivedState(state) {
    state.vesselLevels = state.vessels.map(function (v) { return v.level; });
    state.targetLevels = state.vessels.map(function (v) { return v.target; });
    state.gateStatus = state.gates.map(function (g) { return g.isOpen ? "OPEN" : "CLOSED"; });
  }

  PFC.Levels = {
    LEVELS: LEVELS,
    loadLevel: loadLevel,
    syncDerivedState: syncDerivedState
  };
})(window);
