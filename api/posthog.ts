import "dotenv/config";
import { PostHog } from "posthog-node";

const posthogKey = process.env.VITE_POSTHOG_KEY;
const posthogHost = process.env.VITE_POSTHOG_HOST;

export const posthog = posthogKey && posthogHost
  ? new PostHog(posthogKey, { host: posthogHost, privacyMode: false })
  : undefined;

if (!posthog && process.env.NODE_ENV !== "production") {
  const missingVariable = !posthogKey ? "VITE_POSTHOG_KEY" : "VITE_POSTHOG_HOST";
  console.warn(
    `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`
  );
}

export interface AiObservabilityContext {
  distinctId?: string;
  sessionId: string;
  traceId: string;
}

interface CaptureAiGenerationOptions {
  context: AiObservabilityContext;
  input: unknown;
  latency: number;
  model: string;
  output: unknown;
  provider: string;
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
    prompt_tokens?: number;
    completion_tokens?: number;
  };
}

export const captureAiGeneration = ({
  context,
  input,
  latency,
  model,
  output,
  provider,
  usage,
}: CaptureAiGenerationOptions) => {
  try {
    posthog?.captureAi({
      distinctId: context.distinctId || context.sessionId,
      event: "$ai_generation",
      properties: {
        $ai_trace_id: context.traceId,
        $ai_session_id: context.sessionId,
        $ai_model: model,
        $ai_provider: provider,
        $ai_input: input,
        $ai_input_tokens: usage?.input_tokens ?? usage?.prompt_tokens,
        $ai_output_choices: output,
        $ai_output_tokens: usage?.output_tokens ?? usage?.completion_tokens,
        $ai_latency: latency,
      },
    });
  } catch {
    // AI observability must never affect an LLM response.
  }
};

export const shutdownPostHog = async () => {
  try {
    await posthog?.shutdown(3000);
  } catch {
    // Shutdown must not delay process termination when analytics is unavailable.
  }
};
