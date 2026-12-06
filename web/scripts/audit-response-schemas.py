# Read-only OpenAPI 3.1 response validation. Requires the Python jsonschema package.
import json,urllib.request,urllib.error,concurrent.futures
from pathlib import Path
from datetime import datetime,timezone
DOCS=Path(__file__).resolve().parents[1]/'docs'
from jsonschema import Draft202012Validator,FormatChecker
spec=json.load(open(DOCS/'openapi.snapshot.json'));expanded=json.load(open(DOCS/'api-audit-expanded.json'));base=expanded['base']
paths=[x['path'] for x in expanded['results']]+['/v1/courses/suggestions?q=python&limit=6','/v1/legal/terms','/v1/legal/privacy']
def deref(s):
 if '$ref' not in s:return s
 v=spec
 for k in s['$ref'].removeprefix('#/').split('/'):v=v[k]
 return v

def check(path):
 route=path.split('?')[0];op=spec['paths'].get(route,spec['paths'].get('/v1/legal/{document}',{}))['get']
 try:r=urllib.request.urlopen(urllib.request.Request(base+path,headers={'Accept':'application/json','Cache-Control':'no-cache'}),timeout=15)
 except urllib.error.HTTPError as e:r=e
 raw=r.read()
 try:body=json.loads(raw)
 except:return {'path':path,'status':r.code,'errors':['Response is not JSON']}
 response=deref(op['responses'].get(str(r.code),op['responses'].get('default',{})));content=response.get('content',{});media=(r.headers.get('content-type') or '').split(';')[0];schema=content.get(media,content.get('application/json',{})).get('schema')
 if not schema:return {'path':path,'status':r.code,'errors':['No matching response schema for status/content type']}
 root={'components':spec['components'],**schema}
 errors=[{'path':'/'.join(str(p) for p in e.absolute_path),'rule':e.validator,'message':'Response violates '+str(e.validator)} for e in Draft202012Validator(root,format_checker=FormatChecker()).iter_errors(body)]
 # Record validation results, not authentication tokens, user records, or raw response bodies.
 return {'path':path,'status':r.code,'errors':errors,'requestId':r.headers.get('x-request-id')}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:rows=list(pool.map(check,paths))
report={'checkedAt':datetime.now(timezone.utc).isoformat(),'base':base,'readOnly':True,'schemaDialect':'Draft 2020-12 (OpenAPI 3.1)','results':rows}
open(DOCS/'api-response-schema-audit.json','w').write(json.dumps(report,indent=2));print('Schema checks:',len(rows),'responses with issues:',sum(bool(r['errors']) for r in rows))
for r in rows:
 if r['errors']:print(json.dumps(r))

if any(r['errors'] for r in rows): raise SystemExit(1)
