import Link from 'next/link';
import {notFound} from 'next/navigation';
import {SiteNav} from '@/components/Chrome';
import {Footer} from '@/components/Footer';
import {CourseCard} from '@/components/CourseCard';
import {PageSchema} from '@/components/StructuredData';
import {WorkspaceIcon} from '@/components/WorkspaceIcon';
import {getCatalog} from '@/lib/catalog';
import {getLearningTopic, learningPath, learningTopics} from '@/lib/learning-topics';
import s from '@/app/learn/learn.module.css';

export async function LearningPage({slug}: {slug: string}) {
  const topic = getLearningTopic(slug);
  if (!topic) notFound();
  const catalog = await getCatalog();
  const courses = catalog.courses.filter(course => {
    const text = `${course.title} ${course.subtitle ?? ''} ${course.category}`.toLowerCase();
    return topic.terms.some(term => new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text));
  }).slice(0, 6);
  const related = learningTopics.filter(item => item.slug !== slug);
  return <div className={s.page}><SiteNav/><main className={s.container}>
    <PageSchema path={learningPath(slug)}/>
    <nav className={s.crumbs} aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/learn">Learn</Link><span aria-hidden="true">/</span><span aria-current="page">{topic.name}</span></nav>
    <header className={s.hero}><span className={s.kicker}>Your learning roadmap</span><h1>{topic.title}</h1><p>{topic.intro}</p><div className={s.actions}><a href="#roadmap" className={s.button}>Explore the roadmap <WorkspaceIcon kind="arrow"/></a><a href="#available-courses" className={`${s.button} ${s.secondary}`}>See available courses</a></div></header>
    <div className={s.two}><section className={s.card}><h2>Who this is for</h2><p>{topic.audience}</p></section><section className={s.card}><h2>Before you begin</h2><p>{topic.prerequisites}</p></section></div>
    <section className={s.section} id="roadmap"><h2>Your {topic.name} learning path</h2><ol className={s.steps}>{topic.steps.map(step => <li key={step.title}><h3>{step.title}</h3><p>{step.text}</p></li>)}</ol></section>
    <section className={`${s.section} ${s.project}`}><span className={s.kicker}>Put it into practice</span><h2>{topic.project.title}</h2><p>{topic.project.text}</p></section>
    <section className={s.section}><h2>How to choose a {topic.name} course</h2><p>{topic.choose}</p></section>
    <section className={s.section} id="available-courses"><h2>Available {topic.name} courses</h2>
      {catalog.error ? <p role="status">We couldn’t load the latest course availability. Please try the catalogue again shortly.</p> : courses.length ? <div className={s.courseGrid}>{courses.map(course => <CourseCard key={course.id} course={course}/>)}</div> : <p>No matching courses are currently listed. You can still use this roadmap to guide your practice and browse the catalogue for other subjects.</p>}
      <Link className={s.button} href={`/courses?q=${encodeURIComponent(topic.search)}`}>Search the course catalogue <WorkspaceIcon kind="arrow"/></Link>
    </section>
    <section className={`${s.section} ${s.questions}`}><h2>Questions about learning {topic.name}</h2>{topic.questions.map(({q, a}) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
    <section className={s.section}><h2>Explore another direction</h2><div className={s.related}>{related.map(item => <Link key={item.slug} href={learningPath(item.slug)}>{item.name}</Link>)}</div></section>
  </main><Footer/></div>;
}
