/**
 * G1258: Filament Inclinometer
 * Phase 01: Project Setup, Canvas Initialization & Game Loop
 */
(function (global) {
  "use strict";

  const CONFIG = Object.freeze({
    GAME_ID: "G1258",
    GAME_TITLE: "FILAMENT INCLINOMETER",
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,
    MAX_DT: 0.05
  });

  const gameState = {
    phase: 1,
    currentLevel: 1,
    gameStatus: "boot",
    isPaused: false,
    elapsedTime: 0,
    frameCount: 0
  };

  function createRuntime(canvas, stageContainer) {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not acquire 2D rendering context.");
    }

    function handleResize() {
      const padding = 24;
      const availW = Math.max(320, global.innerWidth - padding);
      const availH = Math.max(180, global.innerHeight - padding);
      const scale = Math.min(availW / CONFIG.LOGICAL_WIDTH, availH / CONFIG.LOGICAL_HEIGHT);
      const displayW = Math.floor(CONFIG.LOGICAL_WIDTH * scale);
      const displayH = Math.floor(CONFIG.LOGICAL_HEIGHT * scale);

      stageContainer.style.width = displayW + "px";
      stageContainer.style.height = displayH + "px";
      canvas.style.width = displayW + "px";
      canvas.style.height = displayH + "px";

      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(CONFIG.LOGICAL_WIDTH * dpr);
      canvas.height = Math.floor(CONFIG.LOGICAL_HEIGHT * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function update(dt) {
      gameState.elapsedTime += dt;
      gameState.frameCount += 1;
    }

    function render() {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;

      ctx.fillStyle = "#16191f";
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = "#3c342b";
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 20, w - 40, h - 40);

      // Subtle tungsten-amber initialization pulse
      const glow = 0.65 + 0.35 * Math.sin(gameState.elapsedTime * 3);
      ctx.fillStyle = "rgba(255, 152, 48, " + glow + ")";
      ctx.font = "bold 36px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(CONFIG.GAME_ID + ": " + CONFIG.GAME_TITLE, w / 2, h / 2 - 24);

      ctx.fillStyle = "#a6b0bd";
      ctx.font = "16px 'Segoe UI', sans-serif";
      ctx.fillText(
        "Phase 01 Initialized — Canvas 1280x720 Ready",
        w / 2,
        h / 2 + 24
      );
    }

    let lastTimestamp = 0;
    function frameLoop(timestamp) {
      if (lastTimestamp === 0) lastTimestamp = timestamp;
      const rawDt = (timestamp - lastTimestamp) / 1000;
      lastTimestamp = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), CONFIG.MAX_DT);

      update(dt);
      render();
      global.requestAnimationFrame(frameLoop);
    }

    global.addEventListener("resize", handleResize);
    handleResize();
    global.requestAnimationFrame(frameLoop);

    return {
      CONFIG: CONFIG,
      gameState: gameState,
      update: update,
      render: render
    };
  }

  function init() {
    const canvas = document.getElementById("game-canvas");
    const stageContainer = document.getElementById("stage-container");
    if (!canvas || !stageContainer) {
      throw new Error("Required canvas or stage container element not found.");
    }
    global.FilamentInclinometer = createRuntime(canvas, stageContainer);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
