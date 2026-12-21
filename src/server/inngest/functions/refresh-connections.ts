import { cron } from "inngest";
import { inngest } from "../client";
import { refreshExpiringConnections } from "../../publishing/refresh";

/** Every 30 minutes: refresh OAuth tokens that expire within the hour. */
export const refreshConnections = inngest.createFunction(
  { id: "connections-refresh", triggers: [cron("*/30 * * * *")] },
  async ({ step }) => step.run("refresh", () => refreshExpiringConnections()),
);
