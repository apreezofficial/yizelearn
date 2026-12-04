import { pageInfo, pageMetadata } from './metadata';

export async function privateMetadata(
  params: Promise<{ id: string }>,
  pattern: string,
) {
  const { id } = await params;
  return pageMetadata(pattern.replace('[id]', encodeURIComponent(id)), {
    ...pageInfo[pattern],
    noindex: true,
  });
}
