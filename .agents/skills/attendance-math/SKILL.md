---
name: attendance-math
description: Deterministic attendance formulas, threshold classification, recovery/can-miss calculations, and required Vitest unit tests. Use whenever writing or modifying attendance calculations or leave-impact simulation.
---

# Attendance Math Rules

All attendance calculations MUST be deterministic TypeScript functions in `web/src/lib/domain/attendance-math.ts`. Never delegate arithmetic to an LLM.

## Exact Formulas
- `current = conducted > 0 ? (attended / conducted) * 100 : null`
- `projected = (conducted + plannedMissed) > 0 ? (attended / (conducted + plannedMissed)) * 100 : null`
- **Reference test case:** `36 / 40 = 90%`; missing 2 -> `36 / 42 = 85.714...%` (formatted `85.7%`).
- **Can still miss (`>= threshold`):** when `conducted > 0` and `current >= threshold` and `threshold > 0`:
  `floor((100 * attended - threshold * conducted) / threshold)` (clamped `>= 0`).
- **Must attend to recover (`>= threshold`):** when `conducted > 0` and `current < threshold`:
  - if `threshold >= 100`: `null` (impossible once a class is missed)
  - else `ceil((threshold * conducted - 100 * attended) / (100 - threshold))` (clamped `>= 0`).

## Edge Cases & Invariants
1. `conducted === 0` returns `current: null`, `status: "no_data"`, `canMiss: 0`, `mustAttend: 0`.
2. `cancelled` and `suggested` entries MUST NOT increment `conducted` or `attended`. Only reviewed `present` (increments both) and `absent` (increments `conducted`) count.
3. Status bands (default `threshold = 75`):
   - `safe`: `pct >= threshold + 5` (or `>= threshold` with `>= 2` buffer; specifically `>= threshold` is above threshold, `within +5%` is `watch`, `< threshold` is `danger`).
   - Exact rule: `pct < threshold` -> `"danger"`, `pct < threshold + 5` -> `"watch"`, `pct >= threshold + 5` -> `"safe"`.
4. Every edit to `attendance-math.ts` must pass `pnpm --filter web test`.
