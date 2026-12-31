globalThis.MFG ??= {};

// The theme list and saving. The looks themselves are in themes.css.
{
  const KEY = 'mfg-theme';
  const THEMES = [
    { id: 'minecraft', name: 'Minecraft' },
    { id: 'fortnite', name: 'Fortnite' },
    { id: 'fnaf', name: 'Five Nights at Freddy\'s' },
  ];

  const loadTheme = (storage) => {
    try {
      const saved = storage.getItem(KEY);
      return THEMES.some(({ id }) => id === saved) ? saved : THEMES[0].id;
    } catch {
      return THEMES[0].id;
    }
  };

  const saveTheme = (storage, id) => {
    try {
      storage.setItem(KEY, id);
    } catch {
      // Storage is blocked or full: the theme just isn't remembered.
    }
  };

  Object.assign(globalThis.MFG, { THEMES, loadTheme, saveTheme });
}
