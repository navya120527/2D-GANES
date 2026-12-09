/**
 * Game State Management Module — Parchment-Seal Autoclave
 */
(function (global) {
  "use strict";

  const PSA = (global.PSA = global.PSA || {});

  const CONFIG = Object.freeze({
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,
    GAME_TITLE: "Parchment-Seal Autoclave",
    SUBTITLE: "Scriptorium Sterilization & Seal Preservation",
    MAX_DT: 0.05,
    CRITICAL_PRESSURE: 100,
    MAX_LEVELS: 5
  });

  const GAME_STATUS = Object.freeze({
    MENU: "menu",
    PLAYING: "playing",
    PAUSED: "paused",
    LEVEL_COMPLETE: "levelComplete",
    GAME_OVER: "gameOver",
    VICTORY: "victory"
  });

  const VALVE_STATE = Object.freeze({
    CLOSED: "CLOSED",
    OPEN: "OPEN",
    CYCLING: "CYCLING"
  });

  function createInitialState() {
    return {
      pressure: 0,
      temperature: 25,
      steamFlow: 0,
      cycleCount: 0,
      activeValves: [],
      mirrorAngles: [],
      trayProgress: [],
      inkIntegrity: 100,
      currentLevel: 1,
      gameStatus: GAME_STATUS.MENU,
      remainingCycles: 0,
      isPaused: false,

      levelName: "The First Seal",
      levelHint: "",
      criticalPressure: CONFIG.CRITICAL_PRESSURE,
      safeBand: { min: 30, max: 70 },
      boiler: { x: 165, y: 375, radius: 56 },
      valves: [],
      switches: [],
      mirrors: [],
      trays: [],
      inkZones: [],
      vents: [],
      activeRoutes: [],
      particles: [],

      elapsedTime: 0,
      warningFlash: 0,
      warningText: "",
      statusMessage: "Welcome to the Scriptorium Autoclave.",
      hoveredId: null,
      selectedMirrorId: null,
      failureReason: "",

      uiButtons: {
        start: { id: "btn-start", x: 490, y: 445, width: 300, height: 62, label: "IGNITE AUTOCLAVE" },
        pause: { id: "btn-pause", x: 1020, y: 24, width: 84, height: 32, label: "PAUSE" },
        restart: { id: "btn-restart", x: 1112, y: 24, width: 84, height: 32, label: "RESTART" },
        mute: { id: "btn-mute", x: 928, y: 24, width: 84, height: 32, label: "SOUND" },
        volDown: { id: "btn-vol-down", x: 874, y: 24, width: 24, height: 32, label: "-" },
        volUp: { id: "btn-vol-up", x: 900, y: 24, width: 24, height: 32, label: "+" },
        resume: { id: "btn-resume", x: 515, y: 365, width: 250, height: 50, label: "RESUME" },
        nextLevel: { id: "btn-next", x: 515, y: 390, width: 250, height: 52, label: "NEXT SEAL" },
        retry: { id: "btn-retry", x: 515, y: 390, width: 250, height: 52, label: "RETRY LEVEL" },
        playAgain: { id: "btn-play-again", x: 515, y: 405, width: 250, height: 52, label: "PLAY AGAIN" }
      }
    };
  }

  function setGameStatus(state, nextStatus, message) {
    state.gameStatus = nextStatus;
    state.isPaused = nextStatus === GAME_STATUS.PAUSED;
    if (message) state.statusMessage = message;
  }

  PSA.CONFIG = CONFIG;
  PSA.GAME_STATUS = GAME_STATUS;
  PSA.VALVE_STATE = VALVE_STATE;
  PSA.State = { createInitialState: createInitialState, setGameStatus: setGameStatus };
})(window);
