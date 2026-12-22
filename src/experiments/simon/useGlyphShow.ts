/**
 * Lights the start screen's glyph row: two short demo sequences after the
 * build, and a preview of a difficulty's length on hover. Flashes are
 * counters, one per glyph; a change replays that glyph's flash.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { playPad, voiceReady } from './voice';

const BUILD_MS = 1800;
const DEMO_FIRST_MS = 3000;
const DEMO_REST_MS = 4500;
const DEMO_STEP_MS = 350;
const PREVIEW_STEP_MS = 230;

const random = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 6));

export function useGlyphShow(enabled: boolean) {
  const [flashes, setFlashes] = useState<number[]>(() => Array(6).fill(0));
  const [active, setActive] = useState(false);
  const [lit, setLit] = useState<number | null>(null);
  const timers = useRef<number[]>([]);

  const clear = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setActive(false);
    setLit(null);
  }, []);

  const play = useCallback((seq: number[], step: number, at: number, sound: boolean) => {
    const t = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
    t(() => setActive(true), at);
    seq.forEach((pad, i) =>
      t(() => {
        setLit(pad);
        setFlashes((f) => f.map((v, k) => (k === pad ? v + 1 : v)));
        if (sound && voiceReady()) playPad(pad, { duration: 0.45, velocity: 0.22 });
      }, at + i * step),
    );
    t(() => {
      setActive(false);
      setLit(null);
    }, at + seq.length * step + 250);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const first = BUILD_MS + DEMO_FIRST_MS;
    const a = random(3 + Math.round(Math.random()));
    const b = random(3 + Math.round(Math.random()));
    play(a, DEMO_STEP_MS, first, false);
    play(b, DEMO_STEP_MS, first + a.length * DEMO_STEP_MS + DEMO_REST_MS, false);

    const onHide = () => document.hidden && clear();
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      clear();
    };
  }, [enabled, play, clear]);

  const preview = useCallback(
    (length: number) => {
      if (!enabled) return;
      clear();
      play(random(length), PREVIEW_STEP_MS, 0, true);
    },
    [enabled, clear, play],
  );

  return { flashes, active, lit, preview, stopPreview: clear };
}
