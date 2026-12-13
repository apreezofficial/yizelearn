'use client';

import {usePathname} from 'next/navigation';
import {useEffect, useRef} from 'react';
import {readConsent} from '@/lib/consent';

const ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

type GtagWindow = Window & {dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void};

/**
 * Google Analytics 4. Nothing loads unless NEXT_PUBLIC_GA_MEASUREMENT_ID is set AND the visitor accepted Analytics cookies.
 * Withdrawing consent stops collection straight away (GA's own opt-out flag) for the rest of the visit.
 */
export function GoogleAnalytics() {
  const loaded = useRef(false);
  const pathname = usePathname();

  useEffect(() => {
    if (!ID) return;
    const w = window as unknown as GtagWindow & Record<string, unknown>;
    const apply = () => {
      const allowed = readConsent()?.analytics === true;
      w[`ga-disable-${ID}`] = !allowed;
      if (!allowed || loaded.current) return;
      loaded.current = true;
      w.dataLayer = w.dataLayer ?? [];
      const layer = w.dataLayer as unknown[];
      w.gtag = (...args: unknown[]) => { layer.push(args); };
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
      document.head.appendChild(script);
      w.gtag('js', new Date());
      w.gtag('config', ID, {send_page_view: false});
    };
    apply();
    window.addEventListener('yz-consent', apply);
    return () => window.removeEventListener('yz-consent', apply);
  }, []);

  // Single-page navigations do not reload the page, so report each new page ourselves.
  useEffect(() => {
    const w = window as GtagWindow;
    if (!ID || !loaded.current || !w.gtag || readConsent()?.analytics !== true) return;
    w.gtag('event', 'page_view', {page_path: pathname, page_location: window.location.href, page_title: document.title});
  }, [pathname]);

  return null;
}
