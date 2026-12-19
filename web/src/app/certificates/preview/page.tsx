import {GoRight} from '@/components/Glyph';
import Link from 'next/link';
export default function Page(){return <main className="contact"><h1>Certificate templates</h1><p>Templates are managed by the course instructor. Your issued certificates are available in your account.</p><Link href="/dashboard/certificates">My certificates<GoRight /></Link></main>;}
