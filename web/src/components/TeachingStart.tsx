'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useSession } from '@/lib/session';
import { scene } from '@/lib/characters';
import { Logo } from './Logo';
import { ApplyToTeach } from './InstructorApplications';
import s from './Workspace.module.css';
export function TeachingStart() {
  const session = useSession();
  const instructor = session?.user.role === 'instructor';
  return (
    <main
      className="contact"
      style={{ maxWidth: 760, margin: '0 auto', padding: '64px 24px' }}
    >
      <Link href="/">
        <Logo alt="yizelearn" width={132} height={41} />
      </Link>
      <section className={s.panel} style={{ marginTop: 36 }}>
        <Image
          src={scene(instructor ? 'teacher-python' : 'teacher-board')}
          alt=""
          width={240}
          height={217}
          priority
          style={{ display: 'block', width: 'min(240px, 70%)', height: 'auto', marginBottom: 8 }}
        />
        <h1>
          {instructor
            ? 'Your teaching workspace is ready'
            : 'Your teaching journey starts here'}
        </h1>
        {instructor ? (
          <>
            <p>
              Introduce yourself, create your first course and work through the
              publication checklist.
            </p>
            <div className={s.actionList}>
              <Link className="primary" href="/instructor/profile">
                Set up my teaching profile
              </Link>
              <Link className={s.btnLink} href="/instructor/courses">
                Open my course studio →
              </Link>
            </div>
          </>
        ) : session?.user.role === 'admin' ? (
          <><p>Invite instructors from your admin workspace. Choose Instructor as their role; they will receive an email link to complete registration.</p><div className={s.actionList}><Link className="primary" href="/admin/users">Add an instructor</Link><Link className={s.btnLink} href="/admin/invitations">Manage invitations →</Link></div></>
        ) : session ? (
          <>
            <p>
              Your learning account is ready. Apply to teach below, and our
              team will review it.
            </p>
            <ApplyToTeach />
            <p>
              If you have received an instructor invitation, open its secure
              link from your email instead.
            </p>
          </>
        ) : (
          <>
            <p>
              Create your account, then apply to teach. Our team reviews every
              application, and creating an account does not make you an
              instructor.
            </p>
            <div className={s.sectionHead}>
              <Link className="primary" href="/signup?as=teach">
                Create an account
              </Link>
              <Link href="/login">I already have an account</Link>
            </div>
            <p>
              Already invited? Open the secure invitation link in your email to
              set up your instructor account.
            </p>
          </>
        )}
      </section>
      <section style={{ marginTop: 36 }}>
        <h2>Your path from idea to published course</h2>
        <ol>
          {[
            'Set up your instructor profile',
            'Create a course and choose its category',
            'Build modules, lessons and learning activities',
            'Upload teaching material and set pricing',
            'Complete the checklist and submit for publication review',
            'Support learners and grade their work',
          ].map(x => (
            <li key={x} style={{ padding: '8px 0' }}>
              {x}
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
