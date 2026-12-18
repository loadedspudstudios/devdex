import { destinationFinished, inngest } from "../client";
import { finalizeJob as finalize } from "../../publishing/worker";
import { notifyPublishProblem } from "../../notifications";

/** Runs after each destination finishes; settles the job once nothing is pending. */
export const finalizeJob = inngest.createFunction(
  { id: "finalize-job", triggers: [destinationFinished], concurrency: [{ key: "event.data.queueId", limit: 1 }] },
  async ({ event, step }) => {
    const result = await step.run("finalize", () => finalize(event.data.queueId));
    if (result.notify && result.studioId && result.devLogId) {
      await step.run("notify", () => notifyPublishProblem(result.studioId!, result.devLogId!, result.status ?? "failed"));
    }
    return result;
  },
);
