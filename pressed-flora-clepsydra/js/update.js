/**
 * Game Update Module — Pressed-Flora Clepsydra
 * Drives Clepsydra water transfers, vessel alignment, gate opening,
 * Sound-Sensitive Sentry AI, Spore-Drift contamination, and game states.
 */
(function (global) {
  "use strict";

  const PFC = (global.PFC = global.PFC || {});

  function startLevel(state, levelNum) {
    PFC.Levels.loadLevel(state, levelNum);
    PFC.State.setGameStatus(state, PFC.GAME_STATUS.PLAYING);
  }

  function addNoise(state, amount, audio) {
    state.noiseLevel = PFC.Collision.clamp(state.noiseLevel + amount, 0, 100);
    if (amount >= 28 && audio) audio.playWarning();
  }

  function adjustVessel(state, vessel, delta, audio) {
    const next = vessel.level + delta;
    if (next > vessel.max || next < vessel.min) {
      // Vessel overflow / dry clatter produces high noise!
      addNoise(state, 42, audio);
      state.statusMessage = vessel.id + " overflowed! Loud mechanical clatter!";
      state.warningFlash = 0.8;
      return;
    }
    vessel.level = next;
    vessel.aligned = vessel.level === vessel.target;
    state.clepsydraPressure = PFC.Collision.clamp(state.clepsydraPressure + Math.abs(delta) * 0.5, 10, 100);
    addNoise(state, 12, audio);
    if (audio) {
      audio.playDrip();
      audio.playGlassTap();
    }
    PFC.Levels.syncDerivedState(state);
    state.statusMessage = vessel.aligned
      ? vessel.id + " aligned at " + vessel.level + "!"
      : vessel.id + " adjusted to " + vessel.level + " (Target: " + vessel.target + ").";
  }

  function activateClepsydra(state, clep, audio) {
    clep.pulse = 1.0;
    const toVessel = state.vessels.find(function (v) { return v.id === clep.toId; });
    if (!toVessel) return;

    if (clep.fromId) {
      const fromVessel = state.vessels.find(function (v) { return v.id === clep.fromId; });
      if (!fromVessel || fromVessel.level < clep.step || toVessel.level + clep.step > toVessel.max) {
        addNoise(state, 38, audio);
        state.statusMessage = "Transfer blocked — pressure surge caused noise!";
        return;
      }
      fromVessel.level -= clep.step;
      fromVessel.aligned = fromVessel.level === fromVessel.target;
    } else if (toVessel.level + clep.step > toVessel.max) {
      addNoise(state, 38, audio);
      state.statusMessage = toVessel.id + " overflowed!";
      return;
    }

    toVessel.level += clep.step;
    toVessel.aligned = toVessel.level === toVessel.target;
    state.clepsydraPressure = PFC.Collision.clamp(state.clepsydraPressure + 10, 10, 100);
    addNoise(state, 18, audio);
    if (audio) {
      audio.playValve();
      audio.playDrip();
    }
    PFC.Levels.syncDerivedState(state);
    state.statusMessage = clep.label + " complete.";
  }

  function canOpenGate(state, gate) {
    return gate.requiredVessels.every(function (vId) {
      const v = state.vessels.find(function (x) { return x.id === vId; });
      return v && v.aligned;
    });
  }

  function tryOpenGate(state, gate, audio) {
    if (gate.isOpen) return;
    if (!canOpenGate(state, gate)) {
      addNoise(state, 28, audio);
      state.statusMessage = gate.id + " locked! Align " + gate.requiredVessels.join(" & ") + " first.";
      return;
    }
    gate.isOpen = true;
    state.currentCheckpoint += 1;
    state.playerProgress = Math.round((state.currentCheckpoint / (state.gates.length + 1)) * 100);
    addNoise(state, 24, audio);
    if (audio) audio.playGateOpen();
    PFC.Levels.syncDerivedState(state);
    state.statusMessage = gate.label + " (" + gate.id + ") opened! Proceed carefully.";
  }

  function updatePlayer(state, input, dt, audio) {
    const p = state.player;
    const clamp = PFC.Collision.clamp;
    let mx = 0, my = 0;
    if (input.isKeyDown("KeyA") || input.isKeyDown("ArrowLeft")) mx -= 1;
    if (input.isKeyDown("KeyD") || input.isKeyDown("ArrowRight")) mx += 1;
    if (input.isKeyDown("KeyW") || input.isKeyDown("ArrowUp")) my -= 1;
    if (input.isKeyDown("KeyS") || input.isKeyDown("ArrowDown")) my += 1;

    p.moving = mx !== 0 || my !== 0;
    if (p.moving) {
      const len = Math.hypot(mx, my);
      const nextX = clamp(p.x + (mx / len) * p.speed * dt, 72, 1225);
      const nextY = clamp(p.y + (my / len) * p.speed * dt, 338, 565);

      // Block against closed gates
      let blockedX = false;
      for (let i = 0; i < state.gates.length; i++) {
        const g = state.gates[i];
        if (!g.isOpen && PFC.Collision.circleIntersectsRect(nextX, p.y, p.radius, g)) {
          blockedX = true;
          break;
        }
      }
      if (!blockedX) p.x = nextX;

      let blockedY = false;
      for (let i = 0; i < state.gates.length; i++) {
        const g = state.gates[i];
        if (!g.isOpen && PFC.Collision.circleIntersectsRect(p.x, nextY, p.radius, g)) {
          blockedY = true;
          break;
        }
      }
      if (!blockedY) p.y = nextY;

      p.stepTimer += dt;
      if (p.stepTimer >= 0.34) {
        p.stepTimer = 0;
        addNoise(state, 4, audio);
        if (audio) audio.playFootstep();
      }
    }

    // Check Safe Zone overlap
    p.inSafeZone = state.safeZones.some(function (sz) {
      return PFC.Collision.circlesOverlap(p.x, p.y, p.radius, sz.x, sz.y, sz.radius);
    });
  }

  function updateSentries(state, dt, audio) {
    const p = state.player;
    let maxAwareness = 0;

    for (let i = 0; i < state.sentries.length; i++) {
      const s = state.sentries[i];
      const dist = Math.hypot(p.x - s.x, p.y - s.y);
      const hearsNoise = state.noiseLevel >= 22 && dist <= s.detectionRadius * (1 + state.noiseLevel / 100);
      const seesPlayer = dist <= 78 && !p.inSafeZone;

      if (seesPlayer || (hearsNoise && state.noiseLevel >= 65)) {
        s.awareness = Math.min(100, s.awareness + 55 * dt);
      } else if (hearsNoise) {
        s.awareness = Math.min(100, s.awareness + 28 * dt);
      } else {
        s.awareness = Math.max(0, s.awareness - 16 * dt);
      }

      if (s.awareness >= 85) s.aiState = PFC.SENTRY_STATE.CHASING;
      else if (s.awareness >= 60) s.aiState = PFC.SENTRY_STATE.ALERT;
      else if (s.awareness >= 35) s.aiState = PFC.SENTRY_STATE.SUSPICIOUS;
      else if (s.awareness >= 15) s.aiState = PFC.SENTRY_STATE.LISTENING;
      else s.aiState = PFC.SENTRY_STATE.PATROLLING;

      if (s.aiState === PFC.SENTRY_STATE.CHASING) {
        const dx = p.x - s.x, dy = p.y - s.y;
        const len = Math.hypot(dx, dy) || 1;
        s.x += (dx / len) * (s.speed * 1.45) * dt;
        s.y += (dy / len) * (s.speed * 1.2) * dt;
      } else if (s.aiState === PFC.SENTRY_STATE.PATROLLING || s.aiState === PFC.SENTRY_STATE.SUSPICIOUS) {
        // Return toward walkway y=385 and patrol
        s.y += (385 - s.y) * Math.min(1, dt * 3);
        const spd = s.aiState === PFC.SENTRY_STATE.SUSPICIOUS ? s.speed * 0.65 : s.speed;
        s.x += s.dir * spd * dt;
        if (s.x >= s.maxX) { s.x = s.maxX; s.dir = -1; }
        if (s.x <= s.minX) { s.x = s.minX; s.dir = 1; }
      }

      s.breathTimer += dt;
      if (s.breathTimer >= 4.2) {
        s.breathTimer = 0;
        if (audio && dist < 240) audio.playSentryBreath();
      }

      if (s.awareness > maxAwareness) maxAwareness = s.awareness;

      // Caught check
      if (!p.inSafeZone && PFC.Collision.circlesOverlap(p.x, p.y, p.radius, s.x, s.y, s.radius)) {
        state.failureReason = "A patrolling sentry caught you in the conservatory!";
        PFC.State.setGameStatus(state, PFC.GAME_STATUS.GAME_OVER, state.failureReason);
        if (audio) audio.playFailure();
        return;
      }
    }

    state.sentryAwareness = Math.round(maxAwareness);
  }

  function updateSpores(state, dt, audio) {
    const w = PFC.CONFIG.LOGICAL_WIDTH;
    const h = PFC.CONFIG.LOGICAL_HEIGHT;

    state.spores.forEach(function (sp) {
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.x > w - 30) sp.x = 40;
      if (sp.y < 70) sp.y = h - 70;
      if (sp.y > h - 60) sp.y = 75;
    });

    let exposed = false;
    state.sporeClouds.forEach(function (sc) {
      sc.x = sc.baseX + Math.sin(state.elapsedTime * sc.freq) * sc.ampX;
      sc.y = sc.baseY + Math.cos(state.elapsedTime * sc.freq * 0.8) * sc.ampY;
      if (PFC.Collision.circlesOverlap(state.player.x, state.player.y, state.player.radius, sc.x, sc.y, sc.radius)) {
        exposed = true;
      }
    });

    if (state.player.inSafeZone) {
      state.sporeContamination = Math.max(0, state.sporeContamination - 14 * dt);
    } else if (exposed) {
      state.sporeContamination = Math.min(100, state.sporeContamination + 16 * dt);
      state.warningFlash = Math.max(state.warningFlash, 0.5);
    } else {
      state.sporeContamination = Math.min(100, state.sporeContamination + 1.2 * dt);
    }

    if (state.sporeContamination >= 100) {
      state.failureReason = "Spore contamination reached critical levels!";
      PFC.State.setGameStatus(state, PFC.GAME_STATUS.GAME_OVER, state.failureReason);
      if (audio) audio.playFailure();
    }
  }

  function checkButtons(state, input, list) {
    for (let i = 0; i < list.length; i++) {
      if (PFC.Collision.pointInRect(input.mouse.x, input.mouse.y, list[i])) {
        state.hoveredId = list[i].id;
        if (input.mouse.justPressed) return list[i];
      }
    }
    return null;
  }

  function updatePlaying(state, input, dt, audio) {
    const btns = state.uiButtons;
    if (input.wasKeyJustPressed("KeyP") || input.wasKeyJustPressed("Escape")) {
      PFC.State.setGameStatus(state, PFC.GAME_STATUS.PAUSED, "Conservatory paused.");
      return;
    }
    if (input.wasKeyJustPressed("KeyR")) { startLevel(state, state.currentLevel); return; }
    if (input.wasKeyJustPressed("KeyM") && audio) { audio.toggleMute(); }

    const topClick = checkButtons(state, input, [btns.volDown, btns.volUp, btns.mute, btns.pause, btns.restart]);
    if (topClick === btns.volDown && audio) { audio.adjustVolume(-0.1); return; }
    if (topClick === btns.volUp && audio) { audio.adjustVolume(0.1); return; }
    if (topClick === btns.mute && audio) { audio.toggleMute(); return; }
    if (topClick === btns.pause) { PFC.State.setGameStatus(state, PFC.GAME_STATUS.PAUSED, "Conservatory paused."); return; }
    if (topClick === btns.restart) { startLevel(state, state.currentLevel); return; }

    // Clickable clepsydra, vessel, and gate controls
    const hit = PFC.Collision.hitTestControls(state, input.mouse.x, input.mouse.y);
    if (hit) {
      state.hoveredId = hit.ref.id;
      if (input.mouse.justPressed) {
        if (hit.type === "vesselPlus") adjustVessel(state, hit.vessel, 10, audio);
        else if (hit.type === "vesselMinus") adjustVessel(state, hit.vessel, -10, audio);
        else if (hit.type === "clepsydra") activateClepsydra(state, hit.clepsydra, audio);
        else if (hit.type === "gateLever") tryOpenGate(state, hit.gate, audio);
      }
    }

    // Keyboard E / Space to interact with nearest gate or clepsydra
    if (input.wasKeyJustPressed("KeyE") || input.wasKeyJustPressed("Space")) {
      const closedGate = state.gates.find(function (g) { return !g.isOpen && canOpenGate(state, g); });
      if (closedGate) tryOpenGate(state, closedGate, audio);
      else if (state.clepsydras[0]) activateClepsydra(state, state.clepsydras[0], audio);
    }

    // Smooth liquid & gate animations
    state.vessels.forEach(function (v) { v.visualLevel += (v.level - v.visualLevel) * Math.min(1, dt * 8); });
    state.clepsydras.forEach(function (c) { if (c.pulse > 0) c.pulse = Math.max(0, c.pulse - dt * 2.5); });
    state.gates.forEach(function (g) { if (g.isOpen && g.openAnim < 1) g.openAnim = Math.min(1, g.openAnim + dt * 2.5); });

    // Noise & pressure decay
    state.noiseLevel = Math.max(0, state.noiseLevel - 15 * dt);
    state.clepsydraPressure = Math.max(15, state.clepsydraPressure - 6 * dt);
    if (state.warningFlash > 0) state.warningFlash = Math.max(0, state.warningFlash - dt * 1.5);

    // Timer & tutorial rotation
    state.remainingTime = Math.max(0, state.remainingTime - dt);
    if (state.tutorialMessages.length > 1) {
      state.tutorialTimer += dt;
      if (state.tutorialTimer >= 5.5) {
        state.tutorialTimer = 0;
        state.tutorialIndex = (state.tutorialIndex + 1) % state.tutorialMessages.length;
        state.statusMessage = state.tutorialMessages[state.tutorialIndex];
      }
    }

    updatePlayer(state, input, dt, audio);
    updateSentries(state, dt, audio);
    if (state.gameStatus !== PFC.GAME_STATUS.PLAYING) return;
    updateSpores(state, dt, audio);
    if (state.gameStatus !== PFC.GAME_STATUS.PLAYING) return;

    // Exit condition: all gates open & player reaches exitZone
    const allGatesOpen = state.gates.every(function (g) { return g.isOpen; });
    if (allGatesOpen && PFC.Collision.circleIntersectsRect(state.player.x, state.player.y, state.player.radius, state.exitZone)) {
      state.playerProgress = 100;
      if (state.currentLevel >= PFC.CONFIG.MAX_LEVELS) {
        PFC.State.setGameStatus(state, PFC.GAME_STATUS.VICTORY, "You escaped the conservatory undetected!");
      } else {
        PFC.State.setGameStatus(state, PFC.GAME_STATUS.LEVEL_COMPLETE, "Conservatory chamber cleared!");
      }
      if (audio) audio.playVictory();
      return;
    }

    if (state.remainingTime <= 0) {
      state.failureReason = "Time expired before escaping the conservatory!";
      PFC.State.setGameStatus(state, PFC.GAME_STATUS.GAME_OVER, state.failureReason);
      if (audio) audio.playFailure();
    }
  }

  function update(state, input, dt, audio) {
    state.elapsedTime += dt;
    state.hoveredId = null;

    if (state.spores.length === 0) {
      PFC.Levels.loadLevel(state, 1);
      state.gameStatus = PFC.GAME_STATUS.MENU;
    }

    const btns = state.uiButtons;
    switch (state.gameStatus) {
      case PFC.GAME_STATUS.MENU: {
        const c = checkButtons(state, input, [btns.start, btns.instructions]);
        if (c === btns.start || input.wasKeyJustPressed("Space") || input.wasKeyJustPressed("Enter")) startLevel(state, 1);
        else if (c === btns.instructions) PFC.State.setGameStatus(state, PFC.GAME_STATUS.INSTRUCTIONS);
        break;
      }
      case PFC.GAME_STATUS.INSTRUCTIONS: {
        const c = checkButtons(state, input, [btns.backMenu]);
        if (c || input.wasKeyJustPressed("Escape") || input.wasKeyJustPressed("Enter")) PFC.State.setGameStatus(state, PFC.GAME_STATUS.MENU);
        break;
      }
      case PFC.GAME_STATUS.PLAYING:
        updatePlaying(state, input, dt, audio);
        break;
      case PFC.GAME_STATUS.PAUSED: {
        const c = checkButtons(state, input, [btns.resume, btns.modalRestart, btns.modalMenu]);
        if (c === btns.resume || input.wasKeyJustPressed("KeyP") || input.wasKeyJustPressed("Escape")) PFC.State.setGameStatus(state, PFC.GAME_STATUS.PLAYING, "Resumed.");
        else if (c === btns.modalRestart || input.wasKeyJustPressed("KeyR")) startLevel(state, state.currentLevel);
        else if (c === btns.modalMenu) PFC.State.setGameStatus(state, PFC.GAME_STATUS.MENU);
        break;
      }
      case PFC.GAME_STATUS.LEVEL_COMPLETE:
      case PFC.GAME_STATUS.GAME_OVER:
      case PFC.GAME_STATUS.VICTORY: {
        const list = state.gameStatus === PFC.GAME_STATUS.LEVEL_COMPLETE ? [btns.nextLevel, btns.modalMenu] : [btns.modalRestart, btns.modalMenu];
        const c = checkButtons(state, input, list);
        if (state.gameStatus === PFC.GAME_STATUS.LEVEL_COMPLETE && (c === btns.nextLevel || input.wasKeyJustPressed("Enter"))) startLevel(state, 2);
        else if (c === btns.modalRestart || input.wasKeyJustPressed("KeyR")) startLevel(state, state.gameStatus === PFC.GAME_STATUS.VICTORY ? 1 : state.currentLevel);
        else if (c === btns.modalMenu || input.wasKeyJustPressed("Escape")) PFC.State.setGameStatus(state, PFC.GAME_STATUS.MENU);
        break;
      }
    }
  }

  PFC.Update = { update: update, startLevel: startLevel, adjustVessel: adjustVessel, activateClepsydra: activateClepsydra, tryOpenGate: tryOpenGate };
})(window);
