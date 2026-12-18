import { eventType, Inngest, staticSchema } from "inngest";

export const inngest = new Inngest({ id: "devdex" });

export const publishRequested = eventType("devdex/publish.requested", {
  schema: staticSchema<{ queueId: string }>(),
});
export const publishDestination = eventType("devdex/publish.destination", {
  schema: staticSchema<{ resultId: string; queueId: string; platformKey: string; connectionId: string }>(),
});
export const destinationFinished = eventType("devdex/publish.destination.finished", {
  schema: staticSchema<{ queueId: string; resultId: string }>(),
});
