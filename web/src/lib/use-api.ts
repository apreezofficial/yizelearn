'use client';
import {useCallback, useEffect, useState} from 'react';
import {subscribeNotifications} from './notification-events';
import {apiRequest, useSession} from './session';
export function useApi<T>(path: string | null, auth = true) {
  const session = useSession();
  const [revision, setRevision] = useState(0);
  const key = `${path}|${auth ? session?.user.id ?? '' : 'public'}|${revision}`;
  const enabled = !!path && (!auth || !!session);
  const [result, setResult] = useState<{key: string; data?: T; error?: string}>({key: ''});
  useEffect(() => {
    if (!enabled || !path) return;
    const controller = new AbortController();
    apiRequest<T>(path, {auth, signal: controller.signal}).then(data => {if (!controller.signal.aborted) setResult({key, data});}, error => {if (!controller.signal.aborted) setResult({key, error: error instanceof Error ? error.message : 'Unable to load this information.'});});
    return () => controller.abort();
  }, [path, auth, enabled, key]);
  useEffect(()=>{if(!path||!/^\/(notifications(?:[/?]|$)|me\/home(?:[?]|$))/.test(path))return;return subscribeNotifications(()=>setRevision(v=>v+1));},[path]);
  const reload = useCallback(() => setRevision(v => v + 1), []);
  return {session, data: result.key === key ? result.data : undefined, error: result.key === key ? result.error : undefined, loading: enabled && result.key !== key, reload};
}

export function usePagedApi<T>(path: string | null, auth = true) {
  const first = useApi<{data: T[]; page: {hasMore: boolean; nextCursor: string | null}}>(path, auth);
  const [extra, setExtra] = useState<{source: unknown; items: T[]; page: {hasMore: boolean; nextCursor: string | null}}>({source: null, items: [], page: {hasMore: false, nextCursor: null}});
  const [moreBusy, setMoreBusy] = useState(false);
  const [moreError, setMoreError] = useState('');
  const active = extra.source === first.data;
  const page = active ? extra.page : first.data?.page;
  async function more() {
    if (!path || !page?.hasMore || !page.nextCursor || moreBusy) return;
    setMoreBusy(true); setMoreError('');
    try {
      const next = await apiRequest<{data: T[]; page: {hasMore: boolean; nextCursor: string | null}}>(`${path}${path.includes('?') ? '&' : '?'}cursor=${encodeURIComponent(page.nextCursor)}`, {auth});
      setExtra({source: first.data, items: [...(active ? extra.items : []), ...next.data], page: next.page});
    } catch(error) {setMoreError(error instanceof Error ? error.message : 'Could not load more results.');}
    finally {setMoreBusy(false);}
  }
  return {...first, items: [...(first.data?.data ?? []), ...(active ? extra.items : [])], hasMore: !!page?.hasMore, more, moreBusy, moreError};
}
