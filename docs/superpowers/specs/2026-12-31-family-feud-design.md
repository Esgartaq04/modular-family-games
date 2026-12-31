# Family Feud (Phase 2)

Status: the user asked for this to be built directly. Every rule here is the builder's call, stated to the user before building.

## Intent

A family plays Family Feud on one shared screen with their own survey files, inside the existing shell. A host runs the screen.

## Deck

`decks/family-feud/family-feud.schema.json` (Draft 2020-12). No unknown fields. Text can't be blank.

- `$schema` (optional string), `game` (`"family-feud"`), `title` (optional, 80), `description` (optional, 300)
- `rounds`: 1 to 10, each `{ question (200), answers }`
- `answers`: 3 to 8, each `{ text (60), points }`, points a whole number from 1 to 1000

Answers may be in any order in the file. The game shows them highest points first, ties in file order.

## Rules

A round moves through these phases:

1. **faceoff:** the host opens any answers given in the face-off, and their points go in the bank. The host then picks the team that plays. If every answer is already open, that team wins the round at once.
2. **play:** opening an answer adds its points to the bank. Opening the last one wins the bank. A wrong guess is a strike. The third strike starts the steal.
3. **steal:** the other teams get one guess each, in circular order from the playing team. Opening an answer adds its points and that team wins the whole bank. When every other team has missed, the playing team wins the bank.
4. **roundOver:** the host can open the answers still hidden, for no points, then move on.

After the last round the results screen shows the highest score as the winner, or a tie.

## Screens

- **Setup:** the shared screen, starting at 2 teams for this game and 4 for others.
- **Game:** round number, question, scores, bank, numbered answers, strikes, and the controls for the current phase. Hidden answers are nowhere in this page.
- **Host answer sheet:** a separate window listing every round's answers in board order, printable. It is needed because the host must know which answer a guess matches.
- **Results:** the same screen Jeopardy uses.

## Modularity

Pieces both games need move out of Jeopardy into shared files. Files in `src/` outside `src/games/` still name no game.

## Out of scope

Fast Money, double and triple rounds (use bigger points in the file), buzzers, matching typed guesses, undo, saving a game, sounds.
