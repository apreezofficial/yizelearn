import { apiRequest } from './session';
import type { Upload, UploadPurpose, PartUrls } from './api-contract';

function storageUrl(raw: string) {
  const url = new URL(raw, window.location.origin);
  if (
    !['https:', 'http:'].includes(url.protocol) ||
    (url.protocol === 'http:' && url.hostname !== 'localhost')
  )
    throw new Error('The service returned an insecure upload destination.');
  return url.href;
}
/** Upload targets come from the authorized API. Never send app bearer tokens to storage. */
export async function uploadFile(
  file: File,
  purpose: UploadPurpose,
  resourceId: string,
  signal: AbortSignal,
  progress: (n: number) => void,
): Promise<Upload> {
  const upload = await apiRequest<Upload>('/uploads', {
    auth: true,
    method: 'POST',
    idempotent: true,
    signal,
    body: {
      purpose,
      fileName: file.name,
      contentType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      resourceId,
    },
  });
  if (file.size > upload.maxBytes)
    throw new Error(
      `This file exceeds the service limit of ${Math.floor(
        upload.maxBytes / 1024 / 1024,
      )} MB.`,
    );
  const parts: { partNumber: number; etag: string }[] = [];
  if (upload.mode === 'single') {
    const target = upload.single;
    if (!target) throw new Error('The upload destination is missing.');
    let body: File | FormData = file;
    if (target.method === 'POST') {
      const form = new FormData();
      for (const [k, v] of Object.entries(target.fields ?? {}))
        form.append(k, v);
      form.append('file', file);
      body = form;
    }
    const response = await fetch(storageUrl(target.url), {
      method: target.method,
      headers: target.headers,
      body,
      signal,
      credentials: 'omit',
      redirect: 'error',
    });
    if (!response.ok) throw new Error('File transfer failed. Please retry.');
    progress(100);
  } else {
    const multi = upload.multipart;
    if (!multi || multi.partSizeBytes <= 0)
      throw new Error('Multipart upload configuration is missing.');
    for (let n = 1; n <= multi.partCount; n++) {
      const urls = await apiRequest<PartUrls>(`/uploads/${upload.id}/parts`, {
        auth: true,
        method: 'POST',
        signal,
        body: { partNumbers: [n] },
      });
      const target = urls.urls.find(x => x.partNumber === n);
      if (!target) throw new Error('A file-part upload URL is missing.');
      const response = await fetch(storageUrl(target.url), {
        method: 'PUT',
        body: file.slice(
          (n - 1) * multi.partSizeBytes,
          n * multi.partSizeBytes,
        ),
        signal,
        credentials: 'omit',
        redirect: 'error',
      });
      if (!response.ok)
        throw new Error(`File part ${n} could not be uploaded.`);
      const etag = response.headers.get('etag');
      if (!etag)
        throw new Error(
          'Storage did not expose the uploaded part ETag. Ask support to check storage CORS.',
        );
      parts.push({ partNumber: n, etag });
      progress(Math.round((n / multi.partCount) * 100));
    }
  }
  return apiRequest<Upload>(`/uploads/${upload.id}/complete`, {
    auth: true,
    method: 'POST',
    signal,
    body: parts.length ? { parts } : {},
  });
}
