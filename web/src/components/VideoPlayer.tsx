'use client';
import {useEffect, useRef} from 'react';
import {MediaControlBar, MediaController, MediaFullscreenButton, MediaLoadingIndicator, MediaMuteButton, MediaPipButton, MediaPlayButton, MediaPosterImage, MediaSeekBackwardButton, MediaSeekForwardButton, MediaTimeDisplay, MediaTimeRange, MediaVolumeRange} from 'media-chrome/react';
import {MediaPlaybackRateMenu, MediaRenditionMenu, MediaSettingsMenu, MediaSettingsMenuButton, MediaSettingsMenuItem} from 'media-chrome/react/menu';
import HlsVideo from 'hls-video-element/react';
import s from './VideoPlayer.module.css';

type HlsHandler = (name: string, data: {fatal?: boolean; levels?: {height?: number; bitrate?: number}[]}) => void;
type HlsApi = {
  on: (event: string, handler: HlsHandler) => void;
  off: (event: string, handler: HlsHandler) => void;
  config?: {abrEwmaDefaultEstimate?: number; capLevelToPlayerSize?: boolean};
  startLevel?: number;
  currentLevel?: number;
  nextLevel?: number;
  levels?: {height?: number; bitrate?: number}[];
};
type HlsElement = HTMLVideoElement & {api?: HlsApi};

/**
 * Adaptive (HLS) player with the controls people know from video sites: quality (Auto or a fixed one), speed, 10 second skips,
 * picture in picture, full screen, and the keyboard (space or k, j and l, arrows, m, f).
 */
export function VideoPlayer({src, startAt, autoPlay, onPosition, onJump, onEnded, onFail}: {
  src: string; startAt: number; autoPlay?: boolean;
  onPosition: (video: HTMLVideoElement) => void; onJump: (video: HTMLVideoElement) => void; onEnded: (video: HTMLVideoElement) => void; onFail: (at: number) => void;
}) {
  const ref = useRef<HlsElement>(null);
  // re-bound on every render, so the handlers always see the page's current state
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const loaded = () => { if (startAt > 0 && startAt < el.duration - 10) el.currentTime = startAt; onJump(el); }; // a finished video starts again
    const position = () => onPosition(el);
    const jump = () => onJump(el);
    const ended = () => onEnded(el);
    el.addEventListener('loadedmetadata', loaded);
    el.addEventListener('timeupdate', position);
    el.addEventListener('seeking', jump);
    el.addEventListener('seeked', jump);
    el.addEventListener('ended', ended);
    return () => {
      el.removeEventListener('loadedmetadata', loaded);
      el.removeEventListener('timeupdate', position);
      el.removeEventListener('seeking', jump);
      el.removeEventListener('seeked', jump);
      el.removeEventListener('ended', ended);
    };
  });
  const failed = useRef(onFail);
  useEffect(() => { failed.current = onFail; });
  useEffect(() => {
    // the element creates its hls.js instance just after it gets the address
    let api: HlsApi | undefined;
    const broke: HlsHandler = (_name, data) => { if (data.fatal) failed.current(ref.current?.currentTime ?? 0); };
    const pickBest = (levels?: {height?: number; bitrate?: number}[]) => {
      if (!api || !levels?.length) return;
      let best = 0;
      for (let i = 1; i < levels.length; i++) {
        const a = levels[i], b = levels[best];
        if ((a.height ?? 0) > (b.height ?? 0) || ((a.height ?? 0) === (b.height ?? 0) && (a.bitrate ?? 0) > (b.bitrate ?? 0))) best = i;
      }
      api.startLevel = best;
      api.nextLevel = best;
      api.currentLevel = best;
    };
    const parsed: HlsHandler = (_name, data) => pickBest(data.levels);
    const timer = setTimeout(() => {
      api = ref.current?.api;
      if (!api) return;
      if (api.config) {
        api.config.abrEwmaDefaultEstimate = 5_000_000;
        api.config.capLevelToPlayerSize = false;
      }
      if (api.levels?.length) pickBest(api.levels);
      api.on('hlsManifestParsed', parsed);
      api.on('hlsError', broke);
    }, 0);
    return () => {
      clearTimeout(timer);
      api?.off('hlsManifestParsed', parsed);
      api?.off('hlsError', broke);
    };
  }, [src]);
  // Next.js keeps a page you leave alive but hidden, so the video has to be stopped by hand.
  useEffect(() => {
    const el = ref.current;
    return () => el?.pause();
  }, []);
  return (
    <MediaController className={s.player}>
      <HlsVideo ref={ref as never} slot="media" src={src} preload="metadata" playsInline autoplay={autoPlay} />
      <MediaPosterImage slot="poster" src={src.replace(/master\.m3u8.*$/, 'poster.jpg')} />
      <MediaLoadingIndicator slot="centered-chrome" />
      <MediaSettingsMenu hidden anchor="auto">
        <MediaSettingsMenuItem>
          Speed
          <MediaPlaybackRateMenu slot="submenu" hidden rates={'0.5 0.75 1 1.25 1.5 1.75 2' as unknown as number[]}><div slot="title">Speed</div></MediaPlaybackRateMenu>
        </MediaSettingsMenuItem>
        <MediaSettingsMenuItem>
          Quality
          <MediaRenditionMenu slot="submenu" hidden><div slot="title">Quality</div></MediaRenditionMenu>
        </MediaSettingsMenuItem>
      </MediaSettingsMenu>
      <MediaControlBar><MediaTimeRange /></MediaControlBar>
      <MediaControlBar>
        <MediaPlayButton />
        <MediaSeekBackwardButton seekOffset={10} />
        <MediaSeekForwardButton seekOffset={10} />
        <MediaMuteButton />
        <MediaVolumeRange />
        <MediaTimeDisplay showDuration />
        <span className={s.space} />
        <MediaSettingsMenuButton />
        <MediaPipButton />
        <MediaFullscreenButton />
      </MediaControlBar>
    </MediaController>
  );
}
