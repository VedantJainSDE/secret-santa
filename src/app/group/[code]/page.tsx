import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Snowfall } from "@/components/festive/snowfall";
import { Countdown } from "@/components/group/countdown";
import { DeleteGroupButton } from "@/components/group/delete-group-button";
import { GroupBody, GroupHeader } from "@/components/group/group-header";
import { InviteScreen } from "@/components/group/invite-screen";
import { LiveUpdates } from "@/components/group/live-updates";
import { LobbyStage } from "@/components/group/lobby-stage";
import { PartyStage } from "@/components/group/party-stage";
import { RevealStage } from "@/components/group/reveal-stage";
import { Stepper } from "@/components/group/stepper";
import { LoaderWhileShown } from "@/components/ui/busy-overlay";
import { WishesStage } from "@/components/group/wishes-stage";
import { formatBudget } from "@/lib/format";
import type { GroupView } from "@/lib/group-view";
import { groupCodeSchema } from "@/lib/validation";
import { getCurrentUser } from "@/server/auth/session";
import { getGroupVersion, getGroupView } from "@/server/groups/queries";

export default function GroupPage({ params }: PageProps<"/group/[code]">) {
  return (
    <main className="festive-page relative overflow-hidden">
      <Snowfall count={36} fixed />
      <Suspense fallback={<GroupSkeleton />}>
        <GroupScreen params={params} />
      </Suspense>
    </main>
  );
}

/** One route, four states: the stage decides what renders. */
async function GroupScreen({ params }: { params: Promise<{ code: string }> }) {
  const code = groupCodeSchema.safeParse(decodeURIComponent((await params).code));
  if (!code.success) notFound();

  const user = await getCurrentUser();
  const view = await getGroupView(code.data, user);
  if (!view) notFound();
  // Read after the view, which may have just drawn names, so the page and its fingerprint agree.
  const live = <LiveUpdates code={view.code} version={(await getGroupVersion(view.code)) ?? ""} isOrganizer={view.viewer.isOrganizer} />;

  if (!view.viewer.isMember) {
    return (
      <>
        {live}
        <GroupHeader eyebrow="You're invited" title={view.name} />
        <div className="relative -mt-14 px-4 pb-16">
          <InviteScreen view={view} />
        </div>
      </>
    );
  }

  return (
    <>
      {live}
      <GroupHeader
        eyebrow={eyebrow(view)}
        title={title(view)}
        right={headerRight(view)}
        actions={
          view.viewer.isOrganizer && <DeleteGroupButton look="header" groupId={view.id} name={view.name} members={view.members.length} />
        }
      />
      {view.stage === "LOBBY" && <LobbyStage view={view} />}
      {view.stage === "FORMS" && <WishesStage view={view} />}
      {view.stage === "MATCHED" && <RevealStage view={view} />}
      {view.stage === "REVEALED" && <PartyStage view={view} />}
    </>
  );
}

const eyebrow = (view: GroupView) =>
  view.stage === "LOBBY" ? `${view.code} · ${formatBudget(view, view.currency)} budget` : `${view.name} · ${view.members.length} players`;

const title = (view: GroupView) =>
  ({ LOBBY: view.name, FORMS: "Your wishlist", MATCHED: "Your match", REVEALED: "Who had who" })[view.stage];

const headerRight = (view: GroupView) =>
  view.stage === "FORMS" && view.formsCloseAt ? <Countdown until={view.formsCloseAt} /> : <Stepper stage={view.stage} />;

function GroupSkeleton() {
  return (
    <>
      <LoaderWhileShown />
      <div className="h-56" />
      <GroupBody
        main={<div className="card h-80 animate-pulse" />}
        aside={
          <>
            <div className="card h-24 animate-pulse" />
            <div className="card h-40 animate-pulse" />
          </>
        }
      />
    </>
  );
}
