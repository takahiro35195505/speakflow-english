import { AccentCode } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
  readonly message?: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
}

export function isSpeechRecognitionSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getEnglishVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSynthesisSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  return voices
    .filter((v) => v.lang.toLowerCase().startsWith('en'))
    .sort((a, b) => {
      const score = (v: SpeechSynthesisVoice) => {
        let s = 0;
        if (v.name.includes('Natural') || v.name.includes('Online')) s += 30;
        if (v.name.includes('Google')) s += 20;
        if (
          v.name.includes('Aria') ||
          v.name.includes('Jenny') ||
          v.name.includes('Samantha')
        ) {
          s += 15;
        }
        if (v.lang === 'en-US') s += 5;
        return s;
      };
      return score(b) - score(a);
    });
}

export function pickBestVoice(
  accent: AccentCode,
  preferredName?: string
): SpeechSynthesisVoice | null {
  const voices = getEnglishVoices();
  if (voices.length === 0) return null;
  if (preferredName) {
    const exact = voices.find((v) => v.name === preferredName);
    if (exact) return exact;
  }
  const byAccent = voices.find((v) =>
    v.lang.toLowerCase().startsWith(accent.toLowerCase())
  );
  return byAccent ?? voices[0];
}

export interface SpeakOptions {
  rate?: number;
  accent?: AccentCode;
  voiceName?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

let playbackToken = 0;
const activeUtterances = new Set<SpeechSynthesisUtterance>();

export function stopSpeaking(): void {
  playbackToken += 1;
  activeUtterances.clear();
  if (
    isSpeechSynthesisSupported() &&
    (window.speechSynthesis.speaking || window.speechSynthesis.pending)
  ) {
    window.speechSynthesis.cancel();
  }
}

export function speakEnglish(text: string, options: SpeakOptions = {}): void {
  if (!isSpeechSynthesisSupported()) {
    options.onEnd?.();
    return;
  }
  stopSpeaking();
  const token = playbackToken;
  const utterance = new SpeechSynthesisUtterance(text);
  const accent = options.accent ?? 'en-US';
  utterance.lang = accent;
  utterance.rate = options.rate ?? 0.95;
  utterance.pitch = 1.0;

  const voice = pickBestVoice(accent, options.voiceName);
  if (voice) {
    utterance.voice = voice;
  }

  activeUtterances.add(utterance);
  utterance.onstart = () => {
    if (token !== playbackToken) return;
    options.onStart?.();
  };
  utterance.onend = () => {
    activeUtterances.delete(utterance);
    if (token !== playbackToken) return;
    options.onEnd?.();
  };
  utterance.onerror = () => {
    activeUtterances.delete(utterance);
    if (token !== playbackToken) return;
    options.onError?.();
  };

  window.speechSynthesis.speak(utterance);
}

export interface SpeakSequenceOptions {
  rate?: number;
  accent?: AccentCode;
  voiceName?: string;
  startIndex?: number;
  loop?: boolean;
  onSentenceStart?: (index: number) => void;
  onComplete?: () => void;
  onError?: () => void;
}

export interface SpeechPlaybackController {
  stop: () => void;
}

/**
 * Plays an array of English sentences sequentially with sentence-level callbacks.
 * Splitting by sentence prevents browser long-utterance stalls and enables live
 * sentence highlighting & tap-to-jump listening.
 */
export function speakSentences(
  sentences: string[],
  options: SpeakSequenceOptions = {}
): SpeechPlaybackController {
  if (!isSpeechSynthesisSupported() || sentences.length === 0) {
    options.onComplete?.();
    return { stop: () => {} };
  }

  stopSpeaking();
  const token = playbackToken;
  const accent = options.accent ?? 'en-US';
  const rate = options.rate ?? 0.95;
  const voice = pickBestVoice(accent, options.voiceName);
  const startAt = Math.max(0, Math.min(options.startIndex ?? 0, sentences.length - 1));

  const playIndex = (index: number) => {
    if (token !== playbackToken) return;
    if (index >= sentences.length) {
      if (options.loop) {
        playIndex(0);
        return;
      }
      options.onComplete?.();
      return;
    }

    const text = sentences[index]?.trim();
    if (!text) {
      playIndex(index + 1);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = accent;
    utterance.rate = rate;
    utterance.pitch = 1.0;
    if (voice) {
      utterance.voice = voice;
    }

    activeUtterances.add(utterance);
    utterance.onstart = () => {
      if (token !== playbackToken) return;
      options.onSentenceStart?.(index);
    };
    utterance.onend = () => {
      activeUtterances.delete(utterance);
      if (token !== playbackToken) return;
      playIndex(index + 1);
    };
    utterance.onerror = (event) => {
      activeUtterances.delete(utterance);
      if (token !== playbackToken) return;
      // Ignore intentional cancellation errors
      if (event.error === 'canceled' || event.error === 'interrupted') return;
      options.onError?.();
    };

    // Fire immediately inside the gesture for the first sentence
    options.onSentenceStart?.(index);
    window.speechSynthesis.speak(utterance);
  };

  playIndex(startAt);

  return {
    stop: () => {
      if (token === playbackToken) {
        stopSpeaking();
      }
    },
  };
}

export interface VoiceCaptureCallbacks {
  onInterim: (text: string) => void;
  onComplete: (finalTranscript: string, audioUrl?: string, hadError?: boolean) => void;
  onError: (message: string) => void;
}

export interface VoiceCaptureSession {
  stop: () => void;
  abort: () => void;
}

export interface VoiceCaptureOptions {
  recordAudio?: boolean;
  autoStopSilenceMs?: number;
}

export function startVoiceCapture(
  accent: AccentCode,
  callbacks: VoiceCaptureCallbacks,
  recordAudioOrOptions: boolean | VoiceCaptureOptions = true
): VoiceCaptureSession {
  const opts: VoiceCaptureOptions =
    typeof recordAudioOrOptions === 'boolean'
      ? { recordAudio: recordAudioOrOptions }
      : recordAudioOrOptions;
  const recordAudio = opts.recordAudio ?? true;
  const autoStopSilenceMs = opts.autoStopSilenceMs ?? 0;
  const RecognitionCtor =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!RecognitionCtor) {
    throw new Error(
      'このブラウザは音声認識（Web Speech API）に対応していません。ChromeまたはSafariをお使いください。'
    );
  }

  const mobile = isMobileDevice();
  const recognition = new RecognitionCtor();
  recognition.lang = accent;
  // Mobile browsers are much more reliable with single-utterance mode
  recognition.continuous = !mobile;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let mediaRecorder: MediaRecorder | null = null;
  let mediaStream: MediaStream | null = null;
  const audioChunks: Blob[] = [];
  let audioReadyPromise: Promise<string | undefined> = Promise.resolve(undefined);

  let finalParts: string[] = [];
  let latestInterim = '';
  let finished = false;
  let aborted = false;
  let hadError = false;
  let silenceTimer: ReturnType<typeof setTimeout> | null = null;

  const clearSilenceTimer = () => {
    if (silenceTimer !== null) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
  };

  const cleanupMedia = () => {
    clearSilenceTimer();
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      try {
        mediaRecorder.stop();
      } catch {
        // ignore
      }
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
  };

  recognition.onresult = (event) => {
    const nextFinal: string[] = [];
    let interim = '';
    for (let i = 0; i < event.results.length; i++) {
      const res = event.results[i];
      const text = res[0]?.transcript ?? '';
      if (res.isFinal) {
        nextFinal.push(text.trim());
      } else {
        interim += text;
      }
    }
    finalParts = nextFinal;
    latestInterim = interim.trim();
    const combined = [...finalParts, latestInterim]
      .filter(Boolean)
      .join(' ')
      .trim();
    callbacks.onInterim(combined);

    if (autoStopSilenceMs > 0 && combined.length > 0 && !finished && !aborted) {
      clearSilenceTimer();
      silenceTimer = setTimeout(() => {
        if (!finished && !aborted) {
          try {
            recognition.stop();
          } catch {
            // ignore
          }
        }
      }, autoStopSilenceMs);
    }
  };

  recognition.onerror = (event) => {
    if (aborted) return;
    if (event.error === 'aborted') return;
    hadError = true;
    if (event.error === 'no-speech') {
      callbacks.onError(
        '音声が検出されませんでした。もう少しマイクに近づいて、はっきり英語で話してみてください。'
      );
    } else if (
      event.error === 'not-allowed' ||
      event.error === 'service-not-allowed'
    ) {
      callbacks.onError(
        'マイクまたは音声認識が許可されていません。ブラウザのマイク許可（iPhoneの場合は「設定＞一般＞キーボード＞音声入力」もオン）を確認してください。'
      );
    } else if (event.error === 'audio-capture') {
      callbacks.onError(
        'マイクが利用できませんでした。他のアプリがマイクを使用していないか確認してください。'
      );
    } else if (event.error === 'network') {
      callbacks.onError(
        '音声認識サーバーとの通信に失敗しました。通信環境を確認してもう一度お試しください。'
      );
    } else {
      callbacks.onError(`音声認識エラーが発生しました (${event.error})`);
    }
  };

  recognition.onend = async () => {
    if (finished) return;
    finished = true;
    cleanupMedia();
    if (aborted) return;
    const audioUrl = await audioReadyPromise;
    const transcript = [...finalParts, latestInterim]
      .filter(Boolean)
      .join(' ')
      .trim();
    callbacks.onComplete(transcript, audioUrl, hadError);
  };

  // Start SpeechRecognition synchronously inside the user tap gesture!
  recognition.start();

  // Only start simultaneous MediaRecorder on desktop to avoid mobile microphone lock conflicts
  if (
    recordAudio &&
    !mobile &&
    navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== 'undefined'
  ) {
    audioReadyPromise = (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (finished || aborted) {
          stream.getTracks().forEach((t) => t.stop());
          return undefined;
        }
        mediaStream = stream;
        const mimeType = MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : '';
        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);
        mediaRecorder = recorder;

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            audioChunks.push(e.data);
          }
        };

        const stopped = new Promise<string | undefined>((resolve) => {
          recorder.onstop = () => {
            const blob = new Blob(audioChunks, {
              type: recorder.mimeType || 'audio/webm',
            });
            resolve(blob.size > 0 ? URL.createObjectURL(blob) : undefined);
          };
        });

        recorder.start();
        return await stopped;
      } catch {
        return undefined;
      }
    })();
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        cleanupMedia();
      }
    },
    abort: () => {
      aborted = true;
      finished = true;
      try {
        recognition.abort();
      } catch {
        // ignore
      }
      cleanupMedia();
    },
  };
}
