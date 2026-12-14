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

/**
 * Sends one request to storage and reports bytes as they leave the browser. fetch() cannot report upload progress, which
 * is why large uploads used to look frozen until they finished. No app tokens are sent to storage.
 */
function send(
  url: string,
  method: string,
  headers: Record<string, string> | undefined,
  body: Blob | FormData,
  signal: AbortSignal,
  onBytes: (loaded: number) => void,
): Promise<{ etag: string | null }> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException('Upload cancelled.', 'AbortError'));
    const xhr = new XMLHttpRequest();
    const onAbort = () => xhr.abort();
    signal.addEventListener('abort', onAbort, { once: true });
    const done = () => signal.removeEventListener('abort', onAbort);
    xhr.open(method, url);
    for (const [k, v] of Object.entries(headers ?? {})) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = e => { if (e.lengthComputable) onBytes(e.loaded); };
    xhr.onload = () => {
      done();
      // A redirect to another host would move the file somewhere we did not ask for.
      if (xhr.responseURL && new URL(xhr.responseURL).origin !== new URL(url).origin)
        return reject(new Error('The storage service redirected the upload. Please try again.'));
      if (xhr.status >= 200 && xhr.status < 300) resolve({ etag: xhr.getResponseHeader('etag') });
      else reject(new Error('File transfer failed. Please retry.'));
    };
    xhr.onerror = () => { done(); reject(new Error('The connection dropped during upload. Check your internet and try again.')); };
    xhr.ontimeout = () => { done(); reject(new Error('The upload timed out. Please try again.')); };
    xhr.onabort = () => { done(); reject(new DOMException('Upload cancelled.', 'AbortError')); };
    xhr.send(body);
  });
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => { clearTimeout(t); reject(new DOMException('Upload cancelled.', 'AbortError')); }, { once: true });
  });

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
  const percent = (loaded: number) => Math.min(99, Math.floor((loaded / Math.max(1, file.size)) * 100));
  const parts: { partNumber: number; etag: string }[] = [];
  if (upload.mode === 'single') {
    const target = upload.single;
    if (!target) throw new Error('The upload destination is missing.');
    let body: Blob | FormData = file;
    if (target.method === 'POST') {
      const form = new FormData();
      for (const [k, v] of Object.entries(target.fields ?? {}))
        form.append(k, v);
      form.append('file', file);
      body = form;
    }
    await send(storageUrl(target.url), target.method, target.headers, body, signal, loaded => progress(percent(loaded)));
    progress(100);
  } else {
    const multi = upload.multipart;
    if (!multi || multi.partSizeBytes <= 0)
      throw new Error('Multipart upload configuration is missing.');
    let sent = 0;
    for (let n = 1; n <= multi.partCount; n++) {
      const slice = file.slice((n - 1) * multi.partSizeBytes, n * multi.partSizeBytes);
      let etag: string | null = null;
      // A dropped connection on one part should not lose the whole video: retry that part a few times.
      for (let attempt = 1; ; attempt++) {
        try {
          const urls = await apiRequest<PartUrls>(`/uploads/${upload.id}/parts`, {
            auth: true,
            method: 'POST',
            signal,
            body: { partNumbers: [n] },
          });
          const target = urls.urls.find(x => x.partNumber === n);
          if (!target) throw new Error('A file-part upload URL is missing.');
          ({ etag } = await send(storageUrl(target.url), 'PUT', undefined, slice, signal, loaded => progress(percent(sent + loaded))));
          break;
        } catch (e) {
          if ((e instanceof DOMException && e.name === 'AbortError') || attempt >= 3) throw e;
          await wait(1000 * attempt, signal);
        }
      }
      if (!etag)
        throw new Error(
          'Storage did not expose the uploaded part ETag. Ask support to check storage CORS.',
        );
      parts.push({ partNumber: n, etag });
      sent += slice.size;
      progress(percent(sent));
    }
  }
  return apiRequest<Upload>(`/uploads/${upload.id}/complete`, {
    auth: true,
    method: 'POST',
    signal,
    body: parts.length ? { parts } : {},
  });
}
