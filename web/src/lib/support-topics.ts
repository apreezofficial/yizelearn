'use client';
import {useApi} from './use-api';
import type {AppConfig, SupportTopicItemPage} from './api-contract';
/** Both sources are documented API data. /config also carries topics for client bootstrap. */
export function useSupportTopics(){const topics=useApi<SupportTopicItemPage>('/support/topics?limit=100',false);const config=useApi<AppConfig>('/config',false);return {topics:topics.data?.data.map(t=>({value:t.key,label:t.label}))??config.data?.support.topics.map(key=>({value:key,label:key.replaceAll('_',' ')}))??[],error:topics.error&&config.error?config.error:undefined,loading:!topics.data&&!config.data&&!config.error};}
