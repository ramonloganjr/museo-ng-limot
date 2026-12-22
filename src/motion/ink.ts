/** Attention restores memory: which drawings this device has already brought back, and how each is painted. */
const KEY = 'museo:ink';
export function restored(): Set<string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return new Set(Array.isArray(saved) ? saved.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}
export function remember(id: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...restored().add(id)]));
  } catch {
    // Without storage the drawing is still inked for this visit.
  }
  dispatchEvent(new CustomEvent('museo:ink', { detail: id }));
}

/** One faded drawing. The scene moves `amount`; whoever holds `paint` shows it. */
export type InkJob = {
  id: string;
  figure: HTMLElement;
  amount: number;
  done: boolean;
  paint: (amount: number) => void;
  /** Hands the drawing back to the SVG mask. */
  useMask: () => void;
  onDone: (() => void) | null;
};
