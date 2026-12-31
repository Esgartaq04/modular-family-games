globalThis.MFG ??= {};

// Reading an uploaded deck and naming teams. No DOM; the screen is in shell.js.
{
  const BAD_JSON = 'This file isn\'t valid JSON. Check for a missing comma, quote or bracket.';

  const readDeck = (text, game) => {
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return { deck: null, errors: [BAD_JSON] };
    }
    const errors = game.validate(data);
    return { deck: errors.length ? null : data, errors };
  };

  const resizeTeams = (names, count) => Array.from(
    { length: Math.min(8, Math.max(2, count)) },
    (_, i) => names[i] ?? `Team ${i + 1}`,
  );

  const finalNames = (names) => names.map((name, i) => name.trim() || `Team ${i + 1}`);

  Object.assign(globalThis.MFG, { readDeck, resizeTeams, finalNames });
}
