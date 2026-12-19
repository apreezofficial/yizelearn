'use client';
import {GoRight} from '@/components/Glyph';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from '@/lib/session';
import { scene } from '@/lib/characters';
import { SolidIcon, Award01Icon, BookOpen01Icon, GridViewIcon, Video01Icon, CheckmarkCircle02Icon, UserGroupIcon } from './SolidIcon';
import { Logo } from './Logo';
import { ApplyToTeach } from './InstructorApplications';
import s from './TeachingStart.module.css';
const STEPS = [
  {icon: Award01Icon, title: 'Set up your instructor profile', text: 'Add your photo, headline and a short bio so learners know who is teaching them.'},
  {icon: BookOpen01Icon, title: 'Create a course and choose its category', text: 'Name your course, pick where it belongs and say who it is for.'},
  {icon: GridViewIcon, title: 'Build modules, lessons and activities', text: 'Break the course into short modules and lessons, with quizzes and tasks that keep people moving.'},
  {icon: Video01Icon, title: 'Upload teaching material and set pricing', text: 'Add videos and files, then choose a price, or make the course free.'},
  {icon: CheckmarkCircle02Icon, title: 'Submit for publication review', text: 'Work through the checklist and send it to our team. We reply by email.'},
  {icon: UserGroupIcon, title: 'Support learners and grade their work', text: 'Answer questions, run live classes and mark assignments once people enrol.'},
];

export function TeachingStart() {
  const session = useSession();
  const role = session?.user.role;
  const instructor = role === 'instructor';
  const admin = role === 'admin';
  const applying = !!session && !instructor && !admin;
  const picture = (
    <div className={s.art}>
      <Image
        src={scene(instructor ? 'teacher-python' : 'teacher-board')}
        alt=""
        width={420}
        height={380}
        priority
      />
    </div>
  );
  return (
    <main className={`contact ${s.page}`}>
      <div className={s.top}>
        <Link href="/">
          <Logo alt="yizelearn" width={132} height={41} />
        </Link>
        {!session && <Link className={s.ghost} href="/login">I already have an account</Link>}
      </div>
      <section className={`${s.hero} ${applying ? s.applying : ''}`}>
        <div className={s.copy}>
          <h1>
            {instructor
              ? 'Your teaching workspace is ready'
              : applying
                ? 'Apply to teach on yizelearn'
                : 'Your teaching journey starts here'}
          </h1>
          {instructor ? (
            <>
              <p>
                Introduce yourself, create your first course and work through the
                publication checklist.
              </p>
              <div className={s.actions}>
                <Link className={s.cta} href="/instructor/profile">
                  Set up my teaching profile
                </Link>
                <Link className={s.ghost} href="/instructor/courses">Open my course studio<GoRight /></Link>
              </div>
            </>
          ) : admin ? (
            <>
              <p>Invite instructors from your admin workspace. Choose Instructor as their role; they will receive an email link to complete registration.</p>
              <div className={s.actions}>
                <Link className={s.cta} href="/admin/users">Add an instructor</Link>
                <Link className={s.ghost} href="/admin/invitations">Manage invitations<GoRight /></Link>
              </div>
            </>
          ) : applying ? (
            <>
              <p>
                Your learning account is ready. Tell us a little about yourself and
                what you would like to teach. Our team reviews every application
                and replies by email.
              </p>
              <p className={s.note}>
                Received an instructor invitation? Open its secure link from your
                email instead.
              </p>
            </>
          ) : (
            <>
              <p>
                Create your account, then apply to teach. Our team reviews every
                application, and creating an account does not make you an
                instructor.
              </p>
              <div className={s.actions}>
                <Link className={s.cta} href="/signup?as=teach">
                  Create an account
                </Link>
              </div>
              <p className={s.note}>
                Already invited? Open the secure invitation link in your email to
                set up your instructor account.
              </p>
            </>
          )}
        </div>
        {applying ? (
          <div className={s.formCard}>
            <ApplyToTeach />
          </div>
        ) : (
          picture
        )}
      </section>
      <section className={s.path}>
        <h2>Your path from idea to published course</h2>
        <ol className={s.steps}>
          {STEPS.map((x, i) => (
            <li key={x.title}>
              <span className={s.badge}>
                <SolidIcon icon={x.icon} size={22} />
              </span>
              <div>
                <small>Step {i + 1}</small>
                <h3>{x.title}</h3>
                <p>{x.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
