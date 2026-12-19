'use client';
import {GoBack, GoRight} from '@/components/Glyph';
import {useEffect, useRef, useState} from 'react';
import Link from 'next/link';
import Hls from 'hls.js';
import {useApi} from '@/lib/use-api';
import {apiRequest, getSession} from '@/lib/session';
import type {Enrollment, Lesson, Playback, CompleteResult, LessonResourcePage, CertificationProgress} from '@/lib/api-contract';
import type {ApiCurriculum} from '@/lib/api';
import {AccountFrame, ApiState} from './AccountFrame';
import s from './DashboardPage.module.css';
export function EnrollmentCourse({id}: {id:string}) {
 const q=useApi<Enrollment>(`/me/enrollments/${encodeURIComponent(id)}`);
 const certification=useApi<CertificationProgress>(q.data?`/me/enrollments/${id}/certification`:null);
 const curriculum=useApi<ApiCurriculum>(q.data?`/courses/${q.data.course.id}/curriculum`:null);
 return <AccountFrame title={q.data?.course.title??'Your course'}>{!q.data?<ApiState {...q}/>:<><p>{q.data.progressPct}% complete · {q.data.completedLessons} of {q.data.totalLessons} lessons</p><progress value={q.data.progressPct} max="100"/>{!curriculum.data?<ApiState {...curriculum}/>:curriculum.data.modules.map(module=><section className={s.progressCard} key={module.id}><h2>{module.title}</h2><ul>{module.lessons.map(lesson=><li key={lesson.id}>{lesson.locked?<span>{lesson.title} · Locked</span>:<Link href={`/dashboard/lessons/${lesson.id}`}>{lesson.title}<GoRight /></Link>}</li>)}</ul></section>)}{certification.data&&<section className={s.progressCard}><h2>Certificate requirements</h2>{certification.data.steps.map(step=><p key={step.key}>{step.key.replaceAll('_',' ')}: {step.status} {step.detail}</p>)}</section>}</>}</AccountFrame>
}
export function LessonPlayer({id, preview=false}: {id:string;preview?:boolean}) {
 const q=useApi<Lesson>(preview?null:`/lessons/${encodeURIComponent(id)}`);
 const resources=useApi<LessonResourcePage>(!preview&&q.data?.hasResources?`/lessons/${encodeURIComponent(id)}/resources`:null);
 const[playback,setPlayback]=useState<Playback|null>(null); const[error,setError]=useState(''); const[busy,setBusy]=useState(false);const[completed,setCompleted]=useState<CompleteResult|null>(null);
 const video=useRef<HTMLVideoElement>(null); const beat=useRef({at:0,position:0});
 async function loadVideo(){setError('');setBusy(true);try{
   // Refresh the session through the shared client before forwarding its bearer token to the playback cookie bridge.
   if(!preview)await apiRequest('/me',{auth:true});
   const token=getSession()?.accessToken;
   const res=await fetch(`/api/lessons/${encodeURIComponent(id)}/playback`,{headers:token?{Authorization:`Bearer ${token}`}:{}});
   const body=await res.json();if(!res.ok)throw new Error(body.message||'Playback is unavailable.');setPlayback(body);
 }catch(e){setError(e instanceof Error?e.message:'Unable to start playback.')}finally{setBusy(false)}}
 useEffect(()=>{const el=video.current;if(!el||!playback)return;let hls:Hls|undefined;
   if(el.canPlayType('application/vnd.apple.mpegurl'))el.src=playback.hlsUrl;
   else if(Hls.isSupported()){hls=new Hls();hls.loadSource(playback.hlsUrl);hls.attachMedia(el);hls.on(Hls.Events.ERROR,(_event,data)=>{if(data.fatal)setError('Playback could not continue. Request a fresh playback link and try again.');});}
   else {Promise.resolve().then(()=>setError('This browser does not support this video stream.'));return;}
   const resume=()=>{el.currentTime=playback.resumePositionSec;beat.current={at:Date.now(),position:el.currentTime}};el.addEventListener('loadedmetadata',resume);
   return ()=>{hls?.destroy();el.removeEventListener('loadedmetadata',resume)};
 },[playback]);
 async function progress(){const el=video.current;if(!el||preview||el.paused||el.seeking)return;const now=Date.now();if(now-beat.current.at<15000)return;const played=Math.max(0,Math.floor(Math.min((now-beat.current.at)/1000,el.currentTime-beat.current.position,120)));beat.current={at:now,position:el.currentTime};try{await apiRequest(`/lessons/${id}/progress`,{auth:true,method:'PUT',body:{positionSec:Math.floor(el.currentTime),playedSecDelta:played}})}catch(e){setError(e instanceof Error?e.message:'Progress could not be saved.')}}
 async function complete(){setBusy(true);setError('');try{const result=await apiRequest<CompleteResult>(`/lessons/${id}/complete`,{auth:true,method:'POST'});setCompleted(result);q.reload()}catch(e){setError(e instanceof Error?e.message:'Unable to complete lesson.')}finally{setBusy(false)}}
 if(preview)return <main className="contact"><Link href="/courses"><GoBack />Courses</Link><h1>Course preview</h1><button className="primary" disabled={busy} onClick={loadVideo}>{busy?'Loading…':playback?'Refresh playback':'Play preview'}</button>{playback&&<video ref={video} controls playsInline style={{width:'100%',marginTop:20}}/>}{error&&<p role="alert">{error}</p>}</main>;
 const body=<>{!q.data?<ApiState {...q}/>:<><h2>{q.data.title}</h2><p>{q.data.module.title}</p>{q.data.type==='video'&&<><button className="primary" disabled={busy} onClick={loadVideo}>{busy?'Loading…':playback?'Refresh playback':'Play lesson'}</button>{playback&&<video ref={video} controls playsInline onTimeUpdate={progress} onSeeking={()=>{beat.current={at:Date.now(),position:video.current?.currentTime??0}}} onSeeked={()=>{beat.current={at:Date.now(),position:video.current?.currentTime??0}}} style={{width:'100%',marginTop:20}}/>}</>}{q.data.boardNotes.map((note,i)=><p key={i}>{note}</p>)}{resources.data&&<><h3>Resources</h3><ul>{resources.data.data.map(file=><li key={file.id}><a href={file.downloadUrl} target="_blank" rel="noopener noreferrer">{file.title} ({file.fileName})</a></li>)}</ul></>}{resources.error&&<ApiState {...resources}/ >}{q.data.quizId&&<p>This lesson includes an assessment. <Link href={`/dashboard/quizzes/${q.data.quizId}`}>Open quiz<GoRight /></Link></p>}{q.data.assignmentId&&<p>This lesson includes an assignment. <Link href={`/dashboard/assignments/${q.data.assignmentId}`}>Open assignment<GoRight /></Link></p>}{!preview&&<div className="account-nav"><button className="primary" disabled={busy||q.data.state==='completed'} onClick={complete}>{q.data.state==='completed'?'Completed':'Mark lesson complete'}</button>{(completed?.nextLessonId??q.data.nextLessonId)&&<Link href={`/dashboard/lessons/${completed?.nextLessonId??q.data.nextLessonId}`}>Next lesson<GoRight /></Link>}</div>}{completed&&<p role="status">Progress saved: {completed.courseProgressPct}%</p>}</>}{error&&<p role="alert">{error}</p>}</>;
 return preview?<main className="contact"><Link href="/courses"><GoBack />Courses</Link>{body}</main>:<AccountFrame title="Lesson">{body}</AccountFrame>;
}
