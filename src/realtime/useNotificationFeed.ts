import { useCallback, useEffect, useRef, useState } from 'react';
import {
  loadNotificationPage,
  markNotificationRead,
  onSessionEnded,
} from './session-adapter';
import {
  invalidateNotifications,
  subscribeNotifications,
} from './notification-events';
export type NotificationRecord = {
  id: string;
  category: string;
  title: string;
  body: string | null;
  createdAt: string;
  read: boolean;
};
export type NotificationPage = {
  data: NotificationRecord[];
  page: { hasMore: boolean; nextCursor: string | null };
};
export function useNotificationFeed() {
  const [page, setPage] = useState<NotificationPage>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [moreBusy, setMoreBusy] = useState(false);
  const seq = useRef(0);
  const mounted = useRef(true);
  const reload = useCallback(() => {
    const ticket = ++seq.current;
    setError('');
    loadNotificationPage().then(
      data => {
        if (mounted.current && seq.current === ticket) {
          setPage(data);
        }
      },
      e => {
        if (mounted.current && seq.current === ticket) {
          setError(
            e instanceof Error ? e.message : 'Notifications are unavailable.',
          );
        }
      },
    );
  }, []);
  useEffect(() => {
    mounted.current = true;
    reload();
    const off = subscribeNotifications(reload);
    const sessionOff = onSessionEnded(() => {
      ++seq.current;
      setPage(undefined);
    });
    return () => {
      mounted.current = false;
      off();
      sessionOff();
    };
  }, [reload]);
  async function mark(id?: string) {
    if (busy) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      await markNotificationRead(id);
      invalidateNotifications();
    } catch (e) {
      if (mounted.current) {
        setError(
          e instanceof Error ? e.message : 'Unable to update notifications.',
        );
      }
    } finally {
      if (mounted.current) {
        setBusy(false);
      }
    }
  }
  async function more() {
    if (!page?.page.hasMore || !page.page.nextCursor || moreBusy) {
      return;
    }
    const ticket = seq.current;
    setMoreBusy(true);
    try {
      const next = await loadNotificationPage(page.page.nextCursor);
      if (mounted.current && ticket === seq.current) {
        setPage(current =>
          current !== page
            ? current
            : {
                ...next,
                data: [
                  ...new Map(
                    [...current.data, ...next.data].map(n => [n.id, n]),
                  ).values(),
                ],
              },
        );
      }
    } catch (e) {
      if (mounted.current) {
        setError(
          e instanceof Error ? e.message : 'Unable to load more notifications.',
        );
      }
    } finally {
      if (mounted.current) {
        setMoreBusy(false);
      }
    }
  }
  return {
    items: page?.data ?? [],
    loading: !page && !error,
    error,
    reload,
    mark,
    busy,
    more,
    moreBusy,
    hasMore: !!page?.page.hasMore,
  };
}
