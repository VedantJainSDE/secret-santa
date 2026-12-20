"use client";

import { joinGroupAction } from "@/app/actions/group";
import { SignInForm } from "@/components/home/sign-in-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { useServerAction } from "@/hooks/use-server-action";
import { formatBudget } from "@/lib/format";
import type { GroupView } from "@/lib/group-view";

/**
 * What someone sees when they open a group they're not in (or are in but haven't signed in to yet,
 * like a player the organizer added by email after wishlists opened).
 */
export function InviteScreen({ view }: { view: GroupView }) {
  const join = useServerAction(joinGroupAction, { sound: "join" });
  const organizer = view.members.find((m) => m.isOrganizer)?.name ?? "The organizer";
  const open = view.stage === "LOBBY";

  return (
    <Card snowCap className="mx-auto w-full max-w-md p-6">
      <h2 className="text-xl font-semibold tracking-[-0.01em]">Join {view.name}</h2>
      <p className="mb-6 mt-1 text-sm text-slate-500">
        {organizer} invited you · {view.members.length} players · {formatBudget(view, view.currency)} budget
      </p>
      {!open && view.viewer.signedIn ? (
        <Notice>This group has already started, so it&apos;s closed to new players. Ask {organizer} to add you.</Notice>
      ) : !open ? (
        // Signed out: they may be a player the organizer added by email. Signing in (without
        // joining) shows them the group if they're in it, and the closed notice if not.
        <div className="space-y-5">
          <Notice>This group has already started. If {organizer} added you, sign in with that email to continue.</Notice>
          <SignInForm />
        </div>
      ) : view.viewer.signedIn ? (
        <Button block snowCap loading={join.pending} onClick={() => join.run({ code: view.code })}>
          Join as {view.viewer.name}
        </Button>
      ) : (
        <SignInForm groupCode={view.code} submitLabel="Join with an email code" />
      )}
    </Card>
  );
}
