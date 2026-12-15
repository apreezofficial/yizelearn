'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { apiRequest, getSession } from '@/lib/session';
import type { Playback } from '@/lib/api-contract';
import s from './VideoPlayer.module.css';

type QualityOption = { index: number; height: number; bitrate: number; label: string };

export function VideoPlayer({
  lessonId,
  preview = false,
  autoLoad = false,
  autoPlay = false,
  title,
  onTimeUpdate,
  onSeeking,
  onSeeked,
}: {
  lessonId: string;
  preview?: boolean;
  autoLoad?: boolean;
  autoPlay?: boolean;
  title?: string;
  onTimeUpdate?: (el: HTMLVideoElement) => void;
  onSeeking?: (el: HTMLVideoElement) => void;
  onSeeked?: (el: HTMLVideoElement) => void;
}) {
  const [playback, setPlayback] = useState<Playback | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(autoLoad);
  const [levels, setLevels] = useState<QualityOption[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<number>(-1);
  const [activeHeight, setActiveHeight] = useState<number | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const loadVideo = useCallback(async () => {
    setError('');
    setBusy(true);
    setLevels([]);
    setSelectedLevel(-1);
    setActiveHeight(null);
    try {
      if (!preview) await apiRequest('/me', { auth: true });
      const token = getSession()?.accessToken;
      const res = await fetch(
        `/api/lessons/${encodeURIComponent(lessonId)}/playback`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} },
      );
      const body = await res.json();
      if (!res.ok) throw new Error(body.message || 'Playback is unavailable.');
      setPlayback(body as Playback);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to start playback.');
    } finally {
      setBusy(false);
    }
  }, [lessonId, preview]);

  // Auto-load playback on mount when requested (parent passes key={lessonId} to reset on lesson switch)
  useEffect(() => {
    if (!autoLoad) return;
    let cancelled = false;
    (async () => {
      try {
        if (!preview) await apiRequest('/me', { auth: true });
        if (cancelled) return;
        const token = getSession()?.accessToken;
        const res = await fetch(
          `/api/lessons/${encodeURIComponent(lessonId)}/playback`,
          { headers: token ? { Authorization: `Bearer ${token}` } : {} },
        );
        const body = await res.json();
        if (cancelled) return;
        if (!res.ok) throw new Error(body.message || 'Playback is unavailable.');
        setPlayback(body as Playback);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Unable to start playback.');
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lessonId, preview, autoLoad]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !playback) return;

    let hls: Hls | undefined;

    // Prefer hls.js over native HLS (even on macOS Safari) so we can start on the
    // highest resolution variant instead of the manifest's first (240p) variant and
    // expose a quality switcher. Fall back to native HLS only when MSE is unavailable.
    if (Hls.isSupported()) {
      hls = new Hls({
        autoStartLoad: false,
        startLevel: -1,
        abrEwmaDefaultEstimate: 5_000_000,
        capLevelToPlayerSize: false,
        enableWorker: true,
      });
      hlsRef.current = hls;

      hls.loadSource(playback.hlsUrl);
      hls.attachMedia(el);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        const parsed: QualityOption[] = data.levels
          .map((lvl, index) => ({
            index,
            height: lvl.height || 0,
            bitrate: lvl.bitrate || 0,
            label: lvl.height ? `${lvl.height}p` : `${Math.round((lvl.bitrate || 0) / 1000)}k`,
          }))
          .sort((a, b) => b.height - a.height || b.bitrate - a.bitrate);

        setLevels(parsed);

        // Start directly on the highest available quality so short clips and
        // previews never get stuck in blurry 240p.
        const highest = parsed[0];
        if (highest) {
          hls!.startLevel = highest.index;
          hls!.currentLevel = highest.index;
          setSelectedLevel(highest.index);
          setActiveHeight(highest.height || null);
        }
        hls!.startLoad(playback.resumePositionSec || 0);

        if (autoPlay) {
          el.play().catch(() => {
            // Autoplay with audio may be blocked by browser policy; user can press play.
          });
        }
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
        const lvl = hls?.levels[data.level];
        if (lvl?.height) setActiveHeight(lvl.height);
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          hls?.startLoad();
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls?.recoverMediaError();
        } else {
          setError('Playback could not continue. Request a fresh playback link and try again.');
        }
      });
    } else if (el.canPlayType('application/vnd.apple.mpegurl')) {
      el.src = playback.hlsUrl;
      if (autoPlay) {
        el.play().catch(() => {});
      }
    } else {
      setError('This browser does not support this video stream.');
      return;
    }

    const onLoaded = () => {
      if (playback.resumePositionSec > 0 && el.currentTime < 1) {
        el.currentTime = playback.resumePositionSec;
      }
    };
    el.addEventListener('loadedmetadata', onLoaded);

    return () => {
      hls?.destroy();
      hlsRef.current = null;
      el.removeEventListener('loadedmetadata', onLoaded);
    };
  }, [playback, autoPlay]);

  function handleQualityChange(levelIndex: number) {
    setSelectedLevel(levelIndex);
    const hls = hlsRef.current;
    if (!hls) return;
    hls.currentLevel = levelIndex;
    if (levelIndex >= 0 && hls.levels[levelIndex]?.height) {
      setActiveHeight(hls.levels[levelIndex].height);
    }
  }

  return (
    <div className={s.root}>
      {!playback ? (
        <div className={s.stage}>
          {busy ? (
            <div className={s.loading} role="status">
              <span className={s.spinner} aria-hidden="true" />
              <span>Loading HD video…</span>
            </div>
          ) : (
            <button type="button" className={s.playBtn} onClick={loadVideo}>
              {preview ? 'Play preview' : 'Play lesson'}
            </button>
          )}
        </div>
      ) : (
        <div className={s.playerWrap}>
          <video
            ref={videoRef}
            className={s.video}
            controls
            playsInline
            aria-label={title ? `Video: ${title}` : 'Lesson video'}
            onTimeUpdate={e => onTimeUpdate?.(e.currentTarget)}
            onSeeking={e => onSeeking?.(e.currentTarget)}
            onSeeked={e => onSeeked?.(e.currentTarget)}
          />
          <div className={s.controlsBar}>
            <div className={s.qualityGroup}>
              {levels.length > 0 && (
                <>
                  <span className={s.qualityLabel}>
                    Quality{activeHeight ? ` · ${activeHeight}p` : ''}
                  </span>
                  <div className={s.pills} role="group" aria-label="Video quality">
                    <button
                      type="button"
                      className={selectedLevel === -1 ? s.pillActive : s.pill}
                      onClick={() => handleQualityChange(-1)}
                    >
                      Auto
                    </button>
                    {levels.map(lvl => (
                      <button
                        key={lvl.index}
                        type="button"
                        className={selectedLevel === lvl.index ? s.pillActive : s.pill}
                        onClick={() => handleQualityChange(lvl.index)}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <button
              type="button"
              className={s.refreshBtn}
              disabled={busy}
              onClick={loadVideo}
            >
              {busy ? 'Refreshing…' : 'Refresh stream'}
            </button>
          </div>
        </div>
      )}
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
