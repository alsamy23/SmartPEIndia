import "dotenv/config";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";

const posthogKey = process.env.VITE_POSTHOG_KEY;
const posthogHost = process.env.VITE_POSTHOG_HOST;

const logProvider = posthogKey && posthogHost
  ? new LoggerProvider({
      resource: resourceFromAttributes({
        "service.name": "smartpe-server",
        "deployment.environment": process.env.NODE_ENV || "development",
      }),
      processors: [
        new BatchLogRecordProcessor(
          new OTLPLogExporter({
            url: new URL("/i/v1/logs", posthogHost).toString(),
            headers: { Authorization: `Bearer ${posthogKey}` },
          })
        ),
      ],
    })
  : undefined;

if (!logProvider && process.env.NODE_ENV !== "production") {
  const missingVariable = !posthogKey ? "VITE_POSTHOG_KEY" : "VITE_POSTHOG_HOST";
  console.warn(
    `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`
  );
}

const posthogLogger = logProvider?.getLogger("smartpe-server-posthog");

export const logPostHogServerInfo = (body: string, attributes: Record<string, string | number | boolean> = {}) => {
  posthogLogger?.emit({ severityText: "INFO", body, attributes });
};

export const shutdownPostHogLogs = async () => {
  if (!logProvider) return;

  await new Promise<void>((resolve) => {
    const timeout = setTimeout(resolve, 3000);
    void logProvider.shutdown().catch(() => {}).finally(() => {
      clearTimeout(timeout);
      resolve();
    });
  });
};
