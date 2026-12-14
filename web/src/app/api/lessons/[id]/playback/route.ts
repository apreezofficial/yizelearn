import {NextResponse} from 'next/server';
import {isUuid} from '@/lib/api';
import type {Playback} from '@/lib/api-contract';
const BASE = process.env.API_URL ?? 'https://16-170-53-222.sslip.io';
/** Set the API's short-lived media cookies on this origin so the /yz HLS proxy can forward them. */
export async function GET(request: Request, {params}: {params: Promise<{id:string}>}) {
 const {id}=await params;
 if(!isUuid(id))return NextResponse.json({message:'Invalid lesson ID.'},{status:400});
 try {
  const authorization=request.headers.get('authorization');
  const res=await fetch(`${BASE}/v1/lessons/${id}/playback`,{cache:'no-store',signal:AbortSignal.timeout(15000),headers:authorization?{Authorization:authorization}:{}});
  if(!res.ok){
   // the API says why in words meant for the viewer ("still processing", "no video yet"); pass those on
   const problem=await res.json().catch(()=>({})) as {detail?:string};
   return NextResponse.json({message:res.status===403?'This lesson is locked or you are not enrolled.':problem.detail??'The video is unavailable. Please try again.'},{status:res.status});
  }
  const playback=await res.json() as Playback;
  const url=new URL(playback.hlsUrl,BASE);const api=new URL(BASE);
  // Only the configured backend is proxied. A backend-supplied CDN URL stays external.
  const hlsUrl=url.origin===api.origin?`/yz${url.pathname.replace(/^\/v1/,'')}${url.search}`:url.href;
  const response=NextResponse.json({...playback,hlsUrl,cookies:[]},{headers:{'Cache-Control':'private, no-store'}});
  for(const cookie of playback.cookies){response.cookies.set(cookie.name,cookie.value,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:`/yz${cookie.path.replace(/^\/v1/,'')}`,expires:new Date(cookie.expiresAt)});}
  return response;
 }catch{return NextResponse.json({message:'The playback service could not be reached.'},{status:502});}
}
