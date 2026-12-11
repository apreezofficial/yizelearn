'use client';
import {useEffect, useRef, useState} from 'react';
import type {EmbedInfo} from '@/lib/api-contract';

/**
 * A class inside the page, on ZEGOCLOUD's prebuilt video-conference screen. `info` is the one-time sign-in from our API: a token made for this
 * person and this room only (the Server Secret never leaves the server). Only mount this after a click: the Zego code is loaded then, in the browser.
 * Learners join muted and cannot share their screen; the instructor can.
 */
export default function ZegoRoom({info}: {info: EmbedInfo}) {
  const box = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let room: {destroy(): void} | undefined;
    let gone = false; // StrictMode and re-renders run this effect, clean up, and run it again: the first run must not join
    import('@zegocloud/zego-uikit-prebuilt').then(({ZegoUIKitPrebuilt: Zego}) => {
      if (gone || !box.current) return;
      if (!info.userId) { setError('The class could not be opened. Please try again.'); return; }
      const host = info.role === 'moderator';
      const kit = Zego.generateKitTokenForProduction(Number(info.sdkKey), info.signature, info.meetingNumber, info.userId, info.userName);
      const zp = Zego.create(kit);
      room = zp;
      zp.joinRoom({container: box.current, scenario: {mode: Zego.VideoConference}, turnOnMicrophoneWhenJoining: host, showScreenSharingButton: host, showRoomDetailsButton: false});
    }).catch(() => { if (!gone) setError('The class window could not load. Check your connection and try again.'); });
    return () => { gone = true; room?.destroy(); };
  }, [info]);
  return error ? <p role="alert">{error}</p> : <div ref={box} style={{width: '100%', height: '75vh', borderRadius: 12, overflow: 'hidden'}} />;
}
