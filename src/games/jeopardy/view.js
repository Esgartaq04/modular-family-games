globalThis.MFG ??= {};

// Registers Jeopardy with the shell.
{
  const summarize = ({ categories }) => {
    const clues = categories.reduce((total, category) => total + category.clues.length, 0);
    return `${categories.length} categories, ${clues} clues`;
  };

  globalThis.MFG.registerGame({
    id: 'jeopardy',
    title: 'Jeopardy',
    blurb: 'Pick a clue, answer it, or let the next team steal.',
    ready: true,
    validate: globalThis.MFG.jeopardy.validate,
    summarize,
  });
}
