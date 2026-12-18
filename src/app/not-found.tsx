import Link from "next/link";
import { Snowfall } from "@/components/festive/snowfall";

export default function NotFound() {
  return (
    <main className="hero-bg relative flex min-h-dvh items-center justify-center overflow-hidden px-4 text-white">
      <Snowfall count={30} />
      <div className="relative text-center">
        <p className="font-mono text-sm text-red-200">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.02em]">That group isn&apos;t under the tree</h1>
        <p className="mt-2 text-red-100">Check the code, or ask your organizer for a fresh link.</p>
        <Link href="/home" className="mt-6 inline-flex h-11 items-center rounded-[10px] bg-white px-5 font-semibold text-red-700">
          Back home
        </Link>
      </div>
    </main>
  );
}
