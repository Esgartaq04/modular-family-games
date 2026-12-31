globalThis.MFG ??= {};
globalThis.MFG.jeopardy ??= {};

// Game rules, no DOM. Actions return a new state, or the same one when not allowed.
{
  const createGame = (deck, teamNames) => ({
    teams: teamNames.map((name) => ({ name, score: 0 })),
    control: 0,
    cards: deck.categories.map(({ clues }) => clues.map(
      ({ points }) => ({ status: 'open', basePoints: points, currentPoints: points }),
    )),
    clue: null,
  });

  const openClue = (state, categoryIndex, clueIndex) => {
    const card = state.cards[categoryIndex]?.[clueIndex];
    if (state.clue || !card || card.status === 'completed') return state;
    const clue = {
      categoryIndex, clueIndex,
      originTeam: state.control, activeResponder: state.control, attemptCount: 0, revealed: false,
    };
    return { ...structuredClone(state), clue };
  };

  const nextTeam = ({ clue, teams }) => {
    if (!clue) return null;
    const next = (clue.activeResponder + 1) % teams.length;
    return next === clue.originTeam ? null : next;
  };

  const cardOf = ({ cards, clue }) => cards[clue.categoryIndex][clue.clueIndex];
  const afterOrigin = ({ clue, teams }) => (clue.originTeam + 1) % teams.length;

  // Copy the state, let `change` edit the copy, and close the clue.
  const endClue = (state, change) => {
    const next = structuredClone(state);
    change(next, cardOf(next));
    next.clue = null;
    return next;
  };

  const correct = (state) => !state.clue ? state : endClue(state, (next, card) => {
    next.teams[next.clue.activeResponder].score += card.currentPoints;
    next.control = next.clue.activeResponder;
    card.status = 'completed';
  });

  const miss = (state) => {
    if (!state.clue || state.clue.revealed) return state;
    const responder = nextTeam(state);
    if (responder === null) {
      return endClue(state, (next, card) => {
        card.status = 'failed_double';
        card.currentPoints = 2 * card.basePoints;
        next.control = afterOrigin(next);
      });
    }
    const next = structuredClone(state);
    next.clue.activeResponder = responder;
    next.clue.attemptCount += 1;
    return next;
  };

  const reveal = (state) => {
    if (!state.clue || state.clue.revealed) return state;
    const next = structuredClone(state);
    next.clue.revealed = true;
    return next;
  };

  const closeCard = (state) => !state.clue?.revealed ? state : endClue(state, (next, card) => {
    card.status = 'completed';
    next.control = afterOrigin(next);
  });

  const isOver = (state) => state.cards.flat().every((card) => card.status === 'completed');

  const winners = ({ teams }) => {
    const best = Math.max(...teams.map((team) => team.score));
    return teams.filter((team) => team.score === best).map((team) => team.name);
  };

  Object.assign(globalThis.MFG.jeopardy, {
    createGame, openClue, correct, miss, reveal, closeCard, nextTeam, isOver, winners,
  });
}
