import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const root = new URL('../docs/', import.meta.url);
const base = (process.env.API_URL || 'https://16-170-53-222.sslip.io').replace(
  /\/$/,
  '',
);
const args = process.argv.slice(2);
const at = args.indexOf('--baseline');
let before;
try {
  before = JSON.parse(
    await readFile(
      at >= 0 ? args[at + 1] : new URL('openapi.snapshot.json', root),
      'utf8',
    ),
  );
} catch {
  before = null;
}
const res = await fetch(base + '/docs/openapi.json', {
  headers: { 'Cache-Control': 'no-cache' },
  signal: AbortSignal.timeout(20000),
});
if (!res.ok) throw Error(`OpenAPI HTTP ${res.status}`);
const source = await res.text();
const current = JSON.parse(source);
const methods = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'];
const operations = spec =>
  Object.fromEntries(
    Object.entries(spec?.paths ?? {}).flatMap(([path, ops]) =>
      Object.entries(ops)
        .filter(([method]) => methods.includes(method))
        .map(([method, value]) => [method.toUpperCase() + ' ' + path, value]),
    ),
  );
const canonical = value =>
  Array.isArray(value)
    ? value.map(canonical)
    : value && typeof value === 'object'
    ? Object.fromEntries(
        Object.keys(value)
          .sort()
          .map(k => [k, canonical(value[k])]),
      )
    : value;
const same = (a, b) =>
  JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
const old = operations(before),
  next = operations(current);
const added = Object.keys(next).filter(k => !old[k]);
const removed = Object.keys(old).filter(k => !next[k]);
const changed = Object.keys(next)
  .filter(k => old[k] && !same(old[k], next[k]))
  .map(operation => ({
    operation,
    changedFields: [
      ...new Set([
        ...Object.keys(old[operation]),
        ...Object.keys(next[operation]),
      ]),
    ].filter(k => !same(old[operation][k], next[operation][k])),
  }));
const schemas = current.components?.schemas ?? {},
  oldSchemas = before?.components?.schemas ?? {};
const schemaChanges = Object.keys(schemas)
  .filter(name => !same(oldSchemas[name], schemas[name]))
  .map(name => ({
    name,
    addedProperties: Object.keys(schemas[name].properties ?? {}).filter(
      k => !(k in (oldSchemas[name]?.properties ?? {})),
    ),
    removedProperties: Object.keys(oldSchemas[name]?.properties ?? {}).filter(
      k => !(k in (schemas[name].properties ?? {})),
    ),
    addedEnumValues: (schemas[name].enum ?? []).filter(
      v => !(oldSchemas[name]?.enum ?? []).includes(v),
    ),
  }));
const report = {
  checkedAt: new Date().toISOString(),
  base,
  version: current.info.version,
  pathCount: Object.keys(current.paths).length,
  operationCount: Object.keys(next).length,
  sha256: createHash('sha256')
    .update(JSON.stringify(canonical(current)))
    .digest('hex'),
  baselineAvailable: !!before,
  addedOperations: before ? added : [],
  removedOperations: removed,
  changedOperations: changed,
  schemaChanges: before ? schemaChanges : [],
};
await writeFile(
  new URL('api-contract-diff.json', root),
  JSON.stringify(report, null, 2) + '\n',
);
if (args.includes('--update'))
  await writeFile(
    new URL('openapi.snapshot.json', root),
    JSON.stringify(current) + '\n',
  );
console.log(
  `${report.operationCount} operations; ${report.addedOperations.length} added, ${removed.length} removed, ${changed.length} changed; ${report.schemaChanges.length} changed schemas. Version ${report.version}.`,
);
for (const item of report.addedOperations) console.log('ADDED', item);
