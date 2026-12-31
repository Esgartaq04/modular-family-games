globalThis.MFG ??= {};

// Registers Family Feud with the shell.
{
  const summarize = ({ rounds }) => {
    const answers = rounds.reduce((total, round) => total + round.answers.length, 0);
    return `${rounds.length} ${rounds.length === 1 ? 'round' : 'rounds'}, ${answers} answers`;
  };

  const SHEET_STYLE = `
    :root { color-scheme: light; }
    body { background: #fff; color: #000; font: 17px/1.4 sans-serif; max-width: 40em; margin: auto; padding: 20px; overflow-wrap: anywhere; }
    section { break-inside: avoid; }
    button { font: inherit; padding: 8px 20px; }
    @media print { button { display: none; } }
  `;

  // A second window for the host: the only place hidden answers can be read.
  // The window is named, so pressing again reuses it. False when the browser blocks it.
  const openSheet = (deck, title) => {
    const sheet = window.open('', 'family-feud-answers', 'width=640,height=800');
    if (!sheet) return false;
    const doc = sheet.document;
    const make = (tag, ...children) => {
      const node = doc.createElement(tag);
      node.append(...children);
      return node;
    };
    doc.documentElement.lang = 'en';
    doc.head.replaceChildren(
      Object.assign(make('meta'), { name: 'viewport', content: 'width=device-width, initial-scale=1' }),
      make('style', SHEET_STYLE),
    );
    doc.title = `${title}: host answer sheet`;
    doc.body.replaceChildren(
      make('h1', `${title}: host answer sheet`),
      Object.assign(make('button', 'Print'), { type: 'button', onclick: () => sheet.print() }),
      ...deck.rounds.map((round, i) => make('section',
        make('h2', `Round ${i + 1}`),
        make('p', round.question),
        make('ol', ...globalThis.MFG.familyFeud.boardAnswers(round).map(
          ({ text, points }) => make('li', `${text} `, make('strong', `(${points})`)))),
      )),
    );
    sheet.focus();
    return true;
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
      const countdown = kit.timer();
      const board = el('ol', { className: 'board' });
      const phaseText = el('p', {});
      phaseText.setAttribute('role', 'status');

      const blocked = el('div', {});
      blocked.setAttribute('role', 'alert');
      const sheetButton = button('Host answer sheet', () => blocked.replaceChildren(...openSheet(deck, title) ? [] : [
        el('p', { className: 'msg' }, 'Your browser blocked the answer sheet. Allow pop-ups for this page and try again.'),
      ]), 'plain');
      sheetButton.ariaLabel = 'Host answer sheet (opens a new window)';

      const showResults = () => kit.showResults(root, { teams: state.teams, onAgain: start, onExit });

      // A new phase puts new buttons on screen; focus leaves them, so another Enter can't press one.
      const act = (next) => {
        const before = state.phase;
        state = next;
        paint();
        if (state.phase === 'steal') countdown.reset(); // each stealing team gets a full minute
        if (state.phase !== before) scores.focus({ preventScroll: true });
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
          ? el('li', { className: 'shown', tabIndex: -1 }, el('span', {}, `${i + 1}.`), el('span', {}, text), el('strong', {}, String(points)))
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
            sheetButton,
            button('End game', () => {
              if (confirm('End the game now?')) showResults();
            }, 'plain'),
          ),
        ),
        blocked,
        roundLine,
        question,
        el('div', { className: 'desk' },
          el('div', {},
            scores,
            el('div', { className: 'row between' },
              el('p', { className: 'bank' }, 'Bank ', bank),
              el('div', { className: 'row' }, marks, strikeCount),
            ),
            el('div', { className: 'panel stack' }, phaseText, el('div', { className: 'row' }, teamButtons, miss, onward)),
          ),
          countdown,
        ),
        board,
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
    validate: globalThis.MFG.familyFeud.validate,
    summarize,
    defaultTeams: 2,
    mount,
  });
}
