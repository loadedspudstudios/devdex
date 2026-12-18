import { inngest, publishDestination } from "../client";
import { attemptPublish, backoffSeconds, MAX_ATTEMPTS, recordOutcome } from "../../publishing/worker";

/**
 * Publish one result. Each attempt is its own memoized step, recorded in a separate step, so a
 * database hiccup while recording never re-posts. Retryable failures back off durably,
 * honouring Retry-After, up to MAX_ATTEMPTS.
 */
export const publishToDestination = inngest.createFunction(
  {
    id: "publish-to-destination",
    triggers: [publishDestination],
    retries: 5, // infrastructure errors inside a step (not platform failures)
    concurrency: [{ key: "event.data.platformKey", limit: 2 }], // be gentle with each platform
    throttle: { key: "event.data.connectionId", limit: 10, period: "1m" },
    onFailure: async ({ event, step }) => {
      const original = event.data.event.data as { resultId: string; queueId: string };
      await step.run("record-crash", () =>
        recordOutcome(original.resultId, { ok: false, code: "unknown", message: "Publishing crashed; press Retry", retryable: false }, true),
      );
      await step.sendEvent("finished", { name: "devdex/publish.destination.finished", data: original });
    },
  },
  async ({ event, step }) => {
    const { resultId, queueId } = event.data;
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const outcome = await step.run(`publish-${attempt}`, () => attemptPublish(resultId));
      const final = attempt === MAX_ATTEMPTS - 1;
      await step.run(`record-${attempt}`, () => recordOutcome(resultId, outcome, final));
      if ("skipped" in outcome || outcome.ok || !outcome.retryable || final) break;
      await step.sleep(`backoff-${attempt}`, `${backoffSeconds(outcome, attempt)}s`);
    }
    await step.sendEvent("finished", { name: "devdex/publish.destination.finished", data: { queueId, resultId } });
  },
);
