'use client';
import {useEffect, useState} from 'react';
import type {ApiCategory} from './api';
import {apiRequest} from './session';
import {useApi} from './use-api';
export type NavCategory = {name: string; slug: string; topics: string[]};
export type Suggestion = {key: string; title: string; sub?: string; price?: number; href: string};
export function useCategories(): NavCategory[] {
  const q = useApi<{data: ApiCategory[]}>('/categories?limit=100', false);
  return (q.data?.data ?? []).map(c => ({name: c.name, slug: c.slug, topics: []}));
}
export function useSuggestions(query: string): Suggestion[] {
  const q = query.trim();
  const [result, setResult] = useState<{query: string; items: Suggestion[]}>({query: '', items: []});
  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      apiRequest<{data: {text: string; kind: 'query' | 'course' | 'category'; id?: string}[]}>(`/courses/suggestions?q=${encodeURIComponent(q)}&limit=6`, {signal: controller.signal})
        .then(r => {if (!controller.signal.aborted) setResult({query: q, items: r.data.map((item, i) => ({key: `${item.kind}-${item.id ?? i}`, title: item.text, sub: item.kind, href: item.kind === 'course' && item.id ? `/courses/${item.id}` : `/courses?${item.kind === 'category' ? 'category' : 'q'}=${encodeURIComponent(item.text)}`}))});})
        .catch(() => {if (!controller.signal.aborted) setResult({query: q, items: []});});
    }, 250);
    return () => {clearTimeout(timer); controller.abort();};
  }, [q]);
  return result.query === q ? result.items : [];
}
