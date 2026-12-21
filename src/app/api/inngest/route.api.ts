import { serve } from "inngest/next";
import { inngest } from "@/server/inngest/client";
import { functions } from "@/server/inngest/functions";

// INNGEST_SIGNING_KEY verifies every call in production; the dev server needs INNGEST_DEV=1.
export const { GET, POST, PUT } = serve({ client: inngest, functions });
