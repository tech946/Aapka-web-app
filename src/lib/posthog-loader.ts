type PostHogClient = typeof import('@/lib/posthog-client');
type Properties = Record<string, unknown>;

interface WaitingEvent {
  event: string;
  properties: Properties;
  leaving: boolean;
}

const WAITING_MAX = 60;

let client: Promise<PostHogClient> | null = null;
const waiting: WaitingEvent[] = [];

export function openPostHog(key: string, host: string): void {
  client ??= import('@/lib/posthog-client');
  void client
    .then(posthog => {
      posthog.startPostHog(key, host);
      posthog.resumePostHog();
      for (const { event, properties, leaving } of waiting.splice(0)) {
        posthog.capturePostHogEvent(event, properties, leaving);
      }
    })
    .catch(() => {});
}

export function closePostHog(): void {
  void client?.then(posthog => posthog.pausePostHog()).catch(() => {});
}

export function sendPostHogEvent(
  event: string,
  properties: Properties,
  leaving = false
): void {
  if (!client) {
    if (waiting.length < WAITING_MAX) {
      waiting.push({ event, properties, leaving });
    }
    return;
  }
  void client
    .then(posthog => posthog.capturePostHogEvent(event, properties, leaving))
    .catch(() => {});
}
