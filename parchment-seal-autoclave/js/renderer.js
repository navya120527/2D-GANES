/**
 * Rendering Engine Module — Parchment-Seal Autoclave
 */
(function (global) {
  "use strict";

  const PSA = (global.PSA = global.PSA || {});

  const PALETTE = Object.freeze({
    parchmentLight: "#f4e8cc",
    parchmentMid: "#e7d4aa",
    parchmentDark: "#cbb07c",
    ink: "#332115",
    inkMuted: "#6a4f38",
    brass: "#b6862e",
    brassDark: "#7d591a",
    brassBright: "#e0b354",
    silverBright: "#eef3f7",
    crimson: "#8c231a",
    crimsonBright: "#b83226",
    verdigris: "#2c6e5d",
    gold: "#d4a234",
    pipeIdle: "#6f5942",
    pipeActive: "#88b6b0",
    shadow: "rgba(38, 24, 12, 0.28)"
  });

  function createRenderer(logicalWidth, logicalHeight) {
    const parchmentCache = document.createElement("canvas");
    parchmentCache.width = logicalWidth;
    parchmentCache.height = logicalHeight;
    buildParchmentBackdrop(parchmentCache.getContext("2d"), logicalWidth, logicalHeight);

    function buildParchmentBackdrop(ctx, w, h) {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 90, w * 0.5, h * 0.5, w * 0.72);
      grad.addColorStop(0, PALETTE.parchmentLight);
      grad.addColorStop(0.65, PALETTE.parchmentMid);
      grad.addColorStop(1, PALETTE.parchmentDark);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      let seed = 1337;
      function nextRand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
      for (let i = 0; i < 2000; i++) {
        const rx = nextRand() * w, ry = nextRand() * h, r = 0.6 + nextRand() * 1.4;
        ctx.fillStyle = nextRand() > 0.5 ? "rgba(105,72,38,0.05)" : "rgba(255,250,235,0.08)";
        ctx.fillRect(rx, ry, r, r);
      }

      ctx.strokeStyle = "rgba(120, 88, 52, 0.07)";
      ctx.lineWidth = 1;
      for (let y = 85; y < h - 55; y += 26) {
        ctx.beginPath(); ctx.moveTo(45, y); ctx.lineTo(w - 45, y); ctx.stroke();
      }

      ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 3; ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.5; ctx.strokeRect(20, 20, w - 40, h - 40);

      [[20, 20], [w - 20, 20], [20, h - 20], [w - 20, h - 20]].forEach(function (pt) {
        ctx.fillStyle = PALETTE.crimson; ctx.beginPath(); ctx.arc(pt[0], pt[1], 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = PALETTE.brassBright; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pt[0], pt[1], 11, 0, Math.PI * 2); ctx.stroke();
      });
    }

    function drawButton(ctx, btn, hoveredId, fillOverride) {
      const isHover = hoveredId === btn.id;
      ctx.fillStyle = PALETTE.shadow; ctx.fillRect(btn.x + 2, btn.y + 3, btn.width, btn.height);
      ctx.fillStyle = fillOverride || (isHover ? PALETTE.crimsonBright : PALETTE.crimson);
      ctx.fillRect(btn.x, btn.y, btn.width, btn.height);
      ctx.strokeStyle = isHover ? PALETTE.brassBright : PALETTE.brass;
      ctx.lineWidth = isHover ? 2.5 : 1.5;
      ctx.strokeRect(btn.x, btn.y, btn.width, btn.height);
      ctx.fillStyle = "#f9edd4";
      ctx.font = "bold " + (btn.height > 44 ? 18 : 12) + "px Georgia, serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(btn.label, btn.x + btn.width / 2, btn.y + btn.height / 2);
    }

    function drawWaxSeal(ctx, x, y, radius, label, fill) {
      ctx.fillStyle = PALETTE.shadow; ctx.beginPath(); ctx.arc(x + 2, y + 4, radius + 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = fill || PALETTE.crimson;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2, r = i % 2 === 0 ? radius : radius * 0.87;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#f2d69b"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, radius * 0.64, 0, Math.PI * 2); ctx.stroke();
      if (label) {
        ctx.fillStyle = "#fff5df"; ctx.font = "bold 11px Georgia, serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, x, y);
      }
    }

    function drawPipeSegment(ctx, x1, y1, x2, y2, isActive, isRelief) {
      ctx.save(); ctx.lineCap = "round";
      ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = isActive ? (isRelief ? "#9bc2d4" : PALETTE.pipeActive) : PALETTE.pipeIdle;
      ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.restore();
    }

    function drawPipeNetwork(ctx, state) {
      state.valves.forEach(function (v) {
        const isOpen = v.state === PSA.VALVE_STATE.OPEN;
        drawPipeSegment(ctx, state.boiler.x, state.boiler.y, v.x, v.y, isOpen, v.isRelief);
        const target = PSA.Simulation.resolveNode(state, v.targetId);
        if (target) drawPipeSegment(ctx, v.x, v.y, target.x, target.y, isOpen, v.isRelief);
      });

      state.mirrors.forEach(function (m) {
        Object.keys(m.routes).forEach(function (angleKey) {
          const target = PSA.Simulation.resolveNode(state, m.routes[angleKey]);
          if (target) drawPipeSegment(ctx, m.x, m.y, target.x, target.y, false, false);
        });
      });

      ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = "rgba(125, 89, 26, 0.55)"; ctx.lineWidth = 2;
      state.switches.forEach(function (sw) {
        const m = state.mirrors.find(function (mir) { return mir.id === sw.mirrorId; });
        if (m) { ctx.beginPath(); ctx.moveTo(sw.x + sw.width / 2, sw.y); ctx.lineTo(m.x, m.y + m.radius); ctx.stroke(); }
      });
      ctx.restore();

      state.activeRoutes.forEach(function (route) {
        if (route.points.length < 2) return;
        ctx.save();
        ctx.strokeStyle = route.isRelief ? "rgba(165, 215, 235, 0.75)" : "rgba(225, 245, 240, 0.8)";
        ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.beginPath(); ctx.moveTo(route.points[0].x, route.points[0].y);
        for (let i = 1; i < route.points.length; i++) ctx.lineTo(route.points[i].x, route.points[i].y);
        ctx.stroke(); ctx.restore();
      });
    }

    function drawBoiler(ctx, state) {
      const b = state.boiler;
      ctx.fillStyle = PALETTE.shadow; ctx.beginPath(); ctx.arc(b.x + 3, b.y + 5, b.radius, 0, Math.PI * 2); ctx.fill();
      const grad = ctx.createRadialGradient(b.x - 14, b.y - 14, 8, b.x, b.y, b.radius);
      grad.addColorStop(0, PALETTE.brassBright); grad.addColorStop(0.65, PALETTE.brass); grad.addColorStop(1, PALETTE.brassDark);
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2.5; ctx.stroke();

      const heatGlow = Math.min(1, state.temperature / 120);
      ctx.fillStyle = "rgba(215, 75, 28, " + (0.35 + heatGlow * 0.55) + ")";
      ctx.beginPath(); ctx.arc(b.x, b.y + 8, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff3d6"; ctx.font = "bold 12px Georgia, serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("BOILER", b.x, b.y - 20);
    }

    function drawValves(ctx, state) {
      state.valves.forEach(function (v, idx) {
        const isOpen = v.state === PSA.VALVE_STATE.OPEN, isHover = state.hoveredId === v.id;
        ctx.fillStyle = PALETTE.shadow; ctx.beginPath(); ctx.arc(v.x + 2, v.y + 3, v.radius, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = v.isRelief ? (isOpen ? "#3b7a94" : "#6d7b82") : (isOpen ? PALETTE.verdigris : PALETTE.brass);
        ctx.beginPath(); ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = isHover ? PALETTE.crimsonBright : PALETTE.ink; ctx.lineWidth = isHover ? 3 : 2; ctx.stroke();

        ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.rotation);
        ctx.strokeStyle = "#f9edd4"; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.moveTo(0, -16); ctx.lineTo(0, 16); ctx.stroke();
        ctx.restore();

        ctx.fillStyle = PALETTE.ink; ctx.font = "bold 11px Georgia, serif";
        ctx.textAlign = "center"; ctx.textBaseline = "top";
        ctx.fillText("[" + (idx + 1) + "] " + v.label + " (" + v.state + ")", v.x, v.y + v.radius + 5);
      });
    }

    function drawMirrors(ctx, state) {
      state.mirrors.forEach(function (m) {
        const isHover = state.hoveredId === m.id || state.selectedMirrorId === m.id;
        ctx.fillStyle = "rgba(244, 232, 204, 0.92)"; ctx.beginPath(); ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = isHover ? PALETTE.crimsonBright : PALETTE.brassDark; ctx.lineWidth = isHover ? 3 : 2; ctx.stroke();

        for (let d = 0; d < 8; d++) {
          const a = (d * Math.PI) / 4;
          ctx.strokeStyle = "rgba(51, 33, 21, 0.35)"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(m.x + Math.cos(a) * (m.radius - 7), m.y + Math.sin(a) * (m.radius - 7));
          ctx.lineTo(m.x + Math.cos(a) * m.radius, m.y + Math.sin(a) * m.radius); ctx.stroke();
        }

        ctx.save(); ctx.translate(m.x, m.y); ctx.rotate((m.visualAngle * Math.PI) / 180);
        ctx.fillStyle = PALETTE.silverBright; ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-18, -6); ctx.lineTo(22, 0); ctx.lineTo(-18, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = PALETTE.crimson; ctx.beginPath(); ctx.arc(16, 0, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        ctx.fillStyle = PALETTE.ink; ctx.font = "bold 12px Georgia, serif";
        ctx.textAlign = "center"; ctx.textBaseline = "bottom";
        ctx.fillText(m.id + " (" + m.angle + "\u00B0)", m.x, m.y - m.radius - 5);
      });
    }

    function drawSwitches(ctx, state) {
      state.switches.forEach(function (sw) {
        const isHover = state.hoveredId === sw.id;
        ctx.fillStyle = PALETTE.shadow; ctx.fillRect(sw.x + 2, sw.y + 3, sw.width, sw.height);
        ctx.fillStyle = isHover ? PALETTE.brassBright : PALETTE.brass; ctx.fillRect(sw.x, sw.y, sw.width, sw.height);
        ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = isHover ? 2.5 : 1.5; ctx.strokeRect(sw.x, sw.y, sw.width, sw.height);
        ctx.fillStyle = PALETTE.ink; ctx.font = "bold 12px Georgia, serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(sw.label + " +45\u00B0", sw.x + sw.width / 2, sw.y + sw.height / 2);
      });
    }

    function drawTrays(ctx, state) {
      state.trays.forEach(function (t) {
        const sterilized = t.status === "STERILIZED";
        ctx.fillStyle = PALETTE.shadow; ctx.fillRect(t.x + 3, t.y + 4, t.width, t.height);
        ctx.fillStyle = sterilized ? "#e9f0dc" : "#f5ebd2"; ctx.fillRect(t.x, t.y, t.width, t.height);
        ctx.strokeStyle = sterilized ? PALETTE.gold : (t.receivingSteam ? PALETTE.verdigris : PALETTE.ink);
        ctx.lineWidth = sterilized || t.receivingSteam ? 3 : 2; ctx.strokeRect(t.x, t.y, t.width, t.height);

        ctx.fillStyle = PALETTE.ink; ctx.font = "bold 12px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "top";
        ctx.fillText(t.label, t.x + t.width / 2, t.y + 7);
        ctx.fillStyle = PALETTE.inkMuted; ctx.font = "11px Georgia, serif";
        ctx.fillText(t.minPressure + "-" + t.maxPressure + " PSI | \u2265" + t.minTemp + "\u00B0C", t.x + t.width / 2, t.y + 24);

        const bx = t.x + 12, by = t.y + 44, bw = t.width - 24;
        ctx.fillStyle = "rgba(51,33,21,0.15)"; ctx.fillRect(bx, by, bw, 12);
        ctx.fillStyle = sterilized ? PALETTE.gold : PALETTE.verdigris; ctx.fillRect(bx, by, bw * (t.progress / 100), 12);
        ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1; ctx.strokeRect(bx, by, bw, 12);
        ctx.fillStyle = PALETTE.ink; ctx.font = "bold 10px Georgia, serif";
        ctx.fillText(sterilized ? "STERILIZED" : t.cyclesDone + "/" + t.requiredCycles + " CYCLES", t.x + t.width / 2, t.y + 61);
        if (sterilized) drawWaxSeal(ctx, t.x + t.width - 14, t.y + 12, 16, "\u2713", PALETTE.gold);
      });
    }

    function drawInkZonesAndVents(ctx, state) {
      state.inkZones.forEach(function (iz) {
        const integrityAlpha = Math.max(0.2, state.inkIntegrity / 100);
        ctx.save();
        ctx.fillStyle = iz.hitFlash > 0 ? "rgba(184, 50, 38, " + (0.25 + iz.hitFlash * 0.45) + ")" : "rgba(140, 35, 26, " + (0.12 * integrityAlpha) + ")";
        ctx.beginPath(); ctx.arc(iz.x, iz.y, iz.radius, 0, Math.PI * 2); ctx.fill();
        ctx.setLineDash([4, 4]); ctx.strokeStyle = iz.hitFlash > 0 ? PALETTE.crimsonBright : PALETTE.crimson;
        ctx.lineWidth = 2; ctx.stroke(); ctx.restore();

        ctx.fillStyle = "rgba(51, 33, 21, " + integrityAlpha + ")";
        ctx.font = "bold 11px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("INK ZONE", iz.x, iz.y - 7);
        ctx.font = "italic 10px Georgia, serif"; ctx.fillText(iz.label, iz.x, iz.y + 8);
      });

      state.vents.forEach(function (vt) {
        ctx.fillStyle = "#5c5349"; ctx.beginPath(); ctx.arc(vt.x, vt.y, vt.radius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = PALETTE.ink; ctx.font = "bold 10px Georgia, serif";
        ctx.textAlign = "center"; ctx.textBaseline = "bottom"; ctx.fillText(vt.label, vt.x, vt.y - vt.radius - 4);
      });
    }

    function drawParticles(ctx, state) {
      state.particles.forEach(function (p) {
        ctx.fillStyle = p.isRelief ? "rgba(185, 225, 240, " + p.alpha + ")" : "rgba(255, 252, 244, " + p.alpha + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
      });
    }

    function drawGaugesAndHud(ctx, state, audio) {
      ctx.fillStyle = "rgba(231, 212, 170, 0.9)"; ctx.fillRect(28, 22, logicalWidth - 56, 44);
      ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.5; ctx.strokeRect(28, 22, logicalWidth - 56, 44);

      ctx.fillStyle = PALETTE.ink; ctx.font = "bold 17px Georgia, serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText("LVL " + state.currentLevel + ": " + state.levelName.toUpperCase(), 42, 44);

      ctx.font = "bold 13px Georgia, serif";
      ctx.fillStyle = state.remainingCycles <= 3 ? PALETTE.crimsonBright : PALETTE.ink;
      ctx.fillText("CYCLES LEFT: " + state.remainingCycles + " (USED: " + state.cycleCount + ")", 410, 44);

      ctx.fillStyle = state.inkIntegrity <= 50 ? PALETTE.crimsonBright : PALETTE.verdigris;
      ctx.fillText("INK INTEGRITY: " + state.inkIntegrity + "%", 665, 44);

      const btns = state.uiButtons;
      const muted = audio ? audio.isMuted() : false;
      btns.mute.label = muted ? "MUTED" : "SOUND";
      drawButton(ctx, btns.volDown, state.hoveredId, PALETTE.brassDark);
      drawButton(ctx, btns.volUp, state.hoveredId, PALETTE.brassDark);
      drawButton(ctx, btns.mute, state.hoveredId, muted ? "#5c5349" : PALETTE.verdigris);
      drawButton(ctx, btns.pause, state.hoveredId, PALETTE.brassDark);
      drawButton(ctx, btns.restart, state.hoveredId, PALETTE.crimson);

      const gx = 40, gy = 84;
      ctx.fillStyle = "rgba(244, 232, 204, 0.85)"; ctx.fillRect(gx, gy, 170, 480);
      ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.5; ctx.strokeRect(gx, gy, 170, 480);

      const dialX = gx + 85, dialY = gy + 86, dialR = 58;
      ctx.fillStyle = "#faf2df"; ctx.beginPath(); ctx.arc(dialX, dialY, dialR, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 4; ctx.stroke();

      function psiToAngle(psi) { return ((-210 + (Math.min(100, Math.max(0, psi)) / 100) * 240) * Math.PI) / 180; }
      ctx.strokeStyle = "rgba(44, 110, 93, 0.55)"; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(dialX, dialY, dialR - 10, psiToAngle(state.safeBand.min), psiToAngle(state.safeBand.max)); ctx.stroke();
      ctx.strokeStyle = "rgba(184, 50, 38, 0.65)";
      ctx.beginPath(); ctx.arc(dialX, dialY, dialR - 10, psiToAngle(80), psiToAngle(100)); ctx.stroke();

      const needleAngle = psiToAngle(state.pressure);
      ctx.strokeStyle = PALETTE.crimson; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(dialX, dialY); ctx.lineTo(dialX + Math.cos(needleAngle) * (dialR - 12), dialY + Math.sin(needleAngle) * (dialR - 12)); ctx.stroke();

      ctx.fillStyle = PALETTE.ink; ctx.font = "bold 13px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText(state.pressure.toFixed(1) + " PSI", dialX, dialY + 26);
      ctx.font = "bold 11px Georgia, serif"; ctx.fillText("SAFE: " + state.safeBand.min + "-" + state.safeBand.max, dialX, dialY + 72);

      const tx = gx + 65, ty = gy + 205, th = 165;
      ctx.fillStyle = "rgba(51, 33, 21, 0.12)"; ctx.fillRect(tx, ty, 20, th);
      const tempPct = Math.min(1, Math.max(0, state.temperature / 150));
      ctx.fillStyle = PALETTE.crimsonBright; ctx.fillRect(tx + 3, ty + th * (1 - tempPct), 14, th * tempPct);
      ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 1.5; ctx.strokeRect(tx, ty, 20, th);

      ctx.fillStyle = PALETTE.ink; ctx.font = "bold 12px Georgia, serif";
      ctx.fillText("TEMP: " + state.temperature.toFixed(0) + "\u00B0C", dialX, ty + th + 20);
      ctx.fillText("FLOW: " + state.steamFlow.toFixed(0) + " kg/m", dialX, ty + th + 42);

      if (state.warningText) { ctx.fillStyle = PALETTE.crimsonBright; ctx.font = "bold 11px Georgia, serif"; ctx.fillText(state.warningText, dialX, ty + th + 70); }

      ctx.fillStyle = "rgba(51, 33, 21, 0.08)"; ctx.fillRect(28, logicalHeight - 54, logicalWidth - 56, 30);
      ctx.fillStyle = PALETTE.ink; ctx.font = "13px Georgia, serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText(state.statusMessage, 40, logicalHeight - 39);
    }

    function drawMenu(ctx, state) {
      const cx = logicalWidth / 2;
      drawWaxSeal(ctx, cx, 165, 48, "PSA");
      ctx.fillStyle = PALETTE.ink; ctx.font = "bold 50px 'Palatino Linotype', Georgia, serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(PSA.CONFIG.GAME_TITLE, cx, 260);
      ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 240, 300); ctx.lineTo(cx + 240, 300); ctx.stroke();
      ctx.fillStyle = PALETTE.inkMuted; ctx.font = "italic 21px Georgia, serif"; ctx.fillText(PSA.CONFIG.SUBTITLE, cx, 336);
      ctx.fillStyle = PALETTE.ink; ctx.font = "15px Georgia, serif";
      ctx.fillText("Operate brass valves, rotate silver mirrors by 45\u00B0 via switches, and sterilize all sealed trays.", cx, 388);
      drawButton(ctx, state.uiButtons.start, state.hoveredId);
      ctx.fillStyle = PALETTE.inkMuted; ctx.font = "14px Georgia, serif";
      ctx.fillText("Click 'Ignite Autoclave' or press SPACE / ENTER", cx, 536);
    }

    function drawModal(ctx, title, subtitle, btn, hoveredId, accentColor) {
      ctx.fillStyle = "rgba(26, 20, 16, 0.62)"; ctx.fillRect(0, 0, logicalWidth, logicalHeight);
      const bw = 560, bh = 250, bx = (logicalWidth - bw) / 2, by = (logicalHeight - bh) / 2;
      ctx.fillStyle = PALETTE.parchmentLight; ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = accentColor || PALETTE.brass; ctx.lineWidth = 3.5; ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = PALETTE.ink; ctx.font = "bold 30px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(title, logicalWidth / 2, by + 62);
      ctx.fillStyle = PALETTE.inkMuted; ctx.font = "16px Georgia, serif"; ctx.fillText(subtitle, logicalWidth / 2, by + 114);
      drawButton(ctx, btn, hoveredId);
    }

    return {
      render: function (ctx, state, input, audio) {
        ctx.drawImage(parchmentCache, 0, 0, logicalWidth, logicalHeight);
        if (state.gameStatus === PSA.GAME_STATUS.MENU) { drawMenu(ctx, state); return; }
        drawPipeNetwork(ctx, state);
        drawBoiler(ctx, state);
        drawInkZonesAndVents(ctx, state);
        drawTrays(ctx, state);
        drawMirrors(ctx, state);
        drawValves(ctx, state);
        drawSwitches(ctx, state);
        drawParticles(ctx, state);
        drawGaugesAndHud(ctx, state, audio);

        if (state.warningFlash > 0) {
          ctx.fillStyle = "rgba(184, 50, 38, " + state.warningFlash * 0.18 + ")";
          ctx.fillRect(0, 0, logicalWidth, logicalHeight);
        }
        if (state.gameStatus === PSA.GAME_STATUS.PAUSED) {
          drawModal(ctx, "AUTOCLAVE PAUSED", "Press P, ESC, or click Resume to continue.", state.uiButtons.resume, state.hoveredId, PALETTE.brass);
        } else if (state.gameStatus === PSA.GAME_STATUS.LEVEL_COMPLETE) {
          drawModal(ctx, "SEAL STERILIZED!", "Level " + state.currentLevel + " complete in " + state.cycleCount + " cycles. Ink Integrity: " + state.inkIntegrity + "%", state.uiButtons.nextLevel, state.hoveredId, PALETTE.gold);
        } else if (state.gameStatus === PSA.GAME_STATUS.GAME_OVER) {
          drawModal(ctx, "AUTOCLAVE FAILURE", state.failureReason || "The manuscript seal could not be preserved.", state.uiButtons.retry, state.hoveredId, PALETTE.crimsonBright);
        } else if (state.gameStatus === PSA.GAME_STATUS.VICTORY) {
          drawModal(ctx, "GRAND AUTOCLAVE MASTERED!", "All 5 Royal Parchment Seals sterilized!", state.uiButtons.playAgain, state.hoveredId, PALETTE.gold);
        }
      }
    };
  }

  PSA.Renderer = { createRenderer: createRenderer };
})(window);
