/**
 * Collision Detection Module — Parchment-Seal Autoclave
 */
(function (global) {
  "use strict";

  const PSA = (global.PSA = global.PSA || {});

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.width && py >= rect.y && py <= rect.y + rect.height;
  }

  function pointInCircle(px, py, circle) {
    const dx = px - circle.x;
    const dy = py - circle.y;
    return dx * dx + dy * dy <= circle.radius * circle.radius;
  }

  function circlesOverlap(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const rSum = a.radius + b.radius;
    return dx * dx + dy * dy <= rSum * rSum;
  }

  function circleIntersectsRect(circle, rect) {
    const cx = clamp(circle.x, rect.x, rect.x + rect.width);
    const cy = clamp(circle.y, rect.y, rect.y + rect.height);
    const dx = circle.x - cx;
    const dy = circle.y - cy;
    return dx * dx + dy * dy <= circle.radius * circle.radius;
  }

  function hitTestInteractive(state, mx, my) {
    for (let i = 0; i < state.valves.length; i++) {
      if (pointInCircle(mx, my, state.valves[i])) return { type: "valve", ref: state.valves[i] };
    }
    for (let i = 0; i < state.switches.length; i++) {
      if (pointInRect(mx, my, state.switches[i])) return { type: "switch", ref: state.switches[i] };
    }
    for (let i = 0; i < state.mirrors.length; i++) {
      if (pointInCircle(mx, my, state.mirrors[i])) return { type: "mirror", ref: state.mirrors[i] };
    }
    return null;
  }

  function checkSteamParticleCollisions(particle, state) {
    for (let i = 0; i < state.mirrors.length; i++) {
      if (circlesOverlap(particle, state.mirrors[i])) return { type: "mirror", ref: state.mirrors[i] };
    }
    for (let i = 0; i < state.trays.length; i++) {
      if (circleIntersectsRect(particle, state.trays[i])) return { type: "tray", ref: state.trays[i] };
    }
    for (let i = 0; i < state.inkZones.length; i++) {
      if (circlesOverlap(particle, state.inkZones[i])) return { type: "inkZone", ref: state.inkZones[i] };
    }
    return null;
  }

  PSA.Collision = {
    clamp: clamp,
    pointInRect: pointInRect,
    pointInCircle: pointInCircle,
    circlesOverlap: circlesOverlap,
    circleIntersectsRect: circleIntersectsRect,
    hitTestInteractive: hitTestInteractive,
    checkSteamParticleCollisions: checkSteamParticleCollisions
  };
})(window);
