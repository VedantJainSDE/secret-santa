"use client";

import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { useToast } from "@/components/ui/toast";

export function CopyInvite({ code }: { code: string }) {
  const toast = useToast();

  async function copy() {
    const url = `${window.location.origin}/group/${code}`;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "Join my Secret Santa", url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Invite link copied.");
      }
    } catch {
      // Share sheet dismissed: nothing to do.
    }
  }

  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <Eyebrow className="text-slate-500">Invite code</Eyebrow>
        <p className="mt-0.5 font-mono text-[22px] font-semibold tracking-[0.06em]">{code}</p>
      </div>
      <Button variant="secondary" size="sm" icon={<Icon name="link" size={16} />} onClick={copy}>
        Copy link
      </Button>
    </div>
  );
}
