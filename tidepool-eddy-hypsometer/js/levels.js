/**
 * Level Definitions Module — Tidepool-Eddy Hypsometer
 * Level 1: First Tidepool Measurement (Sheltered Cove)
 * Level 2: Moon-Tide Emergency (Receding Moon-Tide with Eddies)
 */
(function (global) {
  "use strict";

  const TEH = (global.TEH = global.TEH || {});

  const LEVELS = [
    // =========================================================================
    // LEVEL 1: FIRST TIDEPOOL MEASUREMENT
    // =========================================================================
    {
      level: 1,
      name: "First Tidepool Measurement",
      countdownTimer: 90,
      requiredMeasurements: 3,
      tutorialMessages: [
        "Select the first barometric tube.",
        "Activate its heating control.",
        "Wait until the tube reaches boiling temperature.",
        "Repeat for the second tube.",
        "Align both nodes.",
        "Activate the measurement.",
        "Complete clean passes to extend your countdown timer."
      ],
      rigs: [
        {
          id: "RIG-1",
          label: "Cove Rig I",
          x: 240,
          y: 190,
          width: 310,
          height: 310,
          routeStart: { x: 550, y: 345 },
          routeEnd: { x: 760, y: 345 }
        }
      ],
      shafts: [
        { id: "SH-1", label: "North Shaft", x: 780, y: 155, startElev: 0, targetElev: 12.5, stepValue: 12.5 },
        { id: "SH-2", label: "South Shaft", x: 985, y: 155, startElev: 12.5, targetElev: 26.0, stepValue: 13.5 }
      ],
      eddies: []
    },

    // =========================================================================
    // LEVEL 2: MOON-TIDE EMERGENCY
    // =========================================================================
    {
      level: 2,
      name: "Moon-Tide Emergency",
      countdownTimer: 85,
      requiredMeasurements: 5,
      tutorialMessages: [
        "Moon-tide eddies block routes! Heat both tubes on an unblocked rig and chain combos!"
      ],
      rigs: [
        {
          id: "RIG-1",
          label: "West Rig",
          x: 110,
          y: 170,
          width: 265,
          height: 310,
          routeStart: { x: 375, y: 325 },
          routeEnd: { x: 745, y: 245 }
        },
        {
          id: "RIG-2",
          label: "East Rig",
          x: 415,
          y: 170,
          width: 265,
          height: 310,
          routeStart: { x: 680, y: 325 },
          routeEnd: { x: 745, y: 405 }
        }
      ],
      shafts: [
        { id: "SH-1", label: "Basalt Shaft", x: 765, y: 145, startElev: 0, targetElev: 14.2, stepValue: 14.2 },
        { id: "SH-2", label: "Tidal Shaft", x: 930, y: 145, startElev: 14.2, targetElev: 29.8, stepValue: 15.6 },
        { id: "SH-3", label: "Abyssal Shaft", x: 1095, y: 145, startElev: 29.8, targetElev: 47.0, stepValue: 17.2 }
      ],
      eddies: [
        { id: "ED-1", x: 560, y: 280, minY: 195, maxY: 445, speed: 68, dir: 1, radius: 42 },
        { id: "ED-2", x: 705, y: 420, minY: 220, maxY: 460, speed: 58, dir: -1, radius: 40 }
      ]
    }
  ];

  function createRigInstance(cfg) {
    const heatW = 74;
    return {
      id: cfg.id,
      label: cfg.label,
      x: cfg.x,
      y: cfg.y,
      width: cfg.width,
      height: cfg.height,
      routeStart: cfg.routeStart,
      routeEnd: cfg.routeEnd,
      routeBlocked: false,
      selectBtn: { id: cfg.id + "-select", x: cfg.x + 12, y: cfg.y + 10, width: cfg.width - 24, height: 32, label: cfg.label },
      tubeA: {
        id: cfg.id + "-A",
        label: "Tube A",
        temp: 32,
        targetTemp: 100,
        heating: false,
        cooling: false,
        boiling: false,
        overheating: false,
        pressure: 14.7,
        heatBtn: { id: cfg.id + "-A-heat", x: cfg.x + 18, y: cfg.y + 226, width: heatW, height: 30, label: "HEAT A" },
        coolBtn: { id: cfg.id + "-A-cool", x: cfg.x + 18, y: cfg.y + 262, width: heatW, height: 28, label: "COOL A" }
      },
      tubeB: {
        id: cfg.id + "-B",
        label: "Tube B",
        temp: 28,
        targetTemp: 100,
        heating: false,
        cooling: false,
        boiling: false,
        overheating: false,
        pressure: 14.7,
        heatBtn: { id: cfg.id + "-B-heat", x: cfg.x + cfg.width - 18 - heatW, y: cfg.y + 226, width: heatW, height: 30, label: "HEAT B" },
        coolBtn: { id: cfg.id + "-B-cool", x: cfg.x + cfg.width - 18 - heatW, y: cfg.y + 262, width: heatW, height: 28, label: "COOL B" }
      }
    };
  }

  function loadLevel(state, levelNum) {
    const idx = Math.max(0, Math.min(LEVELS.length - 1, levelNum - 1));
    const cfg = LEVELS[idx];

    state.currentLevel = cfg.level;
    state.levelName = cfg.name;
    state.countdownTimer = cfg.countdownTimer;
    state.requiredMeasurements = cfg.requiredMeasurements;
    state.completedMeasurements = 0;
    state.cleanPasses = 0;
    state.comboCount = 0;
    state.score = 0;
    state.activeShaftIndex = 0;
    state.routeBlocked = false;
    state.warningFlash = 0;
    state.failureReason = "";

    state.rigs = cfg.rigs.map(createRigInstance);
    state.activeRig = state.rigs[0] ? state.rigs[0].id : null;

    state.shafts = cfg.shafts.map(function (s, i) {
      return {
        id: s.id,
        label: s.label,
        x: s.x,
        y: s.y,
        width: 128,
        height: 330,
        startElev: s.startElev,
        targetElev: s.targetElev,
        stepValue: s.stepValue,
        measured: false,
        selectBtn: { id: s.id + "-btn", x: s.x + 8, y: s.y + 286, width: 112, height: 32, label: "SELECT #" + (i + 1) }
      };
    });

    state.eddies = cfg.eddies.map(function (e) {
      return Object.assign({}, e);
    });

    state.bubbles = [];
    state.steamParticles = [];
    state.floaters = [];
    state.tutorialMessages = cfg.tutorialMessages.slice();
    state.tutorialIndex = 0;
    state.tutorialTimer = 0;
    state.statusMessage = state.tutorialMessages[0] || "Heat both tubes to 95\u2013115\u00B0C and measure!";

    syncDerivedState(state);
  }

  function syncDerivedState(state) {
    const active = state.rigs.find(function (r) { return r.id === state.activeRig; }) || state.rigs[0];
    if (active) {
      state.tubeTemperature = [Math.round(active.tubeA.temp), Math.round(active.tubeB.temp)];
      state.boilingStatus = [active.tubeA.boiling, active.tubeB.boiling];
      state.vesselPressure = [Math.round(active.tubeA.pressure * 10) / 10, Math.round(active.tubeB.pressure * 10) / 10];
      state.routeBlocked = active.routeBlocked;
    }
    state.elevationSteps = state.shafts.map(function (s) { return s.targetElev; });
    state.eddyPositions = state.eddies.map(function (e) { return { x: Math.round(e.x), y: Math.round(e.y) }; });
  }

  TEH.Levels = {
    LEVELS: LEVELS,
    loadLevel: loadLevel,
    syncDerivedState: syncDerivedState
  };
})(window);
