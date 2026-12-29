// Honest source labelling for AI tools other than the lesson planner
// (Theory, Yearly, Skill Mastery, Test Paper, Parent Letters).
//
// Mirror of utils/lessonPlanSource.ts: template/offline/sample content must
// never be presented as AI-generated, guests (no login = no live AI, see
// callAIBase AUTH_REQUIRED) must be told they are getting a template, and
// the label must travel into print/export/share text.
//
// Pure module (no React/Firebase imports) so it is unit-testable and safe to
// import from services and components alike.

import {
  classifyLessonPlanError,
  type LessonPlanFallbackReason,
} from './lessonPlanSource.ts';

export type ContentSource = 'ai' | 'template';

/**
 * Why template content is being shown instead of AI content.
 * - auth: guest / not logged in (live AI requires sign-in)
 * - quota/network/key/blocked/generic: classified AI failure (true cause)
 * - malformed: AI (or saved data) returned something unusable/incomplete
 * - manual: teacher explicitly loaded a ready-made template/form
 * - unknown: saved/legacy content whose source was never recorded
 */
export type ContentFallbackReason =
  | LessonPlanFallbackReason
  | 'malformed'
  | 'manual'
  | 'unknown';

export interface ContentSourceInfo {
  source?: ContentSource;
  fallbackReason?: ContentFallbackReason;
  /**
   * For AI results that had gaps filled from the template bank
   * (e.g. test-paper questions the AI omitted). >0 must be disclosed.
   */
  templateFillCount?: number;
}

const FALLBACK_REASONS: ReadonlySet<string> = new Set([
  'auth',
  'quota',
  'network',
  'key',
  'blocked',
  'generic',
  'malformed',
  'manual',
  'unknown',
]);

function sanitizeReason(value: unknown): ContentFallbackReason | undefined {
  return typeof value === 'string' && FALLBACK_REASONS.has(value)
    ? (value as ContentFallbackReason)
    : undefined;
}

function sanitizeFillCount(value: unknown): number | undefined {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined;
}

/** Classify an AI failure by its true cause (shared with lesson plans). */
export function classifyContentError(err: unknown): ContentFallbackReason {
  return classifyLessonPlanError(err as any);
}

/**
 * Resolve the honest source info for a generated/saved value.
 *
 * An explicit `source: 'ai' | 'template'` tag on the value always wins.
 * Untagged content is NEVER assumed to be AI: a guest gets
 * template/auth (live AI is login-only), anything else gets
 * template/unknown (source not recorded — e.g. a plan saved before
 * labelling existed).
 */
export function resolveContentSourceInfo(
  value: unknown,
  options?: { isGuest?: boolean }
): Required<Pick<ContentSourceInfo, 'source'>> & ContentSourceInfo {
  const record =
    value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
  const tagged = record?.source;
  if (tagged === 'ai' || tagged === 'template') {
    return {
      source: tagged,
      fallbackReason:
        tagged === 'template' ? sanitizeReason(record?.fallbackReason) : undefined,
      templateFillCount: sanitizeFillCount(record?.templateFillCount),
    };
  }
  if (options?.isGuest) {
    return { source: 'template', fallbackReason: 'auth' };
  }
  return { source: 'template', fallbackReason: 'unknown' };
}

/** Attach an explicit source tag to a generated object (additive). */
export function tagContentSource<T extends object>(
  value: T,
  info: ContentSourceInfo
): T & ContentSourceInfo {
  return { ...value, ...info };
}

function capitalize(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/**
 * Short label that travels with the content into print headers/footers,
 * exported documents and WhatsApp/share text.
 * `noun` is the thing being labelled, e.g. 'yearly plan', 'test paper'.
 */
export function contentSourceLabel(
  info: ContentSourceInfo | null | undefined,
  noun = 'content'
): string {
  const resolved = resolveContentSourceInfo(info);
  if (resolved.source === 'ai') {
    const fill = resolved.templateFillCount;
    return fill
      ? `AI-generated ${noun} — ${fill} item${fill === 1 ? '' : 's'} filled from the template bank where the AI output was incomplete`
      : `AI-generated ${noun}`;
  }
  switch (resolved.fallbackReason) {
    case 'auth':
      return `Template ${noun} (offline/sample) — guest mode, login needed for AI generation`;
    case 'manual':
      return `Template ${noun} (ready-made) — not AI-generated`;
    case 'unknown':
      return `Template/sample ${noun} — source not recorded, not labelled AI-generated`;
    default:
      return `Template ${noun} (offline/sample) — AI unavailable right now`;
  }
}

export interface ContentSourceBanner {
  isTemplate: boolean;
  heading: string;
  detail: string;
}

/** On-screen banner copy explaining the source in plain words. */
export function contentSourceBanner(
  info: ContentSourceInfo | null | undefined,
  noun = 'content'
): ContentSourceBanner {
  const resolved = resolveContentSourceInfo(info);
  if (resolved.source === 'ai') {
    const fill = resolved.templateFillCount;
    return {
      isTemplate: false,
      heading: `AI-generated ${noun}`,
      detail: fill
        ? `Generated by AI, except ${fill} item${fill === 1 ? '' : 's'} filled from the ready template bank where the AI output was incomplete. Please review before use.`
        : 'Generated by AI for your inputs. Please review before use.',
    };
  }
  const heading = `Template ${noun} — not AI-generated`;
  switch (resolved.fallbackReason) {
    case 'auth':
      return {
        isTemplate: true,
        heading,
        detail:
          'You are using this as a guest (not logged in), so live AI generation is off and this is a ready template/sample. Log in free to generate this with AI for your class and topic.',
      };
    case 'quota':
      return {
        isTemplate: true,
        heading,
        detail:
          'The AI service is busy right now (many teachers are using it), so this ready template/sample is shown instead. Try generating again in a minute for an AI version.',
      };
    case 'network':
      return {
        isTemplate: true,
        heading,
        detail:
          'We could not connect to the AI service, so this ready template/sample is shown instead. Check your internet connection and try generating again.',
      };
    case 'key':
      return {
        isTemplate: true,
        heading,
        detail:
          'The AI service is temporarily unavailable, so this ready template/sample is shown instead. Try generating again after some time.',
      };
    case 'blocked':
      return {
        isTemplate: true,
        heading,
        detail:
          'The AI did not generate this topic, so this ready template/sample is shown instead. Try a standard school sport or PE topic and generate again.',
      };
    case 'malformed':
      return {
        isTemplate: true,
        heading,
        detail:
          'The AI response (or saved data) was incomplete or unreadable, so this ready template/sample is shown instead — it is not AI-generated. Try generating again.',
      };
    case 'manual':
      return {
        isTemplate: true,
        heading,
        detail:
          'This is a ready-made template/form, not AI-generated. Please fill in and review the details before using it.',
      };
    case 'unknown':
      return {
        isTemplate: true,
        heading: `Template/sample ${noun} — source not recorded`,
        detail:
          'This was saved before source labelling, so we cannot confirm it was AI-generated and it is labelled as template/sample. Generate it again to get a clearly labelled AI or template version.',
      };
    default:
      return {
        isTemplate: true,
        heading,
        detail:
          'AI could not generate this right now, so this ready template/sample is shown instead. Try generating again.',
      };
  }
}

/**
 * Honest success/toast copy. Template content must never be announced as
 * "AI generated successfully".
 */
export function contentSuccessMessage(
  info: ContentSourceInfo | null | undefined,
  noun = 'content'
): string {
  const resolved = resolveContentSourceInfo(info);
  if (resolved.source === 'ai') {
    return `${capitalize(noun)} AI-generated successfully. Please review before use.`;
  }
  if (resolved.fallbackReason === 'auth') {
    return `Template ${noun} ready — you are in guest mode (not logged in), so this is not AI-generated. Log in free for AI generation.`;
  }
  if (resolved.fallbackReason === 'manual') {
    return `Template ${noun} loaded — ready-made form, not AI-generated.`;
  }
  return `Template ${noun} ready — AI was unavailable, so this is not AI-generated.`;
}

/**
 * Prepend the source label to share/export text (WhatsApp, copied text,
 * exported document body) so the label travels with the content.
 * Idempotent: text already starting with the label is returned unchanged.
 */
export function withContentSourceLine(
  text: string,
  info: ContentSourceInfo | null | undefined,
  noun = 'content'
): string {
  const label = contentSourceLabel(info, noun);
  const body = String(text ?? '');
  const trimmed = body.trimStart();
  if (trimmed.startsWith(label) || trimmed.startsWith(`[${label}]`)) return body;
  return body ? `[${label}]\n\n${body}` : `[${label}]`;
}

/** Guest-mode note shown before generation in login-only AI tools. */
export function guestTemplateNote(noun = 'content'): string {
  return `Guest mode: you are not logged in, so you will get a ready template/sample ${noun} (labelled as template, not AI-generated). Log in free to generate with AI.`;
}

/**
 * A skill progression is usable only if it has at least one phase with a
 * name and at least one drill. Anything else is malformed AI output and
 * must surface an honest error/fallback, never a silent empty screen.
 */
export function isUsableSkillProgression(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false;
  const phases = (data as Record<string, unknown>).phases;
  if (!Array.isArray(phases) || phases.length === 0) return false;
  return phases.some((phase) => {
    if (!phase || typeof phase !== 'object') return false;
    const p = phase as Record<string, unknown>;
    const hasName = typeof p.phaseName === 'string' && p.phaseName.trim().length > 0;
    const hasDrills = Array.isArray(p.drills) && p.drills.length > 0;
    return hasName && hasDrills;
  });
}
