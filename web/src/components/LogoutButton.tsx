'use client';

import {useId, useRef, useState, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {useRouter} from 'next/navigation';
import {logOut} from '@/lib/session';
import {WorkspaceIcon} from './WorkspaceIcon';
import s from './LogoutButton.module.css';

/** The native modal dialog traps focus and makes the rest of the page inert. */
export function LogoutButton({children = 'Log out', className}: {
  children?: ReactNode; className?: string;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const id = useId();
  const close = () => {
    if (pending.current) return;
    dialog.current?.close();
    setMounted(false);
    trigger.current?.focus();
  };
  const confirm = async () => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await logOut();
      router.replace('/login');
      router.refresh();
      dialog.current?.close();
      setMounted(false);
    } catch {
      setError('Could not finish signing out. Please try again.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  return <>
    <button type="button" ref={trigger} className={className} aria-label="Log out" onClick={() => {
      setError('');
      setMounted(true);
    }}>{children}</button>
    {mounted && createPortal(<dialog ref={node => {
      dialog.current = node;
      if (node && !node.open) node.showModal();
    }} className={s.dialog} aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}
      onCancel={event => {event.preventDefault(); close();}}
      onClick={event => {if (event.target === event.currentTarget) {
        const box = event.currentTarget.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close();
      }}}>
      <div className={s.body}>
        <div className={s.icon}><WorkspaceIcon kind="logout" /></div>
        <p className={s.eyebrow}>YOUR ACCOUNT</p>
        <h2 id={`${id}-title`}>Ready to log out?</h2>
        <p id={`${id}-description`}>Your saved work and learning progress will be here when you return. You’ll need to sign in again.</p>
        {error && <p role="alert">{error}</p>}
        <div className={s.actions}>
          <button type="button" autoFocus disabled={busy} onClick={close}>Stay logged in</button>
          <button type="button" className={s.confirm} disabled={busy} onClick={confirm}>{busy ? 'Logging out…' : 'Log out'}</button>
        </div>
      </div>
    </dialog>, document.body)}
  </>;
}
