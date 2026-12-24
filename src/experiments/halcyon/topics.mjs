/**
 * Subjects that change the body while they are being talked about. Naming one
 * brings it on; it stays for the next two messages, then lets go.
 */
const TOPICS = {
  goat: /\b(?:billy[- ]?)?goats?\b/i,
  // Bare "machine", "code" and "server" are left out: coffee machines, dress codes and waiters are not computers.
  bot: /(?<![\w.])(?:a\.i\.?|ai|ais|agi|artificial intelligence|machine learning|machines|robots?|robotics?|bots?|androids?|cyborgs?|automatons?|chat ?bots?|computers?|computing|laptops?|chat ?gpt|gpt(?:-?\d\w*)?|claude|gemini|copilot|llms?|language models?|neural net(?:work)?s?|algorithms?|software|programming|programmers?|coding|source code|microchips?|circuit boards?|motherboards?|data cent(?:er|re)s?)(?![\w])/i,
};
const STAY = 2;

/** `hear(text)` takes each visitor message in turn; `on(name)` says whether that subject is showing. */
export function makeTopics() {
  const left = Object.fromEntries(Object.keys(TOPICS).map((k) => [k, -1]));
  return {
    hear(text) {
      for (const k in TOPICS) left[k] = TOPICS[k].test(text) ? STAY : left[k] - 1;
    },
    on: (k) => left[k] >= 0,
  };
}
