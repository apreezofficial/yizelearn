import { writeFile } from 'node:fs/promises';
const base = (process.env.API_URL || 'https://16-170-53-222.sslip.io').replace(
  /\/$/,
  '',
);
const spec = await fetch(base + '/docs/openapi.json', {
  headers: { 'Cache-Control': 'no-cache' },
  signal: AbortSignal.timeout(20000),
}).then(r => {
  if (!r.ok) throw Error('API docs are unavailable');
  return r.json();
});
const param = p =>
  p.$ref ? spec.components.parameters[p.$ref.split('/').at(-1)] : p;
const routes = Object.entries(spec.paths)
  .filter(
    ([path, ops]) =>
      ops.get &&
      !path.includes('{') &&
      !path.startsWith('/v1/webhooks/') &&
      ![...(ops.parameters ?? []), ...(ops.get.parameters ?? [])]
        .map(param)
        .some(p => p.required && p.in === 'query'),
  )
  .map(([path, ops]) => ({
    path,
    expected: ops.get['x-permissions']?.includes('public') ? 200 : 401,
    reserved: !!ops.get['x-reserved'],
  }));
const results = [];
async function check(url) {
  const r = await fetch(url, {
    headers: { 'Cache-Control': 'no-cache', Accept: 'application/json' },
    redirect: 'manual',
    signal: AbortSignal.timeout(12000),
  });
  const body = await r.json().catch(() => null);
  return {
    status: r.status,
    contentType: r.headers.get('content-type'),
    requestId: r.headers.get('x-request-id'),
    date: r.headers.get('date'),
    code: body?.code,
    records: Array.isArray(body?.data) ? body.data.length : undefined,
  };
}
for (let i = 0; i < routes.length; i += 4)
  await Promise.all(
    routes.slice(i, i + 4).map(async row => {
      try {
        results.push({ ...row, ...(await check(base + row.path)) });
      } catch (e) {
        results.push({ ...row, status: 0, error: e.message });
      }
    }),
  );
const productionProxy = [];
for (const path of [
  '/config',
  '/courses?limit=1',
  '/help/articles?limit=1',
  '/instructor/dashboard',
]) {
  try {
    productionProxy.push({
      path: '/yz' + path,
      ...(await check('https://yizelearn.com/yz' + path)),
    });
  } catch (e) {
    productionProxy.push({ path: '/yz' + path, status: 0, error: e.message });
  }
}
const report = {
  checkedAt: new Date().toISOString(),
  base,
  readOnly: true,
  scope:
    'Anonymous GET routes without resource IDs or required query values; no webhook callbacks or mutation workflows.',
  results: results.sort((a, b) => a.path.localeCompare(b.path)),
  productionProxy,
};
await writeFile(
  new URL('../docs/api-audit-expanded.json', import.meta.url),
  JSON.stringify(report, null, 2) + '\n',
);
const gaps = results.filter(r => r.status !== r.expected);
console.log(
  `${results.length} expanded route checks; ${gaps.length} HTTP/status mismatches. Authenticated functionality is not tested.`,
);
if (gaps.length) process.exitCode = 1;
