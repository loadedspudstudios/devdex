import "server-only";
import { inngest } from "../inngest/client";

/** Send devdex/publish.requested now, or at `scheduledFor` using Inngest's ts. */
export async function sendPublishRequested(queueId: string, scheduledFor?: string | null): Promise<void> {
  const ts = scheduledFor ? Date.parse(scheduledFor) : undefined;
  await inngest.send({
    name: "devdex/publish.requested",
    data: { queueId },
    ...(ts && ts > Date.now() ? { ts } : {}),
  });
}
