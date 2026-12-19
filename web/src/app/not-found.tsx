import Link from 'next/link';
import {SiteNav} from '@/components/Chrome';
import {Footer} from '@/components/Footer';
import {scene} from '@/lib/characters';

export const metadata = {title: 'Page not found', robots: {index: false}};

export default function NotFound() {
  return <>
    <SiteNav />
    <main style={{display: 'grid', justifyItems: 'center', gap: 14, padding: '72px 20px 96px', textAlign: 'center'}}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small static illustration */}
      <img src={scene('learner-live-class')} alt="" width={340} height={277} style={{width: 'min(340px, 80%)', height: 'auto'}} />
      <h1 style={{margin: 0}}>We could not find that page</h1>
      <p style={{margin: 0, color: 'var(--muted)', maxWidth: 440}}>The link may be old or mistyped. Let us get you back to learning.</p>
      <p style={{display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center', margin: '8px 0 0'}}>
        <Link href="/courses" style={{padding: '12px 22px', borderRadius: 12, background: 'var(--blue700)', color: '#fff', fontWeight: 700, textDecoration: 'none'}}>Browse courses</Link>
        <Link href="/" style={{padding: '12px 22px', borderRadius: 12, border: '1px solid var(--sand-line)', color: 'inherit', fontWeight: 700, textDecoration: 'none'}}>Go home</Link>
      </p>
    </main>
    <Footer />
  </>;
}
