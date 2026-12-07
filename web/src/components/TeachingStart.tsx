'use client';
import Link from 'next/link';
import { useSession } from '@/lib/session';
import { Logo } from './Logo';
import { WorkspaceIcon } from './WorkspaceIcon';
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
        <span style={{ display: 'block', width: 36, color: 'var(--blue700)' }}>
          <WorkspaceIcon kind="book" />
        </span>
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
            <Link className="primary" href="/instructor/profile">
              Set up my teaching profile
            </Link>
            <p>
              <Link href="/instructor/courses">Open my course studio →</Link>
            </p>
          </>
        ) : session?.user.role === 'admin' ? (
          <><p>Invite instructors from your admin workspace. Choose Instructor as their role; they will receive an email link to complete registration.</p><Link className="primary" href="/admin/users">Add an instructor</Link><p><Link href="/admin/invitations">Manage invitations →</Link></p></>
        ) : session ? (
          <>
            <p>
              Your learning account is ready. Online instructor enrollment is
              not available yet, so teaching access has not been enabled.
            </p>
            <p>
              If you have received an instructor invitation, open its secure
              link from your email to finish setup.
            </p>
            <Link href="/dashboard">Go to my learning account →</Link>
          </>
        ) : (
          <>
            <p>
              Create your account to get started. Teaching access is enabled
              separately; creating a learner account does not grant an
              instructor role.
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
