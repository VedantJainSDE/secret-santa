import "server-only";
import { Client } from "pg";
import { db } from "../db";
import { env } from "../env";

// Live updates for open group pages.
//
// Inside one server process, open pages are held in memory: a map of group id → callbacks, one per
// open SSE stream. Signals travel between processes through Postgres NOTIFY. On Vercel, the action
// that changes a group and the stream that shows it can run in different instances, which share no
// memory. Each process keeps a single LISTEN connection, and only while someone is watching.

const CHANNEL = "group_changes";
const IDLE_CLOSE_MS = 30_000; // drop the LISTEN connection this long after the last watcher leaves

type Hub = {
  watchers: Map<string, Set<() => void>>;
  client: Client | null;
  connecting: Promise<void> | null;
  idleTimer?: ReturnType<typeof setTimeout>;
};

// On globalThis so route handlers, server actions and dev hot reloads all share one hub per process.
const KEY = Symbol.for("secret-santa.live-hub");
const hub: Hub = ((globalThis as Record<symbol, Hub>)[KEY] ??= { watchers: new Map(), client: null, connecting: null });

/** Tell every open page of this group, in every server process, that something changed. */
export async function announceGroupChange(groupId: string) {
  try {
    await db.$executeRaw`select pg_notify(${CHANNEL}, ${groupId})`;
  } catch (error) {
    // A missed signal only delays an update until the page's next reconnect; never fail the action.
    console.error("[live] notify failed:", error);
  }
}

/** Call `onChange` whenever the group changes. Returns a function that stops watching. */
export async function watchGroup(groupId: string, onChange: () => void) {
  clearTimeout(hub.idleTimer);
  let watchers = hub.watchers.get(groupId);
  if (!watchers) hub.watchers.set(groupId, (watchers = new Set()));
  watchers.add(onChange);
  await connect();

  return () => {
    watchers.delete(onChange);
    if (watchers.size === 0) hub.watchers.delete(groupId);
    if (hub.watchers.size === 0) hub.idleTimer = setTimeout(disconnect, IDLE_CLOSE_MS);
  };
}

/**
 * LISTEN needs a session that stays open, which connection poolers in transaction mode don't
 * provide. Use DATABASE_URL_UNPOOLED when set; otherwise turn a Neon pooled URL into its direct one.
 */
const directUrl = () => env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL.replace("-pooler.", ".");

function connect(): Promise<void> {
  if (hub.client) return Promise.resolve();
  hub.connecting ??= (async () => {
    const client = new Client({ connectionString: directUrl() });
    client.on("notification", ({ channel, payload }) => {
      if (channel === CHANNEL && payload) hub.watchers.get(payload)?.forEach((notify) => notify());
    });
    client.on("error", (error) => console.error("[live] listener error:", error.message));
    client.on("end", () => {
      if (hub.client !== client) return;
      hub.client = null;
      // Lost the connection while pages are watching: reconnect, then let every page re-check
      // in case a change slipped through the gap.
      if (hub.watchers.size > 0) setTimeout(() => void reconnect(), 1000);
    });
    await client.connect();
    await client.query(`LISTEN ${CHANNEL}`);
    hub.client = client;
  })()
    .catch((error) => {
      console.error("[live] could not listen for changes:", error);
    })
    .finally(() => {
      hub.connecting = null;
    });
  return hub.connecting;
}

async function reconnect() {
  await connect();
  hub.watchers.forEach((watchers) => watchers.forEach((notify) => notify()));
}

function disconnect() {
  if (hub.watchers.size > 0 || !hub.client) return;
  const client = hub.client;
  hub.client = null;
  void client.end();
}
