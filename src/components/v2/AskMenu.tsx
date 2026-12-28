import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { pluck, run, wakeTones } from './contact-tones';

/**
 * "What's this about", asked before the form is shown. Radio buttons underneath,
 * so screen readers get a plain group and the answer is sent with the form.
 * Choosing one opens the rest: that is CSS (.ask-form in v2.css), so it works
 * without this script. The script adds the line that follows the pointer, the
 * sounds, and the choice moving up to stand alone with a way back.
 */

const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface Props {
  name: string;
  legend: string;
  options: readonly string[];
}

export default function AskMenu({ name, legend, options }: Props) {
  const list = useRef<HTMLDivElement>(null);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [near, setNear] = useState<number | null>(null);
  const at = near ?? 0;

  useEffect(() => {
    // A browser going back can restore the choice before this script is here to see it made.
    const had = inputs.current.findIndex((el) => el?.checked);
    if (had >= 0) setPicked(had);
    // The speaker button in the masthead: turned on, it answers with a sound.
    const heard = (e: Event) => {
      if (!(e as CustomEvent<boolean>).detail) return;
      wakeTones();
      run([2, 4]);
    };
    window.addEventListener('fy-sound', heard);
    return () => window.removeEventListener('fy-sound', heard);
  }, []);

  // The options keep their places while hidden; only the list's height and the
  // chosen one's lift change, so going back is the same move in reverse.
  const place = useCallback(() => {
    const el = list.current;
    if (!el) return;
    const items = [...el.querySelectorAll<HTMLElement>('.ask')];
    const last = items[items.length - 1];
    const chosen = picked === null ? null : items[picked];
    el.style.height = `${chosen ? chosen.offsetHeight : last.offsetTop + last.offsetHeight}px`;
    el.style.setProperty('--lift', `${chosen ? -chosen.offsetTop : 0}px`);
    el.style.setProperty('--at', `${items[at].offsetTop + items[at].offsetHeight / 2}px`);
  }, [at, picked]);
  useClientLayoutEffect(place, [place]);
  useEffect(() => {
    window.addEventListener('resize', place);
    document.fonts?.ready.then(place);
    return () => window.removeEventListener('resize', place);
  }, [place]);

  const hover = (i: number) => {
    if (picked !== null || i === near) return;
    setNear(i);
    pluck(i, { level: 0.5 });
  };

  const pick = (i: number) => {
    wakeTones();
    run([i, i + 2], { gap: 90, level: 0.5 });
    setNear(i);
    setPicked(i);
  };

  const back = () => {
    if (picked === null) return;
    const input = inputs.current[picked];
    wakeTones();
    run([picked + 2, picked], { gap: 90, level: 0.4 });
    if (input) {
      input.checked = false;
      input.focus({ preventScroll: true });
    }
    setPicked(null);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, i: number) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (step) {
      // Arrows choose a radio outright, which here would hide the rest: let them only look.
      e.preventDefault();
      if (picked === null) inputs.current[(i + step + options.length) % options.length]?.focus();
    } else if (e.key === 'Enter') {
      // Enter on a radio would send the form it has not opened yet.
      e.preventDefault();
      if (picked === null) e.currentTarget.click();
    }
  };

  return (
    <div>
      <p id={`${name}-ask`} className="mb-3 text-meta font-medium tracking-[0.16em] uppercase text-muted">{legend}</p>
      <div className="relative">
        <div
          ref={list}
          role="radiogroup"
          aria-labelledby={`${name}-ask`}
          className="ask-list"
          data-picked={picked === null ? undefined : ''}
        >
          <span className="ask-line" aria-hidden="true" />
          {options.map((label, i) => (
            <label
              key={label}
              className="ask"
              data-chosen={picked === i ? '' : undefined}
              style={{ '--n': i } as React.CSSProperties}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') hover(i); }}
            >
              <input
                ref={(el) => { inputs.current[i] = el; }}
                type="radio"
                name={name}
                value={label}
                className="sr-only"
                onChange={() => pick(i)}
                onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) hover(i); }}
                onKeyDown={(e) => onKeyDown(e, i)}
              />
              <span className="ask-text">{label}</span>
            </label>
          ))}
        </div>
        <button type="button" className="ask-back" data-on={picked === null ? undefined : ''} aria-label="Choose something else" onClick={back}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 12H4M10 6l-6 6 6 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
