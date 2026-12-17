'use client';
import { useEffect } from 'react';
import s from './Workspace.module.css';

export function SlideDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className={s.drawerRoot} role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        className={s.drawerBackdrop}
        aria-label="Close panel"
        onClick={onClose}
      />
      <aside className={s.drawerPanel}>
        <header className={s.drawerHeader}>
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            type="button"
            className={s.drawerClose}
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <div className={s.drawerBody}>{children}</div>
      </aside>
    </div>
  );
}
