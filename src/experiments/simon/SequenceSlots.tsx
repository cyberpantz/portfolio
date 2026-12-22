/**
 * One ruled slot per note in the round. Slots fill with the glyph the
 * player tapped; a wrong tap is struck through.
 */
import { PadGlyph, PAD_SHAPES, PAD_NAMES } from './glyphs';

interface Props {
  sequence: number[];
  entered: number[];
  wrongAt?: number;
  size?: number;
}

export function SequenceSlots({ sequence, entered, wrongAt, size = 18 }: Props) {
  const box = size + 18;
  return (
    <ol className="flex flex-wrap justify-center gap-1.5" aria-label="Your sequence so far">
      {sequence.map((_, i) => {
        const pad = entered[i];
        const filled = pad !== undefined;
        const wrong = i === wrongAt;
        return (
          <li
            key={i}
            className="relative flex items-center justify-center border transition-colors duration-200"
            style={{
              width: box,
              height: box,
              borderColor: wrong ? '#e0857f' : filled ? 'var(--color-fg-muted)' : 'var(--color-rule-strong)',
            }}
            aria-label={filled ? PAD_NAMES[PAD_SHAPES[pad]] : 'Empty'}
          >
            {filled && <PadGlyph shape={PAD_SHAPES[pad]} size={size} active />}
            {wrong && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-1 right-1 top-1/2 h-px -rotate-45 bg-[#e0857f]"
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
