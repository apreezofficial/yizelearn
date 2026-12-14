'use client';

import {useEffect} from 'react';

/**
 * Opens every fresh visit at the top of the page. Browsers otherwise restore the scroll position from the last visit,
 * which is how a page can open at the bottom. Back and forward still return to where you were, and links to a
 * section (such as /#how-it-works) still jump to that section.
 */
export function ScrollReset() {
  useEffect(() => {
    const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (entry?.type === 'back_forward') return;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (!location.hash) window.scrollTo(0, 0);
  }, []);
  return null;
}
