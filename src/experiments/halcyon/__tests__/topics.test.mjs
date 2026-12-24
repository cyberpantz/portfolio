import assert from 'node:assert/strict';
import { makeTopics } from '../topics.mjs';

const says = (k, s) => { const t = makeTopics(); t.hear(s); return t.on(k); };
for (const s of ['I saw a goat', 'Goats!', 'three billy-goats']) assert.ok(says('goat', s), s);
for (const s of ['a goatee', 'scapegoat', 'a sheep']) assert.ok(!says('goat', s), s);
for (const s of ['Are you an AI?', 'is A.I. alive', 'my robot vacuum', 'I love computers', 'ChatGPT is better', 'the machines are coming', 'GPT-5 wrote it'])
  assert.ok(says('bot', s), s);
for (const s of ['I said again', 'fix my coffee machine', 'what is the dress code', 'our server brought wine', 'it was plain', 'the bottom of the sea'])
  assert.ok(!says('bot', s), s);

const t = makeTopics();
assert.ok(!t.on('bot'), 'nothing shows before it is named');
t.hear('tell me about robots');
for (const s of ['go on', 'and then']) { t.hear(s); assert.ok(t.on('bot'), 'it stays for two more messages'); }
t.hear('what about the sea');
assert.ok(!t.on('bot'), 'then it lets go');
t.hear('a goat');
assert.ok(t.on('goat') && !t.on('bot'));
console.log('topics: ok');
