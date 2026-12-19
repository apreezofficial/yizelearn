'use client';
import {GoOut, GoRight} from '@/components/Glyph';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useSession } from '@/lib/session';
import {
  workspaceLinks,
  landingForRole,
  type WorkspaceArea,
} from '@/lib/workspaces';
import { Logo } from './Logo';
import { LogoutButton } from './LogoutButton';
import { WorkspaceIcon } from './WorkspaceIcon';
import {PersonAvatar} from './PersonAvatar';
import { ArrowPathIcon, ClockIcon, ExclamationTriangleIcon, LockClosedIcon, MagnifyingGlassIcon, NoSymbolIcon, SignalSlashIcon } from '@heroicons/react/24/solid';
import { Skeleton, type SkeletonShape } from './Skeleton';
import { StateArt } from './StateArt';
import s from './Workspace.module.css';
const descriptions = {
  learner: 'A little progress today. A new possibility tomorrow.',
  instructor:
    'Create useful learning experiences. Help your learners move forward.',
  manager:
    'Keep your institutional cohorts, courses and learner progress together.',
  admin: 'A clear view of your platform, people and priorities.',
};
export function AccountFrame({
  title,
  children,
  area = 'learner',
  description,
}: {
  title: string;
  children: React.ReactNode;
  area?: WorkspaceArea;
  description?: string;
}) {
  const session = useSession();
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const sidebar = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menu) return;
    const trigger = menuButton.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sidebar.current?.querySelector<HTMLElement>('a, button')?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest('dialog[open]')) return;
      if (event.key === 'Escape') {
        setMenu(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const elements = sidebar.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      if (!elements?.length) return;
      const first = elements[0],
        last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const resize = () => {
      if (window.innerWidth > 760) setMenu(false);
    };
    window.addEventListener('keydown', keydown);
    window.addEventListener('resize', resize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('resize', resize);
      trigger?.focus();
    };
  }, [menu]);
  const allowed = area === 'learner' || session?.user.role === area;
  return (
    <div className={s.workspace}>
      {menu && (
        <button
          className={s.scrim}
          onClick={() => setMenu(false)}
          aria-label="Close navigation"
        />
      )}
      <aside
        ref={sidebar}
        className={s.sidebar}
        data-open={menu}
        role={menu ? 'dialog' : undefined}
        aria-modal={menu || undefined}
        aria-label={menu ? 'Workspace navigation' : undefined}
      >
        {menu && (
          <button
            className={s.closeNav}
            aria-label="Close menu"
            onClick={() => setMenu(false)}
          >
            ×
          </button>
        )}
        <Link href="/" className={s.brand}>
          <Logo alt="yizelearn home" width={126} height={48} />
        </Link>
        <div className={s.workspaceLabel}>
          <i />
          {area} workspace
        </div>
        <p className={s.navHeading}>Workspace</p>
        <nav className={s.nav} aria-label={`${area} navigation`}>
          {workspaceLinks[area].map(link => {
            const root = area === 'learner' ? '/dashboard' : `/${area}`;
            const active =
              path === link.href ||
              (link.href !== root && path.startsWith(link.href + '/'));
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenu(false)}
                aria-current={active ? 'page' : undefined}
              >
                <WorkspaceIcon kind={link.icon} />
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className={s.sidebarBottom}>
          <div className={s.helpBox}>
            <strong>A hand when you need it.</strong>
            <p>
              Find practical answers in the help centre, or reach our support
              team.
            </p>
            <Link href="/contact">Get support<GoOut /></Link>
          </div>
          {session ? (
            <div className={s.identity}>
              <PersonAvatar name={session.user.fullName} src={session.user.avatarUrl} className={s.avatar} />
              <span>
                <strong>{session.user.fullName}</strong>
                <small>{session.user.role}</small>
              </span>
              <LogoutButton>
                <WorkspaceIcon kind="logout" />
              </LogoutButton>
            </div>
          ) : (
            <div className={s.identity}>
              <div className={s.avatar}>
                <WorkspaceIcon kind="profile" />
              </div>
              <span>
                <strong>Your workspace</strong>
                <small>Sign in to continue</small>
              </span>
            </div>
          )}
        </div>
      </aside>
      <main className={s.main} inert={menu}>
        <header className={s.topbar}>
          <button
            className={s.mobileMenu}
            ref={menuButton}
            aria-label="Open navigation"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <WorkspaceIcon kind="menu" />
          </button>
          <div className={s.crumb}>
            Workspace <span>/</span>
            <b>
              {area === 'learner'
                ? 'My learning'
                : area === 'admin'
                ? 'Administration'
                : area === 'manager'
                ? 'Institution'
                : 'Teaching'}
            </b>
          </div>
          <div className={s.topActions}>
            <Link className={s.browse} href="/courses">
              Explore courses <WorkspaceIcon kind="arrow" />
            </Link>
            {session && (
              <Link
                href="/dashboard/account"
                className={s.topAvatar}
                aria-label="Your profile"
              >
                <PersonAvatar name={session.user.fullName} src={session.user.avatarUrl} size={31} />
              </Link>
            )}
          </div>
        </header>
        <div className={s.content}>
          <div className={s.intro}>
            <div>
              <p className={s.eyebrow}>
                {area === 'learner'
                  ? 'YOUR NEXT CHAPTER'
                  : area === 'instructor'
                  ? 'TEACH WITH PURPOSE'
                  : 'PLATFORM OPERATIONS'}
              </p>
              <h1>{title}</h1>
              <p>{description ?? ({Orders: 'Your purchases, payment updates and receipts, together in one place.', Certificates: 'Celebrate the skills you have earned. Download and share your achievements.', Wishlist: 'Keep the courses that caught your eye, ready for your next chapter.', 'Support tickets': 'A little help goes a long way. Follow your conversations with our support team.'} as Record<string,string>)[title] ?? descriptions[area]}</p>
            </div>
            <span className={s.mode}>
              {area === 'learner'
                ? 'Learning workspace'
                : area === 'instructor'
                ? 'Instructor workspace'
                : area === 'manager'
                ? 'Institution workspace'
                : 'Admin workspace'}
            </span>
          </div>
          {!session ? (
            <section className={s.signIn}>
              <div className={s.stateIcon}>
                <WorkspaceIcon kind="lock" />
              </div>
              <h2>Your workspace, ready when you are.</h2>
              <p>Log in to access your account.</p>
              <Link href="/login" className="primary">
                Sign in to your workspace<GoRight />
              </Link>
              <small>
                New to yizelearn? <Link href="/signup">Create an account</Link>
              </small>
            </section>
          ) : !allowed ? (
            <section className={s.signIn}>
              <div className={s.stateIcon}>
                <WorkspaceIcon kind="shield" />
              </div>
              <h2>This workspace needs {area} access.</h2>
              <p>
                Your current account does not have this role. Contact the
                platform team if you need access.
              </p>
              <Link
                href={landingForRole(session.user.role)}
                className="primary"
              >
                Open your workspace<GoRight />
              </Link>
            </section>
          ) : (
            children
          )}
        </div>
      </main>
    </div>
  );
}
/** What went wrong, in words a person can act on, with a matching icon and next step. */
function explain(error: string, status?: number, code?: string) {
  const offline = (typeof navigator !== 'undefined' && !navigator.onLine) || status === 0 || (status === undefined && /failed to fetch|network|unreachable|load failed/i.test(error));
  if (offline) return {key: 'offline', title: 'We cannot reach yizelearn', text: 'Check your internet connection, then try again.', badge: SignalSlashIcon, retry: true};
  if (status === 401) return {key: 'auth', title: 'Please log in again', text: 'Your session has ended. Log in to carry on where you left off.', badge: LockClosedIcon, login: true};
  if (status === 403) return {key: 'denied', title: 'This page is for a different account', text: 'Your account does not have access to this area.', badge: NoSymbolIcon, home: true};
  if (status === 404) return {key: 'missing', title: 'We could not find that', text: 'It may have moved or been removed.', badge: MagnifyingGlassIcon, home: true};
  if (status === 429) return {key: 'busy', title: 'Slow down a moment', text: 'Too many requests in a short time. Wait a few seconds and try again.', badge: ClockIcon, retry: true};
  if (status && status >= 500) return {key: 'server', title: 'Something went wrong on our side', text: 'We are looking into it. Try again in a moment.', badge: ExclamationTriangleIcon, retry: true, support: true, hint: `Error ${status}${code && code !== 'error' ? ` · ${code}` : ''}`};
  return {key: 'other', title: 'That did not work', text: error || 'Something went wrong. Please try again.', badge: ExclamationTriangleIcon, retry: true, support: true, hint: status ? `Error ${status}${code && code !== 'error' ? ` · ${code}` : ''}` : undefined};
}

/**
 * The loading, error and empty states for anything fetched from the API.
 * Loading shows a shimmer shaped like the page (`shape`); errors say what happened and what to do next.
 */
export function ApiState({
  loading,
  error,
  status,
  code,
  reload,
  shape,
}: {
  loading?: boolean;
  error?: string;
  status?: number;
  code?: string;
  reload?: () => void;
  shape?: SkeletonShape;
}) {
  if (loading) return <Skeleton shape={shape} />;
  if (!error) {
    return (
      <StateArt compact role="status" art="learner-python-class" title="Nothing here yet">
        Your information will show up here as soon as there is something to see.
      </StateArt>
    );
  }
  const e = explain(error, status, code);
  return (
    <StateArt
      compact
      role="alert"
      art={e.key === 'missing' ? 'learner-live-class' : 'teacher-python'}
      badge={e.badge}
      title={e.title}
      hint={e.hint}
      actions={
        <>
          {e.login && <Link href="/login">Log in<GoRight /></Link>}
          {e.home && <Link href="/dashboard">Go to my dashboard<GoRight /></Link>}
          {e.retry && reload && <button onClick={reload}><ArrowPathIcon className="glyph glyph-before" aria-hidden />Try again</button>}
          {e.support && <Link href="/contact">Contact support<GoOut /></Link>}
        </>
      }
    >
      {e.text}
    </StateArt>
  );
}
export function MoreResults({
  hasMore,
  more,
  moreBusy,
  moreError,
}: {
  hasMore: boolean;
  more: () => void;
  moreBusy: boolean;
  moreError: string;
}) {
  return (
    <>
      {moreError && <p role="alert">{moreError}</p>}
      {hasMore && (
        <button className="primary" disabled={moreBusy} onClick={more}>
          {moreBusy ? 'Loading…' : 'Load more'}
        </button>
      )}
    </>
  );
}
