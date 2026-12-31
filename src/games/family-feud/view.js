globalThis.MFG ??= {};

// Registers Family Feud with the shell.
{
  const summarize = ({ rounds }) => {
    const answers = rounds.reduce((total, round) => total + round.answers.length, 0);
    return `${rounds.length} ${rounds.length === 1 ? 'round' : 'rounds'}, ${answers} answers`;
  };

  globalThis.MFG.registerGame({
    id: 'family-feud',
    title: 'Family Feud',
    blurb: 'Guess the most popular answers.',
    ready: false,
    validate: globalThis.MFG.familyFeud.validate,
    summarize,
    defaultTeams: 2,
  });
}
