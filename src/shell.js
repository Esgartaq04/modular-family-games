globalThis.MFG ??= {};

// Home, settings and moving between screens. Loaded last: it draws the first screen.
{
  const { MFG } = globalThis;

  const el = (tag, props, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  // Even reading `localStorage` throws when the browser blocks site data.
  let storage = null;
  try {
    storage = localStorage;
  } catch {
    // The theme just isn't remembered.
  }
  document.documentElement.dataset.theme = MFG.loadTheme(storage);

  const app = document.getElementById('app');
  const heading = (text) => el('h1', { tabIndex: -1 }, text);
  const button = (text, onclick, extra = '') => el('button', { type: 'button', className: `btn ${extra}`, onclick }, text);

  // What the screen on show does with a chosen or dropped file, if anything.
  let takeFile = null;
  // Anywhere on the page, or the browser opens a dropped file in place of the app.
  const dragsFiles = (event) => event.dataTransfer.types.includes('Files');
  addEventListener('dragover', (event) => {
    if (dragsFiles(event)) event.preventDefault();
  });
  addEventListener('drop', (event) => {
    if (!dragsFiles(event)) return;
    event.preventDefault();
    const [file] = event.dataTransfer.files;
    if (file) takeFile?.(file);
  });

  const show = (...children) => {
    takeFile = null;
    app.replaceChildren(...children);
    app.querySelector('h1').focus();
  };

  const settingsDialog = () => {
    const current = document.documentElement.dataset.theme;
    const options = MFG.THEMES.map(({ id, name }) => el('label', { className: 'opt' },
      el('input', {
        type: 'radio',
        name: 'theme',
        value: id,
        checked: id === current,
        onchange: () => {
          document.documentElement.dataset.theme = id;
          MFG.saveTheme(storage, id);
        },
      }),
      name,
      el('span', { className: `pal pal-${id}`, ariaHidden: 'true' }),
    ));

    const dialog = el('dialog', { className: 'panel drawer' });
    dialog.setAttribute('aria-labelledby', 'settings-title');
    dialog.append(el('div', { className: 'stack' },
      el('div', { className: 'row between' },
        el('h2', { id: 'settings-title' }, 'Settings'),
        button('Close', () => dialog.close(), 'plain'),
      ),
      el('fieldset', { className: 'stack' }, el('legend', {}, 'Theme'), ...options),
      el('p', { className: 'soft' }, 'Saved on this device.'),
    ));
    return dialog;
  };

  // Decoration only: a block grid for a playable game, bars for one still to come.
  const art = (ready) => el('div', { className: ready ? 'art' : 'bars', ariaHidden: 'true' },
    ...Array.from({ length: ready ? 8 : 3 }, () => el('i')));

  const gameCard = (game) => el('article', { className: game.ready ? 'panel game' : 'panel game soon' },
    art(game.ready),
    el('h2', {}, game.title),
    el('p', {}, game.blurb),
    game.ready
      ? button(`Play ${game.title}`, () => showSetup(game))
      : el('button', { type: 'button', className: 'btn', disabled: true }, 'Coming soon'),
  );

  const showHome = () => {
    const settings = settingsDialog();
    show(
      el('div', { className: 'row between masthead' },
        heading('Modular Family Games'),
        button('Settings', () => settings.showModal(), 'plain'),
      ),
      el('div', { className: 'games' }, ...MFG.games.map(gameCard)),
      settings,
    );
  };

  const showSetup = (game) => {
    let deck = null;
    let latest = 0; // only the last file chosen may show its result
    let count = game.defaultTeams ?? 4;
    // Always all 8, so a typed name survives removing its team and adding it back.
    const names = MFG.resizeTeams([], 8);

    const ready = el('div', {});
    ready.setAttribute('role', 'status');
    const problems = el('div', { className: 'stack' });
    problems.setAttribute('role', 'alert');
    const hint = el('p', {}, 'Drop a .json file here');
    const pick = el('span', {});
    const input = el('input', {
      type: 'file',
      accept: '.json,application/json',
      onchange: () => {
        const [file] = input.files;
        input.value = ''; // or choosing the same file again fires nothing
        if (file) takeFile(file);
      },
    });
    const picker = el('label', {}, pick, input);
    const drop = el('div', {}, hint, picker);
    const start = button('Start game', () => game.mount(app, {
      deck,
      teamNames: MFG.finalNames(MFG.resizeTeams(names, count)),
      onExit: MFG.showHome,
    }), 'left');

    const showDeck = (next) => {
      deck = next;
      start.disabled = !deck;
      hint.hidden = Boolean(deck);
      drop.className = deck ? '' : 'drop stack';
      picker.className = deck ? 'btn plain file' : 'btn file';
      pick.textContent = deck ? 'Choose a different file' : 'Choose file';
      ready.replaceChildren(...deck ? [el('div', { className: 'msg good' },
        el('strong', {}, `${deck.title || game.title} is ready`), el('br', {}), game.summarize(deck))] : []);
    };

    const showErrors = (fileName, errors) => {
      const more = errors.length - 10;
      problems.replaceChildren(
        el('div', { className: 'msg' },
          el('strong', {}, `${fileName} has ${errors.length} ${errors.length === 1 ? 'problem' : 'problems'}`),
          el('ul', {}, ...errors.slice(0, 10).map((error) => el('li', {}, error))),
          ...more > 0 ? [el('p', {}, `and ${more} more`)] : [],
        ),
        el('p', { className: 'soft' }, 'Fix the file and choose it again.'),
      );
    };

    const load = async (file) => {
      const mine = ++latest;
      showDeck(null);
      problems.replaceChildren();
      let text;
      try {
        text = await file.text();
      } catch {
        if (mine === latest) problems.replaceChildren(el('p', { className: 'msg' }, 'This file couldn\'t be read. Try choosing it again.'));
        return;
      }
      if (mine !== latest) return;
      const result = MFG.readDeck(text, game);
      showDeck(result.deck);
      if (!result.deck) showErrors(file.name, result.errors);
    };

    const fields = el('div', { className: 'teams' });
    const total = el('output', { className: 'count' });
    const showTeams = () => {
      total.value = count;
      fewer.disabled = count === 2;
      more.disabled = count === 8;
      fields.replaceChildren(...MFG.resizeTeams(names, count).map((name, i) => el('label', { className: 'field' },
        `Team ${i + 1}`,
        el('input', { type: 'text', value: name, maxLength: 24, oninput: (event) => { names[i] = event.target.value; } }),
      )));
    };
    const step = (by) => {
      count += by;
      showTeams();
      // A button that just disabled itself drops focus; hand it to the other one.
      const [used, other] = by < 0 ? [fewer, more] : [more, fewer];
      if (used.disabled) other.focus();
    };
    const fewer = button('−', () => step(-1), 'step');
    fewer.ariaLabel = 'Fewer teams';
    const more = button('+', () => step(1), 'step');
    more.ariaLabel = 'More teams';

    show(
      el('div', { className: 'row between masthead' }, heading(`Set up ${game.title}`), button('Back', showHome, 'plain')),
      el('div', { className: 'panel stack setup' },
        el('h2', {}, 'Question file'),
        ready,
        drop,
        problems,
        el('h2', {}, 'Teams'),
        el('div', { className: 'row' }, el('span', {}, 'Number of teams'), el('div', { className: 'row' }, fewer, total, more)),
        fields,
        start,
      ),
    );
    takeFile = load;
    showDeck(null);
    showTeams();
  };

  Object.assign(MFG, { el, showHome, showSetup });
  showHome();
}
