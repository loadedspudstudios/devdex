import { createServer, type Server } from "node:http";
import { createHmac } from "node:crypto";

export interface Received {
  body: Record<string, unknown>;
  signatureValid: boolean;
}

/** A local webhook receiver that verifies X-DevDex-Signature, as the docs describe. */
export function startReceiver(port: number, secret: string) {
  const received: Received[] = [];
  let nextStatus = 200;
  const server: Server = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      const ts = String(req.headers["x-devdex-timestamp"] ?? "");
      const sig = String(req.headers["x-devdex-signature"] ?? "");
      const expected = "sha256=" + createHmac("sha256", secret).update(`${ts}.${raw}`).digest("hex");
      const body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
      if (body.event === "devlog.published") received.push({ body, signatureValid: sig === expected });
      res.writeHead(nextStatus, { "Content-Type": "application/json" });
      res.end(nextStatus < 300 ? JSON.stringify({ id: `post-${received.length}` }) : JSON.stringify({ message: "Receiver says no" }));
    });
  });
  server.listen(port);
  return {
    received,
    respondWith: (status: number) => {
      nextStatus = status;
    },
    close: () => new Promise<void>((r) => server.close(() => r())),
  };
}
