# Family Feud Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Family Feud, playable from an uploaded survey file inside the existing shell.

**Architecture:** Same shape as Jeopardy: a validator, a DOM-free state machine and a view, registered with the shell. Code both games need moves into two shared files first.

**Tech Stack:** HTML, CSS, JavaScript, `node:test`. No packages.

**Spec:** `docs/superpowers/specs/2026-12-31-family-feud-design.md`

## Global Constraints

- Opens by double-clicking `index.html`: no server, build, `fetch`, `type="module"` or external URL. No dependencies, no `package.json`.
- Every script starts with `globalThis.MFG ??= {};` and wraps its private names in a block, so Node tests load it with `require` and no DOM.
- Deck text and team names reach any page only through `textContent`, `append` or `value`, never `innerHTML` or `document.write`.
- Files in `src/` outside `src/games/` name no game, in code, comments or CSS.
- Colors, borders and fonts come from the variables in `src/themes.css`; no new theme variables. Red (`--danger`) is only for failures: strikes and failed cards.
- Jeopardy must look and behave exactly as before.
- Commit each time something works, with tests green: at least once per task, more often when a task has separate working parts.
- Run all tests with `node --test "tests/**/*.test.js"`.

## Review Focus

1. The host double-clicks Strike or an answer: it counts once, and never presses what appears underneath (Task 4).
2. All answers are opened during the face-off: the round still ends properly (Task 3).
3. The browser blocks the host sheet window: the host is told, and the game carries on (Task 4).
4. A Jeopardy file is uploaded to Family Feud, or the reverse: a clear message (Task 2).
5. A long answer (60 characters) on a phone: it wraps inside its card (Task 4).

## File Map

| File | Responsibility |
|---|---|
| `src/deck-checks.js` | Error wording shared by validators |
| `src/game-kit.js` | Safe buttons, refresh warning, winners, results screen |
| `src/games/family-feud/validate.js`, `state.js`, `view.js`, `family-feud.css` | The game |
| `decks/family-feud/family-feud.schema.json`, `decks/family-feud/family-feud-classic.json`, `decks/family-feud/family-feud-kids.json` | Format and samples |

---

### Task 1: Shared pieces

**Files:** Create `src/deck-checks.js`, `src/game-kit.js`, `tests/game-kit.test.js`. Modify `src/games/jeopardy/validate.js`, `state.js`, `view.js`, `jeopardy.css`, `src/app.css`, `index.html`, and the tests that `require` them.

**Interfaces:**
- Produces:

```js
MFG.checks = {
  isObject(value): boolean,
  textError(value, max, subject): string | null,     // moved unchanged
  unknownKeys(object, known, prefix): string[],
  headerErrors(data, listKey): string[],             // $schema, title (80), description (300), then unknown top-level keys
}
MFG.kit = {
  button(text, onclick, extra = ''): HTMLButtonElement,  // double-click safe, as in Jeopardy's view
  once(action), noHeldEnter(event),
  warnOnLeave(on: boolean): void,                    // adds or removes the one shared beforeunload listener
  winners(teams: { name, score }[]): string[],       // team order; several names mean a tie
  showResults(root, { teams, onAgain, onExit }): void,   // also turns the refresh warning off
}
```

- [ ] **Step 1: Write the failing `winners` tests** in `tests/game-kit.test.js`: a clear lead gives one name, a tie gives both in team order, all on 0 gives everyone.
- [ ] **Step 2: Move `winners`, the button guards, the refresh warning and the results screen** into `game-kit.js`. Jeopardy uses them and drops its own copies, `MFG.jeopardy.winners` included; its two `winners` tests move with it. Run the tests, then commit.
- [ ] **Step 3: Move the shared checks** into `deck-checks.js`. Every existing validator test passes with its assertions unchanged. Run the tests, then commit.
- [ ] **Step 4: Sort the CSS.** `.scores`, `.score`, `.tag`, `.results`, `.sr` and their small-screen rules move to `app.css`. Everything left in `jeopardy.css` is scoped so it can't touch another game (a `jeopardy` class on an element the view creates, not on `#app`, which outlives the game).
- [ ] **Step 5: Check Jeopardy in a browser:** setup, board, a steal, a red 2× card, reveal, results and Play again, in all three themes and at 375px. Compare computed sizes and colors of board, clue and results elements with the previous commit. Commit.

### Task 2: Survey file format

**Files:** Create `src/games/family-feud/validate.js`, `tests/family-feud/validate.test.js`, `decks/family-feud/family-feud.schema.json`, `decks/family-feud/family-feud-classic.json`, `decks/family-feud/family-feud-kids.json`

**Interfaces:**
- Consumes: `MFG.checks`
- Produces: `MFG.familyFeud.validate(data: unknown): string[]` and `MFG.familyFeud.LIMITS = { rounds: [1, 10], answers: [3, 8], points: [1, 1000], question: 200, text: 60 }`

- [ ] **Step 1: Write the schema** exactly as the spec's Deck section says, in the style of `decks/jeopardy/jeopardy.schema.json`, with a one-line `description` on every field.
- [ ] **Step 2: Write the failing tests.** Exact messages, for a valid deck with one change in round 2:

| Change | Expected |
|---|---|
| none; no title; answers out of order | `[]` |
| not an object | `This file isn't a survey deck. It should start with { and contain "rounds".` |
| `game: "jeopardy"`, or no `game` | `This file is for a different game. "game" must be "family-feud".` (the only error) |
| `rounds` missing or not a list | `The list of rounds is missing.` |
| 0 or 11 rounds | `A deck needs 1 to 10 rounds. This one has 11.` |
| a round isn't an object | `Round 2: this isn't a round. It needs a question and answers.` |
| question missing, blank, not text, too long | `Round 2: the question is missing.` and so on, as `textError` words it |
| `answers` missing or not a list | `Round 2: the list of answers is missing.` |
| 2 answers | `Round 2: needs 3 to 8 answers. It has 2.` |
| an answer isn't an object | `Round 2, answer 1: this isn't an answer. It needs text and points.` |
| answer text missing, blank, not text, too long | `Round 2, answer 1: the text is missing.` and so on |
| points missing | `Round 2, answer 1: the points are missing.` |
| points `"30"` or `1.5` | `Round 2, answer 1: points must be a whole number without quotes, like 30.` |
| points 0 or 1001 | `Round 2, answer 1: points must be between 1 and 1000.` |
| unknown key | `"foo" isn't a recognized field.`, prefixed `Round 2: ` or `Round 2, answer 1: ` inside them |

Also test that `LIMITS` equals the numbers in the schema file, that both sample decks are valid, and that Jeopardy's validator rejects a Family Feud deck with its wrong-game message.

- [ ] **Step 3: Implement `validate`.** Run the tests, then commit.
- [ ] **Step 4: Write the two sample decks:** 6 rounds each, 5 to 8 answers a round, points in a round adding up to 100 or less, `"$schema": "./family-feud.schema.json"`. Classic is for all ages, Kids for young children. Each `description` says the survey numbers are made up. Run the tests, then commit.

### Task 3: Game rules

**Files:** Create `src/games/family-feud/state.js`, `tests/family-feud/state.test.js`

**Interfaces:**
- Produces, on `MFG.familyFeud`. Each action returns a new state and never changes its input. An action that isn't allowed in the phase returns the same object.

```js
createGame(deck, teamNames: string[]): State
boardAnswers(round): { text, points }[]          // highest points first, ties in file order; also used by the host sheet
chooseTeam(state, teamIndex): State              // faceoff only
openAnswer(state, answerIndex): State            // any phase; no points in roundOver
strike(state): State                             // play and steal only
nextRound(state, deck): State                    // roundOver only, and not after the last round
isLastRound(state): boolean
// State = {
//   teams: { name, score }[], roundIndex, roundCount,
//   phase: 'faceoff' | 'play' | 'steal' | 'roundOver',
//   answers: { text, points, open }[],
//   playingTeam: number | null, activeTeam: number | null, roundWinner: number | null,
//   strikes: number, bank: number   // bank keeps its value in roundOver, for display
// }
```

- [ ] **Step 1: Write the failing tests** (3 teams; round 1 answers worth 10, 40, 30 in the file):

| Test | Asserts |
|---|---|
| new game | `faceoff`, answers in order 40, 30, 10, all closed, bank 0, `playingTeam` null |
| face-off | opening 40 banks 40 and stays in `faceoff`; `strike` returns the same object |
| choose team 1 | `play`, `playingTeam` and `activeTeam` 1 |
| all open, then choose team 2 | `roundOver`, team 2 has 80 |
| clear the board | opening the last answer: `roundOver`, playing team gets 80, `roundWinner` set |
| three strikes | after 2 still `play`; after 3 `steal`, `activeTeam` is the next team, `strikes` 3 |
| steal works | playing team 1 with 40 banked, team 2 opens 30: team 2 has 70, others 0 |
| steal passes on | team 2 misses: `activeTeam` 0, still `steal` |
| nobody steals | team 0 misses too: `roundOver`, team 1 gets the bank |
| 2 teams | one missed steal ends the round |
| after the round | opening a hidden answer changes no score and no bank |
| next round | scores kept; phase, strikes, bank, teams and answers reset; `roundIndex` 1 |
| last round | `isLastRound` true, `nextRound` returns the same object |
| not allowed | opening an open answer, a bad index, choosing twice, `strike` or `nextRound` in the wrong phase: same object |
| input untouched | `structuredClone` snapshots equal the inputs after every action that takes effect |

- [ ] **Step 2: Run** `node --test tests/family-feud/state.test.js`. Expected: FAIL, cannot find module.
- [ ] **Step 3: Implement**, then run the tests and commit.

### Task 4: Playable game

**Files:** Create `src/games/family-feud/view.js`, `src/games/family-feud/family-feud.css`. Delete `src/games/family-feud.js`. Modify `src/shell.js`, `index.html`, `tests/setup.test.js`

**Interfaces:**
- Consumes: everything above, and `MFG.el`
- Produces: the registered game, `id: 'family-feud'`, blurb `Guess the most popular answers.`, `ready: true`, `defaultTeams: 2`. The shell starts setup at `game.defaultTeams ?? 4`.

- [ ] **Step 1: Write the failing test** that Family Feud's `summarize` gives `"6 rounds, N answers"` for `family-feud-classic.json`, with its real count, and `"1 round, ..."` for one round.
- [ ] **Step 2: Register the game** with `validate`, `summarize` and `defaultTeams`. Run the tests and commit.
- [ ] **Step 3: Build the game screen.**
  - Heading: deck title or "Family Feud". "Round 1 of 6", the question in large type, Host answer sheet and End game buttons (End game asks `confirm("End the game now?")`).
  - Scores use the shared score boxes, with the active team lit and tagged "Playing" or "Stealing now". The bank is shown clearly.
  - Answers are numbered cards, filling down two columns, one column on phones. A hidden card is a button labeled "Open answer 3". Its text and points are not in the page until it is open.
  - Strikes are three large marks, filled in red as they happen, with the text "2 of 3 strikes".
  - Controls and copy by phase:

| Phase | Text | Buttons |
|---|---|---|
| faceoff | `Face-off: open any answers given, then pick the team that plays.` | one per team, the team's name |
| play | `<team> is playing.` | `Strike` |
| steal | `<team> gets one guess to steal <bank> points.` | `Wrong` |
| roundOver | `<team> wins <bank> points.` | `Next round`, or `See results` after the last |

  - The phase text is announced to screen readers. Focus stays usable after every redraw, and keyboard focus never lands where a repeated Enter would add a strike.
  - Turn on the refresh warning while playing.
- [ ] **Step 4: Play a full game in a browser**, then commit.
- [ ] **Step 5: Build the host answer sheet:** `window.open` on the button's click, filled with DOM calls, white background and black text, each round's question and its answers numbered in board order with points, and a Print button. Pressing the button again brings the same window forward. If the window is blocked, show "Your browser blocked the answer sheet. Allow pop-ups for this page and try again." in the game screen. Commit.
- [ ] **Step 6: Check in a browser:** each Review Focus item, 2 and 8 teams, 8 answers of 60 characters, all three themes, 375px, a question holding `<img src=x onerror=alert(1)>` in the game and the host sheet, and a Jeopardy game straight after a Family Feud game. Run all tests and commit.

### Task 5: Jeopardy clue card layout

Requested by the user during the build.

**Files:** Modify `src/games/jeopardy/view.js`, `src/games/jeopardy/jeopardy.css`, `docs/superpowers/specs/2026-12-31-jeopardy-design.md` (Screens, item 4; Rules), `src/games/jeopardy/state.js`, `tests/jeopardy/state.test.js`

**Interfaces:** Consumes Jeopardy's state functions, same signatures. The only rule change is Step 4.

- [ ] **Step 1: Rearrange the open clue**, top to bottom:
  1. Top left: only the team answering now, large, and nothing else about teams. Top right: `Movies for 800`, plus `2× card` when doubled.
  2. The question, then the answer box.
  3. One row, side by side at every width down to 320px: `Correct`, `Wrong`, `Reveal`. After Reveal: `Correct`, `Close card, no points`.
  4. Bottom: the teams that can still steal, in the order they get their turn, as an ordered list with the lead-in `Next to steal:`. Teams that missed leave the list. With nobody left, `No teams left to steal. A miss sends the card back to the board.` After Reveal, nothing.
- [ ] **Step 2: Remove** the old team grid, its labels and its CSS, and the last-team hint.
- [ ] **Step 3: Check in a browser** with 2, 3 and 8 teams, 24-character names, a 400-character question, all three themes, 1280px, 375px and 320px: a steal, a wrap past the last team, a full wrap, a 2× card, reveal and close. Double click, Escape and focus behave as before, and the change of team is still announced. Run all tests and commit.
- [ ] **Step 4: Turns always rotate** (added by the user during this task; overrides "No rule changes" above). In their words: "after one team answers it's the next team's turn, and if a team steals, example it's team 1 turn and team 2 steals, since it was originally team 1 turn it's now team 2 turn even if they got the steal right."
  - After every clue, however it ends, `control` is the team after `originTeam`. A correct answer no longer keeps or takes control. Points are unchanged.
  - **Files:** `src/games/jeopardy/state.js`, `tests/jeopardy/state.test.js`, `docs/superpowers/specs/2026-12-31-jeopardy-design.md` (Rules).
  - Tests first: origin 0 correct on the first try gives control 1; origin 0 stolen by team 1 gives control 1; origin 0 stolen by team 2 gives control 1; the last team as origin wraps to 0; a 2x card won by a steal also gives the team after its origin.
  - Its own commit.
