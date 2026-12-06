import {writeFile} from 'node:fs/promises';
const base=(process.env.API_URL || 'https://16-170-53-222.sslip.io').replace(/\/$/,'');
const contract=await fetch(`${base}/docs/openapi.json`).then(r=>{if(!r.ok)throw new Error('API docs are unavailable');return r.json()});
const checks=[
 ['config',200],['categories?limit=100',200],['courses?limit=100&sort=popular',200],['courses/suggestions?q=python&limit=6',200],['help/categories',200],['help/articles?limit=20',200],['support/topics',200],['health/ready',200],['legal/terms',200],['legal/privacy',200],
 ...['instructor/dashboard','instructor/courses','instructor/students','instructor/submissions','instructor/live-sessions','instructor/discussions','instructor/announcements','admin/dashboard','admin/attention','admin/users','admin/courses','admin/categories','admin/invitations','admin/payments','admin/refunds','admin/certificates','admin/support/tickets','admin/integrations','admin/audit-logs','admin/cohorts','me/instructor-profile','me','me/home','me/enrollments','me/wishlist','me/cart','me/orders','me/certificates','me/notification-preferences','notifications','support/tickets'].map(p=>[p,401]),
];
const results=[];
for(let i=0;i<checks.length;i+=4)await Promise.all(checks.slice(i,i+4).map(async([path,expected])=>{
 try{const r=await fetch(`${base}/v1/${path}`,{signal:AbortSignal.timeout(12000)});const json=await r.json().catch(()=>null);const route='/v1/'+path.split('?')[0];const documented=!!(contract.paths[route]?.get || (route.startsWith('/v1/legal/') && contract.paths['/v1/legal/{document}']?.get));
 const row={path:route,documented,expected,status:r.status,ok:documented&&r.status===expected};
 if(Array.isArray(json?.data))row.records=json.data.length;
 if(typeof json?.html==='string'&&/placeholder|for testing|final (terms|policy)/i.test(json.html))row.warning='The backend legal document is still placeholder/test content.';
 results.push(row);
 }catch(error){results.push({path:'/v1/'+path,status:0,expected,ok:false,error:error.message})}
}));
const report={checkedAt:new Date().toISOString(),base,contractVersion:contract.info.version,readOnly:true,results:results.sort((a,b)=>a.path.localeCompare(b.path))};
await writeFile(new URL('../docs/api-audit.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
for(const r of report.results)console.log(`${r.ok?'OK':'GAP'} ${r.status} ${r.path}${r.records!==undefined?` (${r.records} records)`:''}${r.warning?' — '+r.warning:''}`);
const gaps=results.filter(r=>!r.ok);console.log(`\n${results.length} read-only checks; ${gaps.length} HTTP/status mismatches; ${results.filter(r=>r.warning).length} content warnings. Authenticated functionality is not tested. No accounts, orders, payments or tickets were created.`);if(gaps.length)process.exitCode=1;
