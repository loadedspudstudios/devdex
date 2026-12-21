import { publishDevLog } from "./publish-dev-log";
import { publishToDestination } from "./publish-to-destination";
import { finalizeJob } from "./finalize-job";
import { refreshConnections } from "./refresh-connections";

export const functions = [publishDevLog, publishToDestination, finalizeJob, refreshConnections];
