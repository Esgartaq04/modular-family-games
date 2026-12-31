globalThis.MFG ??= {};
globalThis.MFG.familyFeud ??= {};

// Game rules, no DOM. Actions return a new state, or the same one when not allowed.
{
  // sort is stable, so ties stay in file order
  const boardAnswers = (round) => round.answers
    .map(({ text, points }) => ({ text, points }))
    .sort((a, b) => b.points - a.points);

  const startRound = (deck, roundIndex) => ({
    roundIndex,
    roundCount: deck.rounds.length,
    phase: 'faceoff',
    answers: boardAnswers(deck.rounds[roundIndex]).map((answer) => ({ ...answer, open: false })),
    playingTeam: null,
    activeTeam: null,
    roundWinner: null,
    strikes: 0,
    bank: 0,
  });

  const createGame = (deck, teamNames) => ({
    teams: teamNames.map((name) => ({ name, score: 0 })),
    ...startRound(deck, 0),
  });

  const allOpen = (state) => state.answers.every((answer) => answer.open);

  // Edits `state`, so only pass it a copy.
  const winBank = (state, teamIndex) => {
    state.teams[teamIndex].score += state.bank;
    state.roundWinner = teamIndex;
    state.phase = 'roundOver';
  };

  const chooseTeam = (state, teamIndex) => {
    if (state.phase !== 'faceoff' || !state.teams[teamIndex]) return state;
    const next = { ...structuredClone(state), phase: 'play', playingTeam: teamIndex, activeTeam: teamIndex };
    if (allOpen(next)) winBank(next, teamIndex);
    return next;
  };

  const openAnswer = (state, answerIndex) => {
    if (state.answers[answerIndex]?.open !== false) return state;
    const next = structuredClone(state);
    const answer = next.answers[answerIndex];
    answer.open = true;
    if (next.phase === 'roundOver') return next;
    next.bank += answer.points;
    if (next.phase === 'steal') winBank(next, next.activeTeam);
    else if (next.phase === 'play' && allOpen(next)) winBank(next, next.playingTeam);
    return next;
  };

  const strike = (state) => {
    if (state.phase !== 'play' && state.phase !== 'steal') return state;
    const next = structuredClone(state);
    const following = (next.activeTeam + 1) % next.teams.length;
    if (next.phase === 'play') {
      next.strikes += 1;
      if (next.strikes === 3) Object.assign(next, { phase: 'steal', activeTeam: following });
    } else if (following === next.playingTeam) {
      winBank(next, next.playingTeam);
    } else {
      next.activeTeam = following;
    }
    return next;
  };

  const isLastRound = (state) => state.roundIndex === state.roundCount - 1;

  const nextRound = (state, deck) => state.phase !== 'roundOver' || isLastRound(state) ? state : {
    teams: structuredClone(state.teams),
    ...startRound(deck, state.roundIndex + 1),
  };

  Object.assign(globalThis.MFG.familyFeud, {
    createGame, boardAnswers, chooseTeam, openAnswer, strike, nextRound, isLastRound,
  });
}
