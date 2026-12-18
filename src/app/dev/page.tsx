import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddDummiesForm, DeleteDummiesButton, FillWishesButton, SignInAsButton } from "@/components/dev/dev-controls";
import { Card, CardHeader, Eyebrow } from "@/components/ui/card";
import { UrlPagedList } from "@/components/ui/url-paged-list";
import { cn } from "@/lib/cn";
import { readPaging } from "@/lib/paging";
import { STAGE_LABEL } from "@/lib/stage";
import { getCurrentUser } from "@/server/auth/session";
import { devToolsEnabled, DUMMY_DOMAIN, loadDevData } from "@/server/dev/dummies";

export const metadata: Metadata = { title: "Dev tools", robots: { index: false } };

/** Local-only testing page: add dummy players, fill their wishes, switch users. 404s outside `next dev`. */
export default function DevPage({ searchParams }: PageProps<"/dev">) {
  if (!devToolsEnabled) notFound();

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-8 pb-24 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Eyebrow className="text-amber-600">Local only · npm run dev</Eyebrow>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em]">Dev tools</h1>
          <p className="mt-1 text-sm text-slate-500">
            Dummy players use <code className="font-mono text-[13px]">@{DUMMY_DOMAIN}</code> addresses, so no email ever reaches them.
          </p>
        </div>
        <Link href="/home" className="text-sm font-semibold text-red-700 hover:underline">
          Open the app →
        </Link>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-slate-100" />}>
        <DevData searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function DevData({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const [me, { users, groups, lobbies, dummyCount }] = await Promise.all([
    getCurrentUser(),
    loadDevData({ users: readPaging(params, "u"), groups: readPaging(params, "g") }),
  ]);

  return (
    <>
      <p className="text-sm text-slate-600">
        Signed in as <strong className="font-semibold text-slate-900">{me ? `${me.name} (${me.email})` : "nobody"}</strong>
      </p>

      <Card>
        <CardHeader title="Add dummy players" />
        <AddDummiesForm lobbies={lobbies} />
      </Card>

      <Card>
        <CardHeader title="Groups" aside={`${groups.unfilteredTotal} total`} />
        {groups.unfilteredTotal === 0 ? (
          <p className="text-sm text-slate-500">No groups yet. Create one from the app.</p>
        ) : (
          <UrlPagedList param="g" {...groups} placeholder="Search groups by name or code" label="Search groups">
            <ul className="divide-y divide-slate-100">
              {groups.items.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <div className="min-w-48 flex-1">
                    <p className="font-semibold">
                      {g.name} <span className="ml-1 font-mono text-xs text-slate-500">{g.code}</span>
                    </p>
                    <p className="text-[13px] text-slate-500">
                      {g.players} {g.players === 1 ? "player" : "players"} · {g.dummies} {g.dummies === 1 ? "dummy" : "dummies"}
                      {g.stage === "FORMS" && ` · ${g.submitted}/${g.players} wishes locked`}
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{STAGE_LABEL[g.stage]}</span>
                  <div className="flex gap-2">
                    {g.stage === "FORMS" && g.waitingDummies > 0 && <FillWishesButton groupId={g.id} waiting={g.waitingDummies} />}
                    <Link href={`/group/${g.code}`} className="inline-flex h-9 items-center rounded-lg border border-slate-200 px-3 text-sm font-semibold hover:bg-slate-50">
                      Open
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </UrlPagedList>
        )}
      </Card>

      <Card>
        <CardHeader title={`Users (${users.unfilteredTotal})`} aside={<DeleteDummiesButton disabled={dummyCount === 0} />} />
        <UrlPagedList param="u" {...users} placeholder="Search users by name or email" label="Search users">
          <ul className="divide-y divide-slate-100">
            {users.items.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
                <div className="min-w-48 flex-1">
                  <p className="font-medium">
                    {u.name}
                    {u.dummy && <Badge className="bg-amber-100 text-amber-800">dummy</Badge>}
                    {!u.verified && <Badge className="bg-slate-100 text-slate-600">unverified</Badge>}
                  </p>
                  <p className="text-[13px] text-slate-500">
                    {u.email} · {u.groups} {u.groups === 1 ? "group" : "groups"}
                  </p>
                </div>
                <SignInAsButton userId={u.id} current={u.id === me?.id} />
              </li>
            ))}
          </ul>
        </UrlPagedList>
      </Card>
    </>
  );
}

function Badge({ className, children }: { className: string; children: string }) {
  return <span className={cn("ml-2 rounded-full px-2 py-0.5 align-middle text-[11px] font-semibold", className)}>{children}</span>;
}
