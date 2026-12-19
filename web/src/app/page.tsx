import { StateArt } from '@/components/StateArt';
import {PageSchema} from '@/components/StructuredData';
import { Suspense } from 'react';
import Link from 'next/link';
import { pageMetadata } from '@/lib/metadata';
import { getCatalog } from '@/lib/catalog';
import { SiteNav } from '@/components/Chrome';
import { Hero } from '@/components/Hero';
import { HomeCourses } from '@/components/HomeCourses';
import { Journey } from '@/components/Journey';
import { ScrollWords } from '@/components/Live';
import { WorkspaceIcon } from '@/components/WorkspaceIcon';
import { Faq } from '@/components/Faq';
import { SwitchCta } from '@/components/SwitchCta';
import { Footer } from '@/components/Footer';
import s from './page.module.css';

export const metadata = pageMetadata('/');
const journey = [
  {
    kicker: 'Discover',
    title: 'Find your next skill',
    detail:
      'Explore course descriptions and curricula before choosing where to begin.',
    icon: 'book',
    label: 'A little curiosity. A new direction.',
    text: 'Start with what you want to learn. Look through the available lessons, level and instructor details to find your fit.',
    href: '/courses',
    action: 'Explore courses',
  },
  {
    kicker: 'Learn',
    title: 'Make time for learning',
    detail: 'Return to your enrolled courses and continue your lessons.',
    icon: 'profile',
    label: 'Your learning, in one place.',
    text: 'Your learner workspace brings your enrolled courses and lesson progress together, so you know where to go next.',
    href: '/dashboard/courses',
    action: 'Open my learning',
  },
  {
    kicker: 'Practise',
    title: 'Put your knowledge to work',
    detail: 'Follow the activities and assessments included in your course.',
    icon: 'check',
    label: 'Go from watching to doing.',
    text: 'Check the course curriculum for quizzes, assignments and other activities. Your course sets the requirements and available assessment formats.',
    href: '/guides',
    action: 'Read learning guides',
  },
  {
    kicker: 'Progress',
    title: 'See how far you have come',
    detail: 'Review your progress and keep your course work together.',
    icon: 'chart',
    label: 'One step closer to your goal.',
    text: 'Visit your dashboard to continue learning, find your course activities and review your own progress.',
    href: '/dashboard',
    action: 'Visit my dashboard',
  },
  {
    kicker: 'Achievement',
    title: 'Give your achievement a home',
    detail:
      'Find issued certificates in your account and verify a certificate number.',
    icon: 'award',
    label: 'Learning worth celebrating.',
    text: 'Certificate availability depends on your course requirements and approval. Issued credentials have their own public verification page.',
    href: '/verify',
    action: 'Verify a certificate',
  },
];

async function Topics() {
  const { categories } = await getCatalog();
  if (!categories.length)
    return (
      <div className={s.marquee}>
        <p className={s.topicIntro}>
          Your next chapter starts with a new skill.
        </p>
      </div>
    );
  return (
    <div className={s.marquee} aria-label="Course categories">
      <div className={s.track}>
        {[...categories, ...categories].map((c, i) => (
          <span key={`${c.slug}-${i}`} aria-hidden={i >= categories.length}>
            {c.name}
          </span>
        ))}
      </div>
    </div>
  );
}

async function Categories() {
  const { categories, error } = await getCatalog();
  if (!categories.length)
    return (
      <StateArt
        art={error ? 'teacher-python' : 'learner-python-class'}
        title={error ? 'Our shelves are being restocked' : 'A new direction starts here'}
        actions={<>
          <Link href="/guides">Explore learning guides <WorkspaceIcon kind="arrow" /></Link>
          <Link href="/contact">Talk to our team</Link>
        </>}
      >
        {error
          ? 'Course categories did not load just now. Give it a moment and refresh, or start with our learning guides.'
          : 'Course categories will appear here as soon as the catalogue opens. Until then, our learning guides are a good place to begin.'}
      </StateArt>
    );
  return (
    <div className={s.paths}>
      {categories.slice(0, 8).map((c, i) => (
        <Link
          key={c.slug}
          href={`/courses?category=${encodeURIComponent(c.name)}`}
          className={s.path}
          style={{
            ['--from' as string]: i % 2 ? '#2F6DB5' : '#17335A',
            ['--to' as string]: i % 2 ? '#74A7E3' : '#2F6DB5',
            ['--i' as string]: i,
          }}
        >
          <span className={s.pathGlow} aria-hidden />
          <WorkspaceIcon kind="book" />
          <h3>{c.name}</h3>
          <p>Find your next course in {c.name.toLowerCase()}.</p>
          <div className={s.pathFoot}>
            <span>
              {c.count} {c.count === 1 ? 'course' : 'courses'}
            </span>
            <WorkspaceIcon kind="arrow" />
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <div className={s.page}>
      <PageSchema path="/"/><SiteNav />
      <Hero />
      <main>
        <Suspense
          fallback={
            <div className={s.marquee}>
              <p className={s.topicIntro}>Explore your next skill.</p>
            </div>
          }
        >
          <Topics />
        </Suspense>
        <div id="courses">
          <ScrollWords
            label="Find your next course"
            text="Pick a goal. Discover practical courses. Make room for the skills that move you forward."
            accent={['goal', 'practical', 'forward']}
          >
            <Suspense fallback={<p>Loading courses…</p>}>
              <HomeCourses />
            </Suspense>
          </ScrollWords>
        </div>
        <Journey
          title="One place to learn, practise and prove it."
          steps={journey.map(st => ({
            ...st,
            screen: (
              <div className={s.featurePanel}>
                <span className={s.featureIcon}>
                  <WorkspaceIcon kind={st.icon} />
                </span>
                <small>{st.kicker}</small>
                <h3>{st.label}</h3>
                <p>{st.text}</p>
                <Link href={st.href}>
                  {st.action}
                  <WorkspaceIcon kind="arrow" />
                </Link>
              </div>
            ),
          }))}
        />
        <div className={s.wordsGap} />
        <ScrollWords
          dark
          label="Explore your direction"
          text="A fresh start. A new interest. Your next career move. Find a subject that speaks to where you want to go."
          accent={['fresh', 'next', 'go']}
        >
          <Suspense fallback={<p>Loading categories…</p>}>
            <Categories />
          </Suspense>
        </ScrollWords>
        <section style={{maxWidth: 1160, margin: '0 auto', padding: '64px 24px'}}>
          <p className={s.topicIntro}>A starting point for your next skill</p>
          <h2>Find a learning path that fits your goal.</h2>
          <p>Explore practical roadmaps for coding, creative work and everyday career skills.</p>
          <Link href="/learn">Explore skill learning paths →</Link>
        </section>
        <Faq />
        <SwitchCta />
      </main>
      <Footer />
    </div>
  );
}
