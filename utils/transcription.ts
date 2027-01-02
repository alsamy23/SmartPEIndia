/**
 * Voice transcription routing policy (2027-01-02).
 *
 * Cost/reliability order:
 * 1. Browser SpeechRecognition in the client (no SmartPE AI quota).
 * 2. Groq Whisper Large V3 Turbo on the server (fast, multilingual,
 *    purpose-built speech-to-text) for recorded-audio fallback.
 * 3. ONE Gemini Flash-Lite attempt only if Groq is unavailable.
 *
 * The old chain tried three Gemini model names across every configured
 * key with no timeout, so one tap could burn many slow attempts. This
 * module keeps the server chain to at most two provider attempts.
 */

export const GROQ_TRANSCRIBE_URL =
  'https://api.groq.com/openai/v1/audio/transcriptions';
export const GROQ_TRANSCRIBE_MODEL = 'whisper-large-v3-turbo';
export const GEMINI_TRANSCRIBE_MODEL = 'gemini-3.1-flash-lite';

/** Client records at most this long per note; longer dictation = new note. */
export const MAX_VOICE_SECONDS = 60;
/** Server hard cap (allows small client timer drift). */
export const MAX_TRANSCRIBE_SECONDS = 75;
/** Base64 cap: 60s at low speech bitrate is well under this. */
export const MAX_AUDIO_BASE64_CHARS = 4 * 1024 * 1024;
export const GROQ_TRANSCRIBE_TIMEOUT_MS = 15_000;
export const GEMINI_TRANSCRIBE_TIMEOUT_MS = 20_000;

const LANGUAGE_CODES = new Set([
  'en', 'hi', 'ta', 'te', 'kn', 'ml', 'mr', 'bn', 'gu', 'pa', 'ur', 'or', 'as',
]);

/**
 * Normalize a client language hint to an ISO-639-1 code Whisper accepts,
 * or undefined for auto-detect. Accepts 'en-IN', 'ta_IN', 'auto', junk.
 */
export function resolveTranscribeLanguage(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const code = value.trim().toLowerCase().replace('_', '-').split('-')[0];
  return LANGUAGE_CODES.has(code) ? code : undefined;
}

const MIME_EXTENSIONS: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'mp4',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/aac': 'aac',
  'audio/flac': 'flac',
};

export function audioFileExtension(mimeType: string): string {
  return MIME_EXTENSIONS[mimeType] || 'webm';
}

/** Whisper prompt is a spelling/context hint (max ~224 tokens). */
export function buildWhisperPrompt(context: string): string {
  const base =
    'Physical education and sports coaching in India. Terms: CBSE, Khelo India, lesson plan, drill, warm-up, cool-down, push-ups, curl-ups, flamingo balance, plate tapping, BMI, tournament fixture, viva, record file.';
  const extra = String(context || '').replace(/\s+/g, ' ').trim().slice(0, 240);
  return extra ? `${base} Context: ${extra}`.slice(0, 700) : base;
}

export interface TranscribeValidation {
  ok: boolean;
  error?: string;
  status?: number;
}

export function validateTranscribeRequest(input: {
  audioBase64: unknown;
  durationSec?: unknown;
}): TranscribeValidation {
  if (typeof input.audioBase64 !== 'string' || !input.audioBase64.trim()) {
    return { ok: false, status: 400, error: 'Missing audio data in request body.' };
  }
  if (input.audioBase64.length > MAX_AUDIO_BASE64_CHARS) {
    return {
      ok: false,
      status: 413,
      error: `Voice note is too long. Please record up to ${MAX_VOICE_SECONDS} seconds at a time.`,
    };
  }
  if (input.durationSec !== undefined && input.durationSec !== null) {
    const seconds = Number(input.durationSec);
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > MAX_TRANSCRIBE_SECONDS) {
      return {
        ok: false,
        status: 413,
        error: `Voice note is too long. Please record up to ${MAX_VOICE_SECONDS} seconds at a time.`,
      };
    }
  }
  return { ok: true };
}

/** Sanitized provider failure kind for logs/response codes. */
export function classifyTranscribeError(status: number, message = ''): string {
  const text = message.toLowerCase();
  if (status === 429 || text.includes('quota') || text.includes('rate limit')) return 'quota';
  if (status === 401 || status === 403 || text.includes('api key')) return 'key';
  if (status === 404 || text.includes('model')) return 'model';
  if (status === 408 || text.includes('timeout') || text.includes('aborted')) return 'timeout';
  if (status >= 500) return 'provider';
  return 'request';
}
