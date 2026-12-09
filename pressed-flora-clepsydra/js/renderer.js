/**
 * Rendering Engine Module — Pressed-Flora Clepsydra
 * Dark botanical glass conservatory with moonlight, vines, glass vessels,
 * pressed-flora clepsydras, sentries, drifting spores, and horror HUD.
 */
(function (global) {
  "use strict";

  const PFC = (global.PFC = global.PFC || {});

  const PALETTE = Object.freeze({
    bgDark: "#060d0a",
    forest: "#0f231b",
    forestMid: "#19382b",
    gold: "#b89b5e",
    paleGreen: "#8fd4a8",
    moonlight: "#8eb8d9",
    rust: "#6e3d28",
    danger: "#d94343",
    spore: "#b2e874",
    text: "#d9eadf",
    textMuted: "#7fa18d",
    panelBg: "rgba(7, 15, 12, 0.88)"
  });

  function createRenderer(logicalWidth, logicalHeight) {
    function drawButton(ctx, btn, hoveredId, fillOverride) {
      const isHover = hoveredId === btn.id;
      ctx.fillStyle = fillOverride || (isHover ? "#295442" : "#152b22");
      ctx.fillRect(btn.x, btn.y, btn.width, btn.height);
      ctx.strokeStyle = isHover ? PALETTE.paleGreen : PALETTE.gold;
      ctx.lineWidth = isHover ? 2.2 : 1.5;
      ctx.strokeRect(btn.x, btn.y, btn.width, btn.height);
      ctx.fillStyle = PALETTE.text;
      ctx.font = "bold " + (btn.height > 40 ? 15 : 12) + "px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(btn.label, btn.x + btn.width / 2, btn.y + btn.height / 2);
    }

    function drawConservatoryEnvironment(ctx, state) {
      const grad = ctx.createLinearGradient(0, 0, 0, logicalHeight);
      grad.addColorStop(0, "#050b09");
      grad.addColorStop(0.5, PALETTE.forest);
      grad.addColorStop(1, "#040806");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, logicalWidth, logicalHeight);

      // Arched glass greenhouse windows & moonlight beams
      for (let x = 80; x < logicalWidth - 80; x += 180) {
        ctx.strokeStyle = "rgba(142, 184, 217, 0.14)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, 72, 130, 190);
        // Moonlight shaft on every second window (broken glass)
        if ((x / 180) % 2 === 0) {
          const beam = ctx.createLinearGradient(x, 72, x + 70, 420);
          beam.addColorStop(0, "rgba(142, 184, 217, 0.12)");
          beam.addColorStop(1, "rgba(142, 184, 217, 0)");
          ctx.fillStyle = beam;
          ctx.beginPath();
          ctx.moveTo(x + 20, 72);
          ctx.lineTo(x + 110, 72);
          ctx.lineTo(x + 165, 440);
          ctx.lineTo(x - 10, 440);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Hanging vines from conservatory roof
      ctx.strokeStyle = "#1d402d";
      ctx.lineWidth = 3;
      for (let vx = 115; vx < logicalWidth - 80; vx += 145) {
        const sway = Math.sin(state.elapsedTime * 1.1 + vx) * 8;
        ctx.beginPath();
        ctx.moveTo(vx, 68);
        ctx.quadraticCurveTo(vx + sway, 125, vx + sway * 1.5, 165 + (vx % 40));
        ctx.stroke();
      }

      // Central stone walkway
      const wk = state.walkway;
      ctx.fillStyle = "#16211c";
      ctx.fillRect(wk.x, wk.y, wk.width, wk.height);
      ctx.strokeStyle = "#2d4539";
      ctx.lineWidth = 2;
      ctx.strokeRect(wk.x, wk.y, wk.width, wk.height);

      // Exit Doorway
      const ex = state.exitZone;
      const allOpen = state.gates.every(function (g) { return g.isOpen; });
      ctx.fillStyle = allOpen ? "rgba(143, 212, 168, 0.28)" : "rgba(110, 61, 40, 0.25)";
      ctx.fillRect(ex.x, ex.y, ex.width, ex.height);
      ctx.strokeStyle = allOpen ? PALETTE.paleGreen : PALETTE.rust;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(ex.x, ex.y, ex.width, ex.height);
      ctx.fillStyle = allOpen ? PALETTE.paleGreen : PALETTE.textMuted;
      ctx.font = "bold 12px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("EXIT", ex.x + ex.width / 2, ex.y + ex.height / 2);
    }

    function drawSafeZones(ctx, state) {
      state.safeZones.forEach(function (sz) {
        const pulse = 0.75 + 0.25 * Math.sin(state.elapsedTime * 2.5);
        const grad = ctx.createRadialGradient(sz.x, sz.y, 6, sz.x, sz.y, sz.radius);
        grad.addColorStop(0, "rgba(184, 155, 94, " + 0.35 * pulse + ")");
        grad.addColorStop(1, "rgba(184, 155, 94, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sz.x, sz.y, sz.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(184, 155, 94, 0.5)";
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(sz.x, sz.y, sz.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = PALETTE.gold;
        ctx.font = "bold 11px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText("SAFE: " + sz.label, sz.x, sz.y + sz.radius + 14);
      });
    }

    function drawVesselsAndClepsydras(ctx, state) {
      // Connecting pipes between vessels
      ctx.strokeStyle = "#3a4f44";
      ctx.lineWidth = 8;
      for (let i = 0; i < state.vessels.length - 1; i++) {
        const a = state.vessels[i];
        const b = state.vessels[i + 1];
        ctx.beginPath();
        ctx.moveTo(a.x + a.width, a.y + a.height / 2);
        ctx.lineTo(b.x, b.y + b.height / 2);
        ctx.stroke();
      }

      // Glass Vessels
      state.vessels.forEach(function (v) {
        // Vessel glass body
        ctx.fillStyle = "rgba(142, 184, 217, 0.08)";
        ctx.fillRect(v.x, v.y, v.width, v.height);

        // Liquid fill
        const fillH = (v.visualLevel / v.max) * v.height;
        ctx.fillStyle = v.aligned ? "rgba(143, 212, 168, 0.65)" : "rgba(105, 168, 200, 0.58)";
        ctx.fillRect(v.x + 2, v.y + v.height - fillH, v.width - 4, fillH);

        // Target level marker line
        const targetY = v.y + v.height - (v.target / v.max) * v.height;
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(v.x - 6, targetY);
        ctx.lineTo(v.x + v.width + 6, targetY);
        ctx.stroke();

        // Vessel outline
        ctx.strokeStyle = v.aligned ? PALETTE.paleGreen : PALETTE.moonlight;
        ctx.lineWidth = 2;
        ctx.strokeRect(v.x, v.y, v.width, v.height);

        // Pressed-flora emblem inside vessel
        ctx.fillStyle = v.aligned ? PALETTE.paleGreen : PALETTE.gold;
        ctx.font = "bold 12px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText(v.id + ": " + v.level + "/" + v.target, v.x + v.width / 2, v.y - 12);
        ctx.font = "11px Georgia, serif";
        ctx.fillStyle = PALETTE.textMuted;
        ctx.fillText(v.label, v.x + v.width / 2, v.y + v.height + 16);

        // + / - adjustment buttons
        drawButton(ctx, v.btnPlus, state.hoveredId);
        drawButton(ctx, v.btnMinus, state.hoveredId);
      });

      // Flower-based Clepsydra Switches
      state.clepsydras.forEach(function (c) {
        drawButton(ctx, c, state.hoveredId, c.pulse > 0 ? "#3b6e55" : "#1d3b2d");
      });
    }

    function drawGates(ctx, state) {
      state.gates.forEach(function (g) {
        const slideOffset = g.openAnim * (g.height - 14);
        ctx.fillStyle = g.isOpen ? "rgba(143, 212, 168, 0.25)" : PALETTE.rust;
        ctx.fillRect(g.x, g.y, g.width, g.height - slideOffset);
        ctx.strokeStyle = g.isOpen ? PALETTE.paleGreen : "#a85f40";
        ctx.lineWidth = 2;
        ctx.strokeRect(g.x, g.y, g.width, g.height - slideOffset);

        drawButton(ctx, g.lever, state.hoveredId, g.isOpen ? "#2a5e48" : "#45281c");
      });
    }

    function drawSentries(ctx, state) {
      state.sentries.forEach(function (s) {
        const alertColor =
          s.aiState === PFC.SENTRY_STATE.CHASING || s.aiState === PFC.SENTRY_STATE.ALERT
            ? PALETTE.danger
            : s.aiState === PFC.SENTRY_STATE.SUSPICIOUS || s.aiState === PFC.SENTRY_STATE.LISTENING
            ? PALETTE.gold
            : PALETTE.moonlight;

        // Sound detection radius ring
        ctx.save();
        ctx.strokeStyle = alertColor;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.detectionRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Sentry silhouette
        ctx.fillStyle = "#1b141a";
        ctx.strokeStyle = alertColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Glowing eyes
        ctx.fillStyle = alertColor;
        ctx.beginPath();
        ctx.arc(s.x + s.dir * 6, s.y - 3, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = alertColor;
        ctx.font = "bold 10px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText(s.aiState, s.x, s.y - s.radius - 8);
      });
    }

    function drawPlayer(ctx, state) {
      const p = state.player;
      ctx.fillStyle = p.inSafeZone ? PALETTE.gold : PALETTE.paleGreen;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.text;
      ctx.font = "bold 10px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("YOU", p.x, p.y - p.radius - 7);
    }

    function drawSpores(ctx, state) {
      state.sporeClouds.forEach(function (sc) {
        const grad = ctx.createRadialGradient(sc.x, sc.y, 10, sc.x, sc.y, sc.radius);
        grad.addColorStop(0, "rgba(178, 232, 116, 0.28)");
        grad.addColorStop(1, "rgba(178, 232, 116, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, sc.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      state.spores.forEach(function (sp) {
        ctx.fillStyle = "rgba(178, 232, 116, " + sp.alpha + ")";
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.radius, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function drawHud(ctx, state, audio) {
      // Top HUD Bar
      ctx.fillStyle = PALETTE.panelBg;
      ctx.fillRect(16, 12, logicalWidth - 32, 44);
      ctx.strokeStyle = "rgba(184, 155, 94, 0.45)";
      ctx.strokeRect(16, 12, logicalWidth - 32, 44);

      ctx.fillStyle = PALETTE.gold;
      ctx.font = "bold 15px Georgia, serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("LVL " + state.currentLevel + ": " + state.levelName.toUpperCase(), 28, 34);

      ctx.fillStyle = state.remainingTime <= 20 ? PALETTE.danger : PALETTE.text;
      ctx.fillText("TIME: " + state.remainingTime.toFixed(1) + "s", 370, 34);

      ctx.fillStyle = state.noiseLevel >= 60 ? PALETTE.danger : PALETTE.moonlight;
      ctx.fillText("NOISE: " + Math.round(state.noiseLevel) + "%", 500, 34);

      ctx.fillStyle = state.sentryAwareness >= 60 ? PALETTE.danger : PALETTE.gold;
      ctx.fillText("SENTRY: " + state.sentryAwareness + "%", 620, 34);

      ctx.fillStyle = state.sporeContamination >= 70 ? PALETTE.danger : PALETTE.spore;
      ctx.fillText("SPORES: " + Math.round(state.sporeContamination) + "%", 755, 34);

      const btns = state.uiButtons;
      btns.mute.label = audio && audio.isMuted() ? "MUTED" : "SOUND";
      drawButton(ctx, btns.volDown, state.hoveredId);
      drawButton(ctx, btns.volUp, state.hoveredId);
      drawButton(ctx, btns.mute, state.hoveredId);
      drawButton(ctx, btns.pause, state.hoveredId);
      drawButton(ctx, btns.restart, state.hoveredId, "#542424");

      // Bottom Status & Objective Ribbon
      ctx.fillStyle = PALETTE.panelBg;
      ctx.fillRect(16, logicalHeight - 64, logicalWidth - 32, 50);
      ctx.strokeStyle = "rgba(184, 155, 94, 0.35)";
      ctx.strokeRect(16, logicalHeight - 64, logicalWidth - 32, 50);

      ctx.fillStyle = PALETTE.gold;
      ctx.font = "bold 13px Georgia, serif";
      ctx.textAlign = "left";
      ctx.fillText("OBJECTIVE: " + state.objectiveText, 30, logicalHeight - 47);

      ctx.fillStyle = PALETTE.text;
      ctx.font = "13px Georgia, serif";
      ctx.fillText(state.statusMessage + "  |  Move: WASD/Arrows  |  Interact: Click or [E]/[Space]", 30, logicalHeight - 25);

      if (state.warningFlash > 0) {
        ctx.fillStyle = "rgba(217, 67, 67, " + state.warningFlash * 0.2 + ")";
        ctx.fillRect(0, 0, logicalWidth, logicalHeight);
      }
    }

    function drawMenu(ctx, state) {
      const cx = logicalWidth / 2;
      ctx.fillStyle = PALETTE.gold;
      ctx.font = "bold 48px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(PFC.CONFIG.GAME_TITLE, cx, 195);

      ctx.fillStyle = PALETTE.paleGreen;
      ctx.font = "italic 20px Georgia, serif";
      ctx.fillText(PFC.CONFIG.SUBTITLE, cx, 248);

      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = "15px Georgia, serif";
      ctx.fillText("Align the flower-powered water clocks, open the conservatory gates, and evade the patrolling sentries.", cx, 305);

      drawButton(ctx, state.uiButtons.start, state.hoveredId, "#204736");
      drawButton(ctx, state.uiButtons.instructions, state.hoveredId);
    }

    function drawInstructions(ctx, state) {
      const cx = logicalWidth / 2;
      ctx.fillStyle = PALETTE.panelBg;
      ctx.fillRect(230, 100, 820, 460);
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2;
      ctx.strokeRect(230, 100, 820, 460);

      ctx.fillStyle = PALETTE.gold;
      ctx.font = "bold 30px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("CONSERVATORY FIELD NOTES", cx, 150);

      const lines = [
        "WASD / Arrow Keys  —  Move quietly through the conservatory",
        "Click Vessel (+/-) or Clepsydra Switches  —  Adjust & transfer water",
        "Click Gate Lever or Press [E]/[Space]  —  Open gate when vessels align",
        "P / ESC  —  Pause  |  R  —  Restart  |  M  —  Mute Audio",
        "",
        "• Every mechanical adjustment creates noise; avoid overflowing vessels!",
        "• Sound-sensitive sentries investigate loud noises and chase on sight.",
        "• Stand near Golden Lantern Safe Zones to clear spore contamination."
      ];
      ctx.fillStyle = PALETTE.text;
      ctx.font = "16px Georgia, serif";
      lines.forEach(function (l, i) { ctx.fillText(l, cx, 215 + i * 36); });

      drawButton(ctx, state.uiButtons.backMenu, state.hoveredId);
    }

    function drawModal(ctx, title, subtitle, buttons, hoveredId, accent) {
      ctx.fillStyle = "rgba(4, 8, 6, 0.72)";
      ctx.fillRect(0, 0, logicalWidth, logicalHeight);
      ctx.fillStyle = PALETTE.panelBg;
      ctx.fillRect(360, 175, 560, 360);
      ctx.strokeStyle = accent || PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.strokeRect(360, 175, 560, 360);

      ctx.fillStyle = accent || PALETTE.gold;
      ctx.font = "bold 32px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(title, logicalWidth / 2, 235);

      ctx.fillStyle = PALETTE.text;
      ctx.font = "16px Georgia, serif";
      ctx.fillText(subtitle, logicalWidth / 2, 285);

      buttons.forEach(function (b) { drawButton(ctx, b, hoveredId); });
    }

    return {
      render: function (ctx, state, audio) {
        drawConservatoryEnvironment(ctx, state);
        if (state.gameStatus === PFC.GAME_STATUS.MENU) { drawSpores(ctx, state); drawMenu(ctx, state); return; }
        if (state.gameStatus === PFC.GAME_STATUS.INSTRUCTIONS) { drawSpores(ctx, state); drawInstructions(ctx, state); return; }

        drawSafeZones(ctx, state);
        drawVesselsAndClepsydras(ctx, state);
        drawGates(ctx, state);
        drawSentries(ctx, state);
        drawPlayer(ctx, state);
        drawSpores(ctx, state);
        drawHud(ctx, state, audio);

        const btns = state.uiButtons;
        if (state.gameStatus === PFC.GAME_STATUS.PAUSED) {
          drawModal(ctx, "CONSERVATORY PAUSED", "Time: " + state.remainingTime.toFixed(1) + "s", [btns.resume, btns.modalRestart, btns.modalMenu], state.hoveredId, PALETTE.gold);
        } else if (state.gameStatus === PFC.GAME_STATUS.LEVEL_COMPLETE) {
          drawModal(ctx, "CHAMBER CLEARED!", "You unlocked the conservatory gate undetected.", [btns.nextLevel, btns.modalMenu], state.hoveredId, PALETTE.paleGreen);
        } else if (state.gameStatus === PFC.GAME_STATUS.GAME_OVER) {
          drawModal(ctx, "DETECTED / CONTAMINATED", state.failureReason || "You failed to escape.", [btns.modalRestart, btns.modalMenu], state.hoveredId, PALETTE.danger);
        } else if (state.gameStatus === PFC.GAME_STATUS.VICTORY) {
          drawModal(ctx, "CONSERVATORY ESCAPED!", "Both chambers solved with clepsydras aligned!", [btns.modalRestart, btns.modalMenu], state.hoveredId, PALETTE.paleGreen);
        }
      }
    };
  }

  PFC.Renderer = { createRenderer: createRenderer };
})(window);
