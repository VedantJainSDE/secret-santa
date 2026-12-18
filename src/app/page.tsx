import { EnterButton } from "@/components/entry/enter-button";
import { GiftEmblem } from "@/components/entry/gift-emblem";
import { HeroScene } from "@/components/festive/hero-scene";
import { Sleigh } from "@/components/festive/sleigh";
import { Snowfall } from "@/components/festive/snowfall";

/** The front door: a festive full-screen welcome whose one button opens the app with music on. */
export default function EntryPage() {
  return (
    <main className="hero-bg relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden px-6 pb-24 pt-16 text-center text-white">
      <Snowfall count={70} />
      <HeroScene />
      <Sleigh className="top-[10%]" />

      <div className="relative flex flex-col items-center">
        <GiftEmblem className="animate-rise" />
        <p className="mt-8 animate-rise text-[11px] font-semibold uppercase tracking-[0.24em] text-amber-300 [animation-delay:120ms]">
          Gift exchange, sorted
        </p>
        <h1 className="mt-3 animate-rise text-[clamp(3.25rem,13vw,6.75rem)] font-semibold leading-[0.95] tracking-[-0.045em] [animation-delay:200ms]">
          Secret Santa
        </h1>
        <p className="mt-5 max-w-sm animate-rise text-[17px] leading-7 text-red-100 [animation-delay:280ms]">
          Draw names, swap wishes and unwrap the surprise, together.
        </p>
        <EnterButton className="mt-10 animate-rise [animation-delay:360ms]" />
      </div>
    </main>
  );
}
