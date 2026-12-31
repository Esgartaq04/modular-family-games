globalThis.MFG ??= {};
globalThis.MFG.jeopardy ??= {};

// Mirrors decks/jeopardy/jeopardy.schema.json, with errors a parent can act on.
{
  const { isObject, textError, unknownKeys, headerErrors, LIMITS: header } = globalThis.MFG.checks;
  const LIMITS = { categories: [2, 6], clues: [1, 5], points: [1, 10000], ...header, name: 40, question: 400, answer: 200 };

  const validate = (data) => {
    if (!isObject(data)) return ['This file isn\'t a question deck. It should start with { and contain "categories".'];
    if (data.game !== 'jeopardy') return ['This file is for a different game. "game" must be "jeopardy".'];

    const errors = [];
    const add = (error) => { if (error) errors.push(error); };
    headerErrors(data, 'categories').forEach(add);

    const { categories } = data;
    if (!Array.isArray(categories)) {
      add('The list of categories is missing.');
      return errors;
    }
    const [minCategories, maxCategories] = LIMITS.categories;
    if (categories.length < minCategories || categories.length > maxCategories) {
      add(`A deck needs ${minCategories} to ${maxCategories} categories. This one has ${categories.length}.`);
    }

    categories.forEach((category, i) => {
      let where = `Category ${i + 1}`;
      if (!isObject(category)) {
        add(`${where}: this isn't a category. It needs a name and clues.`);
        return;
      }
      const nameError = textError(category.name, LIMITS.name, `${where}: the category name`);
      add(nameError);
      if (!nameError) where += ` (${category.name})`;
      unknownKeys(category, ['name', 'clues'], `${where}: `).forEach(add);

      const { clues } = category;
      if (!Array.isArray(clues)) {
        add(`${where}: the list of clues is missing.`);
        return;
      }
      const [minClues, maxClues] = LIMITS.clues;
      if (clues.length < minClues || clues.length > maxClues) {
        add(`${where}: needs ${minClues} to ${maxClues} clues. It has ${clues.length}.`);
      }

      clues.forEach((clue, j) => {
        const at = `${where}, clue ${j + 1}`;
        if (!isObject(clue)) {
          add(`${at}: this isn't a clue. It needs a question, answer and points.`);
          return;
        }
        add(textError(clue.question, LIMITS.question, `${at}: the question`));
        add(textError(clue.answer, LIMITS.answer, `${at}: the answer`));

        const { points } = clue;
        const [minPoints, maxPoints] = LIMITS.points;
        if (points === undefined) add(`${at}: the points are missing.`);
        else if (!Number.isInteger(points)) add(`${at}: points must be a whole number without quotes, like 100.`);
        else if (points < minPoints || points > maxPoints) add(`${at}: points must be between ${minPoints} and ${maxPoints}.`);
        unknownKeys(clue, ['question', 'answer', 'points'], `${at}: `).forEach(add);
      });
    });
    return errors;
  };

  Object.assign(globalThis.MFG.jeopardy, { validate, LIMITS });
}
