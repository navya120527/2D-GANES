# G1258: Filament Inclinometer

A 2D HTML5 Canvas logic and physics puzzle game set inside futuristic vacuum-tube laboratories. Balance plumb-bobs across tungsten-glow inclinometer arrays, grade steep switchbacks without tipping cargo loads, distribute supply between competing output chutes, and prevent glass anodes from overheating.

## Levels
- **Level 1 (Guided Calibration):** Introduces the tungsten-glow inclinometer, switchback grading, dual output chutes (`2/2` targets), and anode cooling.
- **Level 2 (Split-Lane Dual Target):** Independent Left/Right cargo lanes, tighter `65s` countdown, stricter `±9°` safe balance band, `±2` chute balance constraint, and escalated anode heating.

## Controls
- **A / D** or **Left / Right** (or drag beam): Move plumb-bob to balance the inclinometer
- **W / S** or **Up / Down**: Grade switchback slope angle
- **Tab** / **1 / 2** (Level 2): Switch active cargo lane
- **Q / E**: Route supply to Left / Right output chute
- **F** (hold or click): Cool glass anodes
- **P / Esc**: Pause / Resume
- **R**: Instant Restart
- **M**: Mute / Unmute Web Audio sound effects

## Technology & Local Execution
- **Stack:** HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas 2D API, Web Audio API (zero external dependencies).
- **Run Locally:** Open `filament-inclinometer/index.html` directly in any modern desktop browser.
- **Automated Tests:** Run `node filament-inclinometer/tests.js`.
