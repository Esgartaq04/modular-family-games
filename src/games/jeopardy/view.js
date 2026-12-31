globalThis.MFG ??= {};

// Registers Jeopardy with the shell.
{
  const summarize = ({ categories }) => {
    const clues = categories.reduce((total, category) => total + category.clues.length, 0);
    return `${categories.length} categories, ${clues} clues`;
  };

  const mount = (root, { deck, teamNames, onExit }) => {
    const { el, jeopardy, kit } = globalThis.MFG;
    const { createGame, openClue, correct, miss, reveal, closeCard, nextTeam, isOver } = jeopardy;
    const { button, once, noHeldEnter, timer, warnOnLeave } = kit;
    const title = deck.title || 'Jeopardy';
    let state;

    const focusHeading = () => root.querySelector('h1').focus();

    const showResults = () => kit.showResults(root, { teams: state.teams, onAgain: start, onExit });

    const showBoard = () => {
      const scores = el('div', { className: 'scores', tabIndex: -1 }, ...state.teams.map(({ name, score }, i) => el('div',
        { className: i === state.control ? 'score on' : 'score' },
        name,
        el('b', {}, String(score)),
        el('div', { className: 'tag' }, i === state.control ? 'Picks the next card' : ''),
      )));
      scores.setAttribute('role', 'group');
      scores.setAttribute('aria-label', 'Scores');

      const board = el('div', { className: 'board' });
      const columns = deck.categories.length;
      board.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
      board.style.minWidth = `${columns * 132}px`;
      deck.categories.forEach(({ name, clues }, column) => {
        const head = el('h2', { className: 'cat' }, name);
        head.style.gridArea = `1 / ${column + 1}`;
        board.append(head);
        clues.forEach((clue, row) => {
          const { status, basePoints, currentPoints } = state.cards[column][row];
          const done = status === 'completed';
          const doubled = status === 'failed_double';
          const card = el('button', {
            type: 'button',
            id: `card-${column}-${row}`,
            className: `card${done ? ' done' : ''}${doubled ? ' failed' : ''}`,
            disabled: done,
            ariaLabel: `${name}, ${currentPoints} points${doubled ? ', double value' : ''}${done ? ', done' : ''}`,
            onclick: once(() => showClue(column, row)),
            onkeydown: noHeldEnter,
          }, ...done ? ['Done'] : [
            ...doubled ? [el('span', { className: 'x2' }, '2×')] : [],
            el('span', { className: 'value' }, String(currentPoints)),
            ...doubled ? [el('small', {}, `was ${basePoints}`)] : [],
          ]);
          card.style.gridArea = `${row + 2} / ${column + 1}`;
          board.append(card);
        });
      });

      const scrolled = root.querySelector('.scroll')?.scrollLeft ?? 0;
      root.replaceChildren(
        el('div', { className: 'row between' },
          el('h1', { tabIndex: -1 }, title),
          button('End game', () => {
            if (confirm('End the game now?')) showResults();
          }, 'plain'),
        ),
        scores,
        el('div', { className: 'scroll jeopardy' }, board),
      );
      root.querySelector('.scroll').scrollLeft = scrolled;
    };

    const showClue = (column, row) => {
      state = openClue(state, column, row);
      if (!state.clue) return;
      const { name, clues } = deck.categories[column];
      const { question, answer } = clues[row];
      const card = state.cards[column][row];

      // The nodes stay put and only their contents change, so focus stays where it was.
      const responder = el('p', { id: 'clue-team', className: 'responder' });
      const countdown = timer();
      countdown.classList.add('panel');
      const answerBox = el('div', { tabIndex: -1 });
      const steal = el('div', {});
      const announce = el('p', { className: 'sr' });
      announce.setAttribute('role', 'status');

      const act = (action) => () => {
        const before = state.clue;
        state = action(state);
        if (!state.clue) {
          dialog.remove();
          if (isOver(state)) {
            showResults();
            return;
          }
          showBoard();
          const used = root.querySelector(`#card-${column}-${row}`);
          if (used.disabled) root.querySelector('.scores').focus();
          else used.focus({ preventScroll: true }); // or a half-shown column jumps
          return;
        }
        paint();
        if (state.clue.activeResponder !== before.activeResponder) {
          countdown.reset();
          announce.textContent = `${state.teams[state.clue.activeResponder].name} is stealing now.`;
        }
        if (state.clue.revealed) answerBox.focus();
      };
      const right = button('', act(correct));
      const wrong = button('', act(miss), 'plain');
      const show = button('Reveal', act(reveal), 'plain');
      show.ariaLabel = 'Reveal answer';
      const close = button('Close card, no points', act(closeCard), 'plain');

      const paint = () => {
        const { originTeam, activeResponder, attemptCount, revealed } = state.clue;
        const count = state.teams.length;
        const next = nextTeam(state);
        const team = state.teams[activeResponder].name;
        responder.textContent = team;
        // Turn order starts with the team that picked; those after this turn can still steal.
        const queue = state.teams.map((_, turn) => state.teams[(originTeam + turn) % count].name).slice(attemptCount + 1);
        steal.replaceChildren(...queue.length
          ? [el('p', {}, 'Next to steal:'), el('ol', { className: 'steal' }, ...queue.map((name) => el('li', {}, name)))]
          : [el('p', {}, 'No teams left to steal. A miss sends the card back to the board.')]);
        // Before Reveal the answer is nowhere in the page.
        answerBox.className = revealed ? 'answer' : 'answer soft';
        answerBox.replaceChildren(revealed ? el('strong', {}, answer) : 'Answer hidden');
        right.textContent = 'Correct';
        right.ariaLabel = `Correct: ${card.currentPoints} points to ${team}`;
        wrong.textContent = 'Wrong';
        wrong.ariaLabel = next === null ? 'Wrong: nobody got it' : `Wrong: steal to ${state.teams[next].name}`;
        countdown.hidden = steal.hidden = wrong.hidden = show.hidden = revealed;
        close.hidden = !revealed;
      };

      const dialog = el('dialog', { className: 'clue-box jeopardy' },
        el('div', { className: 'panel stack' },
          el('div', { className: 'row between top' },
            responder,
            el('div', { className: 'worth' },
              el('h2', { id: 'clue-title', tabIndex: -1 }, `${name} for ${card.currentPoints}`),
              ...card.status === 'failed_double' ? [el('strong', {}, '2× card')] : [],
            ),
          ),
          el('p', { className: question.length > 150 ? 'clue long' : 'clue' }, question),
          answerBox,
          el('div', { className: 'actions' }, right, wrong, show, close),
          steal,
          announce,
        ),
        countdown);
      dialog.setAttribute('aria-labelledby', 'clue-team clue-title');
      dialog.onkeydown = noHeldEnter;
      // Escape must not lose a turn. Chrome ignores this on a second press, so reopen too.
      dialog.oncancel = (event) => event.preventDefault();
      dialog.onclose = () => {
        if (dialog.isConnected) dialog.showModal();
      };
      paint();
      root.append(dialog);
      dialog.showModal();
    };

    const start = () => {
      state = createGame(deck, teamNames);
      warnOnLeave(true);
      showBoard();
      focusHeading();
    };

    start();
  };

  globalThis.MFG.registerGame({
    id: 'jeopardy',
    title: 'Jeopardy',
    blurb: 'Pick a clue, answer it, or let the next team steal.',
    validate: globalThis.MFG.jeopardy.validate,
    summarize,
    mount,
  });
}
