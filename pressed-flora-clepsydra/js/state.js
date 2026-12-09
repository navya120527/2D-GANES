/**
 * Game State Management Module — Pressed-Flora Clepsydra
 */
(function (global) {
  "use strict";

  const PFC = (global.PFC = global.PFC || {});

  const CONFIG = Object.freeze({
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,
    GAME_TITLE: "PRESSED-FLORA CLEPSYDRA",
    SUBTITLE: "An Abandoned Conservatory Horror Puzzle",
    MAX_DT: 0.05,
    MAX_LEVELS: 2
  });

  const GAME_STATUS = Object.freeze({
    MENU: "menu",
    INSTRUCTIONS: "instructions",
    PLAYING: "playing",
    PAUSED: "paused",
    LEVEL_COMPLETE: "levelComplete",
    GAME_OVER: "gameOver",
    VICTORY: "victory"
  });

  const SENTRY_STATE = Object.freeze({
    PATROLLING: "PATROLLING",
    LISTENING: "LISTENING",
    SUSPICIOUS: "SUSPICIOUS",
    ALERT: "ALERT",
    CHASING: "CHASING"
  });

  function createInitialState() {
    return {
      // --- Required Core State Variables ---
      currentLevel: 1,
      gameStatus: GAME_STATUS.MENU,
      isPaused: false,
      vesselLevels: [],
      targetLevels: [],
      gateStatus: [],
      clepsydraPressure: 0,
      noiseLevel: 0,
      sentryAwareness: 0,
      sporeContamination: 0,
      remainingTime: 120,
      playerProgress: 0,
      currentCheckpoint: 0,

      // --- Level Entities & Player ---
      levelName: "The Quiet Conservatory",
      player: {
        x: 110,
        y: 385,
        radius: 14,
        speed: 175,
        moving: false,
        stepTimer: 0,
        inSafeZone: false
      },
      vessels: [],
      clepsydras: [],
      gates: [],
      sentries: [],
      spores: [],
      sporeClouds: [],
      safeZones: [],
      exitZone: { x: 1175, y: 345, width: 70, height: 80 },
      walkway: { x: 60, y: 330, width: 1185, height: 110 },

      // --- Tutorial & Feedback ---
      tutorialMessages: [],
      tutorialIndex: 0,
      tutorialTimer: 0,
      objectiveText: "",
      statusMessage: "Enter the conservatory quietly.",
      failureReason: "",
      elapsedTime: 0,
      warningFlash: 0,
      hoveredId: null,

      // --- UI Hitboxes ---
      uiButtons: {
        start: { id: "btn-start", x: 490, y: 380, width: 300, height: 54, label: "ENTER CONSERVATORY" },
        instructions: { id: "btn-instructions", x: 490, y: 450, width: 300, height: 48, label: "FIELD NOTES" },
        backMenu: { id: "btn-back", x: 515, y: 585, width: 250, height: 48, label: "MAIN MENU" },
        volDown: { id: "btn-vol-down", x: 890, y: 18, width: 26, height: 32, label: "-" },
        volUp: { id: "btn-vol-up", x: 918, y: 18, width: 26, height: 32, label: "+" },
        mute: { id: "btn-mute", x: 948, y: 18, width: 82, height: 32, label: "SOUND" },
        pause: { id: "btn-pause", x: 1038, y: 18, width: 84, height: 32, label: "PAUSE" },
        restart: { id: "btn-restart", x: 1130, y: 18, width: 92, height: 32, label: "RESTART" },
        resume: { id: "btn-resume", x: 515, y: 345, width: 250, height: 48, label: "RESUME" },
        modalRestart: { id: "btn-modal-restart", x: 515, y: 405, width: 250, height: 48, label: "RESTART" },
        modalMenu: { id: "btn-modal-menu", x: 515, y: 465, width: 250, height: 48, label: "MAIN MENU" },
        nextLevel: { id: "btn-next", x: 515, y: 395, width: 250, height: 50, label: "NEXT CHAMBER" }
      }
    };
  }

  function setGameStatus(state, nextStatus, message) {
    state.gameStatus = nextStatus;
    state.isPaused = nextStatus === GAME_STATUS.PAUSED;
    if (message) state.statusMessage = message;
  }

  PFC.CONFIG = CONFIG;
  PFC.GAME_STATUS = GAME_STATUS;
  PFC.SENTRY_STATE = SENTRY_STATE;
  PFC.State = {
    createInitialState: createInitialState,
    setGameStatus: setGameStatus
  };
})(window);
