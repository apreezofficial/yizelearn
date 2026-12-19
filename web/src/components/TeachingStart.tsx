'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from '@/lib/session';
import { scene } from '@/lib/characters';
import { Logo } from './Logo';
import { ApplyToTeach } from './InstructorApplications';
import s from './TeachingStart.module.css';
const STEPS = [
  'Set up your instructor profile',
  'Create a course and choose its category',
  'Build modules, lessons and learning activities',
  'Upload teaching material and set pricing',
  'Complete the checklist and submit for publication review',
  'Support learners and grade their work',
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
                <Link className={s.ghost} href="/instructor/courses">Open my course studio →</Link>
              </div>
            </>
          ) : admin ? (
            <>
              <p>Invite instructors from your admin workspace. Choose Instructor as their role; they will receive an email link to complete registration.</p>
              <div className={s.actions}>
                <Link className={s.cta} href="/admin/users">Add an instructor</Link>
                <Link className={s.ghost} href="/admin/invitations">Manage invitations →</Link>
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
          {STEPS.map(x => (
            <li key={x}>{x}</li>
          ))}
        </ol>
      </section>
    </main>
  );
}
