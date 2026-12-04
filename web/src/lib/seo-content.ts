import { cacheLife } from 'next/cache';
import { apiGet, isUuid, ApiError } from './api';
import type { HelpArticle } from './api-contract';

export async function getGuide(id: string): Promise<HelpArticle | null> {
  'use cache';
  cacheLife('minutes');
  if (!isUuid(id)) return null;
  try {
    return await apiGet<HelpArticle>(`/help/articles/${id}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
