globalThis.MFG ??= {};

// Error wording shared by the validators, so every file problem reads the same way.
{
  // The fields every deck file may start with; each schema must agree.
  const LIMITS = { title: 80, description: 300 };

  const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

  // The problem with a text value, or null. Length counts code points, as JSON Schema does.
  const textError = (value, max, subject) => {
    if (value === undefined) return `${subject} is missing.`;
    if (typeof value !== 'string') return `${subject} must be text in quotes.`;
    if (!/\S/.test(value)) return `${subject} is blank.`;
    const length = [...value].length;
    return length > max ? `${subject} is too long (${length} characters, limit ${max}).` : null;
  };

  const unknownKeys = (object, known, prefix) => Object.keys(object)
    .filter((key) => !known.includes(key))
    .map((key) => `${prefix}"${key}" isn't a recognized field.`);

  // `listKey` names the field that holds the game's content.
  const headerErrors = (data, listKey) => {
    const errors = [];
    if (data.$schema !== undefined && typeof data.$schema !== 'string') errors.push('"$schema" must be text in quotes.');
    for (const [key, subject] of [['title', 'The title'], ['description', 'The description']]) {
      const error = data[key] === undefined ? null : textError(data[key], LIMITS[key], subject);
      if (error) errors.push(error);
    }
    return [...errors, ...unknownKeys(data, ['$schema', 'game', 'title', 'description', listKey], '')];
  };

  globalThis.MFG.checks = { LIMITS, isObject, textError, unknownKeys, headerErrors };
}
