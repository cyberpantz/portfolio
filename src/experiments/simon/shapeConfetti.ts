/** Confetti cut from the six pad glyphs, each in its own hue. */
import confetti from 'canvas-confetti';
import { PAD_SHAPES, PAD_COLORS, PAD_PATHS } from './glyphs';

export function fireShapeConfetti(level: 1 | 2 | 3): () => void {
  const canvas = document.createElement('canvas');
  // Above the takeover layer (z-60); never takes a click.
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:70';
  document.body.appendChild(canvas);
  const fire = confetti.create(canvas, { resize: true, disableForReducedMotion: true });

  const shapes = PAD_SHAPES.map((s) => ({ shape: confetti.shapeFromPath({ path: PAD_PATHS[s] }), color: PAD_COLORS[s] }));
  const burst = (count: number, origin: { x: number; y: number }, angle = 90, spread = 100) => {
    for (const { shape, color } of shapes) {
      fire({ particleCount: Math.round(count / shapes.length), shapes: [shape], colors: [color], origin, angle, spread, scalar: 1.4, startVelocity: 48, ticks: 260, gravity: 0.9 });
    }
  };

  const timers: number[] = [];
  const counts = { 1: 80, 2: 160, 3: 160 } as const;
  burst(counts[level], { x: 0.5, y: 0.55 });
  if (level >= 2) {
    timers.push(window.setTimeout(() => { burst(50, { x: 0, y: 0.75 }, 60, 55); burst(50, { x: 1, y: 0.75 }, 120, 55); }, 250));
  }
  if (level === 3) {
    timers.push(window.setTimeout(() => burst(220, { x: 0.5, y: 0.35 }, 90, 160), 900));
  }

  return () => {
    timers.forEach(clearTimeout);
    fire.reset();
    canvas.remove();
  };
}
