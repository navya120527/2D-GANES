/**
 * Collision Detection Module — Pressed-Flora Clepsydra
 */
(function (global) {
  "use strict";

  const PFC = (global.PFC = global.PFC || {});

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.width && py >= rect.y && py <= rect.y + rect.height;
  }

  function circlesOverlap(ax, ay, ar, bx, by, br) {
    const dx = ax - bx;
    const dy = ay - by;
    return dx * dx + dy * dy <= (ar + br) * (ar + br);
  }

  function circleIntersectsRect(cx, cy, cr, rect) {
    const closestX = clamp(cx, rect.x, rect.x + rect.width);
    const closestY = clamp(cy, rect.y, rect.y + rect.height);
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= cr * cr;
  }

  /**
   * Detects interactive UI/clepsydra/gate controls under logical mouse coords.
   */
  function hitTestControls(state, mx, my) {
    for (let i = 0; i < state.vessels.length; i++) {
      const v = state.vessels[i];
      if (pointInRect(mx, my, v.btnPlus)) return { type: "vesselPlus", vessel: v, ref: v.btnPlus };
      if (pointInRect(mx, my, v.btnMinus)) return { type: "vesselMinus", vessel: v, ref: v.btnMinus };
    }
    for (let i = 0; i < state.clepsydras.length; i++) {
      const c = state.clepsydras[i];
      if (pointInRect(mx, my, c)) return { type: "clepsydra", clepsydra: c, ref: c };
    }
    for (let i = 0; i < state.gates.length; i++) {
      const g = state.gates[i];
      if (pointInRect(mx, my, g.lever)) return { type: "gateLever", gate: g, ref: g.lever };
    }
    return null;
  }

  PFC.Collision = {
    clamp: clamp,
    pointInRect: pointInRect,
    circlesOverlap: circlesOverlap,
    circleIntersectsRect: circleIntersectsRect,
    hitTestControls: hitTestControls
  };
})(window);
