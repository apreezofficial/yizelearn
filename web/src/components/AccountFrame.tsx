'use client';
import {StepUpPrompt} from './StepUpPrompt';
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
  allowAnyRole = false,
}: {
  title: string;
  children: React.ReactNode;
  area?: WorkspaceArea;
  description?: string;
  allowAnyRole?: boolean;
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
  const role = session?.user.role;
  const effectiveArea: WorkspaceArea = allowAnyRole && role ? role : area;
  const allowed = allowAnyRole || role === area;
  const roleLabel =
    role === 'instructor'
      ? 'an instructor'
      : role === 'admin'
      ? 'an administrator'
      : role === 'manager'
      ? 'an institutional manager'
      : 'a learner';
  const roleWorkspaceName =
    role === 'instructor'
      ? 'instructor'
      : role === 'admin'
      ? 'admin'
      : role === 'manager'
      ? 'institution'
      : 'learning';
  const suggestedHref =
    role === 'instructor' && path === '/dashboard/live'
      ? '/instructor/live-sessions'
      : role
      ? landingForRole(role)
      : '/dashboard';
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
        <nav className={s.nav} aria-label={`${effectiveArea} navigation`}>
          {(() => {
            const links = workspaceLinks[effectiveArea];
            const root = effectiveArea === 'learner' ? '/dashboard' : `/${effectiveArea}`;
            return links.map((link, idx) => {
              const active =
                path === link.href ||
                (link.href !== root && path.startsWith(link.href + '/'));
              const showGroup = link.group && link.group !== links[idx - 1]?.group;
              return (
                <div key={link.href}>
                  {showGroup && <p className={s.navHeading}>{link.group}</p>}
                  <Link
                    href={link.href}
                    onClick={() => setMenu(false)}
                    aria-current={active ? 'page' : undefined}
                  >
                    <WorkspaceIcon kind={link.icon} />
                    {link.label}
                  </Link>
                </div>
              );
            });
          })()}
        </nav>
        <div className={s.sidebarBottom}>
          <Link href="/contact" className={s.supportLink}>
            <WorkspaceIcon kind="message" />
            Get support ↗
          </Link>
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
            <span className={s.crumbRoot}>Workspace <span>/</span></span>
            {(() => {
              const areaRoot = effectiveArea === 'learner' ? '/dashboard' : `/${effectiveArea}`;
              const areaLabel =
                effectiveArea === 'learner'
                  ? 'My learning'
                  : effectiveArea === 'admin'
                  ? 'Administration'
                  : effectiveArea === 'manager'
                  ? 'Institution'
                  : 'Teaching';
              const activeLink = workspaceLinks[effectiveArea].find(
                l => l.href !== areaRoot && (path === l.href || path.startsWith(l.href + '/')),
              );
              const subLabel = activeLink?.label ?? (path !== areaRoot ? title : undefined);
              return (
                <>
                  {subLabel ? (
                    <>
                      <Link href={areaRoot} className={s.crumbRoot}>
                        {areaLabel} <span>/</span>
                      </Link>
                      <b>{subLabel}</b>
                    </>
                  ) : (
                    <b>{areaLabel}</b>
                  )}
                </>
              );
            })()}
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
                {effectiveArea === 'learner'
                  ? 'YOUR NEXT CHAPTER'
                  : effectiveArea === 'instructor'
                  ? 'TEACH WITH PURPOSE'
                  : 'PLATFORM OPERATIONS'}
              </p>
              <h1>{title}</h1>
              <p>{description ?? ({Orders: 'Your purchases, payment updates and receipts, together in one place.', Certificates: 'Celebrate the skills you have earned. Download and share your achievements.', Wishlist: 'Keep the courses that caught your eye, ready for your next chapter.', 'Support tickets': 'A little help goes a long way. Follow your conversations with our support team.'} as Record<string,string>)[title] ?? descriptions[effectiveArea]}</p>
            </div>
            <span className={s.mode}>
              {effectiveArea === 'learner'
                ? 'Learning workspace'
                : effectiveArea === 'instructor'
                ? 'Instructor workspace'
                : effectiveArea === 'manager'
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
                Sign in to your workspace →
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
              <h2>
                {area === 'learner'
                  ? 'This section is for learner accounts.'
                  : `This workspace needs ${area} access.`}
              </h2>
              <p>
                {area === 'learner'
                  ? `You are signed in as ${roleLabel}, so you cannot access learner-only pages here. Switch to your ${roleWorkspaceName} workspace instead.`
                  : `You are signed in as ${roleLabel} and do not have ${area} access. Contact the platform team if you need access.`}
              </p>
              <Link href={suggestedHref} className="primary">
                {role === 'instructor' && path === '/dashboard/live'
                  ? 'Open instructor live classes →'
                  : `Open your ${roleWorkspaceName} workspace →`}
              </Link>
            </section>
          ) : (
            children
          )}
        </div>
      </main>
      <StepUpPrompt />
    </div>
  );
}
export function ApiState({
  loading,
  error,
  reload,
}: {
  loading?: boolean;
  error?: string;
  reload?: () => void;
}) {
  if (!loading) {
    return (
      <StateArt
        compact
        role={error ? 'alert' : 'status'}
        art={error ? 'teacher-python' : 'learner-python-class'}
        title={error ? 'We could not load this just yet' : 'Nothing here yet'}
        actions={error ? (
          <>
            {reload && <button onClick={reload}>Try again</button>}
            <Link href="/contact">Contact support ↗</Link>
          </>
        ) : undefined}
      >
        {error || 'Your information will show up here as soon as there is something to see.'}
      </StateArt>
    );
  }
  return (
    <section className={s.state} role={error ? 'alert' : 'status'}>
      <div className={`${s.stateIcon} ${loading ? s.spinner : ''}`}>
        <WorkspaceIcon kind={error ? 'alert' : loading ? 'loading' : 'book'} />
      </div>
      <div>
        <h2>
          {error
            ? 'We couldn’t load this just yet.'
            : loading
            ? 'Getting your workspace ready.'
            : 'Nothing to show yet.'}
        </h2>
        <p>
          {error ||
            (loading
              ? 'Fetching the latest information from yizelearn.'
              : 'Your information will appear here when it is available.')}
        </p>
        {error && (
          <div className={s.stateActions}>
            {reload && <button onClick={reload}>Try again</button>}
            <Link href="/contact">Contact support ↗</Link>
          </div>
        )}
      </div>
    </section>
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
