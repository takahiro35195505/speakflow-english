import { ReadingPassage } from '../types';

/**
 * Generates a tiny valid 16-bit mono PCM silent WAV data URL (~0.15s).
 * Playing this synchronously inside a mobile tap gesture unlocks the <audio>
 * element on iOS Safari so subsequent async Gemini TTS audio swaps play
 * reliably without triggering NotAllowedError.
 */
let cachedSilentWavUrl: string | null = null;

export function getSilentWavDataUrl(): string {
  if (cachedSilentWavUrl) return cachedSilentWavUrl;
  const sampleRate = 8000;
  const numSamples = 1200; // 0.15s
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  // Remaining PCM bytes are 0 (silence)

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  cachedSilentWavUrl = `data:audio/wav;base64,${btoa(binary)}`;
  return cachedSilentWavUrl;
}

export function isMediaSessionSupported(): boolean {
  return typeof navigator !== 'undefined' && 'mediaSession' in navigator;
}

export interface MediaSessionHandlers {
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeekBackward: () => void;
  onSeekForward: () => void;
  onSeekTo: (time: number) => void;
}

export function updateMediaSessionMetadata(passage: ReadingPassage): void {
  if (!isMediaSessionSupported() || typeof MediaMetadata === 'undefined') return;
  try {
    const iconUrl = new URL('./icon.svg', window.location.href).href;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: passage.titleEn,
      artist: passage.titleJa,
      album: 'SpeakFlow 英語読み物',
      artwork: [
        { src: iconUrl, sizes: '512x512', type: 'image/svg+xml' },
      ],
    });
  } catch {
    // ignore metadata errors on unsupported browsers
  }
}

export function setMediaSessionHandlers(handlers: MediaSessionHandlers | null): void {
  if (!isMediaSessionSupported()) return;
  const ms = navigator.mediaSession;
  const safeSet = (
    action: MediaSessionAction,
    fn: MediaSessionActionHandler | null
  ) => {
    try {
      ms.setActionHandler(action, fn);
    } catch {
      // ignore actions unsupported by current browser
    }
  };

  if (!handlers) {
    safeSet('play', null);
    safeSet('pause', null);
    safeSet('stop', null);
    safeSet('previoustrack', null);
    safeSet('nexttrack', null);
    safeSet('seekbackward', null);
    safeSet('seekforward', null);
    safeSet('seekto', null);
    try {
      ms.playbackState = 'none';
    } catch {
      // ignore
    }
    return;
  }

  safeSet('play', () => handlers.onPlay());
  safeSet('pause', () => handlers.onPause());
  safeSet('stop', () => handlers.onStop());
  safeSet('previoustrack', () => handlers.onPrev());
  safeSet('nexttrack', () => handlers.onNext());
  safeSet('seekbackward', () => handlers.onSeekBackward());
  safeSet('seekforward', () => handlers.onSeekForward());
  safeSet('seekto', (details) => {
    if (typeof details.seekTime === 'number' && Number.isFinite(details.seekTime)) {
      handlers.onSeekTo(details.seekTime);
    }
  });
}

export function updateMediaSessionPlayback(
  state: 'playing' | 'paused' | 'none',
  position?: { duration: number; currentTime: number; playbackRate: number }
): void {
  if (!isMediaSessionSupported()) return;
  try {
    navigator.mediaSession.playbackState = state;
    if (
      position &&
      typeof navigator.mediaSession.setPositionState === 'function' &&
      Number.isFinite(position.duration) &&
      position.duration > 0
    ) {
      navigator.mediaSession.setPositionState({
        duration: position.duration,
        playbackRate: position.playbackRate || 1,
        position: Math.max(0, Math.min(position.currentTime, position.duration)),
      });
    }
  } catch {
    // ignore invalid position state errors
  }
}

/**
 * Estimates which sentence is currently playing in a continuous audio file
 * based on proportional character length across sentences.
 */
export function estimateSentenceIndex(
  sentences: { en: string }[],
  currentTime: number,
  duration: number
): number | null {
  if (!sentences.length || !Number.isFinite(duration) || duration <= 0) return null;
  const ratio = Math.max(0, Math.min(0.9999, currentTime / duration));
  const weights = sentences.map((s) => Math.max(1, s.en.trim().length + 8));
  const total = weights.reduce((acc, w) => acc + w, 0);
  const target = ratio * total;

  let cumulative = 0;
  for (let i = 0; i < weights.length; i++) {
    cumulative += weights[i];
    if (target <= cumulative) {
      return i;
    }
  }
  return sentences.length - 1;
}

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const totalSec = Math.floor(seconds);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
