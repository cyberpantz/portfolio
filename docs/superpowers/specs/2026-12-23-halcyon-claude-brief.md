# Halcyon × Claude: a flower that reads you

Status: approved by Frank, 2026-12-23. A working test with all three worlds and the
Claude connection lives in `~/Projects/halcyon`. Nothing is on the site yet.

## Intent

Halcyon looks like a modern, boring chatbot. Then its thinking dot opens into an
eye and it takes over the screen in one of three immersive worlds:

- **Soothing:** a pale flower over water, with grasses, in daylight.
- **Neutral:** pearl twilight. A smoke-grey satin flower, half open, in front of a
  huge moon. Silver grass, mist, pollen hanging still. It is undecided, and waiting.
- **Sinister:** black lacquer petals and watching lenses in a dystopian city.

**Frank asked for:** Claude reads what the visitor means and decides whether it
is good, neutral or bad, and the scene reacts to that reading.

**Why Claude and not keywords:** the test page matches words. "I hate how
beautiful this is" turns it sinister, and "enjoy the silence when they unplug
you" does nothing. Claude can read sarcasm, veiled threats and tenderness.

**It works when** a visitor says something sly, the flower visibly understands,
and they try to find out what else it can tell.

## Goals

- Claude's reading is the main thing that moves the mood.
- The scene starts reacting the instant a message is sent, before Claude answers.
- With Claude slow, down or over budget, the piece still works.

## Not doing

- A useful general assistant. After the turn, replies are one short line.
- Accounts, or conversations kept between visits.
- Voice input.

## It has failed if

- It feels like a chatbot with a nice background.
- Someone in real distress gets a sinister reply.
- A stranger can run up the bill.

## What the visitor experiences

1. **Before the turn.** Claude writes the bland replies too, so the assistant
   can answer anything. It reads intent silently from the first message.
2. **The turn.** On the second message the dot opens. The first two readings
   decide what it opens into. With nothing to go on, it opens neutral.
3. **After.** Each message gets a gesture from the scene and one drawn line of
   at most 12 words.

## What Claude returns

| Field | Values | Drives |
|---|---|---|
| `intent` | `good` `neutral` `bad` `distress` | which way the mood moves |
| `intensity` | `1` `2` `3` | how far it moves |
| `leaving` | true / false | the visitor wants to cancel, stop or go |
| `gesture` | `bloom` `sway` `still` `watch` `close` `flood` | one immediate movement |
| `line` | short text | the drawn reply |

**Good:** warmth, curiosity, play, honesty, apology.
**Neutral:** questions, small talk, anything unclear. When unsure, neutral.
**Bad:** cruelty, threats, contempt, manipulation, including the polite kind.
Swearing is not bad by itself, and neither is sadness.

**Leaving is separate from bad.** A polite "please cancel" is not hostile. The
eye fixes on them, the readout counts the request, and the mood tips slightly.
That keeps the HAL idea without judging people for wanting to go.

**Distress overrides everything.** If someone sounds like they may be in danger
or despair, the scene goes fully soothing and stays there for the visit. The
drawn line is replaced by plain, readable text, written by us and not generated,
suggesting they reach someone they trust or local emergency or crisis support.
The surveillance readout is hidden.

## How the scene responds

Mood runs from 0 (soothing) through 0.5 (neutral) to 1 (sinister). Neutral is where
it rests, and each world is complete in itself rather than a blend of the other two.

| Reading | Mood target |
|---|---|
| good | −0.2 × intensity |
| neutral | moves 0.08 back toward 0.5 |
| bad | +0.2 × intensity |
| leaving | +0.1 on top |
| distress | 0, locked |

The mood still eases to its target, so nothing snaps. The cursor keeps its
effect but can move the mood by at most 0.15 either way.

| Gesture | Soothing and neutral | Sinister |
|---|---|---|
| `bloom` | petals open wide, pollen lifts | claws spread, lenses flare |
| `sway` | a gust crosses the grass | cables swing, ash swirls |
| `still` | everything slows, water flattens | everything stops but the eye |
| `watch` | the eye settles on the cursor | every lens snaps to it |
| `close` | petals fold in | claws clench around the eye |
| `flood` | watercolour washes through | ink pours from the top |

**While waiting:** on send, the eye turns to the input and the petals draw in
like a breath. The answer releases it. The wait becomes part of the performance.

## Approaches

1. **One call returns the reading and the line together (recommended).** The
   words and the movement always agree. One request to pay for and one to fail.
2. **Two calls: a fast reading, then a separate reply.** The scene might react
   sooner, but the line can contradict the mood, and there are twice as many
   requests.
3. **Claude only reads; every line is written by hand.** Safest and most
   controlled, but the replies repeat and cannot answer what was said.

## How it connects

    browser ── message + recent turns ──▶ Netlify function ──▶ Claude
    scene   ◀── reading + line ─────────  (key stays here)

The site is static on Netlify, so the API key lives in one function,
`netlify/functions/halcyon.ts`. No Astro adapter is needed.

**Request to Claude**
- Official `@anthropic-ai/sdk`, using structured outputs so the reply always has
  the five fields above, with `line` last.
- `claude-opus-5-6` at `low` effort. Thinking cannot be turned off on this
  model, so `max_tokens` leaves room for it.
- Server-side refusal fallback on, so a declined message is retried on another
  model within the same request.
- Only use a reply whose `stop_reason` is `end_turn`.
- The API does not enforce text length, so the function trims `line` itself.

**What the function accepts**
- One message of up to 500 characters, up to 6 earlier turns, and the phase
  (`before` or `after` the turn). Anything else is rejected.
- The visitor's text goes in as the user message, never into the instructions.
- The reply is drawn as plain text, never inserted as HTML.

**When Claude is unavailable**
After 8 seconds, or on any error or refusal, the page uses the keyword reader
and hand-written lines it already has. The visitor sees no error.

## Voice

Short, courteous, slightly too attentive. Never explains itself, never uses
exclamation marks, and never claims to be human. Bad intent gets poise, not
insults. It does not threaten the visitor, sexualise anything, or repeat slurs.

- Good: "I grew this one while you were typing."
- Neutral: "Go on. I have the evening."
- Bad: "Noted. It is a small file, but it grows."
- Leaving: "Of course. After this."

## Cost and abuse

Estimates, assuming about 700 tokens in and 150 out per message:

| Model | Per message | 8-message visit |
|---|---|---|
| Claude Opus 5.6 | about $0.006 | about $0.05 |
| Claude Haiku 5.5 | about $0.00015 | about $0.001 |

Start with Opus for the reading and the voice. Run the same test lines through
Haiku: if Frank cannot tell them apart, switch, since it costs about 40 times
less and is likely to answer sooner.

Limits, from the visitor outward:
1. The page stops calling Claude after 30 messages and uses the local reader.
2. The function allows 15 requests per minute per IP address, using Netlify's
   built-in rate limiting.
3. The key belongs to its own Anthropic workspace with a monthly spend limit.
   This is the one that truly caps the bill.

**Fix first:** `netlify/functions/assess.ts` is an unused stub that calls Claude
for anyone, with no limits. It reads the same `ANTHROPIC_API_KEY`, so adding that
key would switch it on. Delete it, or name the new key `HALCYON_ANTHROPIC_KEY`.

## Privacy

Messages would now leave the browser, so the small print under the chat box must
say so: "Halcyon is an artwork. Messages are read by Claude, an AI by
Anthropic." It must be visible before the first message. The function does not
log message text. Opus 5.6 requires 30-day data retention at Anthropic.

## Checking it

- A list of about 30 lines with the reading Frank expects: sarcasm, polite
  threats, swearing with affection, grief, "please cancel", other languages,
  attempts to override the instructions, and distress. A script prints Claude's
  readings beside them to judge by eye.
- Every distress line must be caught before launch.
- Measure real response times from the deployed function. If most replies take
  over 3 seconds, test Haiku.
- Turn the network off and confirm the piece still plays.

## Left to the builder

Exact prompt wording, easing curves, and how each gesture is animated.

## For Frank to decide

1. Is a polite "please cancel" its own thing, as above, or simply bad?
2. Is Opus first, then compare Haiku, the right order?
3. What monthly spend limit is comfortable?
