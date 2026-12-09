/**
 * G1258: Filament Inclinometer — Automated Verification Suite (Phase 10+)
 */
"use strict";

const noop = function () {};
const mockGrad = { addColorStop: noop };
const mockCtx = {
  fillRect: noop, strokeRect: noop, fillText: noop, setTransform: noop,
  beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arc: noop, fill: noop, stroke: noop,
  save: noop, restore: noop, translate: noop, rotate: noop, createRadialGradient: function () { return mockGrad; }
};
const listeners = {};
const mockCanvas = {
  width: 1280, height: 720, style: {},
  getContext: function () { return mockCtx; },
  addEventListener: function (ev, fn) { listeners["c_" + ev] = fn; },
  getBoundingClientRect: function () { return { left: 0, top: 0, width: 1280, height: 720 }; }
};
global.window = global;
global.innerWidth = 1440;
global.innerHeight = 900;
global.devicePixelRatio = 1;
global.requestAnimationFrame = function () { return 1; };
global.addEventListener = function (ev, fn) { listeners["w_" + ev] = fn; };
global.document = {
  readyState: "interactive",
  getElementById: function (id) { return id === "game-canvas" ? mockCanvas : id === "stage-container" ? { style: {} } : null; },
  addEventListener: noop
};

require("./script.js");
const rt = global.FilamentInclinometer;
const assert = function (cond, msg) { if (!cond) throw new Error("TEST FAILED: " + msg); };

// 1. Menu & Instructions & Level Select
assert(rt.gameState.gameStatus === "menu", "Starts on menu");
rt._testClick(600, 475); rt.update(0.016);
assert(rt.gameState.gameStatus === "instructions", "Instructions screen opens");
rt._testClick(600, 605); rt.update(0.016);
assert(rt.gameState.gameStatus === "menu", "Back to menu");

// 2. Start Level 1 & test cargo landing, balancing, grading, chutes, anode cooling
rt.startLevel(1);
for (let i = 0; i < 15; i++) rt.update(0.05);
assert(rt.gameState.cargos[0].grounded, "Cargo grounded on Level 1 switchback");

listeners.w_keydown({ code: "KeyD", preventDefault: noop });
for (let i = 0; i < 8; i++) rt.update(0.05);
listeners.w_keyup({ code: "KeyD" });
assert(rt.gameState.plumbBobOffset > 0.2, "Inclinometer plumb-bob responds to KeyD");

listeners.w_keydown({ code: "KeyW", preventDefault: noop });
for (let i = 0; i < 4; i++) rt.update(0.05);
listeners.w_keyup({ code: "KeyW" });
assert(rt.gameState.platforms[0].slope !== 7, "Switchback slope grading responds to KeyW");

// 3. Test Pause, Resume & Instant Restart
rt._testClick(1100, 32); rt.update(0.016);
assert(rt.gameState.gameStatus === "paused", "Pause works");
rt._testClick(600, 350); rt.update(0.016);
assert(rt.gameState.gameStatus === "playing", "Resume works");
rt._testClick(1200, 32); rt.update(0.016);
assert(rt.gameState.timer === 90 && rt.gameState.leftThroughput === 0, "Restart resets Level 1");

// 4. Test Win & Lose conditions
rt.gameState.leftThroughput = 2;
rt.gameState.rightThroughput = 2;
rt.update(0.05);
assert(rt.gameState.gameStatus === "won", "Level 1 win triggers");

rt.startLevel(1);
rt.gameState.anodeTemp = 116;
rt.update(0.05);
assert(rt.gameState.gameStatus === "lost", "Anode overheating triggers loss");

rt.render();
console.log("ALL PHASE 10 LEVEL 1 TESTS PASSED!");
