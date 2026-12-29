/**
 * Which type of exploration is showing. The grid and the list each have a row
 * of buttons; both rows and both views follow the one choice made here.
 */
export interface Filter {
  type(): string;
  /** Whether a type is showing under the current choice. */
  has(type: string): boolean;
  set(key: string): void;
  watch(fn: () => void): void;
}

export function makeFilter(doc: Document = document): Filter {
  const buttons = [...doc.querySelectorAll<HTMLButtonElement>('[data-types] button')];
  const items = [...doc.querySelectorAll<HTMLElement>('[data-list-type]')];
  const typesOf = new Map(buttons.map((b) => [b.dataset.key!, b.dataset.of ? b.dataset.of.split('|') : null]));
  const watchers: (() => void)[] = [];
  let key = 'all';

  const has = (type: string) => typesOf.get(key)?.includes(type) ?? true;
  function set(next: string) {
    if (next === key || !typesOf.has(next)) return;
    key = next;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.key === key));
    for (const el of items) el.hidden = !has(el.dataset.listType!);
    for (const fn of watchers) fn();
  }

  for (const b of buttons) b.addEventListener('click', () => set(b.dataset.key!));
  // Hidden until now: without the script the buttons would do nothing.
  for (const row of doc.querySelectorAll<HTMLElement>('[data-types]')) row.hidden = false;
  return { type: () => key, has, set, watch: (fn) => void watchers.push(fn) };
}
