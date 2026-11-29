// Panel choices that survive closing and reopening the panel. Memory only: a page reload starts fresh.
import { useCallback, useState } from "react";

const store = new Map<string, unknown>();
export const forgetPanelChoices = () => store.clear();

/** useState that keeps its value under `key` for this page session; with key null it is plain useState. */
export function useRemembered<T>(key: string | null, initial: T): [T, (next: T | ((old: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => (key !== null && store.has(key) ? (store.get(key) as T) : initial));
  const set = useCallback((next: T | ((old: T) => T)) => {
    setValue((old) => {
      const v = typeof next === "function" ? (next as (o: T) => T)(old) : next;
      if (key !== null) store.set(key, v);
      return v;
    });
  }, [key]);
  return [value, set];
}
