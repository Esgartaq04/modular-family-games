globalThis.MFG ??= {};

// Games add themselves here; the shell knows them only through this list.
{
  const games = [];
  const registerGame = (game) => { games.push(game); };

  Object.assign(globalThis.MFG, { games, registerGame });
}
