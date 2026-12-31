globalThis.MFG ??= {};

// Registers Family Feud with the shell.
{
  const summarize = ({ rounds }) => {
    const answers = rounds.reduce((total, round) => total + round.answers.length, 0);
    return `${rounds.length} ${rounds.length === 1 ? 'round' : 'rounds'}, ${answers} answers`;
  };

  const mount = (root, { deck, teamNames, onExit }) => {
    const { el, familyFeud, kit } = globalThis.MFG;
    const { createGame, chooseTeam, openAnswer, strike, nextRound, isLastRound } = familyFeud;
    const { button, noHeldEnter, warnOnLeave } = kit;
    const title = deck.title || 'Family Feud';
    let state;

    const start = () => {
      state = createGame(deck, teamNames);

      // These stay put and paint() changes their contents, so live regions announce and focus stays.
      const heading = el('h1', { tabIndex: -1 }, title);
      const roundLine = el('p', {});
      const question = el('p', { className: 'question' });
      const scores = el('div', { className: 'scores', tabIndex: -1 });
      scores.setAttribute('role', 'group');
      scores.setAttribute('aria-label', 'Scores');
      const bank = el('b', {});
      const marks = el('span', { className: 'marks', ariaHidden: 'true' });
      const strikeCount = el('span', {});
      strikeCount.setAttribute('role', 'status');
      const board = el('ol', { className: 'board' });
      const phaseText = el('p', {});
      phaseText.setAttribute('role', 'status');

      const showResults = () => kit.showResults(root, { teams: state.teams, onAgain: start, onExit });

      // A new phase puts new buttons on screen; focus leaves them, so another Enter can't press one.
      const act = (next) => {
        const before = state.phase;
        state = next;
        paint();
        if (state.phase !== before) scores.focus();
      };
      const open = (i) => {
        state = openAnswer(state, i);
        paint();
        board.children[i].focus();
      };

      const teamButtons = el('div', { className: 'row' },
        ...teamNames.map((name, i) => button(name, () => act(chooseTeam(state, i)))));
      // One node for Strike and Wrong, so the second click of a double click is ignored.
      const miss = button('', () => act(strike(state)));
      const onward = button('', () => {
        if (isLastRound(state)) {
          showResults();
          return;
        }
        state = nextRound(state, deck);
        paint();
        heading.focus();
      });

      const paint = () => {
        const { teams, phase, activeTeam, roundWinner, answers, strikes } = state;
        const over = phase === 'roundOver';
        roundLine.textContent = `Round ${state.roundIndex + 1} of ${state.roundCount}`;
        question.textContent = deck.rounds[state.roundIndex].question;
        const lit = over ? roundWinner : activeTeam;
        const tag = { play: 'Playing', steal: 'Stealing now', roundOver: 'Won the round' }[phase];
        scores.replaceChildren(...teams.map(({ name, score }, i) => el('div',
          { className: i === lit ? 'score on' : 'score' },
          name,
          el('b', {}, String(score)),
          el('div', { className: 'tag' }, i === lit ? tag : ''),
        )));
        bank.textContent = state.bank;
        marks.replaceChildren(...[0, 1, 2].map((i) => i < strikes ? el('i', { className: 'struck' }, '✕') : el('i')));
        strikeCount.textContent = `${strikes} of 3 strikes`;

        // Two columns filled downwards. A hidden answer's text and points stay out of the page.
        board.style.setProperty('--rows', Math.ceil(answers.length / 2));
        board.replaceChildren(...answers.map(({ text, points, open: shown }, i) => shown
          ? el('li', { className: 'shown', tabIndex: -1 }, el('span', {}, `${i + 1}. ${text}`), el('strong', {}, String(points)))
          : el('li', {}, button(`Open answer ${i + 1}`, () => open(i), 'card'))));

        const active = teams[activeTeam]?.name;
        phaseText.textContent = {
          faceoff: 'Face-off: open any answers given, then pick the team that plays.',
          play: `${active} is playing.`,
          steal: `${active} gets one guess to steal ${state.bank} points.`,
          roundOver: `${teams[roundWinner]?.name} wins ${state.bank} points.`,
        }[phase];
        teamButtons.hidden = phase !== 'faceoff';
        miss.hidden = phase !== 'play' && phase !== 'steal';
        miss.textContent = phase === 'steal' ? 'Wrong' : 'Strike';
        onward.hidden = !over;
        onward.textContent = isLastRound(state) ? 'See results' : 'Next round';
      };

      paint();
      // The second click of a double click would still focus whatever was just drawn there.
      const keepFocus = (event) => {
        if (event.detail > 1) event.preventDefault();
      };
      root.replaceChildren(el('div', { className: 'feud', onkeydown: noHeldEnter, onmousedown: keepFocus },
        el('div', { className: 'row between' },
          heading,
          el('div', { className: 'row' },
            button('End game', () => {
              if (confirm('End the game now?')) showResults();
            }, 'plain'),
          ),
        ),
        roundLine,
        question,
        scores,
        el('div', { className: 'row between' },
          el('p', { className: 'bank' }, 'Bank ', bank),
          el('div', { className: 'row' }, marks, strikeCount),
        ),
        board,
        el('div', { className: 'panel stack' }, phaseText, el('div', { className: 'row' }, teamButtons, miss, onward)),
      ));
      warnOnLeave(true);
      heading.focus();
    };

    start();
  };

  globalThis.MFG.registerGame({
    id: 'family-feud',
    title: 'Family Feud',
    blurb: 'Guess the most popular answers.',
    ready: true,
    validate: globalThis.MFG.familyFeud.validate,
    summarize,
    defaultTeams: 2,
    mount,
  });
}
