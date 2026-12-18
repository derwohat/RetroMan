import { useCallback, useState } from "react";

/**
 * "Changed" for a card that saves itself (Codebook product-standards.md,
 * "Karte mit Kopfband: Speichern erscheint bei Änderung", rule 1): the form
 * differs from the last saved state, compared by VALUE. Putting a field back
 * to what is saved leaves nothing to save, and the card goes quiet again.
 */
export type DirtyValues = Record<string, string | number | boolean | null>;

export function valuesEqual(a: DirtyValues, b: DirtyValues): boolean {
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => Object.hasOwn(b, key) && a[key] === b[key]);
}

export interface Dirty<T extends DirtyValues> {
  /** True when the current values differ from the saved ones. False while still loading. */
  dirty: boolean;
  /**
   * Declare these values as the saved state. Call it in the SAME handler that
   * sets the form fields (after loading, after saving): React batches both
   * into one render, so the card never shows "changed" for a moment.
   */
  markClean: (saved: T) => void;
}

export function useDirty<T extends DirtyValues>(current: T): Dirty<T> {
  // null until the data has loaded: nothing counts as changed before that.
  const [saved, setSaved] = useState<T | null>(null);
  const markClean = useCallback((next: T) => setSaved(next), []);
  return { dirty: saved !== null && !valuesEqual(saved, current), markClean };
}
