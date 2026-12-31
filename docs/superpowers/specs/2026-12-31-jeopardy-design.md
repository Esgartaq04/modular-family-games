# Modular Family Games, Phase 1: Jeopardy

Status: schema, mockup and rules approved 2026-12-31. Items marked **(call)** are builder's choices, not yet reviewed.

## Intent

A family plays Jeopardy on one shared screen with their own question files. It runs entirely in the browser, offline, with no backend. Family Feud plugs into the same shell and has its own spec, `2026-12-31-family-feud-design.md`.

Approved references, which this document does not repeat:

- `decks/jeopardy/jeopardy.schema.json`: the upload format
- `docs/design/sample-deck.json`: a minimal valid deck
- `docs/design/ui-mockup.html`: the Jeopardy screens, their copy, and the CSS properties for all three themes. It predates the current clue card and Family Feud; where they differ, this document and the Family Feud spec apply.

## Screens

1. **Home:** Jeopardy card, Family Feud card, Settings drawer with the theme choice (Minecraft, Fortnite, Five Nights at Freddy's). The theme is saved in `localStorage`.
2. **Setup:** upload a `.json` file, see readable errors, choose 2 to 8 teams with editable names. Start stays disabled until a valid file is loaded.
3. **Board:** categories, cards, live scores, the team in control, an End game button.
4. **Clue:** the team answering now at the top left, category and points (and `2× card`) at the top right; question and answer; Correct, Wrong and Reveal side by side (after Reveal: Correct and Close card); at the bottom, the teams still to steal, in turn order.
5. **Results (call):** final scores and winner or tie, reached when every card is completed or from End game.

## Rules

State fields: `originTeam`, `activeResponder`, `attemptCount`, and per card `{ status: "open" | "failed_double" | "completed", basePoints, currentPoints }`.

- Team 1 picks first. The team in control picks, and becomes `originTeam`.
- **Correct:** the responder gains `currentPoints`, the card is `completed`.
- **Turns rotate:** after every clue, however it ends, control passes to the team after `originTeam`, even when another team stole it.
- **Wrong:** no points lost. The next team, `(activeResponder + 1) % totalTeams`, may steal. Each team gets one try.
- **Everyone misses:** when the next team would be `originTeam`, the card becomes `failed_double` with `currentPoints = 2 * basePoints`, red outline, still playable. The answer stays hidden.
- **A 2x card fails again:** it stays at 2x. It never doubles further.
- **Reveal:** removes the steal option. Only Correct or "Close card, no points" remain.
- **Close card (call):** the card is `completed`, nobody scores.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **Plain scripts, no build (call)** | Opens by double-clicking `index.html`, no dependencies. No type checking. |
| ES modules, no build | Cleaner imports, but browsers block modules on `file://`, so the family would need a local server. |
| React or similar with a bundler | Familiar, but adds a toolchain for about four screens. |

## Out of scope

Daily Double, Final Jeopardy, saving a game in progress, undo, a deck editor, sounds.
