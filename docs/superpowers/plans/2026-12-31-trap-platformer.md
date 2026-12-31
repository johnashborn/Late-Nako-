# Trap Platformer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A very hard, always-beatable trap platformer for one laptop, with paid 3-life runs, prizes and an operator page.

**Architecture:** A deterministic simulation with no browser dependencies runs at 60 ticks per second and is tested in Node. A level is 8 single-screen segments, each with 4 authored trap variants; a solver proves every variant beatable. A session state machine owns money and lives. Browser modules only read input, draw and play sound.

**Tech Stack:** Plain JavaScript ES modules, Canvas 2D, Gamepad API, Web Audio, localStorage, Node's built-in test runner. No npm dependencies.

**Spec:** `docs/superpowers/specs/2026-12-31-trap-platformer-design.md`

## Global Constraints

- Works offline at `http://localhost/Game/` in Edge or Chrome: no CDN, web fonts or remote files.
- Payouts, keyed by lives left. PHP 5: 3→20, 2→10, 1→5. PHP 10: 3→40, 2→20, 1→10. Game over: 0.
- 3 lives. A death costs one life and restarts the level. The layout is identical for all lives of a run.
- Difficulty is fixed when a run starts and never depends on stake or player performance.
- Every variant that can be served must be solver-proven beatable.
- Original art and sound only. No names or assets from Trap Adventure.
- Nothing in `src/sim`, `src/levels`, `src/run.js` or `src/session.js` may use the DOM, `Date.now()` or `Math.random()`. Time and seeds are passed in.
- Operator keys: F2 operator page, F7 clear result, F8 start PHP 5, F9 start PHP 10.

## Review Focus

1. Controller unplugged mid-run: the game pauses with a message, and no life is lost (Task 6).
2. Browser refreshed or closed mid-run or on the result screen: the paid run resumes with the same seed and lives, or the same result shows, and money is counted once (Task 4).
3. Start key pressed twice, or during a run: no second charge (Task 4).
4. Jump button held or mashed when a run or respawn starts: no unintended jump (Task 6).
5. Saved data missing or corrupt: the game still opens, and the damaged text is kept under a backup key (Task 4).

---

### Task 1: Project setup, payouts and seeded random numbers

**Files:** Create `package.json`, `.gitignore`, `src/config.js`, `src/rng.js`. Test `tests/config.test.js`, `tests/rng.test.js`.

**Interfaces — Produces:**
- `config.js`: `STAKES = [5, 10]`, `START_LIVES = 3`, `prizeFor(stake, livesLeft): number` (throws `RangeError` on an unknown stake), `TICK_RATE = 60`, `TILE = 16`, `COLS = 30`, `ROWS = 17`
- `rng.js`: `createRng(seed: number): { int(maxExclusive): number }`, using mulberry32

- [ ] **Step 1:** Run `git init`. Create `package.json` with `"type": "module"`, `"private": true` and script `"test": "node --test"`.
- [ ] **Step 2: Write failing tests**

```js
test('prizes match the spec', () => {
  assert.deepEqual([3, 2, 1, 0].map(l => prizeFor(5, l)), [20, 10, 5, 0]);
  assert.deepEqual([3, 2, 1, 0].map(l => prizeFor(10, l)), [40, 20, 10, 0]);
  assert.throws(() => prizeFor(7, 3), RangeError);
});
test('same seed gives same sequence', () => {
  const a = createRng(42), b = createRng(42);
  for (let i = 0; i < 100; i++) assert.equal(a.int(4), b.int(4));
});
```

- [ ] **Step 3:** Run `npm test`. Expected: FAIL, modules not found.
- [ ] **Step 4:** Implement both modules.
- [ ] **Step 5:** Run `npm test`. Expected: PASS. Commit "add config, payouts and seeded rng", including `docs/`.

### Task 2: Player physics and traps

**Files:** Create `src/sim/physics.js`, `src/sim/traps.js`, `src/sim/segment.js`. Test `tests/physics.test.js`, `tests/traps.test.js`.

**Interfaces — Consumes:** Task 1 constants. **Produces:**
- `Input = { left, right, jump }` (booleans; `jump` means held)
- `SegmentDef = { rows: string[17], traps: TrapDef[] }`, each row 30 characters: `#` solid, `^` spike, `.` empty
- `createSegment(def): SegState` places the player at rest on the entry ledge
- `stepSegment(def, state, input): SegState` returns a new state and never mutates; `state.status` is `'playing' | 'dead' | 'cleared'`; `state.events` lists sound names from this tick
- `state.player = { x, y, vx, vy, grounded }`; `state.traps[i]` holds the live state of `def.traps[i]`
- `TrapDef`, in tile units, with `delay` and `period` in ticks:
  - `{ type: 'fakeFloor', x, y, w, delay }` looks solid; falls `delay` ticks after being stood on
  - `{ type: 'popSpike', x, y, w, trigger: {x, y, w, h}, delay }`
  - `{ type: 'fallCeiling', x, y, w, h, trigger, delay, speed }`
  - `{ type: 'mover', x, y, w, dx, dy, period }` is solid, carries the player, and its phase starts at segment entry
  - `{ type: 'door', x, y, hops: [{x, y}], range }` moves to the next hop when the player is within `range`, and stays put after its last hop

Values: max run speed 1.75 px/tick, ground acceleration 0.25, gravity 0.35, jump velocity -6.2, early release caps upward speed at 2.5, max fall 7, coyote time 5 ticks, jump buffer 6 ticks, player box 10x14.

Rules: spikes, falling ceilings while moving, and falling off the bottom kill. A segment clears at the right edge, or on touching the door if it has one. If a tick both clears and kills, it clears.

- [ ] **Step 1: Write failing physics tests:** `player rests on floor for 600 ticks`; `full jump rises 48 to 58 px`; `tapped jump rises less than half a full jump`; `jump works 5 ticks after leaving a ledge and not 6`; `cannot tunnel through a one-tile floor at max fall speed`; `holding jump does not jump again on landing`; `stepSegment does not mutate its input` (deep-freeze the state first).
- [ ] **Step 2: Write failing trap tests,** one or more per type: `fakeFloor holds until delay then drops the player`; `popSpike is harmless before its trigger and lethal after delay`; `fallCeiling kills only while moving`; `mover carries a standing player`; `door visits each hop once and is then reachable`; `clear beats death on the same tick`.
- [ ] **Step 3:** Run `npm test`. Expected: the new tests FAIL.
- [ ] **Step 4:** Implement, resolving movement one axis at a time.
- [ ] **Step 5:** Run `npm test`. Expected: PASS. Commit "add deterministic player and trap simulation".

### Task 3: Solver, levels and run layout

**Files:** Create `tools/solve.js`, `src/levels/level1.js`, `level2.js`, `level3.js`, `src/levels/index.js`, `src/run.js`. Test `tests/solver.test.js`, `tests/levels.test.js`, `tests/run.test.js`.

**Interfaces — Consumes:** Task 2. **Produces:**
- `solve(def, { maxTicks = 1200 }): Input[] | null`
- `LEVELS: { name, slots: { variants: { tier: 1|2|3, def: SegmentDef }[] }[] }[]`
- `buildLayout(seed, difficulty): { levelIndex, segments: SegmentDef[] }`, where difficulty is `'normal'` (tiers 1-2) or `'hard'` (tiers 2-3)
- `createRun(seed, difficulty): RunState = { segmentIndex, seg, status, events }` and `stepRun(layout, run, input): RunState`; status is `'playing' | 'dead' | 'finished'`

Solver: breadth-first search from `createSegment`. Each action holds one of {left, none, right} x {jump, no jump} for 6 ticks. Drop repeated states, comparing position to 2 px, velocity to 0.5, `grounded`, and all trap and timer state. Return the per-tick inputs.

Content: 3 levels of 8 slots, each slot with 4 variants (tiers 1, 2, 2, 3), 96 in total. Variants in a slot share the same visible terrain, so the player cannot see which one is live. Columns 0-2 and 27-29 are a trap-free ledge with its surface on row 13. Every slot's safe path must differ in at least two variants of each difficulty. Slot 8 always ends in a door with 1 to 3 hops. Tier 1 uses one trap, tier 2 two or three, tier 3 three or more, including one that punishes the obvious reaction to another.

- [ ] **Step 1: Write failing solver tests:** `solves a flat segment`; `returns null for a full-height wall`; `replaying a solution through stepSegment ends cleared`.
- [ ] **Step 2:** Implement `solve`. Run `node --test tests/solver.test.js`. Expected: PASS.
- [ ] **Step 3: Write failing level tests**

```js
for (const [l, level] of LEVELS.entries())
  for (const [s, slot] of level.slots.entries())
    for (const [v, { def }] of slot.variants.entries())
      test(`L${l + 1} slot ${s + 1} variant ${v + 1} is beatable`, () => {
        const inputs = solve(def);
        assert.ok(inputs);
        let st = createSegment(def);
        for (const i of inputs) if (st.status === 'playing') st = stepSegment(def, st, i);
        assert.equal(st.status, 'cleared');
      });
```

  Also: `every level has 8 slots of tiers 1,2,2,3`; `ledge columns have no traps`; `variants in a slot have identical rows`; `no single solution clears every variant a difficulty can serve for a slot`; `holding right alone clears no variant`; `solver time per level totals 35 to 75 seconds for every tier choice` (check the sums of per-slot minimums and maximums).
- [ ] **Step 4:** Author the levels until those tests pass.
- [ ] **Step 5: Write failing run tests:** `same seed and difficulty give an identical layout`; `200 seeds give at least 150 distinct layouts`; `normal never serves tier 3 and hard never serves tier 1`; `clearing segment 8 finishes the run`; `each new segment starts at rest on the entry ledge`.
- [ ] **Step 6:** Implement `src/run.js`. Run `npm test`. Expected: PASS. Commit "add solver-verified levels and run layouts".

### Task 4: Session, money and saving

**Files:** Create `src/session.js`, `src/storage.js`. Test `tests/session.test.js`, `tests/storage.test.js`.

**Interfaces — Consumes:** `prizeFor`, `START_LIVES`. **Produces:**
- `Session = { phase: 'idle'|'playing'|'result', active: { id, seed, stake, difficulty, lives, startedAt } | null, result: { livesLeft, prize, stake } | null, ledger: Entry[], settings: { difficulty, pin: string|null } }`
- `Entry = { id, at, stake, livesLeft, prize, difficulty, voided: boolean }`, added when a run ends or is voided
- `reduce(session, action): Session`, pure. Actions: `{type:'start', stake, seed, now}`, `{type:'die', now}`, `{type:'finish', now}`, `{type:'clear'}`, `{type:'void', now}`, `{type:'setDifficulty', value}`, `{type:'setPin', value}`. An action invalid for the current phase returns the same object.
- `summary(ledger, sinceMs = 0): { games, moneyIn, moneyOut, net, wins, winRate }`; voided entries are excluded, a win is `livesLeft > 0`, and `winRate` is 0 with no games
- `toCsv(ledger): string`
- `load(storage): Session` and `save(storage, session): boolean` (false if writing fails), using the single key `trap-platformer.v1`, so money and run state always save together

- [ ] **Step 1: Write failing tests:** `finishing with 3, 2 and 1 lives records the right prize for each stake`; `third death ends the run with prize 0`; `start during playing or result returns the same session`; `repeated finish adds one ledger entry`; `result stays until clear`; `changing difficulty mid-run leaves active.difficulty alone`; `void refunds, so the run counts in no totals`; `save then load mid-run keeps seed, stake and lives`; `save then load on result keeps result and one entry`; `load of missing data gives an idle session`; `load of corrupt text gives an idle session and copies the text to trap-platformer.v1.corrupt`; `save returns false when storage throws`; `summary` totals for a fixed five-entry ledger.
- [ ] **Step 2:** Run `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement. Default difficulty is `'normal'`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Commit "add session, payouts ledger and storage".

### Task 5: Drawing and sound

**Files:** Create `index.html`, `src/render.js`, `src/sprites.js`, `src/audio.js`, `src/style.css`. Test `tests/sprites.test.js`.

**Interfaces — Consumes:** `RunState`, layout, `Session`. **Produces:**
- `createRenderer(canvas): { draw(view) }` with `view = { session, layout, run, tick, message: string|null }`
- `SPRITES`: name to an array of equal-length strings, one character per palette colour; `PALETTE`
- `createAudio(): { unlock(), play(name) }` for `jump, land, spike, crumble, slam, door, death, clear, win, gameover`, all synthesized with oscillators

The canvas is 480x272, scaled by the largest whole number that fits, on black, with image smoothing off. The HUD shows lives and stake. The idle screen shows the payout table from `prizeFor` and "Pay the operator to play". The result screen shows lives left and "YOU WIN ₱N" or "GAME OVER". Fake floors must look exactly like real ones, and untriggered spikes and ceilings are not drawn as traps.

- [ ] **Step 1:** Write failing tests: `every sprite has equal-length rows and only palette characters`; `fake floor and solid tile use the same sprite`.
- [ ] **Step 2:** Implement all files. `play` before `unlock` does nothing.
- [ ] **Step 3:** Run `npm test`. Expected: PASS. Commit "add pixel art renderer and sounds".

### Task 6: Input and game loop

**Files:** Create `src/input.js`, `src/loop.js`, `src/main.js`. Test `tests/input.test.js`, `tests/loop.test.js`.

**Interfaces — Consumes:** Tasks 3-5. **Produces:**
- `readPad(pad): Input`: left stick with 0.35 deadzone, or d-pad buttons 14 and 15; jump is button 0 or 1
- `createInputGate(): { reset(), filter(input): Input }`: after `reset`, jump reads false until it has been released once
- `padStatus(hadPad, pads): 'ok' | 'lost'`: lost only if a pad was in use and none remains
- `advance(accumulatorMs, elapsedMs): { ticks, accumulatorMs }`: at most 5 ticks per frame, with excess time discarded

Keyboard: arrows or A/D to move; Space, W or Up to jump. F2, F7, F8 and F9 call `preventDefault` and ignore `event.repeat`. F8 and F9 also request fullscreen and unlock audio. The seed comes from `crypto.getRandomValues`. The game pauses on a lost pad ("Reconnect the controller"; the operator can press Enter to continue by keyboard) and when the page is hidden. The gate resets on run start, respawn and resume. A death shows for 45 ticks before the respawn. The session saves after every changed action, and a failed save shows "Records are not saving".

- [ ] **Step 1: Write failing tests:** `stick inside deadzone is neutral`; `d-pad overrides a neutral stick`; `held jump is ignored after reset until released`; `lost only after a pad was used`; `a 10 second stall yields at most 5 ticks`; `60 Hz and 144 Hz frames both give 600 ticks in 10 seconds, within 1`.
- [ ] **Step 2:** Implement. Run `npm test`. Expected: PASS.
- [ ] **Step 3:** Open `http://localhost/Game/` in Edge and check: F8 starts a run, three deaths end it, F7 returns to idle, F5 mid-run resumes with the same lives, and unplugging the controller pauses. If no controller is attached, report the controller check as not done.
- [ ] **Step 4:** Commit "add controller input and game loop".

### Task 7: Operator page and guide

**Files:** Create `src/operator.js`, `README.md`. Modify `index.html`, `src/style.css`, `src/main.js`. Test `tests/operator.test.js`.

**Interfaces — Consumes:** `Session`, `summary`, `toCsv`, `reduce`. **Produces:**
- `checkPin(session, entered): 'set' | 'ok' | 'wrong'` ('set' when no PIN exists)
- `isValidPin(text): boolean`: 4 to 8 digits
- `startOfToday(nowMs): number` in local time
- `openOperator(root, getSession, dispatch, onClose)`

F2 pauses any run and asks for the PIN; the first use sets it. The page shows games, money in, money paid out, net and win rate, for today and all time. It has the difficulty choice ("applies to the next run"), "Void current run" with a confirmation, and "Export CSV". It works by keyboard and closes with Escape.

- [ ] **Step 1:** Write failing tests for the three pure functions, including `wrong PIN is rejected` and `PINs of 3 digits, 9 digits or letters are invalid`.
- [ ] **Step 2:** Implement. Run `npm test`. Expected: PASS.
- [ ] **Step 3:** In Edge, set a PIN, play one losing run, and confirm the page shows 1 game, ₱5 in, ₱0 out. Void a second run and confirm the totals do not change.
- [ ] **Step 4:** Write `README.md` for the operator: starting Laragon, the F keys, controller buttons, the payout table, changing difficulty, exporting records before clearing browser data, how to reset a forgotten PIN, and the reminder to check local rules on cash prizes.
- [ ] **Step 5:** Commit "add operator page and guide".
