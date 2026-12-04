'use client';
import {useEffect, useState, useSyncExternalStore} from 'react';
import {useRouter} from 'next/navigation';
import {apiRequest, useSession} from './session';
let current={user:'',ids:new Set<string>()};
let loading:Promise<void>|null=null;
let loadingUser='';
const pending=new Set<string>();const listeners=new Set<()=>void>();
const subscribe=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
const server={user:'',ids:new Set<string>()};
function notify(){for(const fn of listeners)fn()}
async function load(user:string){if(current.user===user)return;if(loading){if(loadingUser===user)return loading;await loading;return load(user);}loadingUser=user;loading=(async()=>{const ids=new Set<string>();let cursor:string|null=null;do{const r: {data:{id:string}[];page:{hasMore:boolean;nextCursor:string|null}}=await apiRequest<{data:{id:string}[];page:{hasMore:boolean;nextCursor:string|null}}>(`/me/wishlist?limit=100${cursor?'&cursor='+encodeURIComponent(cursor):''}`,{auth:true});r.data.forEach(c=>ids.add(c.id));cursor=r.page.hasMore?r.page.nextCursor:null;}while(cursor);current={user,ids};notify();})().finally(()=>{loading=null;loadingUser=''});return loading;}
export function useWish(id:string){const session=useSession();const router=useRouter();const state=useSyncExternalStore(subscribe,()=>current,()=>server);const[error,setError]=useState('');const[busy,setBusy]=useState(false);
 useEffect(()=>{if(session)load(session.user.id).catch(e=>setError(e instanceof Error?e.message:'Unable to load wishlist.'));},[session]);
 const on=!!session&&state.user===session.user.id&&state.ids.has(id);
 async function toggle(){if(!session){router.push('/login');return}if(pending.has(id))return;pending.add(id);setBusy(true);setError('');try{await load(session.user.id);const saved=current.user===session.user.id&&current.ids.has(id);await apiRequest(`/me/wishlist/${encodeURIComponent(id)}`,{auth:true,method:saved?'DELETE':'PUT'});const ids=new Set(current.ids);if(saved)ids.delete(id);else ids.add(id);current={user:session.user.id,ids};notify();window.dispatchEvent(new Event('yz-wishlist-updated'));}catch(e){setError(e instanceof Error?e.message:'Wishlist could not be updated.')}finally{pending.delete(id);setBusy(false)}}
 return [on,toggle,{busy,error}] as const;
}
