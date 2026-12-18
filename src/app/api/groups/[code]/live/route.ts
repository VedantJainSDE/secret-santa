import { groupCodeSchema } from "@/lib/validation";
import { getGroupIdByCode, getGroupVersion } from "@/server/groups/queries";
import { watchGroup } from "@/server/live/changes";

// Long-lived stream; the platform cuts it at maxDuration, so we end it a little earlier ourselves
// and the browser's EventSource reconnects on its own.
export const maxDuration = 300;
const STREAM_MS = 270_000;
const HEARTBEAT_MS = 25_000; // keeps proxies from closing a quiet connection
const COALESCE_MS = 150; // one update for a burst of changes (e.g. a draw)

/**
 * GET /api/groups/CODE/live: Server-Sent Events. Sends `event: version` with the group's
 * fingerprint on connect and again whenever it changes, and `event: deleted` (then closes) if the
 * organizer deletes the group. Holds only counts and timestamps.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/groups/[code]/live">) {
  const code = groupCodeSchema.safeParse(decodeURIComponent((await ctx.params).code));
  if (!code.success) return new Response("Invalid code", { status: 400 });
  const groupId = await getGroupIdByCode(code.data);
  if (!groupId) return new Response("Not found", { status: 404 });

  const encoder = new TextEncoder();
  let stop = () => {};

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      let last: string | null = null;
      let pending: ReturnType<typeof setTimeout> | undefined;

      const send = (chunk: string) => {
        if (!closed) controller.enqueue(encoder.encode(chunk));
      };
      const pushVersion = async () => {
        const version = await getGroupVersion(code.data).catch(() => undefined);
        if (version === null) {
          send("event: deleted\ndata: {}\n\n");
          stop();
          return;
        }
        if (version && version !== last) {
          last = version;
          send(`event: version\ndata: ${JSON.stringify(version)}\n\n`);
        }
      };
      const onChange = () => {
        clearTimeout(pending);
        pending = setTimeout(() => void pushVersion(), COALESCE_MS);
      };

      send("retry: 2000\n\n");
      await pushVersion();
      const unwatch = await watchGroup(groupId, onChange);
      const heartbeat = setInterval(() => send(": ping\n\n"), HEARTBEAT_MS);
      const end = setTimeout(() => stop(), STREAM_MS);

      stop = () => {
        if (closed) return;
        closed = true;
        clearTimeout(pending);
        clearTimeout(end);
        clearInterval(heartbeat);
        unwatch();
        try {
          controller.close();
        } catch {
          // Already closed by the client.
        }
      };
      request.signal.addEventListener("abort", stop);
      if (request.signal.aborted) stop(); // the browser left while we were starting up
    },
    cancel() {
      stop();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      // no-transform keeps compression from buffering the stream.
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

