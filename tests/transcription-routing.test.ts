import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  resolveTranscribeLanguage,
  audioFileExtension,
  buildWhisperPrompt,
  validateTranscribeRequest,
  classifyTranscribeError,
  GROQ_TRANSCRIBE_MODEL,
  GEMINI_TRANSCRIBE_MODEL,
  MAX_AUDIO_BASE64_CHARS,
} from '../utils/transcription.ts';

// Language hints normalize to Whisper ISO codes; junk = auto-detect.
assert.equal(resolveTranscribeLanguage('en-IN'), 'en');
assert.equal(resolveTranscribeLanguage('ta_IN'), 'ta');
assert.equal(resolveTranscribeLanguage('hi'), 'hi');
assert.equal(resolveTranscribeLanguage('auto'), undefined);
assert.equal(resolveTranscribeLanguage('xx'), undefined);
assert.equal(resolveTranscribeLanguage(undefined), undefined);

assert.equal(audioFileExtension('audio/webm'), 'webm');
assert.equal(audioFileExtension('audio/mp4'), 'mp4');
assert.equal(audioFileExtension('audio/x-wav'), 'wav');

const prompt = buildWhisperPrompt('football rules question');
assert.ok(prompt.includes('CBSE'));
assert.ok(prompt.includes('football rules'));
assert.ok(prompt.length <= 700);

// 60-second note policy enforced server-side.
assert.equal(validateTranscribeRequest({ audioBase64: 'abc', durationSec: 45 }).ok, true);
assert.equal(validateTranscribeRequest({ audioBase64: 'abc', durationSec: 300 }).ok, false);
assert.equal(
  validateTranscribeRequest({ audioBase64: 'a'.repeat(MAX_AUDIO_BASE64_CHARS + 1) }).ok,
  false,
);
assert.equal(validateTranscribeRequest({ audioBase64: '' }).ok, false);

assert.equal(classifyTranscribeError(429), 'quota');
assert.equal(classifyTranscribeError(401), 'key');
assert.equal(classifyTranscribeError(404), 'model');
assert.equal(classifyTranscribeError(503), 'provider');

// Routing contract in source: Groq Whisper first, ONE Gemini model,
// no retired model names, browser speech first in both voice UIs.
const api = readFileSync(new URL('../api/index.ts', import.meta.url), 'utf8');
const transcribeBlock = api.slice(api.indexOf('apiRouter.post("/ai/transcribe"'), api.indexOf('ACADEMY_INVITE_ALPHABET'));
assert.ok(transcribeBlock.includes('GROQ_TRANSCRIBE_MODEL'));
assert.ok(transcribeBlock.includes('GEMINI_TRANSCRIBE_MODEL'));
assert.ok(!transcribeBlock.includes('gemini-3.5-transcribe'));
assert.ok(!transcribeBlock.includes('modelsToTry'));
assert.ok(transcribeBlock.indexOf('GROQ_TRANSCRIBE_URL') < transcribeBlock.indexOf('new GoogleGenAI'));
assert.equal(GROQ_TRANSCRIBE_MODEL, 'whisper-large-v3-turbo');
assert.equal(GEMINI_TRANSCRIBE_MODEL, 'gemini-3.1-flash-lite');

const button = readFileSync(new URL('../components/VoiceTranscribeButton.tsx', import.meta.url), 'utf8');
assert.ok(button.includes('Browser live speech first'));
const agent = readFileSync(new URL('../components/VoiceAgentModal.tsx', import.meta.url), 'utf8');
assert.ok(agent.includes('Browser live speech first'));

const service = readFileSync(new URL('../services/transcriptionService.ts', import.meta.url), 'utf8');
assert.ok(service.includes('recognition.continuous = true'));
assert.ok(service.includes('audioBitsPerSecond: 24000'));
assert.ok(service.includes('MAX_VOICE_SECONDS = 60'));

console.log('transcription-routing ok');
