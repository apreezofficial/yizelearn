import { TeachingStart } from '@/components/TeachingStart';
import { pageMetadata } from '@/lib/metadata';
export const metadata = pageMetadata('/teach/start', {
  title: 'Start teaching on yizelearn',
  description:
    'Set up your teaching profile and find your path to creating a course on yizelearn.',
  noindex: true,
});
export default function Page() {
  return <TeachingStart />;
}
