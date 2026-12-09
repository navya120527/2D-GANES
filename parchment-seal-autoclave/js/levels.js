/**
 * Level Definitions Module — Parchment-Seal Autoclave
 */
(function (global) {
  "use strict";

  const PSA = (global.PSA = global.PSA || {});

  const LEVELS = [
    {
      level: 1,
      name: "The First Seal",
      hint: "Rotate Mirror M1 to 90\u00B0 (South) to aim at Tray T1, then open Feed Valves V1 & V2.",
      startPressure: 20,
      startTemperature: 30,
      maxCycles: 12,
      criticalPressure: 100,
      pressureDecay: 5,
      coolingRate: 6,
      safeBand: { min: 25, max: 75 },
      valves: [
        { id: "V1", label: "Main Feed", x: 310, y: 210, steamOutput: 15, isRelief: false, targetId: "M1" },
        { id: "V2", label: "Aux Feed", x: 310, y: 310, steamOutput: 15, isRelief: false, targetId: "M1" },
        { id: "V3", label: "Baffle", x: 310, y: 410, steamOutput: 12, isRelief: false, targetId: "INK1" },
        { id: "V4", label: "Relief Vent", x: 310, y: 510, steamOutput: 15, isRelief: true, targetId: "VENT1" }
      ],
      mirrors: [
        { id: "M1", label: "M1", x: 610, y: 260, angle: 0, switchId: "S1", routes: { 0: "INK1", 90: "T1", 180: "VENT1" } }
      ],
      switches: [
        { id: "S1", label: "S1 \u2192 M1", x: 470, y: 510, mirrorId: "M1" }
      ],
      trays: [
        { id: "T1", label: "Seal Tray I", x: 610, y: 470, width: 150, height: 84, minPressure: 25, maxPressure: 75, minTemp: 60, requiredCycles: 2 }
      ],
      inkZones: [
        { id: "INK1", label: "Illuminated Border", x: 890, y: 260, radius: 52 }
      ],
      vents: [
        { id: "VENT1", label: "Brass Exhaust", x: 470, y: 170 }
      ]
    },
    {
      level: 2,
      name: "The Brass Corridor",
      hint: "Align M1 (45\u00B0 \u2192 T1, or 0\u00B0 \u2192 M2) and M2 (90\u00B0 \u2192 T2) to sterilize both trays.",
      startPressure: 22,
      startTemperature: 35,
      maxCycles: 16,
      criticalPressure: 100,
      pressureDecay: 5,
      coolingRate: 6,
      safeBand: { min: 30, max: 75 },
      valves: [
        { id: "V1", label: "Upper Feed", x: 300, y: 205, steamOutput: 15, isRelief: false, targetId: "M1" },
        { id: "V2", label: "Lower Feed", x: 300, y: 305, steamOutput: 15, isRelief: false, targetId: "M1" },
        { id: "V3", label: "Bypass", x: 300, y: 405, steamOutput: 14, isRelief: false, targetId: "M2" },
        { id: "V4", label: "Relief Vent", x: 300, y: 505, steamOutput: 16, isRelief: true, targetId: "VENT1" }
      ],
      mirrors: [
        { id: "M1", label: "M1", x: 560, y: 255, angle: 270, switchId: "S1", routes: { 0: "M2", 45: "T1", 135: "INK1" } },
        { id: "M2", label: "M2", x: 840, y: 255, angle: 0, switchId: "S2", routes: { 0: "INK2", 90: "T2", 180: "M1" } }
      ],
      switches: [
        { id: "S1", label: "S1 \u2192 M1", x: 460, y: 520, mirrorId: "M1" },
        { id: "S2", label: "S2 \u2192 M2", x: 640, y: 520, mirrorId: "M2" }
      ],
      trays: [
        { id: "T1", label: "Seal Tray I", x: 690, y: 410, width: 140, height: 78, minPressure: 30, maxPressure: 75, minTemp: 62, requiredCycles: 2 },
        { id: "T2", label: "Seal Tray II", x: 890, y: 440, width: 140, height: 78, minPressure: 30, maxPressure: 75, minTemp: 62, requiredCycles: 2 }
      ],
      inkZones: [
        { id: "INK1", label: "Rubrication", x: 450, y: 375, radius: 44 },
        { id: "INK2", label: "Folio Margin", x: 1020, y: 255, radius: 44 }
      ],
      vents: [
        { id: "VENT1", label: "Exhaust", x: 440, y: 170 }
      ]
    },
    {
      level: 3,
      name: "The Forgotten Manuscript",
      hint: "Three mirrors guard delicate marginalia. Keep pressure within 35\u201370 PSI.",
      startPressure: 25,
      startTemperature: 38,
      maxCycles: 18,
      criticalPressure: 95,
      pressureDecay: 6,
      coolingRate: 7,
      safeBand: { min: 35, max: 70 },
      valves: [
        { id: "V1", label: "Boiler A", x: 295, y: 200, steamOutput: 12, isRelief: false, targetId: "M1" },
        { id: "V2", label: "Boiler B", x: 295, y: 300, steamOutput: 11, isRelief: false, targetId: "M2" },
        { id: "V3", label: "Cross-Feed", x: 295, y: 400, steamOutput: 12, isRelief: false, targetId: "M3" },
        { id: "V4", label: "Relief Vent", x: 295, y: 500, steamOutput: 18, isRelief: true, targetId: "VENT1" }
      ],
      mirrors: [
        { id: "M1", label: "M1", x: 520, y: 225, angle: 180, switchId: "S1", routes: { 0: "M2", 45: "INK1", 90: "T1" } },
        { id: "M2", label: "M2", x: 760, y: 225, angle: 270, switchId: "S2", routes: { 45: "INK2", 90: "M3", 135: "T1" } },
        { id: "M3", label: "M3", x: 760, y: 410, angle: 225, switchId: "S3", routes: { 0: "T2", 90: "INK2", 315: "T1" } }
      ],
      switches: [
        { id: "S1", label: "S1 \u2192 M1", x: 430, y: 525, mirrorId: "M1" },
        { id: "S2", label: "S2 \u2192 M2", x: 565, y: 525, mirrorId: "M2" },
        { id: "S3", label: "S3 \u2192 M3", x: 700, y: 525, mirrorId: "M3" }
      ],
      trays: [
        { id: "T1", label: "Seal Tray I", x: 520, y: 380, width: 136, height: 76, minPressure: 35, maxPressure: 70, minTemp: 68, requiredCycles: 2 },
        { id: "T2", label: "Seal Tray II", x: 940, y: 410, width: 136, height: 76, minPressure: 35, maxPressure: 70, minTemp: 68, requiredCycles: 2 }
      ],
      inkZones: [
        { id: "INK1", label: "Gold Leaf", x: 640, y: 315, radius: 40 },
        { id: "INK2", label: "Scriptorium Crest", x: 960, y: 260, radius: 44 }
      ],
      vents: [
        { id: "VENT1", label: "Exhaust", x: 420, y: 165 }
      ]
    },
    {
      level: 4,
      name: "The Pressure Chamber",
      hint: "Four mirrors, two pressure bands, and strict cycle limits. Use Relief V4 wisely.",
      startPressure: 28,
      startTemperature: 40,
      maxCycles: 18,
      criticalPressure: 92,
      pressureDecay: 6,
      coolingRate: 7,
      safeBand: { min: 40, max: 68 },
      valves: [
        { id: "V1", label: "High Feed", x: 290, y: 195, steamOutput: 13, isRelief: false, targetId: "M1" },
        { id: "V2", label: "Mid Feed", x: 290, y: 295, steamOutput: 12, isRelief: false, targetId: "M2" },
        { id: "V3", label: "Side Feed", x: 290, y: 395, steamOutput: 12, isRelief: false, targetId: "M3" },
        { id: "V4", label: "Relief Vent", x: 290, y: 495, steamOutput: 22, isRelief: true, targetId: "VENT1" }
      ],
      mirrors: [
        { id: "M1", label: "M1", x: 490, y: 215, angle: 315, switchId: "S1", routes: { 0: "M2", 90: "T1", 135: "INK1" } },
        { id: "M2", label: "M2", x: 710, y: 215, angle: 180, switchId: "S2", routes: { 0: "M4", 90: "M3", 45: "INK2" } },
        { id: "M3", label: "M3", x: 710, y: 385, angle: 270, switchId: "S3", routes: { 0: "T2", 180: "T1", 90: "INK1" } },
        { id: "M4", label: "M4", x: 930, y: 215, angle: 0, switchId: "S4", routes: { 90: "T3", 180: "M2", 135: "INK2" } }
      ],
      switches: [
        { id: "S1", label: "S1 \u2192 M1", x: 420, y: 525, mirrorId: "M1" },
        { id: "S2", label: "S2 \u2192 M2", x: 545, y: 525, mirrorId: "M2" },
        { id: "S3", label: "S3 \u2192 M3", x: 670, y: 525, mirrorId: "M3" },
        { id: "S4", label: "S4 \u2192 M4", x: 795, y: 525, mirrorId: "M4" }
      ],
      trays: [
        { id: "T1", label: "Tray I", x: 490, y: 385, width: 128, height: 74, minPressure: 38, maxPressure: 68, minTemp: 72, requiredCycles: 2 },
        { id: "T2", label: "Tray II", x: 930, y: 385, width: 128, height: 74, minPressure: 42, maxPressure: 72, minTemp: 74, requiredCycles: 2 },
        { id: "T3", label: "Tray III", x: 1085, y: 260, width: 120, height: 74, minPressure: 40, maxPressure: 70, minTemp: 72, requiredCycles: 1 }
      ],
      inkZones: [
        { id: "INK1", label: "Vellum Seal", x: 600, y: 470, radius: 38 },
        { id: "INK2", label: "Marginalia", x: 820, y: 300, radius: 38 }
      ],
      vents: [
        { id: "VENT1", label: "Exhaust", x: 410, y: 160 }
      ]
    },
    {
      level: 5,
      name: "The Grand Autoclave",
      hint: "Master all 4 mirrors and narrow pressure bands before cycles run out!",
      startPressure: 30,
      startTemperature: 42,
      maxCycles: 17,
      criticalPressure: 90,
      pressureDecay: 6,
      coolingRate: 7,
      safeBand: { min: 45, max: 66 },
      valves: [
        { id: "V1", label: "Primary", x: 285, y: 195, steamOutput: 13, isRelief: false, targetId: "M1" },
        { id: "V2", label: "Secondary", x: 285, y: 295, steamOutput: 12, isRelief: false, targetId: "M2" },
        { id: "V3", label: "Tertiary", x: 285, y: 395, steamOutput: 12, isRelief: false, targetId: "M3" },
        { id: "V4", label: "Relief Vent", x: 285, y: 495, steamOutput: 24, isRelief: true, targetId: "VENT1" }
      ],
      mirrors: [
        { id: "M1", label: "M1", x: 485, y: 215, angle: 270, switchId: "S1", routes: { 0: "M2", 90: "T1", 45: "INK1" } },
        { id: "M2", label: "M2", x: 700, y: 215, angle: 315, switchId: "S2", routes: { 0: "M4", 90: "M3", 135: "INK1" } },
        { id: "M3", label: "M3", x: 700, y: 385, angle: 225, switchId: "S3", routes: { 0: "T2", 180: "T1", 45: "INK2" } },
        { id: "M4", label: "M4", x: 920, y: 215, angle: 315, switchId: "S4", routes: { 90: "T3", 45: "T3", 135: "INK2" } }
      ],
      switches: [
        { id: "S1", label: "S1 \u2192 M1", x: 420, y: 525, mirrorId: "M1" },
        { id: "S2", label: "S2 \u2192 M2", x: 545, y: 525, mirrorId: "M2" },
        { id: "S3", label: "S3 \u2192 M3", x: 670, y: 525, mirrorId: "M3" },
        { id: "S4", label: "S4 \u2192 M4", x: 795, y: 525, mirrorId: "M4" }
      ],
      trays: [
        { id: "T1", label: "Royal Seal I", x: 485, y: 385, width: 126, height: 74, minPressure: 44, maxPressure: 68, minTemp: 76, requiredCycles: 2 },
        { id: "T2", label: "Royal Seal II", x: 920, y: 385, width: 126, height: 74, minPressure: 44, maxPressure: 68, minTemp: 76, requiredCycles: 2 },
        { id: "T3", label: "Grand Bull", x: 1080, y: 265, width: 122, height: 74, minPressure: 45, maxPressure: 66, minTemp: 78, requiredCycles: 2 }
      ],
      inkZones: [
        { id: "INK1", label: "Imperial Ink", x: 590, y: 300, radius: 36 },
        { id: "INK2", label: "Codex Border", x: 815, y: 465, radius: 36 }
      ],
      vents: [
        { id: "VENT1", label: "Exhaust", x: 405, y: 160 }
      ]
    }
  ];

  function getLevelConfig(levelNumber) {
    const idx = Math.max(0, Math.min(LEVELS.length - 1, levelNumber - 1));
    return LEVELS[idx];
  }

  function loadLevelIntoState(state, levelNumber) {
    const cfg = getLevelConfig(levelNumber);
    state.currentLevel = cfg.level;
    state.levelName = cfg.name;
    state.levelHint = cfg.hint;

    state.pressure = cfg.startPressure;
    state.temperature = cfg.startTemperature;
    state.steamFlow = 0;
    state.cycleCount = 0;
    state.remainingCycles = cfg.maxCycles;
    state.inkIntegrity = 100;
    state.criticalPressure = cfg.criticalPressure;
    state.pressureDecay = cfg.pressureDecay;
    state.coolingRate = cfg.coolingRate;
    state.safeBand = { min: cfg.safeBand.min, max: cfg.safeBand.max };
    state.warningFlash = 0;
    state.warningText = "";
    state.failureReason = "";
    state.selectedMirrorId = null;

    state.valves = cfg.valves.map(function (v) {
      return {
        id: v.id, label: v.label, x: v.x, y: v.y, radius: 28,
        state: PSA.VALVE_STATE.CLOSED, rotation: 0, targetRotation: 0,
        cycleTimer: 0, steamOutput: v.steamOutput, isRelief: v.isRelief, targetId: v.targetId
      };
    });

    state.mirrors = cfg.mirrors.map(function (m) {
      return {
        id: m.id, label: m.label, x: m.x, y: m.y, radius: 32,
        angle: m.angle, visualAngle: m.angle, switchId: m.switchId, routes: Object.assign({}, m.routes)
      };
    });

    state.switches = cfg.switches.map(function (s) {
      return { id: s.id, label: s.label, x: s.x, y: s.y, width: 108, height: 44, mirrorId: s.mirrorId, toggleAnim: 0 };
    });

    state.trays = cfg.trays.map(function (t) {
      return {
        id: t.id, label: t.label, x: t.x, y: t.y, width: t.width, height: t.height,
        minPressure: t.minPressure, maxPressure: t.maxPressure, minTemp: t.minTemp,
        requiredCycles: t.requiredCycles, cyclesDone: 0, progress: 0,
        status: "SEALED", receivingSteam: false, sealAnim: 0
      };
    });

    state.inkZones = cfg.inkZones.map(function (iz) {
      return { id: iz.id, label: iz.label, x: iz.x, y: iz.y, radius: iz.radius, hitFlash: 0 };
    });

    state.vents = cfg.vents.map(function (vt) {
      return { id: vt.id, label: vt.label, x: vt.x, y: vt.y, radius: 20 };
    });

    state.activeRoutes = [];
    state.particles = [];
    syncDerivedArrays(state);
    state.statusMessage = "Level " + cfg.level + ": " + cfg.name + " \u2014 " + cfg.hint;
  }

  function syncDerivedArrays(state) {
    state.activeValves = state.valves
      .filter(function (v) { return v.state === PSA.VALVE_STATE.OPEN; })
      .map(function (v) { return v.id; });
    state.mirrorAngles = state.mirrors.map(function (m) { return m.angle; });
    state.trayProgress = state.trays.map(function (t) { return Math.round(t.progress); });
  }

  PSA.Levels = {
    LEVELS: LEVELS,
    getLevelConfig: getLevelConfig,
    loadLevelIntoState: loadLevelIntoState,
    syncDerivedArrays: syncDerivedArrays
  };
})(window);
