import { inngest, publishRequested } from "../client";
import { startJob } from "../../publishing/worker";

/** Fan out: one devdex/publish.destination event per result that still needs publishing. */
export const publishDevLog = inngest.createFunction(
  { id: "publish-dev-log", triggers: [publishRequested], retries: 3 },
  async ({ event, step }) => {
    const { queueId } = event.data;
    const job = await step.run("start-job", () => startJob(queueId));
    if (job.cancelled || job.results.length === 0) return { fannedOut: 0 };
    await step.sendEvent(
      "fan-out",
      job.results.map((r) => ({ name: "devdex/publish.destination", data: { ...r, queueId } })),
    );
    return { fannedOut: job.results.length };
  },
);
