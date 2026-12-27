/**
 * Pattern Match: watch a sequence of pads, repeat it. Owns every screen,
 * including the win takeover and the loss, so nothing above it needs to
 * swap it out mid-celebration.
 */
import { useState, useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { PadGlyph, DifficultyBars, PAD_SHAPES, PAD_COLORS, PAD_NAMES } from './simon/glyphs';
import { unlockVoice, playPad, playWrong } from './simon/voice';
import { SequenceSlots } from './simon/SequenceSlots';
import { useGlyphShow } from './simon/useGlyphShow';
import { WinTakeover, DIFFICULTY_LABEL, type Difficulty } from './simon/WinTakeover';

interface SimonSaysProps {
  onWin?: (difficulty: Difficulty) => void;
  onLose?: () => void;
  onCancel?: () => void;
  defaultDifficulty?: Difficulty;
}

type GameState = 'difficulty-select' | 'playing' | 'victory' | 'game-over';
type GamePhase = 'simon-turn' | 'player-turn' | 'between-rounds';
interface Miss { expected: number; played: number; at: number }

const BTN =
  'inline-flex min-h-10 cursor-pointer items-center gap-1.5 border border-rule-strong px-5 font-mono ' +
  'text-exp-micro tracking-[0.06em] text-fg-sub transition-colors duration-200 hover:border-fg-muted hover:text-fg';
const BTN_ACCENT =
  'inline-flex min-h-10 cursor-pointer items-center gap-1.5 border border-accent/40 px-5 font-mono ' +
  'text-exp-micro tracking-[0.06em] text-accent transition-colors duration-200 hover:bg-accent/10';

const MAX_ROUNDS: Record<Difficulty, number> = { easy: 3, hard: 5, 'super-hard': 8 };

function sequenceSpeed(round: number, diff: Difficulty) {
  const [base, step] = diff === 'easy' ? [700, 100] : diff === 'hard' ? [600, 80] : [500, 60];
  return Math.max(250, base - (round - 1) * step);
}

const randomSequence = (round: number) => Array.from({ length: round + 1 }, () => Math.floor(Math.random() * 6));

export default function SimonSays({ onWin, onLose, onCancel, defaultDifficulty }: SimonSaysProps) {
  // framer-motion animates in JS, so the stylesheet's reduced-motion rule
  // cannot stop it. Gate it here.
  const reduceMotion = useReducedMotion();

  const [gameState, setGameState] = useState<GameState>('difficulty-select');
  const [difficulty, setDifficulty] = useState<Difficulty | null>(defaultDifficulty ?? null);
  const [gamePhase, setGamePhase] = useState<GamePhase>('simon-turn');
  const [round, setRound] = useState(1);
  const [sequence, setSequence] = useState<number[]>([]);
  const [entered, setEntered] = useState<number[]>([]);
  const [lit, setLit] = useState<{ pad: number; n: number; ms: number } | null>(null);
  const [miss, setMiss] = useState<Miss | null>(null);
  const [roundFlash, setRoundFlash] = useState<number | null>(null);

  // Every scheduled step lives here so quitting or restarting mid-sequence
  // leaves nothing behind to light a pad or change state later.
  const timers = useRef<number[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);
  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  // Taps read this, not state, so two taps inside one render both count.
  const enteredRef = useRef<number[]>([]);
  const litCount = useRef(0);

  const light = useCallback(
    (pad: number, holdMs: number, noteMs: number) => {
      const n = ++litCount.current;
      setLit({ pad, n, ms: noteMs });
      later(() => setLit((cur) => (cur && cur.n === n ? null : cur)), holdMs);
    },
    [later],
  );

  const playSequence = useCallback(
    (seq: number[], speed: number) => {
      setGamePhase('simon-turn');
      // A gap before each note so a repeated pad visibly blinks.
      const gap = Math.max(60, Math.min(100, speed * 0.15));
      seq.forEach((pad, step) => {
        later(() => {
          const ms = playPad(pad, { duration: Math.max(0.35, speed / 700) });
          light(pad, speed - gap, ms);
        }, step * speed + gap);
      });
      later(() => setGamePhase('player-turn'), seq.length * speed + 500);
    },
    [later, light],
  );

  const startRound = useCallback(
    (r: number, diff: Difficulty, delay: number) => {
      const seq = randomSequence(r);
      setRound(r);
      setSequence(seq);
      setEntered([]);
      enteredRef.current = [];
      setGamePhase(r === 1 ? 'simon-turn' : 'between-rounds');
      setRoundFlash(r);
      later(() => setRoundFlash(null), Math.min(1000, delay - 300));
      later(() => playSequence(seq, sequenceSpeed(r, diff)), delay);
    },
    [later, playSequence],
  );

  const startGame = useCallback(
    (diff: Difficulty) => {
      unlockVoice();
      clearTimers();
      setDifficulty(diff);
      setMiss(null);
      setLit(null);
      setGameState('playing');
      startRound(1, diff, 1400);
    },
    [clearTimers, startRound],
  );

  const toSelect = useCallback(() => {
    clearTimers();
    setLit(null);
    setGameState('difficulty-select');
  }, [clearTimers]);

  const handleTap = useCallback(
    (pad: number) => {
      if (gamePhase !== 'player-turn' || !difficulty) return;
      const at = enteredRef.current.length;
      if (at >= sequence.length) return;

      const next = [...enteredRef.current, pad];
      enteredRef.current = next;
      setEntered(next);

      if (sequence[at] !== pad) {
        playWrong();
        light(pad, 280, 300);
        setMiss({ expected: sequence[at], played: pad, at });
        setGamePhase('between-rounds');
        later(() => {
          setGameState('game-over');
          onLose?.();
        }, 900);
        return;
      }

      const ms = playPad(pad, { duration: 0.7 });
      light(pad, 280, ms);

      if (next.length < sequence.length) return;
      setGamePhase('between-rounds');
      if (round >= MAX_ROUNDS[difficulty]) {
        later(() => {
          setGameState('victory');
          onWin?.(difficulty);
        }, 450);
      } else {
        later(() => startRound(round + 1, difficulty, 1600), 500);
      }
    },
    [gamePhase, difficulty, sequence, round, light, later, startRound, onLose, onWin],
  );

  // Browsers hold audio until a gesture; take the first one anywhere.
  useEffect(() => {
    const unlock = () => unlockVoice();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const show = useGlyphShow(gameState === 'difficulty-select' && !reduceMotion);

  const hasAutoStarted = useRef(false);
  useEffect(() => {
    if (defaultDifficulty && !hasAutoStarted.current) {
      hasAutoStarted.current = true;
      startGame(defaultDifficulty);
    }
  }, [defaultDifficulty, startGame]);

  const quitButton = (
    <button
      type="button"
      onClick={() => { clearTimers(); (onCancel ?? toSelect)(); }}
      className="cursor-pointer px-2 py-2 font-mono text-exp-micro tracking-[0.06em] text-fg-muted underline-offset-4
                 transition-colors duration-200 hover:text-fg hover:underline"
    >
      quit
    </button>
  );

  if (gameState === 'difficulty-select') {
    // The screen builds in order: glyphs light one by one like pads, the
    // title rises, the boxes draw their borders, then their contents.
    const EASE = [0.16, 1, 0.3, 1] as const;
    const rm = !!reduceMotion;
    const fade = (delay: number, y = 10) =>
      rm
        ? { initial: false as const }
        : {
            initial: { opacity: 0, y },
            animate: { opacity: 1, y: 0 },
            transition: { delay, duration: 0.6, ease: EASE },
          };

    return (
      <div className="flex flex-col items-center">
        <div className="mb-7 flex justify-center gap-2.5" aria-hidden="true">
          {PAD_SHAPES.map((shape, i) => (
            <motion.span
              key={shape}
              initial={rm ? false : { opacity: 0, scale: 0.4, filter: `drop-shadow(0 0 0px ${PAD_COLORS[shape]}00)` }}
              animate={{
                opacity: 1,
                scale: rm ? 1 : [0.4, 1.3, 1],
                filter: rm
                  ? `drop-shadow(0 0 0px ${PAD_COLORS[shape]}00)`
                  : [
                      `drop-shadow(0 0 0px ${PAD_COLORS[shape]}00)`,
                      `drop-shadow(0 0 14px ${PAD_COLORS[shape]}ff)`,
                      `drop-shadow(0 0 0px ${PAD_COLORS[shape]}00)`,
                    ],
              }}
              transition={{ delay: 0.1 + i * 0.09, duration: 0.55, times: [0, 0.35, 1], ease: 'easeOut' }}
            >
              <motion.span
                className="block"
                animate={{ opacity: show.active && show.lit !== i ? 0.4 : 1 }}
                transition={{ duration: 0.25 }}
              >
                {/* Keyed on the flash count so each flash replays from the start. */}
                <motion.span
                  key={show.flashes[i]}
                  className="block"
                  initial={show.flashes[i] === 0 ? false : { scale: 1, opacity: 1 }}
                  animate={
                    show.flashes[i] === 0
                      ? undefined
                      : {
                          scale: [1, 1.35, 1],
                          opacity: [1, 1, 1],
                          filter: [
                            `drop-shadow(0 0 0px ${PAD_COLORS[shape]}00)`,
                            `drop-shadow(0 0 14px ${PAD_COLORS[shape]}ff)`,
                            `drop-shadow(0 0 0px ${PAD_COLORS[shape]}00)`,
                          ],
                        }
                  }
                  transition={{ duration: 0.45, times: [0, 0.3, 1], ease: 'easeOut' }}
                  style={show.flashes[i] === 0 ? undefined : { position: 'relative', zIndex: 1 }}
                >
                  <PadGlyph shape={shape} size={26} active />
                </motion.span>
              </motion.span>
            </motion.span>
          ))}
        </div>

        <h3 className="mb-3 overflow-hidden pb-[0.08em] font-serif font-medium text-[clamp(38px,6vw,64px)] leading-[1.05] tracking-[-0.025em] text-fg">
          <motion.span
            className="block"
            initial={rm ? false : { y: '105%' }}
            animate={{ y: 0 }}
            transition={{ delay: 0.5, duration: 0.9, ease: EASE }}
          >
            Pattern Match
          </motion.span>
        </h3>
        <motion.p className="mb-10 text-exp-micro uppercase tracking-[0.2em] text-fg-muted" {...fade(0.8, 6)}>
          Remember the sequence
        </motion.p>

        <div className="mb-10 w-full max-w-xl">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {([
              { id: 'easy' as const, level: 1 as const },
              { id: 'hard' as const, level: 2 as const },
              { id: 'super-hard' as const, level: 3 as const },
            ]).map(({ id, level }, i) => (
              <motion.button
                key={id}
                onClick={() => startGame(id)}
                onMouseEnter={() => show.preview(MAX_ROUNDS[id] + 1)}
                onFocus={() => show.preview(MAX_ROUNDS[id] + 1)}
                onMouseLeave={show.stopPreview}
                onBlur={show.stopPreview}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                className="group/diff relative flex cursor-pointer flex-col items-center gap-2.5 px-4 py-5
                           text-fg-muted transition-colors duration-300 hover:text-accent"
              >
                {/* The border is drawn, not set, so it can trace itself in. */}
                <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
                  <motion.rect
                    x="0.5"
                    y="0.5"
                    width="calc(100% - 1px)"
                    height="calc(100% - 1px)"
                    fill="none"
                    strokeWidth="1"
                    className="stroke-rule transition-[stroke] duration-300 group-hover/diff:stroke-accent"
                    initial={rm ? false : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ delay: 1.0 + i * 0.1, duration: 0.7, ease: [0.65, 0, 0.35, 1] }}
                  />
                </svg>
                <motion.span className="flex flex-col items-center gap-2.5" {...fade(1.35 + i * 0.1, 8)}>
                  <DifficultyBars level={level} size={26} />
                  <span className="text-exp-label font-medium uppercase tracking-[0.14em]">{DIFFICULTY_LABEL[id]}</span>
                  <span className="text-exp-micro tracking-[0.06em] text-exp-dim">
                    {MAX_ROUNDS[id] + 1}-card sequence
                  </span>
                </motion.span>
              </motion.button>
            ))}
          </div>
        </div>

        {onCancel && <motion.div {...fade(1.8, 0)}>{quitButton}</motion.div>}
      </div>
    );
  }

  if (gameState === 'victory' && difficulty) {
    return (
      <WinTakeover
        sequence={sequence}
        difficulty={difficulty}
        onPlayAgain={() => startGame(difficulty)}
        onChangeDifficulty={toSelect}
        buttonClass={BTN}
        accentButtonClass={BTN_ACCENT}
      />
    );
  }

  if (gameState === 'game-over' && difficulty && miss) {
    const played = PAD_SHAPES[miss.played];
    const expected = PAD_SHAPES[miss.expected];
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center text-center"
      >
        <h3 className="mb-8 font-serif font-medium text-[clamp(44px,7vw,80px)] leading-[0.95] tracking-[-0.025em] text-fg">
          Not quite.
        </h3>
        <SequenceSlots sequence={sequence} entered={entered} wrongAt={miss.at} size={22} />
        <p
          className="mt-6 flex items-center gap-2 text-exp-body text-fg-sub"
          aria-label={`You played ${PAD_NAMES[played]}, it was ${PAD_NAMES[expected]}.`}
        >
          You played{' '}
          <span className="inline-flex items-center">
            <PadGlyph shape={played} size={20} active />,
          </span>{' '}
          it was{' '}
          <PadGlyph shape={expected} size={20} active />
        </p>
        <p className="mt-3 font-mono text-exp-micro uppercase tracking-[0.2em] text-fg-muted">
          {DIFFICULTY_LABEL[difficulty]} · round {round} of {MAX_ROUNDS[difficulty]}
        </p>
        <div className="mt-10 flex gap-3">
          <button type="button" onClick={toSelect} className={BTN}>
            change difficulty
          </button>
          <button type="button" onClick={() => startGame(difficulty)} className={BTN_ACCENT} autoFocus>
            try again
          </button>
        </div>
      </motion.div>
    );
  }

  const listening = gamePhase === 'player-turn';
  const maxRounds = difficulty ? MAX_ROUNDS[difficulty] : 1;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="pt-6">
      <div className="mb-4">
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="font-mono text-sm uppercase tracking-[0.18em] text-fg">
            Round {round}
            <span className="text-fg-muted"> / {maxRounds}</span>
          </h3>
          <p
            className="font-mono text-xs uppercase tracking-[0.18em]"
            style={{ color: listening ? 'var(--color-accent)' : 'var(--color-fg-muted)' }}
            aria-live="polite"
          >
            {gamePhase === 'simon-turn' && 'watch'}
            {gamePhase === 'player-turn' && 'your turn'}
            {gamePhase === 'between-rounds' && (miss ? '' : 'get ready')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {Array.from({ length: maxRounds }, (_, i) => (
            <motion.div
              key={i}
              className="flex-1"
              style={{ height: 4 }}
              animate={{
                backgroundColor: i < round ? 'var(--color-accent)' : 'var(--color-rule-strong)',
                opacity: i < round - 1 ? 0.55 : 1,
              }}
              transition={{ duration: 0.3 }}
            />
          ))}
        </div>
      </div>

      <div className="relative mb-5">
      <AnimatePresence>
        {roundFlash !== null && (
          <motion.div
            key={roundFlash}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
            initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: reduceMotion ? 1 : 1.02 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex flex-col items-center">
              <motion.span
                className="font-mono text-[clamp(20px,2.4vw,28px)] uppercase leading-none text-fg"
                initial={{ letterSpacing: reduceMotion ? '0.32em' : '0.6em' }}
                animate={{ letterSpacing: '0.32em' }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                style={{ marginRight: '-0.32em' }}
              >
                Round {roundFlash}
              </motion.span>
              <motion.span
                className="mt-3 block h-px w-24 bg-accent"
                initial={{ scaleX: reduceMotion ? 1 : 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.1, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              />
              <span className="mt-3 font-mono text-exp-micro uppercase tracking-[0.2em] text-fg-muted">
                {sequence.length} notes
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        {PAD_SHAPES.map((shape, index) => {
          const isLit = lit?.pad === index;
          const hue = PAD_COLORS[shape];
          const dimmed = !listening && !isLit;
          const faded = roundFlash !== null;

          return (
            <motion.button
              key={index}
              type="button"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: faded ? 0.12 : dimmed ? 0.35 : 1 }}
              transition={{
                scale: { type: 'spring', stiffness: 260, damping: 22, delay: index * 0.06 },
                opacity: { duration: 0.25 },
              }}
              onClick={() => handleTap(index)}
              disabled={!listening}
              aria-label={PAD_NAMES[shape]}
              style={{
                borderColor: isLit ? hue : 'var(--color-rule-strong)',
                boxShadow: isLit ? `0 0 40px -12px ${hue}` : 'none',
              }}
              className={`relative flex min-h-[110px] flex-col items-center justify-center overflow-hidden border p-3
                          transition-[border-color] duration-150 ${listening ? 'group cursor-pointer hover:border-fg-muted' : 'cursor-default'}`}
            >
              {/* The fill decays with the note: same start, same length. */}
              {lit && isLit && (
                <motion.span
                  key={lit.n}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ background: `radial-gradient(120% 140% at 50% 50%, ${hue}66 0%, ${hue}22 60%, ${hue}10 100%)` }}
                  initial={{ opacity: 1 }}
                  animate={{ opacity: reduceMotion ? 1 : 0.25 }}
                  transition={{ duration: lit.ms / 1000, ease: [0.2, 0.6, 0.3, 1] }}
                />
              )}
              <motion.span
                className="relative"
                animate={{ scale: isLit && !reduceMotion ? 1.18 : 1 }}
                transition={{ type: 'spring', stiffness: 600, damping: 18 }}
              >
                <span
                  className={`block transition-opacity duration-200 ${
                    isLit ? 'opacity-100' : listening ? 'opacity-75 group-hover:opacity-100' : 'opacity-50'
                  }`}
                >
                  <PadGlyph shape={shape} size={44} active />
                </span>
              </motion.span>
            </motion.button>
          );
        })}
      </div>
      </div>

      <div className="mb-6 flex min-h-9 justify-center">
        <SequenceSlots sequence={sequence} entered={entered} wrongAt={miss?.at} />
      </div>

      <div className="flex justify-center">{quitButton}</div>
    </motion.div>
  );
}
