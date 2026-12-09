/**
 * Collision Detection & Route Management Module — Tidepool-Eddy Hypsometer
 */
(function (global) {
  "use strict";

  const TEH = (global.TEH = global.TEH || {});

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.width && py >= rect.y && py <= rect.y + rect.height;
  }

  function circleIntersectsSegment(cx, cy, cr, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    const t = lenSq === 0 ? 0 : clamp(((cx - ax) * abx + (cy - ay) * aby) / lenSq, 0, 1);
    const closestX = ax + t * abx;
    const closestY = ay + t * aby;
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy <= cr * cr;
  }

  /**
   * Checks whether moving moon-tide eddies intersect any rig's measurement route.
   */
  function updateRouteBlockages(state, audio) {
    let anyNewlyBlocked = false;
    state.rigs.forEach(function (rig) {
      const wasBlocked = rig.routeBlocked;
      let blocked = false;
      for (let i = 0; i < state.eddies.length; i++) {
        const e = state.eddies[i];
        if (
          circleIntersectsSegment(
            e.x,
            e.y,
            e.radius,
            rig.routeStart.x,
            rig.routeStart.y,
            rig.routeEnd.x,
            rig.routeEnd.y
          )
        ) {
          blocked = true;
          break;
        }
      }
      rig.routeBlocked = blocked;
      if (!wasBlocked && blocked && rig.id === state.activeRig) {
        anyNewlyBlocked = true;
      }
    });

    if (anyNewlyBlocked && audio) {
      audio.playEddyWarning();
    }
  }

  function hitTestGameplay(state, mx, my) {
    if (pointInRect(mx, my, state.uiButtons.measureBtn)) {
      return { type: "measure", ref: state.uiButtons.measureBtn };
    }
    for (let i = 0; i < state.rigs.length; i++) {
      const r = state.rigs[i];
      if (pointInRect(mx, my, r.selectBtn)) return { type: "selectRig", rig: r, ref: r.selectBtn };
      if (pointInRect(mx, my, r.tubeA.heatBtn)) return { type: "heat", rig: r, tube: r.tubeA, ref: r.tubeA.heatBtn };
      if (pointInRect(mx, my, r.tubeA.coolBtn)) return { type: "cool", rig: r, tube: r.tubeA, ref: r.tubeA.coolBtn };
      if (pointInRect(mx, my, r.tubeB.heatBtn)) return { type: "heat", rig: r, tube: r.tubeB, ref: r.tubeB.heatBtn };
      if (pointInRect(mx, my, r.tubeB.coolBtn)) return { type: "cool", rig: r, tube: r.tubeB, ref: r.tubeB.coolBtn };
    }
    for (let i = 0; i < state.shafts.length; i++) {
      if (pointInRect(mx, my, state.shafts[i].selectBtn)) {
        return { type: "selectShaft", index: i, ref: state.shafts[i].selectBtn };
      }
    }
    return null;
  }

  TEH.Collision = {
    clamp: clamp,
    pointInRect: pointInRect,
    circleIntersectsSegment: circleIntersectsSegment,
    updateRouteBlockages: updateRouteBlockages,
    hitTestGameplay: hitTestGameplay
  };
})(window);
