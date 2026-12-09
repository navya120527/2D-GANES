/**
 * Steam Routing, Thermodynamics & Cycle Simulation Module — Parchment-Seal Autoclave
 */
(function (global) {
  "use strict";

  const PSA = (global.PSA = global.PSA || {});

  function resolveNode(state, id) {
    if (!id) return null;
    for (let i = 0; i < state.mirrors.length; i++) {
      if (state.mirrors[i].id === id) return { type: "mirror", x: state.mirrors[i].x, y: state.mirrors[i].y, ref: state.mirrors[i] };
    }
    for (let i = 0; i < state.trays.length; i++) {
      const t = state.trays[i];
      if (t.id === id) return { type: "tray", x: t.x + t.width / 2, y: t.y + t.height / 2, ref: t };
    }
    for (let i = 0; i < state.inkZones.length; i++) {
      if (state.inkZones[i].id === id) return { type: "inkZone", x: state.inkZones[i].x, y: state.inkZones[i].y, ref: state.inkZones[i] };
    }
    for (let i = 0; i < state.vents.length; i++) {
      if (state.vents[i].id === id) return { type: "vent", x: state.vents[i].x, y: state.vents[i].y, ref: state.vents[i] };
    }
    return null;
  }

  function recalculateSteamRoutes(state) {
    state.activeRoutes = [];
    state.trays.forEach(function (t) { t.receivingSteam = false; });

    state.valves.forEach(function (valve) {
      if (valve.state !== PSA.VALVE_STATE.OPEN) return;

      const points = [{ x: state.boiler.x, y: state.boiler.y }, { x: valve.x, y: valve.y }];
      let currentId = valve.targetId;
      const visited = new Set([valve.id]);
      let finalType = "deadEnd";
      let finalId = null;

      while (currentId && !visited.has(currentId)) {
        visited.add(currentId);
        const node = resolveNode(state, currentId);
        if (!node) break;
        points.push({ x: node.x, y: node.y });

        if (node.type === "mirror") {
          const nextId = node.ref.routes[node.ref.angle];
          if (!nextId) {
            const rad = (node.ref.angle * Math.PI) / 180;
            points.push({ x: node.x + Math.cos(rad) * 65, y: node.y + Math.sin(rad) * 65 });
            finalType = "deadEnd";
            break;
          }
          currentId = nextId;
        } else {
          finalType = node.type;
          finalId = currentId;
          if (node.type === "tray") node.ref.receivingSteam = true;
          break;
        }
      }

      state.activeRoutes.push({ valveId: valve.id, isRelief: valve.isRelief, points: points, targetType: finalType, targetId: finalId });
    });
  }

  function advanceCycle(state, audio) {
    const clamp = PSA.Collision.clamp;
    state.cycleCount += 1;
    state.remainingCycles = Math.max(0, state.remainingCycles - 1);

    recalculateSteamRoutes(state);

    let feedSteam = 0, reliefVent = 0, openFeedCount = 0, openReliefCount = 0;
    state.valves.forEach(function (v) {
      if (v.state === PSA.VALVE_STATE.OPEN) {
        if (v.isRelief) { reliefVent += v.steamOutput; openReliefCount += 1; }
        else { feedSteam += v.steamOutput; openFeedCount += 1; }
      }
    });

    state.steamFlow = Math.max(0, feedSteam - reliefVent * 0.5);
    state.pressure = Math.round(clamp(state.pressure + feedSteam - state.pressureDecay - reliefVent, 0, state.criticalPressure + 10) * 10) / 10;
    state.temperature = Math.round(clamp(state.temperature + openFeedCount * 18 - state.coolingRate - openReliefCount * 8, 20, 180) * 10) / 10;

    let inkDamagedThisCycle = false;
    state.activeRoutes.forEach(function (route) {
      if (route.targetType === "inkZone") {
        state.inkIntegrity = Math.max(0, state.inkIntegrity - 25);
        inkDamagedThisCycle = true;
        for (let i = 0; i < state.inkZones.length; i++) {
          if (state.inkZones[i].id === route.targetId) state.inkZones[i].hitFlash = 1.0;
        }
      }
    });

    if (inkDamagedThisCycle) {
      state.warningText = "STEAM SCORCHING MARGINALIA INK!";
      state.warningFlash = 1.0;
      if (audio) audio.playWarning();
    }

    let newlySterilized = false;
    state.trays.forEach(function (tray) {
      if (tray.status === "STERILIZED") return;
      if (tray.receivingSteam && state.pressure >= tray.minPressure && state.pressure <= tray.maxPressure && state.temperature >= tray.minTemp) {
        tray.cyclesDone += 1;
        tray.progress = clamp((tray.cyclesDone / tray.requiredCycles) * 100, 0, 100);
        if (tray.cyclesDone >= tray.requiredCycles) {
          tray.status = "STERILIZED";
          tray.sealAnim = 1.0;
          newlySterilized = true;
        }
      }
    });

    if (newlySterilized && audio) audio.playTraySealed();

    if (state.pressure >= state.criticalPressure * 0.85) {
      state.warningText = "CRITICAL OVERPRESSURE!";
      state.warningFlash = 1.0;
      if (audio && !inkDamagedThisCycle) audio.playWarning();
    } else if (state.pressure > state.safeBand.max) {
      state.warningText = "OVERPRESSURE WARNING";
      state.warningFlash = 0.7;
    } else if (state.pressure < state.safeBand.min && openFeedCount > 0) {
      state.warningText = "LOW PRESSURE \u2014 BELOW SAFE BAND";
    } else if (!inkDamagedThisCycle) {
      state.warningText = "";
    }

    PSA.Levels.syncDerivedArrays(state);

    const allSterilized = state.trays.every(function (t) { return t.status === "STERILIZED"; });

    if (state.pressure >= state.criticalPressure) {
      state.failureReason = "Critical pressure overload ruptured the autoclave!";
      PSA.State.setGameStatus(state, PSA.GAME_STATUS.GAME_OVER, state.failureReason);
      if (audio) audio.playFailure();
      return;
    }

    if (state.inkIntegrity <= 0) {
      state.failureReason = "Marginalia ink was completely destroyed by stray steam!";
      PSA.State.setGameStatus(state, PSA.GAME_STATUS.GAME_OVER, state.failureReason);
      if (audio) audio.playFailure();
      return;
    }

    if (allSterilized) {
      if (state.currentLevel >= PSA.CONFIG.MAX_LEVELS) {
        PSA.State.setGameStatus(state, PSA.GAME_STATUS.VICTORY, "All 5 Royal Seals sterilized with manuscript intact!");
      } else {
        PSA.State.setGameStatus(state, PSA.GAME_STATUS.LEVEL_COMPLETE, "Level " + state.currentLevel + " complete! All trays sterilized.");
      }
      if (audio) audio.playLevelComplete();
      return;
    }

    if (state.remainingCycles <= 0) {
      state.failureReason = "Action cycles exhausted before all trays were sterilized.";
      PSA.State.setGameStatus(state, PSA.GAME_STATUS.GAME_OVER, state.failureReason);
      if (audio) audio.playFailure();
    }
  }

  function updateParticles(state, dt) {
    if (state.activeRoutes.length > 0 && state.particles.length < 140) {
      state.activeRoutes.forEach(function (route) {
        if (route.points.length < 2) return;
        if (Math.random() < dt * 14) {
          state.particles.push({
            route: route, segIndex: 0, t: 0,
            x: route.points[0].x, y: route.points[0].y,
            radius: 5 + Math.random() * 4,
            speed: route.isRelief ? 260 : 210 + state.steamFlow * 2,
            alpha: 0.75, isRelief: route.isRelief
          });
        }
      });
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      const pts = p.route.points;
      if (p.segIndex >= pts.length - 1) { state.particles.splice(i, 1); continue; }
      const a = pts[p.segIndex];
      const b = pts[p.segIndex + 1];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      p.t += (p.speed * dt) / segLen;
      if (p.t >= 1) {
        p.segIndex += 1;
        p.t = 0;
        if (p.segIndex >= pts.length - 1) { state.particles.splice(i, 1); continue; }
      }
      const curA = pts[p.segIndex];
      const curB = pts[p.segIndex + 1];
      p.x = curA.x + (curB.x - curA.x) * p.t;
      p.y = curA.y + (curB.y - curA.y) * p.t;
      const hit = PSA.Collision.checkSteamParticleCollisions(p, state);
      if (hit && hit.type === "inkZone") p.alpha = 0.9;
    }
  }

  PSA.Simulation = {
    resolveNode: resolveNode,
    recalculateSteamRoutes: recalculateSteamRoutes,
    advanceCycle: advanceCycle,
    updateParticles: updateParticles
  };
})(window);
