import assert from 'node:assert/strict';
const base=process.env.WEB_TEST_URL||'http://localhost:3004';
async function text(path){const r=await fetch(base+path,{signal:AbortSignal.timeout(20000)});assert.equal(r.status,200,path);return r.text();}
const courses=await text('/courses');
assert(!/sample-content-strategy|Tunde Bello|Mercy Ibe|sample-2d-animation/.test(courses),'Catalogue must not expose sample courses.');
const home=await text('/');
assert(!/Lessons finished today|12K\+|48,213|Mercy Ibe/.test(home),'Homepage must not expose invented activity or identity.');
for(const path of ['/dashboard','/dashboard/account','/dashboard/courses','/dashboard/notifications','/dashboard/certificates','/dashboard/wishlist','/checkout','/instructor','/instructor/courses','/instructor/students','/instructor/submissions','/manager','/admin/cohorts','/dashboard/feedback','/instructor/profile','/admin','/admin/users','/admin/courses','/admin/support/tickets','/admin/integrations']){
 const html=await text(path);assert(html.includes('Log in to access your account.'),`${path} must require login`);assert(!/mercy@example.com|Mercy Ibe|5-day learning streak/.test(html),`${path} must not expose sample account data`);
}
const certificate=await text('/verify/DEMO');assert(!certificate.includes('Sunday Nwachukwu'),'DEMO must not resolve to a fabricated credential.');
const invalidPlayback=await fetch(base+'/api/lessons/not-a-uuid/playback');assert.equal(invalidPlayback.status,400,'Invalid lesson IDs must be rejected before calling the backend.');
const config=await fetch(base+'/yz/config').then(r=>{assert.equal(r.status,200,'Config proxy');return r.json()});assert.equal(typeof config.termsVersion,'string');
const catalog=await fetch(base+'/yz/courses?limit=100').then(r=>{assert.equal(r.status,200,'Catalogue proxy');return r.json()});assert(Array.isArray(catalog.data));
console.log('Verified API proxy, anonymous account guards, invalid playback rejection, and removal of sample courses/accounts/certificates. No authenticated records were changed.');

// Signup uses useSearchParams inside Suspense: its controls render after hydration.
// Check those controls in a browser, rather than treating the server shell as a broken page.
await text('/signup');
for(const route of ['/login']){const html=await text(route);assert(html.includes('Continue with Google'),`${route} missing Google sign-in`);assert(!html.includes('Continue with Microsoft'),`${route} must not offer Microsoft sign-in`);assert(!html.includes('This sign-in provider is not configured yet.'),`${route} obsolete provider error`);}
