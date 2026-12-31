globalThis.MFG ??= {};

// Screen pieces every game needs. `MFG.el` is read on use: the shell that defines it loads last.
{
  // One shared function, so turning it on again never stacks listeners.
  const warn = (event) => {
    event.preventDefault();
    event.returnValue = '';
  };
  const warnOnLeave = (on) => {
    if (on) addEventListener('beforeunload', warn);
    else removeEventListener('beforeunload', warn);
  };

  // Accidental repeats: the second click of a double click lands on whatever was just drawn,
  // and a held Enter keeps clicking whatever has focus.
  const once = (action) => (event) => {
    if (event.detail <= 1) action();
  };
  const noHeldEnter = (event) => {
    if (event.repeat && event.key === 'Enter') event.preventDefault();
  };

  const button = (text, onclick, extra = '') => globalThis.MFG.el('button', { type: 'button', className: `btn ${extra}`, onclick: once(onclick) }, text);

  const winners = (teams) => {
    const best = Math.max(...teams.map((team) => team.score));
    return teams.filter((team) => team.score === best).map((team) => team.name);
  };

  const showResults = (root, { teams, onAgain, onExit }) => {
    const { el } = globalThis.MFG;
    warnOnLeave(false);
    const names = winners(teams);
    const ranked = [...teams].sort((a, b) => b.score - a.score);
    // British list style: "A, B and C".
    const list = new Intl.ListFormat('en-GB').format(names);
    root.replaceChildren(
      el('h1', { tabIndex: -1, className: 'masthead' }, names.length === 1 ? `Winner: ${list}` : `It's a tie: ${list}`),
      el('div', { className: 'panel stack setup' },
        el('ol', { className: 'results' }, ...ranked.map(({ name, score }) => el('li',
          { value: ranked.findIndex((team) => team.score === score) + 1 }, // tied teams share a place
          el('div', {}, el('span', {}, name), el('strong', {}, String(score))),
        ))),
        el('div', { className: 'row' }, button('Play again', onAgain), button('Home', onExit, 'plain')),
      ),
    );
    root.querySelector('h1').focus();
  };

  globalThis.MFG.kit = { button, once, noHeldEnter, warnOnLeave, winners, showResults };
}
