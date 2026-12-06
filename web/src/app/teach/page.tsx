import {PageSchema} from '@/components/StructuredData';
import {pageMetadata} from '@/lib/metadata';
import Link from 'next/link';
import {SolidIcon} from '@/components/SolidIcon';
import {ArrowRight01Icon} from '@/components/SolidIcon';
import {OfferBar, SiteNav} from '@/components/Chrome';
import {Footer} from '@/components/Footer';
import {TeachBand, TeachBar, TeachHero, TeachWays} from '@/components/Teach';
import {teachingTopics as categories} from '@/lib/teaching-topics';
import s from './teach.module.css';

export const metadata = pageMetadata("/teach");

const steps = [
  {n: '01', title: 'Plan your course', text: 'Pick one skill and one clear result. Break it into short lessons that each take a few minutes to finish.'},
  {n: '02', title: 'Record your lessons', text: 'A phone, a quiet corner and your voice are enough. Add a quiz after each lesson so learners can check themselves.'},
  {n: '03', title: 'Publish your course', text: 'Send your course for review. Once it is approved, learners can find it and start.'},
];
const help = [
  {title: 'Instructor guide', text: 'Step-by-step help for planning, filming and publishing your first course.'},
  {title: 'Review before you publish', text: 'Our team checks every course for quality and gives feedback before learners see it.'},
  {title: 'Support when you need it', text: 'Message us from the app or by email and we will get back to you.'},
];
const stats = [['Plan', 'a practical learning outcome'], ['Create', 'short lessons and activities'], ['Publish', 'after course review'], ['Support', 'your learners as they grow']];

export default function TeachPage() {
  return <div className={s.page}>
    <OfferBar />
    <PageSchema path="/teach"/><SiteNav />
    <main><TeachHero />
    <TeachBand />

    <section className={s.sec}>
      <div className={s.head}><h2>One place, every way to teach</h2><p>Choose how you want to share what you know. Everything runs through one account.</p></div>
      <TeachWays />
    </section>

    <section className={`${s.sec} ${s.tight}`}>
      <div className={s.head}><h2>From idea to first learners in three steps</h2></div>
      <ol className={s.steps}>{steps.map(x => <li key={x.n}><span>{x.n}</span><h3>{x.title}</h3><p>{x.text}</p></li>)}</ol>
    </section>

    <section className={s.dark}>
      <div className={s.stats}>{stats.map(([n, l]) => <div key={l}><b>{n}</b><span>{l}</span></div>)}</div>
    </section>

    <section className={s.sec}>
      <div className={s.head}><h2>What you can teach</h2><p>Explore subject ideas for your course, from technical skills to communication and personal development.</p></div>
      <div className={s.cats}>{categories.map(c => <div key={c.name} className={s.cat}><h3>{c.name}</h3><p>{c.topics.join(' · ')}</p></div>)}</div>
    </section>

    <section className={`${s.sec} ${s.tight}`}>
      <div className={s.head}><h2>You are not alone</h2><p>We help you from your first lesson to your first learners.</p></div>
      <div className={s.help}>{help.map(h => <div key={h.title}><h3>{h.title}</h3><p>{h.text}</p></div>)}</div>
    </section>

    <section className={s.cta}>
      <h2>Your next chapter starts with what you know</h2>
      <p>Explore the teaching journey, set up your profile and share the skills you use every day.</p>
      <Link href="/teach/start" className={s.ctaBtn}>Start teaching <SolidIcon icon={ArrowRight01Icon} size={18} strokeWidth={2.2} /></Link>
    </section>
    </main><Footer />
    <TeachBar />
  </div>;
}
