# Modular Family Games

Jeopardy and Family Feud for family game night, played on one shared screen with your own questions. It runs in your browser: nothing to install, no account, and no internet needed once you have the files.

## Start playing

1. Download the project (on GitHub: **Code**, then **Download ZIP**) and unzip it.
2. Double-click `index.html`.
3. Pick a game, then choose a question file from that game's folder in `decks`.
4. Set the number of teams (2 to 8), name them, and press **Start game**.

**Settings** on the home screen changes the theme: Minecraft, Fortnite or Five Nights at Freddy's.

One person should be the host, who runs the screen and decides whether answers are right. Games aren't saved, so refreshing or closing the page ends the game. There's no undo.

## Jeopardy

1. The highlighted team picks a card. Its question opens, with that team's name at the top left.
2. The host presses:
   - **Correct:** the team gets the points.
   - **Wrong:** the next team can steal. No points are lost, and each team gets one try.
   - **Reveal:** shows the answer to everyone, which ends stealing. Then press **Correct** or **Close card, no points**.
3. If every team misses, the card goes back to the board with a red outline, worth double. It never goes above double.
4. The next pick always goes to the team after the one that picked the card, even after a steal.

The game ends when every card is done, or when you press **End game**. The highest score wins.

The answer stays hidden until you press **Reveal**, so the host should know the answers or have the question file open somewhere else.

## Family Feud

Before you start, the host presses **Host answer sheet**. It opens every answer in a separate window, which can be printed. If the screen is shared on a TV, open or print it before sharing.

1. **Face-off:** one player from each team guesses. Open any answers they get right, then press the name of the team that will play.
2. **Play:** open each answer the team guesses. Its points go in the bank. Press **Strike** for a wrong guess.
3. **Steal:** after 3 strikes, each other team gets one guess, in order. A right guess wins the whole bank. If they all miss, the team that was playing keeps it.
4. Finding every answer wins the bank straight away.
5. When a round is over you can open the answers nobody found, for no points.

After the last round, the highest score wins.

## Timer

Both games have a timer that starts at 1:00. **−15s** and **+15s** change the time, **Start** and **Stop** run and pause it, and **Reset** puts it back to 1:00. It resets by itself when another team gets to steal. Running out of time doesn't end a turn; the host decides.

## Make your own decks

A deck is a text file ending in `.json`. The easiest way to make one:

1. Copy a sample from `decks/jeopardy` or `decks/family-feud`, and keep the copy in the same folder.
2. Open it in a text editor and change the words between the quotes.
3. Choose it in the game. If something is wrong, the game says what and where, such as "Category 2 (Space), clue 1: the answer is missing."

### Jeopardy deck

```json
{
  "$schema": "./jeopardy.schema.json",
  "game": "jeopardy",
  "title": "Family Night",
  "categories": [
    {
      "name": "Animals",
      "clues": [
        { "question": "This is the tallest animal on land.", "answer": "Giraffe", "points": 100 },
        { "question": "A baby kangaroo is called this.", "answer": "Joey", "points": 200 }
      ]
    },
    {
      "name": "Space",
      "clues": [
        { "question": "This is the closest planet to the Sun.", "answer": "Mercury", "points": 100 },
        { "question": "This is the largest planet in our solar system.", "answer": "Jupiter", "points": 200 }
      ]
    }
  ]
}
```

- 2 to 6 categories, each with 1 to 5 clues
- Points from 1 to 10,000. The game works out double points itself.
- Longest text: category name 40 characters, question 400, answer 200

### Family Feud deck

```json
{
  "$schema": "./family-feud.schema.json",
  "game": "family-feud",
  "title": "Family Survey",
  "rounds": [
    {
      "question": "Name something you find in a kitchen.",
      "answers": [
        { "text": "Fridge", "points": 40 },
        { "text": "Oven", "points": 30 },
        { "text": "Sink", "points": 20 }
      ]
    }
  ]
}
```

- 1 to 10 rounds, each with 3 to 8 answers
- Points from 1 to 1,000. Answers can be in any order; the game puts the highest first.
- Longest text: question 200 characters, answer 60

### If the file won't load

- Put a comma between items, but not after the last one.
- Put text in quotes, and write points as plain numbers: `100`, not `"100"`.
- To use a quote mark inside text, write `\"`.
- `title` and `description` are optional. The game shows the title, but not the description.
- Don't add other fields; the game rejects ones it doesn't know, which catches typos.

The `$schema` line is optional. With it, editors such as VS Code suggest fields and underline mistakes as you type.

## For developers

Plain HTML, CSS and JavaScript, with no build step or packages. Each game has its own folder in `src/games`, `decks` and `tests`; code both games share is in `src`. To run the tests, with Node.js 22 or newer:

```
node --test "tests/**/*.test.js"
```

This is a fan-made project, not connected to or endorsed by the owners of Jeopardy!, Family Feud, Minecraft, Fortnite or Five Nights at Freddy's.
