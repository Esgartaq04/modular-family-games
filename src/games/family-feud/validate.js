globalThis.MFG ??= {};
globalThis.MFG.familyFeud ??= {};

// Mirrors decks/family-feud/family-feud.schema.json, with errors a parent can act on.
{
  const { isObject, textError, unknownKeys, headerErrors } = globalThis.MFG.checks;
  const LIMITS = { rounds: [1, 10], answers: [3, 8], points: [1, 1000], question: 200, text: 60 };

  const validate = (data) => {
    if (!isObject(data)) return ['This file isn\'t a survey deck. It should start with { and contain "rounds".'];
    if (data.game !== 'family-feud') return ['This file is for a different game. "game" must be "family-feud".'];

    const errors = [];
    const add = (error) => { if (error) errors.push(error); };
    headerErrors(data, 'rounds').forEach(add);

    const { rounds } = data;
    if (!Array.isArray(rounds)) {
      add('The list of rounds is missing.');
      return errors;
    }
    const [minRounds, maxRounds] = LIMITS.rounds;
    if (rounds.length < minRounds || rounds.length > maxRounds) {
      add(`A deck needs ${minRounds} to ${maxRounds} rounds. This one has ${rounds.length}.`);
    }

    rounds.forEach((round, i) => {
      const where = `Round ${i + 1}`;
      if (!isObject(round)) {
        add(`${where}: this isn't a round. It needs a question and answers.`);
        return;
      }
      add(textError(round.question, LIMITS.question, `${where}: the question`));
      unknownKeys(round, ['question', 'answers'], `${where}: `).forEach(add);

      const { answers } = round;
      if (!Array.isArray(answers)) {
        add(`${where}: the list of answers is missing.`);
        return;
      }
      const [minAnswers, maxAnswers] = LIMITS.answers;
      if (answers.length < minAnswers || answers.length > maxAnswers) {
        add(`${where}: needs ${minAnswers} to ${maxAnswers} answers. It has ${answers.length}.`);
      }

      answers.forEach((answer, j) => {
        const at = `${where}, answer ${j + 1}`;
        if (!isObject(answer)) {
          add(`${at}: this isn't an answer. It needs text and points.`);
          return;
        }
        add(textError(answer.text, LIMITS.text, `${at}: the text`));

        const { points } = answer;
        const [minPoints, maxPoints] = LIMITS.points;
        if (points === undefined) add(`${at}: the points are missing.`);
        else if (!Number.isInteger(points)) add(`${at}: points must be a whole number without quotes, like 30.`);
        else if (points < minPoints || points > maxPoints) add(`${at}: points must be between ${minPoints} and ${maxPoints}.`);
        unknownKeys(answer, ['text', 'points'], `${at}: `).forEach(add);
      });
    });
    return errors;
  };

  Object.assign(globalThis.MFG.familyFeud, { validate, LIMITS });
}
