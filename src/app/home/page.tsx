import { Suspense } from "react";
import { HeroScene } from "@/components/festive/hero-scene";
import { PeekingReindeer } from "@/components/festive/reindeer";
import { Sleigh } from "@/components/festive/sleigh";
import { Snowfall } from "@/components/festive/snowfall";
import { SnowCap } from "@/components/festive/snow-cap";
import { MyGroups } from "@/components/home/my-groups";
import { RefreshOnReturn } from "@/components/home/refresh-on-return";
import { SignInForm } from "@/components/home/sign-in-card";
import { StartPanel } from "@/components/home/start-panel";
import { Icon, type IconName } from "@/components/ui/icon";
import { LoaderWhileShown } from "@/components/ui/busy-overlay";
import { Wordmark } from "@/components/wordmark";
import { getCurrentUser } from "@/server/auth/session";
import { readPaging, readYear } from "@/lib/paging";
import { listMyGroups } from "@/server/groups/queries";

const highlights: Array<[IconName, string]> = [
  ["link", "Invite with one code or link"],
  ["shield", "A fair draw that respects who to avoid"],
  ["msg", "One anonymous question for your giftee"],
];

const steps: Array<[IconName, string, string]> = [
  ["users", "Gather your crew", "Share a code like XMAS-7722. Everyone verifies once by email, and the organizer sets the budget."],
  ["pen", "Wishes and no-go's", "Leave a riddle, a 3-emoji clue, things to avoid and up to three people you'd rather not draw."],
  ["gift", "Tap to unwrap", "Names are drawn fairly. Unwrap your match, ask one anonymous question, then reveal all at the party."],
];

export default function HomePage({ searchParams }: PageProps<"/home">) {
  return (
    <main className="festive-page relative overflow-hidden pb-20">
      <RefreshOnReturn />
      <Snowfall count={50} fixed />
      <section className="relative overflow-hidden text-white">
        <HeroScene fadeOut />
        <Sleigh className="top-24" />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-8">
          <nav className="flex h-16 items-center sm:h-[72px]">
            <Wordmark />
          </nav>
          <div className="grid items-center gap-10 pb-24 pt-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:pb-32 lg:pt-12">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-amber-300">Gift exchange, sorted</p>
              <h1 className="mt-3 text-5xl font-semibold tracking-[-0.04em] sm:text-6xl">Secret Santa</h1>
              <p className="mt-4 max-w-md text-[17px] leading-7 text-red-100">
                Draw names, collect wishlists and unwrap your match. One link for the whole crew, no passwords.
              </p>
              <ul className="mt-8 hidden space-y-3 sm:block">
                {highlights.map(([icon, text]) => (
                  <li key={text} className="flex items-center gap-3 text-[15px]">
                    <span className="flex size-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-amber-300">
                      <Icon name={icon} size={16} />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>
            <div className="card p-6 text-slate-900">
              <SnowCap />
              <PeekingReindeer className="right-6" delay="1s" />
              <Suspense fallback={<StartCardSkeleton />}>
                <StartCard />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      <Suspense fallback={null}>
        <SignedInGroups searchParams={searchParams} />
      </Suspense>

      <section className="relative mx-auto max-w-6xl px-4 pt-16 sm:px-8">
        <p className="text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-amber-300">How it works</p>
        <h2 className="mt-2 text-center text-3xl font-semibold tracking-[-0.03em] text-white">Three stages. Zero spreadsheets.</h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {steps.map(([icon, title, body], i) => (
            <li key={title} className="card p-6">
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <Icon name={icon} />
                </span>
                <span className="font-mono text-sm text-slate-400">0{i + 1}</span>
              </div>
              <h3 className="mt-5 font-semibold">{title}</h3>
              <p className="mt-2 text-[15px] leading-6 text-slate-600">{body}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}

async function StartCard() {
  const user = await getCurrentUser();
  return user ? (
    <>
      <h2 className="text-xl font-semibold tracking-[-0.01em]">Start a Secret Santa</h2>
      <p className="mb-6 mt-1 text-sm text-slate-500">Takes 30 seconds. Your crew joins with a code.</p>
      <StartPanel />
    </>
  ) : (
    <>
      <h2 className="text-xl font-semibold tracking-[-0.01em]">Sign in to play</h2>
      <p className="mb-6 mt-1 text-sm text-slate-500">We&apos;ll email you a 6-digit code.</p>
      <SignInForm />
    </>
  );
}

async function SignedInGroups({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await getCurrentUser();
  if (!user) return null;
  const params = await searchParams;
  const year = readYear(params, new Date().getUTCFullYear());
  return <MyGroups groups={await listMyGroups(user.id, { ...readPaging(params), year })} name={user.name} />;
}

function StartCardSkeleton() {
  return (
    <>
      <LoaderWhileShown />
      <div className="h-72 animate-pulse rounded-xl bg-slate-100" />
    </>
  );
}
