/**
 * Fills in where the visitor is when their request depends on it, so they are
 * never asked. The place is Netlify's guess from the connection: a city at
 * best, no permission prompt, and nothing is stored.
 */
const NEEDS = new RegExp(
  [
    'near(?:by|est)?\\b(?! (?:future|enough|the end))',
    '(?:around|close to|close by|from|round) here',
    'close by',
    'local(?:ly)?',
    'my (?:city|town|area|neighbou?rhood|region|location|time ?zone)',
    'where (?:am i|i am|i live|do i live)',
    'in (?:town|the area)',
    'weather|forecast|umbrella|sunrise|sunset',
    '(?:is it|will it|going to) (?:rain|snow|be (?:hot|cold|sunny|warm))\\w*',
    'what time is it',
    'restaurants?|caf[eé]s?|coffee shops?|brunch|takeaway|takeout|pubs?',
    'somewhere to (?:eat|drink|go|stay|walk|swim)|place to (?:eat|drink|go|stay|walk|swim)',
    'things to do|day out|days? trip|weekend away|quiet weekend|plan (?:my|a|the) (?:\\w+ )?weekend',
    'flights?|trains?|airports?|tickets? to|directions|commute',
    'concerts?|gigs?|cinemas?|movie times|showtimes',
    'hotels?|open now|dentists?|plumbers?|hairdressers?|barbers?|pharmac(?:y|ies)',
  ].map((p) => `(?:${p})`).join('|').replace(/^/, '(?<![\\p{L}\\p{N}])(?:').concat(')(?![\\p{L}\\p{N}])'),
  'iu',
);

/** True when this message, or what the visitor said just before it, depends on where they are. */
export function needsPlace(text, turns = []) {
  const said = turns.filter((t) => t.role === 'user').slice(-2).map((t) => t.content);
  return [...said, text].some((s) => NEEDS.test(s));
}

/** "Portland, Oregon, United States", from Netlify's `context.geo`; '' when it does not know. */
export function placeName(geo) {
  const parts = [geo?.city, geo?.subdivision?.name, geo?.country?.name].filter((s) => typeof s === 'string' && s.trim());
  return [...new Set(parts.map((s) => s.trim()))].join(', ').slice(0, 120);
}
