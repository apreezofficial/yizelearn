import type {Metadata, Viewport} from 'next';
import {Suspense} from 'react';
import {siteUrl} from '@/lib/metadata';
import {Fredoka, Inter} from 'next/font/google';
import {CookieConsent} from '@/components/CookieConsent';
import {GoogleAnalytics} from '@/components/GoogleAnalytics';
import {ScrollReset} from '@/components/ScrollReset';
import {PrefsHost} from '@/components/FooterPrefs';
import {Help} from '@/components/Help';
import {Translator} from '@/components/Translator';
import {FirebasePush} from '@/components/FirebasePush';
import {RealtimeNotifications} from '@/components/RealtimeNotifications';
import {SiteSchema} from '@/components/StructuredData';
import './globals.css';

const sans = Inter({subsets: ['latin'], variable: '--font-sans', display: 'swap'});
// Rounded face closest to the logo's lettering, used for the big footer wordmark.
const logo = Fredoka({subsets: ['latin'], weight: ['600'], variable: '--font-logo', display: 'swap'});

export const metadata: Metadata = {
  metadataBase: siteUrl,
  verification: {google: 'rZ8kn-cU8OiNG5_NVnxjCfj-v9o-UZqEcqaV39YpGzc'},
  title: {default: 'Learn practical skills. Build your next chapter. · yizelearn', template: '%s · yizelearn'},
  description: 'Build useful skills with practical online courses in tech, creativity and business on yizelearn.',
  applicationName: 'yizelearn',
  icons: {
    icon: [{url: '/favicon-96x96.png', sizes: '96x96', type: 'image/png'}, {url: '/favicon.svg', type: 'image/svg+xml'}],
    shortcut: '/favicon.ico',
    apple: [{url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png'}],
  },
  manifest: '/manifest.webmanifest',
  referrer: 'strict-origin-when-cross-origin',
};

export const viewport: Viewport = {
  themeColor: [{media: '(prefers-color-scheme: light)', color: '#FFFFFF'}, {media: '(prefers-color-scheme: dark)', color: '#0B1A2E'}],
};

export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="en" className={`${sans.variable} ${logo.variable}`}><body><ScrollReset/><Suspense fallback={null}><GoogleAnalytics/></Suspense><RealtimeNotifications/><Suspense fallback={null}><FirebasePush/></Suspense><SiteSchema/>{children}<Suspense fallback={null}><Help /></Suspense><CookieConsent /><PrefsHost /><Translator /></body></html>;
}
