/**
 * Game Update Module — Parchment-Seal Autoclave
 */
(function (global) {
  "use strict";

  const PSA = (global.PSA = global.PSA || {});

  function startLevel(state, levelNum) {
    PSA.Levels.loadLevelIntoState(state, levelNum);
    PSA.Simulation.recalculateSteamRoutes(state);
    PSA.State.setGameStatus(state, PSA.GAME_STATUS.PLAYING);
  }

  function triggerValve(state, valve, audio) {
    if (!valve) return;
    if (valve.state === PSA.VALVE_STATE.CLOSED) {
      valve.state = PSA.VALVE_STATE.OPEN;
      valve.targetRotation += Math.PI / 2;
    } else {
      valve.state = PSA.VALVE_STATE.CLOSED;
      valve.targetRotation -= Math.PI / 2;
    }
    valve.cycleTimer = 0.25;
    state.statusMessage = valve.label + " (" + valve.id + ") " + valve.state + ".";
    if (audio) audio.playValve();
    PSA.Simulation.advanceCycle(state, audio);
  }

  function triggerSwitch(state, sw, audio) {
    if (!sw) return;
    sw.toggleAnim = 1.0;
    const targetMirror = state.mirrors.find(function (m) { return m.id === sw.mirrorId; });
    if (!targetMirror) return;
    targetMirror.angle = (targetMirror.angle + 45) % 360;
    state.selectedMirrorId = targetMirror.id;
    state.statusMessage = sw.label + " rotated " + targetMirror.id + " to " + targetMirror.angle + "\u00B0.";
    if (audio) audio.playMirror();
    PSA.Simulation.advanceCycle(state, audio);
  }

  function handleTopBarButtons(state, input, audio) {
    const btns = state.uiButtons;
    const hit = PSA.Collision.pointInRect;
    const mx = input.mouse.x, my = input.mouse.y;
    const topButtons = [btns.mute, btns.volDown, btns.volUp, btns.pause, btns.restart];

    for (let i = 0; i < topButtons.length; i++) {
      const b = topButtons[i];
      if (hit(mx, my, b)) {
        state.hoveredId = b.id;
        if (input.mouse.justPressed) {
          if (b === btns.mute && audio) state.statusMessage = audio.toggleMute() ? "Audio muted." : "Audio enabled.";
          else if (b === btns.volDown && audio) state.statusMessage = "Volume: " + Math.round(audio.adjustVolume(-0.1) * 100) + "%";
          else if (b === btns.volUp && audio) state.statusMessage = "Volume: " + Math.round(audio.adjustVolume(0.1) * 100) + "%";
          else if (b === btns.pause) {
            if (state.gameStatus === PSA.GAME_STATUS.PLAYING) PSA.State.setGameStatus(state, PSA.GAME_STATUS.PAUSED, "Autoclave paused.");
            else if (state.gameStatus === PSA.GAME_STATUS.PAUSED) PSA.State.setGameStatus(state, PSA.GAME_STATUS.PLAYING, "Autoclave resumed.");
          } else if (b === btns.restart) startLevel(state, state.currentLevel);
          return true;
        }
      }
    }
    return false;
  }

  function animateObjects(state, dt) {
    state.valves.forEach(function (v) {
      v.rotation += (v.targetRotation - v.rotation) * Math.min(1, dt * 14);
      if (v.cycleTimer > 0) v.cycleTimer = Math.max(0, v.cycleTimer - dt);
    });
    state.mirrors.forEach(function (m) {
      let diff = m.angle - m.visualAngle;
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      m.visualAngle = (m.visualAngle + diff * Math.min(1, dt * 14) + 360) % 360;
    });
    state.switches.forEach(function (s) { if (s.toggleAnim > 0) s.toggleAnim = Math.max(0, s.toggleAnim - dt * 4); });
    state.trays.forEach(function (t) { if (t.sealAnim > 0) t.sealAnim = Math.max(0, t.sealAnim - dt * 1.2); });
    state.inkZones.forEach(function (iz) { if (iz.hitFlash > 0) iz.hitFlash = Math.max(0, iz.hitFlash - dt * 1.8); });
    if (state.warningFlash > 0) state.warningFlash = Math.max(0, state.warningFlash - dt * 1.5);
  }

  function updateMenu(state, input, audio) {
    const startBtn = state.uiButtons.start;
    const hovering = PSA.Collision.pointInRect(input.mouse.x, input.mouse.y, startBtn);
    state.hoveredId = hovering ? startBtn.id : null;
    if ((hovering && input.mouse.justPressed) || input.wasKeyJustPressed("Space") || input.wasKeyJustPressed("Enter")) {
      if (audio) audio.playValve();
      startLevel(state, 1);
    }
  }

  function updatePlaying(state, input, dt, audio) {
    state.hoveredId = null;
    if (input.wasKeyJustPressed("KeyM") && audio) audio.toggleMute();
    if (input.wasKeyJustPressed("KeyP") || input.wasKeyJustPressed("Escape")) {
      PSA.State.setGameStatus(state, PSA.GAME_STATUS.PAUSED, "Autoclave paused.");
      return;
    }
    if (input.wasKeyJustPressed("KeyR")) { startLevel(state, state.currentLevel); return; }
    if (handleTopBarButtons(state, input, audio)) return;

    if (input.wasKeyJustPressed("Digit1") && state.valves[0]) triggerValve(state, state.valves[0], audio);
    if (input.wasKeyJustPressed("Digit2") && state.valves[1]) triggerValve(state, state.valves[1], audio);
    if (input.wasKeyJustPressed("Digit3") && state.valves[2]) triggerValve(state, state.valves[2], audio);
    if (input.wasKeyJustPressed("Digit4") && state.valves[3]) triggerValve(state, state.valves[3], audio);

    const hit = PSA.Collision.hitTestInteractive(state, input.mouse.x, input.mouse.y);
    if (hit) {
      state.hoveredId = hit.ref.id;
      if (hit.type === "mirror") state.selectedMirrorId = hit.ref.id;
      if (input.mouse.justPressed) {
        if (hit.type === "valve") triggerValve(state, hit.ref, audio);
        else if (hit.type === "switch") triggerSwitch(state, hit.ref, audio);
        else if (hit.type === "mirror") {
          state.selectedMirrorId = hit.ref.id;
          state.statusMessage = hit.ref.id + " at " + hit.ref.angle + "\u00B0 \u2014 toggle " + hit.ref.switchId + " to rotate +45\u00B0.";
        }
      }
    }

    animateObjects(state, dt);
    PSA.Simulation.updateParticles(state, dt);
  }

  function updatePaused(state, input, audio) {
    state.hoveredId = null;
    if (handleTopBarButtons(state, input, audio)) return;
    const resumeBtn = state.uiButtons.resume;
    const hovering = PSA.Collision.pointInRect(input.mouse.x, input.mouse.y, resumeBtn);
    if (hovering) state.hoveredId = resumeBtn.id;
    if ((hovering && input.mouse.justPressed) || input.wasKeyJustPressed("KeyP") || input.wasKeyJustPressed("Escape") || input.wasKeyJustPressed("Space")) {
      PSA.State.setGameStatus(state, PSA.GAME_STATUS.PLAYING, "Autoclave resumed.");
    }
  }

  function updateModalScreen(state, input, audio) {
    state.hoveredId = null;
    const btns = state.uiButtons;
    let activeBtn = btns.retry;
    if (state.gameStatus === PSA.GAME_STATUS.LEVEL_COMPLETE) activeBtn = btns.nextLevel;
    else if (state.gameStatus === PSA.GAME_STATUS.VICTORY) activeBtn = btns.playAgain;

    const hovering = PSA.Collision.pointInRect(input.mouse.x, input.mouse.y, activeBtn);
    if (hovering) state.hoveredId = activeBtn.id;

    if ((hovering && input.mouse.justPressed) || input.wasKeyJustPressed("Space") || input.wasKeyJustPressed("Enter")) {
      if (audio) audio.playValve();
      if (state.gameStatus === PSA.GAME_STATUS.LEVEL_COMPLETE) startLevel(state, state.currentLevel + 1);
      else if (state.gameStatus === PSA.GAME_STATUS.VICTORY) startLevel(state, 1);
      else startLevel(state, state.currentLevel);
    }
  }

  function update(state, input, dt, audio) {
    state.elapsedTime += dt;
    switch (state.gameStatus) {
      case PSA.GAME_STATUS.MENU: updateMenu(state, input, audio); break;
      case PSA.GAME_STATUS.PLAYING: updatePlaying(state, input, dt, audio); break;
      case PSA.GAME_STATUS.PAUSED: updatePaused(state, input, audio); break;
      case PSA.GAME_STATUS.LEVEL_COMPLETE:
      case PSA.GAME_STATUS.GAME_OVER:
      case PSA.GAME_STATUS.VICTORY:
        animateObjects(state, dt);
        updateModalScreen(state, input, audio);
        break;
    }
  }

  PSA.Update = { update: update, startLevel: startLevel };
})(window);
