/**
 * Reads what a Halcyon visitor means. The key stays here; the page falls back
 * to its own word matching whenever this answers with anything but 200.
 * The key is HALCYON_ANTHROPIC_KEY, set in Netlify.
 */
import { hasKey, readVisitor } from '../../src/experiments/halcyon/reading.mjs';
import { needsPlace, placeName } from '../../src/experiments/halcyon/place.mjs';

const PHASES = ['before', 'turning', 'round2', 'round3', 'gift', 'after'];

const send = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function valid(b: any): boolean {
  return (
    typeof b?.text === 'string' &&
    b.text.trim() !== '' &&
    b.text.length <= 500 &&
    PHASES.includes(b.phase) &&
    (b.world === undefined || b.world === 'living' || b.world === 'corporate') &&
    (b.body === undefined || b.body === 'flower' || b.body === 'mushrooms') &&
    (b.machine === undefined || typeof b.machine === 'boolean') &&
    Array.isArray(b.turns) &&
    b.turns.length <= 6 &&
    b.turns.every(
      (t: any) =>
        (t?.role === 'user' || t?.role === 'assistant') &&
        typeof t.content === 'string' &&
        t.content.length <= 700,
    )
  );
}

export default async function handler(req: Request, context?: { geo?: unknown }): Promise<Response> {
  if (req.method !== 'POST') return send(405, { error: 'POST only' });

  // Another site must not be able to spend the key from a visitor's browser.
  const origin = req.headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== new URL(req.url).host) {
    return send(403, { error: 'origin' });
  }

  const raw = await req.text();
  if (raw.length > 12000) return send(413, { error: 'too long' });
  let body: any;
  try {
    body = JSON.parse(raw);
  } catch {
    return send(400, { error: 'bad json' });
  }
  if (!valid(body)) return send(400, { error: 'bad request' });
  if (!hasKey()) return send(503, { error: 'no key' });

  try {
    const { reading } = await readVisitor({ ...body, place: needsPlace(body.text, body.turns) ? placeName(context?.geo) : '' });
    return send(200, reading);
  } catch (e) {
    // Status and error type only: an error's message can quote the visitor's words.
    const { status, type, error, name } = (e ?? {}) as any;
    console.error('halcyon: local reader used:', status ?? name ?? 'unknown', type ?? error?.error?.type ?? '');
    return send(502, { error: 'unavailable' });
  }
}

export const config = {
  path: '/api/halcyon',
  rateLimit: { windowLimit: 15, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
