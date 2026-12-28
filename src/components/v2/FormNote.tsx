import { useEffect, useState, type CSSProperties } from 'react';

/**
 * The moving parts of a form's messages, shared by HireForm and ContactForm.
 * Styles are in v2.css under "form messages".
 *
 * A message that has been cleared stays in the page just long enough to leave,
 * hidden from screen readers from the moment it starts to.
 */

const LEAVE_MS = 320;

function useLinger<T>(value: T | null): T | null {
  const [shown, setShown] = useState(value);
  if (value !== null && value !== shown) setShown(value);
  useEffect(() => {
    if (value !== null) return;
    const t = window.setTimeout(() => setShown(null), LEAVE_MS);
    return () => clearTimeout(t);
  }, [value]);
  return value ?? shown;
}

/** Set on a field and its message together, so a failed send marks them top to bottom. */
export const inOrder = (n: number) => ({ '--order': n }) as CSSProperties;

export function FieldError({ id, message, order = 0 }: { id: string; message?: string; order?: number }) {
  const shown = useLinger(message || null);
  return (
    <div className="note" data-open={message ? '' : undefined} aria-hidden={message ? undefined : true} style={inOrder(order)}>
      <div className="note-clip">
        {/* Keyed, so a changed message arrives like a new one. */}
        <span key={shown} id={id} className="note-text block pt-1.5 text-meta text-danger">
          {shown}
        </span>
      </div>
    </div>
  );
}

export type Status = { text: string; kind: 'idle' | 'busy' | 'ok' | 'error' };

export function FormStatus({ status }: { status: Status }) {
  const shown = useLinger(status.text ? status : null);
  const leaving = !status.text;
  return (
    // The live region itself never unmounts: one added along with its text is often not read out.
    <p role="status" aria-live="polite" className="overflow-hidden text-caption">
      {shown && (
        <span
          key={shown.text}
          aria-hidden={leaving || undefined}
          data-leaving={leaving ? '' : undefined}
          className={`note-status ${shown.kind === 'error' ? 'text-danger' : 'text-ink-2'}`}
        >
          {shown.kind === 'ok' && (
            <svg className="note-tick" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="M2.5 8.5 6.5 12.5 13.5 4" pathLength={1} />
            </svg>
          )}
          <span>{shown.text}</span>
        </span>
      )}
    </p>
  );
}
