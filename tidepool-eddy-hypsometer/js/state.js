/**
 * Game State Management Module — Tidepool-Eddy Hypsometer
 */
(function (global) {
  "use strict";

  const TEH = (global.TEH = global.TEH || {});

  const CONFIG = Object.freeze({
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,
    GAME_TITLE: "TIDEPOOL-EDDY HYPSOMETER",
    SUBTITLE: "Sheltered Cove Boil-Driven Elevation Emergency",
    MAX_DT: 0.05,
    MAX_LEVELS: 2,
    BOIL_MIN: 95,
    BOIL_MAX: 115,
    OVERHEAT_TEMP: 120
  });

  const GAME_STATUS = Object.freeze({
    MENU: "menu",
    INSTRUCTIONS: "instructions",
    LEVEL_SELECT: "levelSelect",
    PLAYING: "playing",
    PAUSED: "paused",
    LEVEL_COMPLETE: "levelComplete",
    GAME_OVER: "gameOver",
    VICTORY: "victory"
  });

  function createInitialState() {
    return {
      // --- Required Core State Variables ---
      currentLevel: 1,
      gameStatus: GAME_STATUS.MENU,
      isPaused: false,
      countdownTimer: 90,
      score: 0,
      comboCount: 0,
      completedMeasurements: 0,
      requiredMeasurements: 3,
      activeRig: null,
      tubeTemperature: [],
      boilingStatus: [],
      vesselPressure: [],
      elevationSteps: [],
      eddyPositions: [],
      routeBlocked: false,
      cleanPasses: 0,

      // --- Progression & Level Runtime ---
      unlockedLevel: 1,
      bestScore: 0,
      levelName: "First Tidepool Measurement",
      rigs: [],
      shafts: [],
      activeShaftIndex: 0,
      eddies: [],
      bubbles: [],
      steamParticles: [],
      floaters: [],
      tutorialMessages: [],
      tutorialIndex: 0,
      tutorialTimer: 0,

      elapsedTime: 0,
      warningFlash: 0,
      statusMessage: "Ready at the sheltered cove.",
      failureReason: "",
      hoveredId: null,

      uiButtons: {
        startGame: { id: "btn-start", x: 490, y: 365, width: 300, height: 54, label: "START EMERGENCY" },
        levelSelect: { id: "btn-levels", x: 490, y: 432, width: 300, height: 48, label: "LEVEL SELECT" },
        instructions: { id: "btn-inst", x: 490, y: 494, width: 300, height: 48, label: "FIELD MANUAL" },
        backMenu: { id: "btn-back", x: 515, y: 585, width: 250, height: 48, label: "MAIN MENU" },
        lvl1Btn: { id: "btn-lvl1", x: 350, y: 290, width: 260, height: 150, label: "LEVEL 1" },
        lvl2Btn: { id: "btn-lvl2", x: 670, y: 290, width: 260, height: 150, label: "LEVEL 2" },
        volDown: { id: "btn-vol-down", x: 880, y: 16, width: 26, height: 32, label: "-" },
        volUp: { id: "btn-vol-up", x: 908, y: 16, width: 26, height: 32, label: "+" },
        mute: { id: "btn-mute", x: 938, y: 16, width: 82, height: 32, label: "SOUND" },
        pause: { id: "btn-pause", x: 1028, y: 16, width: 86, height: 32, label: "PAUSE" },
        restart: { id: "btn-restart", x: 1122, y: 16, width: 96, height: 32, label: "RESTART" },
        measureBtn: { id: "btn-measure", x: 455, y: 575, width: 260, height: 50, label: "MEASURE ELEVATION [SPACE]" },
        resume: { id: "btn-resume", x: 515, y: 345, width: 250, height: 48, label: "RESUME" },
        modalRestart: { id: "btn-m-restart", x: 515, y: 405, width: 250, height: 48, label: "RESTART" },
        modalMenu: { id: "btn-m-menu", x: 515, y: 465, width: 250, height: 48, label: "MAIN MENU" },
        nextLevel: { id: "btn-next", x: 515, y: 395, width: 250, height: 50, label: "NEXT TIDEPOOL" }
      }
    };
  }

  function setGameStatus(state, nextStatus, message) {
    state.gameStatus = nextStatus;
    state.isPaused = nextStatus === GAME_STATUS.PAUSED;
    if (message) state.statusMessage = message;
  }

  TEH.CONFIG = CONFIG;
  TEH.GAME_STATUS = GAME_STATUS;
  TEH.State = {
    createInitialState: createInitialState,
    setGameStatus: setGameStatus
  };
})(window);
