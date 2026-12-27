/**
 * Full-screen win. Black, then the winning sequence lit note by note as a
 * run, a chord, a word of praise, shape confetti, results. Scales by difficulty.
 *
 * Portalled to <body> so it sits above the page chrome and no ancestor's
 * transform can trap its fixed positioning.
 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { PadGlyph, PAD_SHAPES, PAD_COLORS, PAD_NAMES } from './glyphs';
import { playWinRun } from './voice';
import { fireShapeConfetti } from './shapeConfetti';

export type Difficulty = 'easy' | 'hard' | 'super-hard';

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Easy',
  hard: 'Hard',
  'super-hard': 'Insane',
};
const LEVEL: Record<Difficulty, 1 | 2 | 3> = { easy: 1, hard: 2, 'super-hard': 3 };

const PRAISE: Record<Difficulty, string[]> = {
  easy: ['Nailed it.', 'Nice work.', 'Well played.'],
  hard: ['Brilliant.', 'Pitch perfect.', 'Sharp memory.'],
  'super-hard': ['Incredible.', 'Flawless.', 'Total recall.'],
};
let lastPraise = '';
/** Never the same one twice running. */
function pickPraise(difficulty: Difficulty) {
  const fresh = PRAISE[difficulty].filter((p) => p !== lastPraise);
  return (lastPraise = fresh[Math.floor(Math.random() * fresh.length)]);
}

type Phase = 'black' | 'run' | 'chord' | 'results';

interface Props {
  sequence: number[];
  difficulty: Difficulty;
  onPlayAgain(): void;
  onChangeDifficulty(): void;
  buttonClass: string;
  accentButtonClass: string;
}

export function WinTakeover({ sequence, difficulty, onPlayAgain, onChangeDifficulty, buttonClass, accentButtonClass }: Props) {
  const reduce = useReducedMotion();
  const level = LEVEL[difficulty];
  const [phase, setPhase] = useState<Phase>(reduce ? 'results' : 'black');
  const [praise] = useState(() => pickPraise(difficulty));
  const [lit, setLit] = useState(reduce ? sequence.length - 1 : -1);
  const [flash, setFlash] = useState<number | null>(null);
  const againRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  useEffect(() => {
    const timers: number[] = [];
    let cleanupConfetti: (() => void) | undefined;
    let cancelRun: (() => void) | undefined;

    timers.push(
      window.setTimeout(() => {
        if (!reduce) setPhase('run');
        const run = playWinRun(
          sequence,
          level,
          (i) => {
            if (reduce) return;
            setLit(i);
            setFlash(i);
          },
          () => {
            if (reduce) return;
            setFlash(null);
            setPhase('chord');
            cleanupConfetti = fireShapeConfetti(level);
            timers.push(window.setTimeout(() => setPhase('results'), level === 3 ? 1500 : 900));
          },
        );
        cancelRun = run.cancel;
      }, reduce ? 0 : 400),
    );

    return () => {
      timers.forEach(clearTimeout);
      cancelRun?.();
      cleanupConfetti?.();
    };
  }, [sequence, level, reduce]);

  useEffect(() => {
    if (phase === 'results') againRef.current?.focus();
  }, [phase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChangeDifficulty();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onChangeDifficulty]);

  const settled = phase === 'chord' || phase === 'results';
  const asGrid = level === 3 && settled && !reduce;
  const glyphSize = asGrid ? 'clamp(36px, 9vw, 88px)' : 'clamp(26px, 7vw, 96px)';

  return createPortal(
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`${DIFFICULTY_LABEL[difficulty]} cleared`}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-ink px-4 outline-none"
    >
      <motion.div
        layout={!reduce}
        className={asGrid ? 'grid grid-cols-3' : 'flex flex-nowrap justify-center'}
        style={{ gap: asGrid ? 'clamp(14px, 3vw, 28px)' : 'clamp(6px, 1.8vw, 20px)' }}
        aria-label={sequence.map((p) => PAD_NAMES[PAD_SHAPES[p]]).join(', ')}
        role="img"
        transition={{ type: 'spring', stiffness: 180, damping: 22 }}
      >
        {sequence.map((pad, i) => {
          const shape = PAD_SHAPES[pad];
          const shown = i <= lit;
          const hot = flash === i;
          return (
            <motion.span
              key={i}
              layout={!reduce}
              className="relative block [&>svg]:h-full [&>svg]:w-full"
              style={{ width: glyphSize, height: glyphSize }}
              initial={false}
              animate={{
                opacity: shown ? 1 : 0,
                scale: hot ? 1.25 : shown ? 1 : 0.6,
                filter: hot ? `drop-shadow(0 0 18px ${PAD_COLORS[shape]})` : 'drop-shadow(0 0 0px transparent)',
              }}
              transition={{ type: 'spring', stiffness: 520, damping: 26 }}
            >
              <PadGlyph shape={shape} size={96} active />
            </motion.span>
          );
        })}
      </motion.div>

      <motion.h2
        className="mt-[clamp(28px,6vh,64px)] text-balance text-center font-serif font-medium leading-[0.95] tracking-[-0.03em] text-fg"
        style={{ fontSize: level === 3 ? 'clamp(64px, 13vw, 180px)' : 'clamp(56px, 10vw, 140px)' }}
        initial={false}
        animate={{ opacity: settled ? 1 : 0, y: settled ? 0 : 24 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        {praise}
      </motion.h2>

      <motion.div
        className="mt-6 flex flex-col items-center gap-6"
        initial={false}
        animate={{ opacity: phase === 'results' ? 1 : 0 }}
        transition={{ duration: 0.5 }}
        style={{ pointerEvents: phase === 'results' ? 'auto' : 'none' }}
      >
        <p className="font-mono text-exp-micro uppercase tracking-[0.2em] text-fg-muted">
          {DIFFICULTY_LABEL[difficulty]} · {sequence.length}-card sequence
        </p>
        <div className="flex gap-3">
          <button type="button" onClick={onChangeDifficulty} className={buttonClass}>
            change difficulty
          </button>
          <button ref={againRef} type="button" onClick={onPlayAgain} className={accentButtonClass}>
            play again
          </button>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
