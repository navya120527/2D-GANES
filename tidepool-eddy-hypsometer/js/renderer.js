/**
 * Rendering Engine Module — Tidepool-Eddy Hypsometer
 * Coastal sheltered cove, tidepools, two-node brass hypsometer rigs,
 * barometric boiling tubes, vertical shafts, swirling eddies, and HUD.
 */
(function (global) {
  "use strict";

  const TEH = (global.TEH = global.TEH || {});

  const PALETTE = Object.freeze({
    oceanDeep: "#061b2e",
    oceanMid: "#0d3b54",
    turquoise: "#2dd4bf",
    seaGreen: "#2c8c7c",
    sand: "#cbb58d",
    rock: "#3d4c53",
    brass: "#c89b3c",
    silver: "#d8e6f2",
    danger: "#ff5c5c",
    text: "#e6f4f1",
    textMuted: "#8ab3c4",
    panelBg: "rgba(6, 22, 36, 0.88)"
  });

  function createRenderer(logicalWidth, logicalHeight) {
    function drawButton(ctx, btn, hoveredId, fillOverride, disabled) {
      const isHover = !disabled && hoveredId === btn.id;
      ctx.fillStyle = disabled
        ? "rgba(35, 48, 58, 0.7)"
        : fillOverride || (isHover ? "#166275" : "#0e3b4d");
      ctx.fillRect(btn.x, btn.y, btn.width, btn.height);
      ctx.strokeStyle = disabled ? "#4a5a66" : isHover ? PALETTE.turquoise : PALETTE.brass;
      ctx.lineWidth = isHover ? 2.4 : 1.5;
      ctx.strokeRect(btn.x, btn.y, btn.width, btn.height);

      ctx.fillStyle = disabled ? "#8596a3" : "#ffffff";
      ctx.font = "bold " + (btn.height > 40 ? 15 : 11) + "px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(btn.label, btn.x + btn.width / 2, btn.y + btn.height / 2);
    }

    function drawCoastalCove(ctx, state) {
      const grad = ctx.createLinearGradient(0, 0, 0, logicalHeight);
      grad.addColorStop(0, PALETTE.oceanDeep);
      grad.addColorStop(0.55, PALETTE.oceanMid);
      grad.addColorStop(1, "#092b3a");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, logicalWidth, logicalHeight);

      // Moonlit water reflection & animated ocean waves
      ctx.save();
      ctx.strokeStyle = "rgba(216, 230, 242, 0.14)";
      ctx.lineWidth = 2;
      for (let y = 90; y < logicalHeight - 70; y += 52) {
        ctx.beginPath();
        for (let x = 20; x <= logicalWidth - 20; x += 40) {
          const wy = y + Math.sin(state.elapsedTime * 1.6 + x * 0.02 + y) * 5;
          if (x === 20) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Sheltered sandy tidepool floor & coastal rocks
      ctx.fillStyle = "rgba(203, 181, 141, 0.12)";
      ctx.beginPath();
      ctx.ellipse(640, 410, 560, 230, 0, 0, Math.PI * 2);
      ctx.fill();

      // Swaying seaweed clusters
      ctx.strokeStyle = PALETTE.seaGreen;
      ctx.lineWidth = 4;
      [70, 150, 1180, 1220].forEach(function (sx) {
        const sway = Math.sin(state.elapsedTime * 2 + sx) * 10;
        ctx.beginPath();
        ctx.moveTo(sx, 635);
        ctx.quadraticCurveTo(sx + sway, 575, sx + sway * 1.4, 520);
        ctx.stroke();
      });
    }

    function drawRoutesAndEddies(ctx, state) {
      // Water channel measurement routes
      state.rigs.forEach(function (rig) {
        const isActive = rig.id === state.activeRig;
        ctx.save();
        ctx.strokeStyle = rig.routeBlocked
          ? PALETTE.danger
          : isActive
          ? PALETTE.turquoise
          : "rgba(45, 212, 191, 0.35)";
        ctx.lineWidth = isActive ? 6 : 4;
        if (rig.routeBlocked) ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(rig.routeStart.x, rig.routeStart.y);
        ctx.lineTo(rig.routeEnd.x, rig.routeEnd.y);
        ctx.stroke();
        ctx.restore();
      });

      // Swirling Moon-Tide Eddies
      state.eddies.forEach(function (e) {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(state.elapsedTime * 2.4 * e.dir);

        ctx.fillStyle = "rgba(255, 92, 92, 0.16)";
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = PALETTE.turquoise;
        ctx.lineWidth = 2.5;
        for (let arm = 0; arm < 3; arm++) {
          ctx.beginPath();
          ctx.arc(0, 0, e.radius * (0.4 + arm * 0.25), arm * 1.2, arm * 1.2 + Math.PI * 1.2);
          ctx.stroke();
        }
        ctx.restore();

        ctx.fillStyle = PALETTE.danger;
        ctx.font = "bold 10px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("MOON-TIDE EDDY", e.x, e.y - e.radius - 8);
      });
    }

    function drawTube(ctx, rig, tube, offsetX) {
      const tx = rig.x + offsetX;
      const ty = rig.y + 56;
      const tw = 48;
      const th = 148;

      // Heating glow under tube
      if (tube.heating) {
        ctx.fillStyle = "rgba(255, 130, 50, 0.35)";
        ctx.beginPath();
        ctx.arc(tx + tw / 2, ty + th + 6, 26, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glass tube body
      ctx.fillStyle = "rgba(10, 28, 44, 0.7)";
      ctx.fillRect(tx, ty, tw, th);

      // Liquid/temp column
      const pct = Math.min(1, Math.max(0, tube.temp / 140));
      ctx.fillStyle = tube.overheating
        ? PALETTE.danger
        : tube.boiling
        ? PALETTE.turquoise
        : "#3b82f6";
      ctx.fillRect(tx + 3, ty + th * (1 - pct), tw - 6, th * pct);

      // Target boiling band (95..115 C)
      const yMin = ty + th * (1 - TEH.CONFIG.BOIL_MAX / 140);
      const yMax = ty + th * (1 - TEH.CONFIG.BOIL_MIN / 140);
      ctx.fillStyle = "rgba(44, 234, 163, 0.25)";
      ctx.fillRect(tx - 3, yMin, tw + 6, yMax - yMin);
      ctx.strokeStyle = "#2ceaa3";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tx - 3, yMin, tw + 6, yMax - yMin);

      // Tube outline
      ctx.strokeStyle = tube.overheating ? PALETTE.danger : tube.boiling ? "#2ceaa3" : PALETTE.brass;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(tx, ty, tw, th);

      // Readout
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(Math.round(tube.temp) + "\u00B0C", tx + tw / 2, ty + th + 13);
      ctx.fillStyle = tube.overheating ? PALETTE.danger : tube.boiling ? "#2ceaa3" : PALETTE.textMuted;
      ctx.font = "bold 10px 'Segoe UI', sans-serif";
      ctx.fillText(
        tube.overheating ? "OVERHEAT" : tube.boiling ? "BOILING" : tube.label,
        tx + tw / 2,
        ty - 10
      );
    }

    function drawRigs(ctx, state) {
      state.rigs.forEach(function (rig, idx) {
        const isActive = rig.id === state.activeRig;
        ctx.fillStyle = PALETTE.panelBg;
        ctx.fillRect(rig.x, rig.y, rig.width, rig.height);
        ctx.strokeStyle = rig.routeBlocked
          ? PALETTE.danger
          : isActive
          ? PALETTE.turquoise
          : PALETTE.brass;
        ctx.lineWidth = isActive ? 3 : 1.5;
        ctx.strokeRect(rig.x, rig.y, rig.width, rig.height);

        rig.selectBtn.label = "[" + (idx + 1) + "] " + rig.label + (rig.routeBlocked ? " (BLOCKED)" : "");
        drawButton(ctx, rig.selectBtn, state.hoveredId, isActive ? "#135566" : "#0b2c38");

        drawTube(ctx, rig, rig.tubeA, 32);
        drawTube(ctx, rig, rig.tubeB, rig.width - 80);

        // Two-node bridge indicator
        const bothBoil = rig.tubeA.boiling && rig.tubeB.boiling && !rig.routeBlocked;
        ctx.strokeStyle = bothBoil ? "#2ceaa3" : PALETTE.brass;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(rig.x + 80, rig.y + 125);
        ctx.lineTo(rig.x + rig.width - 80, rig.y + 125);
        ctx.stroke();

        drawButton(ctx, rig.tubeA.heatBtn, state.hoveredId, rig.tubeA.heating ? "#b85d19" : "#124252");
        drawButton(ctx, rig.tubeA.coolBtn, state.hoveredId, rig.tubeA.cooling ? "#1d6f8a" : "#0d3140");
        drawButton(ctx, rig.tubeB.heatBtn, state.hoveredId, rig.tubeB.heating ? "#b85d19" : "#124252");
        drawButton(ctx, rig.tubeB.coolBtn, state.hoveredId, rig.tubeB.cooling ? "#1d6f8a" : "#0d3140");
      });
    }

    function drawShafts(ctx, state) {
      state.shafts.forEach(function (sh, idx) {
        const isSelected = idx === state.activeShaftIndex;
        ctx.fillStyle = PALETTE.panelBg;
        ctx.fillRect(sh.x, sh.y, sh.width, sh.height);
        ctx.strokeStyle = isSelected ? PALETTE.turquoise : sh.measured ? "#2ceaa3" : PALETTE.rock;
        ctx.lineWidth = isSelected ? 3 : 1.5;
        ctx.strokeRect(sh.x, sh.y, sh.width, sh.height);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 12px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(sh.label, sh.x + sh.width / 2, sh.y + 20);

        // Vertical shaft ruler
        const rx = sh.x + sh.width / 2;
        ctx.strokeStyle = PALETTE.silver;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rx, sh.y + 48);
        ctx.lineTo(rx, sh.y + 245);
        ctx.stroke();

        for (let y = sh.y + 55; y <= sh.y + 240; y += 22) {
          ctx.beginPath();
          ctx.moveTo(rx - 10, y);
          ctx.lineTo(rx + 10, y);
          ctx.stroke();
        }

        ctx.fillStyle = PALETTE.turquoise;
        ctx.font = "bold 12px 'Segoe UI', sans-serif";
        ctx.fillText("TARGET: +" + sh.stepValue + "m", rx, sh.y + 266);

        drawButton(ctx, sh.selectBtn, state.hoveredId, isSelected ? "#135566" : "#0e3040");
      });
    }

    function drawParticlesAndFloaters(ctx, state) {
      state.bubbles.forEach(function (b) {
        ctx.fillStyle = "rgba(185, 250, 240, " + Math.max(0, b.life) + ")";
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      state.steamParticles.forEach(function (s) {
        ctx.fillStyle = "rgba(235, 245, 255, " + Math.max(0, s.life) + ")";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      state.floaters.forEach(function (f) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
        ctx.fillStyle = f.color;
        ctx.font = "bold 18px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      });
    }

    function drawHud(ctx, state, audio) {
      ctx.fillStyle = PALETTE.panelBg;
      ctx.fillRect(16, 10, logicalWidth - 32, 44);
      ctx.strokeStyle = "rgba(45, 212, 191, 0.35)";
      ctx.strokeRect(16, 10, logicalWidth - 32, 44);

      ctx.fillStyle = PALETTE.turquoise;
      ctx.font = "bold 15px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("LVL " + state.currentLevel + ": " + state.levelName.toUpperCase(), 28, 32);

      ctx.fillStyle = state.countdownTimer <= 18 ? PALETTE.danger : "#ffd166";
      ctx.fillText("TIME: " + state.countdownTimer.toFixed(1) + "s", 340, 32);

      ctx.fillStyle = "#2ceaa3";
      ctx.fillText("SCORE: " + state.score, 465, 32);

      ctx.fillStyle = state.comboCount > 0 ? "#ffd166" : PALETTE.textMuted;
      ctx.fillText("COMBO: x" + state.comboCount, 595, 32);

      ctx.fillStyle = PALETTE.text;
      ctx.fillText(
        "MEASURED: " + state.completedMeasurements + "/" + state.requiredMeasurements,
        710,
        32
      );

      const btns = state.uiButtons;
      btns.mute.label = audio && audio.isMuted() ? "MUTED" : "SOUND";
      drawButton(ctx, btns.volDown, state.hoveredId);
      drawButton(ctx, btns.volUp, state.hoveredId);
      drawButton(ctx, btns.mute, state.hoveredId);
      drawButton(ctx, btns.pause, state.hoveredId);
      drawButton(ctx, btns.restart, state.hoveredId, "#6b2626");

      // Measure Button
      drawButton(ctx, btns.measureBtn, state.hoveredId, "#1a6e5b");

      // Bottom Status Ribbon
      ctx.fillStyle = PALETTE.panelBg;
      ctx.fillRect(16, logicalHeight - 54, logicalWidth - 32, 38);
      ctx.strokeStyle = "rgba(45, 212, 191, 0.3)";
      ctx.strokeRect(16, logicalHeight - 54, logicalWidth - 32, 38);

      ctx.fillStyle = PALETTE.text;
      ctx.font = "13px 'Segoe UI', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        state.statusMessage + "  |  Keys: [1/2] Rig  [Q/A] Tube A  [W/S] Tube B  [Space] Measure",
        28,
        logicalHeight - 35
      );

      if (state.warningFlash > 0) {
        ctx.fillStyle = "rgba(255, 92, 92, " + state.warningFlash * 0.2 + ")";
        ctx.fillRect(0, 0, logicalWidth, logicalHeight);
      }
    }

    function drawMenu(ctx, state) {
      const cx = logicalWidth / 2;
      ctx.fillStyle = PALETTE.turquoise;
      ctx.font = "bold 46px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(TEH.CONFIG.GAME_TITLE, cx, 180);

      ctx.fillStyle = PALETTE.sand;
      ctx.font = "italic 20px 'Segoe UI', sans-serif";
      ctx.fillText(TEH.CONFIG.SUBTITLE, cx, 232);

      ctx.fillStyle = "#ffd166";
      ctx.font = "bold 15px 'Segoe UI', sans-serif";
      ctx.fillText("SESSION BEST SCORE: " + state.bestScore, cx, 285);

      const btns = state.uiButtons;
      drawButton(ctx, btns.startGame, state.hoveredId, "#136154");
      drawButton(ctx, btns.levelSelect, state.hoveredId);
      drawButton(ctx, btns.instructions, state.hoveredId);
    }

    function drawInstructions(ctx, state) {
      const cx = logicalWidth / 2;
      ctx.fillStyle = PALETTE.panelBg;
      ctx.fillRect(220, 95, 840, 465);
      ctx.strokeStyle = PALETTE.turquoise;
      ctx.lineWidth = 2;
      ctx.strokeRect(220, 95, 840, 465);

      ctx.fillStyle = PALETTE.turquoise;
      ctx.font = "bold 30px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("HYPSOMETER FIELD MANUAL", cx, 145);

      const lines = [
        "Click HEAT A / HEAT B (or press Q / W) to boil both barometric tubes.",
        "Keep both tubes in the green boiling band (95\u00B0C \u2013 115\u00B0C). Avoid >120\u00B0C!",
        "Click MEASURE ELEVATION (or press SPACE) when both tubes are boiling.",
        "Clean passes build combos (+5s, +8s, +12s, +15s) to extend the timer!",
        "In Level 2, Moon-Tide Eddies block routes — switch rigs or wait for clearance.",
        "Keys: [1/2] Select Rig  |  [Q/A] Tube A  |  [W/S] Tube B  |  [P] Pause  |  [R] Restart"
      ];
      ctx.fillStyle = PALETTE.text;
      ctx.font = "16px 'Segoe UI', sans-serif";
      lines.forEach(function (l, i) { ctx.fillText(l, cx, 215 + i * 44); });

      drawButton(ctx, state.uiButtons.backMenu, state.hoveredId);
    }

    function drawLevelSelect(ctx, state) {
      const cx = logicalWidth / 2;
      ctx.fillStyle = PALETTE.turquoise;
      ctx.font = "bold 34px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("SELECT TIDEPOOL SECTOR", cx, 195);

      const btns = state.uiButtons;
      drawButton(ctx, btns.lvl1Btn, state.hoveredId, "#136154", false);
      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = "14px 'Segoe UI', sans-serif";
      ctx.fillText("First Tidepool Measurement", btns.lvl1Btn.x + 130, btns.lvl1Btn.y + 110);

      const locked = state.unlockedLevel < 2;
      drawButton(ctx, btns.lvl2Btn, state.hoveredId, "#8a4224", locked);
      ctx.fillStyle = locked ? "#758592" : PALETTE.textMuted;
      ctx.fillText(
        locked ? "Locked (Beat Level 1)" : "Moon-Tide Emergency",
        btns.lvl2Btn.x + 130,
        btns.lvl2Btn.y + 110
      );

      drawButton(ctx, btns.backMenu, state.hoveredId);
    }

    function drawModal(ctx, title, subtitle, buttons, hoveredId, accent) {
      ctx.fillStyle = "rgba(3, 11, 20, 0.72)";
      ctx.fillRect(0, 0, logicalWidth, logicalHeight);
      ctx.fillStyle = PALETTE.panelBg;
      ctx.fillRect(360, 175, 560, 360);
      ctx.strokeStyle = accent || PALETTE.turquoise;
      ctx.lineWidth = 3;
      ctx.strokeRect(360, 175, 560, 360);

      ctx.fillStyle = accent || PALETTE.turquoise;
      ctx.font = "bold 32px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(title, logicalWidth / 2, 235);

      ctx.fillStyle = PALETTE.text;
      ctx.font = "16px 'Segoe UI', sans-serif";
      ctx.fillText(subtitle, logicalWidth / 2, 285);

      buttons.forEach(function (b) { drawButton(ctx, b, hoveredId); });
    }

    return {
      render: function (ctx, state, audio) {
        drawCoastalCove(ctx, state);
        if (state.gameStatus === TEH.GAME_STATUS.MENU) { drawMenu(ctx, state); return; }
        if (state.gameStatus === TEH.GAME_STATUS.INSTRUCTIONS) { drawInstructions(ctx, state); return; }
        if (state.gameStatus === TEH.GAME_STATUS.LEVEL_SELECT) { drawLevelSelect(ctx, state); return; }

        drawRoutesAndEddies(ctx, state);
        drawRigs(ctx, state);
        drawShafts(ctx, state);
        drawParticlesAndFloaters(ctx, state);
        drawHud(ctx, state, audio);

        const btns = state.uiButtons;
        if (state.gameStatus === TEH.GAME_STATUS.PAUSED) {
          drawModal(ctx, "EMERGENCY PAUSED", "Time Left: " + state.countdownTimer.toFixed(1) + "s  |  Score: " + state.score, [btns.resume, btns.modalRestart, btns.modalMenu], state.hoveredId, PALETTE.turquoise);
        } else if (state.gameStatus === TEH.GAME_STATUS.LEVEL_COMPLETE) {
          drawModal(ctx, "TIDEPOOL MEASURED!", "Score: " + state.score + "  |  Clean Passes: " + state.cleanPasses, [btns.nextLevel, btns.modalMenu], state.hoveredId, "#2ceaa3");
        } else if (state.gameStatus === TEH.GAME_STATUS.GAME_OVER) {
          drawModal(ctx, "TIME EXPIRED", state.failureReason || "Measurements incomplete.", [btns.modalRestart, btns.modalMenu], state.hoveredId, PALETTE.danger);
        } else if (state.gameStatus === TEH.GAME_STATUS.VICTORY) {
          drawModal(ctx, "COVE SURVEY COMPLETE!", "Final Score: " + state.score + "  |  Best: " + state.bestScore, [btns.modalRestart, btns.modalMenu], state.hoveredId, "#ffd166");
        }
      }
    };
  }

  TEH.Renderer = { createRenderer: createRenderer };
})(window);
