"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useBusy } from "@/hooks/use-busy";
import { useToast } from "@/components/ui/toast";

const HIDDEN_CLOSE_MS = 60_000; // let go of the connection when the tab has been in the background this long

/**
 * Keeps an open group page current over Server-Sent Events. The server pushes the group's
 * fingerprint on connect and whenever something changes; the page refreshes only when it differs
 * from the one it was rendered with. No polling: a quiet group sends nothing but keep-alives.
 * Form inputs keep what was typed across a refresh. If the organizer deletes the group, everyone
 * still looking at it is sent home with a note.
 */
export function LiveUpdates({ code, version, isOrganizer = false }: { code: string; version: string; isOrganizer?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const shown = useRef(version);
  const [leaving, setLeaving] = useState(false);
  useBusy(leaving);

  useEffect(() => {
    shown.current = version;
  }, [version]);

  useEffect(() => {
    let source: EventSource | null = null;
    let hiddenTimer: ReturnType<typeof setTimeout> | undefined;

    const open = () => {
      if (source) return;
      source = new EventSource(`/api/groups/${encodeURIComponent(code)}/live`);
      source.addEventListener("open", () => console.log(`[live ${code}] connected`));
      source.addEventListener("error", () => console.log(`[live ${code}] connection lost, browser will retry`));
      source.addEventListener("version", (event) => {
        const latest = JSON.parse((event as MessageEvent<string>).data) as string;
        const changed = latest !== shown.current;
        console.log(`[live ${code}] message received → ${changed ? "refreshing page" : "already up to date"}\n  version: ${latest}\n  shown:   ${shown.current}`);
        if (!changed) return;
        shown.current = latest; // don't refresh twice for the same change
        router.refresh();
      });
      source.addEventListener("deleted", () => {
        close();
        if (isOrganizer) return; // they deleted it; their own delete button takes them home
        console.log(`[live ${code}] group deleted → going home`);
        setLeaving(true);
        toast.error("The organizer deleted this group.");
        router.replace("/home");
      });
    };
    const close = () => {
      source?.close();
      source = null;
    };
    const onVisibility = () => {
      clearTimeout(hiddenTimer);
      if (document.hidden) hiddenTimer = setTimeout(close, HIDDEN_CLOSE_MS);
      else open(); // on reconnect the first message catches up on anything missed
    };

    open();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(hiddenTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      close();
    };
  }, [code, isOrganizer, router, toast]);

  return null;
}
