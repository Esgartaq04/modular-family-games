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

  // A countdown the host controls. It never affects the game, and stops itself once off the page.
  const timer = () => {
    const { el } = globalThis.MFG;
    let left = 60; // seconds
    let endsAt = 0;
    let ticking = null;
    const clock = el('strong', { className: 'clock' });
    const announce = el('span', { className: 'sr' });
    announce.setAttribute('role', 'status');

    const paint = () => {
      clock.textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Time\'s up!';
      announce.textContent = left ? '' : 'Time\'s up!';
      toggle.textContent = ticking ? 'Stop' : 'Start';
    };
    const stop = () => {
      clearInterval(ticking);
      ticking = null;
    };
    const set = (seconds) => {
      left = seconds;
      endsAt = Date.now() + left * 1000;
      paint();
    };
    const reset = () => {
      stop();
      set(60);
    };
    // Reads the clock rather than counting ticks, which browsers slow down in background tabs.
    const tick = () => {
      left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      if (!left || !node.isConnected) stop();
      paint();
    };

    const toggle = button('', () => {
      if (ticking) stop();
      else {
        set(left || 60);
        ticking = setInterval(tick, 250);
      }
      paint();
    });
    // Not `button`: quick repeated presses should all count here.
    const step = (text, ariaLabel, by) => el('button', {
      type: 'button',
      className: 'btn plain',
      ariaLabel,
      onclick: () => { if (left + by > 0) set(left + by); },
    }, text);
    const node = el('div', { className: 'panel timer' },
      step('−15s', '15 seconds less', -15),
      clock,
      step('+15s', '15 seconds more', 15),
      toggle,
      button('Reset', reset, 'plain'),
      announce,
    );
    node.setAttribute('role', 'group');
    node.setAttribute('aria-label', 'Timer');
    node.reset = reset; // for games to call when another team gets its chance
    paint();
    return node;
  };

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

  globalThis.MFG.kit = { button, once, noHeldEnter, warnOnLeave, timer, winners, showResults };
}
