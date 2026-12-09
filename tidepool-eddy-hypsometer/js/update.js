/**
 * Game Update Module — Tidepool-Eddy Hypsometer
 * Drives tube heating/boiling, elevation measurement, combo timer extensions,
 * moving moon-tide eddies, particles, and all 8 game states.
 */
(function (global) {
  "use strict";

  const TEH = (global.TEH = global.TEH || {});

  function startLevel(state, levelNum) {
    TEH.Levels.loadLevel(state, levelNum);
    TEH.State.setGameStatus(state, TEH.GAME_STATUS.PLAYING);
  }

  function toggleHeat(tube, audio) {
    tube.heating = !tube.heating;
    if (tube.heating) tube.cooling = false;
    if (audio && tube.heating) audio.playHeat();
  }

  function toggleCool(tube, audio) {
    tube.cooling = !tube.cooling;
    if (tube.cooling) tube.heating = false;
    if (audio && tube.cooling) audio.playSteam();
  }

  function addFloater(state, x, y, text, color) {
    state.floaters.push({ x: x, y: y, text: text, color: color, life: 1.5, maxLife: 1.5 });
  }

  function getComboBonusSeconds(combo) {
    if (combo <= 1) return 5;
    if (combo === 2) return 8;
    if (combo === 3) return 12;
    return 15;
  }

  function performMeasurement(state, audio) {
    const rig = state.rigs.find(function (r) { return r.id === state.activeRig; }) || state.rigs[0];
    const shaft = state.shafts[state.activeShaftIndex] || state.shafts[0];
    if (!rig || !shaft) return;

    const readyA = rig.tubeA.boiling && !rig.tubeA.overheating;
    const readyB = rig.tubeB.boiling && !rig.tubeB.overheating;

    if (rig.routeBlocked) {
      state.comboCount = 0;
      state.score = Math.max(0, state.score - 50);
      state.warningFlash = 0.8;
      state.statusMessage = "Route blocked by Moon-Tide Eddy! Wait or switch rigs!";
      addFloater(state, rig.x + rig.width / 2, rig.y + 40, "ROUTE BLOCKED!", "#ff5c5c");
      if (audio) audio.playError();
      return;
    }

    if (!readyA || !readyB) {
      state.comboCount = 0;
      state.score = Math.max(0, state.score - 40);
      state.warningFlash = 0.7;
      state.statusMessage =
        rig.tubeA.overheating || rig.tubeB.overheating
          ? "Overheated! Cool tubes back into 95\u2013115\u00B0C!"
          : "Both Tube A & Tube B must be boiling (95\u2013115\u00B0C) before measuring!";
      addFloater(state, rig.x + rig.width / 2, rig.y + 40, "BAD MEASUREMENT", "#ff5c5c");
      if (audio) audio.playError();
      return;
    }

    // Clean Measurement Pass!
    state.completedMeasurements += 1;
    state.cleanPasses += 1;
    state.comboCount += 1;

    const bonusSec = getComboBonusSeconds(state.comboCount);
    state.countdownTimer += bonusSec;
    const pts = 250 + state.comboCount * 100;
    state.score += pts;

    shaft.measured = true;
    // Advance to next shaft automatically
    state.activeShaftIndex = (state.activeShaftIndex + 1) % state.shafts.length;

    // Slight cooling after steam measurement pass
    rig.tubeA.temp = Math.max(45, rig.tubeA.temp - 22);
    rig.tubeB.temp = Math.max(45, rig.tubeB.temp - 22);
    rig.tubeA.heating = false;
    rig.tubeB.heating = false;

    addFloater(
      state,
      shaft.x + shaft.width / 2,
      shaft.y + 50,
      "+" + bonusSec + "s  COMBO x" + state.comboCount + "!",
      "#2ceaa3"
    );
    state.statusMessage =
      "Clean measurement on " + shaft.label + "! +" + bonusSec + "s added (Combo x" + state.comboCount + ").";

    if (audio) {
      audio.playSuccess();
      if (state.comboCount >= 2) audio.playCombo();
    }

    // Check Level Completion / Victory
    if (state.completedMeasurements >= state.requiredMeasurements) {
      state.score += Math.round(state.countdownTimer * 15);
      if (state.score > state.bestScore) state.bestScore = state.score;

      if (state.currentLevel >= TEH.CONFIG.MAX_LEVELS) {
        TEH.State.setGameStatus(state, TEH.GAME_STATUS.VICTORY, "All coastal elevation shafts measured!");
        if (audio) audio.playVictory();
      } else {
        state.unlockedLevel = Math.max(state.unlockedLevel, state.currentLevel + 1);
        TEH.State.setGameStatus(state, TEH.GAME_STATUS.LEVEL_COMPLETE, "Cove measurements complete! Level 2 unlocked.");
        if (audio) audio.playVictory();
      }
    }
  }

  function updateTube(rig, tube, tubeOffsetX, state, dt, audio) {
    const wasBoiling = tube.boiling;
    if (tube.heating) {
      tube.temp = Math.min(140, tube.temp + 26 * dt);
    } else if (tube.cooling) {
      tube.temp = Math.max(20, tube.temp - 34 * dt);
    } else {
      tube.temp = Math.max(20, tube.temp - 9 * dt);
    }

    tube.overheating = tube.temp > TEH.CONFIG.OVERHEAT_TEMP;
    tube.boiling = tube.temp >= TEH.CONFIG.BOIL_MIN && tube.temp <= TEH.CONFIG.BOIL_MAX;
    tube.pressure = 14.7 + Math.max(0, (tube.temp - 20) * 0.42);

    if (!wasBoiling && tube.boiling && audio) {
      audio.playBoil();
    }

    // Spawn boiling bubbles & steam particles
    if ((tube.boiling || tube.overheating) && state.bubbles.length < 90 && Math.random() < dt * 18) {
      state.bubbles.push({
        x: rig.x + tubeOffsetX + 10 + Math.random() * 28,
        y: rig.y + 195,
        vy: -45 - Math.random() * 35,
        radius: 2 + Math.random() * 3,
        life: 1.1
      });
    }
    if (tube.overheating && state.steamParticles.length < 60 && Math.random() < dt * 14) {
      state.steamParticles.push({
        x: rig.x + tubeOffsetX + 24 + (Math.random() - 0.5) * 18,
        y: rig.y + 62,
        vy: -35 - Math.random() * 25,
        vx: (Math.random() - 0.5) * 20,
        radius: 5 + Math.random() * 4,
        life: 0.7
      });
    }
  }

  function updateParticlesAndEddies(state, dt, audio) {
    state.eddies.forEach(function (e) {
      e.y += e.dir * e.speed * dt;
      if (e.y >= e.maxY) { e.y = e.maxY; e.dir = -1; }
      if (e.y <= e.minY) { e.y = e.minY; e.dir = 1; }
    });

    TEH.Collision.updateRouteBlockages(state, audio);

    for (let i = state.bubbles.length - 1; i >= 0; i--) {
      const b = state.bubbles[i];
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0) state.bubbles.splice(i, 1);
    }

    for (let i = state.steamParticles.length - 1; i >= 0; i--) {
      const s = state.steamParticles[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) state.steamParticles.splice(i, 1);
    }

    for (let i = state.floaters.length - 1; i >= 0; i--) {
      const f = state.floaters[i];
      f.y -= 28 * dt;
      f.life -= dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }
  }

  function checkButtons(state, input, list) {
    for (let i = 0; i < list.length; i++) {
      if (TEH.Collision.pointInRect(input.mouse.x, input.mouse.y, list[i])) {
        state.hoveredId = list[i].id;
        if (input.mouse.justPressed) return list[i];
      }
    }
    return null;
  }

  function updatePlaying(state, input, dt, audio) {
    const btns = state.uiButtons;

    if (input.wasKeyJustPressed("KeyP") || input.wasKeyJustPressed("Escape")) {
      TEH.State.setGameStatus(state, TEH.GAME_STATUS.PAUSED, "Paused.");
      return;
    }
    if (input.wasKeyJustPressed("KeyR")) { startLevel(state, state.currentLevel); return; }
    if (input.wasKeyJustPressed("KeyM") && audio) audio.toggleMute();

    const topClick = checkButtons(state, input, [btns.volDown, btns.volUp, btns.mute, btns.pause, btns.restart]);
    if (topClick === btns.volDown && audio) { audio.adjustVolume(-0.1); return; }
    if (topClick === btns.volUp && audio) { audio.adjustVolume(0.1); return; }
    if (topClick === btns.mute && audio) { audio.toggleMute(); return; }
    if (topClick === btns.pause) { TEH.State.setGameStatus(state, TEH.GAME_STATUS.PAUSED, "Paused."); return; }
    if (topClick === btns.restart) { startLevel(state, state.currentLevel); return; }

    // Keyboard shortcuts for active rig & tubes
    const active = state.rigs.find(function (r) { return r.id === state.activeRig; }) || state.rigs[0];
    if (input.wasKeyJustPressed("Digit1") && state.rigs[0]) state.activeRig = state.rigs[0].id;
    if (input.wasKeyJustPressed("Digit2") && state.rigs[1]) state.activeRig = state.rigs[1].id;
    if (active) {
      if (input.wasKeyJustPressed("KeyQ")) toggleHeat(active.tubeA, audio);
      if (input.wasKeyJustPressed("KeyA")) toggleCool(active.tubeA, audio);
      if (input.wasKeyJustPressed("KeyW")) toggleHeat(active.tubeB, audio);
      if (input.wasKeyJustPressed("KeyS")) toggleCool(active.tubeB, audio);
    }
    if (input.wasKeyJustPressed("Tab") || input.wasKeyJustPressed("ArrowRight")) {
      state.activeShaftIndex = (state.activeShaftIndex + 1) % state.shafts.length;
    }
    if (input.wasKeyJustPressed("Space") || input.wasKeyJustPressed("Enter")) {
      performMeasurement(state, audio);
      if (state.gameStatus !== TEH.GAME_STATUS.PLAYING) return;
    }

    // Mouse clicks on rigs, tubes, shafts, and Measure button
    const hit = TEH.Collision.hitTestGameplay(state, input.mouse.x, input.mouse.y);
    if (hit) {
      state.hoveredId = hit.ref.id;
      if (input.mouse.justPressed) {
        if (hit.type === "selectRig") state.activeRig = hit.rig.id;
        else if (hit.type === "heat") { state.activeRig = hit.rig.id; toggleHeat(hit.tube, audio); }
        else if (hit.type === "cool") { state.activeRig = hit.rig.id; toggleCool(hit.tube, audio); }
        else if (hit.type === "selectShaft") state.activeShaftIndex = hit.index;
        else if (hit.type === "measure") performMeasurement(state, audio);
      }
    }

    if (state.gameStatus !== TEH.GAME_STATUS.PLAYING) return;

    // Update all rigs' tubes
    state.rigs.forEach(function (rig) {
      updateTube(rig, rig.tubeA, 32, state, dt, audio);
      updateTube(rig, rig.tubeB, rig.width - 80, state, dt, audio);
    });

    updateParticlesAndEddies(state, dt, audio);
    TEH.Levels.syncDerivedState(state);

    if (state.warningFlash > 0) state.warningFlash = Math.max(0, state.warningFlash - dt * 1.5);

    if (state.tutorialMessages.length > 1) {
      state.tutorialTimer += dt;
      if (state.tutorialTimer >= 5.0) {
        state.tutorialTimer = 0;
        state.tutorialIndex = (state.tutorialIndex + 1) % state.tutorialMessages.length;
        state.statusMessage = state.tutorialMessages[state.tutorialIndex];
      }
    }

    state.countdownTimer = Math.max(0, state.countdownTimer - dt);
    if (state.countdownTimer <= 0) {
      state.failureReason = "Countdown expired before completing all elevation measurements!";
      TEH.State.setGameStatus(state, TEH.GAME_STATUS.GAME_OVER, state.failureReason);
      if (audio) audio.playGameOver();
    }
  }

  function update(state, input, dt, audio) {
    state.elapsedTime += dt;
    state.hoveredId = null;

    if (state.rigs.length === 0) {
      TEH.Levels.loadLevel(state, 1);
      state.gameStatus = TEH.GAME_STATUS.MENU;
    }

    const btns = state.uiButtons;
    switch (state.gameStatus) {
      case TEH.GAME_STATUS.MENU: {
        const c = checkButtons(state, input, [btns.startGame, btns.levelSelect, btns.instructions]);
        if (c === btns.startGame || input.wasKeyJustPressed("Space") || input.wasKeyJustPressed("Enter")) startLevel(state, 1);
        else if (c === btns.levelSelect) TEH.State.setGameStatus(state, TEH.GAME_STATUS.LEVEL_SELECT);
        else if (c === btns.instructions) TEH.State.setGameStatus(state, TEH.GAME_STATUS.INSTRUCTIONS);
        break;
      }
      case TEH.GAME_STATUS.INSTRUCTIONS: {
        const c = checkButtons(state, input, [btns.backMenu]);
        if (c || input.wasKeyJustPressed("Escape") || input.wasKeyJustPressed("Enter")) TEH.State.setGameStatus(state, TEH.GAME_STATUS.MENU);
        break;
      }
      case TEH.GAME_STATUS.LEVEL_SELECT: {
        const c = checkButtons(state, input, [btns.lvl1Btn, btns.lvl2Btn, btns.backMenu]);
        if (c === btns.lvl1Btn) startLevel(state, 1);
        else if (c === btns.lvl2Btn && state.unlockedLevel >= 2) startLevel(state, 2);
        else if (c === btns.backMenu || input.wasKeyJustPressed("Escape")) TEH.State.setGameStatus(state, TEH.GAME_STATUS.MENU);
        break;
      }
      case TEH.GAME_STATUS.PLAYING:
        updatePlaying(state, input, dt, audio);
        break;
      case TEH.GAME_STATUS.PAUSED: {
        const c = checkButtons(state, input, [btns.resume, btns.modalRestart, btns.modalMenu]);
        if (c === btns.resume || input.wasKeyJustPressed("KeyP") || input.wasKeyJustPressed("Escape")) TEH.State.setGameStatus(state, TEH.GAME_STATUS.PLAYING, "Resumed.");
        else if (c === btns.modalRestart || input.wasKeyJustPressed("KeyR")) startLevel(state, state.currentLevel);
        else if (c === btns.modalMenu) TEH.State.setGameStatus(state, TEH.GAME_STATUS.MENU);
        break;
      }
      case TEH.GAME_STATUS.LEVEL_COMPLETE:
      case TEH.GAME_STATUS.GAME_OVER:
      case TEH.GAME_STATUS.VICTORY: {
        const list = state.gameStatus === TEH.GAME_STATUS.LEVEL_COMPLETE ? [btns.nextLevel, btns.modalMenu] : [btns.modalRestart, btns.modalMenu];
        const c = checkButtons(state, input, list);
        if (state.gameStatus === TEH.GAME_STATUS.LEVEL_COMPLETE && (c === btns.nextLevel || input.wasKeyJustPressed("Enter"))) startLevel(state, 2);
        else if (c === btns.modalRestart || input.wasKeyJustPressed("KeyR")) startLevel(state, state.gameStatus === TEH.GAME_STATUS.VICTORY ? 1 : state.currentLevel);
        else if (c === btns.modalMenu || input.wasKeyJustPressed("Escape")) TEH.State.setGameStatus(state, TEH.GAME_STATUS.MENU);
        break;
      }
    }
  }

  TEH.Update = {
    update: update,
    startLevel: startLevel,
    toggleHeat: toggleHeat,
    toggleCool: toggleCool,
    performMeasurement: performMeasurement
  };
})(window);
