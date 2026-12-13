# Ball Drop flight controls — 1214gy

- Choose launch force from 0–100% in 10% steps. Default 0 is the original launch (no initial downward velocity). The selected force persists between manual drops within the same run. Maximum initial vertical speed is 320 board units/sec, independent of launch chassis.
- Each manual drop allows one left or right nudge of 180 board units/sec horizontal impulse. Only the main ball is eligible; bonus rain/Double Team balls are excluded. Webbed balls cannot be nudged until released. Once a ball reaches the prize wells, nudging is locked for the rest of the drop, even if it bounces upwards.
- Nudge buttons and launch slider are disabled outside their respective valid phases. The allowance resets for each manual drop. The result review records nudges used. No change to prize generation or reward multipliers.
- Balancing values are provisional; device UI fit and feel need playtesting. No full APK build or browser rendering test performed locally.

Regression command: `node --test source/tests/v08214gy-ball-drop-flight-controls.test.cjs source/tests/v08214gn-classic-live-difficulty.test.cjs`
