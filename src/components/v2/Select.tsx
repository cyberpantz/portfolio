// A select with a styled list. It renders a real <select> first, so it works
// and submits before (or without) hydration; once hydrated, a button and a
// listbox stand in for it and the native select stays only to carry the value
// in the form. The button takes the id, so a <label htmlFor> keeps working.
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import './select.css';

export type SelectOption = string | { value: string; label: string };

interface Props {
  id: string;
  name?: string;
  options: readonly SelectOption[];
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  /** Classes for the visible control: the native select, then the button. */
  className?: string;
}

const norm = (o: SelectOption) => (typeof o === 'string' ? { value: o, label: o } : o);

export default function Select({ id, name, options, defaultValue, value, onChange, className = '' }: Props) {
  const opts = options.map(norm);
  const [own, setOwn] = useState(defaultValue ?? opts[0]?.value ?? '');
  const current = value ?? own;
  const [enhanced, setEnhanced] = useState(false);
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const optId = (i: number) => `${id}-opt-${i}`;
  const index = Math.max(0, opts.findIndex((o) => o.value === current));

  useEffect(() => setEnhanced(true), []);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.querySelector(`#${CSS.escape(optId(active))}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const choose = (i: number) => {
    const v = opts[i]?.value;
    if (v === undefined) return;
    if (value === undefined) setOwn(v);
    if (v !== current) onChange?.(v);
  };

  const show = (at = index) => {
    const r = wrap.current?.getBoundingClientRect();
    // Opens upward when the list would run off the bottom and there is room above.
    setUp(!!r && r.bottom + 280 > window.innerHeight && r.top > 280);
    setActive(at);
    setOpen(true);
  };

  // Typing a name moves to it: picks it while closed, highlights it while open.
  const typeahead = (key: string) => {
    const now = Date.now();
    const t = typed.current;
    t.text = now - t.at > 600 ? key : t.text + key;
    t.at = now;
    const from = open ? active : index;
    const order = [...opts.keys()].map((k) => (from + (t.text.length === 1 ? 1 : 0) + k) % opts.length);
    const hit = order.find((i) => opts[i].label.toLowerCase().startsWith(t.text.toLowerCase()));
    if (hit === undefined) return;
    if (open) setActive(hit);
    else choose(hit);
  };

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const last = opts.length - 1;
    const keys: Record<string, () => void> = open
      ? {
          ArrowDown: () => setActive((a) => Math.min(last, a + 1)),
          ArrowUp: () => setActive((a) => Math.max(0, a - 1)),
          Home: () => setActive(0),
          End: () => setActive(last),
          Enter: () => { choose(active); setOpen(false); },
          ' ': () => { choose(active); setOpen(false); },
          Escape: () => setOpen(false),
        }
      : {
          ArrowDown: () => show(),
          ArrowUp: () => show(),
          Home: () => show(0),
          End: () => show(last),
          Enter: () => show(),
          ' ': () => show(),
        };
    if (e.key === 'Tab') return setOpen(false);
    if (keys[e.key]) {
      e.preventDefault();
      keys[e.key]();
    } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      typeahead(e.key);
    }
  };

  return (
    <div ref={wrap} className="sel" data-enhanced={enhanced || undefined} data-open={open || undefined} data-up={up || undefined}>
      <select
        id={enhanced ? `${id}-native` : id}
        name={name}
        value={current}
        onChange={(e) => choose(opts.findIndex((o) => o.value === e.target.value))}
        className={enhanced ? 'sel-native' : className}
        tabIndex={enhanced ? -1 : undefined}
        aria-hidden={enhanced || undefined}
      >
        {opts.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {enhanced && (
        <>
          <button
            type="button"
            id={id}
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={`${id}-list`}
            aria-activedescendant={open ? optId(active) : undefined}
            className={`sel-btn ${className}`}
            onClick={() => (open ? setOpen(false) : show())}
            onKeyDown={onKey}
          >
            <span className="sel-value">{opts[index]?.label}</span>
            <span className="sel-chev" aria-hidden="true" />
          </button>
          <ul ref={list} id={`${id}-list`} role="listbox" aria-labelledby={id} className="sel-list" hidden={!open}>
            {opts.map((o, i) => (
              <li
                key={o.value}
                id={optId(i)}
                role="option"
                aria-selected={i === index}
                data-active={(open && i === active) || undefined}
                className="sel-opt"
                onPointerDown={(e) => e.preventDefault()}
                onPointerEnter={() => setActive(i)}
                onClick={() => { choose(i); setOpen(false); }}
              >
                {o.label}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
