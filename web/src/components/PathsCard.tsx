import Image from 'next/image';
import Link from 'next/link';
import {scene} from '@/lib/characters';
import {PencilSquareIcon} from '@heroicons/react/24/solid';
import {SolidIcon, ArrowRight01Icon, SourceCodeIcon, Megaphone01Icon} from './SolidIcon';
import s from './PathsCard.module.css';

const PATHS = [
  {icon: SourceCodeIcon, label: 'Coding'},
  {icon: PencilSquareIcon, label: 'Creative work'},
  {icon: Megaphone01Icon, label: 'Career skills'},
];

/** The "find a learning path" call to action on the homepage. */
export function PathsCard() {
  return <section className={s.wrap}>
    <div className={s.card}>
      <div className={s.copy}>
        <p className={s.eyebrow}>A starting point for your next skill</p>
        <h2>Find a learning path that fits your goal.</h2>
        <p>Explore practical roadmaps for coding, creative work and everyday career skills.</p>
        <ul className={s.chips}>{PATHS.map(x => <li key={x.label}><SolidIcon icon={x.icon} size={16} />{x.label}</li>)}</ul>
        <Link href="/learn" className={s.cta}>Explore skill learning paths <SolidIcon icon={ArrowRight01Icon} size={18} /></Link>
      </div>
      <div className={s.art} aria-hidden>
        <span className={`${s.blob} ${s.b1}`} /><span className={`${s.blob} ${s.b2}`} />
        <Image src={scene('learner-python-class')} alt="" width={420} height={380} />
      </div>
    </div>
  </section>;
}
