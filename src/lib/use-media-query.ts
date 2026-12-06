import { useSyncExternalStore } from 'react';

/** Phones in either orientation: too little room for the editor and the preview side by side. */
export const COMPACT_QUERY = '(max-width: 767px), (max-height: 500px)';

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
