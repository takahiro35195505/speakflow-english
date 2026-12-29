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

export function isSpeechRecognitionSupported(): boolean {
  return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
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
        if (v.name.includes('Aria') || v.name.includes('Jenny') || v.name.includes('Samantha')) s += 15;
        if (v.lang === 'en-US') s += 5;
        return s;
      };
      return score(b) - score(a);
    });
}

export function pickBestVoice(accent: AccentCode, preferredName?: string): SpeechSynthesisVoice | null {
  const voices = getEnglishVoices();
  if (voices.length === 0) return null;
  if (preferredName) {
    const exact = voices.find((v) => v.name === preferredName);
    if (exact) return exact;
  }
  const byAccent = voices.find((v) => v.lang.toLowerCase().startsWith(accent.toLowerCase()));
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

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakEnglish(text: string, options: SpeakOptions = {}): void {
  if (!isSpeechSynthesisSupported()) {
    options.onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const accent = options.accent ?? 'en-US';
  utterance.lang = accent;
  utterance.rate = options.rate ?? 0.95;
  utterance.pitch = 1.0;

  const voice = pickBestVoice(accent, options.voiceName);
  if (voice) {
    utterance.voice = voice;
  }

  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onError?.();

  window.speechSynthesis.speak(utterance);
}

export interface VoiceCaptureCallbacks {
  onInterim: (text: string) => void;
  onComplete: (finalTranscript: string, audioUrl?: string) => void;
  onError: (message: string) => void;
}

export interface VoiceCaptureSession {
  stop: () => void;
  abort: () => void;
}

export async function startVoiceCapture(
  accent: AccentCode,
  callbacks: VoiceCaptureCallbacks,
  recordAudio = true
): Promise<VoiceCaptureSession> {
  const RecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!RecognitionCtor) {
    throw new Error('このブラウザは音声認識（Web Speech API）に対応していません。ChromeまたはEdgeをお使いください。');
  }

  let mediaRecorder: MediaRecorder | null = null;
  let mediaStream: MediaStream | null = null;
  const audioChunks: Blob[] = [];
  let audioReadyPromise: Promise<string | undefined> = Promise.resolve(undefined);

  if (recordAudio && navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      mediaRecorder = mimeType
        ? new MediaRecorder(mediaStream, { mimeType })
        : new MediaRecorder(mediaStream);

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunks.push(e.data);
        }
      };

      audioReadyPromise = new Promise<string | undefined>((resolve) => {
        if (!mediaRecorder) {
          resolve(undefined);
          return;
        }
        mediaRecorder.onstop = () => {
          const blob = new Blob(audioChunks, { type: mediaRecorder?.mimeType || 'audio/webm' });
          if (blob.size > 0) {
            resolve(URL.createObjectURL(blob));
          } else {
            resolve(undefined);
          }
        };
      });

      mediaRecorder.start();
    } catch {
      // Proceed with SpeechRecognition even if MediaRecorder is unavailable
    }
  }

  const recognition = new RecognitionCtor();
  recognition.lang = accent;
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let finalParts: string[] = [];
  let latestInterim = '';
  let finished = false;
  let aborted = false;

  const cleanupMedia = () => {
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
    const combined = [...finalParts, latestInterim].filter(Boolean).join(' ').trim();
    callbacks.onInterim(combined);
  };

  recognition.onerror = (event) => {
    if (aborted) return;
    if (event.error === 'no-speech') {
      callbacks.onError('音声が検出されませんでした。マイクに向かって話してみてください。');
    } else if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      callbacks.onError('マイクへのアクセスが拒否されました。ブラウザの設定でマイクを許可してください。');
    } else if (event.error !== 'aborted') {
      callbacks.onError(`音声認識エラーが発生しました (${event.error})`);
    }
  };

  recognition.onend = async () => {
    if (finished) return;
    finished = true;
    cleanupMedia();
    if (aborted) return;
    const audioUrl = await audioReadyPromise;
    const transcript = [...finalParts, latestInterim].filter(Boolean).join(' ').trim();
    callbacks.onComplete(transcript, audioUrl);
  };

  recognition.start();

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
