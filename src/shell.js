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

  const show = (...children) => {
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

  // Placeholder until the upload and team setup screen exists.
  const showSetup = (game) => {
    show(el('div', { className: 'row between masthead' }, heading(game.title), button('Back', showHome, 'plain')));
  };

  Object.assign(MFG, { el, showHome, showSetup });
  showHome();
}
