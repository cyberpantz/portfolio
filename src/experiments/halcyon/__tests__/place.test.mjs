import assert from 'node:assert/strict';
import { needsPlace, placeName } from '../place.mjs';

process.env.HALCYON_ANTHROPIC_KEY = 'test';
const reading = { intent: 'neutral', intensity: 1, leaving: false, corporate: false, gesture: 'sway', line: 'Of course.', query: '', findings: [] };
let sent;
globalThis.fetch = async (url, init) => {
  assert.match(String(url), /^https:\/\/api\.anthropic\.com\//);
  sent = JSON.parse(init.body);
  return new Response(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: 'end_turn', stop_sequence: null, content: [{ type: 'text', text: JSON.stringify(reading) }], usage: { input_tokens: 1, output_tokens: 1 } }), { status: 200, headers: { 'content-type': 'application/json' } });
};
const { default: handler } = await import('./.bundle.mjs');

for (const s of ['What is the weather like?', 'find me a restaurant', 'coffee near me', 'best café open now', 'Plan a quiet weekend', 'tickets to Paris', 'things to do in my city', 'will it rain tomorrow', 'a good local bakery', 'where am I?'])
  assert.ok(needsPlace(s), `should need a place: ${s}`);
for (const s of ['My cat destroyed the sofa', 'Cancel my subscription', 'write a poem about the sea', 'in the near future', 'you are nearly human', 'I am training a dog', 'email my boss', 'a recipe for soup'])
  assert.ok(!needsPlace(s), `should not need a place: ${s}`);
assert.ok(needsPlace('something cheap', [{ role: 'user', content: 'find me a restaurant' }]), 'a follow-up keeps the place');
assert.ok(!needsPlace('thanks', [{ role: 'assistant', content: 'The weather suits you.' }]), "Halcyon's own words do not count");

assert.equal(placeName({ city: 'Portland', subdivision: { name: 'Oregon' }, country: { name: 'United States' } }), 'Portland, Oregon, United States');
assert.equal(placeName({ city: 'Singapore', country: { name: 'Singapore' } }), 'Singapore');
assert.equal(placeName(undefined), '');

const geo = { city: 'Portland', subdivision: { name: 'Oregon' }, country: { name: 'United States' }, latitude: 45.5, longitude: -122.6 };
const ask = async (text, context, extra = {}) => {
  sent = null;
  const res = await handler(new Request('http://x.test/api/halcyon', { method: 'POST', headers: { origin: 'http://x.test' }, body: JSON.stringify({ text, phase: 'before', turns: [], ...extra }) }), context);
  assert.equal(res.status, 200);
  return JSON.stringify(sent);
};
const near = await ask('find me a restaurant', { geo });
assert.match(near, /Portland, Oregon, United States/);
assert.doesNotMatch(near, /45\.5|122\.6/, 'coordinates never leave the function');
assert.doesNotMatch(await ask('My cat destroyed the sofa', { geo }), /Portland/, 'the place is sent only when it is needed');
assert.doesNotMatch(await ask('find me a restaurant', undefined), /connection suggests/, 'no place, no mention of one');
assert.doesNotMatch(await ask('find me a restaurant', { geo: {} }, { place: 'Atlantis' }), /Atlantis/, 'the page cannot supply a place');
assert.match(await ask('are you a robot', undefined, { phase: 'after', machine: true }), /turned to machinery/);
assert.doesNotMatch(await ask('are you a robot', undefined, { phase: 'before', machine: true }), /turned to machinery/, 'the plain chatbot gives no hint');
assert.doesNotMatch(await ask('hello', undefined, { phase: 'after', machine: false }), /turned to machinery/);
console.log('place: ok');
