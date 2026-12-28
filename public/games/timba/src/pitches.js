// What the old man has to say. First, what he has for sale. Prices are in points. `gives` is what you really get, if anything.
const SALES = [
  { say: 'Psst. Moon rock. Fell off the big one on Tuesday.', price: 40, yes: 'Good eye. Keep it away from other rocks, it gets homesick.', no: 'Smart. It is just a rock. I have nine hundred.' },
  { say: 'Mango. One careful owner.', price: 20, gives: 'mango', yes: 'It is in your basket. No charge for the bite mark.', no: 'More for the hen, then.' },
  { say: 'Invisible drum. Very rare. Look how well you cannot see it.', price: 30, yes: 'Pleasure. Careful, you are standing on it.', no: 'Your loss. It was right in front of you.' },
  { say: 'Your tower is leaning. My cousin straightens things. Very gentle hands.', price: 50, gives: 'fix', yes: 'Done. You have one more “Straighten up”. He was never here.', no: 'Fine. Call it jazz.' },
  { say: 'This hen plays bass. Better than the one you have now.', price: 60, yes: 'Sold! One moment. She says no. No refunds.', no: 'Shh. She heard that.' },
  { say: 'Map of the village. You are here. So am I. That is the whole map.', price: 25, yes: 'Fold it wrong and you come out on Frenchmen Street.', no: 'Everybody gets lost eventually. I will be here.' },
  { say: 'This one? Not for sale. But I can do you a ring.', price: 10, gives: 'ring', yes: 'There. Put it on quick, before it sets.', no: 'You would only have lost it.' },
];

// And what he gives away. `more` is for "What does that mean?", `bye` is for "I understand".
const WISDOM = [
  { say: 'The tower is not standing. It is falling very, very slowly.', more: 'So are you. So am I. Sit down, it helps.', bye: 'Good. Now go and pull a block out of it.' },
  { say: 'The drum is empty. That is why it has so much to say.', more: 'Fill it with sand and ask it again.', bye: 'You nod like an empty drum. It is a compliment.' },
  { say: 'Before the first beat there was another beat. Nobody was dancing yet.', more: 'It is still going. You keep walking on top of it.', bye: 'Ah. You heard it too.' },
  { say: 'Every block you take from below, you must carry above.', more: 'I was talking about luggage. But yes, that too.', bye: 'Most people need forty years for that one.' },
  { say: 'The moon has two sides. The hen has seen both.', more: 'Ask the hen.', bye: 'She does not like to talk about it.' },
  { say: 'I closed one eye to see half the world. It was the better half.', more: 'The other half was mostly paperwork.', bye: 'Then you know which eye.' },
  { say: 'Smoke never asks which way is up.', more: 'Neither did my cousin. That is a different story.', bye: 'See? You are lighter already.' },
  { say: 'You walked all the way round the hut to find me. I walked nowhere, and found you.', more: 'One of us is doing it wrong.', bye: 'Next time bring a chair.' },
];
// He gives one away, then he sells one, and so on round.
export const TALK = WISDOM.flatMap((w, i) => (SALES[i] ? [w, SALES[i]] : [w]));
