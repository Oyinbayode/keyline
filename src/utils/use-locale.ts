import type { RefObject } from 'react';
import { useLayoutEffect, useState } from 'react';
import { canonicalLocale } from './dates';

/**
 * The locale to format dates in: the `locale` prop, else the nearest `lang`
 * on an ancestor of `ref`, else the browser's own. The DOM is read once,
 * after mount, so the first render (and server rendering) uses the browser's.
 */
export function useLocale(ref: RefObject<HTMLElement | null>, locale?: string): string {
  const [fromDom, setFromDom] = useState<string>();

  useLayoutEffect(() => {
    setFromDom(canonicalLocale(ref.current?.closest('[lang]')?.getAttribute('lang')));
  }, [ref]);

  return canonicalLocale(locale) ?? fromDom ?? new Intl.DateTimeFormat().resolvedOptions().locale;
}
