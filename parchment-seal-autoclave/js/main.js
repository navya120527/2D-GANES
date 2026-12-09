/**
 * Game Initialization & Main Loop Module — Parchment-Seal Autoclave
 */
(function (global) {
  "use strict";

  const PSA = (global.PSA = global.PSA || {});

  function initGame() {
    const canvas = document.getElementById("game-canvas");
    const stageContainer = document.getElementById("stage-container");
    if (!canvas || !stageContainer) throw new Error("Required canvas or stage container element not found.");

    const ctx = canvas.getContext("2d");
    const { LOGICAL_WIDTH, LOGICAL_HEIGHT, MAX_DT } = PSA.CONFIG;
    const state = PSA.State.createInitialState();
    const audio = PSA.Audio.createAudioManager();
    const input = PSA.Input.createInputManager(canvas, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    const renderer = PSA.Renderer.createRenderer(LOGICAL_WIDTH, LOGICAL_HEIGHT);

    function handleResize() {
      const padding = 24;
      const availW = Math.max(320, global.innerWidth - padding);
      const availH = Math.max(180, global.innerHeight - padding);
      const scale = Math.min(availW / LOGICAL_WIDTH, availH / LOGICAL_HEIGHT);
      const displayW = Math.floor(LOGICAL_WIDTH * scale);
      const displayH = Math.floor(LOGICAL_HEIGHT * scale);

      stageContainer.style.width = displayW + "px";
      stageContainer.style.height = displayH + "px";
      canvas.style.width = displayW + "px";
      canvas.style.height = displayH + "px";

      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(LOGICAL_WIDTH * dpr);
      canvas.height = Math.floor(LOGICAL_HEIGHT * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    global.addEventListener("resize", handleResize);
    handleResize();

    let lastTimestamp = 0;
    function frameLoop(timestamp) {
      if (lastTimestamp === 0) lastTimestamp = timestamp;
      const rawDt = (timestamp - lastTimestamp) / 1000;
      lastTimestamp = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), MAX_DT);

      PSA.Update.update(state, input, dt, audio);
      renderer.render(ctx, state, input, audio);
      input.endFrame();
      global.requestAnimationFrame(frameLoop);
    }

    PSA.runtime = { state: state, audio: audio, input: input, renderer: renderer };
    global.requestAnimationFrame(frameLoop);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initGame);
  else initGame();
})(window);
