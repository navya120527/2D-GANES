/**
 * G1258: Filament Inclinometer
 * Phase 02: Vacuum Tube Laboratory Environment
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

  const PALETTE = Object.freeze({
    charcoalDeep: "#101216",
    charcoalMid: "#1a1e25",
    steelDark: "#242933",
    steelLight: "#39414f",
    amber: "#ff9a2e",
    tungsten: "#ff6b1a",
    glassTint: "rgba(165, 210, 235, 0.14)",
    glassRim: "rgba(210, 235, 250, 0.38)",
    wireCopper: "#7d4e2d",
    textMuted: "#9aa5b5"
  });

  const gameState = {
    phase: 2,
    currentLevel: 1,
    gameStatus: "boot",
    isPaused: false,
    elapsedTime: 0,
    frameCount: 0,
    ambientSparks: []
  };

  function initAmbientSparks() {
    const sparks = [];
    for (let i = 0; i < 36; i++) {
      sparks.push({
        x: 60 + Math.random() * (CONFIG.LOGICAL_WIDTH - 120),
        y: 70 + Math.random() * (CONFIG.LOGICAL_HEIGHT - 140),
        vy: -10 - Math.random() * 14,
        vx: (Math.random() - 0.5) * 8,
        r: 1 + Math.random() * 1.8,
        alpha: 0.25 + Math.random() * 0.45
      });
    }
    gameState.ambientSparks = sparks;
  }

  function createRuntime(canvas, stageContainer) {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not acquire 2D rendering context.");
    }

    initAmbientSparks();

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

      for (let i = 0; i < gameState.ambientSparks.length; i++) {
        const s = gameState.ambientSparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.y < 60) s.y = CONFIG.LOGICAL_HEIGHT - 70;
        if (s.x < 40) s.x = CONFIG.LOGICAL_WIDTH - 40;
        if (s.x > CONFIG.LOGICAL_WIDTH - 40) s.x = 40;
      }
    }

    function drawVacuumTube(x, y, w, h, phaseOffset) {
      const pulse = 0.72 + 0.28 * Math.sin(gameState.elapsedTime * 3.2 + phaseOffset);

      // Glass cylinder
      ctx.fillStyle = PALETTE.glassTint;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = PALETTE.glassRim;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);

      // Metallic top & bottom caps
      ctx.fillStyle = PALETTE.steelLight;
      ctx.fillRect(x - 4, y - 8, w + 8, 12);
      ctx.fillRect(x - 4, y + h - 4, w + 8, 12);

      // Tungsten filament coil inside
      ctx.save();
      ctx.shadowColor = PALETTE.amber;
      ctx.shadowBlur = 16 * pulse;
      ctx.strokeStyle = "rgba(255, 154, 46, " + (0.6 + 0.4 * pulse) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      const cx = x + w / 2;
      ctx.moveTo(cx, y + h - 12);
      for (let py = y + h - 22; py >= y + 20; py -= 14) {
        const dir = ((py / 14) | 0) % 2 === 0 ? -1 : 1;
        ctx.lineTo(cx + dir * (w * 0.22), py);
      }
      ctx.lineTo(cx, y + 12);
      ctx.stroke();
      ctx.restore();
    }

    function drawLabEnvironment() {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;

      // Industrial charcoal gradient backdrop
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 90, w * 0.5, h * 0.5, w * 0.75);
      bg.addColorStop(0, PALETTE.charcoalMid);
      bg.addColorStop(1, PALETTE.charcoalDeep);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle laboratory bulkhead grid
      ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
      ctx.lineWidth = 1;
      for (let gx = 80; gx < w; gx += 80) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 80; gy < h; gy += 80) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Copper electrical conduits
      ctx.strokeStyle = PALETTE.wireCopper;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(40, 120);
      ctx.lineTo(180, 120);
      ctx.lineTo(220, 175);
      ctx.moveTo(w - 40, 120);
      ctx.lineTo(w - 180, 120);
      ctx.lineTo(w - 220, 175);
      ctx.stroke();

      // Background vacuum tube bank
      drawVacuumTube(90, 150, 44, 150, 0.0);
      drawVacuumTube(155, 165, 38, 135, 1.4);
      drawVacuumTube(w - 134, 150, 44, 150, 0.7);
      drawVacuumTube(w - 193, 165, 38, 135, 2.1);

      // Metallic structural floor & gantry frame
      ctx.fillStyle = PALETTE.steelDark;
      ctx.fillRect(0, h - 54, w, 54);
      ctx.strokeStyle = PALETTE.steelLight;
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 20, w - 40, h - 40);

      // Floating tungsten sparks
      for (let i = 0; i < gameState.ambientSparks.length; i++) {
        const s = gameState.ambientSparks[i];
        ctx.fillStyle = "rgba(255, 168, 76, " + s.alpha + ")";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function render() {
      const w = CONFIG.LOGICAL_WIDTH;
      const h = CONFIG.LOGICAL_HEIGHT;

      drawLabEnvironment();

      const glow = 0.7 + 0.3 * Math.sin(gameState.elapsedTime * 3);
      ctx.fillStyle = "rgba(255, 154, 46, " + glow + ")";
      ctx.font = "bold 36px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(CONFIG.GAME_ID + ": " + CONFIG.GAME_TITLE, w / 2, h / 2 - 18);

      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = "15px 'Segoe UI', sans-serif";
      ctx.fillText("Phase 02 — Vacuum Tube Laboratory Environment Active", w / 2, h / 2 + 24);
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
