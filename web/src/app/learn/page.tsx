import Link from 'next/link';
import {SiteNav} from '@/components/Chrome';
import {Footer} from '@/components/Footer';
import {JsonLd, PageSchema} from '@/components/StructuredData';
import {WorkspaceIcon} from '@/components/WorkspaceIcon';
import {absoluteUrl, pageMetadata} from '@/lib/metadata';
import {learningPath, learningTopics} from '@/lib/learning-topics';
import s from './learn.module.css';
export const metadata = pageMetadata('/learn');
export default function LearnPage() {
  return <div className={s.page}><SiteNav/><main className={s.container}>
    <PageSchema path="/learn"/>
    <JsonLd data={{'@context': 'https://schema.org', '@type': 'ItemList', name: 'Skill learning roadmaps', itemListElement: learningTopics.map((topic, i) => ({'@type': 'ListItem', position: i + 1, name: topic.name, url: absoluteUrl(learningPath(topic.slug))}))}}/>
    <nav className={s.crumbs} aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Learn</span></nav>
    <header className={s.hero}><span className={s.kicker}>A direction for your next chapter</span><h1>Find a skill.<br/>Make a plan. Start learning.</h1><p>Not sure where to begin? Explore practical roadmaps for technical, creative and workplace skills. Understand the foundations, pick a practice project and learn what to look for in a course.</p><div className={s.actions}><Link href="/courses" className={s.button}>Browse available courses <WorkspaceIcon kind="arrow"/></Link><Link href="/guides" className={`${s.button} ${s.secondary}`}>Using yizelearn</Link></div></header>
    <section aria-label="Explore learning roadmaps" className={s.grid}>{learningTopics.map(topic => <article className={s.card} key={topic.slug}><h2>{topic.name}</h2><p>{topic.audience}</p><Link href={learningPath(topic.slug)}>Explore {topic.name}</Link></article>)}</section>
    <section className={s.section}><h2>Choose a skill you can put to work.</h2><div className={s.two}><article className={s.card}><h3>Start with a real task</h3><p>Choose something you want to do: build a website, explain a report, publish useful content or present an idea. A clear task helps you decide what to practise first.</p></article><article className={s.card}><h3>Check the course before you enrol</h3><p>Read the prerequisites, curriculum and learning outcomes. Compare them with your goal and available study time. Check each course’s details for assessments, access and certificate requirements.</p></article></div></section>
  </main><Footer/></div>;
}
